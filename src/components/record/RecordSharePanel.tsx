/**
 * [INPUT]: 共享 UI 控件；依赖 react 的 disclosure 状态，依赖 @/lib/records/record-sharing 的 RecordShare 类型与 @/lib/locale 的 Locale。
 * [OUTPUT]: 对外提供 RecordSharePanel 组件和 RecordSharePanelState，仅开放对应有效链接的复制与查看，支持到期、撤销和重新核对。
 * [POS]: components/record 的分享管理展示层，由 record-page.tsx 注入真实分享状态或 Demo 预览状态和动作，不直接读取 Supabase；所有病历默认折叠，按需展开分享动作。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { Button, NativeInput as Input } from '@/design-system'
import { ChevronDown, ChevronUp } from 'lucide-react'
import './reading.css'
import { useEffect, useState } from 'react'

import type { Locale } from '@/lib/locale'
import type { RecordShare } from '@/lib/records/record-sharing'

export type RecordSharePanelState = {
  createdLink: { id: string; url: string } | null
  needsRead?: boolean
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

  if (!(Date.parse(share.expiresAt) > now)) {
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
  onReload,
  onCreateShare,
  onRevokeShare,
  previewNotice,
  state,
}: {
  defaultOpen?: boolean
  locale: Locale
  onCopyCreatedUrl: () => void
  onReload?: () => void
  onCreateShare: () => void
  onRevokeShare: (shareId: string) => void
  previewNotice?: string
  state: RecordSharePanelState
}) {
  const [open, setOpen] = useState(defaultOpen)
  const [clock, setClock] = useState(() => Date.now())
  // 只在最近的失效时刻、页面重新可见或恢复焦点时刷新，不按秒轮询。
  useEffect(() => {
    if (previewNotice || !state.shares.length) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const refresh = () => {
      clearTimeout(timer)
      const now = Date.now()
      setClock(now)
      const next = state.shares.reduce((first, share) => {
        const expiry = Date.parse(share.expiresAt)
        return !share.revokedAt && expiry > now ? Math.min(first, expiry) : first
      }, Infinity)
      if (Number.isFinite(next)) timer = setTimeout(refresh, Math.min(next - now, 2_147_483_647))
    }
    refresh()
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [previewNotice, state.shares])

  const blocked = Boolean(previewNotice || state.isLoading || state.needsRead || state.isCreating || state.revokingShareId)
  const link = state.createdLink
  const target = state.shares.find(share => share.id === link?.id)
  const showLink = !previewNotice && !state.needsRead && !state.isLoading && !state.isCreating && !!target &&
    state.revokingShareId !== target.id && getShareStatus(target, clock) === 'active'

  const copy =
    locale === 'zh'
      ? {
          active: '有效',
          collapse: '收起分享设置',
          copy: '复制链接',
          reload: '重新读取分享',
          create: '创建 7 天只读分享',
          creating: '创建中...',
          empty: '持有链接的人可以查看这份病历。新链接只显示一次，请及时复制。',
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
          reload: 'Reload shares',
          create: 'Create 7-day read-only share',
          creating: 'Creating...',
          empty:
            'Anyone with the link can view this record. Copy the link when it appears. It is shown only once.',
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
      <div><Button tint="#6C9A80" isDisabled={blocked} onPress={onCreateShare}>{state.isCreating ? copy.creating : copy.create}</Button></div>
      {state.error && <p role="alert">{state.error}</p>}
      {state.needsRead && !state.isLoading && onReload && <Button onPress={onReload}>{copy.reload}</Button>}
      {link && showLink && <div className="record-share-created">
        <label>{copy.linkReady}<Input aria-label={copy.linkReady} readOnly value={link.url}/></label>
        <div className="record-share-actions">
          <Button isDisabled={blocked} onPress={onCopyCreatedUrl}>{copy.copy}</Button>
          <a className="button button-secondary" href={link.url} referrerPolicy="no-referrer"
            onClick={event => { if (getShareStatus(target) !== 'active') event.preventDefault() }}>{copy.view}</a>
        </div>
      </div>}
      {state.isLoading && <p role="status">{copy.loading}</p>}
      {!state.needsRead && !state.isLoading && state.shares.map(share => {
        const status = getShareStatus(share, clock)
        return <div className="record-share-row" key={share.id}>
          <div><strong>{copy[status]}</strong><span>{copy.expires}：{formatDate(share.expiresAt, locale)}</span></div>
          {status === 'active' && <Button kind="ghost" isDisabled={blocked} onPress={() => onRevokeShare(share.id)}>{copy.revoke}</Button>}
        </div>
      })}
    </div>
  </details>
}
