/**
 * [INPUT]: Pearl Button/ConfirmationDialog、删除动作与双语 copy。
 * [OUTPUT]: 有明确确认、焦点管理、请求锁和原位错误的删除按钮。
 * [POS]: 症状/随访条目的共用删除交互，只有确认后才调用存储。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { Button, ConfirmationDialog } from '@/design-system'
import { useState } from 'react'
import { copy, getCopy } from '@/lib/copy'
import { useLocale } from '@/lib/locale'

export function DeleteRecordButton({ disabled, onDelete, testId }: { disabled?: boolean; onDelete: () => Promise<void>; testId: string }) {
  const { locale } = useLocale()
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)

  async function confirmDelete() {
    if (pending) return
    setPending(true)
    setFailed(false)
    try {
      await onDelete()
      setOpen(false)
    } catch {
      setFailed(true)
    } finally {
      setPending(false)
    }
  }

  return (
    <>
        <Button kind="ghost" data-testid={testId} isDisabled={disabled} onPress={() => { setOpen(true); setFailed(false) }} type="button">
          {getCopy(copy.followUp.deleteButton, locale)}
        </Button>
      <ConfirmationDialog title={getCopy(copy.clinicalWorkflow.deleteTitle, locale)} isOpen={open} isBusy={pending} onCancel={() => { setOpen(false); setFailed(false) }}>
          <p>{getCopy(copy.clinicalWorkflow.deleteDescription, locale)}</p>
          {failed ? <p className="mt-3 text-sm text-[var(--danger)]" role="alert">{getCopy(copy.followUp.deleteFailedFeedback, locale)}</p> : null}
          <div className="mt-5 flex justify-end gap-2">
            <Button autoFocus isDisabled={pending} onPress={() => { setOpen(false); setFailed(false) }}>
              {getCopy(copy.followUp.cancelButton, locale)}
            </Button>
            <Button kind="danger" isDisabled={pending} onPress={() => void confirmDelete()} type="button">
              {getCopy(pending ? copy.clinicalWorkflow.deleting : copy.clinicalWorkflow.deleteConfirm, locale)}
            </Button>
          </div>
      </ConfirmationDialog>
    </>
  )
}
