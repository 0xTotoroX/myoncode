/**
 * [INPUT]: 导航、内容插槽和受控侧栏状态；React Aria 管理模态焦点。
 * [OUTPUT]: AppShell、DashboardLayout、MobileDock、WorkspaceHeading、Stack、useAssistantPanel。
 * [POS]: 公共布局；不导入患者、路由、Demo 或模型服务。总览在类型与渲染两层排除 AI。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { useEffect, useState, type ReactNode, type Ref, type ComponentProps } from 'react'
import { Dialog, Heading, Modal, ModalOverlay } from 'react-aria-components'
import { MessageSquare, PanelRightClose, X } from 'lucide-react'
import { Button } from './controls'
import { Navigation, type NavigationItem } from './navigation'

export const compactWorkspaceQuery = '(max-width:1180px)'
export function useAssistantPanel() {
  const [compact, setCompact] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(compactWorkspaceQuery).matches)
  const [desktopOpen, setDesktopOpen] = useState(true)
  const [mobileOpen, setMobileOpen] = useState(false)
  useEffect(() => {
    if (typeof matchMedia === 'undefined') return
    const query = matchMedia(compactWorkspaceQuery)
    const update = () => setCompact(query.matches)
    update(); query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return {
    compact, open: compact ? mobileOpen : desktopOpen,
    setOpen: compact ? setMobileOpen : setDesktopOpen,
    openPanel: () => compact ? setMobileOpen(true) : setDesktopOpen(true),
    dismissMobile: () => setMobileOpen(false),
  }
}
export type AssistantPanelState = ReturnType<typeof useAssistantPanel>
type ShellContent = {
  brand: ReactNode
  mobileBrand?: ReactNode
  navigation: readonly NavigationItem[]
  value: string
  onNavigate: (id: string) => void
  dockItems?: readonly NavigationItem[]
  dockValue?: string
  footer?: ReactNode
  context: ReactNode
  actions?: ReactNode
  children: ReactNode
  notice?: ReactNode
  mainId?: string
}
export type AppShellProps = ShellContent & (
  | { mode: 'overview'; assistant?: never }
  | { mode?: 'workspace'; assistant?: { content: ReactNode; state: AssistantPanelState; title?: string } }
)
export function AppShell({ mode = 'workspace', brand, mobileBrand, navigation, value, onNavigate, dockItems = navigation,
  dockValue = value, footer, context, actions, children, notice, mainId = 'workspace', assistant }: AppShellProps) {
  const [keyboardOpen, setKeyboardOpen] = useState(false)
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const update = () => setKeyboardOpen(window.innerHeight - viewport.height > 180 && /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName ?? ''))
    viewport.addEventListener('resize', update)
    document.addEventListener('focusout', update)
    return () => { viewport.removeEventListener('resize', update); document.removeEventListener('focusout', update) }
  }, [])
  const panel = mode === 'overview' ? undefined : assistant
  const title = panel?.title ?? 'AI 协作'
  const desktopPanel = panel && !panel.state.compact && panel.state.open
  return <div className={`pearl-shell ${desktopPanel ? 'with-ai' : ''}`} data-shell-mode={mode} data-keyboard-open={keyboardOpen || undefined}>
    <a className="pearl-skip" href={`#${mainId}`}>跳到主要内容</a>
    <aside className="pearl-sidebar">
      {brand}
      <Navigation className="pearl-primary-nav" items={navigation} value={value} onChange={onNavigate}/>
      {footer && <div className="pearl-sidebar-footer">{footer}</div>}
    </aside>
    <header className="pearl-topbar"><div className="pearl-topbar-context">{mobileBrand && <div className="pearl-mobile-brand">{mobileBrand}</div>}{context}</div><div className="pearl-topbar-actions">{actions}
      {panel && <Button kind="ghost" className="pearl-icon-button pearl-assistant-toggle"
        aria-label={`${panel.state.open ? '收起' : '打开'} ${title}`} aria-expanded={panel.state.open}
        onPress={() => panel.state.setOpen(!panel.state.open)}><MessageSquare size={20}/></Button>}
    </div></header>
    <main id={mainId} className="pearl-workspace">{children}</main>
    {desktopPanel && <aside className="pearl-assistant-panel" aria-label={title}>
      <div className="pearl-assistant-header"><h2>{title}</h2><Button kind="ghost" className="pearl-icon-button" aria-label={`收起 ${title}`} onPress={() => panel.state.setOpen(false)}><PanelRightClose size={19}/></Button></div>
      {panel.content}
    </aside>}
    {panel?.state.compact && <ModalOverlay className="modal-overlay pearl-assistant-overlay" isDismissable isOpen={panel.state.open} onOpenChange={panel.state.setOpen}>
      <Modal className="pearl-assistant-modal"><Dialog className="pearl-assistant-dialog">
        <div className="pearl-assistant-header"><Heading slot="title">{title}</Heading><Button kind="ghost" aria-label={`关闭 ${title}`} onPress={() => panel.state.setOpen(false)}><X size={21}/></Button></div>
        {panel.content}
      </Dialog></Modal>
    </ModalOverlay>}
    <MobileDock items={dockItems} value={dockValue} onChange={onNavigate}/>
    {notice}
  </div>
}
export function MobileDock(props: Omit<ComponentProps<typeof Navigation>, 'layout'>) {
  return <Navigation {...props} layout="dock" label={props.label ?? '底部导航'} className={`pearl-mobile-dock ${props.className ?? ''}`}/>
}
export function WorkspaceHeading({ title, trailing, back, headingRef }: {
  title: ReactNode; trailing?: ReactNode; back?: ReactNode; headingRef?: Ref<HTMLHeadingElement>
}) {
  return <div className="pearl-workspace-heading">{back}<h1 ref={headingRef} tabIndex={-1}>{title}</h1>{trailing}</div>
}
export function Stack({ className = '', ...props }: ComponentProps<'div'>) {
  return <div {...props} className={`pearl-stack ${className}`}/>
}
export function DashboardLayout({ primary, activity, next, summary }: {
  primary: ReactNode; activity: ReactNode; next: ReactNode; summary?: ReactNode
}) {
  return <Stack><div className="pearl-dashboard-primary">{primary}</div>
    <div className="pearl-dashboard-grid"><div className="pearl-dashboard-activity">{activity}</div>{next}</div>
    {summary}
  </Stack>
}

/** Public pages share the same material and typography without patient navigation. */
export function PublicLayout({ brand, actions, footer, children, className = '' }: {
  brand: ReactNode; actions?: ReactNode; footer?: ReactNode; children: ReactNode; className?: string
}) {
  return <div className={`pearl-public ${className}`}>
    <a className="pearl-skip" href="#public-content">跳到主要内容</a>
    <header className="pearl-public-header">{brand}<div className="pearl-public-actions">{actions}</div></header>
    <main id="public-content" className="pearl-public-main">{children}</main>
    {footer && <footer className="pearl-public-footer">{footer}</footer>}
  </div>
}
