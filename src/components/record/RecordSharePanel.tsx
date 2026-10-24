/**
 * [INPUT]: 共享 UI 控件；依赖 react 的 disclosure 状态，依赖 @/lib/records/record-sharing 的 RecordShare 类型与 @/lib/locale 的 Locale。
 * [OUTPUT]: 对外提供 RecordSharePanel 组件和 RecordSharePanelState，以次级 disclosure 渲染创建、复制、查看、撤销、Demo 预览禁用态与过期/撤销状态。
 * [POS]: components/record 的分享管理展示层，由 record-page.tsx 注入真实分享状态或 Demo 预览状态和动作，不直接读取 Supabase；所有病历默认折叠，按需展开分享动作。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { Button, NativeInput as Input } from '@/design-system'
import { ChevronDown, ChevronUp } from 'lucide-react'
import './reading.css'
import { useState } from 'react'

import type { Locale } from '@/lib/locale'
import type { RecordShare } from '@/lib/records/record-sharing'

export type RecordSharePanelState = {
  createdUrl: string | null
  error: string | null
  isCreating: boolean
  isLoading: boolean
  revokingShareId: string | null
  shares: RecordShare[]
}

function getShareStatus(share: RecordShare, now = Date.now()) {
  if (share.revokedAt) {
    return 'revoked'
  }

  if (new Date(share.expiresAt).getTime() <= now) {
    return 'expired'
  }

  return 'active'
}

function formatDate(value: string, locale: Locale) {
  try {
    return new Intl.DateTimeFormat(locale === 'zh' ? 'zh-CN' : 'en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(value))
  } catch {
    return value
  }
}

export function RecordSharePanel({
  defaultOpen = false,
  locale,
  onCopyCreatedUrl,
  onCreateShare,
  onRevokeShare,
  previewNotice,
  state,
}: {
  defaultOpen?: boolean
  locale: Locale
  onCopyCreatedUrl: () => void
  onCreateShare: () => void
  onRevokeShare: (shareId: string) => void
  previewNotice?: string
  state: RecordSharePanelState
}) {
  const [open, setOpen] = useState(defaultOpen)
  const copy =
    locale === 'zh'
      ? {
          active: '有效',
          collapse: '收起分享设置',
          copy: '复制链接',
          create: '创建 7 天只读分享',
          creating: '创建中...',
          hint: '只读、可撤销',
          empty: '链接只会显示一次，请及时复制，并仅发给需要查看的人。',
          expired: '已过期',
          expires: '过期时间',
          expand: '展开分享设置',
          linkReady: '分享链接已生成',
          loading: '读取分享中...',
          revoke: '撤销',
          revoked: '已撤销',
          title: '授权码分享',
          view: '查看分享',
        }
      : {
          active: 'Active',
          collapse: 'Hide sharing settings',
          copy: 'Copy link',
          create: 'Create 7-day read-only share',
          creating: 'Creating...',
          hint: 'Read-only, revocable',
          empty:
            'The link is shown once. Copy it now and share it only with intended readers.',
          expired: 'Expired',
          expires: 'Expires',
          expand: 'Show sharing settings',
          linkReady: 'Share link ready',
          loading: 'Loading shares...',
          revoke: 'Revoke',
          revoked: 'Revoked',
          title: 'Code Share',
          view: 'Open share',
        }

  return <details className="record-sharing" open={open} onToggle={event => setOpen(event.currentTarget.open)}>
    <summary><strong>{copy.title}</strong><span className="sr-only">{open ? copy.collapse : copy.expand}</span>{open ? <ChevronUp size={20}/> : <ChevronDown size={20}/>}</summary>
    <div className="record-sharing-body">
      <p className="record-share-note">{previewNotice ?? copy.empty}</p>
      <div><Button tint="#6C9A80" isDisabled={state.isCreating || Boolean(previewNotice)} onPress={onCreateShare}>{state.isCreating ? copy.creating : copy.create}</Button></div>
      {state.error && <p role="alert">{state.error}</p>}
      {state.createdUrl && <div className="record-share-created">
        <label>{copy.linkReady}<Input aria-label={copy.linkReady} readOnly value={state.createdUrl}/></label>
        <div className="record-share-actions"><Button onPress={onCopyCreatedUrl}>{copy.copy}</Button><a className="button button-secondary" href={state.createdUrl} referrerPolicy="no-referrer">{copy.view}</a></div>
      </div>}
      {state.isLoading && <p role="status">{copy.loading}</p>}
      {state.shares.map(share => { const status = getShareStatus(share); return <div className="record-share-row" key={share.id}>
        <div><strong>{status === 'revoked' ? copy.revoked : status === 'expired' ? copy.expired : copy.active}</strong><span>{copy.expires}：{formatDate(share.expiresAt,locale)}</span></div>
        <Button kind="ghost" isDisabled={Boolean(previewNotice) || status !== 'active' || state.revokingShareId === share.id} onPress={() => onRevokeShare(share.id)}>{copy.revoke}</Button>
      </div> })}
    </div>
  </details>
}
