/**
 * [INPUT]: 共享 UI 控件、Lucide SVG；工作台状态、OCR 确认、提取与修改动作、语言与 Demo 模式。
 * [OUTPUT]: ExtractionComposer，极简输入、文件入口、处理状态与可恢复错误。
 * [POS]: 整理首页的输入层；业务与保存由 workspace 控制器负责。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { FileUp as FileUpIcon, LoaderCircle as LoaderCircleIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useDemoSession, useProductPath } from '@/lib/demo-session'
import { getCopy, copy } from '@/lib/copy'
import { useLocale } from '@/lib/locale'
import { SourceDocument } from './source-document'

type ExtractionComposerProps = {
  composerMode?: 'extract' | 'edit'
  error: string | null
  extractionInput: string
  feedback?: string | null
  isExtracting: boolean
  isSaving: boolean
  isLocked?: boolean
  ocrState?: OcrState
  sourceDocument?: File | null
  onConfirmOcrText?: () => void
  onDiscardOcrText?: () => void
  onExtract: () => void
  onExtractAsNew?: () => void
  onImportFile?: (file: File) => void
  onInputChange: (value: string) => void
  onRetry: () => void
  remainingMissingCount: number
  retryMode: 'initial' | 'follow-up' | 'edit' | 'save' | null
  theme: 'dark' | 'light'
}

type OcrState = {
  error: string | null
  isProcessing: boolean
  text: string | null
}

const MAX_EXTRACTION_INPUT_LENGTH = 8000

export function ExtractionComposer({
  composerMode = 'extract', error, extractionInput, feedback, isExtracting, isSaving,
  isLocked = false, ocrState = { error: null, isProcessing: false, text: null },
  onConfirmOcrText, onDiscardOcrText, onExtract, onExtractAsNew, onImportFile,
  onInputChange, onRetry, retryMode, sourceDocument,
}: ExtractionComposerProps) {
  const { locale } = useLocale()
  const demo = useDemoSession()
  const productPath = useProductPath()
  const disabled = isLocked || isExtracting || isSaving || ocrState.isProcessing
  const awaitingSave = retryMode === 'save'
  const isEditMode = composerMode === 'edit'
  const extractLabel = isExtracting
    ? (locale === 'zh' ? '正在整理…' : 'Organizing…')
    : getCopy(isEditMode ? copy.workspace.composer.applyEdit : copy.workspace.composer.extract, locale)
  const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[var(--ff-border-default)] px-4 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50'
  return <section aria-labelledby="composer-title">
    <h2 className="sr-only" id="composer-title">{locale === 'zh' ? (isEditMode ? '补充或更正资料' : '整理报告') : (isEditMode ? 'Update your record' : 'Organize a report')}</h2>
    <div className="ff-composer">
      <label className="sr-only" htmlFor="patient-history-input">{getCopy(copy.workspace.composer.inputLabel, locale)}</label>
      <Textarea
        className="min-h-40 w-full resize-y rounded-none border-0 bg-transparent p-5 text-base leading-7 outline-none focus-visible:ring-0 sm:p-6"
        disabled={disabled || awaitingSave}
        id="patient-history-input"
        maxLength={MAX_EXTRACTION_INPUT_LENGTH}
        onChange={(event) => onInputChange(event.target.value)}
        placeholder={getCopy(copy.workspace.composer.inputPlaceholder, locale)}
        value={extractionInput}
      />
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pb-5">
        {demo ? <Button variant="outline" disabled={disabled || awaitingSave} onClick={() => onImportFile?.(new File([''], '虚构病历示例.txt', { type: 'text/plain' }))} type="button">{locale === 'zh' ? '体验固定识别示例' : 'Preview fixed OCR example'}</Button> :
          <label className={`${button} cursor-pointer focus-within:outline-2 focus-within:outline-[var(--ff-accent-text)]`} data-input-tool="import-record-file">
            <input accept="image/jpeg,image/png,image/gif,image/webp,application/pdf" aria-label={getCopy(copy.workspace.composer.importRecordFile, locale)} className="sr-only" disabled={disabled || awaitingSave} onChange={(event) => { const file = event.currentTarget.files?.[0]; if (file) onImportFile?.(file); event.currentTarget.value = '' }} type="file" />
            <FileUpIcon aria-hidden="true" className="size-[18px]" />
            {getCopy(copy.workspace.composer.importRecordFile, locale)}
          </label>}
        <div className="flex items-center gap-3">
          {extractionInput.length > MAX_EXTRACTION_INPUT_LENGTH * .9 ? <span className="text-sm tabular-nums text-[var(--ff-text-muted)]">{extractionInput.length} / {MAX_EXTRACTION_INPUT_LENGTH}</span> : null}
          <Button variant="contrast" tint="mint" disabled={disabled || awaitingSave || !extractionInput.trim() || extractionInput.length > MAX_EXTRACTION_INPUT_LENGTH} onClick={onExtract} type="button">{isExtracting ? <LoaderCircleIcon aria-hidden="true" className="animate-spin size-[18px]" /> : null}{extractLabel}</Button>
        </div>
      </div>
    </div>
    {feedback ? <p className="mt-4 text-sm text-[var(--ff-accent-success)]" role="status">{feedback}</p> : null}
    {isSaving || ocrState.isProcessing ? <p className="mt-4 text-sm" role="status">{isSaving ? getCopy(copy.workspace.composer.saving, locale) : (locale === 'zh' ? '正在识别文档…' : 'Reading the document…')}</p> : null}
    {ocrState.error || error ? <p className="mt-4 text-sm leading-6 text-[var(--ff-critical)]" role="alert">{ocrState.error || error}</p> : null}
    {retryMode ? <Button variant="outline" className="mt-3" disabled={disabled} onClick={onRetry} type="button">{retryMode === 'save' ? (locale === 'zh' ? '重试保存病历' : 'Retry saving record') : retryMode === 'follow-up' ? getCopy(copy.workspace.composer.retryFollowUp, locale) : retryMode === 'edit' ? getCopy(copy.workspace.composer.retryEdit, locale) : getCopy(copy.workspace.composer.retryInitial, locale)}</Button> : null}
    {ocrState.text ? <section className="mt-6 rounded-xl border border-[var(--ff-border-default)] p-5">
      <h2 className="text-lg font-semibold">{locale === 'zh' ? '核对识别文字' : 'Review recognized text'}</h2>
      <SourceDocument file={sourceDocument} text={ocrState.text} initiallyOpen />
      <div className="mt-4 flex flex-wrap gap-3"><Button tint="mint" disabled={disabled} onClick={onConfirmOcrText} type="button">{locale === 'zh' ? '确认并提取' : 'Confirm and Extract'}</Button><Button variant="ghost" disabled={disabled} onClick={onDiscardOcrText} type="button">{locale === 'zh' ? '丢弃' : 'Discard'}</Button></div>
    </section> : null}
    <details className="mt-4 text-sm text-[var(--ff-text-secondary)]">
      <summary className="w-fit cursor-pointer py-3">{locale === 'zh' ? '整理选项' : 'Options'}</summary>
      <div className="flex flex-wrap gap-3">
        <Link className={button} data-testid="composer-model-settings-link" to={productPath('/models')}>{locale === 'zh' ? '模型设置' : 'Model settings'}</Link>
        {isEditMode && onExtractAsNew ? <Button variant="outline" disabled={disabled || awaitingSave || !extractionInput.trim()} onClick={onExtractAsNew} type="button">{getCopy(copy.workspace.composer.extractAsNew, locale)}</Button> : null}
      </div>
    </details>
  </section>
}
