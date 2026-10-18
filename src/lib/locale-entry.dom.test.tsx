// @vitest-environment happy-dom
/**
 * [INPUT]: 真实 LocaleProvider、浏览器 URL 与偏好存储、React DOM 交互。
 * [OUTPUT]: lang 入口覆盖旧偏好、导航后保留选择、手动切换与 Demo 隔离回归。
 * [POS]: lib 的语言入口行为测试，验证英文项目链接真实选择英文界面。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md。
 */
import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { LocaleProvider, LOCALE_STORAGE_KEY, useLocale } from './locale'

const storageDescriptor = Object.getOwnPropertyDescriptor(window, 'localStorage')!

function LanguageControls() {
  const { locale, toggleLocale } = useLocale()
  return <><output data-testid="language">{locale}</output><button onClick={toggleLocale}>Switch language</button></>
}

function renderLanguage(persist = true) {
  return render(<LocaleProvider persist={persist}><LanguageControls /></LocaleProvider>)
}

beforeEach(() => {
  window.history.replaceState(null, '', '/login')
  window.localStorage.clear()
})

afterEach(() => {
  vi.restoreAllMocks()
  Object.defineProperty(window, 'localStorage', storageDescriptor)
  window.history.replaceState(null, '', '/login')
})

describe('language entry links', () => {
  it('opens English even when the browser previously selected Chinese', () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, 'zh')
    window.history.replaceState(null, '', '/login?lang=en')
    renderLanguage()

    expect(screen.getByTestId('language')).toHaveTextContent('en')
    expect(document.documentElement).toHaveAttribute('lang', 'en')
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('en')
  })

  it('supports an explicit Chinese entry link as well', () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, 'en')
    window.history.replaceState(null, '', '/login?lang=zh')
    renderLanguage()

    expect(screen.getByTestId('language')).toHaveTextContent('zh')
    expect(document.documentElement).toHaveAttribute('lang', 'zh-CN')
  })

  it.each(['', 'fr', 'EN'])('preserves the saved preference for an unsupported lang=%s', (language) => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, 'en')
    window.history.replaceState(null, '', `/login?lang=${language}`)
    renderLanguage()

    expect(screen.getByTestId('language')).toHaveTextContent('en')
  })

  it('keeps English after the entry parameter is gone and the app mounts again', () => {
    window.history.replaceState(null, '', '/login?lang=en')
    const first = renderLanguage()
    first.unmount()
    window.history.replaceState(null, '', '/app')
    renderLanguage()

    expect(screen.getByTestId('language')).toHaveTextContent('en')
  })

  it('lets the user switch languages after opening an English link', () => {
    window.history.replaceState(null, '', '/login?lang=en')
    renderLanguage()
    fireEvent.click(screen.getByRole('button', { name: 'Switch language' }))

    expect(screen.getByTestId('language')).toHaveTextContent('zh')
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('zh')
  })

  it('uses an English Demo entry without accessing real preferences', () => {
    window.history.replaceState(null, '', '/demo/app?lang=en')
    const storageAccess = vi.fn(() => { throw new Error('Demo must not access storage') })
    Object.defineProperty(window, 'localStorage', { configurable: true, get: storageAccess })
    renderLanguage(false)

    expect(screen.getByTestId('language')).toHaveTextContent('en')
    fireEvent.click(screen.getByRole('button', { name: 'Switch language' }))
    expect(screen.getByTestId('language')).toHaveTextContent('zh')
    expect(storageAccess).not.toHaveBeenCalled()
  })

  it('keeps the entry language usable when saving preferences fails', () => {
    window.history.replaceState(null, '', '/login?lang=en')
    vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => { throw new DOMException('Storage denied', 'SecurityError') })
    renderLanguage()

    expect(screen.getByTestId('language')).toHaveTextContent('en')
    fireEvent.click(screen.getByRole('button', { name: 'Switch language' }))
    expect(screen.getByTestId('language')).toHaveTextContent('zh')
  })
})
