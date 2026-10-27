/**
 * [INPUT]: Node 22、Docker、Supabase CLI、当前迁移和邮件模板；--smtp-env 显式读取仓库外私有配置。
 * [OUTPUT]: 目标 Auth 版本的 Mailpit/旧匿名兼容验收；真实 SMTP 模式等待确认、自选密码及登录，不读取用户新密码。
 * [POS]: 邮箱认证操作手册的可重复验证入口；不读取项目环境文件，不接触线上账户与病历。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { chmod, cp, mkdir, mkdtemp, readFile, realpath, rm, stat, writeFile } from 'node:fs/promises'
import { createServer as createNetServer } from 'node:net'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { parseArgs, parseEnv } from 'node:util'
import { createClient } from '@supabase/supabase-js'

const root = path.resolve(import.meta.dirname, '..')
const { values: options } = parseArgs({ options: { serve: { type: 'boolean' }, 'smtp-env': { type: 'string' } } })
const keep = options.serve === true
let smtp
let testAccountFile
let ownsTestAccountFile = false
const secrets = []
if (options['smtp-env'] !== undefined) {
  assert.ok(path.isAbsolute(options['smtp-env']), '--smtp-env requires an absolute private-file path')
  const filename = await realpath(options['smtp-env'])
  assert.ok(!filename.startsWith(`${root}/`), 'SMTP credentials must be outside the repository')
  const info = await stat(filename)
  assert.ok(info.isFile() && (info.mode & 0o077) === 0, 'SMTP file must be private (mode 0600)')
  smtp = parseEnv(await readFile(filename, 'utf8'))
  for (const name of ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_ADMIN_EMAIL', 'SMTP_SENDER_NAME', 'SMTP_TEST_TO']) {
    assert.ok(smtp[name]?.trim(), `Missing ${name} in the private SMTP file`)
  }
  assert.match(smtp.SMTP_TEST_TO, /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/, 'A single test recipient is required')
  assert.equal(smtp.SMTP_USER, smtp.SMTP_ADMIN_EMAIL, 'Use the verified sending mailbox')
  assert.ok(['465', '587'].includes(smtp.SMTP_PORT), 'Use a TLS-capable SMTP port')
  secrets.push(smtp.SMTP_PASS, smtp.SMTP_TEST_TO)
  testAccountFile = path.join(path.dirname(filename), `auth-email-test-${process.pid}.json`)
}
const projectId = `myoncode-auth-check-${process.pid}`
const mailRunLabel = new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(new Date())
const site = 'http://127.0.0.1:5191'
const freshLoginSite = 'http://localhost:5191'
const api = 'http://127.0.0.1:55431'
const inbox = 'http://127.0.0.1:55434'
const checks = []
const clients = []
const proof = path.join(root, 'output/auth-email')
let vite
const interrupted = new AbortController()
process.once('SIGINT', () => interrupted.abort())
process.once('SIGTERM', () => interrupted.abort())
await mkdir(path.join(root, 'work'), { recursive: true })
const workdir = await mkdtemp(path.join(root, 'work/auth-check-'))
await chmod(workdir, 0o700)
const local = path.join(workdir, 'supabase')
await mkdir(local)

function cli(args) {
  return execFileSync('supabase', [...args, '--workdir', workdir], {
    encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 8 * 1024 * 1024,
    env: { ...process.env, ...(smtp ? { MYONCODE_TEST_SMTP_PASS: smtp.SMTP_PASS } : {}) },
  })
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
function localSql(sql) {
  return execFileSync('docker', ['exec', `supabase_db_${projectId}`, 'psql', '-U', 'postgres', '-d', 'postgres', '-Atc', sql], { encoding: 'utf8' }).trim()
}
function userState(id) {
  assert.match(id, /^[a-f0-9-]{36}$/)
  return JSON.parse(localSql(`select row_to_json(s) from (select email_confirmed_at, encrypted_password, recovery_token from auth.users where id = '${id}') s`))
}
function passwordSessionIds(id) {
  assert.match(id, /^[a-f0-9-]{36}$/)
  const result = localSql(`select s.id from auth.sessions s join auth.mfa_amr_claims a on a.session_id = s.id where s.user_id = '${id}' and a.authentication_method = 'password' order by s.id`)
  return result ? result.split('\n') : []
}
async function checkLegacyAnonymous(key, authImage) {
  // 在同一隔离库短暂模拟旧开关；只给本机分配端口，绝不读取线上配置。
  const legacyName = `${projectId}-legacy-auth`
  const legacyFile = path.join(workdir, 'legacy-auth.env')
  const legacySite = 'http://127.0.0.1:55435'
  const original = JSON.parse(execFileSync('docker', ['inspect', '--format', '{{json .Config.Env}}', `supabase_auth_${projectId}`], { encoding: 'utf8' }))
  const env = original.filter(value => !value.startsWith('GOTRUE_EXTERNAL_ANONYMOUS_USERS_ENABLED='))
  env.push('GOTRUE_EXTERNAL_ANONYMOUS_USERS_ENABLED=true')
  await writeFile(legacyFile, env.join('\n'), { mode: 0o600 })
  let ownsContainer = false
  try {
    execFileSync('docker', ['run', '--detach', '--rm', '--name', legacyName, '--network', `supabase_network_${projectId}`, '--publish', '127.0.0.1:55435:9999', '--env-file', legacyFile, authImage], { stdio: ['ignore', 'pipe', 'pipe'] })
    ownsContainer = true
    let available = false
    for (let i = 0; i < 40; i++) {
      try { if ((await fetch(`${legacySite}/health`)).ok) { available = true; break } } catch { /* 等待隔离旧入口。 */ }
      await delay(250)
    }
    assert.ok(available, 'Isolated legacy Auth did not become ready')
    const response = await fetch(`${legacySite}/signup`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: key }, body: '{}' })
    assert.equal(response.status, 200, 'Isolated legacy anonymous signup failed')
    const legacy = await response.json()
    assert.match(legacy.user.id, /^[a-f0-9-]{36}$/)
    secrets.push(legacy.refresh_token)
    const patient = randomUUID()
    localSql(`insert into public.patients (id,user_id,basic_info) values ('${patient}','${legacy.user.id}','{"name":"旧匿名虚构病例"}'::jsonb)`)
    execFileSync('docker', ['stop', legacyName], { stdio: ['ignore', 'pipe', 'pipe'] })
    ownsContainer = false
    const restored = authClient(key)
    const session = requireSuccess(await restored.auth.refreshSession({ refresh_token: legacy.refresh_token }), 'legacy anonymous refresh')
    assert.equal(session.user.id, legacy.user.id)
    assert.equal(session.user.is_anonymous, true)
    const record = requireSuccess(await restored.from('patients').select('id,basic_info').eq('id', patient).single(), 'legacy patient read')
    assert.equal(record.basic_info.name, '旧匿名虚构病例')
    assert.equal((await authClient(key).auth.signInAnonymously()).error?.code, 'anonymous_provider_disabled')
    pass('Existing anonymous session refreshes with the same uid and reads its preserved patient after new anonymous signup is disabled')
  } finally {
    if (ownsContainer) execFileSync('docker', ['rm', '-f', legacyName], { stdio: ['ignore', 'pipe', 'pipe'] })
    await rm(legacyFile, { force: true })
  }
}
async function holdPreview(message) {
  if (interrupted.signal.aborted) return
  console.log(message)
  try { await delay(30 * 60 * 1000, undefined, { signal: interrupted.signal }) } catch (error) {
    if (!interrupted.signal.aborted) throw error
  }
}
async function recordIncompleteRun(status) {
  if (!smtp) return
  await mkdir(proof, { recursive: true })
  await writeFile(path.join(proof, 'real-smtp-report.json'), JSON.stringify({ status, checkedAt: new Date().toISOString(), projectId, checks, productionChanged: false }, null, 2))
}
async function waitForUserStep(check, message) {
  console.log(`WAIT ${message}`)
  for (let i = 0; i < 900; i++) {
    interrupted.signal.throwIfAborted()
    if (check()) return
    await delay(2000, undefined, { signal: interrupted.signal })
  }
  throw new Error('Timed out waiting for the user in the isolated preview')
}
async function startPreview(key) {
  await new Promise((resolve, reject) => {
    const probe = createNetServer()
    probe.once('error', reject)
    probe.listen(5191, '127.0.0.1', () => probe.close(resolve))
  })
  const previewCode = `import { createServer } from 'vite';
    const server = await createServer({ configFile: 'config/vite.config.ts', envDir: false,
      server: { host: '127.0.0.1', port: 5191, strictPort: true } });
    await server.listen();`
  vite = spawn(process.execPath, ['--input-type=module', '--eval', previewCode], {
    cwd: root, stdio: ['ignore', 'ignore', 'ignore'],
    env: { ...Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^(VITE_|SMTP_|GOTRUE_SMTP_|MYONCODE_TEST_SMTP_)/.test(name))), VITE_SUPABASE_URL: api, VITE_SUPABASE_ANON_KEY: key, VITE_SUPABASE_EDGE_FUNCTION_URL: `${api}/functions/v1`, VITE_SUPABASE_AUTH_STORAGE_KEY: projectId, VITE_GOOGLE_OAUTH_ENABLED: 'false', VITE_SUPABASE_WECHAT_PROVIDER: '' },
  })
  let spawnError
  vite.once('error', error => { spawnError = error })
  for (let i = 0; i < 80; i++) {
    if (spawnError || vite.exitCode !== null) throw new Error('Isolated frontend failed to start')
    try { if ((await fetch(`${site}/login`)).ok) return } catch { /* 等待前端监听。 */ }
    await delay(250)
  }
  throw new Error('Isolated frontend did not become ready')
}
async function cleanup() {
  vite?.kill('SIGTERM')
  for (const client of clients) await client.auth.stopAutoRefresh()
  try {
    cli(['stop', '--project-id', projectId, '--no-backup'])
    await rm(workdir, { recursive: true, force: true })
    if (ownsTestAccountFile) await rm(testAccountFile, { force: true })
  } catch {
    process.exitCode = 1
    console.error(`Could not remove this isolated project. Configuration retained at ${workdir}; clean up only ${projectId}.`)
  }
}

try {
  await recordIncompleteRun('running')
  console.log(`Isolated project: ${projectId}`)
  await cp(path.join(root, 'supabase/migrations'), path.join(local, 'migrations'), { recursive: true })
  await cp(path.join(root, 'ops/self-hosted/email'), path.join(local, 'templates'), { recursive: true })
  const targetAuthTag = (await readFile(path.join(root, 'ops/self-hosted/docker-compose.yml'), 'utf8')).match(/image: supabase\/gotrue:([^\s]+)/)?.[1]
  assert.ok(targetAuthTag, 'Self-hosted Auth version must be explicit')
  await mkdir(path.join(local, '.temp'), { recursive: true })
  await writeFile(path.join(local, '.temp/gotrue-version'), `${targetAuthTag}\n`)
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
${smtp ? `[auth.email.smtp]
enabled = true
host = ${JSON.stringify(smtp.SMTP_HOST)}
port = ${smtp.SMTP_PORT}
user = ${JSON.stringify(smtp.SMTP_USER)}
pass = "env(MYONCODE_TEST_SMTP_PASS)"
admin_email = ${JSON.stringify(smtp.SMTP_ADMIN_EMAIL)}
sender_name = ${JSON.stringify(smtp.SMTP_SENDER_NAME)}
` : ''}
[auth.email.template.confirmation]
subject = "确认你的知见邮箱${smtp ? `（本机验证 ${mailRunLabel}）` : ''}"
content_path = "./supabase/templates/confirmation.html"
[auth.email.template.recovery]
subject = "重置知见密码${smtp ? `（本机验证 ${mailRunLabel}）` : ''}"
content_path = "./supabase/templates/recovery.html"
[auth.rate_limit]
email_sent = ${smtp ? 10 : 100}
[auth.sms]
enable_signup = false
[analytics]
enabled = false
[edge_runtime]
enabled = false
`)
  console.log(`Starting disposable Supabase with ${smtp ? 'explicit external SMTP' : 'local SMTP capture'}…`)
  cli(['start', '--exclude', 'realtime,storage-api,imgproxy,postgres-meta,studio,edge-runtime,logflare,vector,supavisor'])
  const authImage = execFileSync('docker', ['inspect', '--format', '{{.Config.Image}}', `supabase_auth_${projectId}`], { encoding: 'utf8' }).trim()
  assert.ok(authImage.endsWith(`:${targetAuthTag}`), 'Isolated Auth must match the self-hosted target version')
  const config = JSON.parse(cli(['status', '--output', 'json']))
  assert.equal(config.API_URL, api, 'Refusing a non-local Auth target')
  const key = config.ANON_KEY
  assert.ok(key)
  const email = smtp?.SMTP_TEST_TO ?? `auth-${randomUUID()}@example.test`
  const password = `Before-${randomUUID()}!`
  const newPassword = `After-${randomUUID()}!`
  secrets.push(password, newPassword)
  if (smtp) {
    await writeFile(testAccountFile, JSON.stringify({ note: '仅用于本机隔离验证，不是邮箱密码。恢复页可自选一个临时新密码，保存后在 freshLoginSite 使用该密码登录；无需把密码告知 Agent。清理时删除本文件。', site, freshLoginSite, email, initialPassword: password }, null, 2), { mode: 0o600, flag: 'wx' })
    ownsTestAccountFile = true
    await startPreview(key)
    console.log(`Temporary test account: ${testAccountFile}\nBrowser preview: ${site}/login`)
  }
  const registration = authClient(key)
  const created = requireSuccess(await registration.auth.signUp({ email, password, options: { emailRedirectTo: `${site}/auth/callback` } }), 'signup')
  assert.ok(created.user?.id)
  assert.equal(created.session, null)
  const userId = created.user.id
  pass('Registration waits for email confirmation; it does not auto-confirm')
  const blocked = await registration.auth.signInWithPassword({ email, password })
  assert.equal(blocked.error?.code, 'email_not_confirmed')
  pass('Unconfirmed accounts cannot sign in')
  if (smtp) {
    // An automatic resend invalidates the first email while the user may be opening it.
    // Cover resend in Mailpit; send only one clearly labelled confirmation in the interactive run.
    await waitForUserStep(() => Boolean(userState(userId).email_confirmed_at), `Open the confirmation email labelled ${mailRunLabel} on this Mac and click its confirmation link.`)
    pass('External confirmation sent; user confirmed through the isolated frontend without a PKCE verifier')
  } else {
    const firstConfirmation = await emailLink(email, 'email')
    await delay(1100)
    requireSuccess(await registration.auth.resend({ type: 'signup', email, options: { emailRedirectTo: `${site}/auth/callback` } }), 'resend')
    const { url: confirmation } = await emailLink(email, 'email', firstConfirmation.id)
    const confirmed = authClient(key)
    const superseded = await confirmed.auth.verifyOtp({ token_hash: firstConfirmation.url.searchParams.get('token_hash'), type: 'email' })
    assert.equal(superseded.error?.code, 'otp_expired', 'Resend must invalidate the older confirmation link')
    const signed = requireSuccess(await confirmed.auth.verifyOtp({ token_hash: confirmation.searchParams.get('token_hash'), type: 'email' }), 'confirm')
    assert.equal(signed.session?.user.id, userId)
    pass('Resend invalidates the older link; the latest confirmation works in a fresh client without a PKCE verifier')
    requireSuccess(await confirmed.auth.signOut(), 'signout')
  }
  const login = authClient(key)
  assert.equal(requireSuccess(await login.auth.signInWithPassword({ email, password }), 'login').user.id, userId)
  pass('Confirmed email/password signs into the original account')
  requireSuccess(await login.auth.signOut(), 'signout')
  const previousPasswordSessions = new Set(passwordSessionIds(userId))
  requireSuccess(await login.auth.resetPasswordForEmail(email, { redirectTo: `${site}/auth/reset-password` }), 'request recovery')
  let recoveryToken
  if (smtp) {
    const beforeRecovery = userState(userId)
    recoveryToken = beforeRecovery.recovery_token
    assert.ok(recoveryToken, 'Recovery token must be issued by this isolated Auth service')
    secrets.push(recoveryToken)
    assert.ok(!passwordSessionIds(userId).some(id => !previousPasswordSessions.has(id)), 'A recovery link must not count as a new password sign-in')
    await waitForUserStep(() => userState(userId).encrypted_password !== beforeRecovery.encrypted_password, 'Open the recovery email on this Mac and save a temporary password of your own choice. Do not send it to the agent.')
  } else {
    const { url: recovery } = await emailLink(email, 'recovery')
    recoveryToken = recovery.searchParams.get('token_hash')
    const recovered = authClient(key)
    assert.equal(requireSuccess(await recovered.auth.verifyOtp({ token_hash: recoveryToken, type: 'recovery' }), 'verify recovery').user.id, userId)
    assert.ok(!passwordSessionIds(userId).some(id => !previousPasswordSessions.has(id)), 'A recovery session must not count as a new password sign-in')
    requireSuccess(await recovered.auth.updateUser({ password: newPassword }), 'update password')
    requireSuccess(await recovered.auth.signOut(), 'signout')
  }
  const retried = authClient(key)
  assert.equal((await retried.auth.signInWithPassword({ email, password })).error?.code, 'invalid_credentials')
  if (smtp) {
    await waitForUserStep(() => passwordSessionIds(userId).some(id => !previousPasswordSessions.has(id)), `Saved password detected; old password is rejected. Sign in at ${freshLoginSite}/login with the password you just chose. This origin has separate browser storage.`)
  } else {
    assert.equal(requireSuccess(await retried.auth.signInWithPassword({ email, password: newPassword }), 'new password login').user.id, userId)
    assert.ok(passwordSessionIds(userId).some(id => !previousPasswordSessions.has(id)), 'A new password login must create a password-authenticated session for the original user')
  }
  pass('Recovery email → new password → old password rejected → new password signs in')
  const replay = authClient(key)
  assert.ok((await replay.auth.verifyOtp({ token_hash: recoveryToken, type: 'recovery' })).error)
  pass('A consumed recovery link cannot be replayed')
  assert.equal((await replay.auth.signInAnonymously()).error?.code, 'anonymous_provider_disabled')
  pass('The isolated service rejects new anonymous accounts')
  if (!smtp) await checkLegacyAnonymous(key, authImage)
  const count = localSql('select count(*) from auth.users; select count(*) from auth.users where is_anonymous; select count(*) from public.patients;').split('\n')
  assert.deepEqual(count, smtp ? ['1', '0', '0'] : ['2', '1', '1'])
  pass(smtp ? 'One isolated test identity, zero anonymous identities, zero patient records' : 'Only one email identity plus the explicitly seeded legacy anonymous identity and synthetic patient')
  await mkdir(proof, { recursive: true })
  await writeFile(path.join(proof, smtp ? 'real-smtp-report.json' : 'report.json'), JSON.stringify({ status: 'passed', checkedAt: new Date().toISOString(), projectId, authImage, checks, counts: { emailUsers: 1, anonymousUsers: smtp ? 0 : 1, patients: smtp ? 0 : 1 }, externalDelivery: smtp ? { host: smtp.SMTP_HOST, recipientDomain: email.split('@')[1], requestedMessages: 2, mailRunLabel, resend: 'covered-by-local-capture-only', confirmationAndRecovery: 'completed-through-browser', newPasswordLogin: 'observed-new-password-session-for-original-user', productionChanged: false } : 'not-configured', templates: ['confirmation.html', 'recovery.html'] }, null, 2))
  if (keep || smtp) {
    if (!vite) await startPreview(key)
    await holdPreview(`Browser preview: ${site}/login\n${smtp ? 'External SMTP is active for this isolated test.' : `Local test inbox: ${inbox}\nNo real email is sent.`} Keeping the result available for up to 30 minutes; Ctrl-C removes this isolated project.`)
  }
} catch (error) {
  // CLI logs may include local credentials; print only a scrubbed diagnostic tail.
  let detail = error.stderr ? String(error.stderr).slice(-3500) : error.message
  for (const secret of secrets) detail = detail?.replaceAll(secret, '[redacted]')
  console.error(detail?.replace(/eyJ[\w.-]+/g, '[redacted-token]').replace(/postgres(?:ql)?:\/\/\S+/g, '[redacted-db-url]').replace(/token_hash=[^\s&]+/g, 'token_hash=[redacted]'))
  process.exitCode = 1
  await recordIncompleteRun('incomplete')
  if (smtp && vite?.exitCode === null) {
    await holdPreview(`Verification is incomplete. Keeping only ${projectId} and its preview for diagnosis for up to 30 minutes; Ctrl-C cleans it up.`)
  }
} finally {
  await cleanup()
}
