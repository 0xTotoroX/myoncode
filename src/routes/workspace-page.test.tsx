/** @vitest-environment happy-dom */
/**
 * [INPUT]: 依赖 react-dom/server 的静态渲染，依赖 react-router-dom 的 MemoryRouter，依赖 vitest 的模块 mock，依赖 BackgroundAudioProvider、patient-record-storage 与 ./workspace-page。
 * [OUTPUT]: 工作区空态、真实预览、输入/OCR 交互、顶栏主题与弹层、双语导航回归。
 * [POS]: 工作区展示层测试；草稿与保存合同见 workspace-state，导航交互见 sidebar-nav 测试。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps, ReactNode } from 'react'
import { ThemeProvider, useTheme } from '@/lib/theme'
import { ClinicalTopBar } from '@/components/system/topbar'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { BackgroundAudioProvider } from '@/lib/background-audio'
import { LocaleProvider } from '@/lib/locale'

const localeStorage = new Map<string, string>()

const localStorageMock = {
  getItem: (key: string) => localeStorage.get(key) ?? null,
  setItem: (key: string, value: string) => {
    localeStorage.set(key, value)
  },
  removeItem: (key: string) => {
    localeStorage.delete(key)
  },
}

vi.stubGlobal('localStorage', localStorageMock)
Object.defineProperty(window, 'localStorage', { configurable: true, value: localStorageMock })

function setLocale(locale: 'zh' | 'en') {
  localeStorage.set('firefly-locale', locale)
}

function resetLocale() {
  localeStorage.clear()
}

beforeEach(() => {
  resetLocale()
})

afterEach(() => {
  resetLocale()
})

vi.mock('@/lib/auth', async () => {
  const actual = await vi.importActual<typeof import('@/lib/auth')>('@/lib/auth')
  return {
    ...actual,
    useOptionalAuth: () => ({
      authError: null,
      isAuthenticated: true,
      isAuthReady: true,
      isSigningOut: false,
      session: null,
      signOut: vi.fn(),
      user: { id: 'user-1', is_anonymous: true },
    }),
  }
})

import { WorkspacePage } from './workspace-page'
import { ExtractionComposer } from '@/components/workspace/extraction-composer'
import { ReportPreviewFrame } from '@/components/workspace/report-preview-frame'
import type { PatientRecord } from '@/types/patient'

function renderWorkspace(
  theme: 'light' | 'dark',
  options: { userIsAnonymous?: boolean; userLabel?: string } = {},
) {
  localeStorage.set('firefly-theme', theme)
  return renderToStaticMarkup(
    <ThemeProvider><LocaleProvider>
      <BackgroundAudioProvider>
        <MemoryRouter initialEntries={['/app']}>
          <WorkspacePage
            isSigningOut={false}
            onSignOut={() => undefined}
            userIsAnonymous={options.userIsAnonymous ?? true}
            userLabel={options.userLabel ?? 'ANON_SESSION'}
          />
        </MemoryRouter>
      </BackgroundAudioProvider>
    </LocaleProvider></ThemeProvider>,
  )
}

function readTopbarSource() {
  return readFileSync(resolve(process.cwd(), 'src/components/system/topbar.tsx'), 'utf8')
}

function readLlmProviderSettingsPanelSource() {
  return readFileSync(resolve(process.cwd(), 'src/components/workspace/llm-provider-settings-panel.tsx'), 'utf8')
}

function readOriginStoryPaperSource() {
  return readFileSync(resolve(process.cwd(), 'src/components/system/origin-story/origin-story-paper.tsx'), 'utf8')
}

function readOriginStoryContentSource() {
  return readFileSync(resolve(process.cwd(), 'src/components/system/origin-story/origin-story-content.ts'), 'utf8')
}

describe('WorkspacePage report shell', () => {
  it.each(['light', 'dark'] as const)('keeps the empty %s workspace focused on input without a preview', (theme) => {
    const markup = renderWorkspace(theme)

    expect(markup).not.toContain('临床结构化报告')
    expect(markup).not.toContain('病历预览')
    expect(markup).toContain('整理报告')
  })

  it('renders one primary extraction action and no discarded V3 control blocks in light mode', () => {
    const markup = renderWorkspace('light')

    expect(markup.match(/开始结构化提取/g)?.length).toBe(1)
    expect(markup).not.toContain('语音录入')
    expect(markup).not.toContain('当前参数')
  })

  it('offers supported report uploads and the input length limit', () => {
    const markup = renderWorkspace('light')

    expect(markup).toContain('id="patient-history-input"')
    expect(markup).toContain('maxLength="8000"')
    expect(markup).toContain('上传病历 / 检验报告')
    expect(markup).toContain('type="file"')
    expect(markup).toContain('accept="image/jpeg,image/png,image/gif,image/webp,application/pdf"')
    expect(markup).not.toContain('data-input-tool="voice-input"')
    expect(markup).not.toContain('0 / 8000')
  })

  it('only exposes available file import tools', () => {
    const markup = renderWorkspace('light')

    expect(markup).toContain('data-input-tool="import-record-file"')
    expect(markup).not.toContain('data-input-tool="voice-input"')
    expect(markup).not.toContain('title="上传病历 / 检验报告暂未开放"')
    expect(markup).not.toContain('title="语音输入暂未开放"')
  })

  it('links the composer to the standalone model settings page carrying the provider panel', () => {
    const markup = renderWorkspace('light')
    const panelSource = readLlmProviderSettingsPanelSource()
    const linkMarkup = markup.match(/<a[^>]*data-testid="composer-model-settings-link"[^>]*>[\s\S]*?<\/a>/)?.[0] ?? ''

    expect(markup).toContain('data-testid="composer-model-settings-link"')
    expect(linkMarkup).toContain('模型设置')
    expect(linkMarkup).toContain('href="/models"')

    expect(panelSource).toContain('setExpanded')
    expect(panelSource).toContain('data-llm-provider-settings="true"')
    expect(panelSource).toContain('系统内置（deepseek-v4-flash）')
    expect(panelSource).toContain('API 自提供')
    expect(panelSource).toContain('自定义')
    expect(panelSource).not.toContain('系统 DeepSeek')
    expect(panelSource).not.toContain('自带 Provider')
    expect(panelSource).not.toContain('自定义 OpenAI 风格接口')
    expect(panelSource).toContain('医疗记录内容会发送到你选择的第三方模型服务商')
  })

  it('shows recognized OCR text for confirmation before extraction', () => {
    const markup = renderToStaticMarkup(
      <LocaleProvider>
        <MemoryRouter>
          <ExtractionComposer
          error={null}
          extractionInput=""
          isExtracting={false}
          isSaving={false}
          ocrState={{ error: null, isProcessing: false, text: '患者上传病历 OCR 文本' }}
          onConfirmOcrText={() => undefined}
          onDiscardOcrText={() => undefined}
          onExtract={() => undefined}
          onImportFile={() => undefined}
          onInputChange={() => undefined}
          onRetry={() => undefined}
          remainingMissingCount={0}
          retryMode={null}
          theme="light"
        />
        </MemoryRouter>
      </LocaleProvider>,
    )

    expect(markup).toContain('核对识别文字')
    expect(markup).toContain('患者上传病历 OCR 文本')
    expect(markup).toContain('确认并提取')
    expect(markup).toContain('丢弃')
  })

  it('links a persisted preview record to its formal record page while preserving the export ref', () => {
    const record: PatientRecord = {
      basicInfo: { age: 63, stage: 'IV', tumorType: 'NSCLC' },
      id: 'patient-42',
      treatmentLines: [{ lineNumber: 1, regimen: 'Osimertinib' }],
    }
    let reportNode: HTMLDivElement | null = null

    const markup = renderToStaticMarkup(
      <MemoryRouter>
        <LocaleProvider>
          <ReportPreviewFrame
            isExtracting={false}
            isSaving={false}
            onCommitField={() => undefined}
            record={record}
            recordDetailsHref="/record/patient-42"
            remainingMissing={[]}
            setReportRef={(node) => {
              reportNode = node
            }}
            theme="light"
          />
        </LocaleProvider>
      </MemoryRouter>,
    )

    expect(reportNode).toBeNull()
    expect(markup).toContain('病历预览')
    expect(markup).toContain('href="/record/patient-42"')
    expect(markup).toContain('打开病历详情')
  })

  it('renders real treatment line content in the preview timeline instead of static placeholders', () => {
    const record: PatientRecord = {
      basicInfo: { stage: 'IV', tumorType: '乳腺癌' },
      initialOnset: {
        treatment: 'AC方案4次、放疗25+5；依西美坦+亮丙',
        triggerDate: '2021-07',
      },
      treatmentLines: [
        { endDate: '2023-05', lineNumber: 1, regimen: '阿贝西利+氟维司群+亮丙瑞林+地舒单抗', startDate: '2022-10' },
        { endDate: '2023-10', lineNumber: 2, regimen: '哌柏西利+氟维司群+亮丙瑞林+地舒单抗', startDate: '2023-05' },
      ],
    }

    const markup = renderToStaticMarkup(
      <LocaleProvider>
        <ReportPreviewFrame
          isExtracting={false}
          isSaving={false}
          onCommitField={() => undefined}
          record={record}
          remainingMissing={[]}
          setReportRef={() => undefined}
          theme="light"
        />
      </LocaleProvider>,
    )

    expect(markup).toContain('AC方案4次、放疗25+5；依西美坦+亮丙')
    expect(markup).toContain('阿贝西利+氟维司群+亮丙瑞林+地舒单抗')
    expect(markup).toContain('2022-10 → 2023-05')
    expect(markup).toContain('哌柏西利+氟维司群+亮丙瑞林+地舒单抗')
    expect(markup).not.toContain('初发治疗（可选）')
    expect(markup).not.toContain('3L 治疗线')
  })

  it('does not render demo demographic values as missing real patient fields', () => {
    const record: PatientRecord = {
      treatmentLines: [],
    }

    const markup = renderToStaticMarkup(
      <LocaleProvider>
        <ReportPreviewFrame
          isExtracting={false}
          isSaving={false}
          onCommitField={() => undefined}
          record={record}
          remainingMissing={[]}
          setReportRef={() => undefined}
          theme="light"
        />
      </LocaleProvider>,
    )

    expect(markup).not.toContain('张三')
    expect(markup).not.toContain('56 岁')
    expect(markup).not.toContain('>女<')
    expect(markup).toContain('等待病程节点')
    expect(markup).not.toContain('>待</div>')
    expect(markup).not.toContain('>草稿</span>')
    expect(markup).not.toContain('border-dotted')
  })

  it('does not render the decorative sidebar system-status card', () => {
    const zhMarkup = renderWorkspace('light')

    expect(zhMarkup).not.toContain('运行正常')

    setLocale('en')
    const enMarkup = renderWorkspace('light')

    expect(enMarkup).not.toContain('Operational')
    expect(enMarkup).not.toContain('System Ready')
  })

  it('keeps contact and account entries available in the account menu', () => {
    const markup = renderWorkspace('light')
    expect(markup).toContain('href="mailto:ghibli1024@gmail.com"')
    expect(markup).toContain('href="/settings"')
  })

  it('wires the life-story button to the origin story paper with a semantic icon', () => {
    const topbarSource = readTopbarSource()

    expect(topbarSource).toContain('OriginStoryPaper')
    expect(topbarSource).toContain('originStoryOpen')
    expect(topbarSource).toContain('originStoryButtonRef')
    expect(topbarSource).toContain('<LeafIcon')
    expect(topbarSource).toContain("title={locale === 'zh' ? `关于${brand.name.zh}` : `About ${brand.name.en}`}")
    expect(topbarSource).toContain("aria-label={locale === 'zh' ? `关于${brand.name.zh}` : `About ${brand.name.en}`}")
    expect(topbarSource).not.toContain('helpButtonRef')
    expect(topbarSource).not.toContain('          help')
  })

  it('keeps the origin story as a public-source summary', () => {
    const source = readOriginStoryContentSource()

    expect(source).toContain('originStorySourceUrl')
    expect(source).toContain('https://www.youtube.com/post/Ugkx2pyfj6hZm_j7M4tjutIm7D9BFqg-mfyB')
    expect(source).toContain('originStorySourceLabel')
    expect(source).toContain('storyParagraphs')
  })

  it('keeps the public story close action and focus handling', () => {
    const source = readOriginStoryPaperSource()

    expect(source).toContain('aria-label="关闭创作初衷"')
    expect(source).toContain('focusableSelector')
    expect(source).toContain('document.body.style.overflow')
    expect(source).not.toContain('<a ')
  })

  it('renders workspace support copy in English when locale is en', () => {
    setLocale('en')
    const markup = renderWorkspace('light')

    expect(markup).toContain('Organize a report')
    expect(markup).toContain('MyOncode')
    expect(markup).not.toContain('Verified by AI Agent')
    expect(markup).not.toContain('Missing information:')
    expect(markup).not.toContain('仍待补充：')
  })

  it('renders workspace support copy in Chinese when locale is zh', () => {
    setLocale('zh')
    const markup = renderWorkspace('light')

    expect(markup).toContain('整理报告')
    expect(markup).toContain('知见')
    expect(markup).not.toContain('AI 验证状态')
    expect(markup).not.toContain('未开始验证')
    expect(markup).not.toContain('待补充：')
    expect(markup).not.toContain('Clinical Notes')
  })

})

function renderComposer(props: Partial<ComponentProps<typeof ExtractionComposer>> = {}) {
  const defaults: ComponentProps<typeof ExtractionComposer> = {
    error: null, extractionInput: '', isExtracting: false, isSaving: false,
    onExtract: vi.fn(), onInputChange: vi.fn(), onRetry: vi.fn(),
    remainingMissingCount: 0, retryMode: null, theme: 'light',
  }
  const wrap = (children: ReactNode) => <MemoryRouter><LocaleProvider persist={false}>{children}</LocaleProvider></MemoryRouter>
  const view = render(wrap(<ExtractionComposer {...defaults} {...props} />))
  return { ...view, defaults, update: (next: Partial<ComponentProps<typeof ExtractionComposer>>) => view.rerender(wrap(<ExtractionComposer {...defaults} {...props} {...next} />)) }
}

it('enables extraction only for usable input and shows processing and save failures accessibly', () => {
  const { defaults, update } = renderComposer()
  expect(screen.getByRole('button', { name: '开始结构化提取' })).toBeDisabled()
  update({ extractionInput: '合成输入' })
  fireEvent.click(screen.getByRole('button', { name: '开始结构化提取' }))
  expect(defaults.onExtract).toHaveBeenCalledTimes(1)
  expect(screen.getByRole('textbox', { name: '病史输入' })).toHaveAttribute('maxlength', '8000')
  update({ extractionInput: '合成输入', isExtracting: true })
  expect(screen.getByRole('button', { name: '正在整理…' })).toBeDisabled()
  update({ extractionInput: '合成输入', error: '保存失败', retryMode: 'save' })
  expect(screen.getByRole('alert')).toHaveTextContent('保存失败')
  expect(screen.getByRole('button', { name: '开始结构化提取' })).toBeDisabled()
  fireEvent.click(screen.getByRole('button', { name: '重试保存病历' }))
  expect(defaults.onRetry).toHaveBeenCalledTimes(1)
})

it('requires explicit OCR confirmation or discard and exposes model settings through options', async () => {
  const onConfirmOcrText = vi.fn(), onDiscardOcrText = vi.fn(), onExtract = vi.fn()
  renderComposer({ ocrState: { text: '合成 OCR 文字', error: null, isProcessing: false }, onConfirmOcrText, onDiscardOcrText, onExtract })
  expect(screen.getByRole('heading', { name: '核对识别文字' })).toBeVisible()
  expect(onConfirmOcrText).not.toHaveBeenCalled()
  expect(onExtract).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: '确认并提取' }))
  expect(onConfirmOcrText).toHaveBeenCalledTimes(1)
  fireEvent.click(screen.getByRole('button', { name: '丢弃' }))
  expect(onDiscardOcrText).toHaveBeenCalledTimes(1)
  const options = screen.getByText('整理选项').closest('details')!
  expect(options.open).toBe(false)
  expect(screen.getByTestId('composer-model-settings-link')).not.toBeVisible()
  await userEvent.click(screen.getByText('整理选项'))
  expect(screen.getByRole('link', { name: '模型设置' })).toHaveAttribute('href', '/models')
})

function ThemeTopbar() {
  const { theme } = useTheme()
  return <ClinicalTopBar theme={theme} title="整理" />
}

it('uses Router and Theme providers for the brand link, theme switch and exclusive overlays', async () => {
  render(<MemoryRouter><ThemeProvider persist={false}><LocaleProvider persist={false}><BackgroundAudioProvider persist={false}><ThemeTopbar /></BackgroundAudioProvider></LocaleProvider></ThemeProvider></MemoryRouter>)
  expect(screen.getByRole('link', { name: /知见/ })).toHaveAttribute('href', '/')
  await userEvent.click(screen.getByRole('button', { name: '切换浅色' }))
  expect(document.documentElement).toHaveAttribute('data-theme', 'light')
  expect(screen.getByRole('button', { name: '切换深色' })).toBeEnabled()
  fireEvent.pointerEnter(screen.getByRole('button', { name: '联系我' }))
  expect(screen.getByTestId('topbar-contact-card')).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: '关于知见' }))
  expect(screen.queryByTestId('topbar-contact-card')).toBeNull()
  expect(screen.getByRole('button', { name: '关闭创作初衷' })).toBeVisible()
  fireEvent.pointerEnter(screen.getByRole('button', { name: '联系我' }))
  await waitFor(() => expect(screen.queryByRole('button', { name: '关闭创作初衷' })).toBeNull())
  expect(screen.getByTestId('topbar-contact-card')).toBeVisible()
})
