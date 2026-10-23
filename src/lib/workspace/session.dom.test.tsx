// @vitest-environment happy-dom
/**
 * [INPUT]: 真实 WorkspaceSessionProvider、Data Router 与可控病历读取/保存边界。
 * [OUTPUT]: 同患者跨页刷新、草稿冲突防覆盖、模式切换提醒和丢弃后恢复回归。
 * [POS]: 新会话边界的生命周期测试；只使用合成资料，无网络请求。
 * [PROTOCOL]: 变更时检查所属 AGENTS.md。
 */
import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Link, Outlet, RouterProvider, createMemoryRouter, useNavigate } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { LocaleProvider } from '@/lib/locale'
import { EditableCell } from '@/components/workspace/report-preview-field'
import type { PatientRecord } from '@/types/patient'
import { WorkspaceSessionProvider, useWorkspaceSession } from './session'
const mocks = vi.hoisted(() => ({ load: vi.fn(), save: vi.fn() }))
vi.mock('@/lib/auth', () => ({ useOptionalAuth: () => ({ user: { id: 'owner-synthetic' } }) }))
vi.mock('@/lib/records/patient-record-storage', () => ({ loadPatientRecordById: mocks.load, persistPatientRecord: mocks.save, loadLatestPatientRecord: vi.fn().mockResolvedValue(null) }))
let stored: PatientRecord
function Task() {
  const task = useWorkspaceSession()!
  const navigate = useNavigate()
  return <>
    <div data-testid="record-name">{task.record?.basicInfo?.name}</div>
    <div data-testid="outdated">{String(task.recordOutdated)}</div>
    <input aria-label="草稿" value={task.extractionInput} onChange={(event) => task.setExtractionInput(event.target.value)} />
    <EditableCell disabled={false} label="局部字段" value="原值" target={{ section: 'basicInfo', field: 'name' }} onCommitField={() => undefined} />
    <button disabled={task.isRefreshing} onClick={() => void task.handleFieldCommit({ section: 'basicInfo', field: 'age' }, '61')}>修改字段</button>
    <button onClick={() => { task.startNew(); navigate('/record/p1') }}>放弃草稿</button>
    <Link to="/record/p1">查看病历</Link><Link to="/demo/home">体验演示</Link><Link to="/record/demo">旧演示链接</Link>
  </>
}
function Other() { return <><button onClick={() => { stored = { ...stored, basicInfo: { name: '其他页面已修改', age: 62 } } }}>修改已存病历</button><Link to="/add?patient=p1">返回添加</Link></> }
function mount() {
  const router = createMemoryRouter([{ element: <LocaleProvider persist={false}><WorkspaceSessionProvider><Outlet /></WorkspaceSessionProvider></LocaleProvider>, children: [{ path: '/add', element: <Task /> }, { path: '/record/p1', element: <Other /> }, { path: '/demo/home', element: <p>演示模式</p> }] }], { initialEntries: ['/add?patient=p1'] })
  render(<RouterProvider router={router} />)
  return router
}
beforeEach(() => {
  vi.clearAllMocks()
  stored = { id: 'p1', basicInfo: { name: '原病历', age: 60 }, treatmentLines: [] }
  mocks.load.mockImplementation(async () => structuredClone(stored))
  mocks.save.mockImplementation(async (record: PatientRecord) => { stored = structuredClone(record); return record })
})

it('reloads the same patient after another page edits the record', async () => {
  mount()
  await screen.findByText('原病历')
  fireEvent.click(screen.getByText('查看病历'))
  fireEvent.click(screen.getByText('修改已存病历'))
  fireEvent.click(screen.getByText('返回添加'))
  await screen.findByText('其他页面已修改')
  fireEvent.click(screen.getByText('修改字段'))
  await waitFor(() => expect(mocks.save).toHaveBeenCalledOnce())
  expect(stored.basicInfo).toEqual({ name: '其他页面已修改', age: 61 })
})

it('retains a draft but prevents it from overwriting a newer record', async () => {
  mount()
  await screen.findByText('原病历')
  fireEvent.change(screen.getByLabelText('草稿'), { target: { value: '保留的文字' } })
  fireEvent.click(screen.getByText('查看病历'))
  fireEvent.click(screen.getByText('修改已存病历'))
  fireEvent.click(screen.getByText('返回添加'))
  await waitFor(() => expect(screen.getByTestId('outdated')).toHaveTextContent('true'))
  expect(screen.getByLabelText('草稿')).toHaveValue('保留的文字')
  fireEvent.click(screen.getByText('修改字段'))
  expect(mocks.save).not.toHaveBeenCalled()
  expect(stored.basicInfo?.name).toBe('其他页面已修改')
})

it('requires an explicit discard before crossing into Demo', async () => {
  const router = mount()
  await screen.findByText('原病历')
  fireEvent.change(screen.getByLabelText('草稿'), { target: { value: '未保存输入' } })
  fireEvent.click(screen.getByText('体验演示'))
  await screen.findByRole('alertdialog')
  expect(router.state.location.pathname).toBe('/add')
  fireEvent.click(screen.getByText('返回任务'))
  expect(screen.getByLabelText('草稿')).toHaveValue('未保存输入')
  fireEvent.click(screen.getByText('体验演示'))
  fireEvent.click(await screen.findByText('放弃并继续'))
  await screen.findByText('演示模式')
  expect(mocks.save).not.toHaveBeenCalled()
})

it('restores an existing patient after discarding a draft and returning', async () => {
  mount()
  await screen.findByText('原病历')
  fireEvent.change(screen.getByLabelText('草稿'), { target: { value: '丢弃内容' } })
  fireEvent.click(screen.getByText('放弃草稿'))
  fireEvent.click(screen.getByText('返回添加'))
  await screen.findByText('原病历')
  expect(screen.getByLabelText('草稿')).toHaveValue('')
  fireEvent.click(screen.getByText('修改字段'))
  await waitFor(() => expect(mocks.save).toHaveBeenCalledOnce())
})

it('protects a cell value that has not been submitted to the controller', async () => {
  const router = mount()
  await screen.findByText('原病历')
  fireEvent.click(screen.getByRole('button', { name: /局部字段/ }))
  fireEvent.change(screen.getByLabelText('局部字段'), { target: { value: '正在输入的内容' } })
  fireEvent.click(screen.getByText('查看病历'))
  await screen.findByRole('alertdialog')
  expect(router.state.location.pathname).toBe('/add')
  fireEvent.click(screen.getByText('返回任务'))
  expect(screen.getByLabelText('局部字段')).toHaveValue('正在输入的内容')
  fireEvent.click(screen.getByText('取消'))
  fireEvent.click(screen.getByText('查看病历'))
  await screen.findByText('返回添加')
  expect(mocks.save).not.toHaveBeenCalled()
})

it('also protects drafts when a legacy alias crosses the Demo boundary', async () => {
  const router = mount()
  await screen.findByText('原病历')
  fireEvent.change(screen.getByLabelText('草稿'), { target: { value: '未保存输入' } })
  fireEvent.click(screen.getByText('旧演示链接'))
  await screen.findByRole('alertdialog')
  expect(router.state.location.pathname).toBe('/add')
})

it('does not mistake key ordering and empty lab arrays for edits to the saved record', async () => {
  mount()
  await screen.findByText('原病历')
  fireEvent.change(screen.getByLabelText('草稿'), { target: { value: '保留的文字' } })
  fireEvent.click(screen.getByText('查看病历'))
  stored = { treatmentLines: [], basicInfo: { age: 60, name: '原病历' }, id: 'p1', labResults: [] }
  fireEvent.click(screen.getByText('返回添加'))
  await waitFor(() => expect(mocks.load).toHaveBeenCalledTimes(2))
  await waitFor(() => expect(screen.getByText('修改字段')).not.toBeDisabled())
  expect(screen.getByTestId('outdated')).toHaveTextContent('false')
  expect(screen.getByLabelText('草稿')).toHaveValue('保留的文字')
})
