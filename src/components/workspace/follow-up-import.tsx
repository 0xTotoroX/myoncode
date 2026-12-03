/**
 * [INPUT]: 共用文件读取、随访提取/核对规则、事务存储与当前患者。
 * [OUTPUT]: 多文件随访核对，同一文件任务从失败段重试、差异确认、原子保存与独立读回。
 * [POS]: 添加资料中的随访入口；原件只保留在当前内存，Demo 使用合成资料。
 * [PROTOCOL]: 变更时同步 workspace/AGENTS.md。
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, NativeInput, NativeSelect, NativeTextarea } from '@/design-system'
import { useLocale } from '@/lib/locale'
import { useDemoSession, useProductPath } from '@/lib/demo-session'
import { usePageExitGuard } from '@/lib/workspace/session'
import { MEDICAL_DOCUMENT_TYPES, MAX_DOCUMENT_BYTES } from '@/lib/documents/document-plan'
import { readMedicalDocument, type MedicalDocumentResult } from '@/lib/documents/read-medical-document'
import { getExtractionFailureMessage } from '@/lib/extraction'
import { extractFollowUpDocument, FollowUpChunkError } from '@/lib/follow-up-import'
import { compareFollowUps, deduplicateFollowUps, FOLLOW_UP_DATE_LABELS, followUpDraftIssue, followUpKey, mergeFollowUpDrafts, type FollowUpDraft } from '@/lib/follow-up-review'
import { importFollowUpVisits, loadFollowUpVisits, type FollowUpDateBasis, type FollowUpVisit } from '@/lib/follow-up-storage'
import type { PatientRecord } from '@/types/patient'
import './intake.css'

type Job = { id: string; name: string; file?: File; document?: MedicalDocumentResult; text?: string; state: 'queued' | 'reading' | 'done' | 'error'; error?: string; chunkError?: FollowUpChunkError; unresolved: string[] }
type ReviewRow = FollowUpDraft & { include: boolean; acceptedDifference: boolean }
type Receipt = Awaited<ReturnType<typeof importFollowUpVisits>>
type Props = { record: PatientRecord | null; disabled: boolean; onActiveChange: (active: boolean) => void; onSaved: (patientId: string) => void }
export function FollowUpImport(props: Props) {
  return <PatientFollowUpImport key={props.record?.id ?? 'none'} {...props}/>
}
function PatientFollowUpImport({ record, disabled, onActiveChange, onSaved }: Props) {
  const { locale } = useLocale()
  const zh = locale === 'zh'
  const demo = useDemoSession()
  const demoSession = demo?.session
  const productPath = useProductPath()
  const patientId = record?.id
  const [jobs, setJobs] = useState<Job[]>([])
  const [rows, setRows] = useState<ReviewRow[]>([])
  const [existing, setExisting] = useState<FollowUpVisit[] | null>(null)
  const [readError, setReadError] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [acknowledged, setAcknowledged] = useState(false)
  const [submitted, setSubmitted] = useState<FollowUpDraft[] | null>(null)
  const [receipt, setReceipt] = useState<Receipt | null>(null)
  const [complete, setComplete] = useState(false)
  const active = useRef(false)
  const alive = useRef(true)
  const operation = useRef(false)
  const abort = useRef<AbortController | null>(null)
  const reviewHeading = useRef<HTMLHeadingElement>(null)
  usePageExitGuard(jobs.length > 0 && !complete, busy)
  useEffect(() => {
    alive.current = true
    return () => { alive.current = false; abort.current?.abort(); if (active.current) onActiveChange(false) }
  }, [onActiveChange])
  useEffect(() => {
    let current = true
    if (patientId) void (demoSession ? demoSession.loadVisits : loadFollowUpVisits)(patientId)
      .then(data => { if (current) setExisting(data) })
      .catch(() => { if (current) setReadError(true) })
    return () => { current = false }
  }, [patientId, demoSession])
  const selected = rows.filter(row => row.include)
  const comparisons = useMemo(() => compareFollowUps(rows, existing ?? []), [rows, existing])
  const unresolved = jobs.flatMap(job => job.unresolved.map(section => `${job.name} · ${section}`))
  const blocked = disabled || busy || !existing || !selected.length || selected.length > 200 || jobs.some(job => job.state !== 'done') || rows.some((row, index) => row.include && (followUpDraftIssue(row) || (comparisons[index].hasDifference && !row.acceptedDifference))) || (unresolved.length > 0 && !acknowledged)
  const locked = disabled || busy || Boolean(submitted)
  function setActive(value: boolean) { active.current = value; onActiveChange(value) }
  function updateRow(id: string, patch: Partial<ReviewRow>) {
    setRows(current => current.map(row => row.id === id ? { ...row, acceptedDifference: false, ...patch } : row))
  }
  async function reload() {
    if (!patientId) return
    setReadError(false)
    try { const data = await (demoSession ? demoSession.loadVisits : loadFollowUpVisits)(patientId); if (alive.current) setExisting(data) }
    catch { if (alive.current) setReadError(true) }
  }
  async function processFiles(pending: Job[]) {
    if (operation.current || !patientId || disabled || submitted || demoSession) return
    operation.current = true; setBusy(true); setError(null); setAcknowledged(false); setActive(true)
    const controller = new AbortController(); abort.current = controller
    for (const job of pending) {
      if (!alive.current || controller.signal.aborted) break
      setJobs(current => current.map(item => item.id === job.id ? { ...item, state: 'reading', error: undefined, chunkError: undefined } : item))
      try {
        const document = job.document ?? await readMedicalDocument(job.file!, { signal: controller.signal })
        if (!alive.current || controller.signal.aborted) break
        if (!job.document) {
          setJobs(current => current.map(item => item.id === job.id ? { ...item, file: undefined, document, text: document.text } : item))
        }
        const extracted = job.chunkError
          ? await job.chunkError.retry({ signal: controller.signal })
          : await extractFollowUpDocument(document, job.name, { signal: controller.signal })
        if (!alive.current || controller.signal.aborted) break
        setRows(current => deduplicateFollowUps([...current, ...extracted.visits]).map(row => {
          const previous = current.find(item => item.id === row.id)
          return { ...row, include: previous?.include ?? true, acceptedDifference: false }
        }))
        setJobs(current => current.map(item => item.id === job.id ? { ...item, document: undefined, state: 'done', unresolved: extracted.unresolved } : item))
      } catch (failure) {
        if (!alive.current || controller.signal.aborted) break
        if (failure instanceof FollowUpChunkError) {
          setJobs(current => current.map(item => item.id === job.id ? { ...item, state: 'error', chunkError: failure } : item))
          continue
        }
        const message = failure instanceof Error && failure.message ? failure.message : (zh ? '读取失败，请重试。' : 'Reading failed. Retry this file.')
        setJobs(current => current.map(item => item.id === job.id ? { ...item, state: 'error', error: message } : item))
      }
    }
    operation.current = false
    if (alive.current) {
      if (controller.signal.aborted) {
        const message = zh ? '处理已取消。重试此文件将从头提取。' : 'Cancelled. Retry this file to start from the beginning.'
        setJobs(current => current.map(item => item.chunkError || item.state === 'queued' || item.state === 'reading'
          ? { ...item, state: 'error', chunkError: undefined, error: message }
          : item))
      }
      setBusy(false); reviewHeading.current?.focus()
    }
  }
  function addFiles(files: File[]) {
    if (locked || operation.current || !patientId || !files.length) return
    if (files.length + jobs.length > 12 || files.some(file => !file.size || file.size > MAX_DOCUMENT_BYTES)) { setError(zh ? '每批最多12份文件，每份须为1字节至8MB。' : 'Choose up to 12 files, each between 1 byte and 8 MB.'); return }
    const pending: Job[] = files.map(file => ({ id: crypto.randomUUID(), name: file.name, file, state: 'queued', unresolved: [] }))
    setComplete(false); setJobs(current => [...current, ...pending]); void processFiles(pending)
  }
  function loadSample() {
    if (!patientId || locked) return
    setActive(true); setComplete(false)
    setJobs([{ id: 'sample', name: '随访资料.md', state: 'done', text: '2026-09-10 · 胸部CT\n双肺未见新发结节。', unresolved: [] }])
    setRows([{ id: crypto.randomUUID(), visitedOn: '2026-09-10', dateBasis: 'examination', examination: '胸部CT', conclusion: '双肺未见新发结节。', sources: [{ name: '随访资料.md', section: '' }], include: true, acceptedDifference: false }])
  }
  function discard() {
    if (operation.current) return
    setJobs([]); setRows([]); setError(null); setSubmitted(null); setReceipt(null); setComplete(false); setAcknowledged(false); setActive(false)
  }
  function excludeFile(id: string) {
    if (locked) return
    if (jobs.length === 1 && rows.length === 0) { discard(); return }
    setJobs(current => current.filter(item => item.id !== id))
  }
  async function readBack(result: Receipt, expected: FollowUpDraft[]) {
    const data = await (demoSession ? demoSession.loadVisits : loadFollowUpVisits)(patientId!)
    for (const item of result) {
      const saved = data.find(visit => visit.id === item.id)
      const original = expected.find(row => row.id === item.input_id)
      if (!saved || saved.patientId !== patientId || !original || followUpKey(saved) !== followUpKey(original) || original.sources.some(source => !saved.sources?.some(kept => kept.name === source.name && kept.section === source.section))) throw new Error(zh ? '保存后的记录与核对内容不一致，请重新读取或查看随访记录。' : 'Saved records differ from the review. Read again or open visit history.')
    }
    if (!alive.current) return
    setExisting(data); setComplete(true); setActive(false)
    setJobs(current => current.map(({ id, name, state, unresolved }) => ({ id, name, state, unresolved })))
    onSaved(patientId!)
  }
  async function save() {
    if (operation.current || !patientId || disabled || (!submitted && blocked) || complete) return
    operation.current = true; setBusy(true); setError(null)
    const expected = submitted ?? selected.map(row => ({ id: row.id, visitedOn: row.visitedOn, dateBasis: row.dateBasis, examination: row.examination, conclusion: row.conclusion, location: row.location, doctor: row.doctor, nextPlan: row.nextPlan, nextVisitOn: row.nextVisitOn, sources: row.sources }))
    setSubmitted(expected)
    let savedReceipt = receipt
    try {
      if (!savedReceipt) {
        savedReceipt = await (demoSession ? demoSession.importVisits : importFollowUpVisits)(patientId, expected)
        if (!alive.current) return
        setReceipt(savedReceipt)
      }
      await readBack(savedReceipt, expected)
    } catch (failure) {
      if (alive.current) setError(savedReceipt ? (failure instanceof Error ? failure.message : (zh ? '已保存，但重新读取失败。请重试读取。' : 'Saved, but reading failed. Retry reading.')) : (zh ? '保存未确认。请重试同一批记录，系统会检查重复。' : 'Save is unconfirmed. Retry this batch; duplicates will be checked.'))
    } finally { operation.current = false; if (alive.current) setBusy(false) }
  }
  return <section className="follow-up-import space-y-5" aria-label={zh ? '随访资料导入' : 'Import visits'}>
    <p>{patientId ? `${zh ? '当前患者：' : 'Patient: '}${record?.basicInfo?.name ?? (zh ? '未填写姓名' : 'Unnamed')}` : (zh ? '请先选择并保存一份病历，再添加随访资料。' : 'Select a saved patient record before adding visits.')}</p>
    {!submitted && <fieldset disabled={!patientId || locked} className="space-y-3">
      {demoSession ? <Button onPress={loadSample}>{zh ? '载入随访资料' : 'Load visit information'}</Button> : <label className="block">{zh ? '选择随访文件' : 'Choose visit files'}<NativeInput className="mt-2 w-full" type="file" multiple accept={MEDICAL_DOCUMENT_TYPES.join(',')} onChange={event => { const files = Array.from(event.currentTarget.files ?? []); event.currentTarget.value = ''; addFiles(files) }}/></label>}
      <p className="text-sm text-[var(--muted)]">{zh ? '支持 Markdown、Excel、CSV、Word、PDF 和报告图片。只保存核对后的记录和来源名称。' : 'Markdown, Excel, CSV, Word, PDF and report images. Only reviewed records and source labels are saved.'}</p>
    </fieldset>}
    {readError && <div role="alert"><p>{zh ? '已有随访读取失败，保存前须重试核对重复项。' : 'Could not read existing visits. Retry before saving.'}</p><Button isDisabled={busy} onPress={() => void reload()}>{zh ? '重试读取已有随访' : 'Retry existing visits'}</Button></div>}
    {jobs.length > 0 && <ul className="space-y-3" aria-label={zh ? '文件处理结果' : 'File results'}>{jobs.map(job => <li key={job.id} className="break-words">
      <p>{job.name} · {job.state === 'done' ? (zh ? '已读取' : 'Read') : job.state === 'error' ? (zh ? '未完成' : 'Incomplete') : (zh ? '处理中' : 'Processing')}</p>
      {job.chunkError && <p role="alert">{zh ? `第 ${job.chunkError.part} 段（共 ${job.chunkError.total} 段）：` : `Part ${job.chunkError.part} of ${job.chunkError.total}: `}
        {getExtractionFailureMessage(job.chunkError.cause, locale, 'initial')}
        {zh ? '点“重试此文件”从本段继续。' : ' Choose “Retry file” to continue from this part.'}</p>}
      {job.error && <p role="alert">{job.error}</p>}
      {job.state === 'error' && <div className="pearl-actions"><Button isDisabled={locked} onPress={() => void processFiles([job])}>{zh ? '重试此文件' : 'Retry file'}</Button><Button isDisabled={locked} kind="ghost" onPress={() => excludeFile(job.id)}>{zh ? '排除此文件' : 'Exclude file'}</Button></div>}
      {job.text && <details><summary>{zh ? '查看提取原文' : 'Read extracted text'}</summary><pre className="whitespace-pre-wrap break-words text-sm">{job.text}</pre></details>}
    </li>)}</ul>}
    {busy && !submitted && <Button onPress={() => abort.current?.abort()}>{zh ? '取消处理' : 'Cancel processing'}</Button>}
    {unresolved.length > 0 && !complete && <div className="space-y-2"><p>{zh ? '以下内容未生成随访记录：' : 'No visit records were extracted from:'}</p><ul>{unresolved.map((item, index) => <li key={index}>{item}</li>)}</ul><label><input type="checkbox" checked={acknowledged} disabled={locked} onChange={event => setAcknowledged(event.target.checked)}/>{zh ? '已核对以上内容，本批不导入这些部分' : 'Reviewed; exclude these parts from this batch'}</label></div>}
    {rows.length > 0 && <div className="space-y-5"><h2 ref={reviewHeading} tabIndex={-1}>{zh ? `核对随访 · 已选 ${selected.length} / ${rows.length} 条` : `Review visits · ${selected.length} / ${rows.length} selected`}</h2>
      {rows.map((row, index) => {
        const issue = followUpDraftIssue(row)
        const { exact, hasDifference, mergeTarget } = comparisons[index]
        return <article key={row.id} className="border-t border-[var(--border)] pt-5 space-y-3">
          <label><input type="checkbox" checked={row.include} disabled={locked} onChange={event => updateRow(row.id, { include: event.target.checked })}/>{zh ? `导入第 ${index + 1} 条` : `Include visit ${index + 1}`}</label>
          <p className="text-sm text-[var(--muted)]">{row.sources.map(source => [source.name, source.section].filter(Boolean).join(' · ')).join('；')}</p>
          {exact && <p role="status">{zh ? '已存在相同记录，保存时只合并来源。' : 'Already saved; only sources will be combined.'}</p>}
          <fieldset disabled={locked || !row.include} className="pearl-field-grid">
            <label>{zh ? `日期依据 ${index + 1}` : `Date basis ${index + 1}`}<NativeSelect value={row.dateBasis ?? 'visit'} onChange={event => updateRow(row.id, { dateBasis: event.target.value as FollowUpDateBasis })}>{Object.entries(FOLLOW_UP_DATE_LABELS).map(([key, label]) => <option key={key} value={key}>{label[locale]}</option>)}</NativeSelect></label>
            {([{ key: 'visitedOn', ...FOLLOW_UP_DATE_LABELS[row.dateBasis ?? 'visit'], type: 'date' }, { key: 'examination', zh: '检查项目', en: 'Examination', max: 240 }, { key: 'location', zh: '医院 / 地点', en: 'Hospital / location', max: 120 }, { key: 'doctor', zh: '医生', en: 'Doctor', max: 120 }, { key: 'conclusion', zh: '所见与结论', en: 'Findings and conclusion', max: 2000, type: 'textarea' }, { key: 'nextPlan', zh: '下次安排', en: 'Next steps', max: 2000, type: 'textarea' }, { key: 'nextVisitOn', zh: '下次随访日期', en: 'Next visit date', type: 'date' }] as const).map(field => <label key={field.key} className={'type' in field && field.type === 'textarea' ? 'pearl-field-wide' : ''}>{`${zh ? field.zh : field.en} ${index + 1}`}
              {'type' in field && field.type === 'textarea' ? <NativeTextarea value={row[field.key] ?? ''} maxLength={field.max} onChange={event => updateRow(row.id, { [field.key]: event.target.value })}/> : <NativeInput type={'type' in field ? field.type : 'text'} value={row[field.key] ?? ''} maxLength={'max' in field ? field.max : undefined} onChange={event => updateRow(row.id, { [field.key]: event.target.value })}/>}
            </label>)}
          </fieldset>
          {row.include && issue && <p role="alert">{issue}</p>}
          {row.include && hasDifference && !complete && <div className="space-y-2"><p>{zh ? '同日同项目还有不同内容，请对照原文。' : 'Another visit has the same date and examination but different content. Compare the sources.'}</p>
            {mergeTarget && <Button isDisabled={locked} onPress={() => { try { const merged = mergeFollowUpDrafts(mergeTarget, row); setRows(current => current.filter(item => item.id !== row.id).map(item => item.id === mergeTarget.id ? { ...merged, include: true, acceptedDifference: false } : item)); setError(null) } catch (failure) { setError((failure as Error).message) } }}>{zh ? '合并本批同日同项目记录' : 'Merge matching visit in this batch'}</Button>}
            <label><input type="checkbox" checked={row.acceptedDifference} disabled={locked} onChange={event => updateRow(row.id, { acceptedDifference: event.target.checked })}/>{zh ? '已核对差异，保留为独立记录' : 'Reviewed differences; keep as a separate visit'}</label>
          </div>}
        </article>
      })}
    </div>}
    {error && <p role="alert" className="error-banner">{error}</p>}
    {complete ? <div role="status" className="space-y-3"><p>{zh ? `保存并读回核对完成：${receipt?.filter(item => item.status === 'inserted').length ?? 0} 条新增，${receipt?.filter(item => item.status !== 'inserted').length ?? 0} 条已存在或重试确认。` : 'Saved and checked against stored visits.'}</p><Link className="intake-link" to={productPath(`/record/${patientId}/follow-up`)}>{zh ? '查看随访记录' : 'View visits'}</Link><Button kind="ghost" onPress={discard}>{zh ? '继续添加' : 'Add more'}</Button></div> : jobs.length > 0 && <div className="pearl-actions">
      <Button tint="#879D96" isDisabled={submitted ? disabled || busy : blocked} onPress={() => void save()}>{busy && submitted ? (zh ? '正在保存并核对…' : 'Saving and checking…') : receipt ? (zh ? '重试读取已保存记录' : 'Retry reading saved visits') : submitted ? (zh ? '重试确认保存' : 'Retry save confirmation') : (zh ? '确认并保存随访' : 'Confirm and save visits')}</Button>
      {!submitted && <Button kind="ghost" isDisabled={busy} onPress={discard}>{zh ? '放弃本批草稿' : 'Discard batch'}</Button>}
    </div>}
  </section>
}
