/** [INPUT]: 已有分析的问题、加载/错误状态和页面草稿采用动作。
 * [OUTPUT]: 随访任务的AI问题列表；只将选中问题送回草稿，不保存病历。
 * [POS]: 上下文AI展示，关闭手机弹层不会清空父级分析/草稿。
 * [PROTOCOL]: 变化时同步record地图。 */
import { Button } from '@/design-system'
import type { Locale } from '@/lib/locale'
import type { ClinicalAnalysisResult } from '@/lib/clinical-analysis'

export function VisitQuestions({ locale, result, error, isLoading, onAnalyze, onAdopt, disabled, adoptedQuestions = [] }: {
  locale: Locale; result: ClinicalAnalysisResult | null; error: string | null; isLoading: boolean
  onAnalyze?: () => void; onAdopt: (question: string) => void; disabled: boolean
  adoptedQuestions?: string[]
}) {
  const zh = locale === 'zh'
  return <section className="analysis-panel">
    <h3>{zh ? '问医生' : 'Questions for your doctor'}</h3>
    {onAnalyze && <Button isDisabled={isLoading || disabled} onPress={onAnalyze}>{isLoading ? (zh ? '整理中…' : 'Preparing…') : (zh ? '整理待问问题' : 'Prepare questions')}</Button>}
    {error && <p role="alert">{error}</p>}
    {result && <ul className="visit-questions">{result.followUpQuestions.map((question, i) => <li key={`${question}:${i}`}><p>{question}</p><Button kind="ghost" isDisabled={disabled || adoptedQuestions.includes(question)} onPress={() => onAdopt(question)} aria-label={`${zh ? '采用问题' : 'Use question'}：${question}`}>{adoptedQuestions.includes(question) ? (zh ? '已加入草稿' : 'Added to draft') : (zh ? '采用' : 'Use')}</Button></li>)}</ul>}
    <p className="analysis-disclaimer">{zh ? '用于准备就诊沟通，不能替代医生的诊断或治疗建议。' : 'For visit preparation; not diagnosis or treatment advice.'}</p>
  </section>
}
