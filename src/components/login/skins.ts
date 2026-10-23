/**
 * [INPUT]: 依赖 @/lib/theme 的 Theme 类型与共通 ff 主题变量。
 * [OUTPUT]: 对外提供认证卡的双主题样式。
 * [POS]: components/login 的视觉材料表，被 AuthCard 读取，不承载 JSX。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import type { Theme } from '@/lib/theme'

export type AuthCardSkin = {
  anonymousButton: string
  anonymousSubLabel: string
  body: string
  card: string
  divider: string
  dividerText: string
  field: string
  fieldIcon: string
  fieldInput: string
  fieldLabel: string
  feedbackSurface: string
  feedbackNeutral: string
  forgotLink: string
  modeButton: string
  modeHint: string
  privacy: string
  privacyLink: string
  socialButton: string
  socialIcon: string
  socialLabel: string
}

const authCardSkin: AuthCardSkin = {
  anonymousButton: 'border-[var(--ff-border-default)] bg-[var(--ff-surface-panel)] text-[var(--ff-text-secondary)] hover:text-[var(--ff-text-primary)]',
  anonymousSubLabel: 'text-[var(--ff-text-secondary)]',
  body: 'bg-[var(--ff-surface-panel)]',
  card: 'border-[var(--ff-border-default)] bg-[var(--ff-surface-panel)] text-[var(--ff-text-primary)] shadow-xl',
  divider: 'bg-[var(--ff-border-default)]',
  dividerText: 'text-[var(--ff-text-secondary)]',
  feedbackSurface: 'bg-[var(--ff-surface-inset)]',
  feedbackNeutral: 'border-[var(--ff-border-default)] text-[var(--ff-text-secondary)]',
  field: 'border-[var(--ff-border-default)] bg-[var(--ff-surface-inset)] focus-within:border-[var(--ff-accent-text)]',
  fieldIcon: 'text-[var(--ff-text-secondary)]',
  fieldInput: 'text-[var(--ff-text-primary)] placeholder:text-[var(--ff-text-muted)]',
  fieldLabel: 'text-[var(--ff-text-secondary)]',
  forgotLink: 'text-[var(--ff-accent-text)] underline-offset-4 hover:underline',
  modeButton: 'text-[var(--ff-text-primary)]',
  modeHint: 'text-[var(--ff-text-secondary)]',
  privacy: 'bg-[var(--ff-surface-inset)] text-[var(--ff-text-secondary)]',
  privacyLink: 'text-[var(--ff-accent-text)]',
  socialButton: 'border-[var(--ff-border-default)] bg-[var(--ff-surface-panel)] text-[var(--ff-text-primary)] hover:bg-[var(--ff-surface-inset)]',
  socialIcon: 'bg-white',
  socialLabel: 'text-[var(--ff-text-primary)]',
}

export const authCardSkins: Record<Theme, AuthCardSkin> = { dark: authCardSkin, light: authCardSkin }
