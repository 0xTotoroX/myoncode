/**
 * [INPUT]: 原病历、模型解析的字段补丁及确认/取消动作。
 * [OUTPUT]: EditReview，逐字段前后对照；不执行模型或持久化。
 * [POS]: 人工核对边界；空值明确显示清空，治疗字段标明阶段。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { Button } from '@/components/ui/button'
import { useLocale } from '@/lib/locale'
import { applyPatientRecordEdits, type PatientRecordEdit } from '@/lib/records/record-editing'
import type { PatientFieldTarget, PatientRecord } from '@/types/patient'

const labels: Record<string, [string, string]> = {
  name: ['姓名', 'Name'], gender: ['性别', 'Gender'], age: ['年龄', 'Age'], height: ['身高', 'Height'], weight: ['体重', 'Weight'], tumorType: ['肿瘤类型', 'Tumor type'], diagnosisDate: ['诊断日期', 'Diagnosis date'], stage: ['分期', 'Stage'], triggerDate: ['初发日期', 'Initial onset date'], treatment: ['初发治疗', 'Initial treatment'], immunohistochemistry: ['免疫组化', 'Immunohistochemistry'], geneticTest: ['基因检测', 'Genetic testing'], startDate: ['开始日期', 'Start date'], endDate: ['结束日期', 'End date'], regimen: ['治疗方案', 'Regimen'], biopsy: ['病理', 'Biopsy'], clinicalNotes: ['临床备注', 'Clinical notes'],
}
function fieldValue(record: PatientRecord, target: PatientFieldTarget) {
  if (target.section === 'record') return record[target.field]
  if (target.section === 'treatmentLine') return record.treatmentLines.find((line) => line.lineNumber === target.lineNumber)?.[target.field]
  return target.section === 'basicInfo' ? record.basicInfo?.[target.field] : record.initialOnset?.[target.field]
}
export function EditReview({ record, edits, busy, onConfirm, onDiscard }: { record: PatientRecord; edits: PatientRecordEdit[]; busy: boolean; onConfirm: () => void; onDiscard: () => void }) {
  const { locale } = useLocale()
  const zh = locale === 'zh'
  const proposal = applyPatientRecordEdits(record, edits)
  // The model can mention a field twice; show the final proposal once, not intermediate values.
  const unique = [...new Map(edits.map((edit) => [JSON.stringify(edit.target), edit])).values()]
  return <section className="rounded-[var(--ff-radius-card)] bg-[var(--ff-surface-panel)] p-6" aria-labelledby="edit-review-heading">
    <h2 className="mb-6 text-xl font-semibold" id="edit-review-heading">{zh ? '核对修改' : 'Review changes'}</h2>
    <dl className="ff-change-list">{unique.map(({ target }) => <div key={JSON.stringify(target)}>
      <dt className="font-semibold">{target.section === 'treatmentLine' ? (zh ? `第 ${target.lineNumber} 线 · ` : `Line ${target.lineNumber} · `) : target.section === 'initialOnset' ? (zh ? '初发 · ' : 'Initial onset · ') : ''}{labels[target.field]?.[zh ? 0 : 1] ?? target.field}</dt>
      <dd className="grid gap-2 sm:grid-cols-2"><div><span className="sr-only">{zh ? '修改前：' : 'Before: '}</span><del>{String(fieldValue(record, target) ?? (zh ? '未填写' : 'Not recorded'))}</del></div><div><span className="sr-only">{zh ? '修改后：' : 'After: '}</span><ins>{String(fieldValue(proposal, target) ?? (zh ? '清空该字段' : 'Clear this field'))}</ins></div></dd>
    </div>)}</dl>
    <div className="ff-task-actions pb-0"><Button tint="mint" disabled={busy} onClick={onConfirm}>{zh ? '确认修改' : 'Confirm changes'}</Button><Button variant="ghost" disabled={busy} onClick={onDiscard}>{zh ? '放弃修改' : 'Discard changes'}</Button></div>
  </section>
}
