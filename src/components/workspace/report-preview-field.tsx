/**
 * [INPUT]: Pearl fields, RHF/Zod draft validation and an existing field commit callback.
 * [OUTPUT]: Accessible editable value; cancellation and task locking keep the draft intact.
 * [POS]: Review field only; persistence and retry remain in the workspace controller.
 * [PROTOCOL]: Update the workspace map when this contract changes.
 */
import { useEffect, useRef, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Pencil, Check, X } from 'lucide-react'
import { Button, Field, TextareaField } from '@/design-system'
import { useLocale } from '@/lib/locale'
import { useFieldExitGuard } from '@/lib/workspace/session'
import type { PatientFieldTarget } from '@/types/patient'

type Props = {
  critical?: boolean; disabled: boolean; editValue?: string; fieldId?: string; hideLabel?: boolean;
  label: string; multiline?: boolean; onCommitField: (target: PatientFieldTarget, value: string) => void;
  placeholder?: string; target?: PatientFieldTarget; value: string;
}
const fieldIdOf = (target?: PatientFieldTarget) => target ? `${target.section}.${target.section === 'treatmentLine' ? `${target.lineNumber}.` : ''}${target.field}` : undefined

export function EditableCell({ critical = false, disabled, editValue, fieldId, hideLabel = false, label, multiline = false, onCommitField, placeholder, target, value }: Props) {
  const { locale } = useLocale()
  const zh = locale === 'zh'
  const [editing, setEditing] = useState(false)
  const committed = editValue ?? (value === '--' ? '' : value)
  const numeric = target?.section === 'basicInfo' && ['age', 'height', 'weight'].includes(target.field)
  // Match the existing domain's numeric-prefix parsing; do not invent clinical limits or discard text silently.
  const schema = z.object({ value: z.string().refine(v => !numeric || !v.trim() || /^-?\d+(?:\.\d+)?/.test(v.trim()), zh ? '请填写数值，或留空' : 'Enter a number, or leave blank') })
  const form = useForm({ defaultValues: { value: committed }, resolver: zodResolver(schema) })
  const draft = useWatch({ control: form.control, name: 'value' })
  const disabledRef = useRef(disabled)
  const submitting = useRef(false)
  const editEpoch = useRef(0)
  useEffect(() => { disabledRef.current = disabled }, [disabled])
  useFieldExitGuard(editing && draft !== committed)
  const id = fieldId ?? fieldIdOf(target)
  if (!editing || !target) return <Button kind="ghost" className="review-cell" data-editable-field={id} data-missing={critical && value === '--' || undefined} isDisabled={!target || disabled} aria-label={hideLabel ? label : undefined} onPress={() => { editEpoch.current++; form.reset({ value: committed }); setEditing(true) }}>
    <span className="review-cell-content">{!hideLabel && <span className="review-cell-label">{label}</span>}<span className="review-cell-value">{value}</span></span>
    {critical && value === '--' ? <span className="review-missing" aria-label={zh ? '待补充' : 'Missing'}>!</span> : target ? <Pencil size={15} className="review-edit-icon" aria-hidden="true"/> : null}
  </Button>
  return <form className="review-field-editor" data-editable-field={id} onSubmit={event => {
    event.preventDefault()
    if (disabledRef.current || submitting.current) return
    const epoch = editEpoch.current
    submitting.current = true
    void form.handleSubmit(({ value: next }) => {
      if (disabledRef.current || editEpoch.current !== epoch) return
      onCommitField(target, next)
      setEditing(false)
    })(event).finally(() => { submitting.current = false })
  }}>
    <Controller control={form.control} name="value" render={({ field, fieldState }) => multiline ? <TextareaField {...field} label={label} autoFocus isDisabled={disabled} placeholder={placeholder} error={fieldState.error?.message} className={hideLabel ? 'review-label-hidden' : undefined}/> : <Field {...field} label={label} autoFocus isDisabled={disabled} inputMode={numeric ? 'decimal' : undefined} placeholder={placeholder} error={fieldState.error?.message}/>}/>
    <div className="review-field-actions"><Button type="submit" tint="#6C9A80" isDisabled={disabled}><Check size={16}/>{zh ? '保存' : 'Save'}</Button><Button kind="ghost" type="button" onPress={() => { editEpoch.current++; setEditing(false) }}><X size={16}/>{zh ? '取消' : 'Cancel'}</Button></div>
  </form>
}
