/**
 * [INPUT]: 主题、强调色派生和临床颜色。
 * [OUTPUT]: 已有偏好与临床语义的一致性回归，不固定圆角、字体或组件类名。
 * [POS]: 设计可以迭代，用户能力与临床含义保持明确。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
/// <reference types="node" />


import { describe, expect, it } from 'vitest'

import { accentPresets, clinicalColors, defaultAccentHex, deriveAccentStops } from '../accent'


describe('theme preference and clinical color contract', () => {
  it('keeps eight configurable accents and shares their default across themes', () => {
    expect(accentPresets.map((preset) => preset.id)).toEqual(['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'indigo', 'purple'])
    expect(deriveAccentStops(defaultAccentHex, 'dark').primary).toBe(defaultAccentHex)
    expect(deriveAccentStops(defaultAccentHex, 'light').primary).toBe(defaultAccentHex)
    expect(deriveAccentStops(defaultAccentHex, 'dark').success).toBe(clinicalColors.dark.success)
    expect(deriveAccentStops(defaultAccentHex, 'light').success).toBe(clinicalColors.light.success)
  })
})

describe('single accent color system', () => {
  it('derives primary from the selected accent while warnings retain their meaning', () => {
    for (const theme of ['dark', 'light'] as const) {
      expect(deriveAccentStops(defaultAccentHex, theme).primary).toBe(defaultAccentHex)
      expect(deriveAccentStops(defaultAccentHex, theme).warning).toBe(clinicalColors[theme].warning)
    }
  })

  it('keeps clinical semantic colors independent of the accent family', () => {
    for (const theme of ['dark', 'light'] as const) {
      expect(deriveAccentStops(defaultAccentHex, theme).critical).toBe(clinicalColors[theme].critical)
      expect(deriveAccentStops(defaultAccentHex, theme).low).toBe(clinicalColors[theme].low)
      expect(deriveAccentStops(defaultAccentHex, theme).success).toBe(clinicalColors[theme].success)
    }
  })
})
