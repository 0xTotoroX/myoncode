/**
 * [INPUT]: 已保存病历、阶段选择、原字段/日期提交与Pearl组件。
 * [OUTPUT]: 治疗阶段浏览和时间轴，共用原病历保存队列，不产生第二份治疗数据。
 * [POS]: 治疗目的地的展示内容；初发和各治疗线的检测始终绑定所属阶段。
 * [PROTOCOL]: 接口或职责变化时同步目录AGENTS.md。
 */
import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useProductPath } from '@/lib/demo-session'
import { Card, ContentTabs } from '@/design-system'
import type { Locale } from '@/lib/locale'
import type { PatientFieldTarget, PatientRangeTarget, PatientRecord } from '@/types/patient'
import { getRecordTimelineEntries } from './record-derived'
import { TimelineNode } from './record-dossier-sections'
import { TreatmentGanttView } from '@/components/timeline/TreatmentGanttView'
import './treatment.css'

export function TreatmentWorkspace({ record, locale, isEditable, onCommitField, onCommitRange }: {
  record: PatientRecord
  locale: Locale
  isEditable: boolean
  onCommitField: (target: PatientFieldTarget, value: string) => Promise<void> | void
  onCommitRange: (target: PatientRangeTarget, value: string) => Promise<void> | void
}) {
  const { hash } = useLocation()
  const productPath = useProductPath()
  const [view, setView] = useState('stages')
  const [selection, setSelection] = useState({ hash, stage: '' })
  const entries = getRecordTimelineEntries(record, locale)
  const hashStage = hash === '#baseline' ? 'BL' : hash.replace('#line-', 'L')
  const requested = selection.hash === hash && selection.stage ? selection.stage : hashStage
  const selected = entries.find(entry => entry.index === requested) ?? entries[entries.length - 1]
  return <ContentTabs label={locale === 'zh' ? '治疗视图' : 'Treatment view'} value={view} onChange={setView}
    items={[{ id: 'stages', label: locale === 'zh' ? '阶段资料' : 'Stage details' }, { id: 'timeline', label: locale === 'zh' ? '时间轴' : 'Timeline' }]}>
    {view === 'timeline' ? <TreatmentGanttView record={record} locale={locale} isEditable={isEditable} onCommitField={onCommitField} onCommitRange={onCommitRange}/> :
      <div className="treatment-workspace">
        <ContentTabs label={locale === 'zh' ? '治疗阶段' : 'Treatment stage'} value={selected.index}
          onChange={stage => setSelection({ hash, stage })}
          items={entries.map(entry => ({ id: entry.index, label: entry.subtitle }))}>
          <Card tone="reading" className="record-reading treatment-detail" key={selected.index}>
            <TimelineNode entry={selected} isEditable={isEditable} onCommitField={onCommitField} onCommitRange={onCommitRange}/>
            {record.id && <Link className="intake-link" to={productPath(`/record/${encodeURIComponent(record.id)}#record-stage-${selected.index}`)}>{locale === 'zh' ? '在病历中查看此阶段' : 'View this stage in the record'}</Link>}
          </Card>
        </ContentTabs>
      </div>}
  </ContentTabs>
}
