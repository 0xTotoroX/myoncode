/**
 * [INPUT]: 当前账号/Demo 会话、患者读写服务及 workspace 的提取/编辑/OCR 动作。
 * [OUTPUT]: useWorkspaceController，供页面组合状态与交互。
 * [POS]: workspace 的身份、初次恢复、AI 建议版本核对与化验读回编排；主题/语言变更保留草稿和队列。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部，并同步本目录 AGENTS.md。
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { useOptionalAuth } from '@/lib/auth'
import { useDemoSession } from '@/lib/demo-session'
import { copy, getCopy } from '@/lib/copy'
import { getMissingCriticalFields } from '@/lib/extraction'
import { useLocale } from '@/lib/locale'
import { getOnlineRequiredMessage, isOnlineRequiredError } from '@/lib/network-status'
import { loadLatestPatientRecord, loadPatientRecordById, persistPatientRecord } from '@/lib/records/patient-record-storage'
import type { createRecordEditQueue } from '@/lib/records/record-edit-queue'
import type { PatientFieldTarget, PatientRecord } from '@/types/patient'
import { createInitialExtractionState, getNextQuestion, type WorkspaceActionContext } from './state'
import * as extractionActions from './extraction-actions'
import * as editingActions from './editing-actions'
import * as ocrActions from './ocr-actions'
import { sameRecordVersion } from './record-version'
import type { PatientRecordEdit } from '@/lib/records/record-editing'

export function useWorkspaceController(patientId: string | null) {
  const baseRecordRef = useRef<PatientRecord | null>(null)
  const assistantReviewRef = useRef(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const editQueueRef = useRef<ReturnType<typeof createRecordEditQueue> | null>(null)
  const user = useOptionalAuth()?.user
  const demoSession = useDemoSession()?.session
  const { locale } = useLocale()
  const userId = demoSession ? 'demo-session' : user?.id
  const localeRef = useRef(locale)
  const operationRef = useRef<symbol | null>(null)
  const generationRef = useRef(0)
  const createRequestIdRef = useRef<string | undefined>(undefined)
  const labImportActiveRef = useRef(false)
  const [labImportActive, setLabImportActive] = useState(false)
  const onLabActiveChange = useCallback((active: boolean) => {
    labImportActiveRef.current = active
    setLabImportActive(active)
  }, [])
  useEffect(() => { localeRef.current = locale }, [locale])
  const [state, setState] = useState(createInitialExtractionState)
  const [recentRecord, setRecentRecord] = useState<PatientRecord | null>(null)
  const [scope, setScope] = useState({ userId, patientId, demoSession })
  if (scope.userId !== userId || scope.patientId !== patientId || scope.demoSession !== demoSession) {
    setScope({ userId, patientId, demoSession })
    setState(createInitialExtractionState())
    setRecentRecord(null)
    setLabImportActive(false)
  }

  useEffect(() => {
    baseRecordRef.current = null
    assistantReviewRef.current = false
    editQueueRef.current = null
    operationRef.current = null
    createRequestIdRef.current = undefined
    generationRef.current += 1
    labImportActiveRef.current = false
    const generation = generationRef.current
    if (!userId) return

    let active = true

    void (demoSession ? (patientId ? demoSession.loadRecord(patientId) : Promise.resolve(null)) : patientId ? loadPatientRecordById(patientId) : loadLatestPatientRecord(userId))
      .then((record) => {
        if (!active || generationRef.current !== generation) {
          return
        }
        if (!record) {
          if (patientId) setState((current) => ({ ...current, error: localeRef.current === 'zh' ? '未找到这位患者的病历，请返回病历页面重试。' : 'Patient record not found. Return to the record page and retry.' }))
          return
        }

        if (!patientId) {
          setRecentRecord(record)
          return
        }
        baseRecordRef.current = record
        const missingFields = getMissingCriticalFields(record)
        setState((current) => ({
          ...current,
          currentQuestion: getNextQuestion(missingFields, current.followUpAnswers.length),
          error: null,
          record,
          remainingMissing: missingFields,
          retryAnswer: null,
          retryMode: null,
        }))
      })
      .catch((error: unknown) => {
        if (!active || generationRef.current !== generation) {
          return
        }

        setState((current) => ({
          ...current,
          error: current.record ? current.error : isOnlineRequiredError(error) ? getOnlineRequiredMessage(localeRef.current) : getCopy(copy.workspace.errors.loadLatest, localeRef.current),
        }))
      })

    return () => {
      active = false
      editQueueRef.current = null
      operationRef.current = null
      generationRef.current += 1
    }
  }, [userId, patientId, onLabActiveChange, demoSession])

  async function persistField(record: PatientRecord, scope: 'fields' | 'reviewed-record' = 'fields') {
    if (demoSession) { const saved = await demoSession.saveRecord(record); baseRecordRef.current = saved; return saved }
    if (!user) {
      throw new Error('Missing authenticated user.')
    }

    // The RPC replaces lab_results only when the key is present. Field edits never own that collection.
    const payload = scope === 'fields' ? { ...record, labResults: undefined } : record
    const saved = await persistPatientRecord(payload, user.id, record.id ? undefined : createRequestIdRef.current)
    baseRecordRef.current = saved
    return saved
  }

  const context: WorkspaceActionContext = {
    state, setState, locale, demoSession, editQueueRef, operationRef, generationRef,
    createRequestIdRef, labImportActiveRef, persistField,
  }
  function runInitialExtraction(inputOverride?: string) {
    return extractionActions.runInitialExtraction(context, inputOverride)
  }

  function runFollowUpExtraction(answer: string) {
    return extractionActions.runFollowUpExtraction(context, answer)
  }

  function runConversationalEdit(inputOverride?: string) {
    return editingActions.runConversationalEdit(context, runInitialExtraction, inputOverride)
  }

  async function retryLastAction() {
    if (state.pendingEdits) return confirmEdits()
    if (state.retryMode === 'save') return extractionActions.retryPendingSave(context)
    if (state.retryMode === 'edit' && state.retryAnswer && state.record) {
      return runConversationalEdit(state.retryAnswer)
    }
    if (state.retryMode === 'follow-up' && state.retryAnswer) {
      return runFollowUpExtraction(state.retryAnswer)
    }
    return runInitialExtraction()
  }

  async function submitComposerInput() {
    if (state.record) {
      await runConversationalEdit()
      return
    }

    await runInitialExtraction()
  }

  function setExtractionInput(extractionInput: string) {
    setState((current) => ({ ...current, extractionInput }))
  }

  async function stageAssistantEdits(base: PatientRecord, edits: PatientRecordEdit[]) {
    if (!patientId || base.id !== patientId || operationRef.current || editQueueRef.current?.pending || labImportActiveRef.current || state.pendingReview || state.pendingEdits) return false
    const generation = generationRef.current
    const operation = Symbol()
    operationRef.current = operation
    setIsRefreshing(true)
    try {
      const latest = await (demoSession ? demoSession.loadRecord(patientId) : loadPatientRecordById(patientId))
      if (generationRef.current !== generation) return false
      if (!latest || !sameRecordVersion(base, latest)) {
        setState(current => ({ ...current, error: locale === 'zh' ? '病历已更新，请返回 AI 协作，基于最新病历重新整理。当前建议没有保存。' : 'The record changed. Ask again using the latest record. Nothing was saved.' }))
        return false
      }
      baseRecordRef.current = latest
      assistantReviewRef.current = true
      setState(current => ({ ...current, record: latest, pendingEdits: edits, pendingReview: false, error: null, recordOutdated: false, retryMode: null, extractionInput: '' }))
      return true
    } catch {
      if (generationRef.current === generation) setState(current => ({ ...current, error: locale === 'zh' ? '读取最新病历失败，请返回 AI 协作重试。建议已保留。' : 'Could not read the latest record. Return to the assistant to retry.' }))
      return false
    } finally {
      if (operationRef.current === operation) { operationRef.current = null; setIsRefreshing(false) }
    }
  }

  async function confirmEdits() {
    // Re-read before saving an assistant proposal: the review may have stayed open while another page changed the record.
    if (assistantReviewRef.current && state.record?.id && state.pendingEdits) {
      if (operationRef.current || editQueueRef.current?.pending || labImportActiveRef.current) return
      const operation = Symbol()
      const generation = generationRef.current
      operationRef.current = operation
      setIsRefreshing(true)
      try {
        const latest = await (demoSession ? demoSession.loadRecord(state.record.id) : loadPatientRecordById(state.record.id))
        if (generationRef.current !== generation) return
        if (!sameRecordVersion(state.record, latest)) {
          setState(current => ({ ...current, recordOutdated: true, error: locale === 'zh' ? '病历已更新，未保存这次修改。请放弃旧建议，重新整理。' : 'The record changed. Nothing was saved. Discard this proposal and ask again.' }))
          return
        }
      } catch {
        if (generationRef.current === generation) setState(current => ({ ...current, error: locale === 'zh' ? '暂时无法核对最新病历，修改已保留，请重试。' : 'Could not verify the latest record. Your changes are retained; retry.' }))
        return
      } finally {
        if (operationRef.current === operation) { operationRef.current = null; setIsRefreshing(false) }
      }
    }
    const saved = await editingActions.confirmConversationalEdit(context)
    if (saved) assistantReviewRef.current = false
    return saved
  }

  async function reloadAfterLabSave(id: string) {
    const generation = generationRef.current
    const record = await (demoSession ? demoSession.loadRecord(id) : loadPatientRecordById(id))
    if (generation !== generationRef.current) return
    if (!record) throw new Error('Saved patient record could not be reloaded.')
    baseRecordRef.current = record
    editQueueRef.current = null
    const remainingMissing = getMissingCriticalFields(record)
    setState((current) => ({ ...current, record, remainingMissing, error: null, currentQuestion: getNextQuestion(remainingMissing, current.followUpAnswers.length) }))
  }

  const refreshRecord = useCallback(async (preserveDraft = false) => {
    if (!patientId || !userId || operationRef.current || editQueueRef.current?.pending) return
    const generation = ++generationRef.current
    const operation = Symbol()
    operationRef.current = operation
    editQueueRef.current = null
    setIsRefreshing(true)
    if (!preserveDraft) setState(createInitialExtractionState())
    try {
      const record = await (demoSession ? demoSession.loadRecord(patientId) : loadPatientRecordById(patientId))
      if (generationRef.current !== generation) return
      if (!record) throw new Error('Patient not found')
      if (preserveDraft) {
        // A reviewed draft must never overwrite edits made while its page was away.
        const changed = !sameRecordVersion(baseRecordRef.current, record)
        setState((current) => ({ ...current, recordOutdated: changed, error: changed ? (localeRef.current === 'zh' ? '这份病历已在其他页面更新。当前草稿仍保留，请先查看最新病历，再重新整理。' : 'This record changed elsewhere. Your draft is retained; review the latest record before restarting.') : current.error }))
      } else {
        baseRecordRef.current = record
        const remainingMissing = getMissingCriticalFields(record)
        setState((current) => ({ ...current, record, remainingMissing, currentQuestion: getNextQuestion(remainingMissing, 0) }))
      }
    } catch {
      if (generationRef.current === generation) setState((current) => ({ ...current, recordOutdated: preserveDraft, error: localeRef.current === 'zh' ? '读取最新病历失败，请重试。当前内容已保留。' : 'Could not read the latest record. Retry; your information is retained.' }))
    } finally {
      if (operationRef.current === operation) { operationRef.current = null; setIsRefreshing(false) }
    }
  }, [patientId, userId, demoSession])

  return {
    ...state,
    isRefreshing,
    isBusy: () => Boolean(operationRef.current || editQueueRef.current?.pending),
    recentRecord,
    refreshRecord,
    confirmRecord: () => extractionActions.retryPendingSave(context),
    confirmEdits,
    stageAssistantEdits,
    discardEdits: () => { assistantReviewRef.current = false; setState((current) => ({ ...current, pendingEdits: null, error: null, retryMode: null })) },
    startNew: () => {
      if (operationRef.current || editQueueRef.current?.pending || labImportActiveRef.current) return
      editQueueRef.current = null
      assistantReviewRef.current = false
      generationRef.current += 1
      createRequestIdRef.current = undefined
      setState(createInitialExtractionState())
    },
    importMedicalDocument: (file: File) => ocrActions.importMedicalDocument(context, file),
    confirmOcrText: () => ocrActions.confirmOcrText(context, (text) => extractionActions.runInitialExtraction(context, text, state.record)),
    discardOcrText: () => ocrActions.discardOcrText(context),
    handleFieldCommit: (target: PatientFieldTarget, value: string) => editingActions.handleFieldCommit(context, target, value),
    retryLastAction,
    runFollowUpExtraction,
    runInitialExtraction,
    submitComposerInput,
    setExtractionInput,
    labImportActive,
    onLabActiveChange,
    reloadAfterLabSave,
    userId,
  }
}
