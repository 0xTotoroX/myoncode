/**
 * [INPUT]: 会话工作台控制器、来源预览、字段核对和化验队列。
 * [OUTPUT]: WorkspacePage，添加→核对→显式保存→正式病历读回。
 * [POS]: /add 与兼容 /app；同账号跨页草稿由 WorkspaceSession 保留，独立挂载仍可测试。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button, ConfirmationDialog, SegmentedControl, WorkspaceHeading } from '@/design-system'
import { ProductLayout } from '@/components/product/product-layout'
import { PatientAssistant } from '@/components/product/patient-assistant'
import { ExtractionComposer } from '@/components/workspace/extraction-composer'
import { FollowUpPanel } from '@/components/workspace/follow-up-panel'
import { LabReportImport } from '@/components/workspace/lab-report-import'
import { FollowUpImport } from '@/components/workspace/follow-up-import'
import { ReportPreviewFrame } from '@/components/workspace/report-preview-frame'
import { EditReview } from '@/components/workspace/edit-review'
import { SourceDocument } from '@/components/workspace/source-document'
import { DEMO_INTAKE_TEXT } from '@/lib/demo-fixtures'
import { useDemoSession, useProductPath } from '@/lib/demo-session'
import { MAX_FOLLOW_UP_ROUNDS } from '@/lib/extraction'
import { useLocale } from '@/lib/locale'
import { useTheme } from '@/lib/theme'
import { getWorkspaceComposerMode } from '@/lib/workspace/state'
import { useWorkspaceController } from '@/lib/workspace/use-workspace-controller'
import { useWorkspaceSession } from '@/lib/workspace/session'
import { useInvalidateSavedPatient } from '@/lib/product-queries'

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
  const invalidateSaved = useInvalidateSavedPatient()
  const hasUncommittedFields = useWorkspaceSession()?.hasUncommittedFields ?? false
  const assistantReview = useWorkspaceSession()?.assistantReview ?? false
  const assistantBusy = useWorkspaceSession()?.assistant.busy ?? false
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
  const [reviewPane, setReviewPane] = useState('fields')
  const ComposerContainer = pendingReview ? 'details' : 'div'
  const task = params.get('task') === 'labs' ? 'labs' : params.get('task') === 'follow-ups' ? 'follow-ups' : 'record'
  const busy = assistantBusy || controller.isRefreshing || isExtracting || isSaving || ocr.isProcessing || labImportActive
  const locked = controller.recordOutdated || busy || hasUncommittedFields || Boolean(pendingEdits) || Boolean(patientId && !record)
  const hasSavedRecord = Boolean(record?.id && !pendingReview)
  const chooseTask = (next: string) => { const updated = new URLSearchParams(params); if (next === 'labs' || next === 'follow-ups') updated.set('task', next); else updated.delete('task'); setParams(updated, { replace: true }) }
  async function saveAndRead() { if (hasUncommittedFields) return; const saved = await confirmRecord(); if (saved?.id) { invalidateSaved(saved.id); if (!patientId) startNew(); navigate(productPath(`/record/${saved.id}`)) } }
  async function confirmChanges() { const saved = await confirmEdits(); if (assistantReview && saved?.id) navigate(productPath(`/record/${saved.id}`)) }
  return <ProductLayout {...identity} assistant={record?.id && !pendingReview ? <PatientAssistant record={record}/> : undefined} patientName={record?.basicInfo?.name}>

      <div className={`product-page ${pendingReview ? 'workspace-review' : 'workspace-intake'}`}>

        <WorkspaceHeading title={pendingEdits ? (zh ? '核对修改' : 'Review changes') : pendingReview ? (zh ? '核对病历' : 'Review your record') : task === 'labs' ? (labImportActive ? (zh ? '核对化验报告' : 'Review lab reports') : (zh ? '添加化验报告' : 'Add lab reports')) : (zh ? '添加资料' : 'Add information')}/>
        {!pendingEdits && !pendingReview && !labImportActive ? <div aria-label={zh ? '资料类型' : 'Information type'} className="intake-task-tabs mb-6 text-sm">
          <Button kind="ghost" aria-pressed={task === 'record'} isDisabled={locked} onPress={() => chooseTask('record')}>{zh ? '病历与文字' : 'Medical records & text'}</Button>
          <Button kind="ghost" aria-pressed={task === 'labs'} isDisabled={locked || Boolean(ocr.text)} onPress={() => chooseTask('labs')}>{zh ? '化验报告' : 'Lab reports'}</Button>
          <Button kind="ghost" aria-pressed={task === 'follow-ups'} isDisabled={locked || Boolean(ocr.text)} onPress={() => chooseTask('follow-ups')}>{zh ? '随访与影像' : 'Visits & imaging'}</Button>
        </div> : null}
        {controller.recordOutdated ? <div className="mb-6 flex flex-wrap items-center gap-3"><Button isDisabled={busy} onPress={() => void controller.refreshRecord(true)}>{zh ? '重试读取' : 'Retry reading'}</Button><Button kind="ghost" isDisabled={busy} onPress={() => setDiscarding(true)}>{zh ? '放弃草稿并重新读取' : 'Discard draft and reload'}</Button></div> : null}
        <div hidden={task !== 'record'}>
          <ComposerContainer className="mb-6" hidden={Boolean(pendingEdits)}>
            {pendingReview ? <summary className="mb-5 cursor-pointer py-2 text-[var(--muted)]">{zh ? '补充或更正资料' : 'Add or correct information'}</summary> : null}
            <ExtractionComposer composerMode={getWorkspaceComposerMode(record)} error={pendingReview ? null : error} feedback={editFeedback} extractionInput={extractionInput} isExtracting={isExtracting} isSaving={isSaving} isLocked={locked} ocrState={ocr} sourceDocument={sourceDocument} onConfirmOcrText={() => void confirmOcrText()} onDiscardOcrText={discardOcrText} onExtract={() => void submitComposerInput()} onImportFile={(file) => void importMedicalDocument(file)} onInputChange={setExtractionInput} onRetry={() => void (retryMode === 'save' && !pendingEdits ? saveAndRead() : retryLastAction())} remainingMissingCount={remainingMissing.length} retryMode={pendingReview && !pendingEdits && retryMode === 'save' ? null : retryMode} theme={theme} />
            {demo ? <Button kind="ghost" className="mt-3" isDisabled={locked} onPress={() => setExtractionInput(DEMO_INTAKE_TEXT)}>{zh ? '填入病历资料' : 'Fill record information'}</Button> : null}
          </ComposerContainer>
          {(pendingReview || pendingEdits) && error ? <p role="alert" className="mb-5 text-[var(--danger)]">{error}</p> : null}
          {pendingEdits && record ? <><EditReview showHeading={false} record={record} edits={pendingEdits} busy={busy} confirmDisabled={controller.recordOutdated} onConfirm={() => void confirmChanges()} onDiscard={discardEdits} /><Link className="intake-link mt-4" to={productPath(`/record/${record.id}`)}>{zh ? '查看原病历' : 'View saved record'}</Link></> : null}
          {record && !pendingEdits ? <section className="mt-6 space-y-6">
            {pendingReview && <div className="workspace-review-tabs"><SegmentedControl label={zh ? '核对内容' : 'Review content'} value={reviewPane} onChange={setReviewPane} items={[{ id:'fields', label:zh?'核对字段':'Fields' },{ id:'source',label:zh?'原始资料':'Source' }]}/></div>}
            <div className={pendingReview ? 'workspace-review-grid' : undefined}>
              {pendingReview && <aside className="workspace-review-pane workspace-review-source" data-active={reviewPane === 'source'} aria-label={zh ? '原始资料' : 'Source'}><SourceDocument file={sourceDocument} text={ocr.text || extractionInput} inline/></aside>}
              <div className="workspace-review-pane" data-active={!pendingReview || reviewPane === 'fields'}><ReportPreviewFrame followUpCount={Math.min(MAX_FOLLOW_UP_ROUNDS, followUpAnswers.length)} isExtracting={isExtracting} isSaving={isSaving} isLocked={assistantBusy || controller.recordOutdated || controller.isRefreshing || labImportActive || ocr.isProcessing || Boolean(pendingEdits) || retryMode === 'save'} onCommitField={handleFieldCommit} record={record} recordDetailsHref={hasSavedRecord ? productPath(`/record/${record.id}`) : undefined} remainingMissing={remainingMissing} setReportRef={() => undefined} theme={theme} /></div>
            </div>
            {currentQuestion ? <details className="border-t border-[var(--border)] pt-4"><summary className="cursor-pointer py-2">{zh ? `补充缺失信息（${remainingMissing.length}）` : `Complete missing details (${remainingMissing.length})`}</summary><FollowUpPanel busy={locked} currentQuestion={currentQuestion} onSubmit={(value) => void runFollowUpExtraction(value)} theme={theme} /></details> : null}
            {pendingReview ? <div className="workspace-review-actions"><Button tint="#6C9A80" isDisabled={locked} onPress={() => void saveAndRead()}>{isSaving ? (zh ? '正在保存…' : 'Saving…') : retryMode === 'save' ? (zh ? '重试保存病历' : 'Retry saving record') : (zh ? '确认并保存病历' : 'Confirm and save record')}</Button><Button kind="ghost" isDisabled={locked} onPress={() => setDiscarding(true)}>{zh ? '放弃草稿' : 'Discard draft'}</Button></div> : <Link className="intake-link mt-4" to={productPath('/add')}>{zh ? '建立另一份病历' : 'Create another record'}</Link>}
          </section> : null}
        </div>
        {task === 'labs' && <div>
          <LabReportImport disabled={assistantBusy || controller.recordOutdated || controller.isRefreshing || isExtracting || isSaving || ocr.isProcessing || Boolean(ocr.text) || pendingReview || Boolean(pendingEdits) || retryMode === 'save'} key={`${userId}:${patientId}:${record?.id}`} onActiveChange={onLabActiveChange} onSaved={async (...args) => { await reloadAfterLabSave(...args); if (record?.id) invalidateSaved(record.id) }} record={hasSavedRecord ? record : null} theme={theme} />
          {!hasSavedRecord ? <Link className="intake-link mt-5" to={productPath('/patients?select=labs')}>{zh ? '选择已有病历' : 'Choose a patient record'}</Link> : <Link className="intake-link mt-5" to={productPath(`/analytics/${record!.id}`)}>{zh ? '查看已保存的检查' : 'View saved results'}</Link>}
        </div>}
        {task === 'follow-ups' && <div>
          <FollowUpImport disabled={assistantBusy || controller.recordOutdated || controller.isRefreshing || isExtracting || isSaving || ocr.isProcessing || Boolean(ocr.text) || pendingReview || Boolean(pendingEdits) || retryMode === 'save'} key={`${userId}:${patientId}:${record?.id}`} onActiveChange={onLabActiveChange} onSaved={invalidateSaved} record={hasSavedRecord ? record : null}/>
          {!hasSavedRecord && <Link className="intake-link mt-5" to={productPath('/patients?select=follow-ups')}>{zh ? '选择已有病历' : 'Choose a patient record'}</Link>}
        </div>}
        {!record && recentRecord?.id ? <div className="mt-10 border-t border-[var(--border)] pt-6"><Link className="intake-link" to={productPath(`/add?patient=${recentRecord.id}`)}>{zh ? '继续整理：' : 'Continue: '}{recentRecord.basicInfo?.name || recentRecord.basicInfo?.tumorType || (zh ? '最近病历' : 'Recent record')}</Link></div> : null}
      </div>

    <ConfirmationDialog isOpen={discarding} onCancel={() => setDiscarding(false)} title={zh ? '放弃本次草稿？' : 'Discard this draft?'}><p>{zh ? '未保存的内容会被清除，原有病历不受影响。' : 'Unsaved information will be cleared. Your saved records remain unchanged.'}</p><div className="workspace-review-actions justify-end"><Button autoFocus onPress={() => setDiscarding(false)}>{zh ? '返回核对' : 'Return to review'}</Button><Button kind="danger" onPress={() => { startNew(); setDiscarding(false); if (patientId) navigate(productPath(`/record/${patientId}`)) }}>{zh ? '确认放弃' : 'Discard'}</Button></div></ConfirmationDialog>
  </ProductLayout>
}
