/**
 * [INPUT]: react 状态与现有档案/统计/分享展示、Demo 内存会话、真实持久化和字段编辑队列。
 * [OUTPUT]: RecordPage，复用正式病历编辑和导出；Demo 读写内存并展示固定 AI/分享预览。
 * [POS]: 病历页路由编排，真实与演示数据只在服务边界分流。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useDemoSession, useProductPath } from '@/lib/demo-session'
import { useLocation, useParams } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { RecordDossier } from '@/components/record/record-dossier'
import { ArchiveSideNav, ClinicalTopBar } from '@/components/app-shell'
import { demoClinicalAnalysisResult, demoLabAnalyticsRecord } from '@/components/analytics/demo-lab-analytics'
import type { RecordSharePanelState } from '@/components/record/RecordSharePanel'
import { labels } from '@/components/record/record-copy'
import type { ExportFormat } from '@/components/record/types'
import { DemoModeBanner } from '@/components/system/demo-mode-banner'
import { MainShell } from '@/components/system/surfaces'
import { analyzePatientRecord, ClinicalAnalysisParseError, type ClinicalAnalysisResult } from '@/lib/clinical-analysis'
import { useLocale } from '@/lib/locale'
import { getOnlineRequiredMessage, isOnlineRequiredError } from '@/lib/network-status'
import { createRecordEditQueue } from '@/lib/records/record-edit-queue'
import { persistPatientRecord } from '@/lib/records/patient-record-storage'
import { type PatientRecordEdit } from '@/lib/records/record-editing'
import { createRecordShare, listRecordShares, revokeRecordShare, type RecordShare } from '@/lib/records/record-sharing'
import { usePageExitGuard } from '@/lib/workspace/session'
import { deriveAccentStops } from '@/lib/accent'
import { useTheme } from '@/lib/theme'
import { shellWideContentClass, sidebarOffsetClass, topBarOffsetClass } from '@/lib/theme/tokens'
import type { PatientFieldTarget, PatientRangeTarget, PatientRecord } from '@/types/patient'

import { loadDemoPatientRecord } from './demo-mode.logic'
import { getActiveRecordLoadState, loadPatientRecordById, type RecordLoadState } from './record-page.logic'
import { RecordPageContent, type RecordExportState, type RecordSaveState, type RecordViewMode } from './record-page.view'

type RecordPageProps = {
  isSigningOut?: boolean
  onSignOut?: () => void
  userIsAnonymous?: boolean
  userId?: string
  userLabel?: string
}

function fieldKey(target: PatientFieldTarget) {
  return `${target.section}:${target.section === 'treatmentLine' ? target.lineNumber : ''}:${target.field}`
}

function isPresentValue(value: string) {
  return /^(今|至今|现在|present|ongoing)$/i.test(value.trim())
}

function getDemoSharePreviewUrl() {
  if (typeof window === 'undefined' || !window.location?.origin) {
    return '/demo/record'
  }

  return `${window.location.origin}/demo/record`
}

function getDemoSharePreviewState(): RecordSharePanelState {
  return {
    createdUrl: null,
    error: null,
    isCreating: false,
    isLoading: false,
    revokingShareId: null,
    shares: [
      {
        createdAt: '2026-05-13T00:00:00.000Z',
        expiresAt: '2099-12-31T23:59:59.000Z',
        id: 'demo-share-preview',
        patientId: 'demo',
      },
    ],
  }
}

function getInitialClinicalAnalysisState(demoRoute: boolean) {
  return {
    error: null,
    isLoading: false,
    result: demoRoute ? demoClinicalAnalysisResult : null,
  }
}

export function parseRecordRangeEdits(target: PatientRangeTarget, value: string): PatientRecordEdit[] {
  const normalized = value.trim().replace(/\s+/g, '')
  const rangeMatch = normalized.match(/^(.+?)(?:-|–|—|~|至|到)(.+)$/)
  const startValue = (rangeMatch?.[1] ?? normalized).replace(/起$/, '')
  const rawEndValue = rangeMatch?.[2] ?? ''
  const endValue = isPresentValue(rawEndValue) ? '' : rawEndValue.replace(/起$/, '')
  const edits: PatientRecordEdit[] = []

  if (startValue) {
    edits.push({ target: target.start, value: startValue })
  }

  if (target.end) {
    edits.push({ target: target.end, value: endValue })
  }

  return edits
}

export function RecordPage({ isSigningOut, onSignOut, userId, userIsAnonymous, userLabel }: RecordPageProps) {
  const { id = 'demo' } = useParams()
  const demoSession = useDemoSession()?.session
  const productPath = useProductPath()
  const location = useLocation()
  const { locale } = useLocale()
  const localeRef = useRef(locale)
  useEffect(() => { localeRef.current = locale }, [locale])
  const { theme, accent } = useTheme()
  const paperAccent = deriveAccentStops(accent, 'light')
  const recordRef = useRef<HTMLDivElement>(null)
  const previewRef = useRef<HTMLDivElement>(null)
  const [exportPreview, setExportPreview] = useState<{ record: PatientRecord; analysis: ClinicalAnalysisResult | null } | null>(null)
  const exportBusyRef = useRef(false)
  const actionScope = useRef(Symbol())
  useEffect(() => {
    actionScope.current = Symbol()
    exportBusyRef.current = false
    setExportPreview(null)
    setExportState({ error: null, format: null, isExporting: false })
    return () => { actionScope.current = Symbol() }
  }, [id, userId, demoSession])
  const editQueueRef = useRef<ReturnType<typeof createRecordEditQueue> | null>(null)
  const failedEditsRef = useRef(new Map<string, PatientRecordEdit>())
  const editVersionsRef = useRef(new Map<string, symbol>())
  const publicDemoRoute = location.pathname.startsWith('/demo')
  const demoRoute = publicDemoRoute || id.trim() === 'demo'
  const [recordLoadState, setRecordLoadState] = useState<RecordLoadState>(() => ({
    error: null,
    isLoading: !demoRoute,
    record: null,
    recordId: demoRoute ? null : id,
  }))
  const [exportState, setExportState] = useState<RecordExportState>({
    error: null,
    format: null,
    isExporting: false,
  })
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [recordViewMode, setRecordViewMode] = useState<RecordViewMode>('dossier')
  const [isChartEditing, setIsChartEditing] = useState(false)
  const [demoRecord, setDemoRecord] = useState<PatientRecord>(() => demoSession?.getState().records.find((record) => record.id === id) ?? demoLabAnalyticsRecord)
  const [saveState, setSaveState] = useState<RecordSaveState>({ error: null, status: 'idle' })
  const [clinicalAnalysisState, setClinicalAnalysisState] = useState<{
    error: string | null
    isLoading: boolean
    result: ClinicalAnalysisResult | null
  }>(() => getInitialClinicalAnalysisState(demoRoute))
  const [shareState, setShareState] = useState<{
    createdUrl: string | null
    error: string | null
    isCreating: boolean
    isLoading: boolean
    revokingShareId: string | null
    shares: RecordShare[]
  }>({
    createdUrl: null as string | null,
    error: null as string | null,
    isCreating: false,
    isLoading: false,
    revokingShareId: null as string | null,
    shares: [],
  })
  usePageExitGuard(isChartEditing || failedEditsRef.current.size > 0, saveState.status === 'saving' || exportState.isExporting)
  const dark = theme === 'dark'

  useEffect(() => {
    editQueueRef.current = null
    failedEditsRef.current.clear()
    editVersionsRef.current.clear()
    setIsChartEditing(false)
    setSaveState({ error: null, status: 'idle' })
    if (demoRoute) {
      let active = true

      void (demoSession ? demoSession.loadRecord(id).then((record) => ({ record })) : loadDemoPatientRecord()).then(({ record }) => {
        if (!active) {
          return
        }

        setDemoRecord(record)
      })

      return () => {
        active = false
        editQueueRef.current = null
      }
    }

    let active = true

    void loadPatientRecordById(id)
      .then((record) => {
        if (!active) {
          return
        }

        setRecordLoadState({
          error: null,
          isLoading: false,
          record,
          recordId: id,
        })
      })
      .catch((error: unknown) => {
        if (!active) {
          return
        }

        setRecordLoadState({
          error: isOnlineRequiredError(error) ? getOnlineRequiredMessage(localeRef.current) : labels[localeRef.current].loadRecordError,
          isLoading: false,
          record: null,
          recordId: id,
        })
      })

    return () => {
      active = false
      editQueueRef.current = null
    }
  }, [demoRoute, id, userId, demoSession, loadAttempt])

  const activeRecordLoadState = getActiveRecordLoadState({ demoRoute, id, recordLoadState })
  const exportSeenRef = useRef(false)
  const exportRecord = demoRoute ? demoRecord : activeRecordLoadState.record
  useEffect(() => {
    if (new URLSearchParams(location.search).get('export') !== '1' || !exportRecord || exportSeenRef.current) return
    exportSeenRef.current = true
    setExportPreview({ record: structuredClone(exportRecord), analysis: null })
  }, [location.search, exportRecord])
  const shareRecordId = demoRoute ? undefined : activeRecordLoadState.record?.id
  const visibleShareState = demoRoute ? getDemoSharePreviewState() : shareRecordId ? shareState : undefined

  useEffect(() => {
    setClinicalAnalysisState(getInitialClinicalAnalysisState(demoRoute))
  }, [demoRoute, id])

  useEffect(() => {
    if (!shareRecordId) {
      setShareState({
        createdUrl: null,
        error: null,
        isCreating: false,
        isLoading: false,
        revokingShareId: null,
        shares: [],
      })
      return undefined
    }

    let active = true

    setShareState((current) => ({
      ...current,
      error: null,
      isLoading: true,
    }))

    void listRecordShares(shareRecordId)
      .then((shares) => {
        if (!active) {
          return
        }

        setShareState((current) => ({
          ...current,
          error: null,
          isLoading: false,
          shares,
        }))
      })
      .catch((error: unknown) => {
        if (!active) {
          return
        }

        setShareState((current) => ({
          ...current,
          error: isOnlineRequiredError(error) ? getOnlineRequiredMessage(locale) : locale === 'zh' ? '读取分享失败，请稍后重试。' : 'Failed to load shares. Please retry.',
          isLoading: false,
        }))
      })

    return () => {
      active = false
    }
  }, [locale, shareRecordId])

  function getEditableRecord() {
    return demoRoute ? demoRecord : activeRecordLoadState.record
  }

  function setEditableRecord(record: PatientRecord) {
    if (demoRoute) {
      setDemoRecord(record)
      return
    }

    setRecordLoadState((current) => ({
      ...current,
      record,
    }))
  }

  async function handleCommitEdits(edits: PatientRecordEdit[]) {
    const record = getEditableRecord()
    if (!record || edits.length === 0) return
    const operation = Symbol()
    for (const edit of edits) editVersionsRef.current.set(fieldKey(edit.target), operation)
    if (!demoRoute && !userId) {
      for (const edit of edits) failedEditsRef.current.set(fieldKey(edit.target), edit)
      setSaveState({ error: locale === 'zh' ? '缺少登录用户，无法保存。' : 'Missing signed-in user.', status: 'error' })
      return
    }
    const queue = editQueueRef.current ?? createRecordEditQueue(record, demoRoute ? (next) => demoSession ? demoSession.saveRecord(next) : Promise.resolve(next) : (next) => persistPatientRecord(next, userId!))
    editQueueRef.current = queue
    setSaveState({ error: null, status: 'saving' })
    try {
      const persistedRecord = await queue.enqueue(edits)
      if (editQueueRef.current !== queue) return
      for (const edit of edits) {
        const key = fieldKey(edit.target)
        if (editVersionsRef.current.get(key) === operation) failedEditsRef.current.delete(key)
      }
      setEditableRecord(persistedRecord)
      setSaveState({ error: failedEditsRef.current.size ? (locale === 'zh' ? '还有修改未保存，请重试。' : 'Some changes remain unsaved. Please retry.') : null, status: queue.pending ? 'saving' : failedEditsRef.current.size ? 'error' : 'saved' })
    } catch (error) {
      if (editQueueRef.current !== queue) return
      for (const edit of edits) {
        const key = fieldKey(edit.target)
        if (editVersionsRef.current.get(key) === operation) failedEditsRef.current.set(key, edit)
      }
      setSaveState({
        error: isOnlineRequiredError(error) ? getOnlineRequiredMessage(locale) : locale === 'zh' ? '这次修改未保存，请重试。' : 'This change was not saved. Please retry.',
        status: queue.pending ? 'saving' : 'error',
      })
    }
  }

  async function handleCommitField(target: PatientFieldTarget, value: string) {
    await handleCommitEdits([{ target, value }])
  }

  async function handleCommitRange(target: PatientRangeTarget, value: string) {
    await handleCommitEdits(parseRecordRangeEdits(target, value))
  }

  function openExportPreview() {
    const record = getEditableRecord()
    if (!record || editQueueRef.current?.pending || saveState.status === 'error' || isChartEditing) return
    setExportState({ error: null, format: null, isExporting: false })
    setExportPreview({ record: structuredClone(record), analysis: structuredClone(clinicalAnalysisState.result) })
  }

  async function handleExport(format: ExportFormat) {
    if (!previewRef.current || !exportPreview || exportBusyRef.current) {
      return
    }

    exportBusyRef.current = true
    const element = previewRef.current
    const scope = actionScope.current
    setExportState({ error: null, format, isExporting: true })

    try {
      const { exportElementAsPdf, exportElementAsPng } = await import('@/lib/export-record')

      if (scope !== actionScope.current) return
      if (format === 'pdf') {
        await exportElementAsPdf(element, () => scope === actionScope.current)
      } else {
        await exportElementAsPng(element, () => scope === actionScope.current)
      }

      if (scope !== actionScope.current) return
      setExportState({
        error: null,
        format: null,
        isExporting: false,
      })
    } catch {
      if (scope !== actionScope.current) return
      setExportState({
        error: labels[locale].exportError,
        format: null,
        isExporting: false,
      })
    } finally { if (scope === actionScope.current) exportBusyRef.current = false }
  }

  function getClinicalAnalysisError(error: unknown) {
    if (isOnlineRequiredError(error)) {
      return getOnlineRequiredMessage(locale)
    }

    if (error instanceof ClinicalAnalysisParseError) {
      return locale === 'zh' ? 'AI 返回内容无法解析，请稍后重试。' : 'The AI response could not be parsed. Please retry.'
    }

    if (error instanceof Error) {
      return locale === 'zh' ? `AI 分析失败：${error.message}` : `AI analysis failed: ${error.message}`
    }

    return locale === 'zh' ? 'AI 分析失败，请稍后重试。' : 'AI analysis failed. Please retry.'
  }

  async function handleClinicalAnalyze() {
    if (demoRoute || !activeRecordLoadState.record || clinicalAnalysisState.isLoading) {
      return
    }

    const scope = actionScope.current
    setClinicalAnalysisState({ error: null, isLoading: true, result: null })

    try {
      const result = await analyzePatientRecord(activeRecordLoadState.record)
      if (scope !== actionScope.current) return
      setClinicalAnalysisState({ error: null, isLoading: false, result })
    } catch (error) {
      if (scope !== actionScope.current) return
      setClinicalAnalysisState({ error: getClinicalAnalysisError(error), isLoading: false, result: null })
    }
  }

  function getShareActionError(error: unknown) {
    if (isOnlineRequiredError(error)) {
      return getOnlineRequiredMessage(locale)
    }

    if (error instanceof Error) {
      return locale === 'zh' ? `分享操作失败：${error.message}` : `Share action failed: ${error.message}`
    }

    return locale === 'zh' ? '分享操作失败，请稍后重试。' : 'Share action failed. Please retry.'
  }

  async function handleCreateShare() {
    if (!shareRecordId || shareState.isCreating) {
      return
    }

    const scope = actionScope.current
    setShareState((current) => ({
      ...current,
      error: null,
      isCreating: true,
    }))

    try {
      const created = await createRecordShare(shareRecordId)
      if (scope !== actionScope.current) return

      setShareState((current) => ({
        ...current,
        createdUrl: created.url,
        error: null,
        isCreating: false,
        shares: [created.share, ...current.shares.filter((share) => share.id !== created.share.id)],
      }))
    } catch (error) {
      if (scope !== actionScope.current) return
      setShareState((current) => ({
        ...current,
        error: getShareActionError(error),
        isCreating: false,
      }))
    }
  }

  function handleCopyShareUrl() {
    const createdUrl = demoRoute ? getDemoSharePreviewUrl() : shareState.createdUrl

    if (!createdUrl) {
      return
    }

    void navigator.clipboard?.writeText(createdUrl)
  }

  async function handleRevokeShare(shareId: string) {
    const scope = actionScope.current
    setShareState((current) => ({
      ...current,
      error: null,
      revokingShareId: shareId,
    }))

    try {
      const revokedShare = await revokeRecordShare(shareId)
      if (scope !== actionScope.current) return

      setShareState((current) => ({
        ...current,
        error: null,
        revokingShareId: null,
        shares: current.shares.map((share) => (share.id === revokedShare.id ? revokedShare : share)),
      }))
    } catch (error) {
      if (scope !== actionScope.current) return
      setShareState((current) => ({
        ...current,
        error: getShareActionError(error),
        revokingShareId: null,
      }))
    }
  }

  return (
    <div className={dark ? 'min-h-screen bg-[var(--ff-surface-base)] text-[var(--ff-text-primary)]' : 'ff-light-record-bg min-h-screen text-[var(--ff-text-primary)]'}>
      <ClinicalTopBar theme={theme} title={locale === 'zh' ? '病历详情' : 'Record Detail'} withRail />
      <ArchiveSideNav
        analyticsHref={productPath(`/analytics/${id}`)}
        dark={dark}
        isSigningOut={isSigningOut}
        onSignOut={onSignOut}
        recordHref={productPath(`/record/${id}`)}
        userIsAnonymous={userIsAnonymous}
        userLabel={userLabel ?? (demoRoute ? 'DEMO_MODE' : id)}
      />
      <MainShell className={`${topBarOffsetClass} ${sidebarOffsetClass} min-h-screen px-4 pb-4 md:px-6 md:pb-6`} theme={theme}>
        <div
          className={`${shellWideContentClass} t-route-reveal mt-5 md:mt-6`}
          data-testid="record-responsive-canvas"
        >
          {demoRoute ? <DemoModeBanner /> : null}
          <RecordPageContent
            activeRecordLoadState={activeRecordLoadState}
            clinicalAnalysisState={clinicalAnalysisState}
            demoRecord={demoRecord}
            demoRoute={demoRoute}
            exportState={exportState}
            isChartEditing={isChartEditing}
            locale={locale}
            onChartEditingChange={(editing) => { if (!editing && (failedEditsRef.current.size || editQueueRef.current?.pending)) return; setIsChartEditing(editing) }}
            onRetrySave={() => void handleCommitEdits([...failedEditsRef.current.values()])}
            onRetryLoad={() => { setRecordLoadState({ error: null, isLoading: true, record: null, recordId: id }); setLoadAttempt((attempt) => attempt + 1) }}
            onClinicalAnalyze={handleClinicalAnalyze}
            onCopyShareUrl={handleCopyShareUrl}
            onCommitField={handleCommitField}
            onCommitRange={handleCommitRange}
            onCreateShare={handleCreateShare}
            onExport={openExportPreview}
            onRevokeShare={(shareId) => void handleRevokeShare(shareId)}
            onViewModeChange={setRecordViewMode}
            recordRef={recordRef}
            saveState={saveState}
            sharePreviewNotice={demoRoute ? (locale === 'zh' ? 'Demo 只展示分享入口形态，不创建真实授权码，也不会写入 record_shares。' : 'Demo previews sharing only. It does not create authorization codes or write record_shares.') : undefined}
            shareState={visibleShareState}
            theme={theme}
            viewMode={recordViewMode}
          />
        </div>
      </MainShell>
      <Dialog open={Boolean(exportPreview)} onOpenChange={(open) => { if (!open && !exportBusyRef.current) setExportPreview(null) }}>
        <DialogContent className="ff-export-dialog" onEscapeKeyDown={(event) => { if (exportBusyRef.current) event.preventDefault() }} onPointerDownOutside={(event) => { if (exportBusyRef.current) event.preventDefault() }}>
          <div className="ff-export-toolbar"><DialogTitle className="text-xl font-semibold">{locale === 'zh' ? '导出预览' : 'Export preview'}</DialogTitle><div className="flex flex-wrap gap-3"><Button tint="mint" disabled={exportState.isExporting} onClick={() => void handleExport('pdf')}>{exportState.format === 'pdf' ? (locale === 'zh' ? '正在生成…' : 'Preparing…') : 'PDF'}</Button><Button variant="outline" disabled={exportState.isExporting} onClick={() => void handleExport('png')}>{exportState.format === 'png' ? (locale === 'zh' ? '正在生成…' : 'Preparing…') : 'PNG'}</Button></div></div>
          {exportState.error ? <p className="my-4 text-[var(--ff-critical)]" role="alert">{exportState.error}</p> : null}
          {exportPreview ? <div className="ff-export-paper" style={{ '--ff-accent-text': paperAccent.text, '--ff-accent-soft': paperAccent.soft, '--ff-accent-warning': paperAccent.warning, '--ff-accent-success': paperAccent.success, '--ff-critical': paperAccent.critical, '--ff-low': paperAccent.low } as CSSProperties}><RecordDossier record={exportPreview.record} recordRef={previewRef} locale={locale} clinicalAnalysisState={{ result: exportPreview.analysis, error: null, isLoading: false }} exportError={null} exportFormat={null} isEditable={false} isExportDisabled isExporting={false} onExport={() => {}} hideActions /></div> : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
