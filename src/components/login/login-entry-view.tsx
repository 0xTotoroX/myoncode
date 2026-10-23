/**
 * [INPUT]: 现有认证状态与动作、主题/语言、公开品牌与许可内容。
 * [OUTPUT]: V3LoginView，简短产品介绍与直接可用的认证表单。
 * [POS]: 公开入口；不用滚动故事或弹层挡住登录，认证业务仍由 route 管理。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { useRef, useState } from 'react'
import { Languages, Moon, Sun, Leaf } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BackgroundMusicToggle } from '@/components/background-music-toggle'
import { OriginStoryPaper } from '@/components/system/origin-story/origin-story-paper'
import { SourceLicenseLink } from '@/components/system/source-license-link'
import { brand } from '@/lib/brand'
import { useLocale } from '@/lib/locale'
import { PRIVACY_POLICY_SUMMARY } from '@/lib/privacy'
import { AuthCard } from './auth-card'
import type { V3LoginProps } from './types'

export function V3LoginView(props: V3LoginProps) {
  const { locale, toggleLocale } = useLocale()
  const [about, setAbout] = useState(false)
  const aboutRef = useRef<HTMLButtonElement>(null)
  const zh = locale === 'zh'
  return <div className="ff-login-page min-h-screen bg-[var(--ff-surface-base)] text-[var(--ff-text-primary)]">
    <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-5 sm:px-8">
      <a className="text-2xl font-semibold tracking-tight" href="/">{brand.name[locale]}</a>
      <div className="flex items-center gap-1" data-testid="login-page-utility-controls">
        <Button variant="ghost" size="icon" aria-label={zh ? '切换主题' : 'Switch theme'} onClick={props.onToggleTheme}>{props.theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}</Button>
        <Button variant="ghost" size="icon" aria-label={zh ? '切换语言' : 'Switch language'} onClick={toggleLocale}><Languages size={20} /></Button>
        <BackgroundMusicToggle layout="compact" />
        <Button variant="ghost" size="icon" aria-label={zh ? '关于知见' : 'About MyOncode'} ref={aboutRef} onClick={() => setAbout(true)}><Leaf size={20} /></Button>
      </div>
    </header>
    <main className="ff-login-layout mx-auto grid max-w-6xl items-center gap-10 px-5 pb-10 pt-7 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:gap-20 lg:py-16">
      <section className="t-route-reveal">
        <h1 className="max-w-xl text-[clamp(36px,5vw,60px)] font-semibold leading-[1.2] tracking-[-.04em]">{zh ? <>把治疗资料，<br />整理在一起。</> : <>Your care story.<br />In one place.</>}</h1>
        <p className="mt-6 max-w-lg text-lg leading-8 text-[var(--ff-text-secondary)]">{zh ? '为患者与家属记录治疗经过、检查和症状，准备下一次复诊。' : 'Keep treatment, results and symptoms together, and prepare for the next visit.'}</p>
        <ol className="ff-intake-steps mt-10 flex gap-5 text-base"><li>{zh ? '添加资料' : 'Add'}</li><li>{zh ? '人工核对' : 'Review'}</li><li>{zh ? '回看与分享' : 'Read & share'}</li></ol>
      </section>
      <section aria-label={zh ? '账户登录' : 'Account access'} className="min-w-0">
        <AuthCard {...props} id="login-auth-card" locale={locale} currentFeedback={props.feedback ?? (props.authError ? { message: props.authError, tone: 'error' } : null)} privacySummary={zh ? PRIVACY_POLICY_SUMMARY : 'Review how your information is processed before continuing.'} />
      </section>
    </main>
    <footer className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-6 text-sm text-[var(--ff-text-secondary)] sm:px-8">
      <a className="inline-flex min-h-11 items-center" data-testid="login-privacy-note" href="/privacy">{zh ? '隐私与资料处理' : 'Privacy & data'}</a>
      <SourceLicenseLink locale={locale} />
      <a className="inline-flex min-h-11 items-center" href="mailto:ghibli1024@gmail.com">{zh ? '联系与反馈' : 'Contact'}</a>
    </footer>
    <OriginStoryPaper anchorRef={aboutRef} open={about} onClose={() => setAbout(false)} theme={props.theme} />
  </div>
}
