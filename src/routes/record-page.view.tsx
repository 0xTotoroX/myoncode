/**
 * [INPUT]: Pearl页签/控件、病历三视图、原字段编辑、分享核对和导出回调。
 * [OUTPUT]: RecordPageContent与视图/保存/导出状态类型；切换内容保持可访问焦点，保存反馈与动作锁继续生效。
 * [POS]: 病历任务的展示组合；服务、串行队列和分析侧栏由record-page装配。
 * [PROTOCOL]: 依赖、导出或职责变化时同步本头部和目录AGENTS.md。
 */
import { Button, ContentTabs, WorkspaceHeading } from '@/design-system'
import { Link } from 'react-router-dom'
import { useProductPath } from '@/lib/demo-session'
import type { RefObject } from 'react'
import '@/components/record/reading.css'

import type { ClinicalAnalysisPanelState } from '@/components/record/ClinicalAnalysisPanel'
import { labels } from '@/components/record/record-copy'
import { RecordSharePanel, type RecordSharePanelState } from '@/components/record/RecordSharePanel'
import { RecordDossier, RecordUnavailableDossier } from '@/components/record/record-dossier'
import type { ExportFormat } from '@/components/record/types'
import { TimelineTable } from '@/components/timeline/TimelineTable'
import { TreatmentGanttView } from '@/components/timeline/TreatmentGanttView'
import { TreatmentWorkspace } from '@/components/record/treatment-workspace'
import { EditableTextValue } from '@/components/record/record-dossier-sections'
import type { Locale } from '@/lib/locale'
import type { Theme } from '@/lib/theme'
import type { PatientFieldTarget, PatientRangeTarget, PatientRecord } from '@/types/patient'

import type { RecordLoadState } from './record-page.logic'

export type RecordViewMode = 'dossier' | 'table' | 'gantt'

export type RecordExportState = {
  error: string | null
  format: ExportFormat | null
  isExporting: boolean
}

export type RecordSaveState = {
  error: string | null
  status: 'idle' | 'saving' | 'saved' | 'error'
}

type RecordPageContentProps = {
  activeRecordLoadState: RecordLoadState
  clinicalAnalysisState?: ClinicalAnalysisPanelState
  demoRecord: PatientRecord
  demoRoute: boolean
  exportState: RecordExportState
  isChartEditing: boolean
  locale: Locale
  onChartEditingChange: (isEditing: boolean) => void
  onRetryLoad?: () => void
  onRetrySave?: () => void
  onClinicalAnalyze?: () => void
  onCopyShareUrl?: () => void
  onReloadShares?: () => void
  onCommitField: (target: PatientFieldTarget, value: string) => Promise<void> | void
  onCommitRange: (target: PatientRangeTarget, value: string) => Promise<void> | void
  onCreateShare?: () => void
  onExport: (format: ExportFormat) => void
  onRevokeShare?: (shareId: string) => void
  onViewModeChange: (viewMode: RecordViewMode) => void
  recordRef: RefObject<HTMLDivElement>
  saveState: RecordSaveState
  sharePreviewNotice?: string
  shareState?: RecordSharePanelState
  theme: Theme
  viewMode: RecordViewMode
  treatmentMode?: boolean
}

const switchCopy = {
  en: {
    dossier: 'Dossier view',
    table: 'Timeline table',
    gantt: 'Gantt view',
  },
  zh: {
    dossier: '完整病历',
    table: '表格',
    gantt: '治疗进程',
  },
} satisfies Record<Locale, Record<RecordViewMode, string>>

const emptyClinicalAnalysisState: ClinicalAnalysisPanelState = {
  error: null,
  isLoading: false,
  result: null,
}

function getGanttRecord(demoRoute: boolean, activeRecordLoadState: RecordLoadState, demoRecord: PatientRecord): PatientRecord | null {
  return demoRoute ? demoRecord : activeRecordLoadState.record
}

function RecordEditToolbar({
  isChartEditing,
  locale,
  onChartEditingChange,
  onRetrySave,
  saveState,
}: {
  isChartEditing: boolean
  locale: Locale
  onChartEditingChange: (isEditing: boolean) => void
  onRetrySave?: () => void
  saveState: RecordSaveState
}) {
  const activeLabel = locale === 'zh' ? '完成编辑' : 'Finish editing'
  const inactiveLabel = locale === 'zh' ? '编辑病历' : 'Edit record'
  const statusText = {
    error: saveState.error ?? (locale === 'zh' ? '保存失败' : 'Save failed'),
    idle: '',
    saved: locale === 'zh' ? '已保存' : 'Saved',
    saving: locale === 'zh' ? '保存中...' : 'Saving...',
  }[saveState.status]

  return (
    <div className="flex flex-wrap items-center justify-end gap-2 text-sm font-semibold text-[var(--muted)]">
      {statusText ? (
        <span className={saveState.status === 'error' ? 'text-[var(--accent)]' : 'text-[var(--muted)]'} role={saveState.status === 'error' ? 'alert' : 'status'}>
          {statusText}
        </span>
      ) : null}
      {saveState.status === 'error' && onRetrySave ? <Button onPress={onRetrySave}>{locale === 'zh' ? '重试保存' : 'Retry save'}</Button> : null}
      <Button
        isDisabled={saveState.status === 'error' || (!isChartEditing && saveState.status === 'saving')}
        preventFocusOnPress={isChartEditing}
        aria-label={isChartEditing ? activeLabel : inactiveLabel}
        aria-pressed={isChartEditing}
        onPress={event => {
          // 在按下与松开之间保持布局稳定；确认后移开字段焦点，触发其保存。
          if (isChartEditing && event.target instanceof HTMLElement) event.target.focus({ preventScroll: true })
          onChartEditingChange(!isChartEditing)
        }}
        type="button"
      >
        {isChartEditing ? activeLabel : inactiveLabel}
      </Button>
    </div>
  )
}

export function RecordPageContent({
  activeRecordLoadState,
  clinicalAnalysisState = emptyClinicalAnalysisState,
  demoRecord,
  demoRoute,
  exportState,
  isChartEditing,
  locale,
  onChartEditingChange,
  onClinicalAnalyze,
  onRetryLoad,
  onRetrySave,
  onCopyShareUrl,
  onReloadShares,
  onCommitField,
  onCommitRange,
  onCreateShare,
  onExport,
  onRevokeShare,
  onViewModeChange,
  recordRef,
  saveState,
  sharePreviewNotice,
  shareState,
  theme,
  viewMode,
  treatmentMode = false,
}: RecordPageContentProps) {
  const productPath = useProductPath()
  const ganttRecord = getGanttRecord(demoRoute, activeRecordLoadState, demoRecord)
  if (!ganttRecord) return <RecordUnavailableDossier
    isLoading={activeRecordLoadState.isLoading} onRetry={onRetryLoad} locale={locale}
    message={activeRecordLoadState.isLoading ? labels[locale].loadingRecord : activeRecordLoadState.error ?? labels[locale].missingRecord}/>
  const editToolbar = <RecordEditToolbar isChartEditing={isChartEditing} locale={locale}
    onChartEditingChange={onChartEditingChange} onRetrySave={onRetrySave} saveState={saveState}/>
  if (treatmentMode) return <>
    <WorkspaceHeading title={locale === 'zh' ? '治疗' : 'Treatment'} trailing={<div className="treatment-heading-actions">
      {editToolbar}
      <Link className="intake-link" to={productPath(`/add?patient=${encodeURIComponent(ganttRecord.id ?? '')}`)}>{locale === 'zh' ? '补充资料' : 'Add information'}</Link>
    </div>}/>
    <TreatmentWorkspace key={ganttRecord.id} record={ganttRecord} locale={locale} isEditable={isChartEditing} onCommitField={onCommitField} onCommitRange={onCommitRange}/>
  </>
  return <>
    <header className="record-heading">
      <WorkspaceHeading title={<EditableTextValue ariaLabel={locale === 'zh' ? '编辑姓名' : 'Edit name'} isEditable={isChartEditing} target={{ section: 'basicInfo', field: 'name' }} onCommitField={onCommitField}>{ganttRecord.basicInfo?.name || (locale === 'zh' ? '病历' : 'Patient record')}</EditableTextValue>}
        trailing={<>
          {editToolbar}
          {ganttRecord.id && <Link className="intake-link" to={productPath(`/add?patient=${encodeURIComponent(ganttRecord.id)}`)}>{locale === 'zh' ? '补充资料' : 'Add information'}</Link>}
        </>}/>
      <p className="record-context">{[ganttRecord.basicInfo?.tumorType, ganttRecord.basicInfo?.stage].filter(Boolean).join(' · ')}</p>
    </header>
    <ContentTabs label={locale === 'zh' ? '病历详情视图切换' : 'Record detail view switch'} value={viewMode}
      onChange={value => onViewModeChange(value as RecordViewMode)}
      items={(['dossier', 'table', 'gantt'] as const).map(id => ({ id, label: switchCopy[locale][id] }))}
      trailing={<Button isDisabled={isChartEditing || saveState.status === 'saving' || saveState.status === 'error' || exportState.isExporting} onPress={() => onExport('pdf')}>{locale === 'zh' ? '导出预览' : 'Export preview'}</Button>}>
      <div className="record-view" data-active-page={viewMode}>
        {viewMode === 'gantt' ? <TreatmentGanttView isEditable={isChartEditing} locale={locale} onCommitField={onCommitField} onCommitRange={onCommitRange} record={ganttRecord}/> :
        viewMode === 'table' ? <TimelineTable disabled={!isChartEditing} onCommitField={onCommitField} record={ganttRecord} theme={theme}/> : <>
          {shareState && onCreateShare && onCopyShareUrl && onRevokeShare && <RecordSharePanel
            locale={locale} onCopyCreatedUrl={onCopyShareUrl} onReload={onReloadShares}
            onCreateShare={onCreateShare} onRevokeShare={onRevokeShare}
            previewNotice={sharePreviewNotice} state={shareState}
          />}
          <RecordDossier clinicalAnalysisState={clinicalAnalysisState} exportError={exportState.error} exportFormat={exportState.format}
            isEditable={isChartEditing} isExportDisabled={isChartEditing || saveState.status === 'saving' || saveState.status === 'error'}
            hideActions hideHeading hideAnalysis linkableSections isExporting={exportState.isExporting} locale={locale}
            onCommitField={onCommitField} onCommitRange={onCommitRange} onClinicalAnalyze={demoRoute ? undefined : onClinicalAnalyze}
            onExport={onExport} record={ganttRecord} recordRef={recordRef}/>
        </>}
      </div>
    </ContentTabs>
  </>
}
