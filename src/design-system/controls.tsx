/**
 * [INPUT]: React Aria 原语、可选低饱和按钮色调、原生字段属性与 React ref。
 * [OUTPUT]: Button、Field、TextareaField、Checkbox、Switch、SegmentedControl。
 * [POS]: 无病例状态的公共控件；四页与组件预览共用。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { forwardRef, type ComponentProps, type CSSProperties, type ReactNode, type Ref } from 'react'
import {
  Button as AriaButton, TextField, Label, Input, TextArea, FieldError,
  Checkbox as AriaCheckbox, Switch as AriaSwitch, ToggleButtonGroup, ToggleButton,
  composeRenderProps,
} from 'react-aria-components'
import { Check } from 'lucide-react'
import { deriveCardTint } from './card-tint'

export type ButtonProps = ComponentProps<typeof AriaButton> & (
  { kind?: 'primary' | 'secondary'; tint?: string } |
  { kind: 'ghost' | 'danger'; tint?: never }
)
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button({ kind = 'secondary', tint, style, className, ...props }, ref) {
  const tintStyle = tint && (kind === 'primary' || kind === 'secondary') ? deriveCardTint(tint) : undefined
  return <AriaButton {...props} ref={ref} data-tint={tintStyle ? '' : undefined}
    style={composeRenderProps(style, value => ({ ...tintStyle, ...value }))}
    className={composeRenderProps(className, value => `button button-${kind} ${value ?? ''}`)} />
})

type TextProps = Omit<ComponentProps<typeof TextField>, 'children' | 'ref'> & {
  label: ReactNode
  error?: string
  placeholder?: string
}
export type FieldProps = TextProps & {
  ref?: Ref<HTMLInputElement>
  children?: ReactNode
  inputMode?: ComponentProps<typeof Input>['inputMode']
}
export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field({ label, error, children, inputMode, placeholder, className, ...props }, ref) {
  return <TextField {...props} isInvalid={props.isInvalid || !!error} validationBehavior="aria"
    className={composeRenderProps(className, value => `field ${value ?? ''}`)}>
    <Label>{label}</Label>
    <div className="input-wrap"><Input ref={ref} inputMode={inputMode} placeholder={placeholder} />{children}</div>
    {error && <FieldError>{error}</FieldError>}
  </TextField>
})
export type TextareaFieldProps = TextProps & { ref?: Ref<HTMLTextAreaElement> }
export const TextareaField = forwardRef<HTMLTextAreaElement, TextareaFieldProps>(function TextareaField({ label, error, placeholder, className, ...props }, ref) {
  return <TextField {...props} isInvalid={props.isInvalid || !!error} validationBehavior="aria"
    className={composeRenderProps(className, value => `field note-field ${value ?? ''}`)}>
    <Label>{label}</Label>
    <TextArea ref={ref} placeholder={placeholder} />
    {error && <FieldError>{error}</FieldError>}
  </TextField>
})

// 原生表单接入：保留浏览器日期/选择器、原生事件和ref，与组合Field共用样式角色。
export const NativeInput = forwardRef<HTMLInputElement, ComponentProps<'input'>>(function NativeInput({ className = '', ...props }, ref) {
  return <input {...props} ref={ref} className={`pearl-native-input ${className}`}/>
})
export const NativeTextarea = forwardRef<HTMLTextAreaElement, ComponentProps<'textarea'>>(function NativeTextarea({ className = '', ...props }, ref) {
  return <textarea {...props} ref={ref} className={`pearl-native-input pearl-native-textarea ${className}`}/>
})
export const NativeSelect = forwardRef<HTMLSelectElement, ComponentProps<'select'>>(function NativeSelect({ className = '', ...props }, ref) {
  return <select {...props} ref={ref} className={`pearl-native-input pearl-native-select ${className}`}/>
})

type CheckboxProps = Omit<ComponentProps<typeof AriaCheckbox>, 'children'> & { children: ReactNode }
export function Checkbox({ children, className, ...props }: CheckboxProps) {
  return <AriaCheckbox {...props} className={composeRenderProps(className, value => `checkbox ${value ?? ''}`)}>
    <span className="checkbox-box" aria-hidden="true"><Check size={14} /></span><span>{children}</span>
  </AriaCheckbox>
}
type SwitchProps = Omit<ComponentProps<typeof AriaSwitch>, 'children'> & { children?: ReactNode }
export function Switch({ children, className, ...props }: SwitchProps) {
  return <AriaSwitch {...props} className={composeRenderProps(className, value => `react-aria-Switch ${value ?? ''}`)}>
    <span className="switch-track" aria-hidden="true" />{children && <span>{children}</span>}
  </AriaSwitch>
}

export interface SegmentItem { id: string; label: ReactNode; isDisabled?: boolean }
export interface SegmentedControlProps {
  label: string
  value: string
  onChange: (value: string) => void
  items: readonly SegmentItem[]
  className?: string
}
export function SegmentedControl({ label, value, onChange, items, className = '' }: SegmentedControlProps) {
  const index = Math.max(0, items.findIndex(item => item.id === value))
  return <ToggleButtonGroup className={`segmented-control ${className}`} aria-label={label}
    style={{ '--segment-index': index, '--segment-count': items.length } as CSSProperties}
    selectionMode="single" disallowEmptySelection selectedKeys={[value]}
    onSelectionChange={keys => { const next = [...keys][0]; if (next != null) onChange(String(next)) }}>
    {items.map(item => <ToggleButton key={item.id} id={item.id} isDisabled={item.isDisabled}>{item.label}</ToggleButton>)}
  </ToggleButtonGroup>
}
