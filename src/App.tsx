/**
 * [INPUT]: React/Router、共享页面、账户认证 Provider、Demo 内存会话、主题/语言/背景音和隐私门控。
 * [OUTPUT]: App，提供公开演示和认证账户的独立运行边界。
 * [POS]: 路由装配入口；Demo 不挂载认证，使用会话内偏好，真实页面保持原认证/隐私/错误护栏。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { lazy, Suspense, type ReactNode, useMemo, useState } from 'react'
import { createBrowserRouter, RouterProvider, Navigate, Route, Routes, useLocation, useParams, Link } from 'react-router-dom'

import { PrivacyGate } from '@/components/privacy-gate'
import { ErrorBoundary } from '@/components/error-boundary'
import { NetworkStatusBanner } from '@/components/system/network-status-banner'
import { AuthProvider, useAuth } from '@/lib/auth'
import { DemoModeBanner } from '@/components/system/demo-mode-banner'
import { DemoSessionProvider, useDemoSession } from '@/lib/demo-session'
import { DEMO_DEFAULT_PATIENT_ID } from '@/lib/demo-fixtures'
import { isDemoPath } from '@/lib/demo-routes'
import { BackgroundAudioProvider } from '@/lib/background-audio'
import { getCopy, copy } from '@/lib/copy'
import { LocaleProvider, useLocale } from '@/lib/locale'
import { PRIVACY_PAGE_HREF } from '@/lib/privacy'
import { ThemeProvider } from '@/lib/theme'
import { getOAuthCallbackErrorMessage } from '@/routes/auth-callback-page.logic'

import { PatientContextProvider } from '@/lib/patient-context'
import { ProductQueriesProvider } from '@/lib/product-queries'
import { WorkspaceSessionProvider } from '@/lib/workspace/session'

const HomePage = lazy(() => import('@/routes/home-page').then((module) => ({ default: module.HomePage })))
const DonatePage = lazy(() => import('@/routes/donate-page').then((module) => ({ default: module.DonatePage })))
const DashboardPage = lazy(() => import('@/routes/dashboard-page').then((module) => ({ default: module.DashboardPage })))
const ResetPasswordPage = lazy(() => import('@/routes/reset-password-page').then((module) => ({ default: module.ResetPasswordPage })))
const AuthCallbackPage = lazy(() => import('@/routes/auth-callback-page').then((module) => ({ default: module.AuthCallbackPage })))
const FollowUpPage = lazy(() => import('@/routes/follow-up-page').then((module) => ({ default: module.FollowUpPage })))
const LoginPage = lazy(() => import('@/routes/login-page').then((module) => ({ default: module.LoginPage })))
const ModelsPage = lazy(() => import('@/routes/models-page').then((module) => ({ default: module.ModelsPage })))
const LabAnalyticsPage = lazy(() => import('@/routes/lab-analytics-page').then((module) => ({ default: module.LabAnalyticsPage })))
const PrivacyPage = lazy(() => import('@/routes/privacy-page').then((module) => ({ default: module.PrivacyPage })))
const RecordPage = lazy(() => import('@/routes/record-page').then((module) => ({ default: module.RecordPage })))
const SettingsPage = lazy(() => import('@/routes/settings-page').then((module) => ({ default: module.SettingsPage })))
const SideEffectsPage = lazy(() => import('@/routes/side-effects-page').then((module) => ({ default: module.SideEffectsPage })))
const SharedRecordPage = lazy(() => import('@/routes/shared-record-page').then((module) => ({ default: module.SharedRecordPage })))
const WorkspacePage = lazy(() => import('@/routes/workspace-page').then((module) => ({ default: module.WorkspacePage })))

function AppBootScreen() {
  const { locale } = useLocale()
  return <div role="status" className="flex min-h-screen items-center justify-center bg-[var(--bg)] text-[var(--muted)]">{locale === 'zh' ? '正在打开…' : 'Opening…'}</div>
}

function ProductSession({ children, enabled = true }: { children: ReactNode; enabled?: boolean }) {
  return enabled ? <ProductQueriesProvider><PatientContextProvider><WorkspaceSessionProvider><RouteErrorBoundary>{children}</RouteErrorBoundary></WorkspaceSessionProvider></PatientContextProvider></ProductQueriesProvider> : <RouteErrorBoundary>{children}</RouteErrorBoundary>
}

function getUserLabel(locale: 'zh' | 'en', isAnonymous: boolean, email?: string | null) {
  if (isAnonymous) {
    return getCopy(copy.app.userLabel.anonymous, locale)
  }

  return email ?? getCopy(copy.app.userLabel.authenticated, locale)
}

function AppProviders({ children, persist = true }: { children: ReactNode; persist?: boolean }) {
  return (
    <ThemeProvider persist={persist}>
      <LocaleProvider persist={persist}>
        <BackgroundAudioProvider persist={persist}>
          <NetworkStatusBanner />
          {children}
        </BackgroundAudioProvider>
      </LocaleProvider>
    </ThemeProvider>
  )
}

function AppContent() {
  const { pathname } = useLocation()
  const isDemo = isDemoPath(pathname)
  return (
    <AppProviders key={isDemo ? 'demo' : 'account'} persist={!isDemo}>
      {isDemo ? <DemoSessionProvider><DemoRoutes /></DemoSessionProvider> : (
        <AuthProvider><PrivacyGate><AppRoutes /></PrivacyGate></AuthProvider>
      )}
    </AppProviders>
  )
}

function DemoRoutes() {
  const demo = useDemoSession()!
  const location = useLocation()
  const pathname = location.pathname.replace(/(\/(?:record|analytics)\/)(demo-early|demo-initial)(?=\/|$)/, `$1${DEMO_DEFAULT_PATIENT_ID}`)
  const search = new URLSearchParams(location.search)
  const retiredPatient = ['demo-early', 'demo-initial'].includes(search.get('patient') ?? '')
  if (retiredPatient) search.set('patient', DEMO_DEFAULT_PATIENT_ID)
  if (pathname !== location.pathname || retiredPatient) {
    return <Navigate replace to={{ pathname, search: search.toString(), hash: location.hash }} />
  }
  const identity = { userLabel: '演示账号', userIsAnonymous: true }
  return <ProductSession key={demo.state.resetVersion}><Suspense fallback={<AppBootScreen />}><Routes>
    <Route path="/record/demo" element={<Navigate replace to={`/demo/record/${DEMO_DEFAULT_PATIENT_ID}`} />} />
    <Route path="/analytics/demo" element={<Navigate replace to={`/demo/analytics/${DEMO_DEFAULT_PATIENT_ID}`} />} />
    <Route path="/demo" element={<Navigate replace to={`/demo/home?patient=${DEMO_DEFAULT_PATIENT_ID}`} />} />
    <Route path="/demo/home" element={<HomePage {...identity} />} />
    <Route path="/demo/patients" element={<DashboardPage {...identity} />} />
    <Route path="/demo/follow-up" element={<HomePage {...identity} selectFor="follow-up" />} />
    <Route path="/demo/add" element={<WorkspacePage {...identity} />} />
    <Route path="/demo/dashboard" element={<DashboardPage {...identity} />} />
    <Route path="/demo/app" element={<WorkspacePage {...identity} />} />
    <Route path="/demo/record" element={<Navigate replace to={`/demo/record/${DEMO_DEFAULT_PATIENT_ID}`} />} />
    <Route path="/demo/analytics" element={<Navigate replace to={`/demo/analytics/${DEMO_DEFAULT_PATIENT_ID}`} />} />
    <Route path="/demo/record/:id" element={<DemoPatientBoundary><RecordPage {...identity} /></DemoPatientBoundary>} />
    <Route path="/demo/record/:id/treatment" element={<DemoPatientBoundary><RecordPage {...identity} /></DemoPatientBoundary>} />
    <Route path="/demo/analytics/:id" element={<DemoPatientBoundary><LabAnalyticsPage {...identity} /></DemoPatientBoundary>} />
    <Route path="/demo/record/:id/side-effects" element={<DemoPatientBoundary><SideEffectsPage {...identity} /></DemoPatientBoundary>} />
    <Route path="/demo/record/:id/follow-up" element={<DemoPatientBoundary><FollowUpPage {...identity} /></DemoPatientBoundary>} />
    <Route path="/demo/settings" element={<SettingsPage {...identity} />} />
    <Route path="/demo/models" element={<ModelsPage {...identity} />} />
    <Route path="/demo/*" element={<Navigate replace to={`/demo/home?patient=${DEMO_DEFAULT_PATIENT_ID}`} />} />
  </Routes></Suspense></ProductSession>
}

function DemoPatientBoundary({ children }: { children: ReactNode }) {
  const { id } = useParams()
  const demo = useDemoSession()!
  if (demo.state.records.some((record) => record.id === id)) return children
  return <main className="mx-auto max-w-3xl px-5 py-10 text-[var(--text)]"><DemoModeBanner /><h1 className="text-2xl font-bold">没有找到这份演示病历</h1><Link className="mt-6 inline-flex min-h-[44px] items-center font-semibold text-[var(--accent)]" to="/demo/dashboard">返回总览选择病历</Link></main>
}

function RouteErrorBoundary({ children }: { children: ReactNode }) {
  const location = useLocation()

  return <ErrorBoundary key={location.pathname}>{children}</ErrorBoundary>
}

function AppRoutes() {
  const { authError, isAuthenticated, isAuthReady, isSigningOut, signOut, user } = useAuth()
  const { locale } = useLocale()
  const location = useLocation()
  const oauthRedirectError = getOAuthCallbackErrorMessage(`${location.search}${location.hash}`, locale)
  const loginError = oauthRedirectError ?? authError
  const userLabel = useMemo(() => {
    if (!user) {
      return undefined
    }

    return getUserLabel(locale, Boolean(user.is_anonymous), user.email)
  }, [locale, user])
  const userIsAnonymous = Boolean(user?.is_anonymous)

  if (!isAuthReady) {
    return <AppBootScreen />
  }

  return (
    <ProductSession key={user?.id ?? 'public'} enabled={isAuthenticated}>
    <Suspense fallback={<AppBootScreen />}>
      <Routes>
        <Route
          path="/"
          element={
            oauthRedirectError ? (
              <LoginPage authError={oauthRedirectError} />
            ) : isAuthenticated ? (
              <Navigate replace to="/home" />
            ) : (
              <Navigate replace to="/login" />
            )
          }
        />
        <Route
          path="/login"
          element={oauthRedirectError || new URLSearchParams(location.search).get('mode') === 'password-reset' ? <LoginPage authError={loginError} /> : isAuthenticated ? <Navigate replace to="/home" /> : <LoginPage authError={loginError} />}
        />
        <Route path="/home" element={isAuthenticated ? <HomePage isSigningOut={isSigningOut} onSignOut={signOut} userLabel={userLabel} /> : <Navigate replace to="/login" />} />
        <Route path="/patients" element={isAuthenticated ? <DashboardPage isSigningOut={isSigningOut} onSignOut={signOut} userLabel={userLabel} /> : <Navigate replace to="/login" />} />
        <Route path="/follow-up" element={isAuthenticated ? <HomePage selectFor="follow-up" isSigningOut={isSigningOut} onSignOut={signOut} userLabel={userLabel} /> : <Navigate replace to="/login" />} />
        <Route path="/add" element={isAuthenticated ? <WorkspacePage isSigningOut={isSigningOut} onSignOut={signOut} userLabel={userLabel} /> : <Navigate replace to="/login" />} />
        <Route path="/auth/callback" element={<AuthCallbackPage />} />
        <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
        <Route
          path={PRIVACY_PAGE_HREF}
          element={<PrivacyPage />}
        />
        <Route path="/share/:code" element={<SharedRecordPage />} />
        <Route
          path="/models"
          element={
            isAuthenticated ? (
              <ModelsPage isSigningOut={isSigningOut} onSignOut={signOut} userIsAnonymous={userIsAnonymous} userLabel={userLabel} />
            ) : (
              <Navigate replace to="/login" />
            )
          }
        />
        <Route
          path="/dashboard"
          element={
            isAuthenticated ? (
              <DashboardPage isSigningOut={isSigningOut} onSignOut={signOut} userIsAnonymous={userIsAnonymous} userLabel={userLabel} />
            ) : (
              <Navigate replace to="/login" />
            )
          }
        />
        <Route
          path="/app"
          element={
            isAuthenticated ? (
              <WorkspacePage isSigningOut={isSigningOut} onSignOut={signOut} userIsAnonymous={userIsAnonymous} userLabel={userLabel} />
            ) : (
              <Navigate replace to="/login" />
            )
          }
        />
        <Route
          path="/analytics"
          element={isAuthenticated ? <Navigate replace to="/dashboard#records" /> : <Navigate replace to="/login" />}
        />
        <Route
          path="/analytics/:id"
          element={
            isAuthenticated ? (
              <LabAnalyticsPage isSigningOut={isSigningOut} onSignOut={signOut} userIsAnonymous={userIsAnonymous} userLabel={userLabel} />
            ) : (
              <Navigate replace to="/login" />
            )
          }
        />
        <Route
          path="/record/:id"
          element={
            isAuthenticated ? (
              <RecordPage isSigningOut={isSigningOut} onSignOut={signOut} userId={user?.id} userIsAnonymous={userIsAnonymous} userLabel={userLabel} />
            ) : (
              <Navigate replace to="/login" />
            )
          }
        />
        <Route path="/record/:id/treatment" element={isAuthenticated ? <RecordPage isSigningOut={isSigningOut} onSignOut={signOut} userId={user?.id} userIsAnonymous={userIsAnonymous} userLabel={userLabel} /> : <Navigate replace to="/login" />} />
        <Route
          path="/record/:id/side-effects"
          element={
            isAuthenticated ? (
              <SideEffectsPage isSigningOut={isSigningOut} onSignOut={signOut} userIsAnonymous={userIsAnonymous} userLabel={userLabel} />
            ) : (
              <Navigate replace to="/login" />
            )
          }
        />
        <Route
          path="/record/:id/follow-up"
          element={
            isAuthenticated ? (
              <FollowUpPage isSigningOut={isSigningOut} onSignOut={signOut} userIsAnonymous={userIsAnonymous} userLabel={userLabel} />
            ) : (
              <Navigate replace to="/login" />
            )
          }
        />
        <Route
          path="/donate"
          element={
            isAuthenticated ? (
              <DonatePage isSigningOut={isSigningOut} onSignOut={signOut} userIsAnonymous={userIsAnonymous} userLabel={userLabel} />
            ) : (
              <Navigate replace to="/login" />
            )
          }
        />
        <Route
          path="/settings"
          element={
            isAuthenticated ? (
              <SettingsPage isSigningOut={isSigningOut} onSignOut={signOut} userIsAnonymous={userIsAnonymous} userLabel={userLabel} />
            ) : (
              <Navigate replace to="/login" />
            )
          }
        />
        <Route path="*" element={<Navigate replace to={isAuthenticated ? '/home' : '/login'} />} />
      </Routes>
    </Suspense>
    </ProductSession>
  )
}

function App() {
  const [router] = useState(() => createBrowserRouter([{ path: '*', element: <ErrorBoundary><AppContent /></ErrorBoundary> }]))
  return (
    <ErrorBoundary>
      <RouterProvider router={router} />
    </ErrorBoundary>
  )
}

export default App
