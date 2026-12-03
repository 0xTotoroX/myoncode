import { beforeEach, describe, expect, it, vi } from 'vitest'
import { compareFollowUps, deduplicateFollowUps, followUpDraftIssue, followUpKey, mergeFollowUpDrafts, sameFollowUpExam } from './follow-up-review'
import { extractFollowUpDocument, FollowUpChunkError, followUpsFromTable, followUpTextChunks, intakeText } from './follow-up-import'
import type { MedicalDocumentResult } from './documents/read-medical-document'
const llm = vi.hoisted(() => vi.fn())
vi.mock(import('./llm'), async original => ({ ...await original(), chat: llm }))
const draft = { id: 'one', visitedOn: '2026-09-01', examination: 'CT', conclusion: '结节1.2mm，未增大。', sources: [{ name: 'notes.md', section: '' }] }
const document = (text: string): MedicalDocumentResult => ({ text, strategy: 'parse', timings: { parseMs: 0, inspectMs: 0, ocrMs: 0, totalMs: 0, ocrRequests: 0 } })
beforeEach(() => vi.resetAllMocks())
describe('follow-up review safety', () => {
  it('compares exact, conflicting and excluded drafts using the same date, basis and normalized exam', () => {
    const first = { ...draft, include: true }
    const same = { ...first, id: 'same', examination: 'ＣＴ' }
    const changed = { ...first, id: 'changed', conclusion: '不同所见' }
    const excluded = { ...changed, id: 'excluded', include: false }
    const saved = { ...draft, patientId: 'synthetic' }
    const comparisons = compareFollowUps([first, same, excluded, changed], [saved])
    expect(comparisons[0]).toMatchObject({ exact: true, hasDifference: true, mergeTarget: changed })
    expect(comparisons[3]).toMatchObject({ exact: false, hasDifference: true, mergeTarget: first })
    expect(compareFollowUps([first, excluded], [saved])[0]).toEqual({ exact: true, hasDifference: false, mergeTarget: undefined })
    expect(compareFollowUps([first], [{ ...saved, dateBasis: 'report' }])[0].hasDifference).toBe(false)
    expect(compareFollowUps([first], [saved, { ...saved, conclusion: '不同所见' }])[0].hasDifference).toBe(true)
  })
  it('does not equate decimals, negations, dates or different examinations', () => {
    expect(followUpKey(draft)).not.toBe(followUpKey({ ...draft, conclusion: '结节12mm，未增大。' }))
    expect(followUpKey(draft)).not.toBe(followUpKey({ ...draft, conclusion: '结节1.2mm，增大。' }))
    expect(sameFollowUpExam(draft, { ...draft, examination: 'MRI' })).toBe(false)
    expect(sameFollowUpExam(draft, { ...draft, visitedOn: '2026-09-02' })).toBe(false)
  })
  it('combines sources only for equal facts and keeps differing findings for review', () => {
    const rows = deduplicateFollowUps([draft, { ...draft, id: 'two', sources: [{ name: 'reports.xlsx', section: '影像' }] }, { ...draft, id: 'three', conclusion: '结节12mm。' }])
    expect(rows).toHaveLength(2)
    expect(rows[0].sources).toHaveLength(2)
    expect(rows[0].id).toBe('one')
    expect(mergeFollowUpDrafts(draft, rows[1]).conclusion).toContain('结节12mm。')
    expect(() => mergeFollowUpDrafts({ ...draft, nextVisitOn: '2026-10-01' }, { ...draft, nextVisitOn: '2026-11-01' })).toThrow('日期不同')
  })
  it('requires valid examination dates and does not silently truncate long findings', () => {
    expect(followUpDraftIssue({ ...draft, visitedOn: '2026-02-30' })).toBeTruthy()
    expect(followUpDraftIssue({ ...draft, conclusion: '长'.repeat(2001) })).toBeTruthy()
    expect(followUpDraftIssue({ ...draft, nextVisitOn: '2025-01-01' })).toBeTruthy()
    expect(followUpDraftIssue({ ...draft, sources: [{ name: '/private/report.pdf', section: '' }] })).toBeTruthy()
    expect(followUpDraftIssue({ ...draft, sources: [{ name: '报告.pdf', section: '影像 / CT' }] })).toBeNull()
  })
})
describe('file extraction', () => {
  it('reads tables deterministically and preserves examination dates, measurements and report source', async () => {
    const table = { title: '影像随访', rows: [['标题'], ['审核时间', '检查时间', '检查项目', '长径(mm)', '所见', '报告印象', '来源说明'], ['2026-09-03', '2026/9/1', 'CT', '1.2', '未见新发灶', '稳定', '合成医院']] }
    const result = await extractFollowUpDocument({ ...document('table'), tables: [table] }, 'reports.xlsx')
    expect(llm).not.toHaveBeenCalled()
    expect(result.visits[0]).toMatchObject({ visitedOn: '2026-09-01', examination: 'CT', sources: [{ name: 'reports.xlsx', section: '影像随访' }] })
    expect(result.visits[0].conclusion).toContain('1.2')
    expect(result.visits[0].conclusion).toContain('合成医院')
    expect(followUpsFromTable({ title: '', rows: [['审核时间', '所见'], ['2026-09-03', '稳定']] }, 'report.csv')).toBeNull()
  })
  it('removes link addresses without resolving attachments, and reports unread sections', async () => {
    const text = '# 2026-09-01\n\n[报告](https://example.invalid/private)\n![[report.pdf]]'
    expect(intakeText(text)).not.toContain('https://')
    llm.mockResolvedValue('{"visits":[]}')
    const result = await extractFollowUpDocument(document(text), 'notes.md')
    expect(result.unresolved).toContain('文中引用的附件未读取')
    expect(result.unresolved).toContain('片段 1')
    expect(llm.mock.calls[0][0][0].content).not.toContain('https://')
  })
  it('keeps sample and report dates distinct and groups laboratory readings without conversion', () => {
    const labs = followUpsFromTable({ title: '其他检验', rows: [['采样日期','类别','检验项目','原始结果','单位','原报告参考区间','原报告标记/定性','来源文件'], ['2026-09-01','维生素','维生素D','<10','μg/L','20-50','低','report.pdf'], ['2026-09-01','维生素','维生素B12','300','pg/mL','200-900','','report.pdf']] }, 'visits.xlsx')!
    expect(labs).toHaveLength(1)
    expect(labs[0]).toMatchObject({ dateBasis: 'sample', visitedOn: '2026-09-01', sources: [{ name: 'visits.xlsx', section: '其他检验' }, { name: 'report.pdf', section: '' }] })
    expect(labs[0].conclusion).toContain('原始结果 <10；单位 μg/L')
    expect(labs[0].conclusion).toContain('维生素B12')
    const reports = followUpsFromTable({ title: '病理', rows: [['报告日期','项目','报告单号','页面报告内容'],['2026-09-02','病理会诊','001','原文结论']] }, 'visits.xlsx')!
    expect(reports[0]).toMatchObject({ dateBasis: 'report', visitedOn: '2026-09-02' })
    expect(reports[0].conclusion).toContain('001')
    expect(sameFollowUpExam({ ...draft, dateBasis: 'sample' }, { ...draft, dateBasis: 'report' })).toBe(false)
  })
  it('does not silently skip malformed responses, long text or cancellation', async () => {
    llm.mockResolvedValue('{"visits":[{"visitedOn":"2026-09-01"}]}')
    await expect(extractFollowUpDocument(document('synthetic'), 'notes.md')).rejects.toThrow('不完整')
    expect(() => followUpTextChunks('A'.repeat(7000))).toThrow('过长')
    const controller = new AbortController(); controller.abort()
    await expect(extractFollowUpDocument(document('synthetic'), 'notes.md', { signal: controller.signal })).rejects.toMatchObject({ name: 'AbortError' })
    expect(llm).toHaveBeenCalledTimes(1)
  })
  it('retries the whole invalid segment and preserves only validated earlier results across failures', async () => {
    const text = [1, 2, 3].map(i => `# 段 ${i}\n\n${'合成'.repeat(900)}`).join('\n')
    const row = { visitedOn: '2026-09-01', examination: '合成检查' }
    llm.mockResolvedValueOnce('{"visits":[]}')
      .mockResolvedValueOnce(JSON.stringify({ visits: [{ ...row, conclusion: '不应保留' }, {}] }))
      .mockResolvedValueOnce(JSON.stringify({ visits: [{ ...row, conclusion: '核对这一条' }] }))
      .mockRejectedValueOnce(new Error('temporary'))
      .mockResolvedValueOnce('{"visits":[]}')
    async function failed(attempt: Promise<unknown>, part: number) {
      const error: unknown = await attempt.catch(cause => cause)
      if (!(error instanceof FollowUpChunkError)) throw new Error('Expected a failed segment')
      expect([error.part, error.total]).toEqual([part, 3])
      return error
    }
    const first = await failed(extractFollowUpDocument(document(text), 'report.md'), 2)
    const second = await failed(first.retry({}), 3)
    const result = await second.retry({})
    expect(llm.mock.calls.map(([messages]) => messages[0].content.match(/# 段 (\d)/)[1])).toEqual(['1','2','2','3','3'])
    expect(result.visits.map(visit => visit.conclusion)).toEqual(['核对这一条'])
    expect(result.unresolved).toEqual(['片段 1', '片段 3'])
  })
  it('carries the current heading to subsequent chunks while retaining all paragraphs', () => {
    const chunks = followUpTextChunks('# 2026-09-01 CT\n\n' + 'A'.repeat(60) + '\n\n' + 'B'.repeat(60), 100)
    expect(chunks).toHaveLength(2)
    expect(chunks[1]).toContain('# 2026-09-01 CT')
    expect(chunks.join('')).toContain('A'.repeat(60))
    expect(chunks.join('')).toContain('B'.repeat(60))
  })
  it('keeps findings and impression with their dated section when the section fits', () => {
    const report = '# 2026-09-01 CT\n\n所见：' + 'A'.repeat(60) + '\n\n报告印象：' + 'B'.repeat(60)
    const chunks = followUpTextChunks('背景：' + 'C'.repeat(100) + '\n\n' + report, 220)
    expect(chunks).toHaveLength(2)
    expect(chunks[1]).toContain(report)
    expect(chunks[0]).not.toContain('所见')
  })
})
