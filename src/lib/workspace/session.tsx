/**
 * [INPUT]: 同账号下的工作台控制器、Router 与本次会话。
 * [OUTPUT]: WorkspaceSessionProvider、useWorkspaceSession。
 * [POS]: 跨页保留文字/核对草稿与按患者分开的 AI 对话；统一核对交接及退出护栏，刷新前提醒，切账号卸载。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useBlocker, useLocation } from 'react-router-dom'
import { Button, ConfirmationDialog } from '@/design-system'
import { useLocale } from '@/lib/locale'
import { isDemoPath } from '@/lib/demo-routes'
import { useWorkspaceController } from './use-workspace-controller'
import { useAssistantSession } from './assistant-session'
import { useDemoSession } from '@/lib/demo-session'
import { usePatientContext } from '@/lib/patient-context'
import { useInvalidateSavedPatient } from '@/lib/product-queries'

type PageGuard = { dirty: boolean; busy: boolean }
type Session = ReturnType<typeof useWorkspaceController> & { assistantReview: boolean; assistant: ReturnType<typeof useAssistantSession>; requestAssistantReview: (patientId: string, messageId: string) => boolean; taskPatientId: string | null; taskHref: string; hasDraft: boolean; hasUnsaved: boolean; hasUncommittedFields: boolean; busy: boolean; setPageGuard: (guard: PageGuard) => void; setFieldDirty: (id: string, dirty: boolean) => void }
const WorkspaceSession = createContext<Session | null>(null)
const isTaskPath = (path: string) => /^(\/demo)?\/(add|app)$/.test(path)

export function WorkspaceSessionProvider({ children }: { children: ReactNode }) {
  const location = useLocation()
  const { locale } = useLocale()
  const demo = useDemoSession()
  const currentPatientId = usePatientContext()
  const assistant = useAssistantSession(Boolean(demo), locale, currentPatientId)
  const invalidateSaved = useInvalidateSavedPatient()
  const [reviewRequest, setReviewRequest] = useState<{ patientId: string; messageId: string } | null>(null)
  const startedReview = useRef<typeof reviewRequest>(null)
  const [reviewSource, setReviewSource] = useState<{ patientId: string; messageId: string } | null>(null)
  const desiredPatient = new URLSearchParams(location.search).get('patient')
  const [patientId, setPatientId] = useState<string | null>(isTaskPath(location.pathname) ? desiredPatient : null)
  if (isTaskPath(location.pathname) && patientId !== desiredPatient) setPatientId(desiredPatient)
  const controller = useWorkspaceController(patientId)
  const [pageGuard, setPageGuardState] = useState<PageGuard>({ dirty: false, busy: false })
  const pageGuardRef = useRef(pageGuard)
  const setPageGuard = useCallback((guard: PageGuard) => {
    pageGuardRef.current = guard
    setPageGuardState((current) => current.dirty === guard.dirty && current.busy === guard.busy ? current : guard)
  }, [])
  const [dirtyFields, setDirtyFields] = useState<Set<string>>(() => new Set())
  const setFieldDirty = useCallback((id: string, dirty: boolean) => {
    setDirtyFields((current) => {
      if (current.has(id) === dirty) return current
      const next = new Set(current)
      if (dirty) next.add(id)
      else next.delete(id)
      return next
    })
  }, [])
  const pageDirty = pageGuard.dirty || dirtyFields.size > 0
  const controllerBusy = controller.isExtracting || controller.isSaving || controller.ocr.isProcessing || controller.isRefreshing
  const busy = controllerBusy || pageGuard.busy || assistant.busy
  const hasDraft = Boolean(reviewRequest || controller.pendingReview || controller.extractionInput.trim() || controller.ocr.text || controller.pendingEdits?.length || controller.retryMode || controllerBusy || controller.labImportActive)
  function requestAssistantReview(id: string, messageId: string) {
    const proposal = assistant.read(id).messages.find(message => message.id === messageId)?.proposal
    if (!proposal || proposal.status !== 'pending' || hasDraft || busy || pageDirty) return false
    setReviewRequest({ patientId: id, messageId })
    setPatientId(id)
    return true
  }
  useEffect(() => {
    if (!reviewRequest || startedReview.current === reviewRequest || !isTaskPath(location.pathname) || patientId !== reviewRequest.patientId || controller.isRefreshing || (!controller.record && !controller.error)) return
    const proposal = assistant.read(reviewRequest.patientId).messages.find(message => message.id === reviewRequest.messageId)?.proposal
    if (!proposal) return
    startedReview.current = reviewRequest
    void controller.stageAssistantEdits(proposal.record, proposal.edits).then(staged => {
      if (staged) {
        assistant.markProposal(reviewRequest.patientId, reviewRequest.messageId, 'reviewing')
        setReviewSource(reviewRequest)
      }
      setReviewRequest(null)
    })
  }, [reviewRequest, location.pathname, patientId, controller, assistant])
  async function confirmEdits() {
    const saved = await controller.confirmEdits()
    if (saved?.id) {
      invalidateSaved(saved.id)
      if (reviewSource) assistant.markProposal(reviewSource.patientId, reviewSource.messageId, 'saved')
      setReviewSource(null)
    }
    return saved
  }
  function discardEdits() {
    controller.discardEdits()
    if (reviewSource) assistant.markProposal(reviewSource.patientId, reviewSource.messageId, 'discarded')
    setReviewSource(null)
  }
  const blocker = useBlocker(({ currentLocation, nextLocation }) => {
    if (currentLocation.pathname === nextLocation.pathname && currentLocation.search === nextLocation.search) return false
    if ((hasDraft || assistant.hasUnsaved) && isDemoPath(currentLocation.pathname) !== isDemoPath(nextLocation.pathname)) return true
    if (pageGuardRef.current.dirty || pageGuardRef.current.busy || dirtyFields.size > 0) return true
    if (controller.labImportActive && isTaskPath(currentLocation.pathname)) return true
    if (controller.isBusy() || assistant.busy) return true
    const nextId = new URLSearchParams(nextLocation.search).get('patient')
    return hasDraft && isTaskPath(nextLocation.pathname) && nextId !== patientId || (hasDraft || assistant.hasUnsaved) && !/^\/(demo\/)?(home|add|app|patients|dashboard|record|analytics|follow-up|settings|models|donate)(\/|$)/.test(nextLocation.pathname)
  })
  const refreshRecord = controller.refreshRecord
  const previousPath = useRef(location.pathname)
  useEffect(() => {
    const returning = isTaskPath(location.pathname) && !isTaskPath(previousPath.current)
    previousPath.current = location.pathname
    if (returning && !reviewRequest) void refreshRecord(hasDraft)
  }, [location.pathname, hasDraft, refreshRecord, reviewRequest])
  const hasUnsaved = hasDraft || pageDirty || pageGuard.busy || assistant.hasUnsaved || assistant.busy
  useEffect(() => {
    if (!hasUnsaved) return
    const preventLoss = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = '' }
    window.addEventListener('beforeunload', preventLoss)
    return () => window.removeEventListener('beforeunload', preventLoss)
  }, [hasUnsaved])
  const taskHref = `/add${patientId ? `?patient=${encodeURIComponent(patientId)}` : ''}`
  return <WorkspaceSession.Provider value={{ ...controller, assistantReview: Boolean(reviewSource), assistant, requestAssistantReview, confirmEdits, discardEdits, startNew: () => { if (busy) return; discardEdits(); setReviewRequest(null); controller.startNew() }, retryLastAction: controller.pendingEdits ? confirmEdits : controller.retryLastAction, taskPatientId: patientId, taskHref, hasDraft, hasUnsaved, hasUncommittedFields: dirtyFields.size > 0, busy, setPageGuard, setFieldDirty }}>
    {children}
    <ConfirmationDialog isOpen={blocker.state === 'blocked'} onCancel={() => blocker.reset?.()} title={locale === 'zh' ? busy ? '正在处理资料' : '还有未保存的资料' : busy ? 'Processing your information' : 'Unsaved information'}>
        <p>{locale === 'zh' ? busy ? '请等待当前操作完成，再切换任务。' : '继续会丢弃当前任务的未保存内容。你可以先返回完成核对。' : busy ? 'Wait for the current operation before switching tasks.' : 'Continuing discards unsaved information in this task. Return to finish the review.'}</p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <Button autoFocus onPress={() => blocker.reset?.()}>{locale === 'zh' ? '返回任务' : 'Return to task'}</Button>
          {!busy ? <Button kind="danger" onPress={() => { if (!pageDirty) { controller.startNew(); discardEdits(); setReviewRequest(null); assistant.clear() } blocker.proceed?.() }}>{locale === 'zh' ? '放弃并继续' : 'Discard and continue'}</Button> : null}
        </div>
    </ConfirmationDialog>
  </WorkspaceSession.Provider>
}

export function useWorkspaceSession() { return useContext(WorkspaceSession) }

/** Several cells can hold unsubmitted values; each registers its own lifetime. */
export function useFieldExitGuard(dirty: boolean) {
  const id = useId()
  const setFieldDirty = useWorkspaceSession()?.setFieldDirty
  useLayoutEffect(() => {
    setFieldDirty?.(id, dirty)
    return () => setFieldDirty?.(id, false)
  }, [id, dirty, setFieldDirty])
}

/** Route forms share the one Router blocker; multiple independent blockers are not supported. */
export function usePageExitGuard(dirty: boolean, busy: boolean) {
  const setPageGuard = useWorkspaceSession()?.setPageGuard
  useLayoutEffect(() => {
    setPageGuard?.({ dirty, busy })
    return () => setPageGuard?.({ dirty: false, busy: false })
  }, [dirty, busy, setPageGuard])
}
