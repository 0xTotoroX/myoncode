/**
 * [INPUT]: 病历治疗投影、原字段/日期回调、Pearl底面和编辑字段。
 * [OUTPUT]: 一份语义表格，宽工作区支持横向拖动/键盘时间轴，窄工作区变为可读阶段列表。
 * [POS]: 治疗投影展示；方案、日期、PFS和阶段资料来自原模型，不拥有保存或导出服务。
 * [PROTOCOL]: 职责变化时更新目录AGENTS.md。
 */
import { type KeyboardEvent, type PointerEvent, useRef, useState } from 'react'
import type { Locale } from '@/lib/locale'
import type { PatientFieldTarget, PatientRangeTarget, PatientRecord } from '@/types/patient'
import { Card } from '@/design-system'
import { EditableTextValue as EditableGanttText } from '@/components/record/record-dossier-sections'
import { buildTreatmentGanttProjection, type TreatmentGanttRow } from './treatment-gantt'
import '@/components/record/treatment.css'

type TreatmentGanttViewProps = {
  isEditable?: boolean
  locale: Locale
  onCommitField?: (target: PatientFieldTarget, value: string) => Promise<void> | void
  onCommitRange?: (target: PatientRangeTarget, value: string) => Promise<void> | void
  record: PatientRecord
  supplementNotes?: Record<string, string>
}

const copy = {
  en: {
    axisLabel: 'Draggable treatment timeline. Use left and right arrow keys to move.',
    emptyBody: 'Treatment lines will appear here after the record contains structured treatment data.',
    emptyTitle: 'No treatment lines yet',
    leftTitle: 'Time / Treatment plan',
    noBar: 'No duration bar generated',
    rightTitle: 'Supplemental info',
    supplementFallback: 'No additional findings recorded',
    title: 'Treatment Plan',
  },
  zh: {
    axisLabel: '可拖动或用左右方向键移动的治疗时间轴',
    emptyBody: '当病历包含结构化治疗数据后，治疗方案会在这里按时间展开。',
    emptyTitle: '暂无治疗线',
    leftTitle: '时间 / 治疗方案',
    noBar: '未生成时间条',
    rightTitle: '补充信息',
    supplementFallback: '未记录检测或疗效补充',
    title: '治疗方案',
  },
} satisfies Record<Locale, Record<string, string>>

function getSupplementText(row: TreatmentGanttRow, locale: Locale, supplementNotes?: Record<string, string>) {
  const override = supplementNotes?.[row.id]

  if (override) {
    return override
  }

  if (row.supplementParts.length > 0) {
    return row.supplementParts.map((part) => `${part.label}：${part.value}`).join('；')
  }

  return copy[locale].supplementFallback
}

export function TreatmentGanttView({
  isEditable = false,
  locale,
  onCommitField,
  onCommitRange,
  record,
  supplementNotes,
}: TreatmentGanttViewProps) {
  const text = copy[locale]
  const projection = buildTreatmentGanttProjection(record, locale)
  const scrollRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef({ pointerId: -1, startScroll: 0, startX: 0 })
  const [isDragging, setIsDragging] = useState(false)

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    const target = scrollRef.current

    if (!target) {
      return
    }

    dragRef.current = {
      pointerId: event.pointerId,
      startScroll: target.scrollLeft,
      startX: event.clientX,
    }
    setIsDragging(true)
    target.setPointerCapture(event.pointerId)
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const target = scrollRef.current

    if (!target || !isDragging || dragRef.current.pointerId !== event.pointerId) {
      return
    }

    event.preventDefault()
    target.scrollLeft = dragRef.current.startScroll - (event.clientX - dragRef.current.startX)
  }

  function stopDragging(event: PointerEvent<HTMLDivElement>) {
    const target = scrollRef.current

    if (!target || dragRef.current.pointerId !== event.pointerId) {
      return
    }

    setIsDragging(false)

    if (target.hasPointerCapture(event.pointerId)) {
      target.releasePointerCapture(event.pointerId)
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const target = scrollRef.current
    const moves: Record<string, number> = {
      ArrowLeft: -220,
      ArrowRight: 220,
      End: target?.scrollWidth ?? 0,
      Home: -(target?.scrollWidth ?? 0),
    }

    if (!target || !(event.key in moves)) {
      return
    }

    event.preventDefault()
    target.scrollBy({ behavior: 'smooth', left: moves[event.key] })
  }

  return <Card tone="reading" className="treatment-gantt">
    {projection.rows.length === 0 ? <p>{text.emptyTitle}</p> :
      <div className="treatment-gantt-scroll" data-testid="treatment-gantt-scroll" tabIndex={0}
        aria-label={text.axisLabel} ref={scrollRef} onKeyDown={handleKeyDown}
        onPointerDown={event => {
          if ((event.target as Element).closest('[contenteditable], button, a')) return
          handlePointerDown(event)
        }} onPointerMove={handlePointerMove} onPointerUp={stopDragging} onPointerCancel={stopDragging}>
        <table className="treatment-gantt-table">
          <caption className="sr-only">{text.title}</caption>
          <thead><tr>
            <th className="gantt-plan" scope="col">{text.leftTitle}</th>
            <th className="gantt-chart-cell" scope="col"><span className="sr-only">{locale === 'zh' ? '时间轴' : 'Timeline'}</span>
              <div className="gantt-axis" style={{ width: projection.canvasWidth }}>
                {projection.axisTicks.map(tick => <span className="gantt-tick" key={tick.label} style={{ left: `${tick.leftPercent}%` }}>{tick.label}</span>)}
              </div>
            </th><th scope="col">{text.rightTitle}</th>
          </tr></thead>
          <tbody>{projection.rows.map(row => <tr key={row.id} data-gantt-row-state={row.status}>
            <td className="gantt-plan">
              <strong>{row.marker === 'BL' ? (locale === 'zh' ? '初发诊断' : 'Initial diagnosis') : row.marker}</strong>
              <div className="gantt-date">
                <EditableGanttText ariaLabel={`编辑${row.marker}时间段`} isEditable={isEditable} onCommitRange={onCommitRange} rangeTarget={row.rangeTarget}>{row.rangeLabel}</EditableGanttText>
                <span>{row.pfsLabel}</span>
              </div>
              <p><EditableGanttText ariaLabel={`编辑${row.marker}方案`} isEditable={isEditable} onCommitField={onCommitField} target={row.planTarget}>{row.plan}</EditableGanttText></p>
            </td>
            <td className="gantt-chart-cell"><div className="gantt-track" style={{ width: projection.canvasWidth }}>
              {projection.events.map(event => <i aria-hidden="true" className="gantt-event" key={`${event.label}:${event.leftPercent}`} style={{ left: `${event.leftPercent}%` }}/>) }
              {row.gap && <i aria-hidden="true" className="gantt-gap" style={{ left: `${row.gap.leftPercent}%`, width: `${row.gap.widthPercent}%` }}/>}
              {row.bar ? <i className="gantt-bar" data-testid="treatment-gantt-bar" data-current={row.isCurrent} data-baseline={row.isBaseline} style={{ left: `${row.bar.leftPercent}%`, width: `${row.bar.widthPercent}%` }}>{row.marker}</i> : <span className="gantt-empty-date">{text.noBar}</span>}
              {row.continueFromPercent !== null && <i aria-hidden="true" className="gantt-gap" style={{ left: `${row.continueFromPercent}%`, right: 0 }}/>}
            </div></td>
            <td className="gantt-evidence"><EditableGanttText ariaLabel={`编辑${row.marker}补充资料`} isEditable={isEditable} onCommitField={onCommitField} target={row.supplementParts.length === 1 && !supplementNotes?.[row.id] ? row.supplementParts[0].target : undefined}>{getSupplementText(row, locale, supplementNotes)}</EditableGanttText></td>
          </tr>)}</tbody>
        </table>
      </div>}
  </Card>
}
