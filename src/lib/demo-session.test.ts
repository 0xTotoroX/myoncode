/**
 * [INPUT]: createDemoSession/getDemoDashboard、虚构患者和领域类型。
 * [OUTPUT]: 单乳腺癌样例、跨读取者编辑、症状/随访、化验替换和重置回归。
 * [POS]: 演示唯一内存状态的行为测试，不读真实账户或服务。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { describe, expect, it } from 'vitest'
import { createDemoSession, getDemoDashboard } from './demo-session'
import { DEMO_DEFAULT_PATIENT_ID } from './demo-fixtures'
import { getPatientArchetype } from '@/types/patient'

describe('fictional demo session', () => {
  it('links every report and symptom to the single patient and the correct treatment stage', () => {
    const { records, batches, symptoms, visits } = createDemoSession().getState()
    expect(records).toHaveLength(1)
    expect(records[0].treatmentLines).toHaveLength(4)
    expect(records[0].labResults).toHaveLength(41)
    expect(batches).toHaveLength(14)
    expect(new Set(batches.map(batch => batch.id)).size).toBe(batches.length)
    for (const reading of records[0].labResults ?? []) {
      expect(batches.find(batch => batch.id === reading.batchId)).toMatchObject({ patientId: records[0].id, category: reading.category, testDate: reading.testDate })
    }
    for (const symptom of symptoms) {
      expect(symptom.patientId).toBe(records[0].id)
      expect(records[0].treatmentLines.some(line => line.id === symptom.lineId)).toBe(true)
    }
    expect(visits.every(visit => visit.patientId === records[0].id)).toBe(true)
  })

  it('starts with one breast cancer patient and isolates edits from other records', async () => {
    const session = createDemoSession()
    expect(session.getState().records.map(getPatientArchetype)).toEqual(['relapsed-advanced'])
    expect(session.getState().records[0].basicInfo).toMatchObject({ name: '向晴（虚构）', tumorType: '左乳浸润性癌（HR阳性/HER2低表达）' })
    await session.saveRecord({ id: 'test-other', basicInfo: { name: '隔离测试患者' }, treatmentLines: [] })
    const record = await session.loadRecord(DEMO_DEFAULT_PATIENT_ID)
    record.basicInfo!.name = '演示改名'
    await session.saveRecord(record)
    expect((await session.loadRecord(DEMO_DEFAULT_PATIENT_ID)).basicInfo?.name).toBe('演示改名')
    expect((await session.loadRecord('test-other')).basicInfo?.name).toBe('隔离测试患者')
    record.basicInfo!.name = '未保存的改名'
    expect((await session.loadRecord(DEMO_DEFAULT_PATIENT_ID)).basicInfo?.name).toBe('演示改名')
  })

  it('updates symptoms, follow-ups and dashboard from one session and restores on reset', async () => {
    const session = createDemoSession()
    const originalVisits = structuredClone(session.getState().visits)
    const originalSymptoms = structuredClone(session.getState().symptoms)
    const symptom = await session.createSymptom(DEMO_DEFAULT_PATIENT_ID, { occurredOn: '2026-10-26', symptom: '演示症状', severity: 'moderate' })
    await session.updateSymptom(symptom.id, { occurredOn: '2026-10-26', symptom: '更新后的症状', severity: 'mild', resolvedOn: '2026-10-27' })
    expect(getDemoDashboard(session.getState()).recentSideEffects[0]).toMatchObject({ symptom: '更新后的症状', ongoing: false })
    const visit = await session.createVisit(DEMO_DEFAULT_PATIENT_ID, { visitedOn: '2026-10-26', nextVisitOn: '2026-11-12', conclusion: '演示记录' })
    await session.updateVisit(visit.id, { visitedOn: '2026-10-26', nextVisitOn: '2026-11-13', conclusion: '已核对' })
    expect(originalVisits.map(item => item.id)).not.toContain(visit.id)
    expect(originalSymptoms.map(item => item.id)).not.toContain(symptom.id)
    for (const original of originalVisits) expect(session.getState().visits.find(item => item.id === original.id)).toEqual(original)
    for (const original of originalSymptoms) expect(session.getState().symptoms.find(item => item.id === original.id)).toEqual(original)
    expect((await session.loadVisits(DEMO_DEFAULT_PATIENT_ID))[0].conclusion).toBe('已核对')
    expect(getDemoDashboard(session.getState()).nextVisit?.patientId).toBe(DEMO_DEFAULT_PATIENT_ID)
    await session.setFollowUpStatus(DEMO_DEFAULT_PATIENT_ID, 'paused')
    expect((await session.loadRecord(DEMO_DEFAULT_PATIENT_ID)).followUpStatus).toBe('paused')
    await session.deleteSymptom(symptom.id)
    await session.deleteVisit(visit.id)
    expect(await session.loadSymptoms(DEMO_DEFAULT_PATIENT_ID)).toEqual(originalSymptoms)
    expect(await session.loadVisits(DEMO_DEFAULT_PATIENT_ID)).toEqual(originalVisits)
    session.rememberSymptom('自定义演示症状')
    await session.saveProfile({ displayName: '本次演示' })
    session.reset()
    expect(session.getState().resetVersion).toBe(1)
    expect(session.getState().profile.displayName).toBe('演示账号')
    expect(session.getState().customSymptoms).toEqual([])
    expect((await session.loadRecord(DEMO_DEFAULT_PATIENT_ID)).followUpStatus).toBe('treating')
  })

  it('confirms duplicate lab batches and replaces only the selected patient/date/category', async () => {
    const session = createDemoSession()
    const other = await session.saveRecord({ ...await session.loadRecord(DEMO_DEFAULT_PATIENT_ID), id: undefined, basicInfo: { name: '隔离测试患者' }, labResults: [], treatmentLines: [] })
    const originalCount = getDemoDashboard(session.getState()).labReadingCount
    const input = { batch: { patientId: DEMO_DEFAULT_PATIENT_ID, category: 'blood-routine' as const, testDate: '2026-10-26' }, readings: [{ category: 'blood-routine' as const, itemCode: 'WBC', itemName: '白细胞计数', value: 6.1 }] }
    expect((await session.saveLabBatch(input)).status).toBe('saved')
    expect((await session.saveLabBatch(input)).status).toBe('duplicate')
    expect(getDemoDashboard(session.getState()).labReadingCount).toBe(originalCount + 1)
    await session.saveLabBatch({ ...input, replaceExisting: true, readings: [{ ...input.readings[0], value: 6.8 }] })
    const record = await session.loadRecord(DEMO_DEFAULT_PATIENT_ID)
    expect(record.labResults?.filter((reading) => reading.testDate === '2026-10-26')).toHaveLength(1)
    expect(record.labResults?.at(-1)?.value).toBe(6.8)
    expect((await session.loadRecord(other.id!)).labResults).toHaveLength(0)
    expect(getDemoDashboard(session.getState()).labReadingCount).toBe(originalCount + 1)
  })

  it('keeps new records local and a new session starts with the original fixtures', async () => {
    const session = createDemoSession()
    const record = await session.saveRecord({ basicInfo: { name: '新增演示' }, treatmentLines: [] })
    expect(record.id).toMatch(/^demo-patient-/)
    expect((await session.loadRecord(record.id!)).basicInfo?.name).toBe('新增演示')
    expect(getDemoDashboard(session.getState()).patientCount).toBe(2)
    expect(createDemoSession().getState().records).toHaveLength(1)
  })
})
