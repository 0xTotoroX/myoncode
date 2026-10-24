/**
 * [INPUT]: 共享 UI 控件、Lucide SVG；统计页读数/加载状态、主题和各指标展示模块。
 * [OUTPUT]: LabAnalyticsDashboard，组合加载/错误/空态、摘要、指标选择、趋势和监测。
 * [POS]: components/analytics 的统计页入口，临床计算留在 lib，页面状态与交互下沉到各职责模块。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md。
 */
import { Button, Card, Switch } from '@/design-system'
import './analytics.css'
import { Link } from 'react-router-dom'
import { AlertCircle, CheckCircle2, TrendingUp } from 'lucide-react'
import type { Theme } from '@/lib/theme'
import type { LabResult } from '@/types/patient'
import { SummaryCard } from './lab-analytics-controls'
import { LabIndicatorList } from './lab-indicator-list'
import { LabMonitorPanels } from './lab-monitor-panels'
import { LabTrendPanel } from './lab-trend-panel'
import { useLabAnalytics } from './use-lab-analytics'

type LabAnalyticsDashboardProps = {
  isLoading?: boolean
  labResults: LabResult[]
  loadError?: string | null
  onRetry?: () => void
  uploadHref?: string
  theme: Theme
}

export function LabAnalyticsDashboard({ isLoading = false, labResults, loadError = null, onRetry, uploadHref = '/app', theme }: LabAnalyticsDashboardProps) {
  const state = useLabAnalytics(labResults)
  const { abnormalCount, coveredCount, missingReferenceCount, riseAlerts, hasData, showStatusText, setShowStatusText } = state

  if (isLoading) return <p role="status">正在读取指标数据…</p>
  if (loadError) return <Card tone="peach"><p role="alert">{loadError}</p>{onRetry && <Button onPress={onRetry}>重试读取指标</Button>}</Card>
  return <div className="lab-workspace" data-testid="lab-analytics-dashboard">
    <div className="lab-summary-grid">
      <SummaryCard Icon={AlertCircle} label="最近一次异常指标" tone={abnormalCount > 0 ? 'alert' : 'safe'} value={`${abnormalCount} 项`}/>
      <SummaryCard Icon={TrendingUp} label="肿瘤标志物连续两次攀升 >20%" tone={riseAlerts.length > 0 ? 'alert' : 'safe'} value={`${riseAlerts.length} 项`}/>
      <SummaryCard Icon={CheckCircle2} label="覆盖指标 / 缺参考" tone="safe" value={`${coveredCount} / ${missingReferenceCount}`}/>
    </div>
    <div className="lab-status-toggle"><Switch isSelected={showStatusText} onChange={setShowStatusText}>显示状态文字</Switch></div>
    {!hasData ? <Card tone="plain">
      <h2>暂无已保存指标</h2><p>上传化验报告，复核并保存后查看指标变化。</p>
      <Link className="intake-link" to={uploadHref}>上传化验报告</Link>
    </Card> : <>
      <div className="lab-main"><LabIndicatorList {...state} theme={theme}/><LabTrendPanel {...state} theme={theme}/></div>
      <LabMonitorPanels {...state} theme={theme}/>
    </>}
    <p className="lab-disclaimer">仅作趋势提示：本页只基于已保存的指标读数提供复核线索，不提供诊断、疾病进展结论、用药或治疗建议。</p>
  </div>
}
