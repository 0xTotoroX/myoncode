/**
 * [INPUT]: 已有 Radix AlertDialog、React ref、Button 与 ff 主题变量。
 * [OUTPUT]: AlertDialog 组合基元，统一危险操作确认的遮罩、正文和取消按钮。
 * [POS]: 基于 shadcn/ui radix-nova alert-dialog 适配，异步确认动作由业务方控制关闭。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 * Source: https://ui.shadcn.com/r/styles/radix-nova/alert-dialog.json (MIT; LICENSES/shadcn-MIT.txt)
 */
import { forwardRef, type ComponentPropsWithoutRef, type ElementRef } from 'react'
import { AlertDialog as Primitive } from 'radix-ui'
import { cn } from '@/lib/utils'

export const AlertDialog = Primitive.Root
export const AlertDialogTrigger = Primitive.Trigger
export const AlertDialogCancel = Primitive.Cancel

export const AlertDialogContent = forwardRef<ElementRef<typeof Primitive.Content>, ComponentPropsWithoutRef<typeof Primitive.Content>>(function AlertDialogContent({ className, ...props }, ref) {
  return <Primitive.Portal>
    <Primitive.Overlay className="fixed inset-0 z-[80] bg-black/50" />
    <Primitive.Content ref={ref} data-slot="alert-dialog-content" className={cn('fixed left-1/2 top-1/2 z-[81] max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[var(--ff-radius-lg)] border border-[var(--ff-border-default)] bg-[var(--ff-surface-panel)] p-6 text-[var(--ff-text-primary)] shadow-xl', className)} {...props} />
  </Primitive.Portal>
})

export const AlertDialogTitle = forwardRef<ElementRef<typeof Primitive.Title>, ComponentPropsWithoutRef<typeof Primitive.Title>>(function AlertDialogTitle({ className, ...props }, ref) {
  return <Primitive.Title ref={ref} className={cn('text-lg font-semibold', className)} {...props} />
})

export const AlertDialogDescription = forwardRef<ElementRef<typeof Primitive.Description>, ComponentPropsWithoutRef<typeof Primitive.Description>>(function AlertDialogDescription({ className, ...props }, ref) {
  return <Primitive.Description ref={ref} className={cn('mt-2 text-sm leading-6 text-[var(--ff-text-secondary)]', className)} {...props} />
})
