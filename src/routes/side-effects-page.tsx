/**
 * [INPUT]: 共享 UI 控件；依赖 react-router-dom 的 Link/useParams，依赖 app-shell 的 V3 壳层与 surfaces，依赖 patient-record-storage 的病历读取（取治疗线）、side-effect-storage 的 CRUD、async-resource 加载基元、copy 字典、locale/theme 与 theme tokens。
 * [OUTPUT]: 对外提供 SideEffectsPage，对应 /record/:id/side-effects。
 * [POS]: 患者症状与复诊摘要；依赖变化时在渲染阶段条件清除摘要，保留日期相交与失败恢复规则。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { Button, NativeInput as Input, NativeSelect, NativeTextarea as Textarea, WorkspaceHeading } from '@/design-system'
import { useDemoSession, useProductPath } from '@/lib/demo-session'
import { useInvalidateSavedPatient } from '@/lib/product-queries'
import '@/components/record/clinical-workflow.css'
import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { ProductLayout } from '@/components/product/product-layout'
import { PatientAssistant } from '@/components/product/patient-assistant'
import { DeleteRecordButton } from '@/components/record/delete-record-button'
import { RecordLoadFeedback } from '@/components/record/record-load-feedback'
import { calendarDateOffset, calendarDaysBetween, isCalendarDate, localCalendarDate } from '@/lib/calendar-date'
import { useAsyncResource } from '@/lib/async-resource'
import { writeClipboardText } from '@/lib/clipboard'
import { copy, getCopy } from '@/lib/copy'
import { useLocale } from '@/lib/locale'
import { loadFollowUpVisits } from '@/lib/follow-up-storage'
import { loadPatientRecordById } from '@/lib/records/patient-record-storage'
import { type SideEffectRecord, type SideEffectSeverity, deleteSideEffect, createSideEffect, loadSideEffects, updateSideEffect } from '@/lib/side-effect-storage'
import { usePageExitGuard } from '@/lib/workspace/session'

const SEVERITIES: SideEffectSeverity[] = ['mild', 'moderate', 'severe']

const CUSTOM_SYMPTOMS_KEY = 'firefly-custom-symptoms'
const OVERDUE_DAYS = 7
const MAX_CUSTOM_SYMPTOMS = 12

function readCustomSymptoms() {
  if (typeof window === 'undefined') {
    return []
  }

  try {
    const parsed = JSON.parse(window.localStorage.getItem(CUSTOM_SYMPTOMS_KEY) ?? '[]') as unknown

    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).slice(0, MAX_CUSTOM_SYMPTOMS) : []
  } catch {
    return []
  }
}

function rememberCustomSymptom(symptom: string, presetLabels: Set<string>) {
  const trimmed = symptom.trim()

  if (!trimmed || presetLabels.has(trimmed)) {
    return
  }

  const current = readCustomSymptoms()
  const next = [trimmed, ...current.filter((item) => item !== trimmed)].slice(0, MAX_CUSTOM_SYMPTOMS)

  try {
    window.localStorage.setItem(CUSTOM_SYMPTOMS_KEY, JSON.stringify(next))
  } catch {
    // 本地快捷词不可用不应把已经保存的病历报告为失败。
  }
}

function isOverdue(entry: SideEffectRecord, now = new Date()) {
  if (entry.resolvedOn) {
    return false
  }

  return isCalendarDate(entry.occurredOn) && calendarDaysBetween(entry.occurredOn, localCalendarDate(now)) >= OVERDUE_DAYS
}

type SideEffectsPageProps = {
  isSigningOut?: boolean
  onSignOut?: () => void
  userIsAnonymous?: boolean
  userLabel?: string
}

function severityCopy(severity: SideEffectSeverity, locale: 'zh' | 'en') {
  if (severity === 'moderate') {
    return getCopy(copy.sideEffects.severityModerate, locale)
  }

  if (severity === 'severe') {
    return getCopy(copy.sideEffects.severitySevere, locale)
  }

  return getCopy(copy.sideEffects.severityMild, locale)
}

function severityChipClass(severity: SideEffectSeverity) {
  if (severity === 'severe') {
    return 'border-[color-mix(in_srgb,var(--danger)_46%,transparent)] text-[var(--danger)]'
  }

  if (severity === 'moderate') {
    return 'border-[color-mix(in_srgb,var(--clinical-warning)_46%,transparent)] text-[var(--clinical-warning)]'
  }

  return 'border-[color-mix(in_srgb,var(--clinical-low)_46%,transparent)] text-[var(--clinical-low)]'
}

export function SideEffectsPage(props: SideEffectsPageProps) {
  const { id = '' } = useParams()
  return <SideEffectsPatientPage {...props} key={id} patientId={id} />
}

function SideEffectsPatientPage({ patientId: id, isSigningOut, onSignOut, userIsAnonymous, userLabel }: SideEffectsPageProps & { patientId: string }) {
  const { locale } = useLocale()
  const demo = useDemoSession()
  const productPath = useProductPath()
  const invalidateSaved = useInvalidateSavedPatient()
  const recordResource = useAsyncResource(() => (demo ? demo.session.loadRecord : loadPatientRecordById)(id), [id])
  const effectsResource = useAsyncResource(() => (demo ? demo.session.loadSymptoms : loadSideEffects)(id), [id])
  const visitsResource = useAsyncResource(() => (demo ? demo.session.loadVisits : loadFollowUpVisits)(id), [id])

  const [editingId, setEditingId] = useState<string | null>(null)
  const [symptom, setSymptom] = useState('')
  const [severity, setSeverity] = useState<SideEffectSeverity>('mild')
  const [occurredOn, setOccurredOn] = useState(() => localCalendarDate())
  const [resolvedOn, setResolvedOn] = useState('')
  const [lineId, setLineId] = useState('')
  const [medication, setMedication] = useState('')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [customSymptoms, setCustomSymptoms] = useState<string[]>(() => demo ? demo.state.customSymptoms : readCustomSymptoms())
  const [summaryFrom, setSummaryFrom] = useState(() => calendarDateOffset(-30))
  const [summaryTo, setSummaryTo] = useState(() => localCalendarDate())
  const [summaryText, setSummaryText] = useState('')
  const [summaryCopied, setSummaryCopied] = useState(false)
  const [summaryError, setSummaryError] = useState<string | null>(null)
  const [invalidField, setInvalidField] = useState<'symptom' | 'date' | null>(null)
  const formHeading = useRef<HTMLHeadingElement>(null)
  const loading = recordResource.isLoading || effectsResource.isLoading
  const ready = !loading && !recordResource.error && !effectsResource.error && Boolean(recordResource.data)
  const original = effectsResource.data?.find((entry) => entry.id === editingId)
  const dirty = symptom !== (original?.symptom ?? '') || severity !== (original?.severity ?? 'mild') || occurredOn !== (original?.occurredOn ?? localCalendarDate()) || resolvedOn !== (original?.resolvedOn ?? '') || lineId !== (original?.lineId ?? '') || medication !== (original?.medication ?? '') || notes !== (original?.notes ?? '')
  usePageExitGuard(dirty, saving)
  const summaryReady = ready && !visitsResource.isLoading && !visitsResource.error

  const summaryInputs = [summaryFrom, summaryTo, effectsResource.data, visitsResource.data, recordResource.data, locale]
  const [previousSummaryInputs, setPreviousSummaryInputs] = useState(summaryInputs)
  if (summaryInputs.some((input, index) => !Object.is(input, previousSummaryInputs[index]))) {
    setPreviousSummaryInputs(summaryInputs)
    setSummaryText('')
    setSummaryCopied(false)
    setSummaryError(null)
  }

  const lines = recordResource.data?.treatmentLines ?? []
  const presetLabels = new Set<string>(
    copy.sideEffects.symptomGroups.flatMap((group) => group.items.map((item) => getCopy(item, locale))),
  )

  function rememberCurrentSymptom() {
    if (demo) {
      if (!presetLabels.has(symptom)) demo.session.rememberSymptom(symptom)
      setCustomSymptoms(demo.session.getState().customSymptoms)
    } else {
      rememberCustomSymptom(symptom, presetLabels)
      setCustomSymptoms(readCustomSymptoms())
    }
  }
  const lineLabel = (targetId: string) => {
    const line = lines.find((entry) => entry.id === targetId)

    return line ? `L${line.lineNumber}${line.regimen ? ` · ${line.regimen}` : ''}` : getCopy(copy.sideEffects.lineNone, locale)
  }

  function resetForm() {
    setEditingId(null)
    setSymptom('')
    setSeverity('mild')
    setOccurredOn(localCalendarDate())
    setResolvedOn('')
    setLineId('')
    setMedication('')
    setNotes('')
    setInvalidField(null)
  }

  function startEdit(entry: SideEffectRecord) {
    setEditingId(entry.id)
    setSymptom(entry.symptom)
    setSeverity(entry.severity)
    setOccurredOn(entry.occurredOn)
    setResolvedOn(entry.resolvedOn ?? '')
    setLineId(entry.lineId ?? '')
    setMedication(entry.medication ?? '')
    setNotes(entry.notes ?? '')
    setFeedback(null)
    setError(null)
    setInvalidField(null)
    formHeading.current?.focus()
  }

  async function handleSave() {
    if (!ready || saving) return
    if (!symptom.trim()) {
      setInvalidField('symptom')
      return
    }
    if (!isCalendarDate(occurredOn) || (resolvedOn && (!isCalendarDate(resolvedOn) || resolvedOn < occurredOn))) {
      setInvalidField('date')
      return
    }
    setInvalidField(null)

    setSaving(true)
    setError(null)
    setFeedback(null)

    const input = {
      lineId: lineId || null,
      medication,
      notes,
      occurredOn,
      resolvedOn: resolvedOn || null,
      severity,
      symptom,
    }

    try {
      if (editingId) {
        await (demo ? demo.session.updateSymptom : updateSideEffect)(editingId, input)
      } else {
        await (demo ? demo.session.createSymptom : createSideEffect)(id, input)
      }

      rememberCurrentSymptom()
      resetForm()
      setFeedback(getCopy(copy.sideEffects.savedFeedback, locale))
      invalidateSaved(id)
      effectsResource.reload()
    } catch {
      setError(getCopy(copy.sideEffects.saveFailedFeedback, locale))
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(entryId: string) {
    if (saving) throw new Error('Another operation is pending.')
    setSaving(true)
    try {
      await (demo ? demo.session.deleteSymptom : deleteSideEffect)(entryId)
      if (editingId === entryId) resetForm()
      setFeedback(getCopy(copy.clinicalWorkflow.deleted, locale))
      invalidateSaved(id)
      effectsResource.reload()
    } finally {
      setSaving(false)
    }
  }

  const entries = effectsResource.data ?? []

  function generateSummary() {
    if (!summaryReady) return
    if (!isCalendarDate(summaryFrom) || !isCalendarDate(summaryTo) || summaryFrom > summaryTo) {
      setSummaryText('')
      setSummaryError(getCopy(copy.clinicalWorkflow.invalidDate, locale))
      return
    }
    setSummaryError(null)
    const inRange = entries.filter((entry) => entry.occurredOn <= summaryTo && (!entry.resolvedOn || entry.resolvedOn >= summaryFrom))

    const lastVisit = visitsResource.data?.find((visit) => visit.visitedOn <= summaryTo)
    const header =
      locale === 'zh'
        ? `复诊摘要（${summaryFrom} ~ ${summaryTo}，共 ${inRange.length} 条）`
        : `Visit summary (${summaryFrom} ~ ${summaryTo}, ${inRange.length} entries)`
    const lines = inRange.map((entry) => {
      const parts = [
        entry.occurredOn,
        `${entry.symptom}（${severityCopy(entry.severity, locale)}）`,
        entry.lineId ? lineLabel(entry.lineId) : '',
        entry.resolvedOn || getCopy(copy.sideEffects.ongoing, locale),
        entry.medication ? `${locale === 'zh' ? '处理' : 'Action'}：${entry.medication}` : '',
        entry.notes ?? '',
      ]

      return `- ${parts.filter(Boolean).join(' · ')}`
    })

    if (inRange.length === 0) lines.push(getCopy(copy.sideEffects.summaryEmpty, locale))

    const visitLines: string[] = []

    if (lastVisit) {
      const visitParts = [lastVisit.location, lastVisit.doctor, lastVisit.conclusion].filter(Boolean)

      visitLines.push(`- ${locale === 'zh' ? '上次随访' : 'Last visit'}（${lastVisit.visitedOn}）：${visitParts.join(' · ') || '—'}`)

      if (lastVisit.nextVisitOn || lastVisit.nextPlan) {
        visitLines.push(`- ${locale === 'zh' ? '下次安排' : 'Next steps'}：${lastVisit.nextVisitOn ?? '—'}${lastVisit.nextPlan ? ` · ${lastVisit.nextPlan}` : ''}`)
      }
    }

    setSummaryText([[header, ...lines].join('\n'), ...visitLines].join('\n'))
    setSummaryCopied(false)
  }

  async function handleCopySummary() {
    const copied = await writeClipboardText(summaryText)

    setSummaryCopied(copied)
    setSummaryError(copied ? null : getCopy(copy.clinicalWorkflow.copyFailed, locale))
  }

  return <ProductLayout assistant={recordResource.data && <PatientAssistant record={recordResource.data}/>} patientName={recordResource.data?.basicInfo?.name} isSigningOut={isSigningOut} onSignOut={onSignOut} userIsAnonymous={userIsAnonymous} userLabel={userLabel} title={getCopy(copy.sideEffects.title, locale)}>
    <div className="clinical-workspace">
      <WorkspaceHeading title={locale === 'zh' ? '症状记录' : 'Symptoms'} trailing={<Link className="intake-link" to={productPath(`/record/${id}/follow-up`)}>{locale === 'zh' ? '随访' : 'Visits'}</Link>}/>
      {!ready ? <RecordLoadFeedback isLoading={loading} message={getCopy(recordResource.error || !recordResource.data ? copy.clinicalWorkflow.recordUnavailable : copy.sideEffects.loadFailedFeedback, locale)} onRetry={() => { recordResource.reload(); effectsResource.reload() }}/> : <>
        <form id="new-entry" className="clinical-form" noValidate onSubmit={event => { event.preventDefault(); void handleSave() }}>
          <h2 ref={formHeading} tabIndex={-1}>{getCopy(editingId ? copy.clinicalWorkflow.editSymptom : copy.sideEffects.formTitle, locale)}</h2>
          <fieldset className="pearl-field-grid" disabled={saving}>
            <div className="pearl-field-wide">
              <label htmlFor="symptom-symptom">{getCopy(copy.sideEffects.symptomLabel, locale)}
                <Input id="symptom-symptom" aria-describedby={invalidField === 'symptom' ? 'symptom-validation' : undefined} aria-invalid={invalidField === 'symptom' || undefined} data-testid="side-effect-symptom-input" required maxLength={120} value={symptom} onChange={event => setSymptom(event.target.value)} placeholder={getCopy(copy.sideEffects.symptomPlaceholder, locale)}/>
              </label>
              <details className="clinical-status"><summary>{getCopy(copy.clinicalWorkflow.symptomPresets, locale)}</summary>
                {customSymptoms.length > 0 && <div className="pearl-actions">{customSymptoms.map(item => <Button key={item} onPress={() => setSymptom(item)}>{item}</Button>)}</div>}
                {copy.sideEffects.symptomGroups.map(group => <div key={group.label.zh} className="mt-4"><p className="text-sm text-[var(--muted)]">{getCopy(group.label, locale)}</p><div className="pearl-actions">{group.items.map(item => <Button key={item.zh} onPress={() => setSymptom(getCopy(item, locale))}>{getCopy(item, locale)}</Button>)}</div></div>)}
              </details>
            </div>
            <div><p className="mb-2 text-sm text-[var(--muted)]">{getCopy(copy.sideEffects.severityLabel, locale)}</p><div className="symptom-severity" role="group" aria-label={getCopy(copy.sideEffects.severityLabel, locale)}>{SEVERITIES.map(value => <Button key={value} aria-pressed={severity === value} data-testid={`side-effect-severity-${value}`} onPress={() => setSeverity(value)}>{severityCopy(value, locale)}</Button>)}</div></div>
            <label htmlFor="symptom-line">{getCopy(copy.sideEffects.lineLabel, locale)}<NativeSelect id="symptom-line" value={lineId} onChange={event => setLineId(event.target.value)}>
              <option value="">{getCopy(copy.sideEffects.lineNone, locale)}</option>{lines.map(line => <option key={line.id} value={line.id}>{`L${line.lineNumber}${line.regimen ? ` · ${line.regimen}` : ''}`}</option>)}
            </NativeSelect></label>
            <label htmlFor="symptom-occurredOn">{getCopy(copy.sideEffects.dateLabel, locale)}<Input id="symptom-occurredOn" type="date" required data-testid="side-effect-date-input" aria-invalid={invalidField === 'date' || undefined} aria-describedby={invalidField === 'date' ? 'symptom-validation' : undefined} value={occurredOn} onChange={event => setOccurredOn(event.target.value)}/></label>
            <label htmlFor="symptom-resolvedOn">{getCopy(copy.sideEffects.resolvedLabel, locale)}<Input id="symptom-resolvedOn" type="date" min={occurredOn} aria-invalid={invalidField === 'date' || undefined} aria-describedby={invalidField === 'date' ? 'symptom-validation' : undefined} value={resolvedOn} onChange={event => setResolvedOn(event.target.value)}/></label>
            <label className="pearl-field-wide" htmlFor="symptom-medication">{getCopy(copy.sideEffects.medicationLabel, locale)}<Input id="symptom-medication" maxLength={120} value={medication} placeholder={getCopy(copy.sideEffects.medicationPlaceholder, locale)} onChange={event => setMedication(event.target.value)}/></label>
            <label className="pearl-field-wide" htmlFor="symptom-notes">{getCopy(copy.sideEffects.notesLabel, locale)}<Textarea id="symptom-notes" maxLength={2000} value={notes} onChange={event => setNotes(event.target.value)}/></label>
          </fieldset>
          {invalidField && <p id="symptom-validation" className="error-banner" role="alert">{getCopy(invalidField === 'symptom' ? copy.clinicalWorkflow.symptomRequired : copy.clinicalWorkflow.invalidDate, locale)}</p>}
          {feedback && <p role="status" className="mt-4">{feedback}</p>}
          {error && <p className="error-banner" role="alert">{error}</p>}
          <div className="pearl-actions"><Button tint="#879D96" data-testid="side-effect-save-button" isDisabled={saving} type="submit">{getCopy(saving ? copy.sideEffects.savingButton : copy.sideEffects.saveButton, locale)}</Button>{editingId && <Button data-testid="side-effect-cancel-button" isDisabled={saving} onPress={resetForm}>{getCopy(copy.sideEffects.cancelButton, locale)}</Button>}</div>
        </form>
        <section className="clinical-history"><h2>{getCopy(copy.sideEffects.title, locale)}</h2>
          {effectsResource.isLoading ? <p role="status">{getCopy(copy.clinicalWorkflow.loading, locale)}</p> : !entries.length ? <p>{getCopy(copy.sideEffects.empty, locale)}</p> :
            <ul data-testid="side-effect-list">{entries.map(entry => <li key={entry.id}>
              <div className="clinical-entry-head"><div><strong>{entry.symptom}</strong> <span className={`text-sm ${severityChipClass(entry.severity)}`}>{severityCopy(entry.severity, locale)}</span>
                <p>{entry.occurredOn} — {entry.resolvedOn || getCopy(copy.sideEffects.ongoing, locale)}</p>
                {entry.lineId && <p>{lineLabel(entry.lineId)}</p>}
              </div><div className="pearl-actions"><Button kind="ghost" data-testid={`side-effect-edit-${entry.id}`} isDisabled={saving} onPress={() => startEdit(entry)}>{getCopy(copy.sideEffects.editButton, locale)}</Button><DeleteRecordButton disabled={saving} onDelete={() => handleDelete(entry.id)} testId={`side-effect-delete-${entry.id}`}/></div></div>
              {isOverdue(entry) && <p className="text-sm text-[var(--danger)]">{getCopy(copy.sideEffects.overdueBadge, locale)}</p>}
              {(entry.medication || entry.notes) && <p className="clinical-entry-text">{[entry.medication, entry.notes].filter(Boolean).join('\n')}</p>}
            </li>)}</ul>}
        </section>
        <details className="clinical-summary" data-testid="side-effect-summary-card"><summary className="cursor-pointer py-3 text-xl font-semibold">{getCopy(copy.sideEffects.summaryTitle, locale)}</summary>
          {!summaryReady && <RecordLoadFeedback isLoading={visitsResource.isLoading} message={getCopy(copy.clinicalWorkflow.summaryUnavailable, locale)} onRetry={visitsResource.reload}/>}
          {summaryError && <p className="error-banner" role="alert">{summaryError}</p>}
          <div className="pearl-field-grid mt-4"><label>{getCopy(copy.sideEffects.summaryFrom, locale)}<Input type="date" data-testid="side-effect-summary-from" value={summaryFrom} onChange={event => setSummaryFrom(event.target.value)}/></label><label>{getCopy(copy.sideEffects.summaryTo, locale)}<Input type="date" data-testid="side-effect-summary-to" min={summaryFrom} value={summaryTo} onChange={event => setSummaryTo(event.target.value)}/></label></div>
          <Button className="mt-4" data-testid="side-effect-summary-generate" isDisabled={!summaryReady || saving} onPress={generateSummary}>{getCopy(copy.sideEffects.summaryGenerate, locale)}</Button>
          {summaryReady && summaryText && <div className="mt-4"><Textarea aria-label={getCopy(copy.sideEffects.summaryTitle, locale)} data-testid="side-effect-summary-output" readOnly value={summaryText}/><Button className="mt-3" data-testid="side-effect-summary-copy" onPress={() => void handleCopySummary()}>{getCopy(summaryCopied ? copy.sideEffects.summaryCopied : copy.sideEffects.summaryCopy, locale)}</Button></div>}
        </details>
      </>}
    </div>
  </ProductLayout>
}
