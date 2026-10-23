/**
 * [INPUT]: React 原生 input 属性/ref、cn 和 ff 主题变量。
 * [OUTPUT]: Input，保留受控输入、文件选择和浏览器校验行为。
 * [POS]: shadcn/ui radix-nova input 的 React 18/项目主题适配。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 * Source: https://ui.shadcn.com/r/styles/radix-nova/input.json (MIT; LICENSES/shadcn-MIT.txt)
 */
import { forwardRef, type ComponentPropsWithoutRef } from 'react'
import { cn } from '@/lib/utils'

export const Input = forwardRef<HTMLInputElement, ComponentPropsWithoutRef<'input'>>(function Input({ className, type, ...props }, ref) {
  return <input ref={ref} type={type} data-slot="input" className={cn(
    'min-h-11 w-full min-w-0 rounded-[var(--ff-radius-md)] border border-[var(--ff-border-default)] bg-[var(--ff-surface-base)] px-3 py-2 text-base text-[var(--ff-text-primary)] transition-colors outline-none placeholder:text-[var(--ff-text-muted)] focus-visible:border-[var(--ff-accent-text)] focus-visible:ring-2 focus-visible:ring-[var(--ff-accent-text)] disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-[var(--ff-critical)] aria-invalid:ring-[var(--ff-critical)] file:mr-3 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-[var(--ff-text-primary)]',
    className,
  )} {...props} />
})
