// @vitest-environment happy-dom
/** [INPUT]: 实际协作组件、共享会话、核对组件与合成存储。[OUTPUT]: 建议→核对→确认保存、失败保留、冲突不覆盖。[POS]: Web AI 主流程集成回归。 */
import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import { createMemoryRouter, Link, Outlet, RouterProvider } from 'react-router-dom'
import { LocaleProvider } from '@/lib/locale'
import { PatientContextProvider } from '@/lib/patient-context'
import { WorkspaceSessionProvider, useWorkspaceSession } from '@/lib/workspace/session'
import { EditReview } from '@/components/workspace/edit-review'
import type { PatientRecord } from '@/types/patient'
import { PatientAssistant } from './patient-assistant'

const mocks = vi.hoisted(() => ({ load: vi.fn(), save: vi.fn(), ask: vi.fn() }))
vi.mock('@/lib/auth', () => ({ useOptionalAuth: () => ({ user: { id: 'synthetic-owner' } }) }))
vi.mock('@/lib/records/patient-record-storage', () => ({ loadPatientRecordById: mocks.load, persistPatientRecord: mocks.save, loadLatestPatientRecord: vi.fn().mockResolvedValue(null) }))
vi.mock('@/lib/patient-assistant', async () => ({ ...await vi.importActual('@/lib/patient-assistant'), askPatientAssistant: mocks.ask }))
let stored: PatientRecord
function RecordScreen() { return <><PatientAssistant record={stored}/><Link to="/analytics/p1">指标页</Link></> }
function ReviewScreen() {
  const task = useWorkspaceSession()!
  return <>{task.error && <p role="alert">{task.error}</p>}
    {task.record && task.pendingEdits && <EditReview record={task.record} edits={task.pendingEdits} busy={task.busy} confirmDisabled={task.recordOutdated} onConfirm={() => void task.confirmEdits()} onDiscard={task.discardEdits}/>}
    {task.editFeedback && <p role="status">{task.editFeedback}</p>}
    <Link to="/record/p1">查看病历</Link>
  </>
}
function mount() {
  const router = createMemoryRouter([{ element: <LocaleProvider persist={false}><PatientContextProvider><WorkspaceSessionProvider><Outlet/></WorkspaceSessionProvider></PatientContextProvider></LocaleProvider>, children: [
    { path: '/record/p1', element: <RecordScreen/> }, { path: '/analytics/p1', element: <RecordScreen/> }, { path: '/add', element: <ReviewScreen/> },
  ] }], { initialEntries: ['/record/p1'] })
  render(<RouterProvider router={router}/>)
  return router
}
async function ask() {
  fireEvent.change(screen.getByRole('textbox'), { target: { value: '补充备注：带上报告' } })
  fireEvent.click(screen.getByRole('button', { name: '发送' }))
  await screen.findByRole('button', { name: '核对 1 项修改' })
}
async function openReview() {
  await ask()
  fireEvent.click(screen.getByRole('button', { name: '核对 1 项修改' }))
  return screen.findByRole('button', { name: '确认修改' })
}
beforeEach(() => {
  vi.clearAllMocks()
  stored = { id: 'p1', basicInfo: { name: '佚名' }, clinicalNotes: '原始资料', treatmentLines: [] }
  mocks.load.mockImplementation(async () => structuredClone(stored))
  mocks.save.mockImplementation(async (value: PatientRecord) => { stored = structuredClone(value); return stored })
  mocks.ask.mockResolvedValue({ text: '请核对新增备注', edits: [{ target: { section: 'record', field: 'clinicalNotes' }, value: '原始资料\n带上报告' }] })
})
it('keeps a conversation across pages and writes only after explicit review confirmation', async () => {
  mount()
  await ask()
  expect(mocks.save).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('link', { name: '指标页' }))
  expect(screen.getByText('请核对新增备注')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: '核对 1 项修改' }))
  const confirm = await screen.findByRole('button', { name: '确认修改' })
  expect(stored.clinicalNotes).toBe('原始资料')
  fireEvent.click(confirm)
  await waitFor(() => expect(mocks.save).toHaveBeenCalledOnce())
  expect(stored.clinicalNotes).toBe('原始资料\n带上报告')
  fireEvent.click(screen.getByRole('link', { name: '查看病历' }))
  await screen.findByText('已确认保存')
})
it('retains the proposal after a save failure and retries without another model request', async () => {
  mocks.save.mockRejectedValueOnce(new Error('offline'))
  mount()
  fireEvent.click(await openReview())
  await screen.findByRole('alert')
  expect(stored.clinicalNotes).toBe('原始资料')
  fireEvent.click(screen.getByRole('button', { name: '确认修改' }))
  await waitFor(() => expect(mocks.save).toHaveBeenCalledTimes(2))
  expect(mocks.ask).toHaveBeenCalledOnce()
})
it('refuses a proposal if the saved record changed before review', async () => {
  mount()
  await ask()
  stored = { ...stored, clinicalNotes: '另一页面更新' }
  fireEvent.click(screen.getByRole('button', { name: '核对 1 项修改' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('病历已更新')
  expect(screen.queryByRole('button', { name: '确认修改' })).not.toBeInTheDocument()
  expect(mocks.save).not.toHaveBeenCalled()
})
it('allows review to be retried after the initial patient read fails', async () => {
  mount()
  await ask()
  mocks.load.mockRejectedValue(new Error('offline'))
  fireEvent.click(screen.getByRole('button', { name: '核对 1 项修改' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('读取最新病历失败')
  expect(mocks.save).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('link', { name: '查看病历' }))
  mocks.load.mockImplementation(async () => structuredClone(stored))
  fireEvent.click(screen.getByRole('button', { name: '核对 1 项修改' }))
  await screen.findByRole('button', { name: '确认修改' })
})
it('rechecks before saving and leaves discard available when the record changed during review', async () => {
  mount()
  const confirm = await openReview()
  stored = { ...stored, clinicalNotes: '核对期间的更新' }
  fireEvent.click(confirm)
  expect(await screen.findByRole('alert')).toHaveTextContent('病历已更新')
  expect(mocks.save).not.toHaveBeenCalled()
  expect(screen.getByRole('button', { name: '放弃修改' })).toBeEnabled()
  fireEvent.click(screen.getByRole('button', { name: '放弃修改' }))
  fireEvent.click(screen.getByRole('link', { name: '查看病历' }))
  await screen.findByText('已放弃修改')
})
