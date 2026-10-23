/**
 * [INPUT]: 主题、强调色派生和临床颜色。
 * [OUTPUT]: 已有偏好与临床语义的一致性回归，不固定圆角、字体或组件类名。
 * [POS]: 设计可以迭代，用户能力与临床含义保持明确。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
/// <reference types="node" />


import { describe, expect, it } from 'vitest'

import {
  accentBase,
  themeTokens,
} from './tokens'
import { accentPresets, clinicalColors, defaultAccentHex } from '../accent'


describe('theme preference and clinical color contract', () => {
  it('keeps eight configurable accents and shares their default across themes', () => {
    expect(accentPresets.map((preset) => preset.id)).toEqual(['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'indigo', 'purple'])
    expect(themeTokens.dark.accent.primary).toBe(defaultAccentHex)
    expect(themeTokens.light.accent.primary).toBe(defaultAccentHex)
    expect(themeTokens.dark.accent.success).toBe(clinicalColors.dark.success)
    expect(themeTokens.light.accent.success).toBe(clinicalColors.light.success)
  })
})

describe('single accent color system', () => {
  it('derives primary from the selected accent while warnings retain their meaning', () => {
    for (const theme of ['dark', 'light'] as const) {
      expect(themeTokens[theme].accent.primary).toBe(accentBase)
      expect(themeTokens[theme].accent.warning).toBe(clinicalColors[theme].warning)
      expect(themeTokens[theme].border.strong).toBe(accentBase)
    }
  })

  it('keeps clinical semantic colors independent of the accent family', () => {
    for (const theme of ['dark', 'light'] as const) {
      expect(themeTokens[theme].accent.critical).toBe(clinicalColors[theme].critical)
      expect(themeTokens[theme].accent.low).toBe(clinicalColors[theme].low)
      expect(themeTokens[theme].accent.success).toBe(clinicalColors[theme].success)
    }
  })
})
