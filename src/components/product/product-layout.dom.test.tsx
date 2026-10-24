// @vitest-environment happy-dom
/**
 * [INPUT]: 真实导航、内存患者/演示上下文与非持久化偏好 Provider。
 * [OUTPUT]: 主任务可达、添加选择、账号出口、焦点返回和 Demo 路由隔离回归。
 * [POS]: 共通导航的行为测试；视觉几何在浏览器验收。
 * [PROTOCOL]: 变更时检查所属 AGENTS.md。
 */
import '@testing-library/jest-dom/vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { BackgroundAudioProvider } from '@/lib/background-audio'
import { DemoSessionProvider } from '@/lib/demo-session'
import { PatientContextProvider } from '@/lib/patient-context'
import { LocaleProvider } from '@/lib/locale'
import { ProductLayout, type ProductLayoutProps } from '@/components/product/product-layout'
import { ThemeProvider } from '@/lib/theme'

function LocationProbe() { const location = useLocation(); return <output data-testid="location">{location.pathname + location.search + location.hash}</output> }
function mount(entry = '/home', props: Partial<ProductLayoutProps> = {}, demo = false) {
  const signOut = vi.fn()
  const nav = <PatientContextProvider><ProductLayout onSignOut={demo ? undefined : signOut} userLabel="测试账户" {...props}><LocationProbe/></ProductLayout></PatientContextProvider>
  render(<MemoryRouter initialEntries={[entry]}><ThemeProvider persist={false}><LocaleProvider persist={false}><BackgroundAudioProvider persist={false}>
    {demo ? <DemoSessionProvider>{nav}</DemoSessionProvider> : nav}
  </BackgroundAudioProvider></LocaleProvider></ThemeProvider></MemoryRouter>)
  const more = screen.getByLabelText('账号菜单')
  return { signOut, more }
}
afterEach(() => vi.restoreAllMocks())

it('starts a forward destination at the top without overriding an anchor entry', async () => {
  const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
  mount('/record/patient-a')
  expect(scroll).not.toHaveBeenCalled()
  await userEvent.click(within(screen.getByRole('navigation', { name: '主要导航' })).getByRole('link', { name: '指标' }))
  expect(scroll).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'instant' })
  scroll.mockClear()
  await userEvent.click(screen.getByRole('button', { name: '添加资料' }))
  await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: '症状记录' }))
  expect(screen.getByTestId('location')).toHaveTextContent('/record/patient-a/side-effects#new-entry')
  expect(scroll).not.toHaveBeenCalled()
})

it.each([['/home', '总览'], ['/patients', '病历'], ['/record/patient-a', '病历'], ['/record/patient-a/follow-up', '随访'], ['/record/patient-a/treatment', '治疗'], ['/analytics/patient-a', '指标']])('marks the current task at %s', (entry, label) => {
  mount(entry)
  const nav = within(screen.getAllByRole('navigation', { name: '主要导航' })[0])
  expect(nav.getByRole('link', { name: label })).toHaveAttribute('aria-current', 'page')
  expect(nav.getAllByRole('link').filter((link) => link.hasAttribute('aria-current'))).toHaveLength(1)
  expect(screen.getByRole('button', { name: '添加资料' })).toBeEnabled()
})

it('preserves patient context in the add dialog and returns focus on Escape', async () => {
  mount('/record/patient-a')
  await userEvent.click(screen.getByRole('button', { name: '添加资料' }))
  const dialog = within(screen.getByRole('dialog'))
  for (const name of ['病历与文字', '化验报告', '症状记录']) expect(dialog.getByRole('button', { name })).toBeEnabled()
  await userEvent.keyboard('{Escape}')
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: '添加资料' })).toHaveFocus()
})

it('keeps settings, models, all records and sign out in a dismissible account menu', async () => {
  const { more, signOut } = mount()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  await userEvent.click(more)
  expect(screen.getByTestId('background-music-toggle')).toBeEnabled()
  expect(screen.getByRole('link', { name: '联系与反馈' })).toHaveAttribute('href', 'mailto:ghibli1024@gmail.com')
  expect(screen.getByRole('link', { name: '关于知见' })).toHaveAttribute('href', '/settings#about')
  expect(screen.getByRole('link', { name: '模型与用量' })).toHaveAttribute('href', '/models')
  expect(screen.getByRole('link', { name: '全部病历' })).toHaveAttribute('href', '/patients')
  await userEvent.click(screen.getByRole('button', { name: '退出登录' }))
  expect(signOut).toHaveBeenCalledOnce()
  await userEvent.click(more)
  await userEvent.keyboard('{Escape}')
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(more).toHaveFocus()
  await userEvent.click(more)
  await userEvent.click(screen.getByRole('link', { name: '设置与数据' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

it('disables duplicate sign out', async () => {
  const { more, signOut } = mount('/home', { isSigningOut: true })
  await userEvent.click(more)
  expect(screen.getByRole('button', { name: '正在退出…' })).toBeDisabled()
  expect(signOut).not.toHaveBeenCalled()
})

it('keeps Demo navigation and preferences isolated from the real account', async () => {
  const getItem = vi.spyOn(window.localStorage, 'getItem')
  const setItem = vi.spyOn(window.localStorage, 'setItem')
  const removeItem = vi.spyOn(window.localStorage, 'removeItem')
  const { more } = mount('/demo/record/demo-early', {}, true)
  await userEvent.click(more)
  const internal = screen.getAllByRole('link').map((link) => link.getAttribute('href')!).filter((href) => href.startsWith('/') && !href.startsWith('/source/') && href !== '/login')
  expect(internal.length).toBeGreaterThan(4)
  expect(internal.every((href) => href.startsWith('/demo/'))).toBe(true)
  await userEvent.click(screen.getByRole('link', { name: '设置与数据' }))
  expect(getItem).not.toHaveBeenCalled()
  expect(setItem).not.toHaveBeenCalled()
  expect(removeItem).not.toHaveBeenCalled()
})

it.each([
  ['病历与文字', '/add?patient=patient-a'],
  ['化验报告', '/add?patient=patient-a&task=labs'],
  ['症状记录', '/record/patient-a/side-effects#new-entry'],
])('opens %s with the selected patient', async (name, destination) => {
  mount('/record/patient-a')
  await userEvent.click(screen.getByRole('button', { name:'添加资料' }))
  await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name }))
  expect(screen.getByTestId('location')).toHaveTextContent(destination)
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})
