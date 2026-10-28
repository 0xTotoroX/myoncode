/**
 * [INPUT]: 当前已保存患者、WorkspaceSession 内存会话及 Pearl 协作布局。
 * [OUTPUT]: 输入、发送、结果、重试与进入人工核对；报告复用既有添加入口。
 * [POS]: 产品业务适配；不直接写病历，不持有第二份保存队列。
 * [PROTOCOL]: 同步 product/AGENTS.md 与 DESIGN.md。
 */
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Check, Paperclip, Settings2 } from 'lucide-react'
import { AssistantConversation, Button } from '@/design-system'
import { useLocale } from '@/lib/locale'
import { useProductPath } from '@/lib/demo-session'
import { useWorkspaceSession } from '@/lib/workspace/session'
import type { PatientRecord } from '@/types/patient'

export function PatientAssistant({ record }: { record: PatientRecord }) {
  const workspace = useWorkspaceSession()
  const { locale } = useLocale()
  const zh = locale === 'zh'
  const path = useProductPath()
  const navigate = useNavigate()
  const [reviewError, setReviewError] = useState<string | null>(null)
  if (!workspace || !record.id) return null
  const { assistant } = workspace
  const id = record.id
  const conversation = assistant.read(id)
  const locked = workspace.busy || workspace.hasUncommittedFields
  const suggestions = zh ? ['梳理当前治疗', '对照各阶段基因检测', '整理复诊要问的问题'] : ['Summarize treatment', 'Compare molecular findings', 'Prepare visit questions']
  function review(messageId: string) {
    if (!workspace?.requestAssistantReview(id, messageId)) {
      setReviewError(zh ? '请先完成当前未保存的资料，再核对这条建议。' : 'Finish the current unsaved task before reviewing this proposal.')
      return
    }
    setReviewError(null)
    navigate(path(`/add?patient=${encodeURIComponent(id)}`))
  }
  return <AssistantConversation
    context={<><strong>{record.basicInfo?.name ?? (zh ? '当前病历' : 'Current record')}</strong><span>{zh ? '已保存病历' : 'Saved record'}</span></>}
    labels={{ input: zh ? '向 AI 提问或补充资料' : 'Ask AI or add information', placeholder: zh ? '提问，或补充备注：…' : 'Ask a question, or append note: …', send: zh ? '发送' : 'Send', pending: zh ? '正在整理…' : 'Organizing…' }}
    input={conversation.input} onInput={value => assistant.setInput(id, value)} onSend={() => { setReviewError(null); void assistant.send(record) }} busy={conversation.busy} disabled={locked}
    revision={conversation.messages.length + Number(Boolean(conversation.error))}
    empty={!conversation.messages.length && <div className="pearl-conversation-empty"><h3>{zh ? '一起理清这份病历' : 'Work through this record'}</h3>{suggestions.map(text => <Button key={text} kind="secondary" isDisabled={locked} onPress={() => void assistant.send(record, text)}>{text}</Button>)}</div>}
    actions={<><Link to={path(`/add?patient=${encodeURIComponent(id)}`)} aria-label={zh ? '添加报告' : 'Add a report'} title={zh ? '添加报告' : 'Add a report'}><Paperclip size={18}/></Link><Link to={path('/models')} aria-label={zh ? '模型与用量' : 'Models & usage'} title={zh ? '模型与用量' : 'Models & usage'}><Settings2 size={18}/></Link></>}
  >
    {conversation.messages.map(message => <div key={message.id} className="pearl-conversation-message" data-role={message.role}>
      <span className="sr-only">{message.role === 'user' ? (zh ? '你：' : 'You: ') : 'AI: '}</span><p>{message.text}</p>
      {message.proposal?.status === 'pending' && <Button tint="#6C9A80" isDisabled={locked} onPress={() => review(message.id)}>{zh ? `核对 ${message.proposal.edits.length} 项修改` : `Review ${message.proposal.edits.length} changes`}</Button>}
      {message.proposal?.status === 'reviewing' && <Link className="button button-secondary" to={path(workspace.taskHref)}>{zh ? '继续核对' : 'Continue review'}</Link>}
      {message.proposal?.status === 'saved' && <span className="pearl-conversation-status"><Check size={15}/>{zh ? '已确认保存' : 'Confirmed and saved'}</span>}
      {message.proposal?.status === 'discarded' && <span className="pearl-conversation-status">{zh ? '已放弃修改' : 'Changes discarded'}</span>}
    </div>)}
    {reviewError && <p className="pearl-conversation-error" role="alert">{reviewError}<Link to={path(workspace.taskHref)}>{zh ? '返回当前任务' : 'Return to task'}</Link></p>}
    {conversation.error && <div className="pearl-conversation-error" role="alert"><p>{conversation.error}</p><Button isDisabled={locked} onPress={() => { if (conversation.retry) void assistant.send(record, conversation.retry, true) }}>{zh ? '重试' : 'Retry'}</Button></div>}
    {conversation.messages.some(message => message.role === 'assistant') && <p className="pearl-conversation-status">{zh ? '仅供资料整理，不能替代医生的诊断与治疗建议。' : 'For record organization, not a substitute for medical diagnosis or treatment advice.'}</p>}
  </AssistantConversation>
}
