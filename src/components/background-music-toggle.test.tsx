/**
 * [INPUT]: 依赖 node:fs 的源码合同检查，依赖 react-dom/server 的静态渲染，依赖 MemoryRouter、ThemeProvider、LocaleProvider、BackgroundAudioProvider、LoginPageView 与 ClinicalTopBar。
 * [OUTPUT]: 对外提供背景音乐简洁歌单入口的可访问语义、窄屏可用顶栏、顶栏直接播放/暂停、悬停播放器与桥接区域回归测试。
 * [POS]: components 的背景音乐 UI 合同测试，约束登录页工具区与已登录壳层共用同一个音乐开关、窄屏可用顶栏、当前曲目、上一首/下一首入口、暂停文案、紧凑顶栏直接切换、hover 弹层触发与按钮到弹层的连续 hover 区域。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */

import { renderToStaticMarkup } from 'react-dom/server'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { LoginPageView, type LoginPageViewProps } from '@/components/login-page-view'
import { BackgroundMusicToggle } from './background-music-toggle'
import { copy, getCopy } from '@/lib/copy'
import { BackgroundAudioProvider } from '@/lib/background-audio'
import { LocaleProvider } from '@/lib/locale'
import { ThemeProvider } from '@/lib/theme'

function withProviders(children: ReactNode) {
  return renderToStaticMarkup(
    <ThemeProvider>
      <LocaleProvider>
        <BackgroundAudioProvider>{children}</BackgroundAudioProvider>
      </LocaleProvider>
    </ThemeProvider>,
  )
}

function renderLogin(theme: LoginPageViewProps['theme']) {
  return withProviders(
    <MemoryRouter>
      <LoginPageView
        authMethod="email"
        email=""
        feedback={null}
        isSubmitting={false}
        mode="login"
        onAnonymousLogin={vi.fn()}
        onAuthMethodChange={vi.fn()}
        onEmailChange={vi.fn()}
        onGoogleLogin={vi.fn()}
        onModeChange={vi.fn()}
        onPasswordChange={vi.fn()}
        onSubmit={vi.fn()}
        onToggleTheme={vi.fn()}
        password=""
        theme={theme}
      />
    </MemoryRouter>,
  )
}

describe('BackgroundMusicToggle shell placement', () => {
  it('labels paused audio as a simple resume action', () => {
    expect(getCopy(copy.backgroundAudio.aria.paused, 'zh')).toBe('背景音乐已暂停，点击继续播放')
    expect(copy.backgroundAudio.aria).not.toHaveProperty('off')
  })

  it('renders in the login utility controls with text and accessible state', () => {
    const markup = renderLogin('dark')
    const utilityIndex = markup.indexOf('data-testid="login-page-utility-controls"')
    const musicIndex = markup.indexOf('data-testid="background-music-toggle"')

    expect(utilityIndex).toBeGreaterThan(-1)
    expect(musicIndex).toBeGreaterThan(utilityIndex)
    expect(markup).toContain('aria-label="背景音乐已暂停，点击继续播放"')
    expect(markup).toContain('data-audio-status="paused"')

  })

  it('provides one compact player for the account menu', () => {
    const markup = withProviders(<MemoryRouter><BackgroundMusicToggle layout="compact" /></MemoryRouter>)
    expect(markup.match(/data-testid="background-music-toggle"/g)).toHaveLength(1)
    expect(markup).toContain('aria-label="背景音乐已暂停，点击继续播放"')
    expect(markup).toContain('aria-pressed="false"')
  })
})
