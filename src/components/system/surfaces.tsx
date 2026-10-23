/**
 * [INPUT]: 依赖 react 的 CSSProperties/PropsWithChildren，依赖 @/lib/theme/tokens 的过渡类与侧栏宽度合同。
 * [OUTPUT]: 对外提供 SidebarShell、TopBarShell、MainShell、PanelSurface、SectionSurface、ActionSurface 与 SurfaceTone 类型，Panel/Section/Action 支持 style passthrough。
 * [POS]: src/components/system 的壳层与表面基元文件，为页面与 app-shell 提供统一结构与 surface contract。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import type { CSSProperties, PropsWithChildren } from 'react'

import { themeTransitionClass } from '@/lib/theme/tokens'
import { cn } from '@/lib/utils'
import type { Theme } from '@/lib/theme'
import { surfaceTintStyle, type SurfaceTint } from '@/lib/theme/material'

type SurfaceTone = 'accent' | 'base' | 'inset' | 'panel' | 'soft' | 'warning'

type ThemedProps = PropsWithChildren<{
  className?: string
  style?: CSSProperties
  theme: Theme
}>
type CardProps = ThemedProps & { tone?: SurfaceTone; tint?: SurfaceTint }

function sidebarSurface() {
  return cn(
    'bg-[var(--ff-surface-sidebar)] text-[var(--ff-text-primary)]',
  )
}

function panelSurface(_theme: Theme, tone: SurfaceTone) {
  const surfaceByTone: Record<SurfaceTone, string> = {
    accent: 'bg-[var(--ff-surface-accent)]',
    base: 'bg-[var(--ff-surface-base)]',
    inset: 'bg-[var(--ff-surface-inset)]',
    panel: 'bg-[var(--ff-surface-panel)]',
    soft: 'bg-[var(--ff-surface-soft)]',
    warning: 'bg-[var(--ff-surface-warning)]',
  }

  return cn(
    'rounded-[var(--ff-radius-md)] text-[var(--ff-text-primary)]',
    surfaceByTone[tone],
  )
}

export function SidebarShell({ children, className, style }: ThemedProps) {
  return (
    <aside className={cn('shrink-0', themeTransitionClass, sidebarSurface(), className)} style={style}>
      {children}
    </aside>
  )
}

export function TopBarShell({ children, className }: ThemedProps) {
  return (
    <header
      className={cn(
        themeTransitionClass,
        'ff-topbar text-[var(--ff-text-primary)]',
        className,
      )}
    >
      {children}
    </header>
  )
}

export function MainShell({ children, className, style, theme }: ThemedProps) {
  return (
    <main
      style={style}
      className={cn(
        themeTransitionClass,
        theme === 'dark'
          ? 'bg-[var(--ff-surface-shell)] text-[var(--ff-text-primary)]'
          : 'bg-[var(--ff-surface-base)] text-[var(--ff-text-primary)]',
        className,
      )}
    >
      {children}
    </main>
  )
}

export function PanelSurface({ children, className, style, theme, tone = 'panel', tint }: CardProps) {
  return (
    <div data-surface={tone} data-tint={tint} className={cn('ff-surface', themeTransitionClass, panelSurface(theme, tone), className)} style={{ ...surfaceTintStyle(tint), ...style }}>
      {children}
    </div>
  )
}

export function SectionSurface({ children, className, style, theme, tone = 'panel', tint }: CardProps) {
  return (
    <section data-surface={tone} data-tint={tint} className={cn('ff-surface', themeTransitionClass, panelSurface(theme, tone), className)} style={{ ...surfaceTintStyle(tint), ...style }}>
      {children}
    </section>
  )
}

export function ActionSurface({ children, className, style, theme, tone = 'panel', tint }: CardProps) {
  return (
    <div data-surface={tone} data-tint={tint} className={cn('ff-surface', themeTransitionClass, panelSurface(theme, tone), className)} style={{ ...surfaceTintStyle(tint), ...style }}>
      {children}
    </div>
  )
}

export type { SurfaceTone }
