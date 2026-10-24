// @vitest-environment happy-dom
/** [INPUT]: 真实hook和延迟分析结果。[OUTPUT]: 同步互斥、跨患者迟到隔离与Demo零调用回归。[POS]: 任务AI生命周期验收。 */
import { act, renderHook } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { useRecordAnalysis } from './use-record-analysis'
import type { PatientRecord } from '@/types/patient'
import type { ClinicalAnalysisResult } from './clinical-analysis'
const analyze = vi.hoisted(() => vi.fn())
vi.mock('./clinical-analysis', () => ({ analyzePatientRecord: analyze }))
const first: PatientRecord = { id: 'a', treatmentLines: [] }
const second: PatientRecord = { id: 'b', treatmentLines: [] }
const fixed: ClinicalAnalysisResult = { treatmentSummary: [], labTrendSummary: [], attentionPoints: [], followUpQuestions: ['复查日期？'], disclaimer: '固定示例' }
it('locks repeated clicks and discards a reply after the patient changed', async () => {
  analyze.mockReset()
  let resolve!: (result: ClinicalAnalysisResult) => void
  analyze.mockReturnValueOnce(new Promise<ClinicalAnalysisResult>(done => { resolve = done }))
  const { result, rerender } = renderHook(({ record }) => useRecordAnalysis(record, 'zh', false, fixed), { initialProps: { record: first } })
  act(() => { void result.current.analyze(); void result.current.analyze() })
  expect(analyze).toHaveBeenCalledTimes(1)
  rerender({ record: second })
  await act(async () => { resolve(fixed) })
  expect(result.current.result).toBeNull()
  expect(result.current.isLoading).toBe(false)
})
it('uses the fixed demo result without calling the real service', async () => {
  analyze.mockReset()
  const { result } = renderHook(() => useRecordAnalysis(first, 'zh', true, fixed))
  await act(() => result.current.analyze())
  expect(result.current.result).toBe(fixed)
  expect(analyze).not.toHaveBeenCalled()
})
