/**
 * [INPUT]: React、病历字段与时间范围目标、record 展示派生类型。
 * [OUTPUT]: EditableTextValue、SummaryGrid、TimelineNode。
 * [POS]: 病历正文的可编辑字段、概要和治疗分区；保留字段提交与导出块，不持有路由或服务状态。
 * [PROTOCOL]: 职责或接口变化时更新本头部与所属 AGENTS.md。
 */
import { useRef } from 'react'
import type { PatientFieldTarget, PatientRangeTarget } from '@/types/patient'
import type { EvidenceCard, Metric, TimelineEntry } from './types'

export function EditableTextValue({
  ariaLabel,
  children,
  className = '',
  isEditable,
  onCommitField,
  onCommitRange,
  rangeTarget,
  target,
}: {
  ariaLabel: string
  children: string
  className?: string
  isEditable: boolean
  onCommitField?: (target: PatientFieldTarget, value: string) => Promise<void> | void
  onCommitRange?: (target: PatientRangeTarget, value: string) => Promise<void> | void
  rangeTarget?: PatientRangeTarget
  target?: PatientFieldTarget
}) {
  const skipCommitRef = useRef(false)
  const canEdit = isEditable && ((target && onCommitField) || (rangeTarget && onCommitRange))

  if (!canEdit) {
    return <span className={`min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere] ${className}`}>{children}</span>
  }

  function commit(value: string) {
    const normalized = value.trim()

    if (normalized === children.trim()) {
      return
    }

    if (target && onCommitField) {
      void onCommitField(target, normalized)
      return
    }

    if (rangeTarget && onCommitRange) {
      void onCommitRange(rangeTarget, normalized)
    }
  }

  return (
    <span
      aria-label={ariaLabel}
      className={[
        className,
        'record-editable',
      ].filter(Boolean).join(' ')}
      contentEditable
      onBlur={(event) => {
        if (skipCommitRef.current) {
          skipCommitRef.current = false
          return
        }

        commit(event.currentTarget.textContent ?? '')
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          skipCommitRef.current = true
          event.currentTarget.textContent = children
          event.currentTarget.blur()
          return
        }

        if (event.key === 'Enter' && !event.shiftKey) {
          event.preventDefault()
          event.currentTarget.blur()
        }
      }}
      role="textbox"
      suppressContentEditableWarning
    >
      {children}
    </span>
  )
}

export function SummaryGrid({ isEditable, metrics, onCommitField }: {
  isEditable: boolean
  metrics: Metric[]
  onCommitField?: (target: PatientFieldTarget, value: string) => Promise<void> | void
}) {
  return <dl className="record-summary" data-export-summary>
    {metrics.map(metric => <div data-export-block key={metric.label}>
      <dt>{metric.label}</dt>
      <dd><EditableTextValue ariaLabel={`编辑${metric.label}`} isEditable={isEditable} onCommitField={onCommitField} target={metric.target}>{metric.value}</EditableTextValue></dd>
    </div>)}
  </dl>
}

function EvidenceCardView({ card, isEditable, onCommitField }: {
  card: EvidenceCard
  isEditable: boolean
  onCommitField?: (target: PatientFieldTarget, value: string) => Promise<void> | void
}) {
  return <dl className="record-evidence" aria-label={card.title}>
    {card.items.map((item, index) => <div key={`${item.label}:${index}`} data-export-block>
      <dt>{item.label || card.title}</dt>
      <dd><EditableTextValue ariaLabel={`编辑${item.label || card.title}`} isEditable={isEditable} onCommitField={onCommitField} target={item.target}>{item.value}</EditableTextValue></dd>
    </div>)}
  </dl>
}

export function TimelineNode({ entry, isEditable, onCommitField, onCommitRange }: {
  entry: TimelineEntry
  isEditable: boolean
  onCommitField?: (target: PatientFieldTarget, value: string) => Promise<void> | void
  onCommitRange?: (target: PatientRangeTarget, value: string) => Promise<void> | void
}) {
  return <article className="record-stage">
    <header className="record-stage-header">
      <h3>{entry.subtitle || entry.title}</h3>
      <span className="record-stage-date" data-timeline-rail-date={entry.railDate ?? entry.timeframe}>
        <EditableTextValue ariaLabel={`编辑${entry.index}时间`} isEditable={isEditable} onCommitRange={onCommitRange} rangeTarget={entry.timeframeTarget}>{entry.timeframe}</EditableTextValue>
      </span>
      {entry.railMeta && <span className="record-stage-duration">{entry.railMeta}</span>}
    </header>
    <h4 className="record-regimen"><EditableTextValue ariaLabel={`编辑${entry.index}治疗方案`} isEditable={isEditable} onCommitField={onCommitField} target={entry.treatmentTarget}>{entry.treatment}</EditableTextValue></h4>
    {entry.body.map((paragraph, index) => <p className="record-prose" key={index}>{paragraph}</p>)}
    {entry.meta.length > 0 && <SummaryGrid isEditable={isEditable} metrics={entry.meta} onCommitField={onCommitField}/>}
    {entry.cards.map((card, index) => <EvidenceCardView card={card} key={index} isEditable={isEditable} onCommitField={onCommitField}/>)}
    {entry.highlight && <aside className="record-highlight"><h4>{entry.highlight.title}</h4><p className="record-prose">{entry.highlight.body}</p></aside>}
    {entry.footMetrics && <SummaryGrid isEditable={isEditable} metrics={entry.footMetrics} onCommitField={onCommitField}/>}
  </article>
}
