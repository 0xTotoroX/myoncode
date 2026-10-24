// @vitest-environment happy-dom
/** [INPUT]: React 18、RHF 和真实 Pearl 字段。[OUTPUT]: ref/表单焦点与可访问校验回归。
 * [POS]: 迁移兼容性检查，不以 CSS 字符串代替交互。
 * [PROTOCOL]: API变化时同步受影响场景与地图。 */
import { expect, it, vi } from 'vitest'
import { createRef } from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Controller, useForm } from 'react-hook-form'
import { Button, Field, TextareaField } from './controls'

it('forwards input, textarea and button refs through React 18', () => {
  const input = createRef<HTMLInputElement>()
  const textarea = createRef<HTMLTextAreaElement>()
  const button = createRef<HTMLButtonElement>()
  render(<><Field label="结果" ref={input}/><TextareaField label="备注" ref={textarea}/><Button ref={button}>保存</Button></>)
  expect(input.current).toBe(screen.getByRole('textbox', { name: '结果' }))
  expect(textarea.current).toBe(screen.getByRole('textbox', { name: '备注' }))
  expect(button.current).toBe(screen.getByRole('button', { name: '保存' }))
  input.current?.focus()
  expect(document.activeElement).toBe(input.current)
})

it('focuses a required review field and submits the corrected draft', async () => {
  const save = vi.fn()
  function Review() {
    const { control, handleSubmit } = useForm({ defaultValues: { value: '' } })
    return <form aria-label="核对" onSubmit={handleSubmit(save)}>
      <Controller name="value" control={control} rules={{ required: '填写检查结果' }} render={({ field, fieldState }) => <Field {...field} label="检查结果" error={fieldState.error?.message}/>}/>
      <Button type="submit">确认</Button>
    </form>
  }
  render(<Review/>)
  fireEvent.submit(screen.getByRole('form', { name: '核对' }))
  await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('textbox', { name: '检查结果' })))
  expect(save).not.toHaveBeenCalled()
  fireEvent.change(screen.getByRole('textbox', { name: '检查结果' }), { target: { value: '6.3' } })
  fireEvent.submit(screen.getByRole('form', { name: '核对' }))
  await waitFor(() => expect(save).toHaveBeenCalledWith({ value: '6.3' }, expect.anything()))
})
