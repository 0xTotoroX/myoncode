/**
 * [INPUT]: LoginPageView、认证属性、真实 Provider 与现有动效实现。
 * [OUTPUT]: 认证模式、受支持渠道、单一表单、静态渲染与动效降级回归。
 * [POS]: 不冻结旧背景、八章顺序、入口位置、字体或特定几何；动效实现的生命周期检查仅在该实现存在时适用。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { BackgroundAudioProvider } from '@/lib/background-audio'
import { LocaleProvider } from '@/lib/locale'
import { ThemeProvider } from '@/lib/theme'

import { LoginPageView, type LoginPageViewProps } from './login-page-view'

function renderLogin(theme: LoginPageViewProps['theme'], overrides: Partial<LoginPageViewProps> = {}) {
  const props: LoginPageViewProps = {
    email: '',
    feedback: null,
    authMethod: 'email',
    defaultAuthOpen: false,
    isSubmitting: false,
    mode: 'login',
    onAuthMethodChange: vi.fn(),
    onEmailChange: vi.fn(),
    onGoogleLogin: vi.fn(),
    onModeChange: vi.fn(),
    onPasswordChange: vi.fn(),
    onSubmit: vi.fn(),
    onToggleTheme: vi.fn(),
    password: '',
    theme,
    ...overrides,
  }

  return renderToStaticMarkup(
    <ThemeProvider>
      <LocaleProvider>
        <BackgroundAudioProvider>
          <MemoryRouter>
            <LoginPageView {...props} />
          </MemoryRouter>
        </BackgroundAudioProvider>
      </LocaleProvider>
    </ThemeProvider>,
  )
}

describe('public login content', () => {
  it.each(['dark', 'light'] as const)('renders one usable form in %s with a separate fictional Demo entry', (theme) => {
    const markup = renderLogin(theme, { email: 'synthetic@example.com' })
    expect(markup.match(/<form /g)).toHaveLength(1)
    expect(markup).toContain('data-testid="login-submit-button"')
    expect(markup).toContain('synthetic@example.com')
    expect(markup).toContain('知见')
    expect(markup).toContain('href="/privacy"')
    expect(markup).toContain('href="/source/index.html"')
    expect(markup).toMatch(/<footer\b[^>]*>[\s\S]*?<a href="https:\/\/beian\.miit\.gov\.cn\/"[^>]*>浙ICP备2026085466号-1<\/a>/)
    expect(markup).toContain('href="/demo/home"')
  })
  it('uses signup and reset modes without creating duplicate credential fields', () => {
    const signup = renderLogin('light', { mode: 'sign-up' })
    expect(signup).toContain('>注册</h2>')
    expect(signup).toContain('创建账户')
    const reset = renderLogin('light', { mode: 'password-reset' })
    expect(reset).toContain('发送重置邮件')
    expect(reset).not.toContain('data-testid="login-password-input"')
  })
  it('exposes only supported authentication channels', () => {
    const markup = renderLogin('light')
    expect(markup).toContain('aria-label="Google"')
    expect(markup).toContain('忘记密码？')
    expect(markup).not.toContain('aria-label="微信"')
    expect(markup).not.toContain('login-phone-input')
    const unavailable = renderLogin('light', { googleAvailable: false })
    expect(unavailable).not.toContain('aria-label="Google"')
  })
})
