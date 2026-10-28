/**
 * [INPUT]: 自然语言字段补丁、串行字段队列及工作台动作上下文。
 * [OUTPUT]: 口述差异提案、显式确认与逐字段保存动作。
 * [POS]: workspace 的编辑边界；以最后成功病历为基础排队，失败保留原记录。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部，并同步本目录 AGENTS.md。
 */
import { copy, getCopy } from '@/lib/copy'
import { getMissingCriticalFields } from '@/lib/extraction'
import { getOnlineRequiredMessage, isOnlineRequiredError } from '@/lib/network-status'
import { createRecordEditQueue } from '@/lib/records/record-edit-queue'
import { RecordEditParseError, applyPatientRecordEdits, extractPatientRecordEdits, type PatientRecordEdit } from '@/lib/records/record-editing'
import type { PatientFieldTarget } from '@/types/patient'
import { getNextQuestion, getSaveErrorMessage, type WorkspaceActionContext } from './state'
import { organizeLocalPatient } from '@/lib/patient-assistant'

export async function runConversationalEdit(context: WorkspaceActionContext, runInitialExtraction: (inputOverride?: string) => Promise<void>, inputOverride?: string) {
  const { state, setState, locale, demoSession, editQueueRef, operationRef, generationRef, labImportActiveRef } = context
  if (state.recordOutdated || state.pendingEdits || editQueueRef.current?.pending || operationRef.current || labImportActiveRef.current || state.retryMode === 'save') return
  editQueueRef.current = null
  const editCommand = inputOverride ?? state.extractionInput
  const previousRecord = state.record

  if (!previousRecord) {
    await runInitialExtraction(inputOverride)
    return
  }

  if (!editCommand.trim()) {
    setState((current) => ({
      ...current,
      editFeedback: null,
      error: getCopy(copy.workspace.errors.missingInput, locale),
      retryMode: null,
    }))
    return
  }

  const operation = Symbol()
  operationRef.current = operation
  generationRef.current += 1
  setState((current) => ({
    ...current,
    editFeedback: null,
    error: null,
    isExtracting: true,
    retryAnswer: null,
    retryMode: null,
  }))

  try {
    const localResult = demoSession ? organizeLocalPatient(previousRecord, editCommand, locale) : null
    const edits: PatientRecordEdit[] = localResult ? localResult.edits : await extractPatientRecordEdits(editCommand, previousRecord)
    if (operationRef.current !== operation) return
    if (!edits.length) {
      setState(current => ({ ...current, isExtracting: false, editFeedback: localResult?.text ?? null }))
      return
    }
    setState((current) => ({ ...current, pendingEdits: edits, isExtracting: false, retryMode: null }))
  } catch (error) {
    if (operationRef.current !== operation) return
    setState((current) => ({
      ...current, error: getCopy(error instanceof RecordEditParseError ? copy.workspace.errors.editParse : copy.workspace.errors.editRequest, locale),
      isExtracting: false, retryAnswer: editCommand, retryMode: 'edit',
    }))
  } finally {
    if (operationRef.current === operation) operationRef.current = null
  }
}


/** The parsed proposal is inert until the user reviews and confirms it. */
export async function confirmConversationalEdit(context: WorkspaceActionContext) {
  const { state, setState, locale, operationRef, editQueueRef, labImportActiveRef, persistField } = context
  if (state.recordOutdated || !state.record || !state.pendingEdits || operationRef.current || editQueueRef.current?.pending || labImportActiveRef.current) return
  const operation = Symbol()
  operationRef.current = operation
  setState((current) => ({ ...current, isSaving: true, error: null }))
  try {
    const proposal = applyPatientRecordEdits(state.record, state.pendingEdits)
    const record = state.pendingReview ? proposal : await persistField(proposal)
    if (operationRef.current !== operation) return
    const remainingMissing = getMissingCriticalFields(record)
    editQueueRef.current = null
    setState((current) => ({
      ...current, record, remainingMissing, pendingEdits: null, isSaving: false, extractionInput: '', retryMode: null,
      currentQuestion: getNextQuestion(remainingMissing, current.followUpAnswers.length),
      editFeedback: state.pendingReview ? (locale === 'zh' ? '草稿已更新' : 'Draft updated') : getCopy(copy.workspace.composer.editSaved, locale),
    }))
    return record
  } catch (error) {
    if (operationRef.current !== operation) return
    setState((current) => ({ ...current, isSaving: false, retryMode: 'save', error: isOnlineRequiredError(error) ? getOnlineRequiredMessage(locale) : getCopy(copy.workspace.errors.editSave, locale) }))
  } finally {
    if (operationRef.current === operation) operationRef.current = null
  }
}


export async function handleFieldCommit(context: WorkspaceActionContext, target: PatientFieldTarget, value: string) {
  const { state, setState, locale, editQueueRef, operationRef, labImportActiveRef, persistField } = context
  if (state.recordOutdated || !state.record || state.pendingEdits || operationRef.current || labImportActiveRef.current || state.retryMode === 'save') return
  const queue = editQueueRef.current ?? createRecordEditQueue(state.record, state.pendingReview ? async (record) => record : persistField)
  editQueueRef.current = queue
  setState((current) => ({ ...current, error: null, editFeedback: null, isSaving: true }))
  try {
    const record = await queue.enqueue([{ target, value }])
    if (editQueueRef.current !== queue) return
    const remainingMissing = getMissingCriticalFields(record)
    setState((current) => ({
      ...current, record, remainingMissing, isSaving: queue.pending > 0,
      currentQuestion: getNextQuestion(remainingMissing, current.followUpAnswers.length),
    }))
  } catch (error) {
    if (editQueueRef.current !== queue) return
    setState((current) => ({
      ...current, isSaving: queue.pending > 0,
      error: isOnlineRequiredError(error) ? getOnlineRequiredMessage(locale) : getSaveErrorMessage(target, locale),
    }))
  }
}
