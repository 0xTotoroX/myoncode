/** [INPUT]: 已选 unicorn-sign 矢量、品牌名称与宿主链接。
 * [OUTPUT]: UnicornMark / ProductBrand；静态小尺寸，无渲染器依赖。
 * [POS]: 产品品牌层，不进入 Pearl 通用控件；轮廓来自已确认 design-lab 4fcc5ae。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md。 */
import type { ComponentProps } from 'react'
import { Link } from 'react-router-dom'
import { useLocale } from '@/lib/locale'
import { brand } from '@/lib/brand'
export function UnicornMark({ size = 32 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 64 64" fill="currentColor" aria-hidden="true"><path d="M31 22C29 18 30 14 34 11C35 14 37 17 35 21C40 22 43 26 46 30L52 34C55 36 53 40 50 40C47 40 47 38 43 38H40C36 38 33 36 32 33C29 39 32 44 36 48C41 52 42 56 39 60C38 54 34 51 30 47C24 41 23 36 25 31C26 27 29 24 31 22Z" transform="translate(-1 -1)"/><path d="M28 23C19 27 12 33 12 41C12 49 18 55 29 59C28 53 23 49 20 46C16 42 17 37 20 32C22 28 25 25 28 23Z" transform="translate(-1 -1)"/><path d="M37 20L53 4L41 22Z" transform="translate(-1 -1)"/></svg>
}
export function ProductBrand({ compact = false, className = '', ...props }: ComponentProps<typeof Link> & { compact?: boolean }) {
  const { locale } = useLocale()
  return <Link {...props} className={`product-brand${compact ? ' product-brand-compact' : ''} ${className}`} aria-label={props['aria-label'] ?? (locale === 'zh' ? '知见总览' : 'MyOncode overview')}><UnicornMark size={compact ? 24 : 32}/>{!compact && <span className="product-brand-name">{brand.name[locale]}</span>}</Link>
}
