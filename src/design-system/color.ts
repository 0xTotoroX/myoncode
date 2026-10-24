/** [INPUT]: 用户输入的色值。[OUTPUT]: 六位 HEX 规范化；无主题或业务含义。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md */
export function normalizeHex(value: string): string | null {
  const hex = value.trim()
  return /^#[\da-f]{6}$/i.test(hex) ? hex.toUpperCase() : null
}
