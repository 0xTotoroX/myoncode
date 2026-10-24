/** [INPUT]: 导航项目、当前值和禁用状态。[OUTPUT]: Navigation 侧栏与 Dock。
 * [POS]: 只发送导航意图，不管理业务流程或权限。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md */
import type { CSSProperties, ReactNode } from 'react'
import { Button } from './controls'
export interface NavigationItem { id: string; label: string; icon: ReactNode; isDisabled?: boolean; href?: string }
export function Navigation({ items, value, onChange, layout = 'sidebar', label = '主要导航', className = '' }: {
  items: readonly NavigationItem[]; value: string; onChange: (id: string) => void
  layout?: 'sidebar' | 'dock'; label?: string; className?: string
}) {
  return <nav className={`${layout === 'dock' ? 'mobile-nav' : 'glass-navigation'} ${className}`}
    aria-label={label} data-layout={layout} data-inactive={!items.some(item => item.id === value) || undefined}
    style={{ '--nav-index': Math.max(0, items.findIndex(item => item.id === value)), '--nav-count': items.length } as CSSProperties}>
    {items.map(item => {
      const className = `${layout === 'sidebar' ? 'nav-item' : ''} ${value === item.id ? 'active' : ''}`
      const content = <>{item.icon}<span>{item.label}</span></>
      return item.href ? <a key={item.id} href={item.isDisabled ? undefined : item.href} className={`button button-ghost ${className}`}
        aria-label={item.label} aria-current={value === item.id ? 'page' : undefined} aria-disabled={item.isDisabled || undefined} tabIndex={item.isDisabled ? -1 : undefined}
        onClick={event => { if (item.isDisabled) { event.preventDefault(); return }; if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) { event.preventDefault(); onChange(item.id) } }}>{content}</a>
        : <Button kind="ghost" key={item.id} aria-label={item.label} className={className}
          aria-current={value === item.id ? 'page' : undefined} isDisabled={item.isDisabled} onPress={() => onChange(item.id)}>{content}</Button>
    })}
  </nav>
}
