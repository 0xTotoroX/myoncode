/** [INPUT]: Canonical privacy copy and Pearl public layout. [OUTPUT]: PrivacyPage.
 * [POS]: Public reading page, independent of account state. [PROTOCOL]: Update routes/AGENTS.md. */
import { Link } from 'react-router-dom'
import { Card } from '@/design-system'
import { PublicProductLayout } from '@/components/product/public-layout'
import { PRIVACY_POLICY_ITEMS, PRIVACY_POLICY_SUMMARY } from '@/lib/privacy'

export function PrivacyPage() {
  return <PublicProductLayout><Card as="article" tone="reading" className="pearl-public-reading">
    <h1>隐私条款与数据使用说明</h1><p>{PRIVACY_POLICY_SUMMARY}</p>
    <section aria-label="隐私条款明细">{PRIVACY_POLICY_ITEMS.map(item => <section key={item.title}><h2>{item.title}</h2><p>{item.body}</p></section>)}</section>
    <Link className="button button-secondary" to="/login">返回登录</Link>
  </Card></PublicProductLayout>
}
