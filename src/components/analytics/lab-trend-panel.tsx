/**
 * [INPUT]: 共享 UI 控件、Lucide SVG；选中指标、图表范围/日期状态、主题及选择回调。
 * [OUTPUT]: LabTrendPanel：按需展开设置、可拖动 SVG 与保留行列语义的等价读数表；单元格按钮承接操作。
 * [POS]: components/analytics 的趋势展示层，图表交互和 SVG 导出通过独立边界实现。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md。
 */
import { Button, NativeSelect, Card, SegmentedControl, Disclosure, Switch } from '@/design-system'
import { Download } from 'lucide-react'
import type { Theme } from '@/lib/theme'
import { cn } from '@/lib/utils'
import { monitorRowClass, scrollAreaClass } from './lab-analytics-controls'
import { formatValue, StatusLabel } from './lab-analytics-format'
import { exportLabChart } from './lab-chart-export'
import { LabTrendChart, timeLabelDisplayOptions } from './lab-trend-chart'
import type { LabAnalyticsState } from './use-lab-analytics'
import { useLabChartNavigation } from './use-lab-chart-navigation'

type Props = Pick<
  LabAnalyticsState,
  | 'chartScrollRef'
  | 'selectedRow'
  | 'showStatusText'
  | 'setShowStatusText'
  | 'timeLabelDisplay'
  | 'setTimeLabelDisplay'
  | 'setSelectedPointLimit'
  | 'effectivePointLimit'
  | 'latestSeriesYear'
  | 'latestYearPointLimit'
  | 'maxPointLimit'
  | 'highlightedRiseDates'
  | 'visibleSeriesPoints'
  | 'selectedPointDate'
  | 'setSelectedPointDate'
> & { theme: Theme }

export function LabTrendPanel(state: Props) {
  const {
    chartScrollRef, selectedRow, showStatusText, timeLabelDisplay, setTimeLabelDisplay,
    setSelectedPointLimit, effectivePointLimit, latestSeriesYear, latestYearPointLimit,
    maxPointLimit, highlightedRiseDates, visibleSeriesPoints, selectedPointDate,
  } = state
  const {
    chartTableRef, isChartDragging, selectChartPoint,
    handleChartPointerDown, handleChartPointerMove, stopChartDragging,
    shouldSuppressChartPointSelect, handleChartKeyDown,
  } = useLabChartNavigation(state)
  const statusControl = <Switch isSelected={showStatusText} onChange={state.setShowStatusText}>显示状态文字</Switch>

  return (
    <Card tone="reading" className="lab-trend">
      {selectedRow ? (
        <>
          <div className="mb-4 flex shrink-0 flex-col gap-3">
            <div>
              <h2 className="font-[var(--font-sans)] text-2xl font-black tracking-normal">{selectedRow.itemName}</h2>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-sm font-semibold text-[var(--muted)]">
                <span className="inline-flex items-center gap-1">
                  最新值
                  {formatValue(selectedRow.latestValue, selectedRow.unit)}
                </span>
                <span>·</span>
                <StatusLabel compact={!showStatusText} status={selectedRow.status} />
                <span>· 参考 {selectedRow.referenceRangeLabel}</span>
              </div>
            </div>
            <div className="lab-trend-toolbar">
              <Disclosure className="lab-trend-settings" summary="显示与时间范围">
              <div className="lab-trend-controls">
              <SegmentedControl label="选择时间点显示方式" value={timeLabelDisplay} onChange={value => setTimeLabelDisplay(value as typeof timeLabelDisplay)} items={timeLabelDisplayOptions.map(option => ({ id: option.value, label: option.label }))}/>
              <label className="lab-range-select"><span>最近</span><NativeSelect aria-label="选择趋势数据范围" value={effectivePointLimit} onChange={event => setSelectedPointLimit(Number(event.target.value))}>
                {Array.from({ length: maxPointLimit }, (_, index) => index + 1).map(option => <option key={option} value={option}>{option} 次</option>)}
              </NativeSelect></label>
              <Button isDisabled={!latestSeriesYear} onPress={() => setSelectedPointLimit(latestYearPointLimit)}>{latestSeriesYear ? `${latestSeriesYear} 年` : '无日期'}</Button>
              <Button onPress={() => setSelectedPointLimit(maxPointLimit)}>全部</Button>
              {statusControl}
              </div>
              </Disclosure>
              <Button kind="ghost" className="lab-chart-export" aria-label="导出图表" isDisabled={visibleSeriesPoints.length < 2} onPress={() => exportLabChart(chartScrollRef.current?.querySelector<SVGSVGElement>('svg[aria-label="选中指标趋势折线图"]'), selectedRow.itemName)}><Download size={16} aria-hidden="true"/>导出</Button>
            </div>
          </div>
          <div className="relative shrink-0">
            <div
              aria-label="趋势图可横向滑动"
              className={cn(
                'min-h-[328px] w-full max-w-full overflow-x-auto overflow-y-hidden pb-2 outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)]',
                'select-none [touch-action:pan-y]',
                isChartDragging ? 'cursor-grabbing' : 'cursor-grab',
                scrollAreaClass,
              )}
              data-testid="lab-trend-chart-scroll"
              onKeyDown={handleChartKeyDown}
              onPointerCancel={stopChartDragging}
              onPointerDown={handleChartPointerDown}
              onPointerMove={handleChartPointerMove}
              onPointerUp={stopChartDragging}
              ref={chartScrollRef}
              tabIndex={0}
            >
              <LabTrendChart
                highlightedDates={highlightedRiseDates}
                onSelectDate={(date) => selectChartPoint(date, { scrollTable: true })}
                points={visibleSeriesPoints}
                selectedDate={selectedPointDate}
                shouldSuppressSelect={shouldSuppressChartPointSelect}
                timeLabelDisplay={timeLabelDisplay}
              />
            </div>

          </div>
          <div className={cn('lab-trend-table', scrollAreaClass)} ref={chartTableRef}>
            <table className="min-w-full border-collapse text-left text-sm" data-testid="lab-chart-equivalent-table">
              <thead className="sticky top-0 z-10 bg-[var(--surface-content)] text-sm font-semibold text-[var(--muted)]">
                <tr className="border-b border-[var(--border)]">
                  <th className="py-2 pr-3">日期</th>
                  <th className="py-2 pr-3">数值</th>
                  <th className="py-2 pr-3">参考范围</th>
                  <th className="py-2 pr-3">状态</th>
                </tr>
              </thead>
              <tbody>
                {visibleSeriesPoints.map((point) => (
                  <tr
                    className={cn('border-b border-[var(--border)]', monitorRowClass, selectedPointDate === point.date ? 'bg-[color-mix(in_srgb,var(--accent)_10%,transparent)]' : null)}
                    key={`${point.date}-${point.value}`}
                    data-chart-row-date={point.date}
                    onClick={(event) => { if (!(event.target as HTMLElement).closest('button')) selectChartPoint(point.date, { scrollChart: true }) }}
                  >
                    <td className="pr-3"><button type="button" className="lab-table-action" aria-label={`定位到 ${point.date} 的趋势点`} aria-pressed={selectedPointDate === point.date} onClick={() => selectChartPoint(point.date, { scrollChart: true })}>{point.date}</button></td>
                    <td className="py-2 pr-3">
                      {formatValue(point.value, point.unit)}
                    </td>
                    <td className="py-2 pr-3">{point.referenceRangeLabel}</td>
                    <td className="py-2 pr-3"><StatusLabel compact={!showStatusText} status={point.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <>
          <Disclosure summary="显示设置">{statusControl}</Disclosure>
          <div className="flex min-h-[240px] items-center justify-center text-sm text-[var(--muted)]">该分类暂无已保存读数</div>
        </>
      )}
    </Card>
  )
}
