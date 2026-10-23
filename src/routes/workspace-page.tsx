/**
 * [INPUT]: 会话工作台控制器、来源预览、字段核对和化验队列。
 * [OUTPUT]: WorkspacePage，添加→核对→显式保存→正式病历读回。
 * [POS]: /add 与兼容 /app；同账号跨页草稿由 WorkspaceSession 保留，独立挂载仍可测试。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { ArchiveSideNav, ClinicalTopBar } from '@/components/app-shell'
import { DemoModeBanner } from '@/components/system/demo-mode-banner'
import { MainShell } from '@/components/system/surfaces'
import { ExtractionComposer } from '@/components/workspace/extraction-composer'
import { FollowUpPanel } from '@/components/workspace/follow-up-panel'
import { LabReportImport } from '@/components/workspace/lab-report-import'
import { ReportPreviewFrame } from '@/components/workspace/report-preview-frame'
import { EditReview } from '@/components/workspace/edit-review'
import { SourceDocumentDialog } from '@/components/workspace/source-document'
import { DEMO_INTAKE_TEXT } from '@/lib/demo-fixtures'
import { useDemoSession, useProductPath } from '@/lib/demo-session'
import { MAX_FOLLOW_UP_ROUNDS } from '@/lib/extraction'
import { useLocale } from '@/lib/locale'
import { useTheme } from '@/lib/theme'
import { sidebarOffsetClass, topBarOffsetClass } from '@/lib/theme/tokens'
import { getWorkspaceComposerMode } from '@/lib/workspace/state'
import { useWorkspaceController } from '@/lib/workspace/use-workspace-controller'
import { useWorkspaceSession } from '@/lib/workspace/session'

type Props = { isSigningOut?: boolean; onSignOut?: () => void; userIsAnonymous?: boolean; userLabel?: string }
type Controller = ReturnType<typeof useWorkspaceController>
export function WorkspacePage(props: Props) {
  const shared = useWorkspaceSession()
  return shared ? <WorkspaceView {...props} controller={shared} /> : <StandaloneWorkspace {...props} />
}
function StandaloneWorkspace(props: Props) {
  const [params] = useSearchParams()
  const controller = useWorkspaceController(params.get('patient'))
  return <WorkspaceView {...props} controller={controller} />
}
function WorkspaceView({ controller, ...identity }: Props & { controller: Controller }) {
  const hasUncommittedFields = useWorkspaceSession()?.hasUncommittedFields ?? false
  const [params, setParams] = useSearchParams()
  const demo = useDemoSession()
  const productPath = useProductPath()
  const navigate = useNavigate()
  const patientId = params.get('patient')
  const { locale } = useLocale()
  const { theme } = useTheme()
  const zh = locale === 'zh'
  const { currentQuestion, pendingReview, pendingEdits, recentRecord, confirmRecord, startNew, editFeedback, error, extractionInput, confirmOcrText, discardOcrText, followUpAnswers, handleFieldCommit, importMedicalDocument, isExtracting, isSaving, ocr, sourceDocument, record, remainingMissing, retryLastAction, retryMode, runFollowUpExtraction, submitComposerInput, setExtractionInput, labImportActive, onLabActiveChange, reloadAfterLabSave, userId, confirmEdits, discardEdits } = controller
  const [discarding, setDiscarding] = useState(false)
  const task = params.get('task') === 'labs' ? 'labs' : 'record'
  const busy = controller.isRefreshing || isExtracting || isSaving || ocr.isProcessing || labImportActive
  const locked = controller.recordOutdated || busy || hasUncommittedFields || Boolean(pendingEdits) || Boolean(patientId && !record)
  const hasSavedRecord = Boolean(record?.id && !pendingReview)
  const name = record?.basicInfo?.name || record?.basicInfo?.tumorType || (zh ? '姓名待填写' : 'Name not recorded')
  const chooseTask = (next: string) => { const updated = new URLSearchParams(params); if (next === 'labs') updated.set('task', 'labs'); else updated.delete('task'); setParams(updated, { replace: true }) }
  async function saveAndRead() { if (hasUncommittedFields) return; const saved = await confirmRecord(); if (saved?.id) { if (!patientId) startNew(); navigate(productPath(`/record/${saved.id}`)) } }
  return <div className="min-h-screen bg-[var(--ff-surface-base)] text-[var(--ff-text-primary)]">
    <ClinicalTopBar theme={theme} withRail />
    <ArchiveSideNav dark={theme === 'dark'} {...identity} />
    <MainShell className={`${topBarOffsetClass} ${sidebarOffsetClass} min-h-screen`} theme={theme}>
      <div className="ff-page-content t-route-reveal max-w-[960px]">
        {demo ? <DemoModeBanner /> : null}
        <div className="ff-task-heading"><h1>{pendingReview ? (zh ? '核对病历' : 'Review your record') : task === 'labs' ? (zh ? '添加化验报告' : 'Add lab reports') : (zh ? '添加资料' : 'Add information')}</h1>{record ? <span className="text-[var(--ff-text-secondary)]">{name}</span> : null}</div>
        {!pendingReview ? <div aria-label={zh ? '资料类型' : 'Information type'} className="ff-segmented mb-6 text-sm">
          <Button variant="ghost" size="content" aria-pressed={task === 'record'} disabled={locked} onClick={() => chooseTask('record')}>{zh ? '病历与文字' : 'Medical records & text'}</Button>
          <Button variant="ghost" size="content" aria-pressed={task === 'labs'} disabled={locked || Boolean(ocr.text)} onClick={() => chooseTask('labs')}>{zh ? '化验报告' : 'Lab reports'}</Button>
        </div> : null}
        {controller.recordOutdated ? <div className="mb-6 flex flex-wrap items-center gap-3"><Button variant="outline" disabled={busy} onClick={() => void controller.refreshRecord(true)}>{zh ? '重试读取' : 'Retry reading'}</Button><Button variant="ghost" disabled={busy} onClick={() => setDiscarding(true)}>{zh ? '放弃草稿并重新读取' : 'Discard draft and reload'}</Button></div> : null}
        <div hidden={task !== 'record'}>
          <details open={!pendingReview} className="mb-6">
            {pendingReview ? <summary className="mb-5 cursor-pointer py-2 text-[var(--ff-text-secondary)]">{zh ? '补充或更正资料' : 'Add or correct information'}</summary> : null}
            <ExtractionComposer composerMode={getWorkspaceComposerMode(record)} error={pendingReview ? null : error} feedback={editFeedback} extractionInput={extractionInput} isExtracting={isExtracting} isSaving={isSaving} isLocked={locked} ocrState={ocr} sourceDocument={sourceDocument} onConfirmOcrText={() => void confirmOcrText()} onDiscardOcrText={discardOcrText} onExtract={() => void submitComposerInput()} onImportFile={(file) => void importMedicalDocument(file)} onInputChange={setExtractionInput} onRetry={() => void (retryMode === 'save' && !pendingEdits ? saveAndRead() : retryLastAction())} remainingMissingCount={remainingMissing.length} retryMode={pendingReview && !pendingEdits && retryMode === 'save' ? null : retryMode} theme={theme} />
            {demo ? <Button variant="ghost" className="mt-3" disabled={locked} onClick={() => setExtractionInput(DEMO_INTAKE_TEXT)}>{zh ? '填入虚构示例' : 'Use fictional example'}</Button> : null}
          </details>
          {pendingReview && error ? <p role="alert" className="mb-5 text-[var(--ff-critical)]">{error}</p> : null}
          {pendingEdits && record ? <EditReview record={record} edits={pendingEdits} busy={busy} onConfirm={() => void confirmEdits()} onDiscard={discardEdits} /> : null}
          {record ? <section className="mt-6 space-y-6">
            {pendingReview ? <div className="flex flex-wrap items-center justify-between gap-3"><p>{zh ? '确认患者归属与字段内容后保存。' : 'Check the patient and fields before saving.'}</p><SourceDocumentDialog file={sourceDocument} text={ocr.text || extractionInput} /></div> : null}
            <ReportPreviewFrame followUpCount={Math.min(MAX_FOLLOW_UP_ROUNDS, followUpAnswers.length)} isExtracting={isExtracting} isSaving={isSaving} isLocked={controller.recordOutdated || controller.isRefreshing || labImportActive || ocr.isProcessing || Boolean(pendingEdits) || retryMode === 'save'} onCommitField={handleFieldCommit} record={record} recordDetailsHref={hasSavedRecord ? productPath(`/record/${record.id}`) : undefined} remainingMissing={remainingMissing} setReportRef={() => undefined} theme={theme} />
            {currentQuestion ? <details className="border-t border-[var(--ff-border-default)] pt-4"><summary className="cursor-pointer py-2">{zh ? `补充缺失信息（${remainingMissing.length}）` : `Complete missing details (${remainingMissing.length})`}</summary><FollowUpPanel busy={locked} currentQuestion={currentQuestion} onSubmit={(value) => void runFollowUpExtraction(value)} theme={theme} /></details> : null}
            {pendingReview ? <div className="ff-task-actions"><Button tint="mint" disabled={locked} onClick={() => void saveAndRead()}>{isSaving ? (zh ? '正在保存…' : 'Saving…') : retryMode === 'save' ? (zh ? '重试保存病历' : 'Retry saving record') : (zh ? '确认并保存病历' : 'Confirm and save record')}</Button><Button variant="ghost" disabled={locked} onClick={() => setDiscarding(true)}>{zh ? '放弃草稿' : 'Discard draft'}</Button></div> : <Button asChild variant="ghost" className="mt-4"><Link to={productPath('/add')}>{zh ? '建立另一份病历' : 'Create another record'}</Link></Button>}
          </section> : null}
        </div>
        <div hidden={task !== 'labs'}>
          <LabReportImport disabled={controller.recordOutdated || controller.isRefreshing || isExtracting || isSaving || ocr.isProcessing || Boolean(ocr.text) || pendingReview || Boolean(pendingEdits) || retryMode === 'save'} key={`${userId}:${patientId}:${record?.id}`} onActiveChange={onLabActiveChange} onSaved={reloadAfterLabSave} record={hasSavedRecord ? record : null} theme={theme} />
          {!hasSavedRecord ? <Button variant="outline" asChild className="mt-5"><Link to={productPath('/patients?select=labs')}>{zh ? '选择已有病历' : 'Choose a patient record'}</Link></Button> : <Button variant="ghost" asChild className="mt-5"><Link to={productPath(`/analytics/${record!.id}`)}>{zh ? '查看已保存的检查' : 'View saved results'}</Link></Button>}
        </div>
        {!record && recentRecord?.id ? <div className="mt-10 border-t border-[var(--ff-border-default)] pt-6"><Button variant="ghost" asChild><Link to={productPath(`/add?patient=${recentRecord.id}`)}>{zh ? '继续整理：' : 'Continue: '}{recentRecord.basicInfo?.name || recentRecord.basicInfo?.tumorType || (zh ? '最近病历' : 'Recent record')}</Link></Button></div> : null}
      </div>
    </MainShell>
    <AlertDialog open={discarding} onOpenChange={setDiscarding}><AlertDialogContent><AlertDialogTitle>{zh ? '放弃本次草稿？' : 'Discard this draft?'}</AlertDialogTitle><AlertDialogDescription>{zh ? '未保存的内容会被清除，原有病历不受影响。' : 'Unsaved information will be cleared. Your saved records remain unchanged.'}</AlertDialogDescription><div className="ff-task-actions justify-end"><AlertDialogCancel asChild><Button variant="outline">{zh ? '返回核对' : 'Return to review'}</Button></AlertDialogCancel><Button variant="destructive" onClick={() => { startNew(); setDiscarding(false); if (patientId) navigate(productPath(`/record/${patientId}`)) }}>{zh ? '确认放弃' : 'Discard'}</Button></div></AlertDialogContent></AlertDialog>
  </div>
}
