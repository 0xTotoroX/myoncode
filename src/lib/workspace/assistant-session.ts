/**
 * [INPUT]: 已保存病历快照、会话作用域与只读协作服务。
 * [OUTPUT]: 按患者隔离的内存对话、失败重试、取消及核对状态。
 * [POS]: WorkspaceSession 的子状态；跨页保留，换账号/重置卸载，迟到结果作废。
 * [PROTOCOL]: 变更时同步本目录地图。
 */
import { useEffect, useRef, useState } from 'react'
import type { PatientRecord } from '@/types/patient'
import type { Locale } from '@/lib/locale'
import { askPatientAssistant, organizeLocalPatient, type AssistantReply } from '@/lib/patient-assistant'

export type AssistantMessage = {
  id: string; role: 'user' | 'assistant'; text: string
  proposal?: { record: PatientRecord; edits: AssistantReply['edits']; status: 'pending' | 'reviewing' | 'saved' | 'discarded' }
}
export type PatientConversation = { input: string; messages: AssistantMessage[]; busy: boolean; error: string | null; retry: string | null }
const emptyConversation = (): PatientConversation => ({ input: '', messages: [], busy: false, error: null, retry: null })

export function useAssistantSession(local: boolean, locale: Locale, patientId: string | null) {
  const [conversations, setConversations] = useState<Record<string, PatientConversation>>({})
  const state = useRef(conversations)
  const operation = useRef<{ token: symbol; patientId: string } | null>(null)
  const alive = useRef(true)
  const read = (id: string) => state.current[id] ?? emptyConversation()
  function update(id: string, change: (current: PatientConversation) => PatientConversation) {
    if (!alive.current) return
    state.current = { ...state.current, [id]: change(read(id)) }
    setConversations(state.current)
  }
  useEffect(() => { alive.current = true; return () => { alive.current = false; operation.current = null } }, [])
  useEffect(() => {
    const running = operation.current
    if (running && running.patientId !== patientId) {
      operation.current = null
      setConversations(current => {
        const previous = current[running.patientId]
        if (!previous) return current
        const next = { ...current, [running.patientId]: { ...previous, busy: false, error: locale === 'zh' ? '已停止，可重新发送。' : 'Stopped. You can retry.' } }
        state.current = next
        return next
      })
    }
  }, [patientId, locale])

  async function send(record: PatientRecord, input?: string, retry = false) {
    const id = record.id
    if (!id || operation.current) return
    const before = read(id)
    const command = (input ?? before.input).trim()
    if (!command || command.length > 6000) return
    const token = Symbol()
    operation.current = { token, patientId: id }
    const history = before.messages.map(({ role, text }) => ({ role, content: text }))
    update(id, current => ({ ...current, input: retry ? current.input : '', busy: true, error: null, retry: command, messages: retry ? current.messages : [...current.messages, { id: crypto.randomUUID(), role: 'user', text: command }] }))
    try {
      const result = local ? await Promise.resolve(organizeLocalPatient(record, command, locale)) : await askPatientAssistant(record, history, command, locale)
      if (operation.current?.token !== token || !alive.current) return
      update(id, current => ({ ...current, busy: false, retry: null, messages: [...current.messages, { id: crypto.randomUUID(), role: 'assistant', text: result.text, ...(result.edits.length ? { proposal: { record: structuredClone(record), edits: result.edits, status: 'pending' as const } } : {}) }] }))
    } catch (error) {
      if (operation.current?.token !== token || !alive.current) return
      const name = error instanceof Error ? error.name : ''
      const messages: Record<string, [string, string]> = {
        LLMRateLimitError: ['请求较多，请稍后重试。输入已保留。', 'Too many requests. Your input is retained; retry shortly.'],
        ConfigurationError: ['模型尚未配置，请检查下方模型设置。输入已保留。', 'Configure a model using the settings below. Your input is retained.'],
        AuthError: ['登录状态已失效，请重新登录。', 'Your session expired. Please sign in again.'],
        LLMNetworkUnavailableError: ['网络不可用，恢复连接后可重试。输入已保留。', 'You are offline. Reconnect to retry; your input is retained.'],
        LLMUpstreamError: ['模型服务暂时不可用，请稍后重试。输入已保留。', 'The model service is unavailable. Your input is retained; retry later.'],
      }
      update(id, current => ({ ...current, busy: false, error: messages[name]?.[locale === 'zh' ? 0 : 1] ?? (locale === 'zh' ? '暂时无法完成，输入已保留。请重试或检查模型设置。' : 'Could not complete the request. Your input is retained. Retry or check model settings.') }))
    } finally {
      if (operation.current?.token === token) operation.current = null
    }
  }

  return {
    conversations, read, send,
    busy: Object.values(conversations).some(value => value.busy),
    hasUnsaved: Object.values(conversations).some(value => value.input.trim() || value.retry || value.messages.some(message => message.proposal && ['pending', 'reviewing'].includes(message.proposal.status))),
    setInput: (id: string, input: string) => update(id, current => ({ ...current, input })),
    markProposal: (id: string, messageId: string, status: NonNullable<AssistantMessage['proposal']>['status']) => update(id, current => ({ ...current, messages: current.messages.map(message => message.id === messageId && message.proposal ? { ...message, proposal: { ...message.proposal, status } } : message) })),
    clear: () => { operation.current = null; state.current = {}; setConversations({}) },
  }
}
