/**
 * [INPUT]: 依赖 @/lib/supabase 的客户端与 hasSupabaseEnv，依赖 network-status 的在线守卫。
 * [OUTPUT]: 对外提供 importFollowUpVisits、loadFollowUpVisits、createFollowUpVisit、updateFollowUpVisit、deleteFollowUpVisit、setFollowUpStatus 与随访类型。
 * [POS]: 随访 owner CRUD，新增提交用户归属，编辑保留患者关联，确认写入行数并显式报告读取失败。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { ensureBrowserOnline } from '@/lib/network-status'
import { isCalendarDate } from '@/lib/calendar-date'
import { getSupabaseClient, hasSupabaseEnv } from '@/lib/supabase'
import type { FollowUpStatus } from '@/types/patient'

export type FollowUpSource = { name: string; section: string }
export type FollowUpDateBasis = 'examination' | 'sample' | 'report' | 'visit'
export type FollowUpVisit = {
  dateBasis?: FollowUpDateBasis
  examination?: string
  sources?: FollowUpSource[]
  conclusion?: string
  doctor?: string
  id: string
  location?: string
  nextPlan?: string
  nextVisitOn?: string
  patientId: string
  visitedOn: string
}

export type FollowUpVisitInput = {
  dateBasis?: FollowUpDateBasis
  examination?: string | null
  conclusion?: string | null
  doctor?: string | null
  location?: string | null
  nextPlan?: string | null
  nextVisitOn?: string | null
  visitedOn: string
}

export class FollowUpStorageError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'FollowUpStorageError'
  }
}

export class SavedFollowUpDraftError extends FollowUpStorageError {
  readonly reason: 'changed' | 'deleted'

  constructor(reason: 'changed' | 'deleted') {
    super(reason === 'changed' ? 'Original draft already saved.' : 'Saved visit no longer available.')
    this.reason = reason
  }
}

type FollowUpVisitRow = {
  date_basis: FollowUpDateBasis
  examination: string | null
  sources: FollowUpSource[] | null
  conclusion: string | null
  doctor: string | null
  id: string
  location: string | null
  next_plan: string | null
  next_visit_on: string | null
  patient_id: string
  visited_on: string
}

const VISIT_COLUMNS = 'id, patient_id, visited_on, date_basis, examination, sources, location, doctor, conclusion, next_plan, next_visit_on'

function mapRow(row: FollowUpVisitRow): FollowUpVisit {
  return {
    dateBasis: row.date_basis ?? 'visit',
    examination: row.examination ?? undefined,
    sources: row.sources ?? [],
    conclusion: row.conclusion ?? undefined,
    doctor: row.doctor ?? undefined,
    id: row.id,
    location: row.location ?? undefined,
    nextPlan: row.next_plan ?? undefined,
    nextVisitOn: row.next_visit_on ?? undefined,
    patientId: row.patient_id,
    visitedOn: row.visited_on,
  }
}

function requireClient() {
  if (!hasSupabaseEnv) {
    throw new FollowUpStorageError('Missing Supabase environment variables.')
  }

  return getSupabaseClient()
}

function toEditableRow(input: FollowUpVisitInput) {
  if (!isCalendarDate(input.visitedOn) || (input.nextVisitOn && (!isCalendarDate(input.nextVisitOn) || input.nextVisitOn < input.visitedOn))) {
    throw new FollowUpStorageError('Invalid visit dates.')
  }

  return {
    ...(input.dateBasis !== undefined ? { date_basis: input.dateBasis } : {}),
    ...(input.examination !== undefined ? { examination: input.examination?.trim() || null } : {}),
    conclusion: input.conclusion?.trim() || null,
    doctor: input.doctor?.trim() || null,
    location: input.location?.trim() || null,
    next_plan: input.nextPlan?.trim() || null,
    next_visit_on: input.nextVisitOn || null,
    visited_on: input.visitedOn,
  }
}

/** One transaction, owner-bound and replay-safe; original files and OCR text are not payload fields. */
export async function importFollowUpVisits(patientId: string, visits: Array<FollowUpVisitInput & { id: string; sources: FollowUpSource[] }>) {
  ensureBrowserOnline()
  const supabase = requireClient()
  const { data: auth, error: authError } = await supabase.auth.getUser()
  if (authError || !auth.user) throw new FollowUpStorageError('Authentication required.')
  const { data, error } = await supabase.rpc('import_follow_up_visits', {
    target_patient_id: patientId, expected_owner_id: auth.user.id,
    entries: visits.map(visit => ({ id: visit.id, ...toEditableRow(visit), sources: visit.sources.map(source => ({ name: source.name, section: source.section })) })),
  })
  if (error) throw new FollowUpStorageError(error.message)
  if (!Array.isArray(data) || data.length !== visits.length) throw new FollowUpStorageError('Import result is incomplete.')
  return data as Array<{ id: string; input_id: string; status: 'inserted' | 'duplicate' | 'replayed' }>
}

export async function loadFollowUpVisits(patientId: string): Promise<FollowUpVisit[]> {
  ensureBrowserOnline()
  const supabase = requireClient()
  type HistoryRow = FollowUpVisitRow & { created_at: string }
  let cursor: HistoryRow | undefined
  let pageSize = 1000
  const visits: FollowUpVisit[] = []

  for (;;) {
    // Page on creation time and ID so editing the clinical date cannot move a visit across the cursor.
    let query = supabase.from('follow_up_visits')
      .select(`${VISIT_COLUMNS}, created_at`, cursor ? {} : { count: 'exact' })
      .eq('patient_id', patientId)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(pageSize)
    if (cursor) {
      query = query.or(`created_at.lt.${cursor.created_at},and(created_at.eq.${cursor.created_at},id.lt.${cursor.id})`)
    }
    const { data, error, count } = await query.returns<HistoryRow[]>()
    if (error) throw new FollowUpStorageError(error.message || 'Could not load follow-up visits.')
    const rows = data ?? []
    visits.push(...rows.map(mapRow))
    if (!rows.length || (!cursor && count === rows.length) || (cursor && rows.length < pageSize)) break
    // PostgREST may enforce a lower limit than the client requested.
    pageSize = rows.length
    cursor = rows[rows.length - 1]
  }
  // Stable sort preserves the database's creation order for visits on the same date.
  return visits.sort((left, right) => right.visitedOn.localeCompare(left.visitedOn))
}

export async function createFollowUpVisit(patientId: string, input: FollowUpVisitInput, draftId: string): Promise<FollowUpVisit> {
  ensureBrowserOnline()
  const supabase = requireClient()
  const row = toEditableRow(input)
  const { data: authData, error: authError } = await supabase.auth.getUser()

  if (authError || !authData.user) throw new FollowUpStorageError('Authentication required.')

  const { data, error } = await supabase.rpc('create_manual_follow_up_visit', {
    target_patient_id: patientId, expected_owner_id: authData.user.id, draft_id: draftId, entry: row,
  }).select(VISIT_COLUMNS).single<FollowUpVisitRow>()

  if (error?.code === 'MV001') throw new SavedFollowUpDraftError('changed')
  if (error?.code === 'MV002') throw new SavedFollowUpDraftError('deleted')
  if (error || data?.id !== draftId || data.patient_id !== patientId) {
    throw new FollowUpStorageError(error?.message || 'Could not save the follow-up visit.')
  }

  return mapRow(data)
}

export async function updateFollowUpVisit(id: string, input: FollowUpVisitInput): Promise<void> {
  ensureBrowserOnline()
  const supabase = requireClient()
  const { data, error } = await supabase
    .from('follow_up_visits')
    .update(toEditableRow(input))
    .eq('id', id)
    .select('id')
    .maybeSingle()

  if (error || !data) {
    throw new FollowUpStorageError(error?.message || 'Follow-up visit no longer available.')
  }
}

export async function deleteFollowUpVisit(id: string): Promise<void> {
  ensureBrowserOnline()
  const supabase = requireClient()
  const { data, error } = await supabase.from('follow_up_visits').delete().eq('id', id).select('id').maybeSingle()

  if (error || !data) {
    throw new FollowUpStorageError(error?.message || 'Follow-up visit no longer available.')
  }
}

export async function setFollowUpStatus(patientId: string, status: FollowUpStatus | null): Promise<void> {
  ensureBrowserOnline()
  const supabase = requireClient()
  const { data, error } = await supabase.from('patients').update({ follow_up_status: status }).eq('id', patientId).select('id').maybeSingle()

  if (error || !data) {
    throw new FollowUpStorageError(error?.message || 'Patient no longer available.')
  }
}
