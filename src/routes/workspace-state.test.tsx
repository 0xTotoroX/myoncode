/** @vitest-environment happy-dom */
/**
 * [INPUT]: WorkspacePage、React 测试库、Router 及 OCR/提取/保存 mock。
 * [OUTPUT]: 主题/语言、确认前零写入、草稿更正、串行编辑、幂等重试及账号/患者迟到结果隔离回归。
 * [POS]: 工作台状态稳定性与患者范围化验读回的生命周期测试。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import '@testing-library/jest-dom/vitest'
import userEvent from '@testing-library/user-event'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ComponentProps, ReactNode } from 'react'
import { MemoryRouter, useNavigate } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ theme: 'light', locale: 'zh', extract: vi.fn(), edit: vi.fn(), save: vi.fn(async (...args: [import('@/types/patient').PatientRecord, string?, string?]) => args[0]), user: { id: 'test-user' }, latest: vi.fn(), byId: vi.fn(), ocr: vi.fn() }))
vi.mock('@/lib/theme', () => ({ useTheme: () => ({ theme: mocks.theme }) }))
vi.mock('@/lib/locale', () => ({ useLocale: () => ({ locale: mocks.locale }) }))
vi.mock('@/lib/auth', () => ({ useOptionalAuth: () => ({ user: mocks.user }) }))
vi.mock('@/lib/records/patient-record-storage', () => ({ loadLatestPatientRecord: mocks.latest, loadPatientRecordById: mocks.byId, persistPatientRecord: mocks.save }))
vi.mock('@/lib/extraction', async () => ({ ...await vi.importActual('@/lib/extraction'), extractPatientRecord: mocks.extract }))
vi.mock('@/lib/records/record-editing', async () => ({ ...await vi.importActual('@/lib/records/record-editing'), extractPatientRecordEdits: mocks.edit }))
vi.mock('@/lib/documents/read-medical-document', () => ({ readMedicalDocument: mocks.ocr }))
vi.mock('@/lib/medical-document-ocr', () => ({ recognizeMedicalDocument: mocks.ocr, getMedicalDocumentOcrMessage: () => 'OCR failed' }))
vi.mock('@/components/app-shell', () => ({ ArchiveSideNav: () => null, ClinicalTopBar: () => null }))
vi.mock('@/components/system/surfaces', () => ({ MainShell: ({ children }: { children: ReactNode }) => <div>{children}</div>, PanelSurface: ({ children }: { children: ReactNode }) => <div>{children}</div>, SectionSurface: ({ children }: { children: ReactNode }) => <div>{children}</div> }))
vi.mock('@/components/workspace/report-preview-frame', () => ({ ReportPreviewFrame: ({ isSaving, record, onCommitField }: ComponentProps<typeof import('@/components/workspace/report-preview-frame').ReportPreviewFrame>) => <><output aria-label="saving">{String(isSaving)}</output><output aria-label="record">{JSON.stringify(record)}</output><button onClick={() => onCommitField({ section: 'basicInfo', field: 'age' }, '63')}>修改年龄</button><button onClick={() => onCommitField({ section: 'basicInfo', field: 'name' }, '更正姓名')}>修改姓名</button></> }))
vi.mock('@/components/workspace/lab-report-import', () => ({ LabReportImport: ({ record, onSaved }: ComponentProps<typeof import('@/components/workspace/lab-report-import').LabReportImport>) => <button onClick={() => void onSaved(record!.id!)}>完成化验保存</button> }))
vi.mock('@/components/workspace/extraction-composer', () => ({ ExtractionComposer: ({ error, extractionInput, onInputChange, onImportFile, onConfirmOcrText, onExtract, onExtractAsNew, onRetry, retryMode, ocrState }: ComponentProps<typeof import('@/components/workspace/extraction-composer').ExtractionComposer>) => <>
  <button onClick={onExtract}>提取示例</button>
  {onExtractAsNew ? <button onClick={onExtractAsNew}>新建另一病历</button> : null}
  <textarea aria-label="患者资料" value={extractionInput} onChange={(event) => onInputChange(event.target.value)} />
  <button onClick={() => onImportFile?.(new File(['synthetic'], 'synthetic.png', { type: 'image/png' }))}>识别示例</button>
  {ocrState?.text ? <button onClick={onConfirmOcrText}>确认识别文字</button> : null}
  <output aria-label="待确认文字">{ocrState?.text}</output>
  <output aria-label="工作台错误">{error}</output>
  {retryMode === 'save' ? <button onClick={onRetry}>重试保存病历</button> : null}
</> }))
import { WorkspacePage } from './workspace-page'
function renderWorkspace(entry = '/app') {
  return render(<WorkspacePage />, { wrapper: ({ children }: { children: ReactNode }) => <MemoryRouter initialEntries={[entry]}>{children}</MemoryRouter> })
}
beforeEach(() => { vi.resetAllMocks(); mocks.save.mockImplementation(async (record) => ({ ...record, id: record.id ?? 'saved-patient' })); mocks.user = { id: 'test-user' }; mocks.locale = 'zh'; mocks.theme = 'light'; mocks.latest.mockResolvedValue(null); mocks.byId.mockResolvedValue(null); mocks.ocr.mockResolvedValue({ text: '合成 OCR 内容' }) })
describe('stable workspace state', () => {
  it('keeps a typed draft across both theme changes', async () => {
    const view = renderWorkspace()
    await waitFor(() => expect(mocks.latest).toHaveBeenCalled())
    fireEvent.change(screen.getByLabelText('患者资料'), { target: { value: '用户尚未提交的病历输入' } })
    mocks.theme = 'dark'; view.rerender(<WorkspacePage />)
    expect((screen.getByLabelText('患者资料') as HTMLTextAreaElement).value).toBe('用户尚未提交的病历输入')
    mocks.theme = 'light'; view.rerender(<WorkspacePage />)
    expect((screen.getByLabelText('患者资料') as HTMLTextAreaElement).value).toBe('用户尚未提交的病历输入')
  })
  it('keeps OCR text awaiting confirmation after switching theme', async () => {
    const view = renderWorkspace()
    fireEvent.click(screen.getByRole('button', { name: '识别示例' }))
    await waitFor(() => expect(screen.getByLabelText('待确认文字').textContent).toBe('合成 OCR 内容'))
    mocks.theme = 'dark'; view.rerender(<WorkspacePage />)
    expect(screen.getByLabelText('待确认文字').textContent).toBe('合成 OCR 内容')
  })
})

function pendingRecord() {
  let resolve!: (record: import('@/types/patient').PatientRecord) => void
  const promise = new Promise<import('@/types/patient').PatientRecord>((done) => { resolve = done })
  return { promise, resolve }
}
it('keeps saving across locale and same-user auth refresh', async () => {
  const record = { id: 'record-a', basicInfo: { name: 'Original' }, treatmentLines: [] }
  mocks.byId.mockResolvedValue(record)
  const pending = pendingRecord(); mocks.save.mockImplementationOnce(() => pending.promise)
  const view = renderWorkspace('/app?patient=record-a')
  await waitFor(() => expect(screen.getByLabelText('record').textContent).toContain('Original'))
  fireEvent.click(screen.getByText('修改年龄'))
  await waitFor(() => expect(mocks.save).toHaveBeenCalledTimes(1))
  mocks.locale = 'en'; mocks.user = { id: 'test-user' }; view.rerender(<WorkspacePage />)
  await act(async () => pending.resolve(mocks.save.mock.calls[0][0]))
  await waitFor(() => expect(screen.getByLabelText('saving').textContent).toBe('false'))
  expect(mocks.byId).toHaveBeenCalledTimes(1)
  expect(screen.getByLabelText('record').textContent).toContain('63')
})
it('discards an old account extraction before any persistence call', async () => {
  const pending = pendingRecord(); mocks.extract.mockReturnValueOnce(pending.promise)
  const view = renderWorkspace()
  fireEvent.change(screen.getByLabelText('患者资料'), { target: { value: '合成账号 A 输入' } })
  fireEvent.click(screen.getByText('提取示例'))
  await waitFor(() => expect(mocks.extract).toHaveBeenCalledTimes(1))
  mocks.user = { id: 'other-user' }; view.rerender(<WorkspacePage />)
  await act(async () => pending.resolve({ basicInfo: { name: 'A private draft' }, treatmentLines: [] }))
  expect(mocks.save).not.toHaveBeenCalled()
  expect((screen.getByLabelText('患者资料') as HTMLTextAreaElement).value).toBe('')
})
it('drops interrupted visit-file progress across accounts even for the same patient id and file', async ({ onTestFinished }) => {
  const llm = await import('@/lib/llm')
  const storage = await import('@/lib/follow-up-storage')
  onTestFinished(() => { vi.restoreAllMocks() })
  vi.spyOn(storage, 'loadFollowUpVisits').mockResolvedValue([])
  const saveVisits = vi.spyOn(storage, 'importFollowUpVisits').mockResolvedValue([])
  const requests: number[] = []
  vi.spyOn(llm, 'chat').mockImplementation(async messages => {
    const part = Number(messages[0].content.match(/# 合成段 (\d)/)?.[1])
    requests.push(part)
    if (requests.length === 2) throw new llm.ChatError('LLMTimeoutError', 'Model request timed out.', 504)
    return JSON.stringify({ visits: [{ visitedOn: `2026-09-0${part}`, examination: '合成检查', conclusion: '合成所见' }] })
  })
  mocks.byId.mockResolvedValue({ id: 'record-a', basicInfo: { name: '合成患者' }, treatmentLines: [] })
  const text = [1, 2].map(i => `# 合成段 ${i}\n\n${'随访'.repeat(900)}`).join('\n')
  mocks.ocr.mockResolvedValue({ text })
  const view = renderWorkspace('/add?task=follow-ups&patient=record-a')
  const select = () => fireEvent.change(screen.getByLabelText('选择随访文件'), { target: { files: [new File([text], 'same.md')] } })
  await screen.findByText('当前患者：合成患者')
  select()
  await screen.findByRole('button', { name: '重试此文件' })
  mocks.user = { id: 'another-user' }
  view.rerender(<WorkspacePage />)
  await screen.findByText('当前患者：合成患者')
  expect(screen.queryByRole('button', { name: '重试此文件' })).toBeNull()
  expect(screen.queryByText('查看提取原文')).toBeNull()
  select()
  await screen.findByRole('heading', { name: '核对随访 · 已选 2 / 2 条' })
  expect(requests).toEqual([1, 2, 1, 2])
  expect(saveVisits).not.toHaveBeenCalled()
})
it('blocks a second follow-up while the first model request is pending', async () => {
  const record = { id: 'record-a', basicInfo: { name: 'Original' }, treatmentLines: [] }
  mocks.byId.mockResolvedValue(record)
  const pending = pendingRecord(); mocks.extract.mockReturnValueOnce(pending.promise)
  renderWorkspace('/app?patient=record-a')
  const field = await openFollowUp()
  fireEvent.change(field, { target: { value: '第一条补充' } })
  fireEvent.click(screen.getByText('提交补充'))
  expect((screen.getByText('提交补充') as HTMLButtonElement).disabled).toBe(true)
  fireEvent.click(screen.getByText('提交补充'))
  expect(mocks.extract).toHaveBeenCalledTimes(1)
  await act(async () => pending.resolve(record))
  expect(mocks.save).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: '确认并保存病历' }))
  await waitFor(() => expect(mocks.save).toHaveBeenCalledTimes(1))
})

it('retries an initial extraction save without another model call', async () => {
  const record = { basicInfo: { name: '合成患者' }, treatmentLines: [] }
  mocks.extract.mockResolvedValueOnce(record)
  mocks.save.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ ...record, id: 'saved-patient' })
  renderWorkspace()
  fireEvent.change(screen.getByLabelText('患者资料'), { target: { value: '合成提取输入' } })
  fireEvent.click(screen.getByRole('button', { name: '提取示例' }))
  const confirm = await screen.findByRole('button', { name: '确认并保存病历' })
  expect(mocks.save).not.toHaveBeenCalled()
  fireEvent.click(confirm)
  fireEvent.click(await screen.findByRole('button', { name: '重试保存病历' }))
  await waitFor(() => expect(screen.queryByRole('button', { name: '重试保存病历' })).toBeNull())
  expect(mocks.extract).toHaveBeenCalledTimes(1)
  expect(mocks.save).toHaveBeenCalledTimes(2)
  expect(mocks.save.mock.calls[1][0]).toEqual(record)
  const requestId = mocks.save.mock.calls[0][2]
  expect(requestId).toMatch(/^[0-9a-f-]{36}$/)
  expect(mocks.save.mock.calls[1][2]).toBe(requestId)
})

it('loads the explicit patient and reloads their saved lab data without creating a patient', async () => {
  const record = { id: 'patient-b', basicInfo: { name: '指定患者' }, treatmentLines: [] }
  mocks.byId.mockResolvedValueOnce(record).mockResolvedValueOnce({ ...record, labResults: [{ itemCode: 'wbc', value: 4.2 }] })
  renderWorkspace('/app?patient=patient-b')
  await waitFor(() => expect(screen.getByLabelText('record').textContent).toContain('指定患者'))
  fireEvent.click(screen.getByRole('button', { name: '化验报告' }))
  fireEvent.click(screen.getByRole('button', { name: '完成化验保存' }))
  await waitFor(() => expect(screen.getByLabelText('record').textContent).toContain('wbc'))
  expect(mocks.byId.mock.calls).toEqual([['patient-b'], ['patient-b']])
  expect(mocks.latest).not.toHaveBeenCalled()
  expect(mocks.extract).not.toHaveBeenCalled()
  expect(mocks.save).not.toHaveBeenCalled()
})

it('uses a fresh request id for each new draft and after changing accounts', async () => {
  const record = { basicInfo: { name: '合成患者' }, treatmentLines: [] }
  mocks.extract.mockResolvedValue(record)
  mocks.save.mockImplementation(async (draft) => ({ ...draft, id: 'saved-patient' }))
  const view = renderWorkspace()
  fireEvent.change(screen.getByLabelText('患者资料'), { target: { value: '第一份新病历' } })
  fireEvent.click(screen.getByRole('button', { name: '提取示例' }))
  fireEvent.click(await screen.findByRole('button', { name: '确认并保存病历' }))
  await waitFor(() => expect(mocks.save).toHaveBeenCalledTimes(1))
  await waitFor(() => expect(screen.getByLabelText('患者资料')).toHaveValue(''))
  fireEvent.change(screen.getByLabelText('患者资料'), { target: { value: '另一份合成输入' } })
  fireEvent.click(screen.getByRole('button', { name: '提取示例' }))
  fireEvent.click(await screen.findByRole('button', { name: '确认并保存病历' }))
  await waitFor(() => expect(mocks.save).toHaveBeenCalledTimes(2))
  mocks.user = { id: 'another-user' }; view.rerender(<WorkspacePage />)
  fireEvent.change(screen.getByLabelText('患者资料'), { target: { value: '新账号病历' } })
  fireEvent.click(screen.getByRole('button', { name: '提取示例' }))
  fireEvent.click(await screen.findByRole('button', { name: '确认并保存病历' }))
  await waitFor(() => expect(mocks.save).toHaveBeenCalledTimes(3))
  expect(new Set(mocks.save.mock.calls.map((call) => call[2])).size).toBe(3)
  expect(mocks.save.mock.calls[2][1]).toBe('another-user')
})


it('holds follow-up and field edits until the pending OCR operation finishes', async () => {
  const record = { id: 'record-a', basicInfo: { name: 'Synthetic patient' }, treatmentLines: [] }
  mocks.byId.mockResolvedValue(record)
  let finishOcr!: (result: { text: string }) => void
  mocks.ocr.mockReturnValueOnce(new Promise<{ text: string }>((resolve) => { finishOcr = resolve }))
  renderWorkspace('/app?patient=record-a')
  const answer = await openFollowUp()
  fireEvent.click(screen.getByRole('button', { name: '识别示例' }))
  fireEvent.change(answer, { target: { value: '合成追问回答' } })
  fireEvent.click(screen.getByRole('button', { name: '提交补充' }))
  fireEvent.click(screen.getByRole('button', { name: '修改年龄' }))
  expect(mocks.extract).not.toHaveBeenCalled()
  expect(mocks.save).not.toHaveBeenCalled()
  await act(async () => finishOcr({ text: '合成 OCR 内容' }))
  expect(screen.getByLabelText('待确认文字').textContent).toBe('合成 OCR 内容')
  fireEvent.click(screen.getByRole('button', { name: '修改年龄' }))
  await waitFor(() => expect(mocks.save).toHaveBeenCalledTimes(1))
})

it('starts only one OCR request when import is invoked twice before completion', async () => {
  let finishOcr!: (result: { text: string }) => void
  mocks.ocr.mockReturnValueOnce(new Promise<{ text: string }>((resolve) => { finishOcr = resolve }))
  renderWorkspace()
  fireEvent.click(screen.getByRole('button', { name: '识别示例' }))
  fireEvent.click(screen.getByRole('button', { name: '识别示例' }))
  expect(mocks.ocr).toHaveBeenCalledTimes(1)
  await act(async () => finishOcr({ text: '合成 OCR 内容' }))
  expect(screen.getByLabelText('待确认文字').textContent).toBe('合成 OCR 内容')
})

it('drops pending OCR text when the account changes and accepts the new account import', async () => {
  let finishOcr!: (result: { text: string }) => void
  mocks.ocr.mockReturnValueOnce(new Promise<{ text: string }>((resolve) => { finishOcr = resolve }))
  const view = renderWorkspace()
  fireEvent.click(screen.getByRole('button', { name: '识别示例' }))
  mocks.user = { id: 'another-user' }
  view.rerender(<WorkspacePage />)
  await act(async () => finishOcr({ text: '旧账号合成 OCR 内容' }))
  expect(screen.getByLabelText('待确认文字').textContent).toBe('')
  fireEvent.click(screen.getByRole('button', { name: '识别示例' }))
  await waitFor(() => expect(screen.getByLabelText('待确认文字').textContent).toBe('合成 OCR 内容'))
  expect(mocks.save).not.toHaveBeenCalled()
})


it('ignores a late initial-load failure once a new extraction owns the workspace', async () => {
  let failLoad!: (error: Error) => void
  mocks.latest.mockReturnValueOnce(new Promise((_, reject) => { failLoad = reject }))
  const extraction = pendingRecord()
  mocks.extract.mockReturnValueOnce(extraction.promise)
  renderWorkspace()
  await waitFor(() => expect(mocks.latest).toHaveBeenCalledTimes(1))
  fireEvent.change(screen.getByLabelText('患者资料'), { target: { value: '新病历合成输入' } })
  fireEvent.click(screen.getByRole('button', { name: '提取示例' }))
  await act(async () => failLoad(new Error('late load failure')))
  expect(screen.getByLabelText('工作台错误').textContent).toBe('')
  await act(async () => extraction.resolve({ basicInfo: { name: 'New synthetic record' }, treatmentLines: [] }))
  expect(screen.getByLabelText('record').textContent).toContain('New synthetic record')
  expect(mocks.save).not.toHaveBeenCalled()
})

async function openFollowUp() {
  const summary = await screen.findByText(/^补充缺失信息（/)
  expect(summary.closest('details')).not.toHaveAttribute('open')
  await userEvent.click(summary)
  expect(summary.closest('details')).toHaveAttribute('open')
  return screen.getByPlaceholderText('一次性补充缺失信息...')
}

async function extractDraft() {
  mocks.extract.mockResolvedValueOnce({ basicInfo: { name: '合成草稿' }, treatmentLines: [] })
  fireEvent.change(screen.getByLabelText('患者资料'), { target: { value: '合成提取输入' } })
  fireEvent.click(screen.getByRole('button', { name: '提取示例' }))
  await screen.findByRole('button', { name: '确认并保存病历' })
  expect(mocks.save).not.toHaveBeenCalled()
}

it('shows the latest record only as links and never makes it the implicit edit target', async () => {
  mocks.latest.mockResolvedValue({ id: 'recent-a', basicInfo: { name: '最近患者' }, treatmentLines: [] })
  renderWorkspace()
  expect(await screen.findByRole('link', { name: '继续整理：最近患者' })).toHaveAttribute('href', '/add?patient=recent-a')
  expect(screen.queryByLabelText('record')).toBeNull()
  expect(screen.queryByRole('button', { name: '确认并保存病历' })).toBeNull()
  await extractDraft()
  expect(mocks.edit).not.toHaveBeenCalled()
  expect(mocks.byId).not.toHaveBeenCalled()
  expect(mocks.extract).toHaveBeenCalledWith('合成提取输入')
})

it('keeps field, conversational and follow-up corrections in memory until confirmation', async () => {
  renderWorkspace()
  await extractDraft()
  expect(screen.queryByRole('button', { name: '化验报告' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: '修改年龄' }))
  await waitFor(() => expect(screen.getByLabelText('record')).toHaveTextContent('63'))
  expect(mocks.save).not.toHaveBeenCalled()
  await userEvent.click(screen.getByText('补充或更正资料'))
  mocks.edit.mockResolvedValueOnce([{ target: { section: 'basicInfo', field: 'name' }, value: '草稿更正' }])
  fireEvent.change(screen.getByLabelText('患者资料'), { target: { value: '更正姓名为草稿更正' } })
  fireEvent.click(screen.getByRole('button', { name: '提取示例' }))
  await screen.findByRole('heading', { name: '核对修改' })
  expect(screen.getByRole('region', { name: '核对修改' })).toHaveTextContent('草稿更正')
  expect(mocks.save).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: '确认修改' }))
  await waitFor(() => expect(screen.getByLabelText('record')).toHaveTextContent('草稿更正'))
  expect(mocks.save).not.toHaveBeenCalled()
  const draft = JSON.parse(screen.getByLabelText('record').textContent!)
  mocks.extract.mockResolvedValueOnce({ ...draft, basicInfo: { ...draft.basicInfo, stage: 'II' } })
  const answer = await openFollowUp()
  fireEvent.change(answer, { target: { value: '分期为 II' } })
  fireEvent.click(screen.getByRole('button', { name: '提交补充' }))
  await waitFor(() => expect(screen.getByLabelText('record')).toHaveTextContent('II'))
  expect(mocks.save).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: '确认并保存病历' }))
  await waitFor(() => expect(mocks.save).toHaveBeenCalledTimes(1))
  expect(mocks.save.mock.calls[0][0].basicInfo).toMatchObject({ name: '草稿更正', age: 63, stage: 'II' })
  await waitFor(() => expect(screen.queryByRole('button', { name: '确认并保存病历' })).toBeNull())

})

it('serializes edits to a saved record and preserves both changes', async () => {
  mocks.byId.mockResolvedValue({ id: 'record-a', basicInfo: { name: 'Original' }, treatmentLines: [] })
  const first = pendingRecord()
  mocks.save.mockImplementationOnce(() => first.promise)
  renderWorkspace('/app?patient=record-a')
  await screen.findByLabelText('record')
  fireEvent.click(screen.getByRole('button', { name: '修改年龄' }))
  fireEvent.click(screen.getByRole('button', { name: '修改姓名' }))
  await waitFor(() => expect(mocks.save).toHaveBeenCalledTimes(1))
  await act(async () => first.resolve(mocks.save.mock.calls[0][0]))
  await waitFor(() => expect(mocks.save).toHaveBeenCalledTimes(2))
  expect(mocks.save.mock.calls[1][0]).toMatchObject({ id: 'record-a', basicInfo: { name: '更正姓名', age: 63 } })
  await waitFor(() => expect(screen.getByLabelText('saving')).toHaveTextContent('false'))
})

it('allows only one pending confirmation and retries with the same request id', async () => {
  let fail!: (error: Error) => void
  mocks.save.mockImplementationOnce(() => new Promise((_, reject) => { fail = reject }))
  renderWorkspace()
  await extractDraft()
  const confirm = screen.getByRole('button', { name: '确认并保存病历' })
  fireEvent.click(confirm)
  fireEvent.click(confirm)
  expect(confirm).toBeDisabled()
  expect(mocks.save).toHaveBeenCalledTimes(1)
  fireEvent.click(screen.getByRole('button', { name: '修改姓名' }))
  await act(async () => fail(new Error('response lost after commit')))
  const original = mocks.save.mock.calls[0]
  expect(screen.getByRole('button', { name: '重试保存病历' })).toBeEnabled()
  fireEvent.click(screen.getByRole('button', { name: '修改年龄' }))
  expect(mocks.save).toHaveBeenCalledTimes(1)
  fireEvent.click(screen.getByRole('button', { name: '重试保存病历' }))
  await waitFor(() => expect(screen.queryByRole('button', { name: '确认并保存病历' })).toBeNull())
  expect(mocks.save).toHaveBeenCalledTimes(2)
  expect(mocks.save.mock.calls[1]).toEqual(original)
  expect(mocks.extract).toHaveBeenCalledTimes(1)
})

it('discards an unconfirmed draft without persisting it', async () => {
  renderWorkspace()
  await extractDraft()
  fireEvent.click(screen.getByRole('button', { name: '修改年龄' }))
  await waitFor(() => expect(screen.getByLabelText('saving')).toHaveTextContent('false'))
  fireEvent.click(screen.getByRole('button', { name: '放弃草稿' }))
  fireEvent.click(screen.getByRole('button', { name: '确认放弃' }))
  expect(screen.queryByLabelText('record')).toBeNull()
  expect(screen.getByLabelText('患者资料')).toHaveValue('')
  expect(mocks.save).not.toHaveBeenCalled()
})

it('clears the old draft and ignores its pending save after an account switch', async () => {
  const first = pendingRecord()
  const view = renderWorkspace()
  await extractDraft()
  mocks.save.mockImplementationOnce(() => first.promise)
  fireEvent.click(screen.getByRole('button', { name: '确认并保存病历' }))
  expect(mocks.save.mock.calls[0][1]).toBe('test-user')
  mocks.user = { id: 'another-user' }; view.rerender(<WorkspacePage />)
  expect(screen.queryByLabelText('record')).toBeNull()
  expect(screen.queryByRole('button', { name: '确认并保存病历' })).toBeNull()
  await act(async () => first.resolve({ basicInfo: { name: 'OLD PRIVATE RECORD' }, id: 'old-id', treatmentLines: [] }))
  expect(screen.queryByLabelText('record')).toBeNull()
  expect(mocks.save).toHaveBeenCalledTimes(1)
})

it('does not fall back to the latest patient when an explicit patient is missing', async () => {
  mocks.latest.mockResolvedValue({ id: 'wrong-patient', treatmentLines: [] })
  renderWorkspace('/app?patient=missing-patient')
  await waitFor(() => expect(screen.getByLabelText('工作台错误')).toHaveTextContent('未找到这位患者的病历'))
  expect(mocks.byId).toHaveBeenCalledWith('missing-patient')
  expect(mocks.latest).not.toHaveBeenCalled()
  expect(screen.queryByLabelText('record')).toBeNull()
  expect(mocks.save).not.toHaveBeenCalled()
})


function PatientNavigation() {
  const navigate = useNavigate()
  return <button onClick={() => navigate('/app?patient=patient-b')}>切换指定患者</button>
}

it('ignores a late explicit-patient load after selecting another patient', async () => {
  const oldLoad = pendingRecord()
  mocks.byId.mockReturnValueOnce(oldLoad.promise).mockResolvedValueOnce({ id: 'patient-b', basicInfo: { name: '指定患者乙' }, treatmentLines: [] })
  render(<MemoryRouter initialEntries={['/app?patient=patient-a']}><PatientNavigation /><WorkspacePage /></MemoryRouter>)
  await waitFor(() => expect(mocks.byId).toHaveBeenCalledWith('patient-a'))
  fireEvent.click(screen.getByRole('button', { name: '切换指定患者' }))
  await waitFor(() => expect(screen.getByLabelText('record')).toHaveTextContent('指定患者乙'))
  await act(async () => oldLoad.resolve({ id: 'patient-a', basicInfo: { name: '过期患者甲' }, treatmentLines: [] }))
  expect(screen.getByLabelText('record')).not.toHaveTextContent('过期患者甲')
  fireEvent.click(screen.getByRole('button', { name: '修改年龄' }))
  await waitFor(() => expect(mocks.save).toHaveBeenCalledTimes(1))
  expect(mocks.save.mock.calls[0][0]).toMatchObject({ id: 'patient-b', basicInfo: { name: '指定患者乙', age: 63 } })
  expect(mocks.latest).not.toHaveBeenCalled()
})

it('recovers a failed saved-record edit without carrying the failed field into the next write', async () => {
  mocks.byId.mockResolvedValue({ id: 'record-a', basicInfo: { name: 'Original', age: 40 }, treatmentLines: [] })
  mocks.save.mockRejectedValueOnce(new Error('offline'))
  renderWorkspace('/app?patient=record-a')
  await screen.findByLabelText('record')
  fireEvent.click(screen.getByRole('button', { name: '修改年龄' }))
  await waitFor(() => expect(screen.getByLabelText('工作台错误').textContent).not.toBe(''))
  expect(screen.getByLabelText('record')).toHaveTextContent('40')
  expect(screen.getByLabelText('record')).not.toHaveTextContent('63')
  fireEvent.click(screen.getByRole('button', { name: '修改姓名' }))
  await waitFor(() => expect(mocks.save).toHaveBeenCalledTimes(2))
  expect(mocks.save.mock.calls[1][0]).toMatchObject({ id: 'record-a', basicInfo: { name: '更正姓名', age: 40 } })
  await waitFor(() => expect(screen.getByLabelText('工作台错误').textContent).toBe(''))
})


it('keeps an uploaded report attached to the explicitly selected patient until review', async () => {
  const original = { id: 'patient-b', basicInfo: { name: '指定患者', age: 40 }, treatmentLines: [] }
  mocks.byId.mockResolvedValue(original)
  mocks.extract.mockResolvedValue({ ...original, basicInfo: { ...original.basicInfo, age: 41 } })
  renderWorkspace('/add?patient=patient-b')
  await screen.findByLabelText('record')
  fireEvent.click(screen.getByRole('button', { name: '识别示例' }))
  fireEvent.click(await screen.findByRole('button', { name: '确认识别文字' }))
  await screen.findByRole('button', { name: '确认并保存病历' })
  expect(mocks.extract).toHaveBeenCalledWith('合成 OCR 内容', original)
  expect(mocks.save).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: '确认并保存病历' }))
  await waitFor(() => expect(mocks.save).toHaveBeenCalledTimes(1))
  expect(mocks.save.mock.calls[0][0]).toMatchObject({ id: 'patient-b', basicInfo: { age: 41 } })
})

it('does not persist conversational edits until confirmation and retries only the save', async () => {
  const original = { id: 'patient-a', basicInfo: { name: 'Original' }, treatmentLines: [] }
  mocks.byId.mockResolvedValue(original)
  mocks.edit.mockResolvedValue([{ target: { section: 'basicInfo', field: 'name' }, value: 'Confirmed' }])
  mocks.save.mockRejectedValueOnce(new Error('offline'))
  renderWorkspace('/add?patient=patient-a')
  await screen.findByLabelText('record')
  fireEvent.change(screen.getByLabelText('患者资料'), { target: { value: '修改姓名' } })
  fireEvent.click(screen.getByRole('button', { name: '提取示例' }))
  const confirm = await screen.findByRole('button', { name: '确认修改' })
  expect(mocks.save).not.toHaveBeenCalled()
  expect(screen.getByRole('region', { name: '核对修改' })).toHaveTextContent('Original')
  fireEvent.click(confirm)
  await screen.findByRole('alert')
  fireEvent.click(screen.getByRole('button', { name: '确认修改' }))
  await waitFor(() => expect(screen.getByLabelText('record')).toHaveTextContent('Confirmed'))
  expect(mocks.edit).toHaveBeenCalledTimes(1)
  expect(mocks.save).toHaveBeenCalledTimes(2)
})
