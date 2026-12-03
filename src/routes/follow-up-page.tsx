/**
 * [INPUT]: 共享 UI 控件；病历/随访存储、日历日期工具、共享病历导航/删除确认、Pearl 协作壳与双语 copy。
 * [OUTPUT]: FollowUpPage，提供患者隔离的随访状态、可恢复表单和就诊记录列表。
 * [POS]: /record/:id/follow-up 的前端编排；读取失败不伪装为空态，保存成功后重新读取。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { Button, Disclosure, WorkspaceHeading, NativeSelect, NativeInput as Input, NativeTextarea as Textarea } from '@/design-system'
import { VisitQuestions } from '@/components/record/visit-questions'
import { useRecordAnalysis } from '@/lib/use-record-analysis'
import { useInvalidateSavedPatient } from '@/lib/product-queries'
import { demoClinicalAnalysisResult } from '@/components/analytics/demo-lab-analytics'
import '@/components/record/clinical-workflow.css'
import { useDemoSession, useProductPath } from '@/lib/demo-session'
import { useLayoutEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ProductLayout } from '@/components/product/product-layout'
import { PatientAssistant } from '@/components/product/patient-assistant'
import { VisitPreparation } from '@/components/record/visit-preparation'
import { usePageExitGuard } from '@/lib/workspace/session'
import { DeleteRecordButton } from '@/components/record/delete-record-button'
import { RecordLoadFeedback } from '@/components/record/record-load-feedback'
import { useAsyncResource } from '@/lib/async-resource'
import { isCalendarDate, localCalendarDate } from '@/lib/calendar-date'
import { copy, getCopy } from '@/lib/copy'
import { SavedFollowUpDraftError, createFollowUpVisit, deleteFollowUpVisit, loadFollowUpVisits, setFollowUpStatus, updateFollowUpVisit, type FollowUpDateBasis, type FollowUpVisit } from '@/lib/follow-up-storage'
import { FOLLOW_UP_DATE_LABELS } from '@/lib/follow-up-review'
import { useLocale } from '@/lib/locale'
import { loadPatientRecordById } from '@/lib/records/patient-record-storage'
import type { FollowUpStatus } from '@/types/patient'

const STATUS_OPTIONS = ['treating', 'paused', 'completed', 'lost'] as const
const STATUS_COPY = { treating: copy.followUp.statusTreating, paused: copy.followUp.statusPaused, completed: copy.followUp.statusCompleted, lost: copy.followUp.statusLost }

function blankVisit() {
  return { visitedOn: localCalendarDate(), dateBasis: 'visit' as FollowUpDateBasis, nextVisitOn: '', examination: '', location: '', doctor: '', conclusion: '', nextPlan: '' }
}

const FIELDS = [
  { key: 'examination', label: { zh: '检查项目', en: 'Examination' }, type: 'text', maxLength: 240 },
  { key: 'visitedOn', label: copy.followUp.visitedOnLabel, type: 'date', testId: 'follow-up-date-input' },
  { key: 'nextVisitOn', label: copy.followUp.nextVisitOnLabel, type: 'date', testId: 'follow-up-next-date-input' },
  { key: 'location', label: copy.followUp.locationLabel, type: 'text', maxLength: 120 },
  { key: 'doctor', label: copy.followUp.doctorLabel, type: 'text', maxLength: 120 },
  { key: 'conclusion', label: copy.followUp.conclusionLabel, type: 'textarea', maxLength: 2000 },
  { key: 'nextPlan', label: copy.followUp.nextPlanLabel, type: 'textarea', maxLength: 2000 },
] as const

type FollowUpPageProps = { isSigningOut?: boolean; onSignOut?: () => void; userIsAnonymous?: boolean; userLabel?: string }

export function FollowUpPage(props: FollowUpPageProps) {
  const { id = '' } = useParams()
  return <FollowUpPatientPage {...props} key={id} patientId={id} />
}

function FollowUpPatientPage({ patientId, isSigningOut, onSignOut, userIsAnonymous, userLabel }: FollowUpPageProps & { patientId: string }) {
  const { locale } = useLocale()
  const demo = useDemoSession()
  const productPath = useProductPath()
  const recordResource = useAsyncResource(() => (demo ? demo.session.loadRecord : loadPatientRecordById)(patientId), [patientId])
  const visitsResource = useAsyncResource(() => (demo ? demo.session.loadVisits : loadFollowUpVisits)(patientId), [patientId])
  const [form, setForm] = useState(blankVisit)
  const [adoption, setAdoption] = useState<{ before: string; after: string } | null>(null)
  const [adoptionError, setAdoptionError] = useState<string | null>(null)
  const invalidateSaved = useInvalidateSavedPatient()
  const analysis = useRecordAnalysis(recordResource.data ?? null, locale, Boolean(demo), demoClinicalAnalysisResult)
  const [editingId, setEditingId] = useState<string | null>(null)
  const draftId = useRef<string | null>(null)
  const saving = useRef(false)
  const mounted = useRef(false)
  useLayoutEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])
  const [recovery, setRecovery] = useState<'unconfirmed' | 'review' | 'deleted' | null>(null)
  const [operation, setOperation] = useState<'save' | 'status' | 'delete' | null>(null)
  const [dateError, setDateError] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)
  const formHeading = useRef<HTMLHeadingElement>(null)
  const loading = recordResource.isLoading || visitsResource.isLoading
  const ready = !loading && !recordResource.error && !visitsResource.error && Boolean(recordResource.data)
  const visits = visitsResource.data ?? []
  const status = recordResource.data?.followUpStatus ?? null
  const baseline = editingId ? visits.find((visit) => visit.id === editingId) : undefined
  const unavailableDraft = recovery === 'deleted' || (recovery === 'review' && !baseline)
  const dirty = Object.entries(form).some(([key, value]) => value !== (baseline ? key === 'dateBasis' ? baseline.dateBasis ?? 'visit' : baseline[key as keyof FollowUpVisit] ?? '' : blankVisit()[key as keyof ReturnType<typeof blankVisit>]))
  usePageExitGuard(dirty || Boolean(recovery), Boolean(operation))

  function resetForm() {
    draftId.current = null
    setRecovery(null)
    setError(null)
    setEditingId(null)
    setAdoption(null)
    setAdoptionError(null)
    setForm(blankVisit())
    setDateError(false)
  }

  function startEdit(visit: FollowUpVisit) {
    draftId.current = null
    setRecovery(null)
    setAdoption(null)
    setEditingId(visit.id)
    setForm({ visitedOn: visit.visitedOn, dateBasis: visit.dateBasis ?? 'visit', nextVisitOn: visit.nextVisitOn ?? '', examination: visit.examination ?? '', location: visit.location ?? '', doctor: visit.doctor ?? '', conclusion: visit.conclusion ?? '', nextPlan: visit.nextPlan ?? '' })
    setError(null)
    setFeedback(null)
    setDateError(false)
    formHeading.current?.focus()
  }

  async function handleSave() {
    if (!ready || operation || saving.current || unavailableDraft) return
    const invalid = !isCalendarDate(form.visitedOn) || Boolean(form.nextVisitOn && (!isCalendarDate(form.nextVisitOn) || form.nextVisitOn < form.visitedOn))
    setDateError(invalid)
    if (invalid) return
    saving.current = true
    setOperation('save')
    setError(null)
    setFeedback(null)
    try {
      if (editingId) await (demo ? demo.session.updateVisit : updateFollowUpVisit)(editingId, form)
      else if (demo) await demo.session.createVisit(patientId, form)
      else {
        draftId.current ??= crypto.randomUUID()
        await createFollowUpVisit(patientId, form, draftId.current)
      }
      if (!mounted.current) return
      resetForm()
      setFeedback(getCopy(copy.followUp.savedFeedback, locale))
      invalidateSaved(patientId)
      visitsResource.reload()
    } catch (failure) {
      if (!mounted.current) return
      if (failure instanceof SavedFollowUpDraftError && draftId.current) {
        if (failure.reason === 'changed') {
          setEditingId(draftId.current)
          setRecovery('review')
          setError(locale === 'zh' ? '上次提交已保存。请核对下方就诊记录，再确认是否保存草稿中的修改。' : 'Your previous submission was saved. Review the visit history before confirming your changes.')
        } else {
          setRecovery('deleted')
          setError(locale === 'zh' ? '上次保存的随访已删除。若要另记一次，请清空草稿后重新填写。' : 'The saved visit was deleted. To record a separate visit, clear this draft and start again.')
        }
        visitsResource.reload()
      } else if (!editingId && !demo) {
        setRecovery('unconfirmed')
        setError(locale === 'zh' ? '保存结果未确认。可以用这份草稿重试。' : 'Save unconfirmed. You can retry this draft.')
      } else {
        setError(getCopy(copy.followUp.saveFailedFeedback, locale))
      }
    } finally {
      saving.current = false
      if (mounted.current) setOperation(null)
    }
  }

  async function handleDelete(visitId: string) {
    if (operation) throw new Error('Another operation is pending.')
    setOperation('delete')
    try {
      await (demo ? demo.session.deleteVisit : deleteFollowUpVisit)(visitId)
      if (editingId === visitId) resetForm()
      setFeedback(getCopy(copy.clinicalWorkflow.deleted, locale))
      invalidateSaved(patientId)
      visitsResource.reload()
    } finally {
      setOperation(null)
    }
  }

  async function handleStatusChange(next: FollowUpStatus | null) {
    if (!ready || operation || next === status) return
    setOperation('status')
    setError(null)
    setFeedback(null)
    try {
      await (demo ? demo.session.setFollowUpStatus : setFollowUpStatus)(patientId, next)
      setFeedback(getCopy(copy.followUp.statusSavedFeedback, locale))
      invalidateSaved(patientId)
      recordResource.reload()
    } catch {
      setError(getCopy(copy.followUp.saveFailedFeedback, locale))
    } finally {
      setOperation(null)
    }
  }

  function adoptQuestion(question: string) {
    const line = `${locale === 'zh' ? '问医生' : 'Ask doctor'}：${question}`
    if (form.nextPlan.includes(line)) return
    if (form.nextPlan.length + line.length + 1 > 2000) {
      setAdoptionError(locale === 'zh' ? '加入后将超过2000字，请先精简待问问题。' : 'This would exceed 2,000 characters. Shorten the draft first.')
      return
    }
    setAdoptionError(null)
    const after = [form.nextPlan, line].filter(Boolean).join('\n')
    setAdoption({ before: form.nextPlan, after })
    setForm({ ...form, nextPlan: after })
  }
  return <ProductLayout patientName={recordResource.data?.basicInfo?.name} isSigningOut={isSigningOut} onSignOut={onSignOut} userIsAnonymous={userIsAnonymous} userLabel={userLabel}
    title={getCopy(copy.followUp.title, locale)} assistant={ready && recordResource.data ? <PatientAssistant record={recordResource.data}/> : undefined}>
    <div className="clinical-workspace">
      <WorkspaceHeading title={locale === 'zh' ? '随访' : 'Visits'} trailing={<div className="pearl-actions">
        <Button isDisabled={!ready} onPress={() => { formHeading.current?.focus({ preventScroll: true }); formHeading.current?.scrollIntoView({ block: 'start' }) }}>{locale === 'zh' ? (editingId ? '继续编辑' : '记录随访') : (editingId ? 'Continue editing' : 'Record visit')}</Button>
        <Link className="intake-link" to={productPath(`/add?patient=${patientId}&task=follow-ups`)}>{locale === 'zh' ? '导入随访资料' : 'Import visits'}</Link>
        <Link className="intake-link" to={productPath(`/record/${patientId}/side-effects`)}>{locale === 'zh' ? '症状记录' : 'Symptoms'}</Link>
        <Link className="intake-link" to={productPath(`/record/${patientId}`)}>{locale === 'zh' ? '查看病历' : 'Read record'}</Link>
      </div>}/>
      {feedback && <p role="status">{feedback}</p>}
      {error && <p className="error-banner" role="alert">{ready && recovery === 'review' && !baseline
        ? (locale === 'zh' ? '就诊记录中已找不到这次随访。请取消编辑后重新核对。' : 'This visit is no longer in the history. Cancel editing and check the record.')
        : error}</p>}
      {!ready ? <RecordLoadFeedback isLoading={loading} message={getCopy(recordResource.error || !recordResource.data ? copy.clinicalWorkflow.recordUnavailable : copy.followUp.loadFailedFeedback, locale)} onRetry={() => { recordResource.reload(); visitsResource.reload() }}/> : <>
        <VisitPreparation patientId={patientId} record={recordResource.data!} visits={visits}/>
        <VisitQuestions locale={locale} {...analysis} error={adoptionError ?? analysis.error} disabled={Boolean(operation) || unavailableDraft} adoptedQuestions={analysis.result?.followUpQuestions.filter(question => form.nextPlan.includes(question))} onAnalyze={demo ? undefined : analysis.analyze} onAdopt={adoptQuestion}/>
        <form id="new-entry" className="clinical-form" noValidate onSubmit={event => { event.preventDefault(); void handleSave() }}>
          <h2 ref={formHeading} tabIndex={-1}>{getCopy(editingId ? copy.clinicalWorkflow.editVisit : copy.followUp.formTitle, locale)}</h2>
          <fieldset className="pearl-field-grid" disabled={Boolean(operation) || unavailableDraft}>
            <label>{locale === 'zh' ? '日期依据' : 'Date basis'}<NativeSelect value={form.dateBasis} onChange={event => setForm({ ...form, dateBasis: event.target.value as FollowUpDateBasis })}>{Object.entries(FOLLOW_UP_DATE_LABELS).map(([key, label]) => <option key={key} value={key}>{label[locale]}</option>)}</NativeSelect></label>
            {FIELDS.map(field => <label className={field.type === 'textarea' ? 'pearl-field-wide' : ''} key={field.key} htmlFor={`visit-${field.key}`}>
              {field.key === 'visitedOn' ? FOLLOW_UP_DATE_LABELS[form.dateBasis][locale] : field.key === 'nextPlan' ? (locale === 'zh' ? '下次安排与待问问题' : 'Next steps and questions') : getCopy(field.label, locale)}
              {field.type === 'textarea' ? <Textarea id={`visit-${field.key}`} maxLength={field.maxLength} value={form[field.key]} onChange={event => setForm({ ...form, [field.key]: event.target.value })}/> :
                <Input aria-describedby={dateError && field.type === 'date' ? 'visit-date-error' : undefined} aria-invalid={dateError && field.type === 'date' || undefined}
                  data-testid={'testId' in field ? field.testId : undefined} id={`visit-${field.key}`} type={field.type} required={field.key === 'visitedOn'}
                  min={field.key === 'nextVisitOn' ? form.visitedOn : undefined} maxLength={'maxLength' in field ? field.maxLength : undefined}
                  value={form[field.key]} onChange={event => { setForm({ ...form, [field.key]: event.target.value }); setDateError(false) }}/>
              }
            </label>)}
          </fieldset>
          {adoption && <Button kind="ghost" isDisabled={Boolean(operation) || unavailableDraft || form.nextPlan !== adoption.after} onPress={() => { setForm({ ...form, nextPlan: adoption.before }); setAdoption(null) }}>{locale === 'zh' ? '撤销采用' : 'Undo adoption'}</Button>}
          {dateError && <p className="error-banner" id="visit-date-error" role="alert">{getCopy(copy.clinicalWorkflow.invalidDate, locale)}</p>}
          <div className="pearl-actions"><Button tint="#879D96" data-testid="follow-up-save-button" isDisabled={Boolean(operation) || unavailableDraft} type="submit">{recovery === 'review' && !operation ? (locale === 'zh' ? '确认保存修改' : 'Confirm changes') : getCopy(operation === 'save' ? copy.followUp.savingButton : copy.followUp.saveButton, locale)}</Button>
            {recovery === 'deleted' && <Button isDisabled={Boolean(operation)} onPress={resetForm}>{locale === 'zh' ? '清空草稿' : 'Clear draft'}</Button>}
            {editingId && <Button isDisabled={Boolean(operation)} onPress={resetForm}>{getCopy(copy.followUp.cancelButton, locale)}</Button>}
          </div>
        </form>
        <section className="clinical-history">
          <h2>{locale === 'zh' ? '就诊记录' : 'Visit history'}</h2>
          {visits.length === 0 ? <p>{getCopy(copy.followUp.empty, locale)}</p> : <ul data-testid="follow-up-list">{visits.map(visit => <li key={visit.id}>
            <div className="clinical-entry-head"><div><time dateTime={visit.visitedOn}>{visit.visitedOn}</time><p>{[visit.location, visit.doctor].filter(Boolean).join(' · ')}</p></div>
              <div className="pearl-actions"><Button kind="ghost" data-testid={`follow-up-edit-${visit.id}`} isDisabled={Boolean(operation)} onPress={() => startEdit(visit)}>{getCopy(copy.followUp.editButton, locale)}</Button><DeleteRecordButton disabled={Boolean(operation)} onDelete={() => handleDelete(visit.id)} testId={`follow-up-delete-${visit.id}`}/></div>
            </div>
            <p className="text-sm text-[var(--muted)]">{FOLLOW_UP_DATE_LABELS[visit.dateBasis ?? 'visit'][locale]}</p>
            {visit.examination && <p><strong>{visit.examination}</strong></p>}
            {visit.conclusion && <p className="clinical-entry-text">{visit.conclusion}</p>}
            {visit.sources?.length ? <p className="text-sm text-[var(--muted)]">{locale === 'zh' ? '来源：' : 'Sources: '}{visit.sources.map(source => [source.name, source.section].filter(Boolean).join(' · ')).join('；')}</p> : null}
            {(visit.nextVisitOn || visit.nextPlan) && <div className="clinical-next-plan"><strong>{getCopy(copy.followUp.nextVisitPrefix, locale)}{visit.nextVisitOn ? ` · ${visit.nextVisitOn}` : ''}</strong>{visit.nextPlan && <p>{visit.nextPlan}</p>}</div>}
          </li>)}</ul>}
        </section>
        <Disclosure className="clinical-status" summary={getCopy(copy.followUp.statusLabel, locale)}>
          <div className="pearl-actions" role="group" aria-label={getCopy(copy.followUp.statusLabel, locale)}>{[null, ...STATUS_OPTIONS].map(option => <Button key={option ?? 'auto'} aria-pressed={status === option} isDisabled={Boolean(operation)} data-testid={`follow-up-status-${option ?? 'auto'}`} onPress={() => void handleStatusChange(option)}>{getCopy(option ? STATUS_COPY[option] : copy.followUp.statusAuto, locale)}</Button>)}</div>
          {operation === 'status' && <p role="status">{getCopy(copy.clinicalWorkflow.savedStatus, locale)}</p>}
        </Disclosure>
      </>}
    </div>
  </ProductLayout>
}
