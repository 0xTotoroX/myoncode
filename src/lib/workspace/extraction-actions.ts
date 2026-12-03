/**
 * [INPUT]: 提取服务、持久化接口和工作台动作上下文。
 * [OUTPUT]: 新病历提取、最多三轮追问和仅重试持久化动作。
 * [POS]: workspace 的提取流程；稳定创建 ID、保留失败草稿并隔离失效请求。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部，并同步本目录 AGENTS.md。
 */
import { createDemoExtraction, DEMO_DEFAULT_PATIENT_ID } from '@/lib/demo-fixtures'
import { copy, getCopy } from '@/lib/copy'
import { mergePatientRecord, extractPatientRecord, getExtractionFailureMessage, getMissingCriticalFields } from '@/lib/extraction'
import { getOnlineRequiredMessage, isOnlineRequiredError } from '@/lib/network-status'
import { getNextQuestion, type WorkspaceActionContext } from './state'
import type { PatientRecord } from '@/types/patient'

export async function runInitialExtraction(context: WorkspaceActionContext, inputOverride?: string, sourceTarget: PatientRecord | null = context.state.sourceTarget) {
  const { state, setState, locale, demoSession, editQueueRef, operationRef, generationRef, createRequestIdRef, labImportActiveRef } = context
  if (state.recordOutdated || state.pendingEdits || editQueueRef.current?.pending || operationRef.current || labImportActiveRef.current) return
  editQueueRef.current = null
  const extractionText = inputOverride ?? state.extractionInput

  if (!extractionText.trim()) {
    setState((current) => ({
      ...current,
      error: getCopy(copy.workspace.errors.missingInput, locale),
      retryMode: null,
    }))
    return
  }

  const operation = Symbol()
  operationRef.current = operation
  // 固定演示始终补充同一患者，使用当前会话快照，保留已核对的修改。
  if (demoSession && !sourceTarget) {
    sourceTarget = structuredClone(demoSession.getState().records.find(record => record.id === DEMO_DEFAULT_PATIENT_ID) ?? createDemoExtraction())
  }
  createRequestIdRef.current = crypto.randomUUID()
  generationRef.current += 1
  setState((current) => ({
    ...current,
    currentQuestion: null,
    editFeedback: null,
    error: null,
    followUpAnswers: [],
    isExtracting: true,
    ocr: {
      error: null,
      isProcessing: false,
      text: null,
    },
    record: null,
    sourceTarget,
    pendingReview: false,
    remainingMissing: [],
    retryAnswer: null,
    retryMode: null,
  }))

  try {
    const extracted = demoSession ? sourceTarget ? mergePatientRecord(sourceTarget, { clinicalNotes: '补充资料待人工核对。' }) : createDemoExtraction() : await (sourceTarget ? extractPatientRecord(extractionText, sourceTarget) : extractPatientRecord(extractionText))
    const record = sourceTarget ? { ...extracted, id: sourceTarget.id } : extracted
    if (operationRef.current !== operation) return
    const missingFields = getMissingCriticalFields(record)
    setState((current) => ({
      ...current,
      currentQuestion: getNextQuestion(missingFields, 0),
      editFeedback: null,
      error: null,
      followUpAnswers: [],
      isExtracting: false,
      record,
      pendingReview: true,
      remainingMissing: missingFields,
      retryAnswer: null,
      retryMode: null,
    }))
  } catch (error) {
    if (operationRef.current !== operation) return
    setState((current) => ({
      ...current,
      error: getExtractionFailureMessage(error, locale, 'initial'),
      record: sourceTarget,
      isExtracting: false,
      retryAnswer: null,
      retryMode: 'initial',
    }))
  } finally {
    if (operationRef.current === operation) operationRef.current = null
  }
}


export async function runFollowUpExtraction(context: WorkspaceActionContext, answer: string) {
  const { state, setState, locale, demoSession, editQueueRef, operationRef, generationRef, labImportActiveRef } = context
  if (state.recordOutdated || state.pendingEdits || editQueueRef.current?.pending || operationRef.current || labImportActiveRef.current || state.retryMode === 'save') return
  editQueueRef.current = null
  if (!answer.trim() || !state.record) {
    return
  }

  const previousRecord = state.record

  const operation = Symbol()
  operationRef.current = operation
  generationRef.current += 1
  setState((current) => ({
    ...current,
    error: null,
    editFeedback: null,
    isExtracting: true,
    retryAnswer: null,
    retryMode: null,
  }))

  try {
    const nextRecord = demoSession ? { ...previousRecord, basicInfo: { ...previousRecord.basicInfo, stage: previousRecord.basicInfo?.stage ?? createDemoExtraction().basicInfo?.stage } } : await extractPatientRecord(answer, previousRecord)
    if (operationRef.current !== operation) return

    const remainingMissing = getMissingCriticalFields(nextRecord)
    setState((current) => {
      const followUpAnswers = [...current.followUpAnswers, answer]
      return { ...current, followUpAnswers, remainingMissing, currentQuestion: getNextQuestion(remainingMissing, followUpAnswers.length), record: { ...nextRecord, id: previousRecord.id }, sourceTarget: current.sourceTarget ?? (previousRecord.id ? previousRecord : null), pendingReview: true, isExtracting: false, error: null, retryAnswer: null, retryMode: null }
    })
  } catch (error) {
    if (operationRef.current !== operation) return
    setState((current) => ({
      ...current,
      editFeedback: null,
      error: getExtractionFailureMessage(error, locale, 'follow-up'),
      isExtracting: false,
      retryAnswer: answer,
      retryMode: 'follow-up',
    }))
  } finally {
    if (operationRef.current === operation) operationRef.current = null
  }
}


export async function retryPendingSave(context: WorkspaceActionContext) {
  const { state, setState, locale, editQueueRef, operationRef, labImportActiveRef, persistField } = context
  if (state.recordOutdated || !state.record || (!state.pendingReview && state.retryMode !== 'save')) return
  if (editQueueRef.current?.pending || operationRef.current || labImportActiveRef.current) return
  const operation = Symbol()
  operationRef.current = operation
  setState((current) => ({ ...current, isSaving: true, error: null }))
  try {
    const record = await persistField(state.record, 'reviewed-record')
    if (operationRef.current !== operation) return
    const missing = getMissingCriticalFields(record)
    editQueueRef.current = null
    setState((current) => ({ ...current, record, pendingReview: false, pendingEdits: null, extractionInput: '', sourceTarget: null, sourceDocument: null, ocr: { text: null, error: null, isProcessing: false }, isSaving: false, retryMode: null, remainingMissing: missing, currentQuestion: getNextQuestion(missing, current.followUpAnswers.length) }))
    return record
  } catch (error) {
    if (operationRef.current !== operation) return
    setState((current) => ({ ...current, isSaving: false, retryMode: 'save', error: isOnlineRequiredError(error) ? getOnlineRequiredMessage(locale) : getCopy(copy.workspace.errors.savePatient, locale) }))
  } finally {
    if (operationRef.current === operation) operationRef.current = null
  }
}
