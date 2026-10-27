/**
 * [INPUT]: 统一虚构 Demo fixture 和临床分析类型。
 * [OUTPUT]: 默认虚构病历和固定 AI 预览。
 * [POS]: 演示展示数据；全部为编写的示例，不来自真实报告。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { demoPatientRecord } from '@/components/record/demo-record'
import type { ClinicalAnalysisResult } from '@/lib/clinical-analysis'
export const demoLabAnalyticsRecord = demoPatientRecord
export const demoClinicalAnalysisResult: ClinicalAnalysisResult = {
  attentionPoints: ['核对每次治疗的日期与资料来源。'],
  disclaimer: '仅供资料整理，不能替代医生的诊断与治疗建议。',
  followUpQuestions: ['下次复诊需要补充哪些资料？'],
  labTrendSummary: ['指标趋势请结合原始报告核对。'],
  treatmentSummary: ['按日期整理初始治疗与后续治疗记录。'],
}
