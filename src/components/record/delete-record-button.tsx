/**
 * [INPUT]: 共享 Button/AlertDialog、删除动作与双语 copy。
 * [OUTPUT]: 有明确确认、焦点管理、请求锁和原位错误的删除按钮。
 * [POS]: 症状/随访条目的共用删除交互，只有确认后才调用存储。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { Button } from '@/components/ui/button'
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogCancel } from '@/components/ui/alert-dialog'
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
    <AlertDialog onOpenChange={(next) => { if (!pending) { setOpen(next); setFailed(false) } }} open={open}>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" className="t-control-press min-h-[44px] rounded-[var(--ff-radius-md)] px-3 text-sm font-semibold text-[var(--ff-text-secondary)] hover:text-[var(--ff-critical)]" data-testid={testId} disabled={disabled} type="button">
          {getCopy(copy.followUp.deleteButton, locale)}
        </Button>
      </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogTitle>{getCopy(copy.clinicalWorkflow.deleteTitle, locale)}</AlertDialogTitle>
          <AlertDialogDescription>{getCopy(copy.clinicalWorkflow.deleteDescription, locale)}</AlertDialogDescription>
          {failed ? <p className="mt-3 text-sm text-[var(--ff-critical)]" role="alert">{getCopy(copy.followUp.deleteFailedFeedback, locale)}</p> : null}
          <div className="mt-5 flex justify-end gap-2">
            <AlertDialogCancel asChild><Button variant="outline" disabled={pending}>
              {getCopy(copy.followUp.cancelButton, locale)}
            </Button></AlertDialogCancel>
            <Button variant="destructive" disabled={pending} onClick={() => void confirmDelete()} type="button">
              {getCopy(pending ? copy.clinicalWorkflow.deleting : copy.clinicalWorkflow.deleteConfirm, locale)}
            </Button>
          </div>
        </AlertDialogContent>
    </AlertDialog>
  )
}
