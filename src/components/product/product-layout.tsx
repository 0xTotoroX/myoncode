/**
 * [INPUT]: Pearl 公共壳、路由、患者/草稿上下文与账户动作。
 * [OUTPUT]: ProductLayout；五个主目的地、添加、账户菜单（含本机会话恢复/退出）与按任务 AI。
 * [POS]: 正式和 /demo 共用的产品适配层；不持有患者写入状态，不重新实现玻璃布局。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md。
 */
import { useLayoutEffect, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import { Activity, BookOpen, CalendarDays, ChartNoAxesCombined, ChevronDown, FileText, HeartPulse, House, Moon, Plus, ScanLine, Sun, UserRound } from 'lucide-react'
import { Dialog as AriaDialog, DialogTrigger, Popover, Modal, ModalOverlay, Heading } from 'react-aria-components'
import { AppShell, Button, Dialog, useAssistantPanel } from '@/design-system'
import { BackgroundMusicToggle } from '@/components/background-music-toggle'
import { SourceLicenseLink } from '@/components/system/source-license-link'
import { useDemoSession, useProductPath } from '@/lib/demo-session'
import { usePatientContext } from '@/lib/patient-context'
import { useWorkspaceSession } from '@/lib/workspace/session'
import { useLocale } from '@/lib/locale'
import { useTheme } from '@/lib/theme'
import { defaultAccentHex } from '@/lib/accent'
import { ProductBrand } from './brand'
import './product.css'

export type ProductIdentity = { isSigningOut?: boolean; onSignOut?: () => void; userLabel?: string; userIsAnonymous?: boolean }
export type ProductLayoutProps = ProductIdentity & {
  children: ReactNode; title?: string; patientName?: string; assistant?: ReactNode; overview?: boolean
}

export function ProductLayout({ children, title, patientName, assistant, overview = false, isSigningOut, onSignOut, userLabel }: ProductLayoutProps) {
  const { locale, setLocale } = useLocale()
  const { theme, toggleTheme, setTheme, setAccent } = useTheme()
  const demo = useDemoSession()
  const productPath = useProductPath()
  const patientId = usePatientContext()
  const task = useWorkspaceSession()
  const location = useLocation()
  const navigationType = useNavigationType()
  useLayoutEffect(() => {
    if (navigationType === 'PUSH' && !location.hash) window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [location.pathname, location.hash, navigationType])
  const navigate = useNavigate()
  const panel = useAssistantPanel()
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmExit, setConfirmExit] = useState(false)
  const zh = locale === 'zh'
  const pathname = location.pathname.replace(/^\/demo(?=\/)/, '')
  const query = patientId ? `?patient=${encodeURIComponent(patientId)}` : ''
  const selected = patientId ? encodeURIComponent(patientId) : null
  const entries = [
    { id: 'overview', label: zh ? '总览' : 'Overview', icon: <House size={20}/>, href: `/home${query}` },
    { id: 'records', label: zh ? '病历' : 'Records', icon: <BookOpen size={20}/>, href: selected ? `/record/${selected}` : '/patients' },
    { id: 'treatment', label: zh ? '治疗' : 'Treatment', icon: <Activity size={20}/>, href: selected ? `/record/${selected}/treatment` : '/patients?select=treatment' },
    { id: 'metrics', label: zh ? '指标' : 'Metrics', icon: <ChartNoAxesCombined size={20}/>, href: selected ? `/analytics/${selected}` : '/patients?select=metrics' },
    { id: 'followup', label: zh ? '随访' : 'Visits', icon: <CalendarDays size={20}/>, href: selected ? `/record/${selected}/follow-up` : '/follow-up' },
  ]
  const value = pathname === '/home' ? 'overview' : pathname.endsWith('/treatment') ? 'treatment' : pathname.startsWith('/analytics') ? 'metrics' : /\/(?:follow-up|side-effects)$/.test(pathname) ? 'followup' : /^\/record\//.test(pathname) || ['/patients', '/dashboard'].includes(pathname) ? 'records' : ''
  const go = (id: string) => { const item = entries.find(entry => entry.id === id); if (item) { panel.dismissMobile(); navigate(productPath(item.href)) } }
  const name = patientName || demo?.state.records.find(record => record.id === patientId)?.basicInfo?.name
  const menuLink = (href: string, label: string) => <Link onClick={() => setMenuOpen(false)} to={productPath(href)}>{label}</Link>
  const common = {
    brand: <ProductBrand to={productPath(`/home${query}`)}/>, mobileBrand: <ProductBrand compact to={productPath(`/home${query}`)}/>,
    navigation: entries.map(entry => ({ ...entry, href: productPath(entry.href) })), value, onNavigate: go,
    context: <Link className="product-context" to={productPath('/patients')} aria-label={zh ? '选择病历' : 'Choose a patient'}><span>{name || (patientId ? (zh ? '当前病历' : 'Current patient') : title || (zh ? '选择病历' : 'Choose a patient'))}</span><ChevronDown size={15}/></Link>,
    footer: <SourceLicenseLink locale={locale}/>,
    actions: <>
      <Button kind="ghost" className="pearl-icon-button product-theme" aria-label={zh ? (theme === 'dark' ? '切换浅色' : '切换深色') : 'Toggle theme'} onPress={toggleTheme}>{theme === 'dark' ? <Sun size={19}/> : <Moon size={19}/>}</Button>
      <Dialog title={zh ? '添加资料' : 'Add information'} isDismissable trigger={<Button className="product-add" tint="#6C9A80" aria-label={zh ? '添加资料' : 'Add information'}><Plus size={19}/><span>{zh ? '添加资料' : 'Add information'}</span></Button>}>
        {close => <div className="product-add-options">
          {task?.hasDraft && <Button tint="#9A85B8" onPress={() => { close(); navigate(productPath(task.taskHref)) }}>{zh ? '继续未完成的整理' : 'Continue draft'}</Button>}
          {[
            { icon: FileText, label: zh ? '病历与文字' : 'Medical records & text', href: `/add${query}` },
            { icon: ScanLine, label: zh ? '化验报告' : 'Lab reports', href: selected ? `/add${query}&task=labs` : '/patients?select=labs' },
            { icon: HeartPulse, label: zh ? '症状记录' : 'Symptoms', href: selected ? `/record/${selected}/side-effects#new-entry` : '/patients?select=symptoms' },
            { icon: CalendarDays, label: zh ? '随访记录' : 'Visit', href: selected ? `/record/${selected}/follow-up#new-entry` : '/patients?select=follow-up' },
          ].map(({ icon: Icon, label, href }) => <Button kind="ghost" key={href} onPress={() => { close(); navigate(productPath(href)) }}><Icon size={21}/>{label}</Button>)}
          {selected && <Button kind="ghost" onPress={() => { close(); navigate(productPath('/add')) }}>{zh ? '建立另一份病历' : 'Create another record'}</Button>}
        </div>}
      </Dialog>
      <DialogTrigger isOpen={menuOpen} onOpenChange={setMenuOpen}>
        <Button kind="ghost" className="pearl-icon-button" aria-label={zh ? '账号菜单' : 'Account menu'}><UserRound size={20}/></Button>
        <Popover className="product-popover" placement="bottom end"><AriaDialog className="product-menu" aria-label={zh ? '账号菜单' : 'Account menu'}>
          {userLabel && <p className="product-account-label">{userLabel}</p>}
          {menuLink('/patients', zh ? '全部病历' : 'All records')}
          {menuLink('/settings', zh ? '设置与数据' : 'Settings & data')}
          {menuLink('/models', zh ? '模型与用量' : 'Models & usage')}
          <Button kind="ghost" onPress={toggleTheme}>{theme === 'dark' ? <Sun size={18}/> : <Moon size={18}/>} {zh ? (theme === 'dark' ? '切换浅色' : '切换深色') : 'Toggle theme'}</Button>
          <SourceLicenseLink locale={locale}/>
          <div className="product-menu-music"><span>{zh ? '背景音乐' : 'Music'}</span><BackgroundMusicToggle layout="compact"/></div>
          <a href="mailto:ghibli1024@gmail.com">{zh ? '联系与反馈' : 'Contact'}</a>
          {menuLink('/settings#about', zh ? '关于知见' : 'About MyOncode')}
          {!demo && <Link to="/demo/home" onClick={() => setMenuOpen(false)}>{zh ? '访客体验' : 'Guest access'}</Link>}
          {!demo && menuLink('/donate', zh ? '支持项目' : 'Support this project')}
          {demo && <>
            <Button kind="ghost" onPress={() => { setMenuOpen(false); demo.session.reset(); setLocale('zh'); setTheme('dark'); setAccent(defaultAccentHex) }}>{zh ? '恢复初始资料' : 'Restore initial data'}</Button>
            <a href="/login">{zh ? '退出' : 'Exit'}</a>
          </>}
          {onSignOut && <Button kind="ghost" isDisabled={isSigningOut} onPress={() => { setMenuOpen(false); if (task?.hasUnsaved) setConfirmExit(true); else onSignOut() }}>{isSigningOut ? (zh ? '正在退出…' : 'Signing out…') : (zh ? '退出登录' : 'Sign out')}</Button>}
        </AriaDialog></Popover>
      </DialogTrigger>
    </>,
    children,
  }
  return <>
    {overview ? <AppShell {...common} mode="overview"/> : <AppShell {...common} assistant={assistant ? { content: assistant, state: panel } : undefined}/>}
    <ModalOverlay className="modal-overlay" isOpen={confirmExit} onOpenChange={setConfirmExit}>
      <Modal className="modal"><AriaDialog role="alertdialog"><Heading slot="title">{zh ? '退出并丢弃未保存资料？' : 'Sign out and discard your draft?'}</Heading>
        <p>{zh ? '草稿仅在本次会话中，退出后无法恢复。' : 'The draft only exists in this session and cannot be recovered after signing out.'}</p>
        <div className="product-dialog-actions"><Button autoFocus onPress={() => setConfirmExit(false)}>{zh ? '返回' : 'Cancel'}</Button><Button kind="danger" isDisabled={isSigningOut || task?.busy || task?.isSaving || task?.isExtracting || task?.ocr.isProcessing || task?.labImportActive} onPress={onSignOut}>{zh ? '确认退出' : 'Sign out'}</Button></div>
      </AriaDialog></Modal>
    </ModalOverlay>
  </>
}
