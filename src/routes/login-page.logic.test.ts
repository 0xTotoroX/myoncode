/**
 * [INPUT]: 依赖 vitest 的 Supabase auth mock，依赖 ./login-page.logic 的认证动作函数。
 * [OUTPUT]: 对外提供登录、注册、重置密码、重发确认邮件与 Google OAuth 的行为回归测试。
 * [POS]: routes 的登录逻辑测试文件，约束 /login 容器调用 Supabase Auth 时的参数、反馈文案、模式跳转与 Google OAuth 分支。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { copy, getCopy } from '@/lib/copy'
import { describe, expect, it, vi } from 'vitest'

import {
  resendEmailConfirmation,
  startGoogleAuth,
  submitEmailAuth,
  type LoginAuthClient,
} from './login-page.logic'

function createAuthClient(overrides: Partial<LoginAuthClient> = {}): LoginAuthClient {
  return {
    resetPasswordForEmail: vi.fn().mockResolvedValue({ error: null }),
    resend: vi.fn().mockResolvedValue({ error: null }),
    signInWithOAuth: vi.fn().mockResolvedValue({ error: null }),
    signInWithPassword: vi.fn().mockResolvedValue({ error: null }),
    signUp: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
    ...overrides,
  }
}

describe('login page auth logic', () => {
  it('submits email/password login and returns workspace-entry feedback on success', async () => {
    const auth = createAuthClient()

    const result = await submitEmailAuth({
      auth,
      email: 'doctor@example.com',
      mode: 'login',
      password: 'clinical-key',
    })

    expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'doctor@example.com',
      password: 'clinical-key',
    })
    expect(result).toEqual({
      authenticated: true,
      feedback: { message: '认证成功，正在进入工作区。', tone: 'neutral' },
    })
  })

  it('maps email/password login errors to a credential-specific feedback message', async () => {
    const auth = createAuthClient({
      signInWithPassword: vi.fn().mockResolvedValue({ error: new Error('invalid credentials') }),
    })

    const result = await submitEmailAuth({
      auth,
      email: 'doctor@example.com',
      mode: 'login',
      password: 'wrong-key',
    })

    expect(result.feedback).toEqual({
      message: '邮箱或密码错误，请重新确认后再试。',
      tone: 'error',
    })
  })

  it('reports incomplete signup responses without asking to disable email confirmation', async () => {
    const auth = createAuthClient({
      signUp: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
    })

    const result = await submitEmailAuth({
      auth,
      email: 'new-doctor@example.com',
      mode: 'sign-up',
      password: 'clinical-key',
    })

    expect(auth.signUp).toHaveBeenCalledWith({
      email: 'new-doctor@example.com',
      password: 'clinical-key',
    })
    expect(result).toEqual({
      feedback: { message: '暂时无法完成注册，请稍后再试。', tone: 'error' },
    })
  })

  it('creates the account and enters the workspace when signup returns an active session', async () => {
    const auth = createAuthClient({
      signUp: vi.fn().mockResolvedValue({ data: { session: { access_token: 'token' } }, error: null }),
    })

    const result = await submitEmailAuth({
      auth,
      email: 'new-doctor@example.com',
      mode: 'sign-up',
      password: 'clinical-key',
    })

    expect(result).toEqual({
      authenticated: true,
      clearPassword: true,
      feedback: { message: '注册成功，正在进入工作区。', tone: 'neutral' },
    })
  })

  it('requests password reset with an explicit redirect URL and no password payload', async () => {
    const auth = createAuthClient()

    const result = await submitEmailAuth({
      auth,
      email: 'doctor@example.com',
      mode: 'password-reset',
      password: '',
      passwordResetRedirectTo: 'http://localhost:5173/login',
    })

    expect(auth.resetPasswordForEmail).toHaveBeenCalledWith('doctor@example.com', {
      redirectTo: 'http://localhost:5173/login',
    })
    expect(auth.signInWithPassword).not.toHaveBeenCalled()
    expect(result).toEqual({
      feedback: { message: getCopy(copy.authFeedback.resetSent, 'zh'), tone: 'success' },
      nextMode: 'login',
    })
  })

  it('returns neutral account-existence feedback only when password reset mail is accepted', async () => {
    const auth = createAuthClient({
      resetPasswordForEmail: vi.fn().mockResolvedValue({ error: new Error('smtp unavailable') }),
    })

    const result = await submitEmailAuth({
      auth,
      email: 'doctor@example.com',
      mode: 'password-reset',
      password: '',
      passwordResetRedirectTo: 'http://localhost:5173/login',
    })

    expect(result).toEqual({
      feedback: { message: '暂时无法发送重置邮件，请稍后再试。', tone: 'error' },
    })
  })

  it('starts Google OAuth with the public callback URL and account chooser prompt', async () => {
    const auth = createAuthClient()

    const result = await startGoogleAuth(auth, 'http://localhost:5173/auth/callback')

    expect(auth.signInWithOAuth).toHaveBeenCalledWith({
      options: {
        queryParams: { prompt: 'select_account' },
        redirectTo: 'http://localhost:5173/auth/callback',
      },
      provider: 'google',
    })
    expect(result).toEqual({
      feedback: { message: '正在前往 Google 登录。', tone: 'neutral' },
    })
  })

})

it('accepts a user awaiting email confirmation and uses the public confirmation route', async () => {
  const auth = createAuthClient({ signUp: vi.fn().mockResolvedValue({ data: { user: { id: 'pending-user' }, session: null }, error: null }) })
  const result = await submitEmailAuth({ auth, email: 'pending@example.com', password: 'secret-password', mode: 'sign-up', signUpRedirectTo: 'https://firefly.test/auth/callback' })
  expect(result).toEqual({ clearPassword: true, confirmationEmail: 'pending@example.com', feedback: { message: getCopy(copy.authFeedback.signUpPending, 'zh'), tone: 'success' }, nextMode: 'login' })
  expect(auth.signUp).toHaveBeenCalledWith({ email: 'pending@example.com', password: 'secret-password', options: { emailRedirectTo: 'https://firefly.test/auth/callback' } })
})

it('trims email without changing the password and offers confirmation resend for an unconfirmed account', async () => {
  const auth = createAuthClient({ signInWithPassword: vi.fn().mockResolvedValue({ error: { code: 'email_not_confirmed', status: 400 } }) })
  const result = await submitEmailAuth({ auth, email: '  pending@example.com  ', password: ' secret ', mode: 'login' })
  expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: 'pending@example.com', password: ' secret ' })
  expect(result).toMatchObject({ confirmationEmail: 'pending@example.com', feedback: { message: '请先查收邮件，确认邮箱后再登录。' } })
  expect(result.authenticated).toBeUndefined()
})
it.each([{ code: 'over_email_send_rate_limit', status: 429 }, { code: 'unexpected_failure', status: 500 }, { name: 'AuthRetryableFetchError', status: 0 }])('does not mislabel service errors as a wrong password: %j', async (error) => {
  const auth = createAuthClient({ signInWithPassword: vi.fn().mockResolvedValue({ error }) })
  const result = await submitEmailAuth({ auth, email: 'a@example.com', password: 'secret', mode: 'login' })
  expect(result.feedback.tone).toBe('error')
  expect(result.feedback.message).not.toContain('邮箱或密码错误')
})
it('resends confirmation through Supabase and keeps the explicit return route', async () => {
  const auth = createAuthClient()
  const result = await resendEmailConfirmation(auth, ' pending@example.com ', 'https://myoncode.test/auth/callback')
  expect(auth.resend).toHaveBeenCalledWith({ type: 'signup', email: 'pending@example.com', options: { emailRedirectTo: 'https://myoncode.test/auth/callback' } })
  expect(result.authenticated).toBeUndefined()
  expect(result.feedback.tone).toBe('success')
})
it('rejects a too-short signup password before contacting the service', async () => {
  const auth = createAuthClient()
  const result = await submitEmailAuth({ auth, email: 'a@example.com', password: 'short', mode: 'sign-up' })
  expect(auth.signUp).not.toHaveBeenCalled()
  expect(result.feedback.tone).toBe('error')
})
