/**
 * [INPUT]: 共享 UI 控件；依赖 react 的 Component 错误捕获生命周期、copy.errorBoundary 文案与当前 document 语言标记。
 * [OUTPUT]: 对外提供 ErrorBoundary 组件。
 * [POS]: components 的全局渲染崩溃护栏，捕获子树渲染错误并给出可恢复降级 UI；禁止消费 Theme/Locale 上下文，保证崩溃发生在 Provider 层时护栏自身仍可渲染。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { Button, Card } from '@/design-system'
import { Component, type ErrorInfo, type ReactNode } from 'react'

import { copy, getCopy } from '@/lib/copy'
import { reportError } from '@/lib/error-reporting'
import type { Locale } from '@/lib/locale'

type ErrorBoundaryProps = {
  children: ReactNode
}

type ErrorBoundaryState = {
  error: Error | null
}

function readCurrentLocale(): Locale {
  return document.documentElement.lang.startsWith('en') ? 'en' : 'zh'
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return { error: error instanceof Error ? error : new Error(String(error)) }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    reportError(error, undefined, info.componentStack ?? undefined)
  }

  private handleReload = () => {
    window.location.reload()
  }

  render() {
    const { error } = this.state

    if (!error) {
      return this.props.children
    }

    const locale = readCurrentLocale()
    const isDevelopment = import.meta.env.DEV

    return (
      <div className="pearl-crash-screen">
        <Card tone="reading" className="pearl-public-form">
          <h1>{getCopy(copy.errorBoundary.title, locale)}</h1>
          <p className="account-note">
            {getCopy(copy.errorBoundary.description, locale)}
          </p>
          <Button
            type="button"
            onClick={this.handleReload}
            className="mt-6"
          >
            {getCopy(copy.errorBoundary.action, locale)}
          </Button>
          {isDevelopment ? (
            <pre className="mt-6 max-h-40 overflow-auto break-words border border-[var(--ff-border-default)] bg-[var(--ff-surface-base)] p-3 text-left font-[var(--ff-font-mono)] text-xs text-[var(--ff-text-muted)]">
              {getCopy(copy.errorBoundary.detail, locale)}: {error.message}
            </pre>
          ) : null}
        </Card>
      </div>
    )
  }
}
