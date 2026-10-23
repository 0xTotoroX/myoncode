/**
 * [INPUT]: 依赖 accent.ts 派生色与临床语义；承载共享主题和布局 token。
 * [OUTPUT]: 对外提供 themeNames、ThemeName、themeTokens、顶部/底部导航留白、全宽顶栏、shell 内容宽度合同与过渡类常量。
 * [POS]: src/lib/theme 的 token 定义文件，统一 dark/light 的颜色、surface、文字、边框、状态、响应式主导航与内容宽度合同。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { defaultAccentHex, deriveAccentStops } from '@/lib/accent'

export const themeNames = ['dark', 'light'] as const

export type ThemeName = (typeof themeNames)[number]

export const sidebarOffsetClass = 'ff-product-main'
export const shellViewportOffsetClass = 'left-0 right-0'
export const shellContentWidthClass = 'mx-auto w-full max-w-[960px]'
export const shellWideContentClass = 'mx-auto w-full max-w-[1280px]'
export const topBarHeightClass = 'min-h-[var(--ff-topbar-height)] pt-[var(--ff-safe-top)]'
export const topBarOffsetClass = 'pt-[var(--ff-topbar-height)]'
export const themeTransitionClass = 'transition-[background-color,color,border-color,box-shadow] duration-200 ease-out'

// 强调色与临床语义色由 accent.ts 统一派生；预设不改变状态含义。
export const accentBase = defaultAccentHex

export const themeTokens = {
  dark: {
    accent: deriveAccentStops(accentBase, 'dark'),
    border: {
      default: '#FFFFFF18',
      muted: 'rgba(245,245,245,0.14)',
      strong: accentBase,
    },
    surface: {
      accent: deriveAccentStops(accentBase, 'dark').soft,
      base: '#17191C',
      inset: '#2A2D31',
      panel: '#25282C',
      paper: '#FFFFFF',
      paperMuted: '#F6F7F7',
      shell: '#17191C',
      sidebar: '#17191C',
      soft: '#202326',
      subtle: '#202326',
      warning: '#2B2111',
    },
    text: {
      ink: '#0A0A0A',
      muted: '#AFB7BB',
      primary: '#EDF0F0',
      secondary: '#AFB7BB',
      subtle: '#D2D8DB',
    },
  },
  light: {
    accent: deriveAccentStops(accentBase, 'light'),
    border: {
      default: '#E1E5E6',
      muted: 'rgba(41,45,47,0.12)',
      strong: accentBase,
    },
    surface: {
      accent: deriveAccentStops(accentBase, 'light').soft,
      base: '#F4F5F5',
      inset: '#F6F7F7',
      panel: '#FFFFFF',
      paper: '#FFFFFF',
      paperMuted: '#F6F7F7',
      shell: '#F4F5F5',
      sidebar: '#F4F5F5',
      soft: '#F6F7F7',
      subtle: '#F6F7F7',
      warning: '#FFF1D6',
    },
    text: {
      ink: '#0A0A0A',
      muted: '#657078',
      primary: '#292D2F',
      secondary: '#657078',
      subtle: '#465158',
    },
  },
} as const
