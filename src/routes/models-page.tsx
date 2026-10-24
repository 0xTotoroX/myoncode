/** [INPUT]: Canonical catalog, existing provider settings and owner-scoped saved usage.
 * [OUTPUT]: ModelsPage. [POS]: Pearl account task, no AI conversation panel. [PROTOCOL]: Update routes/AGENTS.md. */
import { Link } from 'react-router-dom'
import { Button, Card, WorkspaceHeading } from '@/design-system'
import { ProductLayout } from '@/components/product/product-layout'
import { LlmProviderSettingsPanel } from '@/components/workspace/llm-provider-settings-panel'
import { getDemoDashboard, useDemoSession, useProductPath } from '@/lib/demo-session'
import { useOptionalAuth } from '@/lib/auth'
import { useAsyncResource } from '@/lib/async-resource'
import { loadAiUsage30d } from '@/lib/dashboard-data'
import { copy, getCopy } from '@/lib/copy'
import { useLocale } from '@/lib/locale'
import { useTheme } from '@/lib/theme'
import { listVisibleModels } from '@/lib/model-catalog'
import '@/components/product/account.css'

const DEFAULT_SLUGS = new Set(['deepseek-v4-flash','deepseek-flash'])
type ModelsPageProps = { isSigningOut?: boolean; onSignOut?: () => void; userIsAnonymous?: boolean; userLabel?: string }
export function ModelsPage(props: ModelsPageProps) {
  const { locale } = useLocale()
  const { theme } = useTheme()
  const productPath = useProductPath()
  const demo = useDemoSession()
  const user = useOptionalAuth()?.user
  const usage = useAsyncResource(() => demo ? Promise.resolve(getDemoDashboard(demo.state).aiCallCount30d) : loadAiUsage30d(), [demo?.session, demo?.state.revision, user?.id])
  const zh = locale === 'zh'
  return <ProductLayout {...props} title={getCopy(copy.models.title, locale)}><div className="product-page account-page">
    <WorkspaceHeading title={zh ? '模型与用量' : 'Models & usage'} trailing={<Link className="button button-ghost" to={productPath('/settings')}>{getCopy(copy.settings.title, locale)}</Link>}/>
    <Card tone="blue" className="account-usage"><span>{zh ? '近30天 AI 调用' : 'AI calls in the last 30 days'}</span>{usage.isLoading ? <p role="status">{zh ? '读取中…' : 'Loading…'}</p> : usage.error || usage.data === null ? <div className="account-actions" role="alert"><span>{zh ? '用量暂不可用' : 'Usage unavailable'}</span><Button onPress={() => usage.reload()}>{zh ? '重试' : 'Retry'}</Button></div> : <strong>{usage.data}</strong>}</Card>
    <section className="account-section"><h2>{getCopy(copy.models.providerTitle, locale)}</h2><LlmProviderSettingsPanel theme={theme}/></section>
    <section className="account-section"><h2>{getCopy(copy.models.catalogTitle, locale)}</h2><ul className="model-catalog" data-testid="models-catalog-list">
      {listVisibleModels().map(entry => <li data-testid={`model-catalog-${entry.slug}`} key={entry.slug}>
        <div><div className="model-name">{entry.displayName}{DEFAULT_SLUGS.has(entry.slug) && <span>{zh ? '默认' : 'Default'}</span>}</div><p className="account-note">{entry.description}</p></div>
        <span className="model-modalities">{entry.inputModalities.map(modality => getCopy(modality === 'text' ? copy.models.modalityBadgeText : copy.models.modalityBadgeImage, locale)).join(' / ')}</span>
      </li>)}
    </ul></section>
  </div></ProductLayout>
}
