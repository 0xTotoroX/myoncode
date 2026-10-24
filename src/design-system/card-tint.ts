/**
 * [INPUT]: 任意六位 HEX；色系只传递色相，不传递临床含义。
 * [OUTPUT]: cardTints、deriveCardTint；同时生成双主题、玻璃与实色的局部变量。
 * [POS]: 卡片与可选玻璃按钮共用配色；不覆盖强调色、正文、Dock 或状态变量。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import type { CSSProperties } from 'react'
import { normalizeHex } from './color'

export const cardTints = [
  { id:'mint', label:'薄荷', hex:'#6C9A80' },
  { id:'blue', label:'雾蓝', hex:'#6D96B3' },
  { id:'peach', label:'浅桃', hex:'#CF967D' },
  { id:'lavender', label:'浅紫', hex:'#9A85B8' },
  { id:'rose', label:'玫瑰', hex:'#BC7C95' },
  { id:'yellow', label:'奶黄', hex:'#C6B56B' },
  { id:'aqua', label:'水青', hex:'#6BADA9' },
  { id:'olive', label:'橄榄', hex:'#929D64' },
  { id:'silver', label:'银灰', hex:'#929292' },
] as const

export type CardMaterial = 'glass' | 'solid'

export function deriveCardTint(value: string): CSSProperties {
  const hex = normalizeHex(value)
  // 无效的外部输入安全落回中性色；编辑器自身保留最后有效值并提示修正。
  const channels = [1,3,5].map(offset => parseInt((hex ?? '#929292').slice(offset,offset+2),16)/255)
  const [r,g,b] = channels
  const max = Math.max(...channels), min = Math.min(...channels), delta = max-min
  const lightness = (max+min)/2
  const saturation = delta ? delta/(1-Math.abs(2*lightness-1)) : 0
  const hue = !delta ? 0 : 60*((max===r ? (g-b)/delta+6 : max===g ? (b-r)/delta+2 : (r-g)/delta+4)%6)
  // 不放大本来近灰的输入。浅色最多 28%，深色更低；输入亮度不破坏阅读面。
  const s = Math.min(saturation,.28)*100
  const color = (factor:number, light:number, alpha=1) => `hsl(${hue.toFixed(2)} ${(s*factor).toFixed(2)}% ${light}% / ${alpha})`
  const gradient = (dark:boolean, glass:boolean) => {
    const start = color(dark ? .55 : .65, dark ? 22 : 97, glass ? .94 : 1)
    const end = color(dark ? .65 : 1, dark ? 16 : 91, glass ? (dark ? .91 : .88) : 1)
    return `linear-gradient(135deg,${start},${end})`
  }
  return {
    '--card-tint-solid-light':gradient(false,false),
    '--card-tint-solid-dark':gradient(true,false),
    '--card-tint-glass-light':gradient(false,true),
    '--card-tint-glass-dark':gradient(true,true),
    '--card-tint-swatch-light':color(1,88),
    '--card-tint-swatch-dark':color(.65,34),
  } as CSSProperties
}
