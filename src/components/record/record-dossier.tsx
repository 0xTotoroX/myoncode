/**
 * [INPUT]: Pearl阅读底面、病历派生、字段/范围提交及固定导出快照。
 * [OUTPUT]: RecordDossier、RecordUnavailableDossier；完整概要、分阶段检测、指标、备注和可选分析。
 * [POS]: 连续阅读与纸张共用内容组件；编辑队列和服务仍由路由负责。
 * [PROTOCOL]: 接口或职责变化时同步本头部和目录AGENTS.md。
 */
import { useEffect, useId, type RefObject } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Button, Card } from '@/design-system'
import { useProductPath } from '@/lib/demo-session'
import type { Locale } from '@/lib/locale'
import type { PatientFieldTarget, PatientRangeTarget, PatientRecord } from '@/types/patient'
import { ClinicalAnalysisPanel, type ClinicalAnalysisPanelState } from './ClinicalAnalysisPanel'
import { getRecordSummaryMetrics, getRecordTimelineEntries } from './record-derived'
import { LabTrendsTable } from './LabTrendsTable'
import { getTimelineEntries, labels, summaryMetrics } from './record-copy'
import type { ExportFormat } from './types'
import { EditableTextValue, SummaryGrid, TimelineNode } from './record-dossier-sections'
import './reading.css'

export function RecordDossier({ clinicalAnalysisState, exportError, exportFormat, isEditable, isExportDisabled,
  isExporting, locale, onCommitField, onCommitRange, onClinicalAnalyze, onExport, record, recordRef,
  hideActions = false, hideHeading = false, hideAnalysis = false, linkableSections = false,
}: {
  clinicalAnalysisState: ClinicalAnalysisPanelState
  exportError: string | null
  exportFormat: ExportFormat | null
  isEditable: boolean
  isExportDisabled: boolean
  isExporting: boolean
  locale: Locale
  onCommitField?: (target: PatientFieldTarget, value: string) => Promise<void> | void
  onCommitRange?: (target: PatientRangeTarget, value: string) => Promise<void> | void
  onClinicalAnalyze?: () => void
  onExport: (format: ExportFormat) => void
  record?: PatientRecord
  recordRef: RefObject<HTMLDivElement>
  hideActions?: boolean
  hideHeading?: boolean
  hideAnalysis?: boolean
  linkableSections?: boolean
}) {
  const productPath = useProductPath()
  const text = labels[locale]
  const instanceId = useId()
  const prefix = linkableSections ? 'record' : instanceId
  const { hash } = useLocation()
  useEffect(() => {
    if (!linkableSections || !hash.startsWith('#record-')) return
    const target = document.getElementById(hash.slice(1))
    if (target && recordRef.current?.contains(target)) {
      target.focus({ preventScroll: true })
      target.scrollIntoView({ block: 'start' })
    }
  }, [hash, linkableSections, record?.id, recordRef])
  const sectionId = (section: string) => `${prefix}-${section}`
  const entries = record ? getRecordTimelineEntries(record, locale) : getTimelineEntries(locale)
  const metrics = record ? getRecordSummaryMetrics(record, locale) : summaryMetrics[locale]
  const hasLabs = Boolean(record?.labResults?.length)
  const showAnalysis = !hideAnalysis && Boolean(clinicalAnalysisState.result || onClinicalAnalyze || clinicalAnalysisState.error)
  const clinicalNotes = record?.clinicalNotes || (locale === 'zh' ? '未填写' : 'Not recorded')
  const patientSummary = [record?.basicInfo?.name, record?.basicInfo?.tumorType, record?.basicInfo?.stage].filter(Boolean).join(' · ')
  return <div className="record-document" ref={recordRef}>
    <Card tone="reading" className="record-reading">
      {!hideHeading && <header className="record-document-header">
        <div><h1>{text.pageTitle}</h1>{patientSummary && <p>{patientSummary}</p>}</div>
        {!hideActions && <div data-html2canvas-ignore>
          <div className="record-actions">
            <Button isDisabled={isExportDisabled || isExporting} onPress={() => onExport('pdf')}>{isExporting && exportFormat === 'pdf' ? text.exportPdfLoading : text.exportPdf}</Button>
            <Button isDisabled={isExportDisabled || isExporting} onPress={() => onExport('png')}>{isExporting && exportFormat === 'png' ? text.exportPngLoading : text.exportPng}</Button>
            <Link to={productPath(record?.id ? `/add?patient=${encodeURIComponent(record.id)}` : '/add')}>{text.back}</Link>
          </div>
          {exportError && <p role="alert">{exportError}</p>}
        </div>}
      </header>}
      <nav aria-label={locale === 'zh' ? '病历章节' : 'Record sections'} className="record-sections" data-html2canvas-ignore>
        {[
          ['summary', locale === 'zh' ? '概要' : 'Overview'], ['timeline', text.timeline],
          ...(hasLabs ? [['labs', locale === 'zh' ? '化验指标' : 'Lab results']] : []),
          ...(showAnalysis ? [['analysis', locale === 'zh' ? '辅助分析' : 'Analysis']] : []), ['notes', text.clinicalNotes],
        ].map(([section, title]) => <a href={`#${sectionId(section)}`} key={section}>{title}</a>)}
      </nav>
      <section aria-label={locale === 'zh' ? '病历概要' : 'Record overview'} className="record-section" id={sectionId('summary')}>
        <SummaryGrid isEditable={isEditable} metrics={metrics} onCommitField={onCommitField}/>
      </section>
      <section className="record-section" id={sectionId('timeline')}>
        <div className="record-section-heading"><h2>{text.timeline}</h2>
          {entries.length > 1 && <label className="record-stage-picker" data-html2canvas-ignore>
            {locale === 'zh' ? '跳至阶段' : 'Jump to stage'}
            <select aria-label={locale === 'zh' ? '跳至治疗阶段' : 'Jump to treatment stage'} defaultValue="" onChange={event => {
              document.getElementById(event.currentTarget.value)?.scrollIntoView({ block: 'start' }); event.currentTarget.value = ''
            }}>
              <option disabled value="">{locale === 'zh' ? '选择治疗阶段' : 'Choose a stage'}</option>
              {entries.map(entry => <option key={entry.index} value={sectionId(`stage-${entry.index}`)}>{entry.subtitle} · {entry.railDate ?? entry.timeframe}</option>)}
            </select>
          </label>}
        </div>
        {entries.map(entry => <div className="record-section" id={sectionId(`stage-${entry.index}`)} tabIndex={-1} data-export-block data-export-timeline key={entry.index}>
          <TimelineNode entry={entry} isEditable={isEditable} onCommitField={onCommitField} onCommitRange={onCommitRange}/>
        </div>)}
      </section>
      {hasLabs && record && <div className="record-section" id={sectionId('labs')} tabIndex={-1}><LabTrendsTable locale={locale} record={record}/></div>}
      {showAnalysis && <div className="record-section" id={sectionId('analysis')}><ClinicalAnalysisPanel disabled={!record} locale={locale} onAnalyze={record ? onClinicalAnalyze : undefined} state={clinicalAnalysisState}/></div>}
      <section className="record-section" id={sectionId('notes')}><h2>{text.clinicalNotes}</h2>
        <p className="record-prose"><EditableTextValue ariaLabel={locale === 'zh' ? '编辑临床备注' : 'Edit clinical notes'} isEditable={isEditable} onCommitField={onCommitField} target={record ? { field: 'clinicalNotes', section: 'record' } : undefined}>{clinicalNotes}</EditableTextValue></p>
      </section>
    </Card>
  </div>
}

export function RecordUnavailableDossier({ locale, message, isLoading = false, onRetry }: {
  locale: Locale; message: string; isLoading?: boolean; onRetry?: () => void
}) {
  const productPath = useProductPath()
  return <section className="py-8">
    <h1 className="text-3xl font-semibold">{locale === 'zh' ? '病历' : 'Patient record'}</h1>
    <p role={isLoading ? 'status' : 'alert'} className="my-6">{message}</p>
    <div className="record-actions">
      {!isLoading && onRetry && <Button onPress={onRetry}>{locale === 'zh' ? '重试读取病历' : 'Retry loading record'}</Button>}
      <Link to={productPath('/patients')}>{locale === 'zh' ? '全部病历' : 'All records'}</Link>
    </div>
  </section>
}
