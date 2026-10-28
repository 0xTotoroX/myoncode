/**
 * [INPUT]: 原病历、模型解析的字段补丁及确认/取消动作。
 * [OUTPUT]: EditReview，逐字段前后对照及长备注追加核对；不执行模型或持久化。
 * [POS]: 人工核对边界；空值明确显示清空，治疗字段标明阶段。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { Button, Card } from '@/design-system'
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
export function EditReview({ record, edits, busy, confirmDisabled = false, showHeading = true, onConfirm, onDiscard }: { record: PatientRecord; edits: PatientRecordEdit[]; busy: boolean; confirmDisabled?: boolean; showHeading?: boolean; onConfirm: () => void; onDiscard: () => void }) {
  const { locale } = useLocale()
  const zh = locale === 'zh'
  const proposal = applyPatientRecordEdits(record, edits)
  // The model can mention a field twice; show the final proposal once, not intermediate values.
  const unique = [...new Map(edits.map((edit) => [JSON.stringify(edit.target), edit])).values()]
  return <Card tone="plain" className="p-6" aria-label={zh ? '核对修改' : 'Review changes'}>
    {showHeading && <h2 className="mb-6 text-xl font-semibold">{zh ? '核对修改' : 'Review changes'}</h2>}
    <dl className="review-change-list">{unique.map(({ target }) => {
      const before = String(fieldValue(record, target) ?? '')
      const after = String(fieldValue(proposal, target) ?? '')
      const appended = before.length > 160 && after.startsWith(before) && after.length > before.length
      return <div key={JSON.stringify(target)}>
      <dt className="font-semibold">{target.section === 'treatmentLine' ? (zh ? `第 ${target.lineNumber} 线 · ` : `Line ${target.lineNumber} · `) : target.section === 'initialOnset' ? (zh ? '初发 · ' : 'Initial onset · ') : ''}{labels[target.field]?.[zh ? 0 : 1] ?? target.field}</dt>
      {appended ? <dd><details className="mb-4"><summary className="cursor-pointer py-3">{zh ? '查看原文' : 'View original text'}</summary><p className="whitespace-pre-wrap">{before}</p></details><p>{zh ? '新增内容' : 'Added text'}</p><ins className="whitespace-pre-wrap">{after.slice(before.length).trim()}</ins></dd> : <dd className="grid gap-2 sm:grid-cols-2"><div><span className="sr-only">{zh ? '修改前：' : 'Before: '}</span><del>{before || (zh ? '未填写' : 'Not recorded')}</del></div><div><span className="sr-only">{zh ? '修改后：' : 'After: '}</span><ins>{after || (zh ? '清空该字段' : 'Clear this field')}</ins></div></dd>}
    </div>})}</dl>
    <div className="review-change-actions pb-0"><Button tint="#6C9A80" isDisabled={busy || confirmDisabled} onPress={onConfirm}>{zh ? '确认修改' : 'Confirm changes'}</Button><Button kind="ghost" isDisabled={busy} onPress={onDiscard}>{zh ? '放弃修改' : 'Discard changes'}</Button></div>
  </Card>
}
