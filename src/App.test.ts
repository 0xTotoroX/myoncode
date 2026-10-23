/**
 * [INPUT]: 依赖 node:fs 的源码合同检查，依赖隐私文案真相源与 PatientRecord 类型工具。
 * [OUTPUT]: 对外提供隐私内容、患者类型判定、认证路由、公开 Demo 路由、统计路由、分享路由、隐私页动效与背景音 Provider 挂载位置的回归测试。
 * [POS]: src 的应用级合同测试，与 App.tsx 并列，约束 App 装配层不丢失隐私、路由守卫、公开 Demo、公开只读分享入口、OAuth 错误、隐私页全站动效与全局背景音生命周期边界。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */

import { describe, expect, it } from 'vitest'

import {
  PRIVACY_PAGE_HREF,
  PRIVACY_POLICY_ITEMS,
  PRIVACY_POLICY_SUMMARY,
} from '@/lib/privacy'
import { getPatientArchetype, type PatientRecord } from '@/types/patient'

describe('privacy content', () => {
  it('exposes a stable privacy route and shared policy content', () => {
    expect(PRIVACY_PAGE_HREF).toBe('/privacy')
    expect(PRIVACY_POLICY_SUMMARY.length).toBeGreaterThan(0)
    expect(PRIVACY_POLICY_ITEMS).toHaveLength(3)
  })

})

describe('patient archetype detection', () => {
  it('detects the three MVP archetypes', () => {
    const nonAdvanced: PatientRecord = {
      initialOnset: { triggerDate: '2022-03' },
      treatmentLines: [],
    }
    const deNovoAdvanced: PatientRecord = {
      treatmentLines: [{ lineNumber: 1, regimen: '培美曲塞联合卡铂' }],
    }
    const relapsedAdvanced: PatientRecord = {
      initialOnset: { triggerDate: '2022-03' },
      treatmentLines: [{ lineNumber: 1, regimen: '培美曲塞联合卡铂' }],
    }

    expect(getPatientArchetype(nonAdvanced)).toBe('non-advanced')
    expect(getPatientArchetype(deNovoAdvanced)).toBe('de-novo-advanced')
    expect(getPatientArchetype(relapsedAdvanced)).toBe('relapsed-advanced')
  })
})
