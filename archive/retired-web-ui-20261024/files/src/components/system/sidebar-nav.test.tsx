// @vitest-environment happy-dom
/**
 * [INPUT]: 真实导航、内存患者/演示上下文与非持久化偏好 Provider。
 * [OUTPUT]: 主任务可达、添加选择、账号出口、焦点返回和 Demo 路由隔离回归。
 * [POS]: 共通导航的行为测试；视觉几何在浏览器验收。
 * [PROTOCOL]: 变更时检查所属 AGENTS.md。
 */
import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { BackgroundAudioProvider } from '@/lib/background-audio'
import { DemoSessionProvider } from '@/lib/demo-session'
import { PatientContextProvider } from '@/lib/patient-context'
import { LocaleProvider } from '@/lib/locale'
import { ArchiveSideNav, type ArchiveSideNavProps } from './sidebar-nav'

function mount(entry = '/home', props: Partial<ArchiveSideNavProps> = {}, demo = false) {
  const signOut = vi.fn()
  const nav = <PatientContextProvider><ArchiveSideNav dark onSignOut={signOut} userLabel="测试账户" {...props} /></PatientContextProvider>
  render(<MemoryRouter initialEntries={[entry]}><LocaleProvider persist={false}><BackgroundAudioProvider persist={false}>
    {demo ? <DemoSessionProvider>{nav}</DemoSessionProvider> : nav}
  </BackgroundAudioProvider></LocaleProvider></MemoryRouter>)
  const more = screen.getByLabelText('账号菜单')
  return { signOut, more, menu: more.closest('details')! }
}
afterEach(() => vi.restoreAllMocks())

it.each([['/home', '近况'], ['/patients', '病历'], ['/record/patient-a', '病历'], ['/record/patient-a/follow-up', '随访']])('marks the current task at %s', (entry, label) => {
  mount(entry)
  const nav = within(screen.getByRole('navigation', { name: '主导航' }))
  expect(nav.getByRole('link', { name: label })).toHaveAttribute('aria-current', 'page')
  expect(nav.getAllByRole('link').filter((link) => link.hasAttribute('aria-current'))).toHaveLength(1)
  expect(nav.getByRole('button', { name: '添加资料' })).toBeEnabled()
})

it('preserves patient context in the add dialog and returns focus on Escape', async () => {
  mount('/record/patient-a')
  await userEvent.click(screen.getByRole('button', { name: '添加资料' }))
  const dialog = within(screen.getByRole('dialog'))
  expect(dialog.getByRole('link', { name: '病历与文字' })).toHaveAttribute('href', '/add?patient=patient-a')
  expect(dialog.getByRole('link', { name: '化验报告' })).toHaveAttribute('href', '/add?patient=patient-a&task=labs')
  expect(dialog.getByRole('link', { name: '症状记录' })).toHaveAttribute('href', '/record/patient-a/side-effects#new-entry')
  await userEvent.keyboard('{Escape}')
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: '添加资料' })).toHaveFocus()
})

it('keeps settings, models, all records and sign out in a dismissible account menu', async () => {
  const { more, menu, signOut } = mount()
  expect(menu.open).toBe(false)
  await userEvent.click(more)
  expect(screen.getByRole('link', { name: '模型与用量' })).toHaveAttribute('href', '/models')
  expect(screen.getByRole('link', { name: '全部病历' })).toHaveAttribute('href', '/patients')
  await userEvent.click(screen.getByRole('button', { name: '退出登录' }))
  expect(signOut).toHaveBeenCalledOnce()
  await userEvent.click(more)
  fireEvent.keyDown(menu, { key: 'Escape' })
  expect(menu.open).toBe(false)
  expect(more).toHaveFocus()
  await userEvent.click(more)
  await userEvent.click(screen.getByRole('link', { name: '设置与数据' }))
  expect(menu.open).toBe(false)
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
  const internal = screen.getAllByRole('link').map((link) => link.getAttribute('href')!).filter((href) => href.startsWith('/') && !href.startsWith('/source/'))
  expect(internal.length).toBeGreaterThan(4)
  expect(internal.every((href) => href.startsWith('/demo/'))).toBe(true)
  await userEvent.click(screen.getByRole('link', { name: '设置与数据' }))
  expect(getItem).not.toHaveBeenCalled()
  expect(setItem).not.toHaveBeenCalled()
  expect(removeItem).not.toHaveBeenCalled()
})
