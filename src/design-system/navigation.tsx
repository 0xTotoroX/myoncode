/** [INPUT]: 导航项目、当前值和禁用状态。[OUTPUT]: Navigation 侧栏与 Dock。
 * [POS]: 只发送导航意图，短侧栏滚动保持当前项可见；不管理业务流程或权限。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md */
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { Button } from './controls'
export interface NavigationItem { id: string; label: string; icon: ReactNode; isDisabled?: boolean; href?: string }
export function Navigation({ items, value, onChange, layout = 'sidebar', label = '主要导航', className = '' }: {
  items: readonly NavigationItem[]; value: string; onChange: (id: string) => void
  layout?: 'sidebar' | 'dock'; label?: string; className?: string
}) {
  const host = useRef<HTMLElement>(null)
  useEffect(() => {
    const nav = host.current
    if (!nav || layout !== 'sidebar') return
    const revealCurrent = () => {
      const current = nav.querySelector<HTMLElement>('[aria-current="page"]')
      if (!current || !nav.clientHeight) return
      if (current.offsetTop < nav.scrollTop) nav.scrollTop = current.offsetTop
      else if (current.offsetTop + current.offsetHeight > nav.scrollTop + nav.clientHeight) nav.scrollTop = current.offsetTop + current.offsetHeight - nav.clientHeight
    }
    revealCurrent()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(revealCurrent)
    observer.observe(nav)
    return () => observer.disconnect()
  }, [layout, value])
  return <nav ref={host} className={`${layout === 'dock' ? 'mobile-nav' : 'glass-navigation'} ${className}`}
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
