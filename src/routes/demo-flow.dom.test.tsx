/** @vitest-environment happy-dom */
/**
 * [INPUT]: 真实 App 装配、React 测试库、虚构 Demo 会话与 Supabase spy。
 * [OUTPUT]: 模式内导航/CRUD/偏好、公共许可入口、会话重置和零真实服务调用的 DOM 回归。
 * [POS]: 完整演示与真实账户隔离的跨页面行为测试。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import '@testing-library/jest-dom/vitest'
import userEvent from '@testing-library/user-event'
import { fireEvent, render, screen, waitFor, cleanup, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '@/App'
import { getSupabaseClient } from '@/lib/supabase'

vi.mock('@/lib/supabase', async (original) => ({
  ...await original<typeof import('@/lib/supabase')>(),
  getSupabaseClient: vi.fn(() => { throw new Error('Demo must not create a real client') }),
}))

beforeEach(() => {
  vi.clearAllMocks()
  const values = new Map<string, string>()
  const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value) }, removeItem: (key: string) => { values.delete(key) }, clear: () => values.clear(), key: (index: number) => [...values.keys()][index] ?? null, get length() { return values.size } }
  Object.defineProperty(window, 'localStorage', { configurable: true, value: storage })
  vi.stubGlobal('localStorage', storage)
  window.localStorage.setItem('firefly-theme', 'light')
  window.localStorage.setItem('firefly-locale', 'en')
  window.localStorage.setItem('firefly-custom-symptoms', '["REAL_PRIVATE_SYMPTOM"]')
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('Unexpected network request'))))
})
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

function openDemo(path: string) {
  window.history.replaceState({}, '', path)
  return render(<App />)
}

describe('public demo isolation', () => {
  it.each(['/demo', '/record/demo', '/analytics/demo', '/demo/dashboard', '/demo/app', '/demo/app?patient=demo-early', '/demo/record/demo-early', '/demo/analytics/demo-initial', '/demo/record/demo-relapsed/side-effects', '/demo/record/demo-relapsed/follow-up', '/demo/settings', '/demo/models'])(
    'renders %s without initializing Supabase or touching saved preferences', async (path) => {
      const readPreference = vi.spyOn(window.localStorage, 'getItem')
      const writePreference = vi.spyOn(window.localStorage, 'setItem')
      const removePreference = vi.spyOn(window.localStorage, 'removeItem')
      openDemo(path)
      // 首次路由需加载 lazy 页面及其 UI 模块，等待实际渲染完成。
      await screen.findByRole('button', { name: '账号菜单' }, { timeout: 4000 })
      expect(document.body).not.toHaveTextContent(/演示模式|虚构|固定 AI 示例/)
      expect(getSupabaseClient).not.toHaveBeenCalled()
      expect(fetch).not.toHaveBeenCalled()
      expect(readPreference).not.toHaveBeenCalled()
      expect(writePreference).not.toHaveBeenCalled()
      expect(removePreference).not.toHaveBeenCalled()
      if (path === '/demo') expect(window.location.pathname).toBe('/demo/home')
      if (/demo-early|demo-initial/.test(path)) {
        await waitFor(() => expect(`${window.location.pathname}${window.location.search}`).not.toMatch(/demo-early|demo-initial/))
      }
      expect(window.localStorage.getItem('firefly-theme')).toBe('light')
      expect(window.localStorage.getItem('firefly-locale')).toBe('en')
      expect(screen.queryByText('REAL_PRIVATE_SYMPTOM')).toBeNull()
      const links = [...document.querySelectorAll<HTMLAnchorElement>('a[href]')]
      expect(new Set(links.filter((link) => link.getAttribute('href')?.startsWith('/') && !link.getAttribute('href')?.startsWith('/demo')).map((link) => link.getAttribute('href')))).toEqual(new Set(['/source/index.html', ...(path === '/demo/settings' ? ['/privacy'] : [])]))
    },
  )

  it('saves a display name across client navigation and resets it without real API calls', async () => {
    openDemo('/demo/settings')
    const name = await screen.findByTestId('settings-display-name-input')
    await waitFor(() => expect((name as HTMLInputElement).value).toBe('佚名'))
    fireEvent.change(name, { target: { value: '本次演示名称' } })
    fireEvent.click(screen.getByTestId('settings-save-button'))
    await screen.findByText('设置已保存')
    fireEvent.click(within(screen.getByRole('navigation', { name: '主要导航' })).getByRole('link', { name: '病历' }))
    await screen.findByRole('heading', { name: '我的病历' })
    await userEvent.click(screen.getByLabelText('账号菜单'))
    fireEvent.click(screen.getByRole('link', { name: '账户与设置' }))
    await waitFor(() => expect((screen.getByTestId('settings-display-name-input') as HTMLInputElement).value).toBe('本次演示名称'))
    await userEvent.click(screen.getByLabelText('账号菜单'))
    expect(screen.getByRole('link', { name: '退出' })).toHaveAttribute('href', '/login')
    await userEvent.keyboard('{Escape}')
    expect(screen.getByRole('link', { name: '联系与反馈' })).toHaveAttribute('href', 'mailto:ghibli1024@gmail.com')
    fireEvent.click(screen.getByRole('button', { name: '恢复初始资料' }))
    expect(screen.getByTestId('settings-display-name-input')).toHaveValue('本次演示名称')
    fireEvent.click(await screen.findByRole('button', { name: '确认恢复' }))
    await waitFor(() => expect((screen.getByTestId('settings-display-name-input') as HTMLInputElement).value).toBe('佚名'))
    expect(getSupabaseClient).not.toHaveBeenCalled()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('reviews the same breast cancer patient without creating another sample', async () => {
    const readPreference = vi.spyOn(window.localStorage, 'getItem')
    const writePreference = vi.spyOn(window.localStorage, 'setItem')
    openDemo('/demo/app')
    fireEvent.click(await screen.findByRole('button', { name: '填入病历资料' }))
    fireEvent.click(screen.getByRole('button', { name: /开始结构化提取/ }))
    await screen.findByRole('button', { name: '确认并保存病历' })
    expect(screen.queryByRole('link', { name: /打开病历详情/ })).toBeNull()
    fireEvent.click(within(screen.getByRole('navigation', { name: '主要导航' })).getByRole('link', { name: '病历' }))
    await screen.findByRole('heading', { name: '我的病历' })
    expect(screen.getAllByRole('link', { name: '佚名' })).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: '添加资料' }))
    fireEvent.click(await screen.findByRole('button', { name: '继续未完成的整理' }))
    // The same unsaved draft survives navigation; there is no second model call.
    fireEvent.click(await screen.findByRole('button', { name: '确认并保存病历' }))
    await screen.findByRole('heading', { name: '佚名', level: 1 })
    const recordHref = window.location.pathname
    expect(recordHref).toBe('/demo/record/demo-relapsed')
    expect(screen.queryByRole('button', { name: '确认并保存病历' })).toBeNull()
    fireEvent.click(screen.getAllByRole('link', { name: '指标' })[0])
    const uploadLink = await screen.findByRole('link', { name: '上传化验报告' })
    expect(uploadLink.getAttribute('href')).toContain(`patient=${recordHref.split('/').at(-1)}`)
    fireEvent.click(uploadLink)
    await waitFor(() => expect(screen.getByRole('link', { name: '查看已保存的检查' }).getAttribute('href')).toContain(recordHref.split('/').at(-1)))
    fireEvent.click(screen.getByRole('link', { name: '选择病历' }))
    await screen.findByRole('heading', { name: '我的病历' })
    expect(screen.getAllByRole('link', { name: '佚名' })).toHaveLength(1)
    expect(readPreference).not.toHaveBeenCalled()
    expect(writePreference).not.toHaveBeenCalled()
    expect(getSupabaseClient).not.toHaveBeenCalled()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('keeps custom symptom vocabulary inside the demo session', async () => {
    openDemo('/demo/record/demo-early/side-effects')
    const symptom = await screen.findByTestId('side-effect-symptom-input')
    fireEvent.change(symptom, { target: { value: '仅在演示中的症状' } })
    fireEvent.change(screen.getByTestId('side-effect-date-input'), { target: { value: '2026-10-02' } })
    fireEvent.click(screen.getByTestId('side-effect-save-button'))
    await waitFor(() => expect(screen.getAllByText('仅在演示中的症状').length).toBeGreaterThan(0))
    expect(window.localStorage.getItem('firefly-custom-symptoms')).toBe('["REAL_PRIVATE_SYMPTOM"]')
    expect(getSupabaseClient).not.toHaveBeenCalled()
  })

  it('shows an unavailable state for an unknown patient rather than another fixture', async () => {
    openDemo('/demo/record/unknown')
    expect(await screen.findByRole('heading', { name: '没有找到这份病历' })).toBeTruthy()
    expect(screen.queryByText('佚名')).toBeNull()
    expect(getSupabaseClient).not.toHaveBeenCalled()
  })
})
