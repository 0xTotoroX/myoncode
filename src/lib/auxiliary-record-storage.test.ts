/**
 * [INPUT]: 当前症状/随访客户端与模拟 Supabase 请求边界。
 * [OUTPUT]: 必填 owner、编辑关联保持、零行写入与日期校验回归。
 * [POS]: 记录存储的可观察请求契约，数据库行为另由 test:database 验证。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const getUser = vi.fn()
const insert = vi.fn()
const update = vi.fn()
const from = vi.fn()
const rpc = vi.fn()
let response: { data: unknown; error: { code?: string; message: string } | null }

vi.mock('@/lib/supabase', () => ({ hasSupabaseEnv: true, getSupabaseClient: () => ({ auth: { getUser }, from, rpc }) }))

import { createFollowUpVisit, deleteFollowUpVisit, loadFollowUpVisits, setFollowUpStatus, updateFollowUpVisit } from './follow-up-storage'
import { createSideEffect, deleteSideEffect, loadSideEffects, updateSideEffect } from './side-effect-storage'

beforeEach(() => {
  vi.clearAllMocks()
  getUser.mockResolvedValue({ data: { user: { id: 'owner-1' } }, error: null })
  response = { data: { id: 'entry-1', patient_id: 'patient-1', visited_on: '2026-09-12', occurred_on: '2026-09-12' }, error: null }
  const builder = {
    delete: () => builder, limit: () => builder, eq: () => builder, order: () => builder, select: () => builder,
    then: (resolve: (page: typeof response) => unknown) => Promise.resolve(response).then(resolve),
    insert: (payload: unknown) => { insert(payload); return builder },
    update: (payload: unknown) => { update(payload); return builder },
    single: () => Promise.resolve(response), maybeSingle: () => Promise.resolve(response), returns: () => Promise.resolve(response),
  }
  from.mockReturnValue(builder)
  rpc.mockReturnValue(builder)
})

const visit = { visitedOn: '2026-09-12', conclusion: ' Updated ' }
const symptom = { occurredOn: '2026-09-12', severity: 'mild' as const, symptom: ' Fatigue ' }

describe('auxiliary record writes', () => {
  it('creates visits and symptoms with the authenticated owner and selected patient', async () => {
    await createFollowUpVisit('patient-1', visit, 'entry-1')
    await createSideEffect('patient-1', symptom)
    expect(rpc).toHaveBeenCalledWith('create_manual_follow_up_visit', {
      draft_id: 'entry-1', expected_owner_id: 'owner-1', target_patient_id: 'patient-1',
      entry: expect.objectContaining({ conclusion: 'Updated', visited_on: visit.visitedOn }),
    })
    expect(insert).toHaveBeenCalledTimes(1)
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ patient_id: 'patient-1', user_id: 'owner-1', symptom: 'Fatigue' }))
  })
  it.each([['MV001', 'changed'], ['MV002', 'deleted']])('passes recovery reason %s to the form', async (code, reason) => {
    response = { data: null, error: { code, message: 'Previously submitted' } }
    await expect(createFollowUpVisit('patient-1', visit, 'entry-1')).rejects.toMatchObject({ reason })
    expect(insert).not.toHaveBeenCalled()
  })
  it('requires a matching visit and patient in the creation acknowledgement', async () => {
    response = { data: { id: 'entry-1', patient_id: 'other-patient' }, error: null }
    await expect(createFollowUpVisit('patient-1', visit, 'entry-1')).rejects.toThrow('Could not save')
  })
  it('edits mutable fields without rewriting owner or patient identity', async () => {
    await updateFollowUpVisit('entry-1', visit)
    await updateSideEffect('entry-1', symptom)
    for (const [payload] of update.mock.calls) {
      expect(payload).not.toHaveProperty('patient_id')
      expect(payload).not.toHaveProperty('user_id')
    }
  })
  it('does not claim success when update, status change or deletion affects no row', async () => {
    response = { data: null, error: null }
    await expect(updateFollowUpVisit('gone', visit)).rejects.toThrow('no longer available')
    await expect(updateSideEffect('gone', symptom)).rejects.toThrow('no longer available')
    await expect(deleteFollowUpVisit('gone')).rejects.toThrow('no longer available')
    await expect(deleteSideEffect('gone')).rejects.toThrow('no longer available')
    await expect(setFollowUpStatus('gone', 'paused')).rejects.toThrow('no longer available')
  })
  it('rejects unauthenticated creates and invalid calendar ranges before writing', async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: null })
    await expect(createFollowUpVisit('patient-1', visit, 'entry-1')).rejects.toThrow('Authentication required')
    await expect(createSideEffect('patient-1', symptom)).rejects.toThrow('Authentication required')
    await expect(updateFollowUpVisit('entry-1', { ...visit, nextVisitOn: '2026-09-01' })).rejects.toThrow('Invalid')
    await expect(updateSideEffect('entry-1', { ...symptom, resolvedOn: '2026-02-30' })).rejects.toThrow('Invalid')
    await expect(updateSideEffect('entry-1', { ...symptom, symptom: '  ' })).rejects.toThrow('Invalid')
    expect(insert).not.toHaveBeenCalled()
    expect(update).not.toHaveBeenCalled()
  })
  it('surfaces unavailable tables rather than pretending the history is empty', async () => {
    response = { data: null, error: { code: 'PGRST205', message: 'Table unavailable' } }
    await expect(loadFollowUpVisits('patient-1')).rejects.toThrow('Table unavailable')
    await expect(loadSideEffects('patient-1')).rejects.toThrow('Table unavailable')
  })
})
