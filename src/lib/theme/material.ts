/**
 * [INPUT]: 可选卡片色相；与用户强调色、临床状态色独立。
 * [OUTPUT]: surfaceTints、SurfaceTint、surfaceTintStyle，为卡片和按钮生成双主题低饱和底色。
 * [POS]: v0.6 材质的局部变量，不改变数据、正文或全局偏好。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import type { CSSProperties } from 'react'

export const surfaceTints = { mint: '#6C9A80', blue: '#6D96B3', peach: '#CF967D', lavender: '#9A85B8' } as const
export type SurfaceTint = keyof typeof surfaceTints | `#${string}`

export function surfaceTintStyle(tint?: SurfaceTint): CSSProperties | undefined {
  if (!tint) return undefined
  const value = tint in surfaceTints ? surfaceTints[tint as keyof typeof surfaceTints] : tint
  const hex = /^#[\da-f]{6}$/i.test(value) ? value : '#929292'
  const channels = [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255)
  const [r, g, b] = channels
  const max = Math.max(...channels), min = Math.min(...channels), delta = max - min
  const lightness = (max + min) / 2
  const saturation = delta ? delta / (1 - Math.abs(2 * lightness - 1)) : 0
  const hue = !delta ? 0 : 60 * ((max === r ? (g - b) / delta + 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4) % 6)
  const s = Math.min(saturation, .28) * 100
  const color = (factor: number, light: number, alpha = 1) => `hsl(${hue.toFixed(2)} ${(s * factor).toFixed(2)}% ${light}% / ${alpha})`
  const gradient = (dark: boolean, glass: boolean) => `linear-gradient(135deg,${color(dark ? .55 : .65, dark ? 22 : 97, glass ? .94 : 1)},${color(dark ? .65 : 1, dark ? 16 : 91, glass ? (dark ? .91 : .88) : 1)})`
  return {
    '--ff-tint-light': gradient(false, true), '--ff-tint-dark': gradient(true, true),
    '--ff-tint-solid-light': gradient(false, false), '--ff-tint-solid-dark': gradient(true, false),
  } as CSSProperties
}
