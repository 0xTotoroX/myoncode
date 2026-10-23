/**
 * [INPUT]: 当前病历、就诊记录、症状记录与用户选择的日历范围。
 * [OUTPUT]: VisitPreparation，日期范围内的就诊摘要、复制和完整病历预览入口。
 * [POS]: 随访前准备；只组合已保存事实，不调用模型、不生成诊断或新患者数据。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PanelSurface } from '@/components/system/surfaces'
import { RecordLoadFeedback } from './record-load-feedback'
import { useAsyncResource } from '@/lib/async-resource'
import { calendarDateOffset, isCalendarDate, localCalendarDate } from '@/lib/calendar-date'
import { writeClipboardText } from '@/lib/clipboard'
import { useDemoSession, useProductPath } from '@/lib/demo-session'
import type { FollowUpVisit } from '@/lib/follow-up-storage'
import { loadSideEffects } from '@/lib/side-effect-storage'
import { useLocale } from '@/lib/locale'
import { useTheme } from '@/lib/theme'
import type { PatientRecord } from '@/types/patient'

export function VisitPreparation({ patientId, record, visits }: { patientId: string; record: PatientRecord; visits: FollowUpVisit[] }) {
  const { locale } = useLocale()
  const { theme } = useTheme()
  const demo = useDemoSession()
  const productPath = useProductPath()
  const zh = locale === 'zh'
  const today = localCalendarDate()
  const latest = [...visits].filter((visit) => isCalendarDate(visit.visitedOn) && visit.visitedOn <= today).sort((a, b) => b.visitedOn.localeCompare(a.visitedOn))[0]
  const [from, setFrom] = useState(() => latest?.visitedOn ?? calendarDateOffset(-30))
  const [to, setTo] = useState(today)
  const [copied, setCopied] = useState<string | null>(null)
  const symptoms = useAsyncResource(() => demo ? demo.session.loadSymptoms(patientId) : loadSideEffects(patientId), [patientId, demo?.session, demo?.state.revision])
  const valid = isCalendarDate(from) && isCalendarDate(to) && from <= to
  const readings = (record.labResults ?? []).filter((reading) => reading.testDate && reading.testDate >= from && reading.testDate <= to).sort((a, b) => (b.testDate ?? '').localeCompare(a.testDate ?? ''))
  const entries = (symptoms.data ?? []).filter((entry) => entry.occurredOn <= to && (!entry.resolvedOn || entry.resolvedOn >= from))
  const visitEntries = visits.filter((visit) => visit.visitedOn >= from && visit.visitedOn <= to)
  const treatments = record.treatmentLines.filter((line) => (!isCalendarDate(line.startDate ?? '') || line.startDate! <= to) && (!isCalendarDate(line.endDate ?? '') || line.endDate! >= from))
  const onset = record.initialOnset
  const includeOnset = Boolean(onset?.treatment && (!isCalendarDate(onset.triggerDate ?? '') || onset.triggerDate! >= from && onset.triggerDate! <= to))
  const incompleteDates = treatments.some((line) => !isCalendarDate(line.startDate ?? '') || !isCalendarDate(line.endDate ?? '')) || includeOnset && !isCalendarDate(onset?.triggerDate ?? '')
  const severity = { mild: zh ? '轻度' : 'Mild', moderate: zh ? '中度' : 'Moderate', severe: zh ? '重度' : 'Severe' }
  const summary = [
    `${record.basicInfo?.name ?? (zh ? '姓名未填写' : 'Name not recorded')} · ${from} — ${to}`,
    [record.basicInfo?.tumorType, record.basicInfo?.stage].filter(Boolean).join(' · '),
    `\n${zh ? '相关治疗记录' : 'Treatment records'}`,
    ...(includeOnset ? [`${onset?.triggerDate || (zh ? '日期未填写' : 'Date not recorded')} · ${onset?.treatment}`] : []),
    ...treatments.map((line) => `${zh ? `第 ${line.lineNumber} 线` : `Line ${line.lineNumber}`} · ${line.startDate || (zh ? '开始日期未填写' : 'Start not recorded')} — ${line.endDate || (zh ? '结束日期未填写' : 'End not recorded')} · ${line.regimen || (zh ? '方案未填写' : 'Regimen not recorded')}`),
    ...(incompleteDates ? [zh ? '日期不完整的阶段一并列出，请对照原记录核对。' : 'Stages with incomplete dates are included for verification against the original record.'] : []),
    `\n${zh ? '检查' : 'Results'} (${readings.length})`,
    ...readings.map((reading) => `${reading.testDate} · ${reading.itemName} ${reading.value} ${reading.unit ?? ''}${reading.referenceLow !== undefined || reading.referenceHigh !== undefined ? ` (${zh ? '参考' : 'Ref'} ${reading.referenceLow ?? '—'}–${reading.referenceHigh ?? '—'})` : ''}`),
    `\n${zh ? '症状' : 'Symptoms'} (${entries.length})`,
    ...entries.map((entry) => `${entry.occurredOn} — ${entry.resolvedOn ?? (zh ? '未标记结束' : 'Ongoing')} · ${entry.symptom} · ${severity[entry.severity]}${entry.medication ? ` · ${entry.medication}` : ''}${entry.notes ? `\n${entry.notes}` : ''}`),
    `\n${zh ? '就诊记录' : 'Visits'} (${visitEntries.length})`,
    ...visitEntries.map((visit) => [visit.visitedOn, visit.location, visit.doctor, visit.conclusion, visit.nextPlan].filter(Boolean).join(' · ')),
  ].filter(Boolean).join('\n')
  const nextDate = latest?.nextVisitOn
  return <PanelSurface theme={theme} tint="mint" className="mb-7 p-5 sm:p-7">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-semibold">{zh ? '复诊准备' : 'Prepare for your visit'}</h2>{nextDate ? <time className="text-lg tabular-nums">{nextDate}</time> : null}</div>
    {latest?.nextPlan ? <p className="mt-3 whitespace-pre-wrap leading-7">{latest.nextPlan}</p> : null}
    <div className="mt-6 grid gap-4 sm:grid-cols-2"><label className="grid gap-2 text-sm">{zh ? '开始日期' : 'From'}<Input type="date" value={from} onChange={(event) => { setFrom(event.target.value); setCopied(null) }} /></label><label className="grid gap-2 text-sm">{zh ? '结束日期' : 'To'}<Input type="date" min={from} value={to} onChange={(event) => { setTo(event.target.value); setCopied(null) }} /></label></div>
    {!valid ? <p className="mt-4 text-[var(--ff-critical)]" role="alert">{zh ? '请填写有效的起止日期。' : 'Enter a valid date range.'}</p> : symptoms.error ? <RecordLoadFeedback isLoading={false} message={zh ? '症状未读取成功，暂不生成摘要' : 'Symptoms are unavailable; the summary is not ready'} onRetry={symptoms.reload} /> : symptoms.isLoading ? <p className="mt-4" role="status">{zh ? '正在读取资料…' : 'Loading information…'}</p> : <>
      <details className="mt-5"><summary className="cursor-pointer py-3 font-medium">{zh ? '查看复诊摘要' : 'Read visit summary'}</summary><pre className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-2xl bg-[var(--ff-surface-panel)] p-5 font-[var(--ff-font-ui)] text-base leading-7">{summary}</pre></details>
      <div className="mt-4 flex flex-wrap gap-3"><Button variant="outline" onClick={() => void writeClipboardText(summary).then((ok) => setCopied(ok ? summary : 'error'))}>{copied === summary ? (zh ? '已复制' : 'Copied') : (zh ? '复制复诊摘要' : 'Copy visit summary')}</Button><Button variant="outline" asChild><Link to={productPath(`/record/${patientId}?export=1`)}>{zh ? '预览完整病历' : 'Preview full record'}</Link></Button></div>
      {copied === 'error' ? <p role="alert" className="mt-3">{zh ? '复制失败，请从展开的摘要中手动复制。' : 'Copy failed. Select and copy the expanded summary.'}</p> : null}
    </>}
  </PanelSurface>
}
