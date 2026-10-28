/**
 * [INPUT]: 共享 UI 控件；依赖 react 的状态，依赖 react-router-dom 的 Link，依赖 Pearl ProductLayout、公共控件和公开初衷内容，依赖 useOptionalAuth 的真实 session 与独立 Demo 会话、useLocale/useTheme 的本地偏好 setter、async-resource 的档案加载基元、profile-settings 的档案读写、copy 字典与 theme tokens。
 * [OUTPUT]: 对外提供 SettingsPage 组件，对应 /settings。
 * [POS]: 账户设置；按账号加载，档案输入变化时条件同步表单，不通过 effect 复制状态。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { Button, ConfirmationDialog, NativeInput as Input, WorkspaceHeading } from '@/design-system'
import { BackgroundMusicToggle } from '@/components/background-music-toggle'
import { OriginStoryPaper } from '@/components/system/origin-story/origin-story-paper'
import { SourceLicenseLink } from '@/components/system/source-license-link'
import '@/components/product/account.css'
import { brand } from '@/lib/brand'
import { useDemoSession, useProductPath } from '@/lib/demo-session'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { ProductLayout } from '@/components/product/product-layout'
import { useAsyncResource } from '@/lib/async-resource'
import { useOptionalAuth } from '@/lib/auth'
import { copy, getCopy } from '@/lib/copy'
import { useLocale, type Locale } from '@/lib/locale'
import { getOnlineRequiredMessage } from '@/lib/network-status'
import { accentPresets, defaultAccentHex } from '@/lib/accent'
import { useTheme, type Theme } from '@/lib/theme'
import { getUserProfile, ProfileSettingsError, saveUserProfile, deleteOwnAccount } from '@/lib/profile-settings'
import { usePageExitGuard } from '@/lib/workspace/session'
import { downloadAccountDataExport } from '@/lib/account-data-export'

function SettingsField({ label, children }: { label: string; children: ReactNode }) {
  return <div className="account-field"><div>{label}</div>{children}</div>
}

type SettingsPageProps = {
  isSigningOut?: boolean
  onSignOut?: () => void
  userIsAnonymous?: boolean
  userLabel?: string
}

export function SettingsPage({ isSigningOut, onSignOut, userIsAnonymous, userLabel }: SettingsPageProps) {
  const user = useOptionalAuth()?.user
  const [aboutOpen, setAboutOpen] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const productPath = useProductPath()
  const aboutRef = useRef<HTMLButtonElement>(null)
  const { hash } = useLocation()
  useEffect(() => { if (hash === '#about') document.getElementById('about')?.scrollIntoView?.({ block: 'start' }) }, [hash])
  const demo = useDemoSession()
  const { locale, setLocale } = useLocale()
  const { accent, setAccent, theme, setTheme } = useTheme()
  const resource = useAsyncResource(() => demo ? demo.session.loadProfile() : getUserProfile(), [demo?.session, user?.id])
  const [displayName, setDisplayName] = useState('')
  const [savedName, setSavedName] = useState('')
  const [loadedProfile, setLoadedProfile] = useState(resource.data)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  if (loadedProfile !== resource.data) {
    setLoadedProfile(resource.data)
    setDisplayName(resource.data?.displayName ?? '')
    setSavedName(resource.data?.displayName ?? '')
  }

  usePageExitGuard(displayName !== savedName, saving || exporting || deleting)

  const accountLabel = demo ? demo.state.profile.displayName : userIsAnonymous || user?.is_anonymous ? getCopy(copy.settings.anonymousLabel, locale) : user?.email ?? getCopy(copy.settings.anonymousLabel, locale)
  const profileUnavailable = !resource.isLoading && !resource.error && resource.data === null
  const loadFailed = Boolean(resource.error)

  async function handleSave() {
    setSaving(true)
    setSaveError(null)
    setSaved(false)

    try {
      await (demo ? demo.session.saveProfile : saveUserProfile)({ displayName, locale, theme })
      setSavedName(displayName)
      setSaved(true)
    } catch (error: unknown) {
      setSaveError(
        error instanceof ProfileSettingsError && error.requiresOnline
          ? getOnlineRequiredMessage(locale)
          : getCopy(copy.settings.saveFailedFeedback, locale),
      )
    } finally {
      setSaving(false)
    }
  }

  function handleLocaleChange(nextLocale: Locale) {
    setLocale(nextLocale)

    if (resource.data) {
      void (demo ? demo.session.saveProfile : saveUserProfile)({ locale: nextLocale }).catch(() => setSaveError(locale === 'zh' ? '偏好已在本机生效，但同步失败。请稍后保存重试。' : 'Your preference is active locally but could not sync. Save again to retry.'))
    }
  }

  function handleThemeChange(nextTheme: Theme) {
    setTheme(nextTheme)

    if (resource.data) {
      void (demo ? demo.session.saveProfile : saveUserProfile)({ theme: nextTheme }).catch(() => setSaveError(locale === 'zh' ? '偏好已在本机生效，但同步失败。请稍后保存重试。' : 'Your preference is active locally but could not sync. Save again to retry.'))
    }
  }

  async function handleExport() {
    setExporting(true)
    setExportError(null)

    try {
      if (demo) {
        const url = URL.createObjectURL(new Blob([JSON.stringify({ demo: true, disclosure: '完全虚构的演示资料', ...demo.session.getState() }, null, 2)], { type: 'application/json' }))
        const anchor = document.createElement('a')
        anchor.href = url
        anchor.download = `${brand.slug}-account-data.json`
        anchor.click()
        URL.revokeObjectURL(url)
      } else await downloadAccountDataExport()
    } catch (error: unknown) {
      setExportError(
        error instanceof ProfileSettingsError && error.requiresOnline
          ? getOnlineRequiredMessage(locale)
          : getCopy(copy.settings.exportFailedFeedback, locale),
      )
    } finally {
      setExporting(false)
    }
  }

  async function handleDeleteAccount() {
    if (demo) return
    if (deleteConfirmText !== getCopy(copy.settings.deleteConfirmWord, locale)) {
      setDeleteError(getCopy(copy.settings.deleteConfirmMismatch, locale))
      return
    }

    setDeleting(true)
    setDeleteError(null)

    try {
      await deleteOwnAccount()
      onSignOut?.()
    } catch (error: unknown) {
      setDeleteError(getCopy(copy.settings.deleteFailedFeedback, locale))
      void error
    } finally {
      setDeleting(false)
    }
  }

  const zh = locale === 'zh'
  return <ProductLayout isSigningOut={isSigningOut} onSignOut={onSignOut} userIsAnonymous={userIsAnonymous} userLabel={userLabel} title={getCopy(copy.settings.title, locale)}>
    <div className="product-page account-page">
      <WorkspaceHeading title={getCopy(copy.settings.title, locale)}/>
      {loadFailed && <p className="account-feedback" role="alert">{getCopy(copy.settings.loadFailedFeedback, locale)}</p>}
      {profileUnavailable && <p className="account-note" role="status">{getCopy(copy.settings.profileUnavailable, locale)}</p>}
      <section className="account-section">
        <h2>{getCopy(copy.settings.accountSection, locale)}</h2>
        <div className="account-section-body">
          <p className="account-value">{accountLabel}</p>
          <Link className="intake-link" to={productPath('/models')}>{zh ? '模型与用量' : 'Models & usage'}</Link>
          <form className="account-form" onSubmit={event => { event.preventDefault(); void handleSave() }}>
            <label className="account-field" htmlFor="settings-display-name">{getCopy(copy.settings.displayNameLabel, locale)}
              <Input data-testid="settings-display-name-input" id="settings-display-name" maxLength={60} onChange={event => { setDisplayName(event.target.value); setSaved(false) }} placeholder={getCopy(copy.settings.displayNamePlaceholder, locale)} value={displayName}/>
            </label>
            {saveError && <p className="account-feedback" role="alert">{saveError}</p>}
            {saved && !saveError && <p className="account-feedback" role="status">{getCopy(copy.settings.savedFeedback, locale)}</p>}
            <div className="account-actions"><Button tint="#6C9A80" data-testid="settings-save-button" isDisabled={saving || resource.isLoading} type="submit">{getCopy(saving ? copy.settings.savingButton : copy.settings.saveButton, locale)}</Button></div>
          </form>
        </div>
      </section>
      <section className="account-section">
        <h2>{zh ? '外观与语言' : 'Appearance & language'}</h2>
        <div className="account-section-body">
          <SettingsField label={getCopy(copy.settings.localeLabel, locale)}><div className="account-options">
            {(['zh','en'] as const).map(value => <Button key={value} aria-pressed={locale === value} data-testid={`settings-locale-${value}`} onPress={() => handleLocaleChange(value)}>{getCopy(copy.localeToggle[value], locale)}</Button>)}
          </div></SettingsField>
          <SettingsField label={zh ? '背景音乐' : 'Music'}><BackgroundMusicToggle layout="compact"/></SettingsField>
          <SettingsField label={getCopy(copy.settings.themeLabel, locale)}><div className="account-options">
            {(['light','dark'] as const).map(value => <Button key={value} aria-pressed={theme === value} data-testid={`settings-theme-${value}`} onPress={() => handleThemeChange(value)}>{getCopy(copy.themeToggle[value], locale)}</Button>)}
          </div></SettingsField>
          <SettingsField label={getCopy(copy.settings.accentLabel, locale)}><div className="account-options">
            <Button onPress={() => setAccent('#3C6260')} aria-pressed={accent.toUpperCase() === '#3C6260'}>{zh ? '默认' : 'Default'}</Button>
            {accentPresets.map(preset => <Button kind="ghost" className="pearl-icon-button" key={preset.id} aria-label={preset.label[locale]} aria-pressed={accent.toUpperCase() === preset.hex} data-testid={`settings-accent-${preset.id}`} onPress={() => setAccent(preset.hex)}><span className="account-accent-swatch" style={{ background: preset.hex }}/></Button>)}
            <label className="account-custom-accent">{zh ? '自定义' : 'Custom'}<input aria-label={zh ? '自定义强调色' : 'Custom accent color'} type="color" value={accent} onChange={event => setAccent(event.target.value)}/></label>
          </div></SettingsField>
        </div>
      </section>
      <section className="account-section">
        <h2>{getCopy(copy.settings.privacySection, locale)}</h2>
        <div className="account-data-actions">
          <div className="account-form">
            <p className="account-note">{getCopy(copy.settings.exportDescription, locale)}</p>
            {exportError && <p className="account-feedback" role="alert">{exportError}</p>}
            <div className="account-actions"><Button data-testid="settings-export-button" isDisabled={exporting} onPress={() => void handleExport()}>{getCopy(exporting ? copy.settings.exportingButton : copy.settings.exportButton, locale)}</Button><Link className="button button-ghost" to="/privacy">{zh ? '隐私条款' : 'Privacy'}</Link></div>
          </div>
          {demo && <div className="account-actions"><Button onPress={() => setResetOpen(true)}>{zh ? '恢复初始资料' : 'Restore initial data'}</Button></div>}
          <details className="account-danger"><summary>{getCopy(copy.settings.deleteButton, locale)}</summary><div className="account-form">
            <p className="account-note">{demo ? (zh ? '账户注销暂不可用。' : 'Account deletion is currently unavailable.') : getCopy(copy.settings.deleteDescription, locale)}</p>
            <label className="account-field">{getCopy(copy.settings.deleteConfirmLabel, locale)}<Input data-testid="settings-delete-confirm-input" disabled={Boolean(demo)} onChange={event => setDeleteConfirmText(event.target.value)} value={deleteConfirmText}/></label>
            {deleteError && <p className="account-feedback" role="alert">{deleteError}</p>}
            <div className="account-actions"><Button kind="danger" data-testid="settings-delete-button" isDisabled={Boolean(demo) || deleting || deleteConfirmText !== getCopy(copy.settings.deleteConfirmWord, locale)} onPress={() => void handleDeleteAccount()}>{getCopy(deleting ? copy.settings.deletingButton : copy.settings.deleteButton, locale)}</Button></div>
          </div></details>
        </div>
      </section>
      <section className="account-section" id="about">
        <h2>{zh ? '关于知见' : 'About MyOncode'}</h2>
        <div className="account-section-body">
          <p className="account-note">{getCopy(copy.donate.description, locale)}</p>
          <div className="account-about-actions">
            <Button ref={aboutRef} onPress={() => setAboutOpen(true)}>{zh ? '创作初衷' : 'Why we built this'}</Button>
            {!demo && <Link className="button button-secondary" to="/donate">{getCopy(copy.settings.donateLink, locale)}</Link>}
            <SourceLicenseLink locale={locale}/><a href="mailto:ghibli1024@gmail.com">{zh ? '联系与反馈' : 'Contact'}</a>
          </div>
        </div>
      </section>
    </div>
    <OriginStoryPaper anchorRef={aboutRef} open={aboutOpen} onClose={() => setAboutOpen(false)} theme={theme}/>
    <ConfirmationDialog isOpen={resetOpen} onCancel={() => setResetOpen(false)} title={zh ? '恢复初始资料？' : 'Restore initial data?'}>
      <p>{zh ? '本次会话的修改、对话和未保存内容将被清除。' : 'Changes, conversations and unsaved information from this session will be cleared.'}</p>
      <div className="product-dialog-actions"><Button autoFocus onPress={() => setResetOpen(false)}>{zh ? '取消' : 'Cancel'}</Button><Button kind="danger" onPress={() => { demo?.session.reset(); setLocale('zh'); setTheme('dark'); setAccent(defaultAccentHex); setResetOpen(false) }}>{zh ? '确认恢复' : 'Restore'}</Button></div>
    </ConfirmationDialog>
  </ProductLayout>
}
