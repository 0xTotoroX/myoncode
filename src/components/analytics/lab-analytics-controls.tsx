/**
 * [INPUT]: 依赖 lucide-react 图标类型、lab-results 的 TumorMarkerRiseAlert、patient 的 LabResultCategory、lab-analytics-format 的数值格式化与 cn 类名合并工具。
 * [OUTPUT]: 对外提供统计页常量、SummaryCard 与 formatAlertWindow。
 * [POS]: components/analytics 的小型展示部件层，集中摘要卡、可读操作提示和固定常量，保持主界面只负责状态编排。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import type { LucideIcon } from 'lucide-react'
import { Card } from '@/design-system'

import type { TumorMarkerRiseAlert } from '@/lib/labs/lab-results'
import { cn } from '@/lib/utils'
import type { LabResultCategory } from '@/types/patient'

import { formatValue } from './lab-analytics-format'

export const categories: LabResultCategory[] = ['blood-routine', 'blood-biochemistry', 'tumor-marker']

export const defaultItemByCategory: Record<LabResultCategory, string> = {
  'blood-biochemistry': 'alt',
  'blood-routine': 'wbc',
  'tumor-marker': 'ca15_3',
}

export const defaultChartPointLimit = 12
export const chartDragThreshold = 6
export const scrollAreaClass = '[scrollbar-color:var(--accent)_color-mix(in_srgb,var(--text)_8%,transparent)] [scrollbar-width:thin]'
export const monitorRowClass = 'cursor-pointer transition-colors hover:bg-[color-mix(in_srgb,var(--accent)_8%,transparent)] focus-visible:bg-[color-mix(in_srgb,var(--accent)_8%,transparent)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)]'

export type HighlightedRiseWindow = {
  dates: string[]
  itemCode: string
}

export function SummaryCard({ Icon, label, tone, value }: { Icon: LucideIcon; label: string; tone?: 'alert' | 'safe'; value: string }) {
  return (
    <Card tone={tone === 'alert' ? 'peach' : 'blue'} className="lab-summary">
      <div className="flex items-start gap-2 text-sm font-semibold leading-6 text-[var(--muted)]">
        <Icon aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={2} />
        <span>{label}</span>
      </div>
      <div className={cn('mt-3 text-3xl font-semibold tabular-nums', tone === 'safe' ? 'text-[var(--text)]' : 'text-[var(--danger)]')}>
        {value}
      </div>
    </Card>
  )
}

export function formatAlertWindow(alert: TumorMarkerRiseAlert) {
  return alert.points.map((point) => formatValue(point.value, point.unit)).join(' → ')
}
