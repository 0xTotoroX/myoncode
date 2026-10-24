/**
 * [INPUT]: 依赖 react/useRef、react-router-dom 的 useParams、RecordDossier 只读展示、record-sharing 的授权码加载器、async-resource 的共享加载基元、locale 与 Pearl 公开布局。
 * [OUTPUT]: 对外提供 SharedRecordPage 组件，对应 /share/:code，渲染单份 PatientRecord 只读分享与过期/撤销/不可用反馈。
 * [POS]: routes 的公开只读分享页，只消费授权码换回的单份记录，不挂载编辑、保存、导出或 AI 分析动作。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { useRef } from 'react'
import { useParams } from 'react-router-dom'

import { PublicProductLayout } from '@/components/product/public-layout'
import { Card } from '@/design-system'
import { RecordDossier } from '@/components/record/record-dossier'
import { useAsyncResource } from '@/lib/async-resource'
import { useLocale } from '@/lib/locale'
import { getOnlineRequiredMessage, isOnlineRequiredError } from '@/lib/network-status'
import { loadSharedPatientRecordByCode, type SharedRecordStatus } from '@/lib/records/record-sharing'

function getStatusCopy(locale: 'zh' | 'en', status: SharedRecordStatus | null, error: string | null) {
  if (error) {
    return error
  }

  const copy = locale === 'zh'
    ? {
        expired: '分享已过期，请联系记录所有者重新生成。',
        revoked: '分享已撤销，请联系记录所有者确认。',
        unavailable: '分享不可用，授权码可能错误或记录不存在。',
      }
    : {
        expired: 'This share has expired. Ask the record owner to create a new link.',
        revoked: 'This share has been revoked. Ask the record owner to confirm access.',
        unavailable: 'This share is unavailable. The code may be invalid or the record may not exist.',
      }

  if (status === 'expired') {
    return copy.expired
  }

  if (status === 'revoked') {
    return copy.revoked
  }

  return copy.unavailable
}

function getSharedRecordErrorCopy(error: unknown, locale: 'zh' | 'en') {
  if (isOnlineRequiredError(error)) {
    return getOnlineRequiredMessage(locale)
  }

  return error instanceof Error ? error.message : null
}

function SharedRecordMessage({
  error,
  isLoading,
  locale,
  status,
}: {
  error: string | null
  isLoading: boolean
  locale: 'zh' | 'en'
  status: SharedRecordStatus | null
}) {
  const title = locale === 'zh' ? '只读病历分享' : 'Read-only record share'
  const loading = locale === 'zh' ? '正在验证授权码...' : 'Verifying share code...'
  const message = isLoading ? loading : getStatusCopy(locale, status, error)

  return (
    <Card tone="reading" className="pearl-public-reading">
      <h1>{title}</h1>
      <p className="account-note" role={isLoading ? 'status' : 'alert'}>
        {message}
      </p>
    </Card>
  )
}

export function SharedRecordPage() {
  const { code = '' } = useParams()
  const { locale } = useLocale()
  const recordRef = useRef<HTMLDivElement>(null)
  const resource = useAsyncResource(() => loadSharedPatientRecordByCode(code), [code])

  const visibleRecord = resource.data?.record ?? null
  const visibleStatus: SharedRecordStatus | null = resource.error ? 'unavailable' : resource.data?.status ?? null

  return (
    <PublicProductLayout>
          {visibleRecord ? (
            <RecordDossier
              clinicalAnalysisState={{ error: null, isLoading: false, result: null }}
              exportError={null}
              exportFormat={null}
              isEditable={false}
              isExportDisabled
              isExporting={false}
              locale={locale}
              onClinicalAnalyze={undefined}
              onCommitField={undefined}
              onCommitRange={undefined}
              onExport={() => undefined}
              record={visibleRecord}
              recordRef={recordRef}
            />
          ) : (
            <SharedRecordMessage
              error={resource.error ? getSharedRecordErrorCopy(resource.error, locale) : null}
              isLoading={resource.isLoading}
              locale={locale}
              status={visibleStatus}
            />
          )}
    </PublicProductLayout>
  )
}
