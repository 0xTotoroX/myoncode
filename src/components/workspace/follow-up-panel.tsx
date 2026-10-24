/**
 * [INPUT]: Pearl输入与按钮、当前追问和现有提交动作。
 * [OUTPUT]: FollowUpPanel；补充字段、处理锁和失败时保留的回答。
 * [POS]: 提取任务的追问区，不保存病历或重复实现模型服务。
 * [PROTOCOL]: 接口变化时同步本头部和目录地图。
 */
import { useState } from 'react'
import { Button, TextareaField } from '@/design-system'
import { getCopy, copy } from '@/lib/copy'
import { useLocale } from '@/lib/locale'

type FollowUpPanelProps = {
  busy?: boolean
  currentQuestion: string
  onSubmit: (value: string) => void
  theme: 'dark' | 'light'
}
export function FollowUpPanel({ busy = false, currentQuestion, onSubmit }: FollowUpPanelProps) {
  const { locale } = useLocale()
  const [draft, setDraft] = useState({ question: currentQuestion, value: '' })
  const value = draft.question === currentQuestion ? draft.value : ''
  return <section className="intake-followup">
    <p>{currentQuestion}</p>
    <TextareaField isDisabled={busy} label={getCopy(copy.workspace.followUp.title, locale)}
      onChange={value => setDraft({ question: currentQuestion, value })} placeholder={getCopy(copy.workspace.followUp.placeholder, locale)} value={value}/>
    <Button tint="#879D96" isDisabled={busy || !value.trim()} onPress={() => { if (!busy && value.trim()) onSubmit(value) }}>{getCopy(copy.workspace.followUp.submit, locale)}</Button>
  </section>
}
