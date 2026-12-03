/** [INPUT]: Pearl public shell, brand and local preferences. [OUTPUT]: PublicProductLayout.
 * [POS]: Public pages only; no account, patient or service reads. [PROTOCOL]: Update product/AGENTS.md. */
import type { ReactNode } from 'react'
import { Languages, Moon, Sun } from 'lucide-react'
import { PublicLayout, Button } from '@/design-system'
import { SourceLicenseLink } from '@/components/system/source-license-link'
import { useLocale } from '@/lib/locale'
import { useTheme } from '@/lib/theme'
import { ProductBrand } from './brand'
import './product.css'

export function PublicProductLayout({ children, actions, className = '' }: { children: ReactNode; actions?: ReactNode; className?: string }) {
  const { locale, toggleLocale } = useLocale()
  const { theme, toggleTheme } = useTheme()
  const zh = locale === 'zh'
  return <PublicLayout className={className} brand={<ProductBrand to="/login" aria-label={zh ? '知见登录' : 'MyOncode sign in'}/>} actions={<>
    <Button kind="ghost" className="pearl-icon-button" aria-label={zh ? '切换主题' : 'Switch theme'} onPress={toggleTheme}>{theme === 'dark' ? <Sun size={20}/> : <Moon size={20}/>}</Button>
    <Button kind="ghost" className="pearl-icon-button" aria-label={zh ? '切换语言' : 'Switch language'} onPress={toggleLocale}><Languages size={20}/></Button>{actions}
  </>} footer={<>
    <a href="/privacy">{zh ? '隐私与资料处理' : 'Privacy & data'}</a>
    <SourceLicenseLink locale={locale}/>
    <a href="mailto:ghibli1024@gmail.com" referrerPolicy="no-referrer">{zh ? '联系与反馈' : 'Contact'}</a>
    <div className="product-filing"><a href="https://beian.miit.gov.cn/" referrerPolicy="no-referrer">浙ICP备2026085466号-1</a></div>
  </>}>{children}</PublicLayout>
}
