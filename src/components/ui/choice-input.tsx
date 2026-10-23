/**
 * [INPUT]: React 原生 checkbox/radio 属性/ref、cn 与强调色变量。
 * [OUTPUT]: Checkbox、Radio，统一选择控件的可见尺寸、焦点与颜色。
 * [POS]: UI 原生选择基元，保留 checked/onChange、表单与 radio 分组语义。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { forwardRef, type ComponentPropsWithoutRef } from 'react'
import { cn } from '@/lib/utils'

type ChoiceProps = Omit<ComponentPropsWithoutRef<'input'>, 'type'>
const choiceClass = 'size-4 shrink-0 accent-[var(--ff-accent-text)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ff-accent-text)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ff-surface-base)] disabled:cursor-not-allowed disabled:opacity-50'

export const Checkbox = forwardRef<HTMLInputElement, ChoiceProps>(function Checkbox({ className, ...props }, ref) {
  return <input ref={ref} {...props} type="checkbox" data-slot="checkbox" className={cn(choiceClass, className)} />
})

export const Radio = forwardRef<HTMLInputElement, ChoiceProps>(function Radio({ className, ...props }, ref) {
  return <input ref={ref} {...props} type="radio" data-slot="radio" className={cn(choiceClass, className)} />
})
