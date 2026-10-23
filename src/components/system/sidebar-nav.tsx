/**
 * [INPUT]: Router、患者上下文、会话草稿、账号出口与 v0.6 玻璃材质。
 * [OUTPUT]: ArchiveSideNav，近况/病历/随访 Dock、独立添加动作和账号菜单。
 * [POS]: 产品共通导航；链接保留当前患者，添加任务不隐式合并病历。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Activity, CalendarDays, Files, Plus, UserRound, FileText, ScanLine, HeartPulse } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { BackgroundMusicToggle } from '@/components/background-music-toggle'
import { useGlassLight } from '@/lib/theme/use-glass-light'
import { usePatientContext } from '@/lib/patient-context'
import { useWorkspaceSession } from '@/lib/workspace/session'
import { SourceLicenseLink } from './source-license-link'
import { useDemoSession, useProductPath } from '@/lib/demo-session'
import { useLocale } from '@/lib/locale'

export type ArchiveSideNavProps = {
  analyticsHref?: string | null
  dark: boolean
  isSigningOut?: boolean
  onSignOut?: () => void
  recordHref?: string | null
  userIsAnonymous?: boolean
  userLabel?: string
}

export function ArchiveSideNav({ isSigningOut = false, onSignOut, userLabel }: ArchiveSideNavProps) {
  const { locale } = useLocale()
  const location = useLocation()
  const demo = useDemoSession()
  const productPath = useProductPath()
  const patientId = usePatientContext()
  const task = useWorkspaceSession()
  const [adding, setAdding] = useState(false)
  const [confirmExit, setConfirmExit] = useState(false)
  const [keyboardOpen, setKeyboardOpen] = useState(false)
  const addButtonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDetailsElement>(null)
  const glassLight = useGlassLight()
  const pathname = location.pathname.replace(/^\/demo(?=\/)/, '')
  const query = patientId ? `?patient=${encodeURIComponent(patientId)}` : ''
  const zh = locale === 'zh'
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const update = () => setKeyboardOpen(window.innerHeight - viewport.height > 180 && /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName ?? ''))
    viewport.addEventListener('resize', update)
    return () => viewport.removeEventListener('resize', update)
  }, [])
  const entries = [
    { href: `/home${query}`, icon: Activity, label: zh ? '近况' : 'Today', active: pathname === '/home' },
    { href: patientId ? `/record/${patientId}` : '/patients', icon: Files, label: zh ? '病历' : 'Record', active: (/^\/record\//.test(pathname) && !pathname.endsWith('/follow-up')) || pathname.startsWith('/analytics') || ['/patients', '/dashboard'].includes(pathname) },
    { href: patientId ? `/record/${patientId}/follow-up` : '/follow-up', icon: CalendarDays, label: zh ? '随访' : 'Visits', active: pathname.endsWith('/follow-up') },
  ]
  const closeMenu = () => { if (menuRef.current) menuRef.current.open = false }
  const menuLink = (href: string, label: string) => <Link className="ff-menu-item" onClick={closeMenu} to={productPath(href)}>{label}</Link>
  const activeIndex = entries.findIndex((entry) => entry.active)
  return <>
    <nav aria-label={zh ? '主导航' : 'Main navigation'} className="ff-product-nav" data-keyboard={keyboardOpen || undefined} data-inactive={activeIndex < 0 || undefined} style={{ '--ff-nav-index': Math.max(0, activeIndex) } as CSSProperties} {...glassLight}>
      {entries.map((entry) => <Link aria-current={entry.active ? 'page' : undefined} className="ff-nav-link" key={entry.label} to={productPath(entry.href)}><entry.icon aria-hidden="true" size={19} /><span>{entry.label}</span></Link>)}
      <Button variant="ghost" size="content" ref={addButtonRef} className="ff-nav-link ff-nav-add" aria-label={zh ? '添加资料' : 'Add information'} onClick={() => setAdding(true)}><Plus aria-hidden="true" size={21} /><span>{zh ? '添加' : 'Add'}</span></Button>
    </nav>
    <details className="ff-account-menu" ref={menuRef} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) closeMenu() }} onKeyDown={(event) => { if (event.key === 'Escape') { closeMenu(); menuRef.current?.querySelector('summary')?.focus() } }}>
      <summary aria-label={zh ? '账号菜单' : 'Account menu'} className="flex size-11 cursor-pointer list-none items-center justify-center rounded-full hover:bg-[var(--ff-surface-inset)]"><UserRound aria-hidden="true" size={20} /></summary>
      <div className="ff-nav-menu">
        {userLabel ? <p className="px-3 py-2 break-words text-sm text-[var(--ff-text-secondary)]">{userLabel}</p> : null}
        {menuLink('/patients', zh ? '全部病历' : 'All records')}
        {menuLink('/settings', zh ? '设置与数据' : 'Settings & data')}
        {menuLink('/models', zh ? '模型与用量' : 'Models & usage')}
        <SourceLicenseLink className="ff-menu-item" locale={locale} />
        <div className="flex items-center justify-between px-3 py-1"><span>{zh ? '背景音乐' : 'Music'}</span><BackgroundMusicToggle layout="compact" /></div>
        <a className="ff-menu-item" href="mailto:ghibli1024@gmail.com">{zh ? '联系与反馈' : 'Contact'}</a>
        {!demo ? <Link className="ff-menu-item" to="/demo/home">{zh ? '体验演示' : 'Try demo'}</Link> : null}
        {!demo ? menuLink('/donate', zh ? '支持项目' : 'Support this project') : null}
        {onSignOut ? <Button variant="ghost" size="content" className="ff-menu-item w-full text-left" disabled={isSigningOut} onClick={() => { closeMenu(); if (task?.hasUnsaved) setConfirmExit(true); else onSignOut() }}>{isSigningOut ? (zh ? '正在退出…' : 'Signing out…') : (zh ? '退出登录' : 'Sign out')}</Button> : null}
      </div>
    </details>
    <Dialog open={adding} onOpenChange={setAdding}>
      <DialogContent onCloseAutoFocus={(event) => { event.preventDefault(); addButtonRef.current?.focus() }}>
        <DialogTitle className="text-2xl font-semibold">{zh ? '添加资料' : 'Add information'}</DialogTitle>
        <div className="mt-6 grid gap-2">
          {task?.hasDraft ? <Button asChild tint="mint"><Link onClick={() => setAdding(false)} to={productPath(task.taskHref)}>{zh ? '继续未完成的整理' : 'Continue your draft'}</Link></Button> : null}
          {[
            { icon: FileText, label: zh ? '病历与文字' : 'Medical records & text', href: `/add${query}` },
            { icon: ScanLine, label: zh ? '化验报告' : 'Lab reports', href: patientId ? `/add${query}&task=labs` : '/patients?select=labs' },
            { icon: HeartPulse, label: zh ? '症状记录' : 'Symptoms', href: patientId ? `/record/${patientId}/side-effects#new-entry` : '/patients?select=symptoms' },
          ].map(({ icon: Icon, label, href }) => <Button key={href} variant="ghost" asChild className="justify-start gap-4 px-4 py-5 text-base"><Link onClick={() => setAdding(false)} to={productPath(href)}><Icon aria-hidden="true" size={22} />{label}</Link></Button>)}
          {patientId ? <Link className="ff-menu-item text-[var(--ff-text-secondary)]" onClick={() => setAdding(false)} to={productPath('/add')}>{zh ? '建立另一份病历' : 'Create another patient record'}</Link> : null}
        </div>
      </DialogContent>
    </Dialog>
    <AlertDialog open={confirmExit} onOpenChange={setConfirmExit}><AlertDialogContent>
      <AlertDialogTitle>{zh ? '退出并丢弃未保存资料？' : 'Sign out and discard your draft?'}</AlertDialogTitle>
      <AlertDialogDescription>{zh ? '这份草稿只在本次会话中，退出后无法恢复。' : 'This draft only exists in this session and cannot be recovered after signing out.'}</AlertDialogDescription>
      <div className="mt-6 flex justify-end gap-3"><AlertDialogCancel asChild><Button variant="outline">{zh ? '返回' : 'Cancel'}</Button></AlertDialogCancel><Button variant="destructive" disabled={isSigningOut || task?.busy || task?.isSaving || task?.isExtracting || task?.ocr.isProcessing || task?.labImportActive} onClick={onSignOut}>{zh ? '确认退出' : 'Sign out'}</Button></div>
    </AlertDialogContent></AlertDialog>
  </>
}
