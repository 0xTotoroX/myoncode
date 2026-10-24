/**
 * [INPUT]: React 原生 textarea 属性/ref、cn 和 ff 主题变量。
 * [OUTPUT]: Textarea，保留多行输入和 blur/键盘提交合同。
 * [POS]: shadcn/ui radix-nova textarea 的 React 18/项目主题适配。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 * Source: https://ui.shadcn.com/r/styles/radix-nova/textarea.json (MIT; LICENSES/shadcn-MIT.txt)
 */
import { forwardRef, type ComponentPropsWithoutRef } from 'react'
import { cn } from '@/lib/utils'

export const Textarea = forwardRef<HTMLTextAreaElement, ComponentPropsWithoutRef<'textarea'>>(function Textarea({ className, ...props }, ref) {
  return <textarea ref={ref} data-slot="textarea" className={cn(
    'min-h-24 w-full min-w-0 resize-y rounded-[var(--ff-radius-md)] border border-[var(--ff-border-default)] bg-[var(--ff-surface-base)] px-3 py-2 text-base leading-relaxed text-[var(--ff-text-primary)] transition-colors outline-none placeholder:text-[var(--ff-text-muted)] focus-visible:border-[var(--ff-accent-text)] focus-visible:ring-2 focus-visible:ring-[var(--ff-accent-text)] disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-[var(--ff-critical)] aria-invalid:ring-[var(--ff-critical)]',
    className,
  )} {...props} />
})
