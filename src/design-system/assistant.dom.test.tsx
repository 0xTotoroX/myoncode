// @vitest-environment happy-dom
/** [INPUT]: 实际输入组件和键盘事件。[OUTPUT]: Enter/Shift+Enter/中文输入法及重复发送保护。[POS]: 公共协作输入行为。 */
import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { AssistantConversation } from './assistant'
const labels = { input: '输入', placeholder: '输入内容', send: '发送', pending: '整理中' }
it('sends on Enter but preserves Shift+Enter and IME composition', () => {
  const send = vi.fn()
  render(<AssistantConversation labels={labels} context="佚名" input="提问" onInput={() => {}} onSend={send} busy={false} revision={0}>{null}</AssistantConversation>)
  const input = screen.getByRole('textbox')
  fireEvent.keyDown(input, { key: 'Enter', isComposing: true })
  fireEvent.keyDown(input, { key: 'Enter', shiftKey: true })
  expect(send).not.toHaveBeenCalled()
  fireEvent.keyDown(input, { key: 'Enter' })
  expect(send).toHaveBeenCalledOnce()
})
it('keeps input available while preventing duplicate sends during processing', () => {
  const send = vi.fn()
  const change = vi.fn()
  render(<AssistantConversation labels={labels} context="佚名" input="下一条" onInput={change} onSend={send} busy revision={0}>{null}</AssistantConversation>)
  expect(screen.getByRole('button', { name: '发送' })).toBeDisabled()
  fireEvent.change(screen.getByRole('textbox'), { target: { value: '保留后续输入' } })
  expect(change).toHaveBeenCalledWith('保留后续输入')
  fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' })
  expect(send).not.toHaveBeenCalled()
})
