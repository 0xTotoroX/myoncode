/** @vitest-environment happy-dom */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
const mocks = vi.hoisted(() => ({ read: vi.fn(), extract: vi.fn(), load: vi.fn(), save: vi.fn() }))
vi.mock('@/lib/locale', () => ({ useLocale: () => ({ locale: 'zh' }) }))
vi.mock('@/lib/documents/read-medical-document', () => ({ readMedicalDocument: mocks.read }))
vi.mock('@/lib/follow-up-import', () => ({ extractFollowUpDocument: mocks.extract }))
vi.mock('@/lib/follow-up-storage', () => ({ loadFollowUpVisits: mocks.load, importFollowUpVisits: mocks.save }))
import { FollowUpImport } from './follow-up-import'
const patient = { id: 'patient-a', basicInfo: { name: '合成患者' }, treatmentLines: [] }
const draft = { id: 'row-one', visitedOn: '2026-09-01', dateBasis: 'examination', examination: 'CT', conclusion: '结节1.2mm，未增大。', sources: [{ name: 'synthetic.md', section: '' }] }
const props = () => ({ disabled: false, record: patient, onActiveChange: vi.fn(), onSaved: vi.fn() })
const mount = () => { const options = props(); return { ...render(<MemoryRouter><FollowUpImport {...options}/></MemoryRouter>), options } }
async function upload() {
  fireEvent.change(screen.getByLabelText('选择随访文件'), { target: { files: [new File(['synthetic'], 'synthetic.md')] } })
  await screen.findByRole('heading', { name: '核对随访 · 已选 1 / 1 条' })
  await waitFor(() => expect(screen.queryByText('synthetic.md · 处理中')).toBeNull())
}
const saveButton = () => screen.getByRole('button', { name: '确认并保存随访' }) as HTMLButtonElement
beforeEach(() => {
  vi.resetAllMocks()
  mocks.read.mockResolvedValue({ text: 'Original synthetic content' })
  mocks.extract.mockResolvedValue({ visits: [draft], unresolved: [] })
  mocks.load.mockResolvedValue([])
  mocks.save.mockResolvedValue([{ id: draft.id, input_id: draft.id, status: 'inserted' }])
})
it('saves only explicitly reviewed fields and reads the saved dates and sources back', async () => {
  const { options } = mount(); await upload()
  expect(mocks.save).not.toHaveBeenCalled()
  fireEvent.change(screen.getByLabelText('检查日期 1'), { target: { value: '2026-09-02' } })
  mocks.load.mockResolvedValue([{ ...draft, visitedOn: '2026-09-02', patientId: patient.id }])
  fireEvent.click(saveButton())
  await screen.findByText('保存并读回核对完成：1 条新增，0 条已存在或重试确认。')
  expect(mocks.save).toHaveBeenCalledWith(patient.id, [{ ...draft, visitedOn: '2026-09-02' }])
  expect(JSON.stringify(mocks.save.mock.calls)).not.toContain('Original synthetic content')
  expect(screen.queryByText('查看提取原文')).toBeNull()
  expect(options.onSaved).toHaveBeenCalledWith(patient.id)
  expect(options.onActiveChange).toHaveBeenLastCalledWith(false)
})
it('keeps the same request after an uncertain save and retries reading without writing again', async () => {
  mocks.save.mockRejectedValueOnce(new Error('response lost'))
  mount(); await upload(); fireEvent.click(saveButton())
  await screen.findByText('保存未确认。请重试同一批记录，系统会检查重复。')
  expect((screen.getByLabelText('检查日期 1') as HTMLInputElement).closest('fieldset')?.disabled).toBe(true)
  mocks.load.mockRejectedValueOnce(new Error('read failed'))
  fireEvent.click(screen.getByRole('button', { name: '重试确认保存' }))
  await screen.findByText('read failed')
  mocks.load.mockResolvedValue([{ ...draft, patientId: patient.id }])
  fireEvent.click(screen.getByRole('button', { name: '重试读取已保存记录' }))
  await screen.findByText('保存并读回核对完成：1 条新增，0 条已存在或重试确认。')
  expect(mocks.save).toHaveBeenCalledTimes(2)
  expect(mocks.save.mock.calls[0]).toEqual(mocks.save.mock.calls[1])
  expect(mocks.read).toHaveBeenCalledTimes(1)
})
it('requires deliberate handling of unextracted sections and conflicting saved facts', async () => {
  mocks.load.mockResolvedValue([{ ...draft, id: 'existing', conclusion: '结节12mm。', patientId: patient.id }])
  mocks.extract.mockResolvedValue({ visits: [draft], unresolved: ['附件未读取'] })
  mount(); await upload()
  expect(saveButton().disabled).toBe(true)
  fireEvent.click(screen.getByLabelText('已核对以上内容，本批不导入这些部分'))
  expect(saveButton().disabled).toBe(true)
  fireEvent.click(screen.getByLabelText('已核对差异，保留为独立记录'))
  expect(saveButton().disabled).toBe(false)
  fireEvent.change(screen.getByLabelText('所见与结论 1'), { target: { value: '重新编辑' } })
  expect(saveButton().disabled).toBe(true)
})
it('does not report success when readback has lost a date or source', async () => {
  mount(); await upload()
  mocks.load.mockResolvedValue([{ ...draft, patientId: patient.id, sources: [] }])
  fireEvent.click(saveButton())
  await screen.findByText('保存后的记录与核对内容不一致，请重新读取或查看随访记录。')
  expect(screen.queryByText('保存并读回核对完成：1 条新增，0 条已存在或重试确认。')).toBeNull()
  expect(mocks.save).toHaveBeenCalledTimes(1)
})
it('blocks saving when existing records cannot be read, then recovers', async () => {
  mocks.load.mockRejectedValueOnce(new Error('offline'))
  mount(); await upload()
  expect(saveButton().disabled).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: '重试读取已有随访' }))
  await waitFor(() => expect(saveButton().disabled).toBe(false))
})
it('isolates late extraction after a patient switch', async () => {
  let resolve!: (result: unknown) => void
  mocks.extract.mockReturnValue(new Promise(done => { resolve = done }))
  const { options, rerender } = mount()
  fireEvent.change(screen.getByLabelText('选择随访文件'), { target: { files: [new File(['synthetic'], 'synthetic.md')] } })
  await waitFor(() => expect(mocks.extract).toHaveBeenCalledTimes(1))
  rerender(<MemoryRouter><FollowUpImport {...options} record={{ ...patient, id: 'patient-b' }}/></MemoryRouter>)
  await act(async () => resolve({ visits: [draft], unresolved: [] }))
  expect(screen.queryByLabelText('检查日期 1')).toBeNull()
  expect(mocks.save).not.toHaveBeenCalled()
})
it('releases the workspace after excluding the last failed file', async () => {
  mocks.read.mockRejectedValueOnce(new Error('invalid document'))
  const { options } = mount()
  fireEvent.change(screen.getByLabelText('选择随访文件'), { target: { files: [new File(['broken'], 'broken.md')] } })
  fireEvent.click(await screen.findByRole('button', { name: '排除此文件' }))
  expect(screen.queryByLabelText('文件处理结果')).toBeNull()
  expect(options.onActiveChange).toHaveBeenLastCalledWith(false)
  expect(mocks.save).not.toHaveBeenCalled()
})
