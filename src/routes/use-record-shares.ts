/**
 * [INPUT]: 当前账号、病历、语言与分享服务的回读。
 * [OUTPUT]: 按病历隔离的分享列表、一次性链接和互斥的创建、撤销、核对操作。
 * [POS]: 病历页与分享控件之间的状态。只在内存中保存刚生成的地址。
 * [PROTOCOL]: 修改分享状态或交互时检查 routes 和 components/record 的地图。
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Locale } from '@/lib/locale'
import { getOnlineRequiredMessage, isOnlineRequiredError } from '@/lib/network-status'
import type { RecordSharePanelState } from '@/components/record/RecordSharePanel'
import { createRecordShare, listRecordShares, revokeRecordShare } from '@/lib/records/record-sharing'

type Snapshot = RecordSharePanelState & { owner: string }
type Operation = { type: 'read' } | { type: 'create' } | { type: 'revoke'; id: string }

function empty(owner: string): Snapshot {
  return { owner, shares: [], createdLink: null, error: null, isLoading: true, isCreating: false, revokingShareId: null }
}

export function useRecordShares(userId: string | undefined, patientId: string | undefined, locale: Locale) {
  const language = useRef(locale)
  useEffect(() => { language.current = locale }, [locale])
  const owner = JSON.stringify([userId, patientId])
  const [snapshot, setSnapshot] = useState(() => empty(owner))
  const current = useRef<Operation | null>(null)
  const state = snapshot.owner === owner ? snapshot : empty(owner)

  const read = useCallback(() => {
    if (!patientId || current.current) return
    const request: Operation = { type: 'read' }
    current.current = request
    void listRecordShares(patientId).then(shares => {
      if (current.current !== request) return
      const verifiedAt = Date.now()
      setSnapshot(previous => {
        const id = previous.owner === owner ? previous.createdLink?.id : null
        const active = shares.some(item => item.id === id && !item.revokedAt && Date.parse(item.expiresAt) > verifiedAt)
        return { ...empty(owner), isLoading: false, shares, createdLink: active ? previous.createdLink : null }
      })
    }, error => {
      if (current.current !== request) return
      const message = isOnlineRequiredError(error) ? getOnlineRequiredMessage(language.current)
        : language.current === 'zh' ? '暂时无法核对分享状态，请重新读取。' : 'Could not verify sharing status. Reload shares.'
      setSnapshot(previous => ({ ...(previous.owner === owner ? previous : empty(owner)), error: message, needsRead: true, isLoading: false }))
    }).finally(() => {
      if (current.current === request) current.current = null
    })
  }, [owner, patientId])

  useEffect(() => {
    if (patientId) read()
    return () => { current.current = null }
  }, [patientId, read])

  function reload() {
    if (!patientId || current.current) return
    setSnapshot(previous => ({ ...previous, isLoading: true, error: null }))
    read()
  }

  async function write(request: Exclude<Operation, { type: 'read' }>) {
    if (!patientId || current.current || state.needsRead || state.isLoading) return
    if (request.type === 'revoke' && !state.shares.some(share =>
      share.id === request.id && !share.revokedAt && Date.parse(share.expiresAt) > Date.now())) return
    current.current = request
    setSnapshot(previous => ({
      ...previous, error: null, isCreating: request.type === 'create',
      revokingShareId: request.type === 'revoke' ? request.id : null,
    }))
    try {
      if (request.type === 'create') {
        const { share, url } = await createRecordShare(patientId)
        if (current.current !== request) return
        setSnapshot(previous => ({
          ...previous, isCreating: false, createdLink: { id: share.id, url },
          shares: [share, ...previous.shares.filter(item => item.id !== share.id)],
        }))
      } else {
        const revoked = await revokeRecordShare(request.id)
        if (current.current !== request) return
        setSnapshot(previous => ({
          ...previous, revokingShareId: null,
          createdLink: previous.createdLink?.id === revoked.id ? null : previous.createdLink,
          shares: previous.shares.map(share => share.id === revoked.id ? revoked : share),
        }))
      }
    } catch (error) {
      if (current.current !== request) return
      if (isOnlineRequiredError(error)) {
        // 离线检查发生在请求发出前，可以在联网后重试。
        setSnapshot(previous => ({ ...previous, isCreating: false, revokingShareId: null, error: getOnlineRequiredMessage(language.current) }))
        return
      }
      const message = language.current === 'zh' ? '暂时无法确认操作结果，请先核对分享记录。' : 'Sharing changes are unconfirmed. Reload shares to check.'
      setSnapshot(previous => ({ ...previous, isCreating: false, revokingShareId: null, needsRead: true, error: message }))
    } finally {
      if (current.current === request) current.current = null
    }
  }

  async function copy() {
    const link = state.createdLink
    if (!link || current.current || state.needsRead || !state.shares.some(item =>
      item.id === link.id && !item.revokedAt && Date.parse(item.expiresAt) > Date.now())) return
    try {
      await navigator.clipboard.writeText(link.url)
    } catch {
      setSnapshot(previous => previous.owner === owner && previous.createdLink === link && !previous.needsRead
        ? { ...previous, error: locale === 'zh' ? '未能复制，请手动复制链接。' : 'Select the link and copy it manually.' } : previous)
    }
  }

  return {
    state: patientId ? state : undefined, reload, copy,
    create: () => write({ type: 'create' }), revoke: (id: string) => write({ type: 'revoke', id }),
  }
}
