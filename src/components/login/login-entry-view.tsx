/** [INPUT]: Auth state/actions and local preferences. [OUTPUT]: PearlLoginView.
 * [POS]: Public entry; service state remains in the route. [PROTOCOL]: Update login/AGENTS.md. */
import { useRef, useState } from 'react'
import { Leaf } from 'lucide-react'
import { Button } from '@/design-system'
import { PublicProductLayout } from '@/components/product/public-layout'
import { BackgroundMusicToggle } from '@/components/background-music-toggle'
import { OriginStoryPaper } from '@/components/system/origin-story/origin-story-paper'
import { useLocale } from '@/lib/locale'
import { PRIVACY_POLICY_SUMMARY } from '@/lib/privacy'
import { AuthCard } from './auth-card'
import type { V3LoginProps } from './types'
import './login.css'
import '@/components/product/account.css'

export function PearlLoginView(props: V3LoginProps) {
  const { locale } = useLocale()
  const [about, setAbout] = useState(false)
  const aboutRef = useRef<HTMLButtonElement>(null)
  const zh = locale === 'zh'
  return <PublicProductLayout className="pearl-login" actions={<div className="auth-utilities" data-testid="login-page-utility-controls"><BackgroundMusicToggle layout="compact"/><Button kind="ghost" className="pearl-icon-button" aria-label={zh ? '关于知见' : 'About MyOncode'} ref={aboutRef} onPress={() => setAbout(true)}><Leaf size={20}/></Button></div>}>
    <div className="auth-layout">
      <section className="auth-intro">
        <h1>{zh ? <>把治疗资料，<br/>整理在一起。</> : <>Your care story.<br/>In one place.</>}</h1>
        <p>{zh ? '为患者与家属记录治疗经过、检查和症状，准备下一次复诊。' : 'Keep treatment, results and symptoms together, and prepare for the next visit.'}</p>
        <ol><li>{zh ? '添加资料' : 'Add'}</li><li>{zh ? '人工核对' : 'Review'}</li><li>{zh ? '回看与分享' : 'Read & share'}</li></ol>
        <a className="button button-secondary" href="/demo/home">{zh ? '体验演示' : 'Try demo'}</a>
      </section>
      <section aria-label={zh ? '账户登录' : 'Account access'}>
        <AuthCard {...props} id="login-auth-card" locale={locale} currentFeedback={props.feedback ?? (props.authError ? { message: props.authError, tone: 'error' } : null)} privacySummary={zh ? PRIVACY_POLICY_SUMMARY : 'Review how your information is processed before continuing.'}/>
      </section>
    </div>
    <OriginStoryPaper anchorRef={aboutRef} open={about} onClose={() => setAbout(false)} theme={props.theme}/>
  </PublicProductLayout>
}
