/**
 * [INPUT]: 八种预设、共享 HEX 校验、用户色值与主题；无运行时外部依赖。
 * [OUTPUT]: accentPresets、normalizeAccentHex、accentForeground、deriveAccentStyle。
 * [POS]: 可选强调色的纯计算；调用方限定作用域，不修改根主题、卡片、玻璃或临床状态。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import type { CSSProperties } from 'react'
import { normalizeHex as normalizeAccentHex } from './color'
export { normalizeHex as normalizeAccentHex } from './color'

export const accentPresets = [
  { id: 'red', hex: '#B85C54', label: '红色' },
  { id: 'orange', hex: '#C48A4A', label: '橙色' },
  { id: 'yellow', hex: '#B9A85A', label: '黄色' },
  { id: 'green', hex: '#5E8C6A', label: '绿色' },
  { id: 'teal', hex: '#4F8A86', label: '青色' },
  { id: 'blue', hex: '#4A7C9B', label: '蓝色' },
  { id: 'indigo', hex: '#6A6AA8', label: '靛色' },
  { id: 'purple', hex: '#8A6A96', label: '紫色' },
] as const

function rgb(hex: string) {
  return [1, 3, 5].map(offset => Number.parseInt(hex.slice(offset, offset + 2), 16))
}

function mix(hex: string, target: string, amount: number) {
  const right = rgb(target)
  return '#' + rgb(hex).map((channel, i) =>
    Math.round(channel + (right[i] - channel) * amount).toString(16).padStart(2, '0'),
  ).join('').toUpperCase()
}

function luminance(hex: string) {
  const [r, g, b] = rgb(hex).map(channel => {
    const value = channel / 255
    return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4
  })
  return r * .2126 + g * .7152 + b * .0722
}

function contrast(left: string, right: string) {
  const values = [luminance(left), luminance(right)]
  return (Math.max(...values) + .05) / (Math.min(...values) + .05)
}

export function accentForeground(hex: string) {
  return contrast(hex, '#000000') >= contrast(hex, '#FFFFFF') ? '#000000' : '#FFFFFF'
}

function readableText(hex: string, dark: boolean) {
  // 包含预览的实体表面，以及导航选中玻璃的较亮背景。
  const surfaces = dark
    ? ['#17191C', '#25282C', '#2A2D31', '#3D454A']
    : ['#FFFFFF', '#F4F5F5', '#F6F7F7', '#EDF0EF']
  const target = dark ? '#FFFFFF' : '#000000'
  for (let step = 0; step <= 100; step++) {
    const color = mix(hex, target, step / 100)
    if (surfaces.every(surface => contrast(color, surface) >= 4.5)) return color
  }
  return target
}

function buttonColor(hex: string, foreground: string) {
  const target = foreground === '#FFFFFF' ? '#000000' : '#FFFFFF'
  for (let step = 0; step <= 100; step++) {
    const color = mix(hex, target, step / 100)
    // 给原有玻璃高光留出余量，覆盖悬停和渐变亮端，而非只检查实心底色。
    if (contrast(color, foreground) >= 5.5 && contrast(mix(color, '#FFFFFF', .36), foreground) >= 4.5) return color
  }
  return target
}

export function deriveAccentStyle(value: string | null, dark: boolean): CSSProperties {
  const hex = value && normalizeAccentHex(value)
  // 默认不注入覆盖变量，精确保留 v0.6 原有的两套主题。
  if (!hex) return {}
  const text = readableText(hex, dark)
  const fill = dark ? mix(hex, '#FFFFFF', .22) : hex
  const foreground = accentForeground(fill)
  const base = buttonColor(fill, foreground)
  const light = mix(base, '#FFFFFF', .05)
  const hover = mix(base, '#FFFFFF', .08)
  return {
    '--accent': text,
    '--accent-hover': mix(text, dark ? '#FFFFFF' : '#000000', .12),
    '--accent-soft': mix(hex, dark ? '#17191C' : '#FFFFFF', dark ? .82 : .90),
    '--accent-on-fill': accentForeground(text),
    '--accent-button-foreground': foreground,
    '--accent-button-solid': base,
    '--button-primary': `linear-gradient(150deg,${light},${base})`,
    '--button-primary-hover': `linear-gradient(150deg,${hover},${light})`,
  } as CSSProperties
}
