/**
 * [INPUT]: 本机隔离后端、空的合成账户与公开乳腺癌病例 JSON。
 * [OUTPUT]: 一位合成患者、分阶段治疗、化验批次、症状、随访及生成的患者 ID。
 * [POS]: 完整预览的数据适配层；不读取生产配置，不清理已有记录。
 * [PROTOCOL]: 职责变化时更新此头部与 scripts/AGENTS.md。
 */
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { createClient } from '@supabase/supabase-js'

export async function seedPreviewPatient({ api, anonKey, account }) {
  assert.equal(api, 'http://127.0.0.1:55531', 'Only the isolated workflow backend is allowed')
  assert.match(account.email, /^(owner|other)-[\da-f-]+@example\.test$/)
  const source = JSON.parse(await readFile(new URL('../src/lib/demo-breast-cancer.json', import.meta.url), 'utf8'))
  assert.equal(source.synthetic, true)
  const client = createClient(api, anonKey, { auth: { persistSession: false, autoRefreshToken: false } })
  const checked = (result, step) => {
    if (result.error) throw new Error(`${step}: ${result.error.message}`)
    return result.data
  }
  try {
    const auth = checked(await client.auth.signInWithPassword({ email: account.email, password: account.password }), 'Synthetic login')
    assert.equal(auth.user.id, account.id)
    const existing = checked(await client.from('patients').select('id').eq('user_id', account.id), 'Check empty preview account')
    assert.equal(existing.length, 0, 'Seed only a new empty preview account')
    const saved = checked(await client.rpc('persist_patient_record', {
      record: source.productRecord, expected_owner_id: account.id, create_request_id: randomUUID(),
    }), 'Create reference patient')
    const patientId = saved.id
    const lines = checked(await client.from('treatment_lines').select('id,line_number').eq('patient_id', patientId), 'Read treatment identities')
    checked(await client.from('patients').update({ follow_up_status: source.productRecord.followUpStatus }).eq('id', patientId).eq('user_id', account.id), 'Follow-up status')
    for (const batch of source.labBatches) {
      checked(await client.rpc('save_lab_report_batch', {
        batch: { patient_id: patientId, category: batch.category, test_date: batch.testDate, source_file_name: batch.sourceFileName, review_status: batch.reviewStatus },
        readings: batch.readings.map(reading => ({ patient_id: patientId, category: batch.category, test_date: batch.testDate, item_code: reading.itemCode, item_name: reading.itemName, value: reading.value, unit: reading.unit, reference_low: reading.referenceLow, reference_high: reading.referenceHigh, source: 'test' })),
        replace_existing: false,
      }), 'Create synthetic lab batch')
    }
    checked(await client.from('side_effects').insert(source.symptoms.map(symptom => ({
      user_id: account.id, patient_id: patientId,
      line_id: lines.find(line => line.line_number === symptom.lineNumber)?.id,
      occurred_on: symptom.occurredOn, resolved_on: symptom.resolvedOn,
      symptom: symptom.symptom, severity: symptom.severity, notes: symptom.notes, medication: symptom.medication,
    }))), 'Create synthetic symptoms')
    checked(await client.from('follow_up_visits').insert(source.followUpVisits.map(visit => ({
      user_id: account.id, patient_id: patientId, visited_on: visit.visitedOn, next_visit_on: visit.nextVisitOn,
      location: visit.location, conclusion: visit.conclusion, next_plan: visit.nextPlan,
    }))), 'Create synthetic follow-ups')
    return patientId
  } finally {
    await client.auth.signOut({ scope: 'local' })
  }
}
