/**
 * [INPUT]: 文档提取或 OCR 原文、指标分类和字典别名。
 * [OUTPUT]: 按表头读取的报告字段，以及保留比较符的普通文字行字段。
 * [POS]: labs 的文本列边界；只拆字段，不推断临床含义，不替换来源单位或参考范围。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { getLabIndicatorsByCategory } from './lab-dictionary'
import type { LabResultCategory } from '@/types/patient'

export type ReportFields = { name: string; value: string; unit: string; reference: string; date?: string }
export type ReportColumns = Partial<Record<keyof ReportFields, number>>
const NUMBER = '[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:e[+-]?\\d+)?'
const VALUE = new RegExp(`(?<![a-zA-Z0-9])(?:小于等于|大于等于|小于|大于|低于|高于|<=|>=|[<>=≤≥])?\\s*${NUMBER}`, 'i')
const RANGE = new RegExp(`(?:<=|>=|[<>≤≥])\\s*${NUMBER}|${NUMBER}\\s*[-~～至—–]\\s*${NUMBER}`, 'i')
const UNIT = /(?:[×*x]?\s*10(?:\^?\d+|[⁰¹²³⁴⁵⁶⁷⁸⁹]+)\s*\/\s*[munpμµ]?l|[%％]|(?:[munpμµ]?g|[munpμµ]?mol|[mk]?iu|[mk]?u|mosm|ml)\s*\/\s*(?:[mk]?g|[dmunpμµ]?l)|[fp]l|pg)(?![a-z])/i
const HEADERS: Record<keyof ReportFields, RegExp> = {
  name: /^(?:检验项目|项目名称|项目|指标|item|test)$/i,
  value: /^(?:检验结果|检测结果|结果|数值|result|value)$/i,
  unit: /^(?:单位|unit|units)$/i,
  reference: /^(?:参考范围|参考区间|参考值|正常范围|reference(?: range)?|range)$/i,
  date: /^(?:检验日期|检查日期|报告日期|日期|date)$/i,
}

function plain(value: string) {
  return value.replace(/<\/?(?:strong|em|b|i|sup|sub|u|br)\b[^>]*>/g, '')
    .replace(/\*\*|`/g, '').replace(/\\([<>|])/g, '$1')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim()
}

export function reportCells(line: string): string[] | null {
  if (line.includes('|')) return line.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map(plain)
  if (line.includes('\t')) return line.split('\t').map(plain)
  return null
}

export function reportColumns(cells: string[]): ReportColumns | null {
  const columns: ReportColumns = {}
  for (const key of Object.keys(HEADERS) as Array<keyof ReportFields>) {
    const index = cells.findIndex(cell => HEADERS[key].test(cell))
    if (index >= 0) columns[key] = index
  }
  return columns.name !== undefined && columns.value !== undefined ? columns : null
}

export function fieldsFromCells(cells: string[], columns: ReportColumns | null): ReportFields | null {
  // 无表头时只接受明确的四列，保留缺失/非数值结果供人工核对。
  const layout = columns ?? (cells.length === 4 ? { name: 0, value: 1, unit: 2, reference: 3 } : null)
  if (!layout) return null
  const cell = (key: keyof ReportFields) => layout[key] === undefined ? '' : cells[layout[key]!] ?? ''
  return { name: cell('name'), value: cell('value').replace(/\s*[↑↓]\s*$/, ''), unit: cell('unit'), reference: cell('reference'), date: cell('date') }
}

export function fieldsFromText(line: string, category: LabResultCategory): ReportFields {
  let rest = plain(line).replace(/\d{4}[-/.年]\d{1,2}(?:[-/.月]\d{1,2}日?)?/g, ' ')
  // 名称中的 NEUT% 不是单位列；先移除别名，再读取真正的来源单位。
  const aliases = getLabIndicatorsByCategory(category).flatMap(item => item.aliases).sort((a, b) => b.length - a.length)
  for (const alias of aliases) {
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const pattern = /[\u4e00-\u9fa5]/.test(alias) ? escaped : `(?<![a-z0-9])${escaped}(?![a-z0-9%#])`
    rest = rest.replace(new RegExp(pattern, 'gi'), ' ')
  }
  const unitMatch = rest.match(UNIT)
  const unit = unitMatch?.[0].trim() ?? ''
  const referencePart = rest.match(/参考(?:范围|区间|值)?[:：]?\s*(.*)$/)?.[1]
    ?? (unitMatch ? rest.slice(unitMatch.index! + unitMatch[0].length) : '')
  const reference = referencePart.match(RANGE)?.[0] ?? ''
  if (unitMatch) rest = rest.replace(unitMatch[0], ' ')
  if (reference) rest = rest.replace(reference, ' ')
  rest = rest.replace(/参考(?:范围|区间|值)?.*$/, '')
  return { name: line, value: rest.match(VALUE)?.[0].trim() ?? '', unit, reference }
}
