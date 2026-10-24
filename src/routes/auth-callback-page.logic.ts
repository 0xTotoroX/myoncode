/**
 * [INPUT]: Supabase Auth 的 PKCE、邮箱 token hash 验证和会话方法。
 * [OUTPUT]: OAuth 与邮件回调的显式终态；重置密码只接受本次恢复链接的凭据。
 * [POS]: 两个公共认证回调的共享动作层；SDK 在这些路由关闭自动 URL 兑换，避免重复消费 code。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { copy, getCopy } from '@/lib/copy'
import type { Locale } from '@/lib/locale'
import type { RecoverySession } from '@/lib/password-recovery'

export type CallbackSession = RecoverySession & { user: { id: string; email?: string; is_anonymous?: boolean } }
export type AuthCallbackClient = {
  exchangeCodeForSession: (code: string) => Promise<{ data: { session: CallbackSession | null }; error: unknown | null }>
  getSession: () => Promise<{ data: { session: CallbackSession | null }; error: unknown | null }>
  verifyOtp: (input: { token_hash: string; type: 'email' | 'recovery' }) => Promise<{ data: { session: CallbackSession | null }; error: unknown | null }>
}
export type AuthCallbackResult =
  | { status: 'authenticated'; session: CallbackSession }
  | { status: 'anonymous' }
  | { message: string; status: 'error' }

const exchanges = new WeakMap<AuthCallbackClient, Map<string, ReturnType<AuthCallbackClient['exchangeCodeForSession']>>>()

function getCallbackHref() {
  return typeof window === 'undefined' ? undefined : window.location.href
}

function callbackParams(href = getCallbackHref()) {
  try {
    const url = new URL(href ?? '', 'https://firefly.local')
    return { query: url.searchParams, fragment: new URLSearchParams(url.hash.slice(1)) }
  } catch {
    return { query: new URLSearchParams(), fragment: new URLSearchParams() }
  }
}

export function getOAuthCallbackErrorMessage(href = getCallbackHref(), locale: Locale = 'zh') {
  const { query, fragment } = callbackParams(href)
  for (const params of [query, fragment]) {
    const description = params.get('error_description') ?? ''
    if (params.get('error_code') === 'bad_oauth_state' || description.includes('OAuth state has expired')) {
      return locale === 'zh' ? 'Google 登录请求已过期，请重新使用 Google 继续。' : 'The Google sign-in request expired. Try Google again.'
    }
    if (['error', 'error_code', 'error_description'].some((key) => params.has(key))) {
      return getCopy(copy.authFeedback.callbackInvalid, locale)
    }
  }
  return null
}

function exchangeOnce(auth: AuthCallbackClient, key: string, exchange: () => ReturnType<AuthCallbackClient['getSession']>) {
  let requests = exchanges.get(auth)
  if (!requests) {
    requests = new Map()
    exchanges.set(auth, requests)
  }
  let request = requests.get(key)
  if (!request) {
    request = Promise.resolve().then(exchange)
    requests.set(key, request)
  }
  return request
}

export async function restoreAuthCallbackSession(
  auth: AuthCallbackClient,
  href = getCallbackHref(),
  options: { requireRecovery?: boolean; locale?: Locale } = {},
): Promise<AuthCallbackResult> {
  const locale = options.locale ?? 'zh'
  const invalid = getCopy(options.requireRecovery ? copy.authFeedback.resetLinkInvalid : copy.authFeedback.callbackInvalid, locale)
  const callbackError = getOAuthCallbackErrorMessage(href, locale)
  if (callbackError) return { message: options.requireRecovery ? invalid : callbackError, status: 'error' }
  const { query } = callbackParams(href)
  const code = query.get('code')
  const tokenHash = query.get('token_hash')
  const type = options.requireRecovery ? 'recovery' : 'email'
  if ((query.has('token_hash') || query.has('type')) && (!tokenHash || query.get('type') !== type || code)) return { message: invalid, status: 'error' }
  if (options.requireRecovery && !code && !tokenHash) return { message: invalid, status: 'error' }

  try {
    // Never consult a retained session after a failed exchange.
    const { data, error } = tokenHash
      ? await exchangeOnce(auth, `email:${type}:${tokenHash}`, () => auth.verifyOtp({ token_hash: tokenHash, type }))
      : code ? await exchangeOnce(auth, `pkce:${code}`, () => auth.exchangeCodeForSession(code)) : await auth.getSession()
    if (error) return { message: code || tokenHash ? invalid : getCopy(copy.authFeedback.restoreFailed, locale), status: 'error' }
    if (options.requireRecovery && (!data.session?.user.email || data.session.user.is_anonymous || !data.session.access_token || !data.session.refresh_token)) return { message: invalid, status: 'error' }
    return data.session ? { status: 'authenticated', session: data.session } : code || tokenHash ? { message: invalid, status: 'error' } : { status: 'anonymous' }
  } catch {
    return { message: getCopy(copy.authFeedback.callbackUnavailable, locale), status: 'error' }
  }
}
