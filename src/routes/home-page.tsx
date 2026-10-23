/**
 * [INPUT]: 当前患者、会话草稿、病历/随访/症状读取和共通页面壳。
 * [OUTPUT]: HomePage，患者近况；没有选择时提供病历选择而不代入虚构患者。
 * [POS]: /home 任务入口，仅派生已确认资料；分区读取失败独立重试。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { Link, Navigate } from 'react-router-dom'
import { ArrowRight, Plus } from 'lucide-react'
import { ArchiveSideNav, ClinicalTopBar } from '@/components/app-shell'
import { Button } from '@/components/ui/button'
import { MainShell, PanelSurface } from '@/components/system/surfaces'
import { DemoModeBanner } from '@/components/system/demo-mode-banner'
import { RecordLoadFeedback } from '@/components/record/record-load-feedback'
import { useOptionalAuth } from '@/lib/auth'
import { useAsyncResource } from '@/lib/async-resource'
import { calendarDaysBetween, isCalendarDate, localCalendarDate } from '@/lib/calendar-date'
import { useDemoSession, useProductPath } from '@/lib/demo-session'
import { loadFollowUpVisits } from '@/lib/follow-up-storage'
import { loadSideEffects } from '@/lib/side-effect-storage'
import { loadPatientRecordById } from '@/lib/records/patient-record-storage'
import { usePatientContext } from '@/lib/patient-context'
import { useWorkspaceSession } from '@/lib/workspace/session'
import { useLocale } from '@/lib/locale'
import { useTheme } from '@/lib/theme'
import { sidebarOffsetClass, topBarOffsetClass } from '@/lib/theme/tokens'
import { DashboardRecords, DemoDashboardContent } from './dashboard-page'

type Props = { isSigningOut?: boolean; onSignOut?: () => void; userLabel?: string; selectFor?: 'follow-up' }

function PatientSnapshot({ patientId }: { patientId: string }) {
  const demo = useDemoSession()
  const { locale } = useLocale()
  const { theme } = useTheme()
  const productPath = useProductPath()
  const zh = locale === 'zh'
  const record = useAsyncResource(() => demo ? demo.session.loadRecord(patientId) : loadPatientRecordById(patientId), [patientId, demo?.session, demo?.state.revision])
  const visits = useAsyncResource(() => demo ? demo.session.loadVisits(patientId) : loadFollowUpVisits(patientId), [patientId, demo?.session, demo?.state.revision])
  const symptoms = useAsyncResource(() => demo ? demo.session.loadSymptoms(patientId) : loadSideEffects(patientId), [patientId, demo?.session, demo?.state.revision])
  if (!record.data) return <RecordLoadFeedback isLoading={record.isLoading} message={zh ? '无法读取这份病历' : 'Could not load this record'} onRetry={record.reload} />
  const data = record.data
  const latestVisit = visits.data?.filter((visit) => isCalendarDate(visit.visitedOn)).sort((a, b) => b.visitedOn.localeCompare(a.visitedOn))[0]
  const nextDate = latestVisit?.nextVisitOn
  const due = nextDate && isCalendarDate(nextDate) ? calendarDaysBetween(localCalendarDate(), nextDate) : null
  const recentLabs = [...(data.labResults ?? [])].filter((reading) => reading.testDate && isCalendarDate(reading.testDate)).sort((a, b) => b.testDate!.localeCompare(a.testDate!))
  const latestLabDate = recentLabs[0]?.testDate
  const ongoing = symptoms.data?.filter((entry) => !entry.resolvedOn).sort((a, b) => b.occurredOn.localeCompare(a.occurredOn)) ?? []
  const lastLine = [...data.treatmentLines].sort((a, b) => b.lineNumber - a.lineNumber)[0]
  const action = (path: string, text: string) => <Button variant="ghost" asChild className="mt-5 -ml-3"><Link to={productPath(path)}>{text}<ArrowRight size={16} aria-hidden="true" /></Link></Button>
  return <>
    <div className="mb-8 flex flex-wrap items-baseline justify-between gap-3">
      <div><h2 className="text-xl font-semibold">{data.basicInfo?.name || (zh ? '姓名未填写' : 'Name not recorded')}</h2><p className="mt-2 text-[var(--ff-text-secondary)]">{[data.basicInfo?.tumorType, data.basicInfo?.stage].filter(Boolean).join(' · ')}</p></div>
      <Button variant="ghost" asChild><Link to={productPath('/patients')}>{zh ? '切换病历' : 'Switch patient'}</Link></Button>
    </div>
    <div className="ff-summary-grid">
      <PanelSurface theme={theme} tint="mint" className="ff-home-card">
        <h2>{zh ? '下一次随访' : 'Next visit'}</h2>
        {visits.error ? <RecordLoadFeedback isLoading={false} message={zh ? '随访读取失败' : 'Visits unavailable'} onRetry={visits.reload} /> : visits.isLoading ? <p className="mt-4" role="status">{zh ? '读取中…' : 'Loading…'}</p> : <>
          <span className="ff-card-value">{nextDate || (zh ? '尚未安排' : 'Not planned')}</span>
          {due !== null ? <p>{due < 0 ? (zh ? `已过计划日期 ${Math.abs(due)} 天，请核对安排` : `${Math.abs(due)} days past the planned date`) : due === 0 ? (zh ? '今天' : 'Today') : (zh ? `${due} 天后` : `In ${due} days`)}</p> : null}
          {latestVisit?.nextPlan ? <p className="mt-3 whitespace-pre-wrap leading-7">{latestVisit.nextPlan}</p> : null}
        </>}
        {action(`/record/${patientId}/follow-up`, zh ? '准备随访' : 'Prepare for visit')}
      </PanelSurface>
      <PanelSurface theme={theme} tint="blue" className="ff-home-card">
        <h2>{zh ? '最近检查' : 'Recent results'}</h2>
        <span className="ff-card-value">{latestLabDate || (zh ? '暂无有日期的检查' : 'No dated results')}</span>
        <ul className="space-y-3">{recentLabs.filter((reading) => reading.testDate === latestLabDate).slice(0, 3).map((reading, index) => <li key={reading.id ?? index} className="flex flex-wrap justify-between gap-2"><span>{reading.itemName}</span><span className="tabular-nums">{reading.value} {reading.unit}</span></li>)}</ul>
        {action(`/analytics/${patientId}`, zh ? '查看检查与趋势' : 'Results & trends')}
      </PanelSurface>
      <PanelSurface theme={theme} tint="peach" className="ff-home-card">
        <h2>{zh ? '症状记录' : 'Symptoms'}</h2>
        {symptoms.error ? <RecordLoadFeedback isLoading={false} message={zh ? '症状读取失败' : 'Symptoms unavailable'} onRetry={symptoms.reload} /> : symptoms.isLoading ? <p className="mt-4" role="status">{zh ? '读取中…' : 'Loading…'}</p> : <>
          <span className="ff-card-value">{ongoing.length ? (zh ? `${ongoing.length} 项未标记结束` : `${ongoing.length} ongoing`) : (zh ? '暂无持续症状记录' : 'No ongoing symptoms recorded')}</span>
          <ul className="space-y-3">{ongoing.slice(0, 3).map((entry) => <li className="flex flex-wrap justify-between gap-2" key={entry.id}><span>{entry.symptom}</span><time className="text-sm text-[var(--ff-text-secondary)]">{entry.occurredOn}</time></li>)}</ul>
        </>}
        {action(`/record/${patientId}/side-effects`, zh ? '查看与记录' : 'View & record')}
      </PanelSurface>
      <PanelSurface theme={theme} className="ff-home-card">
        <h2>{zh ? '最近治疗记录' : 'Latest treatment record'}</h2>
        <span className="ff-card-value">{lastLine?.regimen || data.initialOnset?.treatment || (zh ? '尚未填写' : 'Not recorded')}</span>
        {lastLine ? <p className="text-[var(--ff-text-secondary)]">{zh ? `第 ${lastLine.lineNumber} 线 · ` : `Line ${lastLine.lineNumber} · `}{lastLine.startDate || (zh ? '开始日期未填写' : 'No start date')}{lastLine.endDate ? ` — ${lastLine.endDate}` : ''}</p> : null}
        {action(`/record/${patientId}`, zh ? '阅读完整病历' : 'Read full record')}
      </PanelSurface>
    </div>
  </>
}

export function HomePage({ selectFor, ...identity }: Props) {
  const { locale } = useLocale()
  const { theme } = useTheme()
  const patientId = usePatientContext()
  const demo = useDemoSession()
  const user = useOptionalAuth()?.user
  const productPath = useProductPath()
  const task = useWorkspaceSession()
  const zh = locale === 'zh'
  if (selectFor && patientId) return <Navigate replace to={productPath(`/record/${patientId}/follow-up`)} />
  return <div className="min-h-screen bg-[var(--ff-surface-base)] text-[var(--ff-text-primary)]">
    <ClinicalTopBar theme={theme} withRail />
    <ArchiveSideNav dark={theme === 'dark'} {...identity} />
    <MainShell theme={theme} className={`${topBarOffsetClass} ${sidebarOffsetClass} min-h-screen`}>
      <div className="ff-page-content t-route-reveal">
        {demo ? <DemoModeBanner /> : null}
        <div className="ff-task-heading"><h1>{selectFor ? (zh ? '选择随访病历' : 'Choose a patient') : (zh ? '近况' : 'Today')}</h1><Button variant="outline" asChild><Link to={productPath(`/add${patientId ? `?patient=${encodeURIComponent(patientId)}` : ''}`)}><Plus size={18} aria-hidden="true" />{zh ? '添加资料' : 'Add information'}</Link></Button></div>
        {task?.hasDraft ? <PanelSurface theme={theme} tint="lavender" className="mb-7 flex flex-wrap items-center justify-between gap-3 p-5"><p>{zh ? '还有一份资料待整理' : 'You have an unfinished draft'}</p><Button asChild variant="outline"><Link to={productPath(task.taskHref)}>{zh ? '继续核对' : 'Continue review'}<ArrowRight size={16} aria-hidden="true" /></Link></Button></PanelSurface> : null}
        {patientId ? <PatientSnapshot key={patientId} patientId={patientId} /> : <>
          <p className="mb-6 text-lg text-[var(--ff-text-secondary)]">{zh ? '从一份病历开始。' : 'Start with a patient record.'}</p>
          {selectFor ? <Button asChild><Link to={productPath('/patients?select=follow-up')}>{zh ? '选择病历' : 'Choose a record'}</Link></Button> : demo ? <DemoDashboardContent /> : <DashboardRecords key={user?.id} userId={user?.id ?? ''} />}
        </>}
      </div>
    </MainShell>
  </div>
}
