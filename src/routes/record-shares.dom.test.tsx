// @vitest-environment happy-dom
/**
 * [INPUT]: 实际分享控件和页面状态、合成记录、可控的读取与写入回执。
 * [OUTPUT]: 复现过期、撤销、响应乱序、账号切换和结果未知，检查可见操作与状态一致。
 * [POS]: 全程隔离真实账号、网络和剪贴板。
 * [PROTOCOL]: 分享接口变化时检查 routes/AGENTS.md。
 */
import '@testing-library/jest-dom/vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { RecordSharePanel } from '@/components/record/RecordSharePanel'
import type { RecordShare } from '@/lib/records/record-sharing'
import { useRecordShares } from './use-record-shares'

const api = vi.hoisted(() => ({ createRecordShare: vi.fn(), listRecordShares: vi.fn(), revokeRecordShare: vi.fn() }))
vi.mock('@/lib/records/record-sharing', () => api)

const url = 'https://example.invalid/share/test-only'
const share = (id: string, patientId = 'p1'): RecordShare => ({
  id, patientId, expiresAt: new Date(Date.now() + 60000).toISOString(),
})
const copy = vi.fn()
const create = () => screen.getByRole('button', { name: '创建 7 天只读分享' })
const copyButton = () => screen.queryByRole('button', { name: '复制链接' })

function Example({ patient = 'p1', account = 'owner' }: { patient?: string; account?: string }) {
  const actions = useRecordShares(account, patient, 'zh')
  return actions.state && <RecordSharePanel defaultOpen locale="zh" state={actions.state}
    onCreateShare={actions.create} onRevokeShare={actions.revoke} onReload={actions.reload} onCopyCreatedUrl={actions.copy}/>
}

async function createLink() {
  await waitFor(() => expect(create()).toBeEnabled())
  fireEvent.click(create())
  await screen.findByText('分享链接已生成')
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(navigator.clipboard, 'writeText').mockImplementation(copy)
  api.listRecordShares.mockResolvedValue([])
  api.createRecordShare.mockImplementation(async () => ({ url, share: share('new') }))
  api.revokeRecordShare.mockImplementation(async (id: string) => ({ ...share(id), revokedAt: new Date().toISOString() }))
})
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks() })

it('撤销较早的分享不会误删最新地址，撤销对应分享后立即撤下所有相关操作', async () => {
  api.listRecordShares.mockResolvedValue([share('older')])
  const { container } = render(<Example/>)
  await createLink()
  fireEvent.click(screen.getAllByRole('button', { name: '撤销' })[1])
  await screen.findByText('已撤销')
  expect(screen.getByRole('link', { name: '查看分享' })).toHaveAttribute('href', url)
  fireEvent.click(copyButton()!)
  expect(copy).toHaveBeenCalledWith(url)
  fireEvent.click(screen.getAllByRole('button', { name: '撤销' })[0])
  await waitFor(() => expect(screen.getAllByText('已撤销')).toHaveLength(2))
  expect(container.innerHTML).not.toContain(url)
  expect(copyButton()).toBeNull()
  expect(screen.queryByText('查看分享')).toBeNull()
})

it('在页面停留到到期时刻后，地址和操作同时消失', async () => {
  render(<Example/>)
  await createLink()
  vi.useFakeTimers()
  vi.setSystemTime(Date.now() + 61000)
  act(() => { window.dispatchEvent(new Event('focus')) })
  expect(screen.getByText('已过期')).toBeVisible()
  expect(screen.queryByRole('button', { name: '撤销' })).toBeNull()
  expect(copyButton()).toBeNull()
  expect(screen.queryByText('分享链接已生成')).toBeNull()
})

it('首次读取未完成时禁止写入，旧账号或病历的列表无法覆盖当前结果', async () => {
  let resolve!: (rows: RecordShare[]) => void
  api.listRecordShares.mockReturnValueOnce(new Promise<RecordShare[]>(done => { resolve = done }))
  const view = render(<Example/>)
  expect(create()).toBeDisabled()
  view.rerender(<Example account="next"/>)
  await createLink()
  await act(async () => resolve([]))
  expect(copyButton()).toBeEnabled()
  view.rerender(<Example patient="p2" account="next"/>)
  expect(copyButton()).toBeNull()
  await waitFor(() => expect(create()).toBeEnabled())
  expect(screen.queryByText('有效')).toBeNull()
})

it('撤销回执未知时先核对，重新读取不会重发写入或恢复已撤销地址', async () => {
  api.revokeRecordShare.mockRejectedValueOnce(new Error('lost response'))
  render(<Example/>)
  await createLink()
  fireEvent.click(screen.getByRole('button', { name: '撤销' }))
  await screen.findByRole('alert')
  expect(copyButton()).toBeNull()
  expect(create()).toBeDisabled()
  api.listRecordShares.mockResolvedValue([{ ...share('new'), revokedAt: new Date().toISOString() }])
  fireEvent.click(screen.getByText('重新读取分享'))
  await screen.findByText('已撤销')
  expect(copyButton()).toBeNull()
  expect(api.revokeRecordShare).toHaveBeenCalledOnce()
})

it('未收到创建回执时不能再次创建，核对后只显示已确认的记录', async () => {
  api.createRecordShare.mockRejectedValueOnce(new Error('lost response'))
  render(<Example/>)
  await waitFor(() => expect(create()).toBeEnabled())
  fireEvent.click(create())
  await screen.findByRole('alert')
  expect(create()).toBeDisabled()
  api.listRecordShares.mockResolvedValue([share('created')])
  fireEvent.click(screen.getByText('重新读取分享'))
  await screen.findByText('有效')
  expect(copyButton()).toBeNull()
  expect(api.createRecordShare).toHaveBeenCalledOnce()
})

it('即使不切页也会在到期时移除链接', async () => {
  vi.useFakeTimers()
  const view = render(<Example/>)
  await act(async () => { await vi.advanceTimersByTimeAsync(0) })
  await act(async () => { fireEvent.click(create()); await vi.advanceTimersByTimeAsync(0) })
  expect(copyButton()).toBeEnabled()
  await act(async () => { await vi.advanceTimersByTimeAsync(60001) })
  expect(copyButton()).toBeNull()
  expect(screen.getByText('已过期')).toBeVisible()
  view.unmount()
})

it('创建过程中换病历不会把旧地址交给新患者', async () => {
  let done!: (value: { share: RecordShare; url: string }) => void
  api.createRecordShare.mockReturnValueOnce(new Promise(resolve => { done = resolve }))
  const view = render(<Example/>)
  await waitFor(() => expect(create()).toBeEnabled())
  fireEvent.click(create())
  view.rerender(<Example patient="p2"/>)
  await waitFor(() => expect(create()).toBeEnabled())
  await act(async () => done({ share: share('late'), url }))
  expect(copyButton()).toBeNull()
  expect(view.container.innerHTML).not.toContain(url)
})
