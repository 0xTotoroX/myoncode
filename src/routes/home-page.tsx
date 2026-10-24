/**
 * [INPUT]: Saved patient, treatment lines, laboratory readings, visits and symptoms; scoped Query cache.
 * [OUTPUT]: Pearl Dashboard with current treatment, next visit, dated activity and latest readings; no AI panel.
 * [POS]: /home and the patient picker for /follow-up; existing readers and Demo isolation are preserved.
 * [PROTOCOL]: Update routes/AGENTS.md when responsibilities change.
 */
import { Link, Navigate } from 'react-router-dom'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { Card, DashboardLayout, WorkspaceHeading, Button } from '@/design-system'
import { ProductLayout } from '@/components/product/product-layout'
import { RecordLoadFeedback } from '@/components/record/record-load-feedback'
import { useOptionalAuth } from '@/lib/auth'
import { calendarDaysBetween, isCalendarDate, localCalendarDate } from '@/lib/calendar-date'
import { useDemoSession, useProductPath } from '@/lib/demo-session'
import { loadFollowUpVisits } from '@/lib/follow-up-storage'
import { loadSideEffects } from '@/lib/side-effect-storage'
import { loadPatientRecordById } from '@/lib/records/patient-record-storage'
import { usePatientContext } from '@/lib/patient-context'
import { useWorkspaceSession } from '@/lib/workspace/session'
import { useSavedPatientQuery } from '@/lib/product-queries'
import { useLocale } from '@/lib/locale'
import { DashboardRecords, DemoDashboardContent } from './dashboard-page'
import './home-page.css'

type Props = { isSigningOut?: boolean; onSignOut?: () => void; userLabel?: string; selectFor?: 'follow-up' }

function DraftResume() {
  const task = useWorkspaceSession()
  const { locale } = useLocale()
  const path = useProductPath()
  if (!task?.hasDraft) return null
  return <Card tint="#9A85B8" className="home-draft"><span>{locale === 'zh' ? '待核对的资料' : 'Review in progress'}</span><Link to={path(task.taskHref)}>{locale === 'zh' ? '继续核对' : 'Continue review'}<ArrowRight size={17}/></Link></Card>
}

function PatientHome({ patientId, ...identity }: Omit<Props, 'selectFor'> & { patientId: string }) {
  const demo = useDemoSession()
  const { locale } = useLocale()
  const path = useProductPath()
  const zh = locale === 'zh'
  const record = useSavedPatientQuery(patientId, 'record', () => demo ? demo.session.loadRecord(patientId) : loadPatientRecordById(patientId))
  const visits = useSavedPatientQuery(patientId, 'visits', () => demo ? demo.session.loadVisits(patientId) : loadFollowUpVisits(patientId))
  const symptoms = useSavedPatientQuery(patientId, 'symptoms', () => demo ? demo.session.loadSymptoms(patientId) : loadSideEffects(patientId))
  const data = record.data
  const root = `/record/${encodeURIComponent(patientId)}`
  const action = (href: string, text: string) => <Link className="home-action" to={path(href)}>{text}<ArrowRight size={17} aria-hidden="true"/></Link>
  const latestVisit = visits.data?.filter(v => isCalendarDate(v.visitedOn)).sort((a, b) => b.visitedOn.localeCompare(a.visitedOn))[0]
  const nextDate = latestVisit?.nextVisitOn
  const due = nextDate && isCalendarDate(nextDate) ? calendarDaysBetween(localCalendarDate(), nextDate) : null
  const lines = [...(data?.treatmentLines ?? [])].sort((a, b) => a.lineNumber - b.lineNumber)
  const lastLine = lines.at(-1)
  const recentLabs = [...(data?.labResults ?? [])].filter(r => r.testDate && isCalendarDate(r.testDate)).sort((a, b) => b.testDate!.localeCompare(a.testDate!))
  const latestLabDate = recentLabs[0]?.testDate
  const ongoing = symptoms.data?.filter(entry => !entry.resolvedOn) ?? []
  const activity = [
    ...[...new Set(recentLabs.map(r => r.testDate!))].slice(0, 3).map(date => ({ id: `lab-${date}`, date, title: zh ? '检查结果' : 'Lab results', detail: recentLabs.filter(r => r.testDate === date).slice(0, 2).map(r => `${r.itemName} ${r.value} ${r.unit ?? ''}`).join(' · '), href: `/analytics/${encodeURIComponent(patientId)}` })),
    ...(visits.data ?? []).filter(v => isCalendarDate(v.visitedOn)).map(v => ({ id: v.id, date: v.visitedOn, title: v.location || (zh ? '随访记录' : 'Visit'), detail: v.conclusion || v.nextPlan, href: `${root}/follow-up` })),
    ...(symptoms.data ?? []).filter(s => isCalendarDate(s.occurredOn)).map(s => ({ id: s.id, date: s.occurredOn, title: s.symptom, detail: s.resolvedOn ? (zh ? `结束于 ${s.resolvedOn}` : `Ended ${s.resolvedOn}`) : (zh ? '尚未标记结束' : 'Ongoing'), href: `${root}/side-effects` })),
  ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5)
  return <ProductLayout {...identity} overview patientName={data?.basicInfo?.name}>
    <WorkspaceHeading title={zh ? '总览' : 'Overview'} trailing={<time dateTime={localCalendarDate()}>{localCalendarDate().replaceAll('-', '.')}</time>}/>
    <DraftResume/>
    {!data ? <RecordLoadFeedback isLoading={record.isPending} message={zh ? '无法读取这份病历' : 'Could not load this record'} onRetry={() => void record.refetch()}/> : <>
      {record.isError && <p role="alert" className="home-refresh-error">{zh ? '刷新失败，当前显示上次读到的资料。' : 'Refresh failed. Showing the last loaded record.'}<Button kind="ghost" onPress={() => void record.refetch()}>{zh ? '重试' : 'Retry'}</Button></p>}
      <DashboardLayout primary={<Card tone="sage" className="home-treatment">
        <div className="home-treatment-heading"><h2>{zh ? (lastLine?.endDate ? '最近治疗记录' : '当前治疗') : (lastLine?.endDate ? 'Latest treatment' : 'Current treatment')}</h2><p className="home-treatment-date">{lastLine?.startDate || data.initialOnset?.triggerDate || data.basicInfo?.diagnosisDate || (zh ? '开始日期待填写' : 'Start date not recorded')}{lastLine?.endDate ? ` — ${lastLine.endDate}` : ''}</p></div>
        <Link className="home-treatment-main" to={path(`${root}/treatment`)} aria-label={`${zh ? '治疗历程' : 'Treatment history'} · ${lastLine?.regimen || data.initialOnset?.treatment || (zh ? '治疗方案待填写' : 'Treatment not recorded')}`}><p className="home-regimen">{lastLine?.regimen || data.initialOnset?.treatment || (zh ? '治疗方案待填写' : 'Treatment not recorded')}</p><ArrowRight size={22} aria-hidden="true"/></Link>
        <ol className="home-stages" aria-label={zh ? '治疗阶段' : 'Treatment stages'}>
          {data.initialOnset && <li><Link to={path(`${root}/treatment`)}>{zh ? '初发' : 'Initial onset'}</Link></li>}
          {lines.map(line => <li key={line.lineNumber} data-latest={line === lastLine || undefined}><Link to={path(`${root}/treatment#line-${line.lineNumber}`)}>{zh ? `第 ${line.lineNumber} 线` : `Line ${line.lineNumber}`}</Link></li>)}
        </ol>
        <div className="home-treatment-footer"><p>{[data.basicInfo?.tumorType || (zh ? '肿瘤类型待填写' : 'Tumor type not recorded'), data.basicInfo?.stage || (zh ? '分期待填写' : 'Stage not recorded')].join(' · ')}</p></div>
      </Card>} next={<Card tone="peach" className="home-next">
        <div className="home-section-title"><h2>{zh ? '下一步' : 'Up next'}</h2>{action(`${root}/follow-up`, zh ? '准备随访' : 'Prepare for visit')}</div>
        {visits.isError ? <RecordLoadFeedback isLoading={false} message={zh ? '随访读取失败' : 'Visits unavailable'} onRetry={() => void visits.refetch()}/> : visits.isPending ? <p role="status">{zh ? '读取中…' : 'Loading…'}</p> : <>
          {nextDate && isCalendarDate(nextDate) ? <time className="home-next-date" dateTime={nextDate}>{Number(nextDate.slice(5, 7))}<span>{zh ? '月' : '/'}</span>{Number(nextDate.slice(8))}<span>{zh ? '日' : ''}</span><small>{nextDate.slice(0, 4)}</small></time> : <p className="home-unplanned">{zh ? '尚未安排随访' : 'No visit planned'}</p>}
          {due !== null && <p className="home-due">{due < 0 ? (zh ? `已过计划日期 ${Math.abs(due)} 天，请核对安排` : `${Math.abs(due)} days past the planned date`) : due === 0 ? (zh ? '今天' : 'Today') : (zh ? `${due} 天后` : `In ${due} days`)}</p>}
          {latestVisit?.nextPlan && <p className="home-plan">{latestVisit.nextPlan}</p>}
        </>}
        <div className="home-next-actions">{action(`/add?patient=${encodeURIComponent(patientId)}&task=labs`, zh ? '添加化验报告' : 'Add lab reports')}</div>
      </Card>} activity={<section className="home-activity" aria-labelledby="recent-activity-title">
        <div className="home-section-title"><h2 id="recent-activity-title">{zh ? '近期变化' : 'Recent activity'}</h2><Link aria-label={zh ? '阅读完整病历' : 'Read full record'} to={path(root)}><ArrowUpRight size={20}/></Link></div>
        <ul>{activity.map(item => <li key={item.id}><Link to={path(item.href)}><time dateTime={item.date}>{item.date.slice(5).replace('-', '.')}</time><div><strong>{item.title}</strong>{item.detail && <p>{item.detail}</p>}</div><ArrowRight size={16} aria-hidden="true"/></Link></li>)}</ul>
        {!activity.length && <p className="home-empty">{zh ? '尚无有日期的记录' : 'No dated activity yet'}</p>}
        {symptoms.isError ? <RecordLoadFeedback isLoading={false} message={zh ? '症状读取失败' : 'Symptoms unavailable'} onRetry={() => void symptoms.refetch()}/> : <Link className="home-symptoms" to={path(`${root}/side-effects`)}>{zh ? '症状记录' : 'Symptoms'}<span>{symptoms.isPending ? '…' : zh ? `${ongoing.length} 项未标记结束` : `${ongoing.length} ongoing`}</span><ArrowRight size={16}/></Link>}
      </section>} summary={<section className="home-results" aria-labelledby="latest-results-title">
        <div className="home-section-title"><h2 id="latest-results-title">{zh ? '最近检查' : 'Latest results'}</h2>{action(`/analytics/${encodeURIComponent(patientId)}`, zh ? '全部指标' : 'All results')}</div>
        {latestLabDate ? <><time className="home-results-date" dateTime={latestLabDate}>{latestLabDate}</time><dl className="home-metrics">{recentLabs.filter(r => r.testDate === latestLabDate).slice(0, 4).map((r, i) => <Card as="div" tone={i % 2 ? 'lavender' : 'blue'} key={r.id ?? `${r.itemCode}-${i}`}><dt>{r.itemName}</dt><dd>{r.value}<span>{r.unit}</span></dd><p>{r.referenceLow !== undefined || r.referenceHigh !== undefined ? `${r.referenceLow ?? '—'} – ${r.referenceHigh ?? '—'} ${r.unit ?? ''}` : zh ? '参考范围未提供' : 'Reference range unavailable'}</p></Card>)}</dl></> : <p className="home-empty">{zh ? '尚无有日期的检查' : 'No dated results yet'}</p>}
      </section>}/>
    </>}
  </ProductLayout>
}

export function HomePage({ selectFor, ...identity }: Props) {
  const { locale } = useLocale()
  const patientId = usePatientContext()
  const demo = useDemoSession()
  const user = useOptionalAuth()?.user
  const path = useProductPath()
  const zh = locale === 'zh'
  if (selectFor && patientId) return <Navigate replace to={path(`/record/${encodeURIComponent(patientId)}/follow-up`)}/>
  if (patientId) return <PatientHome key={patientId} {...identity} patientId={patientId}/>
  return <ProductLayout {...identity} overview>
    <WorkspaceHeading title={selectFor ? (zh ? '选择随访病历' : 'Choose a patient') : zh ? '总览' : 'Overview'}/>
    <DraftResume/>
    {selectFor ? <Link className="home-action" to={path('/patients?select=follow-up')}>{zh ? '选择病历' : 'Choose a record'}<ArrowRight size={18}/></Link> : demo ? <DemoDashboardContent/> : <DashboardRecords key={user?.id} userId={user?.id ?? ''}/>}
  </ProductLayout>
}
