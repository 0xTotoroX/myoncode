/**
 * [INPUT]: 同源的虚构乳腺癌 JSON、PatientRecord 与随访、症状类型。
 * [OUTPUT]: 单患者的病历、化验、随访、症状和同患者固定提取示例。
 * [POS]: 公开演示的数据适配层；病例事实与隔离预览共用 demo-breast-cancer.json。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md。
 */
import referenceCase from './demo-breast-cancer.json'
import type { FollowUpVisit } from '@/lib/follow-up-storage'
import type { SideEffectRecord, SideEffectSeverity } from '@/lib/side-effect-storage'
import type { LabReportBatch, LabResultCategory, PatientRecord } from '@/types/patient'

// 保留已有复发病例深链接的身份；该 ID 不编码当前患者姓名或病种。
export const DEMO_DEFAULT_PATIENT_ID = 'demo-relapsed'
export const DEMO_AS_OF = referenceCase.asOf
export const DEMO_DISCLOSURE = '虚构资料 · 修改只在本次演示中保留，不写入真实账户；刷新或重置后恢复。AI 与识别均为固定示例。'
const lineId = (lineNumber: number) => `${DEMO_DEFAULT_PATIENT_ID}-line-${lineNumber}`
const batchId = (id: string) => `${DEMO_DEFAULT_PATIENT_ID}-${id}`

export function createDemoRecords(): PatientRecord[] {
  const record = structuredClone(referenceCase.productRecord)
  return [{
    ...record,
    id: DEMO_DEFAULT_PATIENT_ID,
    followUpStatus: record.followUpStatus as PatientRecord['followUpStatus'],
    treatmentLines: record.treatmentLines.map(line => ({ ...line, id: lineId(line.lineNumber) })),
    labResults: referenceCase.labBatches.flatMap(batch => batch.readings.map((reading, index) => ({
      ...reading,
      id: `${batchId(batch.id)}-${index}`,
      batchId: batchId(batch.id),
      patientId: DEMO_DEFAULT_PATIENT_ID,
      category: batch.category as LabResultCategory,
      testDate: batch.testDate,
      source: 'test' as const,
    }))),
  }]
}

export function createDemoBatches(records: PatientRecord[]): LabReportBatch[] {
  const referenced = new Set(records.flatMap(record => (record.labResults ?? []).map(reading => reading.batchId)))
  return referenceCase.labBatches.filter(batch => referenced.has(batchId(batch.id))).map(batch => ({
    id: batchId(batch.id), patientId: DEMO_DEFAULT_PATIENT_ID,
    category: batch.category as LabResultCategory, testDate: batch.testDate,
    sourceFileName: batch.sourceFileName, reviewStatus: batch.reviewStatus as LabReportBatch['reviewStatus'],
  }))
}

export function createDemoSymptoms(): SideEffectRecord[] {
  return referenceCase.symptoms.map(({ lineNumber, ...symptom }) => ({
    ...symptom, id: `${DEMO_DEFAULT_PATIENT_ID}-${symptom.id}`,
    patientId: DEMO_DEFAULT_PATIENT_ID, lineId: lineId(lineNumber),
    severity: symptom.severity as SideEffectSeverity,
    resolvedOn: symptom.resolvedOn ?? undefined,
  })).sort((a, b) => b.occurredOn.localeCompare(a.occurredOn))
}

export function createDemoVisits(): FollowUpVisit[] {
  return referenceCase.followUpVisits.map(visit => ({
    ...visit, id: `${DEMO_DEFAULT_PATIENT_ID}-visit-${visit.visitedOn}`, patientId: DEMO_DEFAULT_PATIENT_ID,
  })).sort((a, b) => b.visitedOn.localeCompare(a.visitedOn))
}

const { basicInfo, initialOnset, treatmentLines, clinicalNotes } = referenceCase.productRecord
export const DEMO_INTAKE_TEXT = [
  `${basicInfo.name}，${basicInfo.age}岁，${basicInfo.gender}。${basicInfo.tumorType}，${basicInfo.stage}。`,
  initialOnset.treatment, initialOnset.immunohistochemistry,
  ...treatmentLines.map(line => [`第${line.lineNumber}线：${line.startDate}起，${line.regimen}。`, line.immunohistochemistry, 'geneticTest' in line ? line.geneticTest : null].filter(Boolean).join('\n')),
  clinicalNotes,
].join('\n\n')

export function createDemoExtraction(): PatientRecord {
  return createDemoRecords()[0]
}
