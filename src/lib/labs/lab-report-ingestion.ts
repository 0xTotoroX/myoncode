/**
 * [INPUT]: 依赖 @/lib/labs/lab-dictionary 的分类字典、来源列解析和参考范围解析，依赖 @/lib/labs/lab-results 的血常规派生指标生成。
 * [OUTPUT]: 对外提供 LabReviewRow、文档/OCR 复核行、比较符/单位/日期校验、确认读数与报告日期解析。
 * [POS]: lib/labs 的网页端实验室报告摄入纯逻辑层，把 OCR 文本转成可复核表格行，并在确认后输出可写入 Supabase 的 LabResult。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import {
  findLabIndicator,
  getLabIndicatorsByCategory,
  matchLabIndicatorInText,
  hasLabUnitConflict,
  parseReferenceRange,
} from '@/lib/labs/lab-dictionary'
import { fieldsFromCells, fieldsFromText, reportCells, reportColumns, type ReportColumns, type ReportFields } from './lab-report-fields'
import { buildDerivedBloodRoutineReadings } from '@/lib/labs/lab-results'
import { isCalendarDate } from '@/lib/calendar-date'
import type { LabResult, LabResultCategory } from '@/types/patient'

export type LabReviewRow = {
  id: string
  include: boolean
  itemCode: string
  itemName: string
  message: string
  rawText: string
  referenceHigh: string
  referenceLow: string
  status: 'mapped' | 'needs-review'
  testDate: string
  unit: string
  value: string
}

const DATE_PATTERNS = [
  /(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})日?/,
  /(\d{4})[-/.年](\d{1,2})月?/,
] as const

function pad(value: string) {
  return value.padStart(2, '0')
}

export function buildLabReportDate(text: string) {
  for (const pattern of DATE_PATTERNS) {
    const match = text.match(pattern)

    if (!match) {
      continue
    }

    const [, year, month, day] = match
    return day ? `${year}-${pad(month)}-${pad(day)}` : `${year}-${pad(month)}`
  }

  return ''
}

function createReviewRow(rawText: string, fields: ReportFields, category: LabResultCategory, date: string, index: number): LabReviewRow | null {
  const item = matchLabIndicatorInText(category, fields.name, fields.unit)
  if (!item) {
    const withoutDate = rawText.replace(/\d{4}[-/.年]\d{1,2}(?:[-/.月]\d{1,2}日?)?/g, '').trim()
    if (!withoutDate || /^(?:检验日期|检查日期|报告日期|采样日期|日期|姓名|性别|年龄|科室|医院|标本|样本|检验报告|检验项目|项目名称)/.test(withoutDate)) return null
  }
  const range = parseReferenceRange(fields.reference)
  const value = fields.value.trim()
  const qualified = /[<>≤≥]|小于|大于|低于|高于/.test(value)
  const mapped = !!item && numberOrUndefined(value) !== undefined && (!fields.reference || !!range)
  return {
    id: `lab-review-${index}`, include: true,
    itemCode: item?.code ?? '', itemName: item?.name ?? fields.name,
    message: qualified ? '原报告为限定值，不能作为精确读数保存；请核对原报告或排除此行。'
      : !item ? '指标或单位尚不明确，请核对后选择指标，或排除此行。'
        : '请核对原报告的数值、单位与参考范围。',
    rawText,
    // 只有原报告提供的范围进入审核行；不可用字典默认值填补缺失的一侧。
    referenceHigh: String(range?.high ?? ''),
    referenceLow: String(range?.low ?? (fields.reference && !range ? fields.reference : '')),
    status: mapped ? 'mapped' : 'needs-review',
    testDate: fields.date ? buildLabReportDate(fields.date) : date,
    unit: fields.unit || item?.unit || '',
    value,
  }
}

export function extractLabReportReviewRows(ocrText: string, category: LabResultCategory): LabReviewRow[] {
  const rows: LabReviewRow[] = []
  let date = ''
  let columns: ReportColumns | null = null
  for (const [index, raw] of ocrText.split(/\r?\n/).entries()) {
    const line = raw.trim()
    if (!line || /^\|?[\s:|-]+\|?$/.test(line)) continue
    const cells = reportCells(line)
    const header = cells && reportColumns(cells)
    if (header) { columns = header; continue }
    const lineDate = buildLabReportDate(line)
    if (!cells && lineDate) date = lineDate
    if (/^#{1,6}\s|^Document page \d+$/i.test(line)) continue
    const fields = (cells && fieldsFromCells(cells, columns)) || fieldsFromText(line, category)
    const row = createReviewRow(line, fields, category, date, index)
    if (row) rows.push(row)
  }
  return rows
}

function numberOrUndefined(value: string) {
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value.trim())) {
    return undefined
  }

  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : undefined
}

export type LabReviewIssue = 'indicator' | 'value' | 'qualified-value' | 'unit' | 'date' | 'reference'

export function getLabReviewIssues(row: LabReviewRow, category?: LabResultCategory): LabReviewIssue[] {
  if (!row.include) return []
  const issues: LabReviewIssue[] = []
  if (!row.itemCode || (category && !findLabIndicator(category, row.itemCode))) issues.push('indicator')
  if (/[<>≤≥]|小于|大于|低于|高于/.test(row.value)) issues.push('qualified-value')
  else if (numberOrUndefined(row.value) === undefined) issues.push('value')
  const item = category ? findLabIndicator(category, row.itemCode) : null
  if (item && hasLabUnitConflict(item, row.unit)) issues.push('unit')
  if (!isCalendarDate(row.testDate)) issues.push('date')
  const low = numberOrUndefined(row.referenceLow)
  const high = numberOrUndefined(row.referenceHigh)
  if ((row.referenceLow.trim() && low === undefined) || (row.referenceHigh.trim() && high === undefined) || (low !== undefined && high !== undefined && low > high)) issues.push('reference')
  return issues
}

export function hasBlockingReviewRows(rows: LabReviewRow[], category?: LabResultCategory) {
  return rows.some((row) => getLabReviewIssues(row, category).length > 0)
}

export function toConfirmedLabReadings(rows: LabReviewRow[], category: LabResultCategory): LabResult[] {
  if (hasBlockingReviewRows(rows, category)) throw new Error('Resolve the included lab review rows before saving.')
  const directReadings = rows
    .filter((row) => row.include)
    .flatMap((row) => {
      const item = findLabIndicator(category, row.itemCode) ?? getLabIndicatorsByCategory(category).find((entry) => entry.code === row.itemCode)
      const value = numberOrUndefined(row.value)

      if (!item || value === undefined) {
        return []
      }

      return [
        {
          category,
          itemCode: item.code,
          itemName: item.name,
          referenceHigh: numberOrUndefined(row.referenceHigh),
          referenceLow: numberOrUndefined(row.referenceLow),
          source: 'ocr' as const,
          testDate: row.testDate.trim() || undefined,
          unit: row.unit.trim() || item.unit,
          value,
        },
      ]
    })

  return category === 'blood-routine' ? [...directReadings, ...buildDerivedBloodRoutineReadings(directReadings)] : directReadings
}
