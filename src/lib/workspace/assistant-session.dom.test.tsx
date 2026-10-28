// @vitest-environment happy-dom
/** [INPUT]: 真实会话 hook、可控推理边界。[OUTPUT]: 失败重试、患者切换和卸载迟到结果隔离。[POS]: AI 会话生命周期测试。 */
import { act, renderHook } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import { useAssistantSession } from './assistant-session'
import type { AssistantReply } from '@/lib/patient-assistant'
const ask = vi.hoisted(() => vi.fn())
vi.mock('@/lib/patient-assistant', async () => ({ ...await vi.importActual('@/lib/patient-assistant'), askPatientAssistant: ask }))
const record = { id: 'p1', treatmentLines: [] }
beforeEach(() => vi.clearAllMocks())
it('retains an unsuccessful request, retries once without duplicating it, and preserves new typing', async () => {
  ask.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ text: '答复', edits: [] })
  const { result } = renderHook(() => useAssistantSession(false, 'zh', 'p1'))
  await act(async () => { await result.current.send(record, '原问题') })
  expect(result.current.read('p1').error).toBeTruthy()
  act(() => result.current.setInput('p1', '新输入'))
  await act(async () => { await result.current.send(record, result.current.read('p1').retry!, true) })
  expect(result.current.read('p1').messages.map(message => message.text)).toEqual(['原问题', '答复'])
  expect(result.current.read('p1').input).toBe('新输入')
})
it('drops a late reply after changing patients and keeps their conversations separate', async () => {
  let finish!: (reply: AssistantReply) => void
  ask.mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
  const { result, rerender } = renderHook(({ id }) => useAssistantSession(false, 'zh', id), { initialProps: { id: 'p1' } })
  act(() => { void result.current.send(record, '患者一的问题') })
  rerender({ id: 'p2' })
  await act(async () => finish({ text: '迟到答复', edits: [] }))
  expect(result.current.read('p2').messages).toEqual([])
  expect(result.current.read('p1').messages.map(message => message.text)).toEqual(['患者一的问题'])
  expect(result.current.busy).toBe(false)
})
it('does not carry an old account response into a newly mounted session', async () => {
  let finish!: (reply: AssistantReply) => void
  ask.mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
  const first = renderHook(() => useAssistantSession(false, 'zh', 'p1'))
  act(() => { void first.result.current.send(record, '旧账号') })
  first.unmount()
  const second = renderHook(() => useAssistantSession(false, 'zh', 'p1'))
  await act(async () => finish({ text: '旧账号结果', edits: [] }))
  expect(second.result.current.read('p1').messages).toEqual([])
})
