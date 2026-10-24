/**
 * [INPUT]: 共享 UI 控件、Lucide SVG；分类、搜索、可见趋势指标和选择回调。
 * [OUTPUT]: LabIndicatorList：分类导航、可访问搜索与最新读数选择。
 * [POS]: components/analytics 的指标选择展示层，保留完整名称、日期和单位。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md。
 */
import { Button, NativeInput } from '@/design-system'
import { LAB_CATEGORY_LABELS } from '@/lib/labs/lab-dictionary'
import type { Theme } from '@/lib/theme'
import { categories } from './lab-analytics-controls'
import { formatValue, StatusLabel } from './lab-analytics-format'
import type { LabAnalyticsState } from './use-lab-analytics'

type Props = Pick<
  LabAnalyticsState,
  | 'activeCategory'
  | 'indicatorSearch'
  | 'visibleRows'
  | 'selectedRow'
  | 'showStatusText'
  | 'selectCategory'
  | 'selectIndicator'
  | 'setIndicatorSearch'
> & { theme: Theme }

export function LabIndicatorList({ activeCategory, indicatorSearch, visibleRows, selectedRow, showStatusText, selectCategory, selectIndicator, setIndicatorSearch }: Props) {
  return <div className="lab-selection">
    <div aria-label="指标分类" className="pearl-actions lab-categories">
      {categories.map(category => <Button key={category} aria-pressed={activeCategory === category} onPress={() => selectCategory(category)}>{LAB_CATEGORY_LABELS[category]}</Button>)}
    </div>
    <NativeInput aria-label="搜索指标名称" data-testid="lab-indicator-search" placeholder="搜索指标名称" value={indicatorSearch} onChange={event => setIndicatorSearch(event.target.value)} type="search"/>
    <div className="lab-indicators" aria-label="选择指标">
      {visibleRows.length ? visibleRows.map(row => <Button kind="ghost" key={`${row.category}:${row.itemCode}`}
        className="lab-indicator" aria-pressed={selectedRow?.itemCode === row.itemCode}
        data-lab-indicator-category={row.category} data-lab-indicator-code={row.itemCode}
        onPress={() => selectIndicator(row.category, row.itemCode)}>
        <span><strong>{row.itemName}</strong><span className="lab-indicator-meta">{row.latestDate ?? '缺日期'} · <StatusLabel compact={!showStatusText} status={row.status}/></span></span>
        <span className="lab-indicator-value">{formatValue(row.latestValue, row.unit)}</span>
      </Button>) : <p className="lab-empty">没有匹配的指标</p>}
    </div>
  </div>
}
