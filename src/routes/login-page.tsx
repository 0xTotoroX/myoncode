/**
 * [INPUT]: 依赖 react 的表单状态 hooks，依赖 @/components/login-page-view 的展示层，依赖 ./login-page.logic 的认证动作，依赖 @/lib/theme、@/lib/locale、copy 字典与 @/lib/supabase 的认证边界。
 * [OUTPUT]: 对外提供 LoginPage 组件，对应 /login。
 * [POS]: routes 的登录页容器；本次认证成功后替换错误/重置入口进入 Dashboard，旧会话与待确认注册不触发导航。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { type FormEvent, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import {
  type AuthMethod,
  type AuthFeedback,
  type AuthMode,
  LoginPageView,
} from '@/components/login-page-view'
import { copy, getCopy } from '@/lib/copy'
import { useLocale } from '@/lib/locale'
import { getSupabaseClient, hasSupabaseEnv } from '@/lib/supabase'
import { useTheme } from '@/lib/theme'

import {
  type LoginAuthClient,
  getAuthRedirectTo,
  resendEmailConfirmation,
  startGoogleAuth,
  submitEmailAuth,
  type AuthActionResult,
} from './login-page.logic'

function missingEnvFeedback(mode: AuthMode, locale: 'zh' | 'en'): AuthFeedback {
  if (mode === 'password-reset') {
    return { tone: 'error', message: getCopy(copy.authFeedback.missingEnv, locale) }
  }

  return { tone: 'error', message: getCopy(copy.authFeedback.missingEnv, locale) }
}

function unexpectedFeedback(mode: AuthMode, locale: 'zh' | 'en'): AuthFeedback {
  if (mode === 'password-reset') {
    return { tone: 'error', message: getCopy(copy.authFeedback.resetFailed, locale) }
  }

  return { tone: 'error', message: getCopy(copy.authFeedback.serviceUnavailable, locale) }
}

export function LoginPage({ authError = null }: { authError?: string | null }) {
  const googleAvailable = import.meta.env.VITE_GOOGLE_OAUTH_ENABLED !== 'false'
  const navigate = useNavigate()
  const { theme, toggleTheme } = useTheme()
  const { locale } = useLocale()
  const [authMethod, setAuthMethod] = useState<AuthMethod>('email')
  const [mode, setMode] = useState<AuthMode>(() => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('mode') === 'password-reset' ? 'password-reset' : 'login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [feedback, setFeedback] = useState<AuthFeedback | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const submitting = useRef(false)
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null)

  const getAuthClient = (): LoginAuthClient => getSupabaseClient().auth as unknown as LoginAuthClient

  const applyAuthResult = (result: AuthActionResult) => {
    if (result.authenticated) {
      setPassword('')
      navigate('/home', { replace: true })
      return
    }
    if (result.clearPassword) {
      setPassword('')
    }
    if (result.confirmationEmail) setConfirmationEmail(result.confirmationEmail)

    if (result.nextMode) {
      setMode(result.nextMode)
    }

    setFeedback(result.feedback)
  }

  const handleAuthMethodChange = (nextMethod: AuthMethod) => {
    if (nextMethod === 'phone' && mode === 'password-reset') {
      setMode('login')
    }

    setAuthMethod(nextMethod)
    setFeedback(null)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting.current) return

    if (!hasSupabaseEnv) {
      setFeedback(missingEnvFeedback(mode, locale))
      return
    }

    submitting.current = true
    setIsSubmitting(true)
    setFeedback(null)

    try {
      applyAuthResult(
        await submitEmailAuth({
          auth: getAuthClient(),
          email,
          locale,
          mode,
          password,
          passwordResetRedirectTo: getAuthRedirectTo('/auth/reset-password'),
          signUpRedirectTo: getAuthRedirectTo('/auth/callback'),
        }),
      )
    } catch {
      setFeedback(unexpectedFeedback(mode, locale))
    } finally {
      submitting.current = false
      setIsSubmitting(false)
    }
  }

  const handleResendConfirmation = async () => {
    if (!hasSupabaseEnv || !confirmationEmail || submitting.current) return
    submitting.current = true
    setIsSubmitting(true)
    setFeedback(null)
    try {
      applyAuthResult(await resendEmailConfirmation(getAuthClient(), confirmationEmail, getAuthRedirectTo('/auth/callback'), locale))
    } catch {
      setFeedback({ tone: 'error', message: getCopy(copy.authFeedback.confirmationFailed, locale) })
    } finally {
      submitting.current = false
      setIsSubmitting(false)
    }
  }

  const handleGoogleLogin = async () => {
    if (!googleAvailable || submitting.current) return
    if (!hasSupabaseEnv) {
      setFeedback({ tone: 'error', message: getCopy(copy.authFeedback.missingEnvGoogle, locale) })
      return
    }

    submitting.current = true
    setIsSubmitting(true)
    setFeedback(null)

    try {
      applyAuthResult(await startGoogleAuth(getAuthClient(), getAuthRedirectTo('/auth/callback'), locale))
    } catch {
      setFeedback({ tone: 'error', message: getCopy(copy.authFeedback.googleFailed, locale) })
    } finally {
      submitting.current = false
      setIsSubmitting(false)
    }
  }

  return (
    <LoginPageView
      authMethod={authMethod}
      authError={authError}
      email={email}
      googleAvailable={googleAvailable}
      feedback={feedback}
      isSubmitting={isSubmitting}
      mode={mode}
      onResendConfirmation={mode === 'login' && confirmationEmail === email.trim() ? handleResendConfirmation : undefined}
      onAuthMethodChange={handleAuthMethodChange}
      onEmailChange={setEmail}
      onGoogleLogin={handleGoogleLogin}
      onModeChange={(nextMode) => { if (!submitting.current) { setMode(nextMode); setFeedback(null) } }}
      onPasswordChange={setPassword}
      onSubmit={handleSubmit}
      onToggleTheme={toggleTheme}
      password={password}
      theme={theme}
    />
  )
}
