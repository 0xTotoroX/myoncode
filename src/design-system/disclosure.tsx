/** [INPUT]: 原生 details 属性、摘要和按需展开的内容。[OUTPUT]: Disclosure，保留浏览器键盘与展开语义。
 * [POS]: Pearl 公共渐进披露控件；不持有业务状态，不在收起时卸载内容。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md */
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'

export type DisclosureProps = Omit<ComponentPropsWithoutRef<'details'>, 'children'> & {
  summary: ReactNode
  children: ReactNode
}

export const Disclosure = forwardRef<HTMLDetailsElement, DisclosureProps>(function Disclosure({ summary, children, className = '', ...props }, ref) {
  return <details {...props} ref={ref} className={`pearl-disclosure ${className}`}>
    <summary><ChevronRight size={18} aria-hidden="true"/><span>{summary}</span></summary>
    <div className="pearl-disclosure-content">{children}</div>
  </details>
})
