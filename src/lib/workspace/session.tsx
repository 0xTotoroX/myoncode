/**
 * [INPUT]: 同账号下的工作台控制器、Router 与本次会话。
 * [OUTPUT]: WorkspaceSessionProvider、useWorkspaceSession。
 * [POS]: 页面之间保留文字/病历核对草稿；原文件只在内存，刷新前提醒，切账号卸载。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useBlocker, useLocation } from 'react-router-dom'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { useLocale } from '@/lib/locale'
import { isDemoPath } from '@/lib/demo-routes'
import { useWorkspaceController } from './use-workspace-controller'

type PageGuard = { dirty: boolean; busy: boolean }
type Session = ReturnType<typeof useWorkspaceController> & { taskPatientId: string | null; taskHref: string; hasDraft: boolean; hasUnsaved: boolean; hasUncommittedFields: boolean; busy: boolean; setPageGuard: (guard: PageGuard) => void; setFieldDirty: (id: string, dirty: boolean) => void }
const WorkspaceSession = createContext<Session | null>(null)
const isTaskPath = (path: string) => /^(\/demo)?\/(add|app)$/.test(path)

export function WorkspaceSessionProvider({ children }: { children: ReactNode }) {
  const location = useLocation()
  const { locale } = useLocale()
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
  const busy = controllerBusy || pageGuard.busy
  const hasDraft = Boolean(controller.pendingReview || controller.extractionInput.trim() || controller.ocr.text || controller.pendingEdits?.length || controller.retryMode || controllerBusy || controller.labImportActive)
  const blocker = useBlocker(({ currentLocation, nextLocation }) => {
    if (currentLocation.pathname === nextLocation.pathname && currentLocation.search === nextLocation.search) return false
    if (hasDraft && isDemoPath(currentLocation.pathname) !== isDemoPath(nextLocation.pathname)) return true
    if (pageGuardRef.current.dirty || pageGuardRef.current.busy || dirtyFields.size > 0) return true
    if (controller.labImportActive && isTaskPath(currentLocation.pathname)) return true
    if (controller.isBusy()) return true
    const nextId = new URLSearchParams(nextLocation.search).get('patient')
    return hasDraft && (isTaskPath(nextLocation.pathname) && nextId !== patientId || !/^\/(demo\/)?(home|add|app|patients|dashboard|record|analytics|follow-up|settings|models|donate)(\/|$)/.test(nextLocation.pathname))
  })
  const refreshRecord = controller.refreshRecord
  const previousPath = useRef(location.pathname)
  useEffect(() => {
    const returning = isTaskPath(location.pathname) && !isTaskPath(previousPath.current)
    previousPath.current = location.pathname
    if (returning) void refreshRecord(hasDraft)
  }, [location.pathname, hasDraft, refreshRecord])
  const hasUnsaved = hasDraft || pageDirty || pageGuard.busy
  useEffect(() => {
    if (!hasUnsaved) return
    const preventLoss = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = '' }
    window.addEventListener('beforeunload', preventLoss)
    return () => window.removeEventListener('beforeunload', preventLoss)
  }, [hasUnsaved])
  const taskHref = `/add${patientId ? `?patient=${encodeURIComponent(patientId)}` : ''}`
  return <WorkspaceSession.Provider value={{ ...controller, taskPatientId: patientId, taskHref, hasDraft, hasUnsaved, hasUncommittedFields: dirtyFields.size > 0, busy, setPageGuard, setFieldDirty }}>
    {children}
    <AlertDialog open={blocker.state === 'blocked'}>
      <AlertDialogContent>
        <AlertDialogTitle>{locale === 'zh' ? busy ? '正在处理资料' : '还有未保存的资料' : busy ? 'Processing your information' : 'Unsaved information'}</AlertDialogTitle>
        <AlertDialogDescription>{locale === 'zh' ? busy ? '请等待当前操作完成，再切换任务。' : '继续会丢弃当前任务的未保存内容。你可以先返回完成核对。' : busy ? 'Wait for the current operation before switching tasks.' : 'Continuing discards unsaved information in this task. Return to finish the review.'}</AlertDialogDescription>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <AlertDialogCancel asChild><Button variant="outline" onClick={() => blocker.reset?.()}>{locale === 'zh' ? '返回任务' : 'Return to task'}</Button></AlertDialogCancel>
          {!busy ? <Button variant="destructive" onClick={() => { if (!pageDirty) controller.startNew(); blocker.proceed?.() }}>{locale === 'zh' ? '放弃并继续' : 'Discard and continue'}</Button> : null}
        </div>
      </AlertDialogContent>
    </AlertDialog>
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
