/**
 * [INPUT]: 共享 UI 控件、Lucide SVG；依赖 react 的单一顶栏弹层状态、hover 延迟关闭与复制反馈计时器，依赖 @/components/background-music-toggle 的共享背景音乐开关，依赖 @/components/system/origin-story/origin-story-paper 的创作初衷纸页，依赖 SourceLicenseLink 的公开源码入口与 @/components/system/surfaces 的 TopBarShell，依赖 @/lib/theme/tokens 的全宽顶栏与高度合同。
 * [OUTPUT]: 对外提供 ClinicalTopBar 组件，并在邮件联系弹窗内提供公开联系邮箱点击复制。
 * [POS]: src/components/system 的共享顶部工具条，统一 dark/light 品牌入口、主题切换、背景音乐直接开关、创作初衷入口、邮件 hover 联系弹窗与邮箱复制反馈，并通过单一 overlay 状态避免弹层互相叠加。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { Button } from '@/components/ui/button'
import { Leaf as LeafIcon, Mail as MailIcon, Moon as MoonIcon, Sun as SunIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useProductPath } from '@/lib/demo-session'
import { useTheme } from '@/lib/theme'
import { brand } from '@/lib/brand'
import { useEffect, useRef, useState } from 'react'

import { writeClipboardText } from '@/lib/clipboard'
import { getCopy, copy } from '@/lib/copy'
import { useLocale } from '@/lib/locale'

import { BackgroundMusicToggle } from '@/components/background-music-toggle'
import { OriginStoryPaper } from '@/components/system/origin-story/origin-story-paper'
import { TopBarShell } from '@/components/system/surfaces'
import { SourceLicenseLink } from '@/components/system/source-license-link'
import { shellViewportOffsetClass, topBarHeightClass } from '@/lib/theme/tokens'
import { cn } from '@/lib/utils'

type ClinicalTopBarProps = {
  theme: 'dark' | 'light'
  title?: string
  withRail?: boolean
}

type TopbarOverlay = 'contact' | 'origin-story' | null
type ContactCopyStatus = 'idle' | 'copied'

const CONTACT_EMAIL = 'ghibli1024@gmail.com'
const contactStatusId = 'topbar-contact-copy-status'
const contactPanelId = 'topbar-contact-card'

export function ClinicalTopBar({ theme, title, withRail = false }: ClinicalTopBarProps) {
  const { locale } = useLocale()
  const productPath = useProductPath()
  const { toggleTheme } = useTheme()
  const [openOverlay, setOpenOverlay] = useState<TopbarOverlay>(null)
  const [contactCopyStatus, setContactCopyStatus] = useState<ContactCopyStatus>('idle')
  const contactCloseTimerRef = useRef<number | null>(null)
  const originStoryButtonRef = useRef<HTMLButtonElement>(null)
  const resolvedTitle = title ?? getCopy(copy.shell.brand.darkSubtitle, locale)
  const railOffset = withRail ? shellViewportOffsetClass : 'left-0 w-full'
  const contactLabel = getCopy(copy.shell.topbar.contact.label, locale)
  const contactTitle = getCopy(copy.shell.topbar.contact.title, locale)
  const contactCopyLabel = getCopy(copy.shell.topbar.contact.copyEmail, locale)
  const contactCopyMessage = getCopy(copy.shell.topbar.contact.copied, locale)
  const contactOpen = openOverlay === 'contact'
  const contactCopyVisible = contactCopyStatus !== 'idle'
  const originStoryOpen = openOverlay === 'origin-story'

  useEffect(() => {
    if (contactCopyStatus === 'idle') {
      return
    }

    const timeoutId = window.setTimeout(() => setContactCopyStatus('idle'), 1800)
    return () => window.clearTimeout(timeoutId)
  }, [contactCopyStatus])

  useEffect(() => () => {
    if (contactCloseTimerRef.current !== null) {
      window.clearTimeout(contactCloseTimerRef.current)
    }
  }, [])

  const openContact = () => {
    if (contactCloseTimerRef.current !== null) {
      window.clearTimeout(contactCloseTimerRef.current)
      contactCloseTimerRef.current = null
    }

    setOpenOverlay('contact')
  }

  const scheduleContactClose = () => {
    if (contactCloseTimerRef.current !== null) {
      window.clearTimeout(contactCloseTimerRef.current)
    }

    contactCloseTimerRef.current = window.setTimeout(() => {
      setOpenOverlay((current) => (current === 'contact' ? null : current))
      contactCloseTimerRef.current = null
    }, 800)
  }

  const handleContactEmailClick = async () => {
    openContact()
    setContactCopyStatus('copied')
    await writeClipboardText(CONTACT_EMAIL)
  }

  return (
    <TopBarShell
      className={cn(
        'fixed top-0 z-40 flex min-w-0 items-center justify-between gap-2 border-b border-[var(--ff-border-default)] px-5 md:px-10',
        withRail && 'ff-topbar-account',
        topBarHeightClass,
        railOffset,
      )}
      theme={theme}
    >
      <Link className="inline-flex min-h-11 shrink-0 items-baseline gap-2" to={withRail ? productPath('/home') : '/'}>
        <span className="text-[22px] font-semibold">{brand.name[locale]}</span>
        {locale === 'zh' ? <span className="hidden text-xs tracking-wider text-[var(--ff-text-muted)] sm:inline">MyOncode</span> : null}
        <span className="sr-only">{resolvedTitle}</span>
      </Link>

      <div className="relative flex shrink-0 items-center gap-1 sm:gap-3">
        {!withRail ? <SourceLicenseLink className="hidden px-1 text-xs sm:inline-flex sm:px-2" locale={locale} /> : null}
        <Button variant="ghost" size="content" aria-label={locale === 'zh' ? (theme === 'dark' ? '切换浅色' : '切换深色') : (theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme')} className="inline-flex h-11 w-11 items-center justify-center rounded-lg hover:bg-[var(--ff-surface-inset)]" onClick={toggleTheme} type="button">{theme === 'dark' ? <SunIcon aria-hidden="true" className="size-5" /> : <MoonIcon aria-hidden="true" className="size-5" />}</Button>
        {!withRail ? <BackgroundMusicToggle
          className="t-control-press h-10 w-10 rounded-[var(--ff-radius-sm)] border border-transparent bg-transparent text-[var(--ff-text-primary)] hover:bg-[var(--ff-surface-panel)] hover:text-[var(--ff-accent-text)] sm:h-11 sm:w-11"
          layout="compact"
        /> : null}
        <Button variant="outline" size="content"
          aria-controls="origin-story-paper"
          aria-expanded={originStoryOpen}
          aria-label={locale === 'zh' ? `关于${brand.name.zh}` : `About ${brand.name.en}`}
          className="t-control-press flex h-10 w-10 items-center justify-center rounded-[var(--ff-radius-sm)] border border-transparent bg-transparent text-[var(--ff-text-primary)] transition-colors hover:bg-[var(--ff-surface-panel)] hover:text-[var(--ff-accent-text)] sm:h-11 sm:w-11"
          data-topbar-action="origin-story"
          onClick={() => setOpenOverlay((current) => (current === 'origin-story' ? null : 'origin-story'))}
          ref={originStoryButtonRef}
          title={locale === 'zh' ? `关于${brand.name.zh}` : `About ${brand.name.en}`}
          type="button"
        >
          <LeafIcon aria-hidden="true" className="size-[22px]" />
        </Button>
        {!withRail ? <div className="relative inline-flex shrink-0">
          <Button variant="outline" size="content"
            aria-controls={contactPanelId}
            aria-expanded={contactOpen}
            aria-label={contactLabel}
            className="t-control-press flex h-10 w-10 items-center justify-center rounded-[var(--ff-radius-sm)] border border-transparent bg-transparent text-[var(--ff-text-primary)] transition-colors hover:bg-[var(--ff-surface-panel)] hover:text-[var(--ff-accent-text)] sm:h-11 sm:w-11"
            data-topbar-action="contact"
            onClick={openContact}
            onFocus={openContact}
            onPointerEnter={openContact}
            onPointerLeave={scheduleContactClose}
            title={contactTitle}
            type="button"
          >
            <MailIcon className="size-[22px]" aria-hidden="true" />
          </Button>
          {contactOpen ? (
            <>
              <div
                aria-hidden="true"
                className="fixed right-4 top-[56px] z-50 h-6 w-[min(22rem,calc(100vw-2rem))]"
                data-testid="topbar-contact-hover-bridge"
                onPointerEnter={openContact}
                onPointerLeave={scheduleContactClose}
              />
              <div
                aria-label={contactTitle}
                className="t-popover fixed right-4 top-[calc(var(--ff-topbar-height)+0.75rem)] z-50 w-[min(22rem,calc(100vw-2rem))] rounded-[var(--ff-radius-md)] border border-[var(--ff-border-default)] bg-[var(--ff-surface-panel)] p-4 text-sm font-semibold leading-6 text-[var(--ff-text-primary)] shadow-[0_18px_42px_rgba(0,0,0,0.28)]"
                data-testid="topbar-contact-card"
                id={contactPanelId}
                onPointerEnter={openContact}
                onPointerLeave={scheduleContactClose}
                role="dialog"
              >
                {locale === 'zh' ? '问题或建议，请通过以下邮箱联系：' : 'Questions or feedback? Contact:'}{' '}
                <Button variant="ghost" size="content"
                  aria-describedby={contactCopyVisible ? contactStatusId : undefined}
                  aria-label={contactCopyLabel}
                  className="t-control-press inline-flex rounded-[var(--ff-radius-sm)] px-1 font-black text-[var(--ff-accent-text)] transition-colors hover:bg-[var(--ff-surface-inset)]"
                  data-contact-email={CONTACT_EMAIL}
                  onClick={() => void handleContactEmailClick()}
                  title={contactCopyLabel}
                  type="button"
                >
                  {CONTACT_EMAIL}
                </Button>

                {contactCopyVisible ? (
                  <span
                    aria-live="polite"
                    className="ml-2 inline-flex rounded-[var(--ff-radius-sm)] bg-[var(--ff-surface-inset)] px-2 py-0.5 text-xs font-black text-[var(--ff-accent-text)]"
                    data-testid="topbar-contact-copy-status"
                    id={contactStatusId}
                    role="status"
                  >
                    {contactCopyMessage}
                  </span>
                ) : null}
              </div>
            </>
          ) : null}
        </div> : null}
      </div>
      <OriginStoryPaper anchorRef={originStoryButtonRef} onClose={() => setOpenOverlay(null)} open={originStoryOpen} theme={theme} />
    </TopBarShell>
  )
}
