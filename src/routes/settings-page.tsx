/**
 * [INPUT]: 共享 UI 控件；依赖 react 的状态，依赖 react-router-dom 的 Link，依赖 @/components/app-shell 的 V3 壳层、@/components/system 的 surfaces，依赖 useOptionalAuth 的真实 session 与独立 Demo 会话、useLocale/useTheme 的本地偏好 setter、async-resource 的档案加载基元、profile-settings 的档案读写、copy 字典与 theme tokens。
 * [OUTPUT]: 对外提供 SettingsPage 组件，对应 /settings。
 * [POS]: 账户设置；按账号加载，档案输入变化时条件同步表单，不通过 effect 复制状态。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { brand } from '@/lib/brand'
import { useDemoSession } from '@/lib/demo-session'
import { DemoModeBanner } from '@/components/system/demo-mode-banner'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { ArchiveSideNav, ClinicalTopBar } from '@/components/app-shell'
import { MainShell } from '@/components/system/surfaces'
import { useAsyncResource } from '@/lib/async-resource'
import { useOptionalAuth } from '@/lib/auth'
import { copy, getCopy } from '@/lib/copy'
import { useLocale, type Locale } from '@/lib/locale'
import { getOnlineRequiredMessage } from '@/lib/network-status'
import { accentPresets } from '@/lib/accent'
import { useTheme, type Theme } from '@/lib/theme'
import { shellWideContentClass, sidebarOffsetClass, topBarOffsetClass } from '@/lib/theme/tokens'
import { getUserProfile, ProfileSettingsError, saveUserProfile, deleteOwnAccount } from '@/lib/profile-settings'
import { usePageExitGuard } from '@/lib/workspace/session'
import { downloadAccountDataExport } from '@/lib/account-data-export'

const SETTINGS_OPTION_CLASS =
  't-control-press min-h-[38px] rounded-[var(--ff-radius-md)] border px-4 text-sm font-semibold transition-colors aria-pressed:border-[var(--ff-accent-primary)] aria-pressed:text-[var(--ff-accent-text)]'

function SettingsField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <div className="text-sm font-medium text-[var(--ff-text-muted)]">{label}</div>
      <div className="mt-2">{children}</div>
    </div>
  )
}

type SettingsPageProps = {
  isSigningOut?: boolean
  onSignOut?: () => void
  userIsAnonymous?: boolean
  userLabel?: string
}

export function SettingsPage({ isSigningOut, onSignOut, userIsAnonymous, userLabel }: SettingsPageProps) {
  const user = useOptionalAuth()?.user
  const demo = useDemoSession()
  const { locale, setLocale } = useLocale()
  const { accent, setAccent, theme, setTheme } = useTheme()
  const dark = theme === 'dark'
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

  const accountLabel = demo ? (locale === 'zh' ? '虚构演示账号' : 'Fictional demo account') : userIsAnonymous || user?.is_anonymous ? getCopy(copy.settings.anonymousLabel, locale) : user?.email ?? getCopy(copy.settings.anonymousLabel, locale)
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
        anchor.download = `${brand.slug}-demo-data.json`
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

  return (
    <div className={dark ? 'min-h-screen bg-[var(--ff-surface-base)] text-[var(--ff-text-primary)]' : 'ff-light-record-bg min-h-screen text-[var(--ff-text-primary)]'}>
      <ClinicalTopBar theme={theme} title={getCopy(copy.settings.title, locale)} withRail />
      <ArchiveSideNav
        dark={dark}
        isSigningOut={isSigningOut}
        onSignOut={onSignOut}
        userIsAnonymous={userIsAnonymous}
        userLabel={userLabel}
      />
      <MainShell className={`${topBarOffsetClass} ${sidebarOffsetClass} min-h-screen px-4 pb-8 md:px-6 md:pb-10`} theme={theme}>
        <div className={`${shellWideContentClass} t-route-reveal mt-5 md:mt-6`}>
          {demo ? <DemoModeBanner /> : null}
          <h1 className="font-[var(--ff-font-display)] text-3xl font-semibold tracking-tight">{getCopy(copy.settings.title, locale)}</h1>

          {loadFailed ? (
            <p className="mt-4 rounded-[var(--ff-radius-md)] border px-4 py-3 text-sm text-[var(--ff-text-secondary)]" role="alert">
              {getCopy(copy.settings.loadFailedFeedback, locale)}
            </p>
          ) : null}
          {profileUnavailable ? (
            <p className="mt-4 rounded-[var(--ff-radius-md)] border px-4 py-3 text-sm text-[var(--ff-text-secondary)]" role="status">
              {getCopy(copy.settings.profileUnavailable, locale)}
            </p>
          ) : null}

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section className="rounded-[var(--ff-radius-lg)] border border-[var(--ff-border-default)] bg-[var(--ff-surface-panel)] p-6">
              <div className="text-sm font-medium text-[var(--ff-accent-text)]">
                {getCopy(copy.settings.accountSection, locale)}
              </div>
              <dl className="mt-4 space-y-4">
                <SettingsField label={getCopy(copy.settings.emailLabel, locale)}>
                  <div className="text-sm font-semibold">{accountLabel}</div>
                </SettingsField>
              </dl>
            </section>

            <section className="rounded-[var(--ff-radius-lg)] border border-[var(--ff-border-default)] bg-[var(--ff-surface-panel)] p-6">
              <div className="text-sm font-medium text-[var(--ff-accent-text)]">
                {getCopy(copy.settings.profileSection, locale)}
              </div>
              <form
                className="mt-4 space-y-4"
                onSubmit={(event) => {
                  event.preventDefault()
                  void handleSave()
                }}
              >
                <SettingsField label={getCopy(copy.settings.displayNameLabel, locale)}>
                  <Input
                    className="w-full rounded-[var(--ff-radius-md)] border border-[var(--ff-border-default)] bg-[var(--ff-surface-base)] px-3 py-2 text-sm font-semibold outline-none focus-visible:border-[var(--ff-accent-primary)]"
                    data-testid="settings-display-name-input"
                    id="settings-display-name"
                    maxLength={60}
                    onChange={(event) => setDisplayName(event.target.value)}
                    placeholder={getCopy(copy.settings.displayNamePlaceholder, locale)}
                    type="text"
                    aria-label={getCopy(copy.settings.displayNameLabel, locale)} value={displayName}
                  />
                </SettingsField>
                <SettingsField label={getCopy(copy.settings.localeLabel, locale)}>
                  <div className="flex gap-2">
                    <Button variant="ghost"
                      aria-pressed={locale === 'zh'}
                      className={SETTINGS_OPTION_CLASS}
                      data-testid="settings-locale-zh"
                      onClick={() => handleLocaleChange('zh')}
                      type="button"
                    >
                      {getCopy(copy.localeToggle.zh, locale)}
                    </Button>
                    <Button variant="ghost"
                      aria-pressed={locale === 'en'}
                      className={SETTINGS_OPTION_CLASS}
                      data-testid="settings-locale-en"
                      onClick={() => handleLocaleChange('en')}
                      type="button"
                    >
                      {getCopy(copy.localeToggle.en, locale)}
                    </Button>
                  </div>
                </SettingsField>
                <SettingsField label={getCopy(copy.settings.themeLabel, locale)}>
                  <div className="flex gap-2">
                    <Button variant="ghost"
                      aria-pressed={theme === 'dark'}
                      className={SETTINGS_OPTION_CLASS}
                      data-testid="settings-theme-dark"
                      onClick={() => handleThemeChange('dark')}
                      type="button"
                    >
                      {getCopy(copy.themeToggle.dark, locale)}
                    </Button>
                    <Button variant="ghost"
                      aria-pressed={theme === 'light'}
                      className={SETTINGS_OPTION_CLASS}
                      data-testid="settings-theme-light"
                      onClick={() => handleThemeChange('light')}
                      type="button"
                    >
                      {getCopy(copy.themeToggle.light, locale)}
                    </Button>
                  </div>
                </SettingsField>
                <SettingsField label={getCopy(copy.settings.accentLabel, locale)}>
                  <div className="flex flex-wrap gap-3">
                    {accentPresets.map((preset) => (
                      <Button variant="ghost" size="content"
                        aria-label={preset.label[locale]}
                        aria-pressed={accent.toUpperCase() === preset.hex}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[var(--ff-accent-primary)]"
                        data-testid={`settings-accent-${preset.id}`}
                        key={preset.id}
                        onClick={() => setAccent(preset.hex)}
                        title={preset.label[locale]}
                        type="button"
                      >
                        <span
                          className={`block h-5 w-5 rounded-full ${accent.toUpperCase() === preset.hex ? 'ring-2 ring-[var(--ff-text-primary)] ring-offset-2 ring-offset-[var(--ff-surface-panel)]' : ''}`}
                          style={{ background: preset.hex }}
                        />
                      </Button>
                    ))}
                  </div>
                </SettingsField>

                {saveError ? (
                  <p className="text-sm text-[var(--ff-accent-text)]" role="alert">
                    {saveError}
                  </p>
                ) : null}
                {saved && !saveError ? (
                  <p className="text-sm text-[var(--ff-accent-success)]" role="status">
                    {getCopy(copy.settings.savedFeedback, locale)}
                  </p>
                ) : null}

                <Button variant="default"
                  className="t-control-press flex min-h-[46px] w-full items-center justify-center rounded-[14px] bg-[var(--ff-accent-primary)] px-5 text-base font-bold text-[var(--ff-accent-foreground)] transition-colors hover:bg-[var(--ff-accent-strong)] disabled:cursor-not-allowed disabled:opacity-60"
                  data-testid="settings-save-button"
                  disabled={saving || resource.isLoading}
                  type="submit"
                >
                  {saving ? getCopy(copy.settings.savingButton, locale) : getCopy(copy.settings.saveButton, locale)}
                </Button>
              </form>
            </section>
          </div>

          <section className="mt-6 rounded-[var(--ff-radius-lg)] bg-[var(--ff-surface-panel)] p-6">
            <div className="text-sm font-medium text-[var(--ff-text-muted)]">
              {getCopy(copy.settings.donateSection, locale)}
            </div>
            <p className="mt-3 text-sm leading-6 text-[var(--ff-text-secondary)]">{getCopy(copy.donate.description, locale)}</p>
            {demo ? <p className="mt-4 text-sm">{locale === 'zh' ? '捐赠仅供预览，演示不发起付款。' : 'Donation preview only. Demo does not initiate payments.'}</p> : (
            <Link
              className="t-control-press mt-4 inline-flex min-h-[44px] items-center justify-center rounded-[14px] bg-[var(--ff-accent-primary)] px-5 text-sm font-bold text-[var(--ff-accent-foreground)]"
              to="/donate"
            >
              {getCopy(copy.settings.donateLink, locale)}
            </Link>
            )}
          </section>

          <section className="mt-6 rounded-[var(--ff-radius-lg)] bg-[var(--ff-surface-panel)] p-6">
            <div className="text-sm font-medium text-[var(--ff-accent-text)]">
              {getCopy(copy.settings.privacySection, locale)}
            </div>
            <div className="mt-4 grid gap-6 lg:grid-cols-2">
              <div>
                <p className="text-sm leading-6 text-[var(--ff-text-secondary)]">{getCopy(copy.settings.exportDescription, locale)}</p>
                {exportError ? (
                  <p className="mt-3 text-sm text-[var(--ff-accent-text)]" role="alert">
                    {exportError}
                  </p>
                ) : null}
                <Button variant="outline"
                  className="t-control-press mt-4 inline-flex min-h-[44px] items-center justify-center rounded-[14px] border border-[var(--ff-border-default)] px-5 text-sm font-bold text-[var(--ff-text-primary)] transition-colors hover:border-[var(--ff-accent-primary)] disabled:cursor-not-allowed disabled:opacity-60"
                  data-testid="settings-export-button"
                  disabled={exporting}
                  onClick={() => void handleExport()}
                  type="button"
                >
                  {exporting ? getCopy(copy.settings.exportingButton, locale) : getCopy(copy.settings.exportButton, locale)}
                </Button>
              </div>
              <div>
                <p className="text-sm leading-6 text-[var(--ff-text-secondary)]">{demo ? (locale === 'zh' ? '账户删除仅供预览，演示不能删除真实账户。' : 'Account deletion is unavailable in Demo.') : getCopy(copy.settings.deleteDescription, locale)}</p>
                <Input
                  aria-label={getCopy(copy.settings.deleteConfirmLabel, locale)}
                  className="mt-3 w-full rounded-[var(--ff-radius-md)] border border-[var(--ff-border-default)] bg-[var(--ff-surface-base)] px-3 py-2 text-sm font-semibold outline-none focus-visible:border-[var(--ff-accent-primary)]"
                  data-testid="settings-delete-confirm-input"
                  disabled={Boolean(demo)}
                  onChange={(event) => setDeleteConfirmText(event.target.value)}
                  placeholder={getCopy(copy.settings.deleteConfirmLabel, locale)}
                  type="text"
                  value={deleteConfirmText}
                />
                {deleteError ? (
                  <p className="mt-3 text-sm text-[var(--ff-accent-text)]" role="alert">
                    {deleteError}
                  </p>
                ) : null}
                <Button variant="default"
                  className="t-control-press mt-4 inline-flex min-h-[44px] items-center justify-center rounded-[14px] border border-[var(--ff-accent-primary)] px-5 text-sm font-bold text-[var(--ff-accent-text)] transition-colors hover:bg-[var(--ff-accent-primary)] hover:text-[var(--ff-accent-foreground)] disabled:cursor-not-allowed disabled:opacity-60"
                  data-testid="settings-delete-button"
                  disabled={Boolean(demo) || deleting || deleteConfirmText !== getCopy(copy.settings.deleteConfirmWord, locale)}
                  onClick={() => void handleDeleteAccount()}
                  type="button"
                >
                  {deleting ? getCopy(copy.settings.deletingButton, locale) : getCopy(copy.settings.deleteButton, locale)}
                </Button>
              </div>
            </div>
          </section>
        </div>
      </MainShell>
    </div>
  )
}
