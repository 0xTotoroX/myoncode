/**
 * [INPUT]: 共享 UI 控件；依赖 app-shell、copy 字典、auth session 与 billing-checkout Edge Function。
 * [OUTPUT]: 对外提供 DonatePage，对应 /donate。
 * [POS]: routes 的一次性捐赠页。功能全免费，这里只发起 Stripe payment checkout；未配置密钥时展示说明而不假装可支付。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { Button, NativeInput as Input, WorkspaceHeading, Card } from '@/design-system'
import '@/components/product/account.css'
import { useState } from 'react'

import { ProductLayout } from '@/components/product/product-layout'
import { useAuth } from '@/lib/auth'
import { copy, getCopy } from '@/lib/copy'
import { useLocale } from '@/lib/locale'
import { getSupabaseClient, hasSupabaseEnv, hasSupabaseFunctionEnv, supabaseEdgeFunctionUrl } from '@/lib/supabase'

const PRESET_AMOUNTS = [1, 5, 10, 15, 20]

type DonatePageProps = {
  isSigningOut?: boolean
  onSignOut?: () => void
  userIsAnonymous?: boolean
  userLabel?: string
}

export function DonatePage({ isSigningOut, onSignOut, userIsAnonymous, userLabel }: DonatePageProps) {
  const { locale } = useLocale()
  const { user } = useAuth()
  const [amount, setAmount] = useState(15)
  const [custom, setCustom] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const selected = custom.trim() ? Number(custom) : amount
  const amountCents = Number.isFinite(selected) ? Math.round(selected * 100) : 0

  async function handleDonate() {
    if (amountCents < 100 || amountCents > 100_000) {
      setError(getCopy(copy.donate.failed, locale))
      return
    }

    if (!hasSupabaseEnv || !hasSupabaseFunctionEnv || !user) {
      setError(getCopy(copy.donate.disabled, locale))
      return
    }

    setSubmitting(true)
    setError(null)

    try {
      const { data, error: sessionError } = await getSupabaseClient().auth.getSession()
      const token = data.session?.access_token

      if (sessionError || !token) {
        setError(getCopy(copy.donate.disabled, locale))
        return
      }

      const response = await fetch(`${supabaseEdgeFunctionUrl.replace(/\/$/, '')}/billing-checkout`, {
        body: JSON.stringify({ amountCents }),
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        method: 'POST',
      })
      const payload = (await response.json()) as { checkoutUrl?: string; error?: { name?: string } }

      if (!response.ok || !payload.checkoutUrl) {
        setError(payload.error?.name === 'BILLING_DISABLED' ? getCopy(copy.donate.disabled, locale) : getCopy(copy.donate.failed, locale))
        return
      }

      window.location.assign(payload.checkoutUrl)
    } catch {
      setError(getCopy(copy.donate.failed, locale))
    } finally {
      setSubmitting(false)
    }
  }

  return <ProductLayout isSigningOut={isSigningOut} onSignOut={onSignOut} userIsAnonymous={userIsAnonymous} userLabel={userLabel} title={getCopy(copy.donate.title, locale)}>
    <div className="product-page account-page">
      <WorkspaceHeading title={getCopy(copy.donate.title, locale)}/>
      <p className="account-note">{getCopy(copy.donate.description, locale)}</p>
      <section className="account-section"><h2>{getCopy(copy.donate.amountLabel, locale)}</h2><div className="account-form">
        <div className="account-amounts">{PRESET_AMOUNTS.map(value => <Button key={value} aria-pressed={!custom && amount === value} onPress={() => { setAmount(value); setCustom('') }}>${value}</Button>)}</div>
        <label className="account-field">{getCopy(copy.donate.customLabel, locale)}<Input inputMode="decimal" onChange={event => setCustom(event.target.value)} placeholder={getCopy(copy.donate.customPlaceholder, locale)} type="number" min="1" max="1000" value={custom}/></label>
        {error && <p className="account-feedback" role="alert">{error}</p>}
        <div className="account-actions"><Button tint="#6C9A80" isDisabled={submitting} onPress={() => void handleDonate()}>{getCopy(submitting ? copy.donate.submitting : copy.donate.action, locale)}</Button></div>
        <Card tone="blue" className="p-5"><p className="account-note">{getCopy(copy.donate.note, locale)}</p></Card>
      </div></section>
    </div>
  </ProductLayout>
}
