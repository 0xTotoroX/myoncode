/**
 * [INPUT]: 共享 UI 控件；依赖 SourceLicenseLink 的公开源码入口； 依赖 react 的 PropsWithChildren、useEffect、useState，依赖 react-router-dom 的 Link、useLocation，依赖 @/lib/privacy 的隐私文案、独立隐私页路由与 localStorage key，依赖 @/lib/theme 的 useTheme 与 @/lib/locale 的 useLocale、copy 字典的门控文案。
 * [OUTPUT]: 对外提供 PrivacyGate 组件。
 * [POS]: components 的正式功能隐私门控层；公开登录、认证回调与隐私页放行，正式功能在本地确认前阻塞，窄视口可滚动确认；源码入口不要求确认或登录。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { Button } from '@/design-system'
import { Dialog, Heading, Modal, ModalOverlay } from 'react-aria-components'
import { type PropsWithChildren, useEffect, useState } from 'react'

import { Link, useLocation } from 'react-router-dom'
import { copy, getCopy } from '@/lib/copy'
import {
  PRIVACY_ACCEPTED_STORAGE_KEY,
  PRIVACY_PAGE_HREF,
  PRIVACY_POLICY_ITEMS,
  PRIVACY_POLICY_SUMMARY,
} from '@/lib/privacy'
import { useLocale } from '@/lib/locale'
import { useTheme } from '@/lib/theme'
import { SourceLicenseLink } from '@/components/system/source-license-link'

function readPrivacyAccepted() {
  if (typeof window === 'undefined') {
    return false
  }

  return window.localStorage.getItem(PRIVACY_ACCEPTED_STORAGE_KEY) === 'true'
}

function PrivacyOverlay({ locale, onAccept, onStayBlocked, theme }: { locale: 'zh' | 'en'; onAccept: () => void; onStayBlocked: () => void; theme: 'dark' | 'light' }) {
  return <ModalOverlay className="modal-overlay privacy-overlay" isOpen isKeyboardDismissDisabled>
    <Modal className="modal privacy-dialog"><Dialog>
      <Heading slot="title">{locale === 'zh' ? '隐私与资料处理' : 'Privacy & data'}</Heading>
      <p>{PRIVACY_POLICY_SUMMARY}</p>
      <div className="privacy-sections">{PRIVACY_POLICY_ITEMS.map(item => <section key={item.title}><h3>{item.title}</h3><p>{item.body}</p></section>)}</div>
      <SourceLicenseLink locale={locale}/>
      <div className="privacy-actions">
        <Button tint="#6C9A80" onPress={onAccept}>{getCopy(theme === 'dark' ? copy.privacyGate.darkAccept : copy.privacyGate.lightAccept, locale)}</Button>
        <Link className="button button-secondary" to={PRIVACY_PAGE_HREF}>{getCopy(copy.privacyGate.fullPolicy, locale)}</Link>
        <Button kind="ghost" onPress={onStayBlocked}>{getCopy(theme === 'dark' ? copy.privacyGate.darkDecline : copy.privacyGate.lightDecline, locale)}</Button>
      </div>
    </Dialog></Modal>
  </ModalOverlay>
}

export function PrivacyGate({ children }: PropsWithChildren) {
  const { pathname } = useLocation()
  const { locale } = useLocale()
  const { theme } = useTheme()
  const [accepted, setAccepted] = useState(readPrivacyAccepted)
  const shouldBypassGate = [PRIVACY_PAGE_HREF, '/', '/login', '/auth/callback', '/auth/reset-password'].includes(pathname)

  useEffect(() => {
    if (typeof document === 'undefined') {
      return
    }

    const previousOverflow = document.body.style.overflow

    if (!accepted && !shouldBypassGate) {
      document.body.style.overflow = 'hidden'
    }

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [accepted, shouldBypassGate])

  const acceptPrivacy = () => {
    window.localStorage.setItem(PRIVACY_ACCEPTED_STORAGE_KEY, 'true')
    setAccepted(true)
  }

  const stayBlocked = () => {
    window.localStorage.removeItem(PRIVACY_ACCEPTED_STORAGE_KEY)
    setAccepted(false)
  }

  return (
    <>
      {children}
      {accepted || shouldBypassGate ? null : <PrivacyOverlay locale={locale} onAccept={acceptPrivacy} onStayBlocked={stayBlocked} theme={theme}/>}
    </>
  )
}
