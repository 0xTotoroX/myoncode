/** [INPUT]: 无业务状态的公共组件、主题、强调色及卡片色系派生。[OUTPUT]: Pearl 控件、主题与布局单一公共入口。
 * [POS]: 两个独立 Demo 与组件/布局预览共同依赖；不反向导入 App、model 或品牌候选。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md */
import './styles.css'
import './assistant.css'
export * from './assistant'
export * from './controls'
export * from './disclosure'
export * from './surfaces'
export * from './navigation'
export { accentPresets, normalizeAccentHex, accentForeground, deriveAccentStyle } from './accent'
export { normalizeHex } from './color'
export { cardTints, deriveCardTint, type CardMaterial } from './card-tint'
export { ThemeScope, ThemeProvider, useTheme } from './theme'
export * from './layouts'
export * from './tabs'
export { useLiquidLight } from './liquid'
export { clinicalColors } from './clinical-colors'
