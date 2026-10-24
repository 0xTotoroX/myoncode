/**
 * [INPUT]: Node 22、Docker、Supabase CLI、当前迁移和邮件模板；仅使用新建的本机项目。
 * [OUTPUT]: 真实 Auth → SMTP → Mailpit → 确认/改密验收；--serve 保留本次隔离前端供浏览器复验。
 * [POS]: 邮箱认证操作手册的可重复验证入口；不读取项目环境文件，不接触线上账户与病历。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { cp, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { createClient } from '@supabase/supabase-js'

const root = path.resolve(import.meta.dirname, '..')
const keep = process.argv.includes('--serve')
const projectId = `myoncode-auth-check-${process.pid}`
const site = 'http://127.0.0.1:5191'
const api = 'http://127.0.0.1:55431'
const inbox = 'http://127.0.0.1:55434'
const checks = []
const clients = []
let vite
await mkdir(path.join(root, 'work'), { recursive: true })
const workdir = await mkdtemp(path.join(root, 'work/auth-check-'))
const local = path.join(workdir, 'supabase')
await mkdir(local)

function cli(args) {
  return execFileSync('supabase', [...args, '--workdir', workdir], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 8 * 1024 * 1024 })
}
function pass(message) { checks.push(message); console.log(`PASS ${message}`) }
function requireSuccess(result, step) { assert.equal(result.error, null, `${step}: ${result.error?.code ?? 'failed'}`); return result.data }
function authClient(key) {
  const client = createClient(api, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, flowType: 'pkce' } })
  clients.push(client)
  return client
}
async function emailLink(email, type, excludeId) {
  for (let i = 0; i < 40; i++) {
    const list = await (await fetch(`${inbox}/api/v1/messages`)).json()
    for (const item of list.messages ?? []) {
      if (item.ID === excludeId || !item.To?.some(to => to.Address === email)) continue
      const message = await (await fetch(`${inbox}/api/v1/message/${item.ID}`)).json()
      const href = message.HTML?.match(/href="([^"]+)"/)?.[1]?.replaceAll('&amp;', '&')
      if (!href) continue
      const url = new URL(href)
      if (url.searchParams.get('type') === type) {
        assert.equal(url.origin, site, 'Email may only return to the isolated frontend')
        assert.equal(url.pathname, type === 'recovery' ? '/auth/reset-password' : '/auth/callback')
        assert.ok(url.searchParams.get('token_hash'), 'Email must contain a verification token')
        return { url, id: item.ID }
      }
    }
    await delay(250)
  }
  throw new Error(`Mailpit did not receive the ${type} email`)
}
async function cleanup() {
  vite?.kill('SIGTERM')
  for (const client of clients) await client.auth.stopAutoRefresh()
  try {
    cli(['stop', '--project-id', projectId, '--no-backup'])
    await rm(workdir, { recursive: true, force: true })
  } catch {
    process.exitCode = 1
    console.error(`Could not remove this isolated project. Configuration retained at ${workdir}; clean up only ${projectId}.`)
  }
}

try {
  console.log(`Isolated project: ${projectId}`)
  await cp(path.join(root, 'supabase/migrations'), path.join(local, 'migrations'), { recursive: true })
  await cp(path.join(root, 'ops/self-hosted/email'), path.join(local, 'templates'), { recursive: true })
  await writeFile(path.join(local, 'config.toml'), `project_id = "${projectId}"
[api]
enabled = true
port = 55431
schemas = ["public", "graphql_public"]
extra_search_path = ["public", "extensions"]
[db]
port = 55432
shadow_port = 55430
major_version = 17
[db.seed]
enabled = false
[studio]
enabled = false
[local_smtp]
enabled = true
port = 55434
[auth]
enabled = true
site_url = "${site}"
additional_redirect_urls = ["${site}/auth/callback", "${site}/auth/reset-password"]
enable_signup = true
enable_anonymous_sign_ins = false
minimum_password_length = 6
[auth.email]
enable_signup = true
enable_confirmations = true
max_frequency = "1s"
[auth.email.template.confirmation]
subject = "确认你的知见邮箱"
content_path = "./supabase/templates/confirmation.html"
[auth.email.template.recovery]
subject = "重置知见密码"
content_path = "./supabase/templates/recovery.html"
[auth.rate_limit]
email_sent = 100
[auth.sms]
enable_signup = false
[analytics]
enabled = false
[edge_runtime]
enabled = false
`)
  console.log('Starting disposable Supabase and local SMTP capture…')
  cli(['start', '--exclude', 'realtime,storage-api,imgproxy,postgres-meta,studio,edge-runtime,logflare,vector,supavisor'])
  const config = JSON.parse(cli(['status', '--output', 'json']))
  assert.equal(config.API_URL, api, 'Refusing a non-local Auth target')
  const key = config.ANON_KEY
  assert.ok(key)
  const email = `auth-${randomUUID()}@example.test`
  const password = `Before-${randomUUID()}!`
  const newPassword = `After-${randomUUID()}!`
  const registration = authClient(key)
  const created = requireSuccess(await registration.auth.signUp({ email, password, options: { emailRedirectTo: `${site}/auth/callback` } }), 'signup')
  assert.ok(created.user?.id)
  assert.equal(created.session, null)
  const userId = created.user.id
  pass('Registration waits for email confirmation; it does not auto-confirm')
  const blocked = await registration.auth.signInWithPassword({ email, password })
  assert.equal(blocked.error?.code, 'email_not_confirmed')
  pass('Unconfirmed accounts cannot sign in')
  const firstConfirmation = await emailLink(email, 'email')
  await delay(1100)
  requireSuccess(await registration.auth.resend({ type: 'signup', email, options: { emailRedirectTo: `${site}/auth/callback` } }), 'resend')
  const { url: confirmation } = await emailLink(email, 'email', firstConfirmation.id)
  const confirmed = authClient(key)
  const signed = requireSuccess(await confirmed.auth.verifyOtp({ token_hash: confirmation.searchParams.get('token_hash'), type: 'email' }), 'confirm')
  assert.equal(signed.session?.user.id, userId)
  pass('SMTP confirmation/resend links work in a fresh client without a PKCE verifier')
  requireSuccess(await confirmed.auth.signOut(), 'signout')
  const login = authClient(key)
  assert.equal(requireSuccess(await login.auth.signInWithPassword({ email, password }), 'login').user.id, userId)
  pass('Confirmed email/password signs into the original account')
  requireSuccess(await login.auth.signOut(), 'signout')
  requireSuccess(await login.auth.resetPasswordForEmail(email, { redirectTo: `${site}/auth/reset-password` }), 'request recovery')
  const { url: recovery } = await emailLink(email, 'recovery')
  const recovered = authClient(key)
  assert.equal(requireSuccess(await recovered.auth.verifyOtp({ token_hash: recovery.searchParams.get('token_hash'), type: 'recovery' }), 'verify recovery').user.id, userId)
  requireSuccess(await recovered.auth.updateUser({ password: newPassword }), 'update password')
  requireSuccess(await recovered.auth.signOut(), 'signout')
  const retried = authClient(key)
  assert.equal((await retried.auth.signInWithPassword({ email, password })).error?.code, 'invalid_credentials')
  assert.equal(requireSuccess(await retried.auth.signInWithPassword({ email, password: newPassword }), 'new password login').user.id, userId)
  pass('Recovery email → new password → old password rejected → new password signs in')
  const replay = authClient(key)
  assert.ok((await replay.auth.verifyOtp({ token_hash: recovery.searchParams.get('token_hash'), type: 'recovery' })).error)
  pass('A consumed recovery link cannot be replayed')
  assert.equal((await replay.auth.signInAnonymously()).error?.code, 'anonymous_provider_disabled')
  pass('The isolated service rejects new anonymous accounts')
  const count = execFileSync('docker', ['exec', `supabase_db_${projectId}`, 'psql', '-U', 'postgres', '-d', 'postgres', '-Atc', 'select count(*) from auth.users; select count(*) from auth.users where is_anonymous; select count(*) from public.patients;'], { encoding: 'utf8' }).trim().split('\n')
  assert.deepEqual(count, ['1', '0', '0'])
  pass('One synthetic email identity, zero anonymous identities, zero patient records')
  const proof = path.join(root, 'output/auth-email')
  await mkdir(proof, { recursive: true })
  await writeFile(path.join(proof, 'report.json'), JSON.stringify({ checkedAt: new Date().toISOString(), projectId, checks, counts: { emailUsers: 1, anonymousUsers: 0, patients: 0 }, externalDelivery: 'not-configured', templates: ['confirmation.html', 'recovery.html'] }, null, 2))
  if (keep) {
    const previewCode = `import { createServer } from 'vite';
      const server = await createServer({ configFile: 'config/vite.config.ts', envDir: false,
        server: { host: '127.0.0.1', port: 5191, strictPort: true } });
      await server.listen();`
    vite = spawn(process.execPath, ['--input-type=module', '--eval', previewCode], {
      cwd: root, stdio: ['ignore', 'ignore', 'ignore'],
      env: { ...Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('VITE_'))), VITE_SUPABASE_URL: api, VITE_SUPABASE_ANON_KEY: key, VITE_SUPABASE_EDGE_FUNCTION_URL: `${api}/functions/v1`, VITE_SUPABASE_AUTH_STORAGE_KEY: projectId, VITE_GOOGLE_OAUTH_ENABLED: 'false', VITE_SUPABASE_WECHAT_PROVIDER: '' },
    })
    console.log(`Browser preview: ${site}/login\nLocal test inbox: ${inbox}\nNo real email is sent. Ctrl-C removes this isolated project.`)
    await new Promise((resolve, reject) => {
      process.once('SIGINT', resolve)
      process.once('SIGTERM', resolve)
      vite.once('error', reject)
      vite.once('exit', (code) => code ? reject(new Error(`Isolated frontend exited with code ${code}`)) : resolve())
    })
  }
} catch (error) {
  // CLI logs may include local credentials; print only a scrubbed diagnostic tail.
  const detail = error.stderr ? String(error.stderr).slice(-3500).replace(/eyJ[\w.-]+/g, '[redacted-token]').replace(/postgres(?:ql)?:\/\/\S+/g, '[redacted-db-url]') : error.message
  console.error(detail)
  process.exitCode = 1
} finally {
  await cleanup()
}
