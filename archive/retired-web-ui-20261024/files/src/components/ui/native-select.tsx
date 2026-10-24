/**
 * [INPUT]: React 原生 select 属性/ref、cn 和 ff 主题变量。
 * [OUTPUT]: NativeSelect；保持原生选项、onChange 和手机系统选择器。
 * [POS]: shadcn/ui radix-nova native-select 主题适配；保留浏览器箭头，避免包装层改变既有布局。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 * Source: https://ui.shadcn.com/r/styles/radix-nova/native-select.json (MIT; LICENSES/shadcn-MIT.txt)
 */
import { forwardRef, type ComponentPropsWithoutRef } from 'react'
import { cn } from '@/lib/utils'

export const NativeSelect = forwardRef<HTMLSelectElement, ComponentPropsWithoutRef<'select'>>(function NativeSelect({ className, ...props }, ref) {
  return <select ref={ref} data-slot="native-select" className={cn(
    'min-h-11 max-w-full min-w-0 rounded-[var(--ff-radius-md)] border border-[var(--ff-border-default)] bg-[var(--ff-surface-base)] px-3 py-2 text-base text-[var(--ff-text-primary)] transition-colors outline-none focus-visible:border-[var(--ff-accent-text)] focus-visible:ring-2 focus-visible:ring-[var(--ff-accent-text)] disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-[var(--ff-critical)] aria-invalid:ring-[var(--ff-critical)]',
    className,
  )} {...props} />
})
