/** [INPUT]: 合成病历与模型 JSON。[OUTPUT]: 补丁越界拒绝、本地事实归属与原文保留回归。[POS]: 协作服务行为测试。 */
import { expect, it, vi } from 'vitest'
import { organizeLocalPatient, parseAssistantReply, askPatientAssistant } from './patient-assistant'
import type { PatientRecord } from '@/types/patient'
const chat = vi.hoisted(() => vi.fn())
vi.mock('@/lib/llm', () => ({ chat }))
const record: PatientRecord = { id: 'synthetic', basicInfo: { name: '佚名' }, clinicalNotes: '已核对原文', treatmentLines: [{ lineNumber: 2, startDate: '2025-05-29', geneticTest: 'PIK3CA p.H1047R' }] }

it('keeps original notes and only proposes the explicitly provided addition locally', () => {
  const result = organizeLocalPatient(record, '补充备注：携带原始报告', 'zh')
  expect(result.edits).toEqual([{ target: { section: 'record', field: 'clinicalNotes' }, value: '已核对原文\n携带原始报告' }])
  expect(record.clinicalNotes).toBe('已核对原文')
  expect(chat).not.toHaveBeenCalled()
})
it('keeps molecular findings attached to their treatment line and proposes no edits for a question', () => {
  const result = organizeLocalPatient(record, '对照各阶段基因检测', 'zh')
  expect(result.text).toContain('第2线 · 2025-05-29')
  expect(result.text).toContain('PIK3CA p.H1047R')
  expect(result.edits).toEqual([])
})
it.each([
  { reply: 'changed', edits: [{ target: { section: 'record', field: 'id' }, value: 'other' }] },
  { reply: 'changed', edits: [{ target: { section: 'treatmentLine', lineNumber: 99, field: 'regimen' }, value: 'x' }] },
  { reply: 'changed', edits: [{ target: { section: 'record', field: 'clinicalNotes' }, value: { injected: true } }] },
  { reply: '', edits: [] },
  null,
])('rejects invalid or out-of-scope model changes', payload => {
  expect(() => parseAssistantReply(JSON.stringify(payload), record)).toThrow()
})
it('uses the existing authenticated chat adapter and preserves a read-only answer', async () => {
  chat.mockResolvedValueOnce('{"reply":"请带上原始报告。","edits":[]}')
  const result = await askPatientAssistant(record, [{ role: 'user', content: '准备复诊' }], '需要带什么', 'zh')
  expect(result).toEqual({ text: '请带上原始报告。', edits: [] })
  expect(chat).toHaveBeenCalledWith(expect.arrayContaining([expect.objectContaining({ role: 'system' }), { role: 'user', content: '准备复诊' }]), { responseFormat: 'json_object' })
})
