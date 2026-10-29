/**
 * [INPUT]: 共享 UI 控件；现有化验识别、审核和批次保存边界，以及 Demo 固定示例和内存会话。
 * [OUTPUT]: LabReportImport，分阶段上传/逐份核对、草稿与日期保留、核对焦点、保存/重试和重复批次确认。
 * [POS]: 按患者 key 隔离化验队列和迟到请求；真实文件走服务，演示只加载固定文本并保存到内存。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { Button, Card, Checkbox, Field, NativeInput, NativeSelect } from '@/design-system'
import './intake.css'
import { useDemoSession, useProductPath } from '@/lib/demo-session'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { getLabIndicatorsByCategory } from '@/lib/labs/lab-dictionary'
import { extractLabReportReviewRows, getLabReviewIssues, hasBlockingReviewRows, toConfirmedLabReadings, type LabReviewIssue, type LabReviewRow } from '@/lib/labs/lab-report-ingestion'
import { saveLabReportBatch } from '@/lib/labs/lab-report-storage'
import { classifyLabReading } from '@/lib/labs/lab-results'
import { useLocale } from '@/lib/locale'
import { getMedicalDocumentOcrMessage } from '@/lib/medical-document-ocr'
import { readMedicalDocument } from '@/lib/documents/read-medical-document'
import { MEDICAL_DOCUMENT_TYPES } from '@/lib/documents/document-plan'
import type { LabResultCategory, PatientRecord } from '@/types/patient'
import { SourceDocument } from './source-document'

const CATEGORIES: { value: LabResultCategory; zh: string; en: string }[] = [
  { value: 'blood-routine', zh: '血常规', en: 'Blood count' },
  { value: 'blood-biochemistry', zh: '血生化', en: 'Blood chemistry' },
  { value: 'tumor-marker', zh: '肿瘤标志物', en: 'Tumor markers' },
]
const ISSUES: Record<LabReviewIssue, { zh: string; en: string }> = {
  indicator: { zh: '请选择指标', en: 'Select an indicator' },
  value: { zh: '请输入有效数值', en: 'Enter a valid number' },
  'qualified-value': { zh: '这是限定值，不能作为精确数值保存；请核对原报告或排除此行', en: 'A qualified value cannot be saved as exact. Check the report or exclude this row' },
  unit: { zh: '单位与指标不符，请核对原报告', en: 'The unit conflicts with this indicator; check the original report' },
  date: { zh: '请填写完整有效日期', en: 'Enter a valid full date' },
  reference: { zh: '参考范围须为数字，且下限不大于上限', en: 'Use numeric limits with lower ≤ upper' },
}
const READING_STATUS = {
  normal: { zh: '范围内', en: 'In range' }, high: { zh: '偏高', en: 'High' },
  low: { zh: '偏低', en: 'Low' }, 'reference-missing': { zh: '缺参考范围', en: 'Reference missing' },
}

type LabReportImportProps = {
  disabled: boolean
  record: PatientRecord | null
  theme: 'light' | 'dark'
  onActiveChange: (active: boolean) => void
  onSaved: (patientId: string) => Promise<void>
}

type ReportDraft = {
  id: string
  file: File
  category: LabResultCategory
  ocrText: string
  rows: LabReviewRow[]
  phase: 'queued' | 'ocr' | 'review' | 'save' | 'committed'
  error: string | null
  duplicate: boolean
}

export function LabReportImport(props: LabReportImportProps) {
  return <PatientLabReportImport key={props.record?.id ?? 'no-patient'} {...props} />
}

function PatientLabReportImport({ disabled, record, onActiveChange, onSaved }: LabReportImportProps) {
  const demo = useDemoSession()
  const productPath = useProductPath()
  const { locale } = useLocale()
  const [uploadCategory, setUploadCategory] = useState<LabResultCategory>('blood-routine')
  const [queue, setQueue] = useState<ReportDraft[]>([])
  const queueRef = useRef<ReportDraft[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [refreshError, setRefreshError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const generationRef = useRef(0)
  const refreshRef = useRef<Promise<void> | null>(null)
  const alive = useRef(true)
  const reviewHeading = useRef<HTMLHeadingElement>(null)
  const focusedReport = useRef<string | null>(null)
  const patientId = record?.id
  const selected = queue.find((entry) => entry.id === selectedId)
  const { file, ocrText = '', rows = [], phase = 'idle', error, duplicate = false, category = uploadCategory } = selected ?? {}
  const busy = refreshing || queue.some((entry) => ['queued', 'ocr', 'save'].includes(entry.phase))
  const includedRows = rows.filter((row) => row.include)
  const mixedDates = new Set(includedRows.map((row) => row.testDate)).size > 1
  const blocked = includedRows.length === 0 || hasBlockingReviewRows(rows, category) || mixedDates
  const indicators = getLabIndicatorsByCategory(category)
  const uniformDate = rows.length && rows.every(row => row.testDate === rows[0].testDate) ? rows[0].testDate : ''

  useEffect(() => {
    if (!selectedId || phase === 'committed') focusedReport.current = null
    if (busy || phase !== 'review' || !selectedId || focusedReport.current === selectedId) return
    focusedReport.current = selectedId
    reviewHeading.current?.focus({ preventScroll: true })
  }, [busy, phase, selectedId])

  function replaceQueue(next: ReportDraft[]) {
    queueRef.current = next
    setQueue(next)
  }

  function updateDraft(id: string, patch: Partial<ReportDraft>) {
    replaceQueue(queueRef.current.map((entry) => entry.id === id ? { ...entry, ...patch } : entry))
  }

  useEffect(() => {
    alive.current = true
    generationRef.current += 1
    onActiveChange(false)
    return () => { alive.current = false; generationRef.current += 1; onActiveChange(false) }
  }, [onActiveChange])

  function discard() {
    generationRef.current += 1
    replaceQueue([])
    setSelectedId(null)
    setRefreshError(null)
    setRefreshing(false)
    refreshRef.current = null
    onActiveChange(false)
  }

  async function recognizeDraft(draft: ReportDraft, generation: number) {
    updateDraft(draft.id, { phase: 'ocr', error: null, duplicate: false })
    try {
      const result = demo ? { text: getDemoLabOcrText(draft.category, draft.file.name.includes('2')) } : await readMedicalDocument(draft.file)
      if (!alive.current || generation !== generationRef.current) return
      updateDraft(draft.id, { ocrText: result.text, rows: extractLabReportReviewRows(result.text, draft.category), phase: 'review' })
    } catch (cause) {
      if (!alive.current || generation !== generationRef.current) return
      updateDraft(draft.id, { error: getMedicalDocumentOcrMessage(cause, locale), phase: 'review' })
    }
  }

  async function recognizeFiles(files: File[]) {
    if (!patientId || disabled || queueRef.current.length || files.length === 0) return
    const generation = ++generationRef.current
    const drafts: ReportDraft[] = files.map((file) => ({ id: crypto.randomUUID(), file, category: uploadCategory, ocrText: '', rows: [], phase: 'queued', error: null, duplicate: false }))
    replaceQueue(drafts)
    setSelectedId(drafts[0].id)
    setSaved(false)
    setRefreshError(null)
    onActiveChange(true)
    for (const draft of drafts) {
      if (!alive.current || generation !== generationRef.current) return
      await recognizeDraft(draft, generation)
    }
  }

  function updateRows(nextRows: LabReviewRow[]) {
    if (!selected || busy || selected.phase === 'committed') return
    updateDraft(selected.id, { rows: nextRows, error: null, duplicate: false })
  }

  function updateRow(id: string, patch: Partial<LabReviewRow>) {
    updateRows(rows.map((row) => row.id === id ? { ...row, ...patch } : row))
  }

  function refreshSavedRecord(): Promise<void> {
    if (refreshRef.current) return refreshRef.current
    if (!patientId || queueRef.current.some((entry) => ['queued', 'ocr', 'save'].includes(entry.phase))) return Promise.resolve()
    const generation = generationRef.current
    setRefreshing(true)
    setRefreshError(null)
    const promise = (async () => {
      try {
        await onSaved(patientId)
        if (!alive.current || generation !== generationRef.current) return
        if (queueRef.current.every((entry) => entry.phase === 'committed')) {
          discard()
          setSaved(true)
        } else {
          setSelectedId(queueRef.current.find((entry) => entry.phase !== 'committed')?.id ?? null)
        }
      } catch {
        if (alive.current && generation === generationRef.current) setRefreshError(locale === 'zh' ? '报告已保存，当前病历读取失败。请重试刷新。' : 'Report saved, but the record could not be refreshed. Retry the refresh.')
      } finally {
        if (alive.current && generation === generationRef.current) setRefreshing(false)
        if (generation === generationRef.current) refreshRef.current = null
      }
    })()
    refreshRef.current = promise
    return promise
  }

  async function save(replaceExisting = false) {
    if (!patientId || !selected || disabled || busy || phase === 'committed' || blocked || (replaceExisting && !duplicate)) return
    const generation = generationRef.current
    const draftId = selected.id
    updateDraft(draftId, { phase: 'save', error: null })
    try {
      const result = await (demo ? demo.session.saveLabBatch : saveLabReportBatch)({
        batch: { patientId, category, testDate: includedRows[0].testDate, sourceFileName: file?.name, sourceMimeType: file?.type, ocrText, reviewStatus: 'confirmed' },
        readings: toConfirmedLabReadings(rows, category),
        replaceExisting,
      })
      if (!alive.current || generation !== generationRef.current) return
      if (result.status === 'duplicate') {
        updateDraft(draftId, { duplicate: true, phase: 'review' })
        return
      }
      updateDraft(draftId, { duplicate: false, phase: 'committed' })
      await refreshSavedRecord()
    } catch {
      if (!alive.current || generation !== generationRef.current) return
      updateDraft(draftId, { error: locale === 'zh' ? '未能保存化验报告，已保留审核内容。请重试保存。' : 'Could not save the report. Your review is preserved; retry saving.', phase: 'review' })
    }
  }

  function textField(row: LabReviewRow, index: number, key: 'value' | 'unit' | 'referenceLow' | 'referenceHigh' | 'testDate', label: string) {
    return <Field label={`${label} ${index + 1}`} className="lab-cell-field" isDisabled={busy || phase === 'committed'} inputMode={key === 'testDate' || key === 'unit' ? undefined : 'decimal'} onChange={value => updateRow(row.id, { [key]: value })} type={key === 'testDate' ? 'date' : 'text'} value={row[key]} />
  }

  function reviewStatus(row: LabReviewRow) {
    if (!row.include) return locale === 'zh' ? '已排除' : 'Excluded'
    const issues = getLabReviewIssues(row, category)
    if (issues.length) return issues.map((issue) => ISSUES[issue][locale]).join('；')
    const reading = toConfirmedLabReadings([row], category)[0]
    return READING_STATUS[classifyLabReading(reading)][locale]
  }

  return (
    <Card tone="plain" className="lab-intake">
      {selected ? <h2 className="lab-review-title" ref={reviewHeading} tabIndex={-1}>{locale === 'zh' ? '核对：' : 'Review: '}{selected.file.name}</h2> : null}
      {patientId ? <p className="mt-2 break-words text-sm">{locale === 'zh' ? '当前患者：' : 'Patient: '}<Link className="font-semibold text-[var(--accent)] underline" to={productPath(`/record/${patientId}`)}>{record?.basicInfo?.name || record?.basicInfo?.tumorType || (locale === 'zh' ? '未填写姓名' : 'Unnamed patient')}</Link></p> : <p className="mt-2 text-sm text-[var(--muted)]">{locale === 'zh' ? '请先提取并保存病历，再为这位患者上传化验报告。' : 'Save a patient record before uploading their lab report.'}</p>}
      {saved ? <p className="mt-3 text-sm text-[var(--clinical-success)]" role="status">{locale === 'zh' ? '化验报告已保存。' : 'Lab report saved.'}</p> : null}
      <fieldset hidden={queue.length > 0} className="lab-upload-controls mt-4 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end" disabled={!patientId || disabled || queue.length > 0}>
        <label className="min-w-40 text-sm">{locale === 'zh' ? '报告类型' : 'Report type'}<NativeSelect className="mt-1 w-full" onChange={(event) => setUploadCategory(event.target.value as LabResultCategory)} value={uploadCategory}>{CATEGORIES.map((entry) => <option key={entry.value} value={entry.value}>{entry[locale]}</option>)}</NativeSelect></label>
        {demo ? <div className="min-w-0 flex-1 text-sm"><Button className="w-full" onPress={() => void recognizeFiles([new File([''], '化验报告1.txt'), new File([''], '化验报告2.txt')])} type="button">{locale === 'zh' ? '载入化验报告' : 'Load lab reports'}</Button></div> : (<label className="min-w-0 flex-1 text-sm">{locale === 'zh' ? '报告图片、PDF 或 Word' : 'Report image, PDF or Word'}<NativeInput accept={MEDICAL_DOCUMENT_TYPES.join(',')} className="mt-1 w-full" multiple onChange={(event) => { const files = Array.from(event.currentTarget.files ?? []); event.currentTarget.value = ''; void recognizeFiles(files) }} type="file" /></label>)}
      </fieldset>
      {queue.length > 1 ? <div aria-label={locale === 'zh' ? '报告队列' : 'Report queue'} className="lab-report-queue">{queue.map((entry) => <Button aria-pressed={entry.id === selectedId} className="aria-pressed:border-[var(--accent)] aria-pressed:bg-[var(--accent-soft)]" key={entry.id} onPress={() => setSelectedId(entry.id)} type="button">{entry.file.name} · {entry.phase === 'committed' ? (locale === 'zh' ? '已保存' : 'Saved') : entry.error ? (locale === 'zh' ? '失败，可重试' : 'Failed, retry available') : entry.phase === 'review' ? (locale === 'zh' ? '待审核' : 'Review') : (locale === 'zh' ? '处理中' : 'Processing')}</Button>)}</div> : null}
      {refreshError ? <p className="mt-3 text-sm text-[var(--danger)]" role="alert">{refreshError}</p> : null}
      {busy ? <p className="mt-3 text-sm" role="status">{refreshing ? (locale === 'zh' ? '正在刷新病历…' : 'Refreshing the record…') : queue.some((entry) => entry.phase === 'ocr') ? (locale === 'zh' ? '正在识别化验报告…' : 'Reading the report…') : (locale === 'zh' ? '正在保存…' : 'Saving…')}</p> : null}
      {error ? <p className="mt-3 text-sm text-[var(--danger)]" role="alert">{error}</p> : null}
      {phase !== 'idle' && ocrText ? <>

        <SourceDocument file={file} text={ocrText} />
        <fieldset disabled={busy || phase === 'committed'}>
          <div className="lab-review-metadata">
        <label className="text-sm">{locale === 'zh' ? '当前报告类型' : 'Selected report type'}<NativeSelect className="mt-1 w-full" disabled={busy || phase === 'committed'} onChange={(event) => { if (selected) { const nextCategory = event.target.value as LabResultCategory; updateDraft(selected.id, { category: nextCategory, rows: extractLabReportReviewRows(ocrText, nextCategory), duplicate: false, error: null }) } }} value={category}>{CATEGORIES.map((entry) => <option key={entry.value} value={entry.value}>{entry[locale]}</option>)}</NativeSelect></label>
          <label className="text-sm">{locale === 'zh' ? '统一检查日期' : 'Set all reading dates'}<NativeInput className="mt-1 w-full" value={uniformDate} onChange={(event) => updateRows(rows.map((row) => ({ ...row, testDate: event.target.value })))} type="date" /></label>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="lab-review-table w-full min-w-[1060px] text-left text-sm">
              <caption className="sr-only">{locale === 'zh' ? '化验指标审核' : 'Review lab readings'}</caption>
              <thead><tr>{(locale === 'zh' ? ['保存', '指标', '数值', '单位', '参考下限', '参考上限', '检查日期'] : ['Include', 'Indicator', 'Value', 'Unit', 'Lower limit', 'Upper limit', 'Test date']).map((label) => <th className="px-2 py-2 font-semibold" key={label}>{label}</th>)}</tr></thead>
              <tbody>{rows.map((row, index) => <tr className="border-t border-[var(--border)] align-top" key={row.id}>
                <td data-label={locale === 'zh' ? '保存' : 'Include'} className="px-2 py-2"><Checkbox aria-label={`${locale === 'zh' ? '保存第' : 'Include row'} ${index + 1} ${locale === 'zh' ? '行' : ''}`} isSelected={row.include} isDisabled={busy || phase === 'committed'} onChange={include => updateRow(row.id, { include })}>{null}</Checkbox></td>
                <td data-label={locale === 'zh' ? '指标' : 'Indicator'} className="min-w-64 px-2 py-2"><NativeSelect aria-label={`${locale === 'zh' ? '指标' : 'Indicator'} ${index + 1}`} className="w-full" onChange={(event) => { const item = indicators.find((entry) => entry.code === event.target.value); updateRow(row.id, { itemCode: item?.code ?? '', itemName: item?.name ?? row.itemName, unit: row.unit || item?.unit || '', status: item ? 'mapped' : 'needs-review' }) }} value={row.itemCode}><option value="">{locale === 'zh' ? '请选择指标或排除此行' : 'Select an indicator or exclude'}</option>{indicators.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}</NativeSelect><p className="mt-1 max-w-sm break-words text-[var(--muted)]">{row.rawText}</p><p className={`mt-1 ${getLabReviewIssues(row, category).length ? 'text-[var(--danger)]' : 'text-[var(--muted)]'}`}>{reviewStatus(row)}</p></td>
                <td data-label={locale === 'zh' ? '数值' : 'Value'} className="min-w-28 px-2 py-2">{textField(row, index, 'value', locale === 'zh' ? '数值' : 'Value')}</td>
                <td data-label={locale === 'zh' ? '单位' : 'Unit'} className="min-w-28 px-2 py-2">{textField(row, index, 'unit', locale === 'zh' ? '单位' : 'Unit')}</td>
                <td data-label={locale === 'zh' ? '参考下限' : 'Lower limit'} className="min-w-28 px-2 py-2">{textField(row, index, 'referenceLow', locale === 'zh' ? '参考下限' : 'Lower limit')}</td>
                <td data-label={locale === 'zh' ? '参考上限' : 'Upper limit'} className="min-w-28 px-2 py-2">{textField(row, index, 'referenceHigh', locale === 'zh' ? '参考上限' : 'Upper limit')}</td>
                <td data-label={locale === 'zh' ? '检查日期' : 'Test date'} className="min-w-44 px-2 py-2">{textField(row, index, 'testDate', locale === 'zh' ? '检查日期' : 'Test date')}</td>
              </tr>)}</tbody>
            </table>
          </div>
        </fieldset>
        {rows.length === 0 ? <p className="mt-3 text-sm" role="status">{locale === 'zh' ? '未找到可审核指标，请更换报告重试。' : 'No reviewable readings found. Try another report.'}</p> : null}
        {mixedDates ? <p className="mt-3 text-sm text-[var(--danger)]" role="alert">{locale === 'zh' ? '一次保存对应一个检查日期，请统一日期或排除其他日期的行。' : 'Use one test date per report, or exclude rows from other dates.'}</p> : null}
      </> : null}
      {duplicate ? <div className="mt-4 rounded-[var(--radius-note)] border border-[var(--border)] p-4" role="alert">
        <p className="text-sm">{locale === 'zh' ? `这位患者已有 ${includedRows[0]?.testDate} 的${CATEGORIES.find((entry) => entry.value === category)?.zh}报告。替换会覆盖该批次的原有读数。` : 'This patient already has a report for this category and date. Replacing it overwrites that batch’s readings.'}</p>
        <div className="mt-3 flex flex-wrap gap-2"><Button isDisabled={busy} onPress={() => selected && updateDraft(selected.id, { duplicate: false })} type="button">{locale === 'zh' ? '取消替换' : 'Cancel replacement'}</Button><Button isDisabled={busy || blocked} onPress={() => void save(true)} type="button">{locale === 'zh' ? '确认替换已有批次' : 'Replace existing batch'}</Button></div>
      </div> : null}
      {phase !== 'idle' ? <div className="lab-review-actions mt-4 flex flex-wrap gap-2">
        {phase === 'committed' ? <Button isDisabled={busy} onPress={() => void refreshSavedRecord()} type="button">{locale === 'zh' ? '重试刷新病历' : 'Retry record refresh'}</Button> : <>
          <Button kind="ghost" aria-label={locale === 'zh' ? '取消本次上传' : 'Cancel upload'} isDisabled={busy} onPress={discard} type="button">{locale === 'zh' ? '取消上传' : 'Cancel upload'}</Button>
          {!ocrText && file ? <Button isDisabled={busy} onPress={() => selected && void recognizeDraft(selected, generationRef.current)} type="button">{locale === 'zh' ? '重试识别' : 'Retry recognition'}</Button> : null}
          {!duplicate && ocrText ? <Button tint="#879D96" aria-label={locale === 'zh' ? '确认并保存化验报告' : 'Confirm and save lab report'} isDisabled={disabled || busy || blocked} onPress={() => void save()} type="button">{locale === 'zh' ? '确认并保存' : 'Confirm and save'}</Button> : null}
        </>}
      </div> : null}
    </Card>
  )
}

function getDemoLabOcrText(category: LabResultCategory, second: boolean) {
  const date = second ? '2026-10-03' : '2026-10-02'
  const rows = category === 'blood-routine' ? '白细胞计数 WBC 6.1 10^9/L 3.5-9.5\n血红蛋白 HGB 126 g/L 115-150' : category === 'blood-biochemistry' ? '丙氨酸氨基转移酶 ALT 32 U/L 7-40\n白蛋白 ALB 43 g/L 40-55' : '癌胚抗原 CEA 4.2 ng/mL 0-5\n糖类抗原 CA125 21 U/mL 0-35'
  return `检查日期：${date}\n${rows}`
}
