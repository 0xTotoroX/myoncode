/**
 * [INPUT]: 共享 UI 控件、Lucide SVG；分类、搜索、可见趋势指标和选择回调。
 * [OUTPUT]: LabIndicatorList：同源的桌面列表/窄屏选择框、可展开搜索和选择后的焦点返回。
 * [POS]: components/analytics 的指标选择展示层，保留完整名称、日期和单位。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md。
 */
import { useId, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import { Button, NativeInput, NativeSelect } from '@/design-system'
import { LAB_CATEGORY_LABELS } from '@/lib/labs/lab-dictionary'
import type { Theme } from '@/lib/theme'
import { categories } from './lab-analytics-controls'
import { formatValue, StatusLabel } from './lab-analytics-format'
import type { LabAnalyticsState } from './use-lab-analytics'

type Props = Pick<
  LabAnalyticsState,
  | 'activeCategory'
  | 'activeRows'
  | 'indicatorSearch'
  | 'visibleRows'
  | 'selectedRow'
  | 'showStatusText'
  | 'selectCategory'
  | 'selectIndicator'
  | 'setIndicatorSearch'
> & { theme: Theme }

export function LabIndicatorList({ activeCategory, activeRows, indicatorSearch, visibleRows, selectedRow, showStatusText, selectCategory, selectIndicator, setIndicatorSearch }: Props) {
  const [searchOpen, setSearchOpen] = useState(false)
  const browserId = useId()
  const searchInput = useRef<HTMLInputElement>(null)
  const searchToggle = useRef<HTMLButtonElement>(null)
  return <div className="lab-selection">
    <div aria-label="指标分类" className="pearl-actions lab-categories">
      {categories.map(category => <Button key={category} aria-pressed={activeCategory === category} onPress={() => selectCategory(category)}>{LAB_CATEGORY_LABELS[category]}</Button>)}
    </div>
    <div className="lab-compact-picker">
      <NativeSelect aria-label="当前指标" value={selectedRow?.itemCode ?? ''} disabled={!activeRows.length} onChange={event => selectIndicator(activeCategory, event.target.value)}>
        {!activeRows.length && <option value="">暂无指标</option>}
        {activeRows.map(row => <option key={row.itemCode} value={row.itemCode}>{row.itemName}</option>)}
      </NativeSelect>
      <Button kind="ghost" ref={searchToggle} aria-label={searchOpen ? '收起指标搜索' : '搜索指标'} aria-expanded={searchOpen} aria-controls={browserId} onPress={() => { setSearchOpen(!searchOpen); if (!searchOpen) requestAnimationFrame(() => searchInput.current?.focus()) }}>
        {searchOpen ? <X size={18}/> : <Search size={18}/>}
      </Button>
    </div>
    <div className="lab-indicator-browser" id={browserId} data-open={searchOpen}>
    <NativeInput ref={searchInput} aria-label="搜索指标名称" data-testid="lab-indicator-search" placeholder="搜索指标名称" value={indicatorSearch} onChange={event => setIndicatorSearch(event.target.value)} type="search"/>
    <div className="lab-indicators" aria-label="选择指标">
      {visibleRows.length ? visibleRows.map(row => <Button kind="ghost" key={`${row.category}:${row.itemCode}`}
        className="lab-indicator" aria-pressed={selectedRow?.itemCode === row.itemCode}
        data-lab-indicator-category={row.category} data-lab-indicator-code={row.itemCode}
        onPress={() => { selectIndicator(row.category, row.itemCode); setSearchOpen(false); if (searchToggle.current?.getClientRects().length) searchToggle.current.focus() }}>
        <span><strong>{row.itemName}</strong><span className="lab-indicator-meta">{row.latestDate ?? '缺日期'} · <StatusLabel compact={!showStatusText} status={row.status}/></span></span>
        <span className="lab-indicator-value">{formatValue(row.latestValue, row.unit)}</span>
      </Button>) : <p className="lab-empty">没有匹配的指标</p>}
    </div>
    </div>
  </div>
}
