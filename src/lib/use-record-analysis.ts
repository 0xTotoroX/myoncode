/**
 * [INPUT]: 当前已保存病历、既有分析服务及明确的Demo标记/固定结果。
 * [OUTPUT]: 任务AI状态与显式生成动作；病历/身份变化和卸载后的迟到结果失效。
 * [POS]: 不持久化分析、不自动调用模型；页面决定如何人工采用结果。
 * [PROTOCOL]: 服务边界变化时同步lib地图。
 */
import { useEffect, useRef, useState } from 'react'
import { analyzePatientRecord, type ClinicalAnalysisResult } from './clinical-analysis'
import { getOnlineRequiredMessage, isOnlineRequiredError } from './network-status'
import type { Locale } from './locale'
import type { PatientRecord } from '@/types/patient'

type AnalysisState = { record: PatientRecord | null; result: ClinicalAnalysisResult | null; error: string | null; isLoading: boolean }
export function useRecordAnalysis(record: PatientRecord | null, locale: Locale, demo: boolean, demoResult: ClinicalAnalysisResult) {
  const live = useRef(true)
  const current = useRef(record)
  useEffect(() => { current.current = record }, [record])
  const request = useRef<{ token: symbol; record: PatientRecord } | null>(null)
  const [state, setState] = useState<AnalysisState>({ record: null, result: null, error: null, isLoading: false })
  useEffect(() => { live.current = true; return () => { live.current = false; request.current = null } }, [])
  async function analyze() {
    if (!record || demo || request.current?.record === record) return
    const token = Symbol()
    request.current = { token, record }
    setState({ record, result: null, error: null, isLoading: true })
    try {
      const result = await analyzePatientRecord(record)
      if (live.current && request.current?.token === token && current.current === record) setState({ record, result, error: null, isLoading: false })
    } catch (error) {
      if (live.current && request.current?.token === token && current.current === record) setState({ record, result: null, isLoading: false,
        error: isOnlineRequiredError(error) ? getOnlineRequiredMessage(locale) : locale === 'zh' ? '分析未完成，请重试。已填写的内容仍然保留。' : 'Analysis failed. Retry; your draft is preserved.' })
    } finally { if (request.current?.token === token) request.current = null }
  }
  const visible = demo ? { result: demoResult, error: null, isLoading: false } : state.record === record ? state : { result: null, error: null, isLoading: false }
  return { ...visible, analyze }
}
