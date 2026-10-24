/**
 * [INPUT]: 共享 UI 控件；依赖 @/lib/clinical-analysis 的 ClinicalAnalysisResult，依赖 @/lib/locale 的 Locale。
 * [OUTPUT]: 对外提供 ClinicalAnalysisPanel 组件，以平面章节渲染 AI 辅助分析入口、加载态、失败态、结果分区与非诊断免责声明。
 * [POS]: components/record 的 AI 分析展示层，由 record-page.view 注入状态和动作，不直接调用 LLM 或读取 Supabase；保留真实能力边界但不使用认证式 AI 装饰。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { Button } from '@/design-system'
import type { ClinicalAnalysisResult } from '@/lib/clinical-analysis'
import type { Locale } from '@/lib/locale'

export type ClinicalAnalysisPanelState = {
  error: string | null
  isLoading: boolean
  result: ClinicalAnalysisResult | null
}

function AnalysisBlock({ items, title }: { items: string[]; title: string }) {
  if (!items.length) return null
  return <section><h4>{title}</h4><ul>{items.map((item, index) => <li key={index}>{item}</li>)}</ul></section>
}

export function ClinicalAnalysisPanel({
  disabled,
  locale,
  onAnalyze,
  state,
}: {
  disabled?: boolean
  locale: Locale
  onAnalyze?: () => void
  state: ClinicalAnalysisPanelState
}) {
  const copy =
    locale === 'zh'
      ? {
          action: '生成辅助分析',
          attention: '复核关注点',
          disclaimerFallback:
            '仅作病历整理和随访沟通参考，不构成诊断、疾病进展判断、用药建议或治疗指令。',
          followUp: '就诊前可补充问题',
          lab: '指标趋势摘要',
          loading: '分析中...',
          title: 'AI 辅助分析',
          treatment: '治疗线摘要',
          unavailable:
            'Demo 显示静态示例分析，不调用真实 LLM；请在自己的病历中生成实时分析。',
        }
      : {
          action: 'Generate analysis',
          attention: 'Review focus',
          disclaimerFallback:
            'For record organization and follow-up communication only. Not diagnosis or treatment advice.',
          followUp: 'Questions to prepare',
          lab: 'Lab trend summary',
          loading: 'Analyzing...',
          title: 'AI assisted analysis',
          treatment: 'Treatment summary',
          unavailable:
            'Demo shows a static sample and does not call the live LLM. Generate live analysis from your own record.',
        }
  const result = state.result

  return <section className="analysis-panel">
    <h3>{copy.title}</h3>
    {onAnalyze && <Button tint="#879D96" isDisabled={disabled || state.isLoading} onPress={onAnalyze} data-html2canvas-ignore>{state.isLoading ? copy.loading : copy.action}</Button>}
    {state.error && <p className="error-banner" role="alert">{state.error}</p>}
    {result && <>
      <AnalysisBlock items={result.treatmentSummary} title={copy.treatment}/>
      <AnalysisBlock items={result.labTrendSummary} title={copy.lab}/>
      <AnalysisBlock items={result.attentionPoints} title={copy.attention}/>
      <AnalysisBlock items={result.followUpQuestions} title={copy.followUp}/>
    </>}
    <p className="analysis-disclaimer">{result?.disclaimer ?? copy.disclaimerFallback}</p>
  </section>
}
