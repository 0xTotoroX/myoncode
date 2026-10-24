/**
 * [INPUT]: 共享 UI 控件、Lucide SVG；依赖 react 的 ReactNode、react-router-dom 的 Link、Pearl 主题、auth-copy、隐私页路径、本地化文案。
 * [OUTPUT]: 邮箱认证、确认信重发、Google 与独立访客 Demo 入口。
 * [POS]: components/login 的认证卡主体，被公开登录页直接消费，不触碰 Supabase 认证状态机。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { Button, NativeInput as Input, Card } from '@/design-system'
import { Eye as EyeIcon, EyeOff as EyeOffIcon, Compass } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { copy, getCopy } from '@/lib/copy'
import { PRIVACY_PAGE_HREF } from '@/lib/privacy'

import { getAuthModeCopy } from './auth-copy'
import type { AuthFeedback, V3LoginProps } from './types'

function GoogleBrandGlyph() {
  return (
    <svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 24 24">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.15v2.84C3.96 20.53 7.68 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.15A10.97 10.97 0 0 0 1 12c0 1.77.42 3.44 1.15 4.94l3.69-2.84z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.37c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.68 1 3.96 3.47 2.15 7.06l3.69 2.84C6.71 7.3 9.14 5.37 12 5.37z"
        fill="#EA4335"
      />
    </svg>
  )
}

export type AuthCardProps = Pick<
  V3LoginProps,
  | 'email'
  | 'authMethod'
  | 'isSubmitting'
  | 'googleAvailable'
  | 'mode'
  | 'onResendConfirmation'
  | 'onAuthMethodChange'
  | 'onEmailChange'
  | 'onGoogleLogin'
  | 'onModeChange'
  | 'onPasswordChange'
  | 'onSubmit'
  | 'password'
> & {
  currentFeedback: AuthFeedback | null
  id?: string
  locale: 'zh' | 'en'
  privacySummary: string
  theme: V3LoginProps['theme']
}

export function AuthCard({
  currentFeedback,
  email,
  id,
  googleAvailable = true,
  isSubmitting,
  locale,
  mode,
  onResendConfirmation,
  onEmailChange,
  onGoogleLogin,
  onModeChange,
  onPasswordChange,
  onSubmit,
  password,
  privacySummary,
}: AuthCardProps) {
  const [showPassword, setShowPassword] = useState(false)
  const fieldIdPrefix = id ?? 'login-auth-card'
  const emailFieldId = `${fieldIdPrefix}-email`
  const passwordFieldId = `${fieldIdPrefix}-password`
  const activeAuthMethod = 'email'
  const modeCopy = getAuthModeCopy(mode, locale, activeAuthMethod)
  const showPasswordField = mode !== 'password-reset'
  const showSessionAlternatives = mode !== 'password-reset'
  const submitLabel = isSubmitting ? getCopy(copy.workspace.composer.processing, locale) : modeCopy.submitLabel

  return <Card tone="reading" className="auth-card" data-testid="login-auth-card-surface" id={id}>
    <h2 data-testid="login-auth-card-title">{modeCopy.title}</h2>
    <form className="auth-form" onSubmit={onSubmit}>
      {currentFeedback && <p className="account-feedback" role={currentFeedback.tone === 'error' ? 'alert' : 'status'}>{currentFeedback.message}</p>}
      <label className="account-field" htmlFor={emailFieldId}>{locale === 'zh' ? '邮箱' : 'Email'}
        <Input autoComplete="email" disabled={isSubmitting} id={emailFieldId} onChange={event => onEmailChange(event.target.value)} placeholder={locale === 'zh' ? '输入邮箱地址' : 'Enter email address'} required type="email" value={email}/>
      </label>
      {showPasswordField && <div className="account-field">
        <label htmlFor={passwordFieldId}>{locale === 'zh' ? '密码' : 'Password'}</label>
        <div className="auth-password">
          <Input autoComplete={mode === 'login' ? 'current-password' : 'new-password'} disabled={isSubmitting} minLength={mode === 'sign-up' ? 6 : undefined} data-testid="login-password-input" id={passwordFieldId} onChange={event => onPasswordChange(event.target.value)} placeholder={modeCopy.passwordPlaceholder} required type={showPassword ? 'text' : 'password'} value={password}/>
          <Button kind="ghost" className="pearl-icon-button" aria-label={locale === 'zh' ? (showPassword ? '隐藏密码' : '显示密码') : (showPassword ? 'Hide password' : 'Show password')} aria-pressed={showPassword} onPress={() => setShowPassword(value => !value)}>{showPassword ? <EyeOffIcon size={20}/> : <EyeIcon size={20}/>}</Button>
        </div>
      </div>}
      {mode === 'login' && <div className="auth-forgot"><Button kind="ghost" onPress={() => onModeChange('password-reset')}>{modeCopy.forgotPassword}</Button></div>}
      <Button tint="#6C9A80" data-testid="login-submit-button" isDisabled={isSubmitting} type="submit">{submitLabel}</Button>
      {onResendConfirmation && <Button kind="ghost" isDisabled={isSubmitting} onPress={onResendConfirmation}>{getCopy(copy.authFeedback.resendConfirmation, locale)}</Button>}
      {showSessionAlternatives && <>
        <div className="auth-divider"><span>{locale === 'zh' ? '或' : 'or'}</span></div>
        <Button aria-label={googleAvailable ? getCopy(copy.login.auth.google, locale) : locale === 'zh' ? 'Google 暂不可用' : 'Google unavailable'} isDisabled={isSubmitting || !googleAvailable} onPress={onGoogleLogin}><GoogleBrandGlyph/>{googleAvailable ? getCopy(copy.login.auth.google, locale) : locale === 'zh' ? 'Google 暂不可用' : 'Google unavailable'}</Button>
      </>}
    </form>
    <a className="button button-secondary auth-guest" href="/demo/home"><Compass size={20} aria-hidden="true"/>{locale === 'zh' ? '访客体验' : 'Try as guest'}</a>
    <p className="auth-privacy">{privacySummary} <Link to={PRIVACY_PAGE_HREF}>{getCopy(copy.login.footer.fullPrivacy, locale)}</Link></p>
    <div className="auth-mode">{modeCopy.footerPrompt}<Button kind="ghost" isDisabled={isSubmitting} onPress={() => onModeChange(modeCopy.footerMode)}>{modeCopy.footerAction}</Button></div>
  </Card>
}
