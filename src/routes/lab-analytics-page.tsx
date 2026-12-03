/**
 * [INPUT]: 共享指标统计、患者导航、Demo 内存会话和真实病历读取。
 * [OUTPUT]: LabAnalyticsPage，读取当前患者指标并提供模式内上传入口。
 * [POS]: 指标页路由编排；演示与正式页面使用同一展示组件，文件录入归工作区。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { WorkspaceHeading } from '@/design-system'
import { Link, useLocation, useParams } from 'react-router-dom'
import { useDemoSession, useProductPath } from '@/lib/demo-session'

import { ProductLayout } from '@/components/product/product-layout'
import { PatientAssistant } from '@/components/product/patient-assistant'
import { demoLabAnalyticsRecord } from '@/components/analytics/demo-lab-analytics'
import { LabAnalyticsDashboard } from '@/components/analytics/lab-analytics-dashboard'
import { useAsyncResource } from '@/lib/async-resource'
import { useLocale } from '@/lib/locale'
import { getOnlineRequiredMessage, isOnlineRequiredError } from '@/lib/network-status'
import { loadPatientRecordById } from '@/lib/records/patient-record-storage'
import { useTheme } from '@/lib/theme'
import type { PatientRecord } from '@/types/patient'

import { loadDemoPatientRecord } from './demo-mode.logic'

type LabAnalyticsPageProps = {
  isSigningOut?: boolean
  onSignOut?: () => void
  userIsAnonymous?: boolean
  userLabel?: string
}

type AnalyticsRecordSource = {
  found: boolean
  record: PatientRecord | null
}

function getAnalyticsLoadError(error: unknown, locale: 'zh' | 'en') {
  return isOnlineRequiredError(error) ? getOnlineRequiredMessage(locale) : locale === 'zh' ? '无法读取这份病历的指标数据，请稍后重试。' : 'Could not load the lab readings. Please retry.'
}

export function LabAnalyticsPage({ isSigningOut, onSignOut, userIsAnonymous, userLabel }: LabAnalyticsPageProps) {
  const { id = 'demo' } = useParams()
  const demoSession = useDemoSession()?.session
  const productPath = useProductPath()
  const location = useLocation()
  const { locale } = useLocale()
  const { theme } = useTheme()
  const publicDemoRoute = location.pathname.startsWith('/demo')
  const demoRoute = publicDemoRoute || id.trim() === 'demo'
  const initialDemoRecord = demoSession?.getState().records.find((record) => record.id === id) ?? demoLabAnalyticsRecord
  const resource = useAsyncResource<AnalyticsRecordSource>(
    () =>
      demoRoute
        ? (demoSession ? demoSession.loadRecord(id).then((record) => ({ record })) : loadDemoPatientRecord()).then(({ record }) => ({ found: true, record }))
        : loadPatientRecordById(id).then((record) => ({ found: record !== null, record })),
    [demoRoute, id, demoSession],
    demoRoute ? { found: true, record: initialDemoRecord } : null,
  )

  const record = resource.data?.record ?? null
  const labResults = record?.labResults ?? []
  const loadError = resource.error
    ? getAnalyticsLoadError(resource.error, locale)
    : resource.data && !resource.data.found
      ? (locale === 'zh' ? '没有找到这份病历的指标数据。' : 'Patient record not found.')
      : null

  return (
    <ProductLayout assistant={record && <PatientAssistant record={record}/>} patientName={record?.basicInfo?.name} isSigningOut={isSigningOut} onSignOut={onSignOut} userIsAnonymous={userIsAnonymous} userLabel={userLabel ?? (demoRoute ? 'DEMO_MODE' : undefined)} title="指标管理">

        <div className="product-page">

          <WorkspaceHeading title={locale === 'zh' ? '指标' : 'Results'} trailing={record && labResults.length > 0 && <div className="pearl-actions">
            <Link className="intake-link" to={productPath(`/record/${encodeURIComponent(id)}#record-labs`)}>{locale === 'zh' ? '查看病历中的化验' : 'View labs in the record'}</Link>
            <Link className="intake-link" to={productPath(`/add?patient=${encodeURIComponent(id)}&task=labs`)}>{locale === 'zh' ? '上传化验报告' : 'Upload lab report'}</Link>
          </div>} />
          <LabAnalyticsDashboard
            isLoading={resource.isLoading}
            labResults={labResults}
            loadError={loadError}
            onRetry={resource.reload}
            uploadHref={productPath(`/add?patient=${encodeURIComponent(id)}&task=labs`)}
            theme={theme}
          />
        </div>

    </ProductLayout>
  )
}
