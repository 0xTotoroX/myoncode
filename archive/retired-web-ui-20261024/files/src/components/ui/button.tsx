/**
 * [INPUT]: React 18 ref、Radix Slot、cn 与现有 ff 主题变量。
 * [OUTPUT]: Button，统一按钮变体、尺寸、焦点和禁用态，支持 asChild。
 * [POS]: 基于 shadcn/ui radix-nova button 适配；使用本地变体表避免新增 cva 依赖。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 * Source: https://ui.shadcn.com/r/styles/radix-nova/button.json (MIT; LICENSES/shadcn-MIT.txt)
 */
import { forwardRef, type ComponentPropsWithoutRef } from 'react'
import { Slot } from 'radix-ui'
import { cn } from '@/lib/utils'
import { surfaceTintStyle, type SurfaceTint } from '@/lib/theme/material'
import { useGlassLight } from '@/lib/theme/use-glass-light'

const variants = {
  default: 'ff-button-glass ff-button-primary',
  contrast: 'ff-button-glass ff-button-primary',
  outline: 'ff-button-glass',
  secondary: 'ff-button-glass',
  ghost: 'border-transparent bg-transparent hover:bg-[var(--ff-surface-inset)]',
  destructive: 'border-transparent bg-[var(--ff-danger-solid)] text-white hover:opacity-90',
  link: 'border-transparent bg-transparent text-[var(--ff-accent-text)] underline-offset-4 hover:underline',
}
const sizes = {
  default: 'min-h-11 gap-2 px-4 py-2 text-sm',
  sm: 'min-h-11 gap-1.5 px-3 py-1.5 text-sm',
  lg: 'min-h-12 gap-2 px-5 py-3 text-base',
  icon: 'size-11 shrink-0 p-0',
  // 字段、整行选择及复合工具条由调用方保留布局，仍共用交互状态。
  content: 'gap-2',
}

type ButtonProps = ComponentPropsWithoutRef<'button'> & {
  asChild?: boolean
  variant?: keyof typeof variants
  size?: keyof typeof sizes
  tint?: SurfaceTint
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = 'default', size = 'default', asChild = false, tint, style, onPointerMove, ...props }, ref,
) {
  const Comp = asChild ? Slot.Root : 'button'
  const glassLight = useGlassLight()
  return <Comp ref={ref} data-slot="button" data-variant={variant} data-size={size} data-tint={tint} style={{ ...surfaceTintStyle(tint), ...style }} onPointerMove={(event) => { if (size !== 'content') glassLight.onPointerMove(event); onPointerMove?.(event) }} className={cn(
    'inline-flex items-center justify-center rounded-[var(--ff-radius-md)] border font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--ff-accent-text)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ff-surface-base)] disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0',
    variants[variant], sizes[size], className,
  )} {...props} />
})
