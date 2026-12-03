/**
 * [INPUT]: 随访草稿、已保存记录与来源标记。
 * [OUTPUT]: 校验、精确去重、人工合并和已有记录比较。
 * [POS]: 无网络副作用的核对规则，真实产品与演示共用。
 * [PROTOCOL]: 变更时同步 src/lib/AGENTS.md。
 */
import { isCalendarDate } from './calendar-date'
import type { FollowUpDateBasis, FollowUpSource, FollowUpVisit, FollowUpVisitInput } from './follow-up-storage'
export type FollowUpDraft = FollowUpVisitInput & { id: string; sources: FollowUpSource[] }
export const FOLLOW_UP_DATE_LABELS: Record<FollowUpDateBasis, { zh: string; en: string }> = {
  examination: { zh: '检查日期', en: 'Examination date' }, sample: { zh: '采样日期', en: 'Sample date' }, report: { zh: '报告日期', en: 'Report date' }, visit: { zh: '就诊日期', en: 'Visit date' },
}
const clean = (text: string | null | undefined) => (text ?? '').normalize('NFKC').toLowerCase().trim().replace(/\s+/g, ' ')
export function followUpKey(visit: FollowUpVisitInput) {
  return [visit.visitedOn, visit.examination, visit.conclusion, visit.location, visit.doctor, visit.nextPlan, visit.nextVisitOn, visit.dateBasis ?? 'visit'].map(clean).join('\u001f')
}
export function mergeFollowUpSources(a: FollowUpSource[] = [], b: FollowUpSource[] = []) {
  return [...new Map([...a, ...b].map(source => [JSON.stringify(source), source])).values()]
}
export function deduplicateFollowUps(rows: FollowUpDraft[]) {
  const unique = new Map<string, FollowUpDraft>()
  for (const row of rows) {
    const key = followUpKey(row)
    const previous = unique.get(key)
    unique.set(key, previous ? { ...previous, sources: mergeFollowUpSources(previous.sources, row.sources) } : row)
  }
  return [...unique.values()]
}
function examKey(visit: FollowUpVisitInput) {
  const exam = clean(visit.examination)
  return exam ? JSON.stringify([visit.visitedOn, visit.dateBasis ?? 'visit', exam]) : null
}
export function sameFollowUpExam(a: FollowUpVisitInput, b: FollowUpVisitInput) {
  const key = examKey(a)
  return key !== null && key === examKey(b)
}
export function mergeFollowUpDrafts(a: FollowUpDraft, b: FollowUpDraft): FollowUpDraft {
  if (!sameFollowUpExam(a, b)) throw new Error('Only the same date and examination can be merged.')
  if (a.nextVisitOn && b.nextVisitOn && a.nextVisitOn !== b.nextVisitOn) throw new Error('下次随访日期不同，请先核对日期再合并。')
  const combine = (first?: string | null, second?: string | null) => [...new Set([first?.trim(), second?.trim()].filter(Boolean))].join('\n\n')
  return {
    ...a, conclusion: combine(a.conclusion, b.conclusion), nextPlan: combine(a.nextPlan, b.nextPlan),
    location: combine(a.location, b.location), doctor: combine(a.doctor, b.doctor),
    nextVisitOn: a.nextVisitOn || b.nextVisitOn,
    sources: mergeFollowUpSources(a.sources, b.sources),
  }
}
export function followUpDraftIssue(row: FollowUpVisitInput & { sources?: FollowUpSource[] }) {
  if (!isCalendarDate(row.visitedOn)) return '检查日期无效'
  if (row.nextVisitOn && (!isCalendarDate(row.nextVisitOn) || row.nextVisitOn < row.visitedOn)) return '下次随访日期不能早于检查日期'
  if (!row.examination?.trim() && !row.conclusion?.trim()) return '请填写检查项目或结论'
  if ((row.examination?.length ?? 0) > 240 || (row.conclusion?.length ?? 0) > 2000 || (row.nextPlan?.length ?? 0) > 2000 || (row.location?.length ?? 0) > 120 || (row.doctor?.length ?? 0) > 120) return '内容过长，请拆分或核对后精简'
  if (row.sources && (row.sources.length > 40 || row.sources.some(source => !source.name.trim() || source.name.trim().length > 240 || source.section.length > 240 || /[\\/]|^[A-Za-z]+:/.test(source.name) || /(^[\\/]|[A-Za-z]+:\/\/)/.test(source.section)))) return '来源名称无效或过长，请缩短文件名后重新选择文件'
  return null
}
export function compareFollowUps<T extends FollowUpDraft & { include: boolean }>(rows: T[], existing: FollowUpVisit[]) {
  const savedKeys = new Set<string>()
  const savedByExam = new Map<string, Set<string>>()
  for (const visit of existing) {
    const key = followUpKey(visit)
    savedKeys.add(key)
    const exam = examKey(visit)
    if (exam === null) continue
    const group = savedByExam.get(exam)
    if (group) group.add(key)
    else savedByExam.set(exam, new Set([key]))
  }

  const drafts = rows.map(row => ({ row, key: followUpKey(row), exam: examKey(row) }))
  const selectedByExam = new Map<string, typeof drafts>()
  for (const item of drafts) {
    if (!item.row.include || item.exam === null) continue
    const group = selectedByExam.get(item.exam)
    if (group) group.push(item)
    else selectedByExam.set(item.exam, [item])
  }
  return drafts.map(({ key, exam }) => {
    const saved = exam === null ? undefined : savedByExam.get(exam)
    const mergeTarget = exam === null ? undefined : selectedByExam.get(exam)?.find(item => item.key !== key)?.row
    const differentSaved = Boolean(saved && (saved.size > 1 || !saved.has(key)))
    return { exact: savedKeys.has(key), hasDifference: differentSaved || Boolean(mergeTarget), mergeTarget }
  })
}
