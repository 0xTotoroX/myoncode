/** [INPUT]: 对话节点、输入状态与发送动作。[OUTPUT]: AssistantConversation 公共协作布局。
 * [POS]: 可滚动结果与常驻输入区；不认识病历、模型或存储。[PROTOCOL]: 同步设计系统地图与组件 API。 */
import { useEffect, useRef, type ReactNode } from 'react'
import { ArrowUp, LoaderCircle } from 'lucide-react'
import { Button, NativeTextarea } from './controls'

export function AssistantConversation({ context, children, empty, actions, input, onInput, onSend, busy, disabled, labels, revision }: {
  context: ReactNode; children: ReactNode; empty?: ReactNode; actions?: ReactNode
  input: string; onInput: (value: string) => void; onSend: () => void; busy: boolean; disabled?: boolean
  labels: { input: string; placeholder: string; send: string; pending: string }; revision: number
}) {
  const log = useRef<HTMLDivElement>(null)
  const followEnd = useRef(true)
  useEffect(() => {
    if (log.current && followEnd.current) log.current.scrollTop = log.current.scrollHeight
  }, [revision, busy])
  return <div className="pearl-conversation">
    <div className="pearl-conversation-context">{context}</div>
    <div className="pearl-conversation-log" ref={log} role="log" aria-label={labels.input} aria-live="polite" aria-relevant="additions text" onScroll={() => { const node = log.current; if (node) followEnd.current = node.scrollHeight - node.scrollTop - node.clientHeight < 72 }}>
      {empty}{children}
      {busy && <p className="pearl-conversation-pending" role="status"><LoaderCircle size={16}/>{labels.pending}</p>}
    </div>
    <form className="pearl-composer" onSubmit={event => { event.preventDefault(); if (!busy && !disabled && input.trim()) { followEnd.current = true; onSend() } }}>
      <NativeTextarea aria-label={labels.input} placeholder={labels.placeholder} value={input} maxLength={6000} rows={3} onChange={event => onInput(event.target.value)} onKeyDown={event => {
        if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode !== 229) {
          event.preventDefault()
          event.currentTarget.form?.requestSubmit()
        }
      }}/>
      <div className="pearl-composer-actions">{actions}<Button type="submit" tint="#6C9A80" className="pearl-icon-button pearl-composer-send" isDisabled={busy || disabled || !input.trim()} aria-label={labels.send}><ArrowUp size={19}/></Button></div>
    </form>
  </div>
}
