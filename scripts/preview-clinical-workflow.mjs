/**
 * [INPUT]: Node 22、Docker、Supabase CLI、当前迁移/函数；可选仓库外的私有 provider 配置。
 * [OUTPUT]: 本机完整前后端、一位同源乳腺癌患者、两个合成账户和镜像版本/私有夹具；不导入线上数据。
 * [POS]: 正式发布前主流程复验入口，补充邮箱专项检查；模型请求使用实际配置的供应商。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'
import { chmod, cp, mkdir, mkdtemp, readFile, realpath, rm, stat, writeFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { parseArgs, parseEnv } from 'node:util'
import { createClient } from '@supabase/supabase-js'
import { seedPreviewPatient } from './seed-preview-patient.mjs'

const root = path.resolve(import.meta.dirname, '..')
const { values } = parseArgs({ options: { 'provider-env': { type: 'string' } } })
const projectId = `myoncode-workflow-${process.pid}`
const site = 'http://127.0.0.1:5192'
const api = 'http://127.0.0.1:55531'
const providers = {}
if (values['provider-env']) {
  const file = await realpath(values['provider-env'])
  assert.ok(!file.startsWith(`${root}/`), 'Provider configuration must be outside the repository')
  assert.equal((await stat(file)).mode & 0o077, 0, 'Provider configuration must be private')
  const source = parseEnv(await readFile(file, 'utf8'))
  for (const key of ['DEEPSEEK_API_KEY', 'DEEPSEEK_BASE_URL', 'DEFAULT_LLM_PROVIDER', 'DEFAULT_DEEPSEEK_MODEL', 'DEEPSEEK_OCR_MODEL']) {
    if (source[key]) providers[key] = source[key]
  }
  assert.ok(providers.DEEPSEEK_API_KEY, 'A real provider key is required for external model verification')
}
const secrets = [providers.DEEPSEEK_API_KEY].filter(Boolean)
const cleanEnv = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(VITE_|SMTP_|GOTRUE_|SUPABASE_|DEEPSEEK_|GEMINI_|OPENAI_|LLM_)/.test(key)))
const interrupted = new AbortController()
process.once('SIGINT', () => interrupted.abort())
process.once('SIGTERM', () => interrupted.abort())
const children = []
let workdir
let started = false
function cli(args) {
  return execFileSync('supabase', [...args, '--workdir', workdir], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'], env: cleanEnv })
}
function scrub(value) {
  let result = String(value)
  for (const secret of secrets) result = result.replaceAll(secret, '[redacted]')
  return result.replace(/eyJ[\w.-]+/g, '[redacted-token]').replace(/postgres(?:ql)?:\/\/\S+/g, '[redacted-db-url]')
}
async function available(port) {
  await new Promise((resolve, reject) => {
    const probe = createServer()
    probe.once('error', reject)
    probe.listen(port, '127.0.0.1', () => probe.close(resolve))
  })
}
async function ready(url, expectedStatus, child) {
  let spawnFailure
  child.once('error', error => { spawnFailure = error })
  for (let attempt = 0; attempt < 120; attempt++) {
    interrupted.signal.throwIfAborted()
    assert.ok(!spawnFailure, 'Preview process could not start')
    assert.equal(child.exitCode, null, 'Preview process stopped before becoming ready')
    try { if ((await fetch(url, { signal: AbortSignal.timeout(1500) })).status === expectedStatus) return } catch { /* 等待监听。 */ }
    await delay(500, undefined, { signal: interrupted.signal })
  }
  throw new Error(`Preview did not become ready: ${new URL(url).pathname}`)
}
try {
  for (const port of [5192, 55530, 55531, 55532, 55534]) await available(port)
  await mkdir(path.join(root, 'work'), { recursive: true })
  workdir = await mkdtemp(path.join(root, 'work/clinical-workflow-'))
  await chmod(workdir, 0o700)
  const local = path.join(workdir, 'supabase')
  await mkdir(local)
  await cp(path.join(root, 'supabase/migrations'), path.join(local, 'migrations'), { recursive: true })
  await cp(path.join(root, 'supabase/functions'), path.join(local, 'functions'), { recursive: true, filter: source => !path.basename(source).startsWith('.env') })
  await cp(path.join(root, 'ops/self-hosted/email'), path.join(local, 'templates'), { recursive: true })
  const targetCompose = await readFile(path.join(root, 'ops/self-hosted/docker-compose.yml'), 'utf8')
  const targetAuth = targetCompose.match(/image: supabase\/gotrue:([^\s]+)/)?.[1]
  const targetRest = targetCompose.match(/image: postgrest\/postgrest:([^\s]+)/)?.[1]
  assert.ok(targetAuth && targetRest, 'Target Auth and PostgREST versions must be explicit')
  await mkdir(path.join(local, '.temp'))
  await writeFile(path.join(local, '.temp/gotrue-version'), `${targetAuth}\n`)
  await writeFile(path.join(local, '.temp/rest-version'), `${targetRest}\n`)
  await writeFile(path.join(local, 'config.toml'), `project_id = "${projectId}"
[api]
port = 55531
schemas = ["public", "graphql_public"]
extra_search_path = ["public", "extensions"]
[db]
port = 55532
shadow_port = 55530
major_version = 17
[db.seed]
enabled = false
[studio]
enabled = false
[local_smtp]
enabled = true
port = 55534
[auth]
site_url = "${site}"
additional_redirect_urls = ["${site}/auth/callback", "${site}/auth/reset-password"]
enable_anonymous_sign_ins = false
[auth.email]
enable_confirmations = true
[auth.email.template.confirmation]
content_path = "./supabase/templates/confirmation.html"
[auth.email.template.recovery]
content_path = "./supabase/templates/recovery.html"
[auth.sms]
enable_signup = false
[analytics]
enabled = false
[edge_runtime]
enabled = true
policy = "per_worker"
`)
  console.log(`Starting isolated workflow: ${projectId}`)
  started = true
  cli(['start', '--exclude', 'realtime,storage-api,imgproxy,postgres-meta,studio,logflare,vector,supavisor'])
  const config = JSON.parse(cli(['status', '--output', 'json']))
  const runtimeImages = Object.fromEntries(['auth', 'rest', 'db', 'edge_runtime'].map(name => [name, execFileSync('docker', ['inspect', '--format', '{{.Config.Image}}', `supabase_${name}_${projectId}`], { encoding: 'utf8' }).trim()]))
  assert.ok(runtimeImages.auth.endsWith(`:${targetAuth}`) && runtimeImages.rest.endsWith(`:${targetRest}`), 'Auth and PostgREST must match the self-hosted target versions')
  assert.equal(config.API_URL, api, 'Refusing a non-local backend')
  secrets.push(config.SERVICE_ROLE_KEY)
  const admin = createClient(api, config.SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
  const accounts = []
  for (const role of ['owner', 'other']) {
    const email = `${role}-${randomUUID()}@example.test`
    const password = `Local-${randomUUID()}!`
    secrets.push(password)
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true })
    assert.equal(error, null, 'Synthetic account creation failed')
    accounts.push({ role, email, password, id: data.user.id })
  }
  const providerFile = path.join(workdir, 'functions.env')
  const patientId = await seedPreviewPatient({ api, anonKey: config.ANON_KEY, account: accounts.find(account => account.role === 'owner') })
  await writeFile(providerFile, Object.entries({ ...providers, LLM_PROVIDER_SETTINGS_ENCRYPTION_KEY: randomBytes(32).toString('hex') }).map(([key, value]) => `${key}=${JSON.stringify(value)}`).join('\n'), { mode: 0o600 })
  const functions = spawn('supabase', ['functions', 'serve', '--workdir', workdir, '--env-file', providerFile], { env: cleanEnv, stdio: ['ignore', 'ignore', 'pipe'] })
  children.push(functions)
  functions.stderr.on('data', data => { if (/error|failed/i.test(String(data))) console.error(scrub(data)) })
  await ready(`${api}/functions/v1/llm-proxy`, 401, functions)
  const vite = spawn(process.execPath, ['--input-type=module', '--eval', `import { createServer } from 'vite'; const s = await createServer({ configFile:'config/vite.config.ts', envDir:false, server:{host:'127.0.0.1',port:5192,strictPort:true,watch:{ignored:['**/work/**','**/output/**']}} }); await s.listen();`], {
    cwd: root, stdio: ['ignore', 'ignore', 'pipe'], env: { ...cleanEnv, VITE_SUPABASE_URL: api, VITE_SUPABASE_ANON_KEY: config.ANON_KEY, VITE_SUPABASE_EDGE_FUNCTION_URL: `${api}/functions/v1`, VITE_SUPABASE_AUTH_STORAGE_KEY: projectId, VITE_GOOGLE_OAUTH_ENABLED: 'false', VITE_SUPABASE_WECHAT_PROVIDER: '' },
  })
  children.push(vite)
  vite.stderr.on('data', data => console.error(scrub(data)))
  await ready(`${site}/login`, 200, vite)
  const fixture = path.join(workdir, 'fixture.json')
  await writeFile(fixture, JSON.stringify({ projectId, site, api, patientId, anonKey: config.ANON_KEY, serviceRoleKey: config.SERVICE_ROLE_KEY, accounts, runtimeImages, providerConfigured: Boolean(providers.DEEPSEEK_API_KEY) }, null, 2), { mode: 0o600 })
  console.log(`READY ${site}/login\nPrivate synthetic fixture: ${fixture}\nReal provider: ${Boolean(providers.DEEPSEEK_API_KEY)}. No external email. Stop this process to remove only this test project.`)
  try { await delay(2 * 60 * 60 * 1000, undefined, { signal: interrupted.signal }) } catch (error) { if (!interrupted.signal.aborted) throw error }
} catch (error) {
  console.error(scrub(error.stderr ? String(error.stderr).slice(-2500) : error.message))
  process.exitCode = 1
} finally {
  for (const child of children) child.kill('SIGTERM')
  if (started) {
    try { cli(['stop', '--project-id', projectId, '--no-backup']); await rm(workdir, { recursive: true, force: true }) }
    catch { console.error(`Cleanup incomplete; retain ${workdir} and remove only ${projectId}.`); process.exitCode = 1 }
  } else if (workdir) await rm(workdir, { recursive: true, force: true })
}
