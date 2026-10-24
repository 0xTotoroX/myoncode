/**
 * [INPUT]: Full PatientRecord, existing field edits and missing-field/follow-up state.
 * [OUTPUT]: Pearl review sheet; demographics and every treatment stage remain editable with their own evidence.
 * [POS]: Review projection only; no duplicated patient state or persistence. Layout replaces the old summary ledger.
 * [PROTOCOL]: Update workspace/AGENTS.md and behavior coverage when this boundary changes.
 */
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Card } from '@/design-system'
import { useLocale } from '@/lib/locale'
import { getCopy, copy } from '@/lib/copy'
import { formatHeight, formatWeight } from '@/lib/records/patient-metrics'
import type { BasicInfo, PatientFieldTarget, PatientRecord } from '@/types/patient'
import { EditableCell } from './report-preview-field'
import './review.css'

type Props = {
  followUpCount?: number; isExtracting: boolean; isSaving: boolean; isLocked?: boolean;
  onCommitField: (target: PatientFieldTarget, value: string) => void; record: PatientRecord;
  recordDetailsHref?: string; remainingMissing: string[]; setReportRef: (node: HTMLDivElement | null) => void; theme: 'dark' | 'light';
}
const display = (v: unknown) => v === undefined || v === null || (typeof v === 'string' && !v.trim()) ? '--' : String(v)

export function ReportPreviewFrame({ followUpCount = 0, isExtracting, isSaving, isLocked, onCommitField, record, recordDetailsHref, remainingMissing, setReportRef }: Props) {
  const { locale } = useLocale()
  const zh = locale === 'zh'
  const locked = isExtracting || isSaving || !!isLocked
  const basic = record.basicInfo ?? {}
  const cell = (target: PatientFieldTarget, label: string, value: unknown, multiline = false, critical = false, editValue?: string) => <EditableCell key={`${target.section}-${target.field}`} disabled={locked} target={target} label={label} value={display(value)} multiline={multiline} critical={critical} editValue={editValue} onCommitField={onCommitField}/>
  const basicFields: [keyof BasicInfo, string, unknown][] = [
    ['name', zh ? '姓名' : 'Name', basic.name], ['gender', zh ? '性别' : 'Gender', basic.gender],
    ['age', zh ? '年龄' : 'Age', basic.age === undefined ? undefined : `${basic.age} ${zh ? '岁' : 'years'}`],
    ['height', zh ? '身高' : 'Height', formatHeight(basic.height)], ['weight', zh ? '体重' : 'Weight', formatWeight(basic.weight)],
    ['tumorType', zh ? '肿瘤类型' : 'Tumor type', basic.tumorType], ['stage', zh ? '分期' : 'Stage', basic.stage], ['diagnosisDate', zh ? '诊断日期' : 'Diagnosis date', basic.diagnosisDate],
  ]
  return <section aria-label={getCopy(copy.timeline.tableTitle, locale)} className="review-record">
    <div ref={setReportRef}>
      {remainingMissing.length > 0 && <p className="review-completeness" role="status">{zh ? `待补充 ${remainingMissing.length} 项 · 第 ${followUpCount}/3 轮追问` : `${remainingMissing.length} missing · round ${followUpCount}/3`}</p>}
      <Card tone="plain" className="review-sheet">
        <section><h2>{getCopy(copy.timeline.basicInfoTitle, locale)}</h2><div className="review-fields">{basicFields.map(([field, label, value]) => cell({ section: 'basicInfo', field }, label, value, false, field === 'tumorType' || field === 'stage', ['age', 'height', 'weight'].includes(field) ? String(basic[field] ?? '') : undefined))}</div></section>
        {record.initialOnset && <section aria-label={zh ? '初发治疗' : 'Initial treatment'}><h2>{zh ? '初发治疗' : 'Initial treatment'}</h2><div className="review-fields">
          {cell({ section: 'initialOnset', field: 'triggerDate' }, zh ? '初发日期' : 'Onset date', record.initialOnset.triggerDate)}
          {cell({ section: 'initialOnset', field: 'treatment' }, zh ? '治疗方案' : 'Treatment', record.initialOnset.treatment, true, !record.treatmentLines.length)}
          {cell({ section: 'initialOnset', field: 'geneticTest' }, zh ? '基因检测' : 'Genetic testing', record.initialOnset.geneticTest, true)}
          {cell({ section: 'initialOnset', field: 'immunohistochemistry' }, zh ? '免疫组化' : 'Immunohistochemistry', record.initialOnset.immunohistochemistry, true)}
        </div></section>}
        {record.treatmentLines.length === 0 && !record.initialOnset && <section><h2>{zh ? '治疗经过' : 'Treatment'}</h2>{cell({ section: 'initialOnset', field: 'treatment' }, zh ? '治疗方案' : 'Treatment', undefined, true, true)}</section>}
        {[...record.treatmentLines].sort((a, b) => a.lineNumber - b.lineNumber).map(line => <section key={line.lineNumber} aria-label={zh ? `第 ${line.lineNumber} 线` : `Line ${line.lineNumber}`}><h2>{zh ? `第 ${line.lineNumber} 线` : `Line ${line.lineNumber}`}</h2><div className="review-fields">
          {cell({ section: 'treatmentLine', lineNumber: line.lineNumber, field: 'startDate' }, zh ? '开始日期' : 'Start date', line.startDate)}
          {cell({ section: 'treatmentLine', lineNumber: line.lineNumber, field: 'endDate' }, zh ? '结束日期' : 'End date', line.endDate)}
          {cell({ section: 'treatmentLine', lineNumber: line.lineNumber, field: 'regimen' }, zh ? '治疗方案' : 'Regimen', line.regimen, true, true)}
          {cell({ section: 'treatmentLine', lineNumber: line.lineNumber, field: 'biopsy' }, zh ? '病理' : 'Biopsy', line.biopsy, true)}
          {cell({ section: 'treatmentLine', lineNumber: line.lineNumber, field: 'geneticTest' }, zh ? '基因检测' : 'Genetic testing', line.geneticTest, true)}
          {cell({ section: 'treatmentLine', lineNumber: line.lineNumber, field: 'immunohistochemistry' }, zh ? '免疫组化' : 'Immunohistochemistry', line.immunohistochemistry, true)}
        </div></section>)}
        <section><h2>{zh ? '临床备注' : 'Clinical notes'}</h2><EditableCell disabled={locked} target={{ section: 'record', field: 'clinicalNotes' }} label={zh ? '备注内容' : 'Notes'} hideLabel value={display(record.clinicalNotes)} editValue={record.clinicalNotes ?? ''} multiline onCommitField={onCommitField}/></section>
        {!!record.labResults?.length && <section><h2>{zh ? '检查结果' : 'Lab results'}</h2><div className="review-labs" tabIndex={0}><table><thead><tr>{(zh ? ['日期', '项目', '结果', '单位'] : ['Date', 'Item', 'Result', 'Unit']).map(label => <th key={label}>{label}</th>)}</tr></thead><tbody>{record.labResults.map((r, i) => <tr key={r.id ?? i}><td>{r.testDate || '--'}</td><th scope="row">{r.itemName}</th><td>{r.value}</td><td>{r.unit || '--'}</td></tr>)}</tbody></table></div></section>}
      </Card>
      {recordDetailsHref && <Link className="home-action" to={recordDetailsHref}>{zh ? '打开病历详情' : 'Open record detail'}<ArrowRight size={18}/></Link>}
    </div>
  </section>
}
