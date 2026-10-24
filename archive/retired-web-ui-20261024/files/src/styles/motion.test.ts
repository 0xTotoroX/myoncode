/**
 * [INPUT]: 依赖共享 transitions.dev CSS 与正式路由源码。
 * [OUTPUT]: 对外提供共享产品动效合同的静态回归测试，检查共享动效性能、reduced-motion 与路由组合边界。
 * [POS]: styles 的共享动效测试文件，避免把跨模块 motion contract 挤进单个页面测试文件。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

function readSource(relativePath: string) {
  return readFileSync(new URL(relativePath, import.meta.url), 'utf8')
}

describe('shared product motion contract', () => {
  it('supports reduced-motion without conflicting or persistent layer effects', () => {
    const source = readSource('./motion.css')

    expect(source).toContain('@media (hover: hover) and (pointer: fine)')

    const routeKeyframeStart = source.indexOf('@keyframes t-route-reveal-in')
    const routeClassStart = source.indexOf('.t-route-reveal', routeKeyframeStart)
    const staggerKeyframeStart = source.indexOf('@keyframes t-stagger-in')
    const staggerClassStart = source.indexOf('.t-stagger', staggerKeyframeStart)

    expect(source.slice(routeKeyframeStart, routeClassStart)).not.toContain('filter:')
    expect(source.slice(staggerKeyframeStart, staggerClassStart)).not.toContain('filter:')
    expect(source).not.toMatch(/\.t-route-reveal \{[^}]*will-change:/)
    expect(source).not.toMatch(/\.t-stagger \{[^}]*will-change:/)
    expect(source).not.toContain('transition-all')
    expect(source).toMatch(/\.t-route-reveal,[\s\S]*\.t-popover,[\s\S]*animation: none !important/)
  })

  it('keeps route reveal and child stagger on separate production nodes', () => {
    for (const routeSource of [
      '../routes/workspace-page.tsx',
      '../routes/lab-analytics-page.tsx',
      '../routes/shared-record-page.tsx',
      '../routes/record-page.tsx',
    ]) {
      const source = readSource(routeSource)
      expect(source).not.toContain('t-route-reveal t-stagger')
      expect(source).not.toContain('t-stagger t-route-reveal')
    }
  })
})
