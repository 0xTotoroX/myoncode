/**
 * [INPUT]: 共享 UI 控件、Lucide SVG；依赖 react 的本地表单状态、@/lib/locale 的语言状态、@/lib/llm/provider-settings 的设置 API 与 DeepSeek 连通性测试、Pearl 控件及退出护栏。
 * [OUTPUT]: 对外提供 LlmProviderSettingsPanel 组件与字段显隐纯函数，渲染整块可点击收起的系统内置 deepseek-v4-flash、API 自提供、自定义设置与 DeepSeek 服务测试入口。
 * [POS]: components/workspace 的 provider 设置区块，由模型页承载，负责紧凑头部展开、按模式展开字段、测试系统模型连通性与保存动作但不参与正式 chat 请求。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { NativeInput as Input, NativeSelect, Button } from '@/design-system'
import { ChatError } from '@/lib/llm/types'
import { usePageExitGuard } from '@/lib/workspace/session'
import '@/components/product/account.css'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { useDemoSession } from '@/lib/demo-session'
import { useEffect, useState } from 'react'

import { useLocale } from '@/lib/locale'
import {
  getLlmProviderSetting,
  resetLlmProviderSetting,
  saveLlmProviderSetting,
  testLlmProviderConnection,
  type LlmProviderId,
} from '@/lib/llm/provider-settings'

type LlmProviderSettingsPanelProps = {
  disabled?: boolean
  theme: 'dark' | 'light'
}

type LlmProviderMode = 'preset' | 'custom' | 'system'
type LlmProviderField = 'apiKey' | 'baseUrl' | 'model' | 'provider'

const visibleFieldsByMode = {
  custom: ['baseUrl', 'apiKey', 'model'],
  preset: ['provider', 'apiKey', 'model'],
  system: [],
} satisfies Record<LlmProviderMode, LlmProviderField[]>

const presetProviders: Array<{ label: string; value: Exclude<LlmProviderId, 'custom_openai'> }> = [
  { label: 'Gemini', value: 'gemini' },
  { label: 'Claude', value: 'claude' },
  { label: 'OpenAI', value: 'openai' },
  { label: 'GLM', value: 'glm' },
  { label: 'DeepSeek', value: 'deepseek' },
  { label: 'Kimi', value: 'kimi' },
]

function providerError(error: unknown, locale: 'zh' | 'en') {
  if (!(error instanceof ChatError)) return null
  if (error.status === 429 || error.name === 'LLMRateLimitError') return locale === 'zh' ? '请求频率或额度已达上限，请稍后重试。' : 'Usage or rate limit reached. Retry later.'
  if (error.status === 503) return locale === 'zh' ? '模型服务暂不可用，请稍后重试。' : 'The model service is temporarily unavailable.'
  if (error.name === 'LLMNetworkUnavailableError') return locale === 'zh' ? '请联网后重试。' : 'Reconnect and retry.'
  if (error.name === 'ConfigurationError') return locale === 'zh' ? '模型服务尚未配置。' : 'The model service is not configured.'
  return null
}

export function getLlmProviderVisibleFields(mode: LlmProviderMode) {
  return [...visibleFieldsByMode[mode]]
}

export function LlmProviderSettingsPanel({ disabled = false }: LlmProviderSettingsPanelProps) {
  const { locale } = useLocale()
  const demoSession = useDemoSession()?.session
  const [expanded, setExpanded] = useState(false)
  const [mode, setMode] = useState<LlmProviderMode>(() => demoSession?.getState().modelPreview.mode ?? 'system')
  const [provider, setProvider] = useState<Exclude<LlmProviderId, 'custom_openai'>>(() => demoSession?.getState().modelPreview.provider ?? 'openai')
  const [apiKey, setApiKey] = useState('')
  const [baseUrl, setBaseUrl] = useState(() => demoSession?.getState().modelPreview.baseUrl ?? '')
  const [model, setModel] = useState(() => demoSession?.getState().modelPreview.model ?? '')
  const [message, setMessage] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [loading, setLoading] = useState(!demoSession)
  const [loadError, setLoadError] = useState(false)
  const [retry, setRetry] = useState(0)
  const [dirty, setDirty] = useState(false)
  const [messageIsError, setMessageIsError] = useState(false)
  usePageExitGuard(!demoSession && dirty, saving || testing)
  const formDisabled = disabled || saving || testing || loading
  const changed = () => { setDirty(true); setMessage(null) }

  useEffect(() => {
    if (demoSession) return
    let active = true

    void getLlmProviderSetting()
      .then((setting) => {
        if (!active || setting.mode === 'system') return

        if (setting.provider === 'custom_openai') {
          setMode('custom')
          setBaseUrl(setting.baseUrl ?? '')
          setModel(setting.model ?? '')
          return
        }

        setMode('preset')
        setProvider(setting.provider)
        setModel(setting.model ?? '')
      })
      .catch(() => { if (active) setLoadError(true) })
      .finally(() => { if (active) setLoading(false) })

    return () => {
      active = false
    }
  }, [demoSession, retry])

  useEffect(() => {
    demoSession?.setModelPreview({ mode, provider, baseUrl, model })
  }, [demoSession, mode, provider, baseUrl, model])

  async function saveSetting() {
    if (demoSession) { setMessage(locale === 'zh' ? '仅演示预览，未保存密钥或服务配置。' : 'Preview only. No keys or service configuration were saved.'); return }
    setSaving(true)
    setMessage(null)

    try {
      if (mode === 'system') {
        await resetLlmProviderSetting()
      } else if (mode === 'custom') {
        await saveLlmProviderSetting({
          apiKey,
          baseUrl,
          model,
          provider: 'custom_openai',
        })
      } else {
        await saveLlmProviderSetting({
          apiKey,
          model,
          provider,
        })
      }

      setApiKey('')
      setDirty(false)
      setMessageIsError(false)
      setMessage(locale === 'zh' ? '模型设置已保存' : 'Provider settings saved')
    } catch (error) {
      setMessageIsError(true)
      setMessage(providerError(error, locale) ?? (locale === 'zh' ? '模型设置保存失败，请检查 API key 或自定义地址' : 'Could not save provider settings'))
    } finally {
      setSaving(false)
    }
  }

  async function testProviderConnection() {
    if (demoSession) { setMessage(locale === 'zh' ? '演示不连接模型服务。' : 'Demo does not connect to model services.'); return }
    setTesting(true)
    setMessage(null)

    try {
      const result = await testLlmProviderConnection()
      setMessageIsError(false)
      setMessage(locale === 'zh' ? `DeepSeek 服务已接通：${result.model}` : `DeepSeek service connected: ${result.model}`)
    } catch (error) {
      setMessageIsError(true)
      setMessage(providerError(error, locale) ?? (locale === 'zh' ? 'DeepSeek 服务未接通，请稍后重试或切换 API 自提供。' : 'DeepSeek service is not reachable. Retry later or bring your own API.'))
    } finally {
      setTesting(false)
    }
  }

  const copy = locale === 'zh'
    ? {
        apiKey: 'API Key',
        baseUrl: 'Base URL',
        collapse: '收起模型设置',
        custom: '自定义',
        disclosure: '医疗记录内容会发送到你选择的第三方模型服务商。',
        expand: '展开模型设置',
        model: '模型名',
        preset: 'API 自提供',
        provider: 'Provider',
        save: saving ? '保存中...' : '保存模型设置',
        system: '系统内置（deepseek-v4-flash）',
        test: testing ? '测试中...' : '测试 DeepSeek 服务',
        title: '模型设置',
      }
    : {
        apiKey: 'API Key',
        baseUrl: 'Base URL',
        collapse: 'Collapse model settings',
        custom: 'Custom',
        disclosure: 'Medical record content is sent to the third-party model provider you choose.',
        expand: 'Expand model settings',
        model: 'Model',
        preset: 'Bring your API',
        provider: 'Provider',
        save: saving ? 'Saving...' : 'Save Provider Settings',
        system: 'Built-in system (deepseek-v4-flash)',
        test: testing ? 'Testing...' : 'Test DeepSeek Service',
        title: 'Model Settings',
      }
  const providerLabel = presetProviders.find((option) => option.value === provider)?.label ?? provider
  const selectedModeLabel = mode === 'system' ? copy.system : mode === 'custom' ? copy.custom : `${copy.preset} · ${providerLabel}`
  const toggleLabel = expanded ? copy.collapse : copy.expand
  const visibleFields = getLlmProviderVisibleFields(mode).filter((field) => !demoSession || field !== 'apiKey')
  const fieldControls: Record<LlmProviderField, JSX.Element> = {
    apiKey: (
      <label >
        {copy.apiKey}
        <Input
          autoComplete="off"

          disabled={formDisabled}
          name="llm-provider-api-key"
          onChange={event => { changed(); setApiKey(event.target.value) } }
          type="password"
          value={apiKey}
        />
      </label>
    ),
    baseUrl: (
      <label >
        {copy.baseUrl}
        <Input

          disabled={formDisabled}
          name="llm-provider-base-url"
          onChange={event => { changed(); setBaseUrl(event.target.value) } }
          placeholder="https://api.example.com/v1"
          type="url"
          value={baseUrl}
        />
      </label>
    ),
    model: (
      <label >
        {copy.model}
        <Input

          disabled={formDisabled}
          name="llm-provider-model"
          onChange={event => { changed(); setModel(event.target.value) } }
          placeholder="model-name"
          value={model}
        />
      </label>
    ),
    provider: (
      <label >
        {copy.provider}
        <NativeSelect

          disabled={formDisabled}
          name="llm-provider-provider"
          onChange={event => { changed(); setProvider(event.target.value as Exclude<LlmProviderId, 'custom_openai'>) }}
          value={provider}
        >
          {presetProviders.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </NativeSelect>
      </label>
    ),
  }

  return <div className="provider-settings" data-llm-provider-settings="true">
    <Button kind="ghost" className="provider-toggle" aria-controls="llm-provider-settings-body" aria-expanded={expanded} aria-label={toggleLabel} data-llm-provider-settings-toggle="true" onPress={() => setExpanded(value => !value)}>
      <span>{selectedModeLabel}</span>{expanded ? <ChevronUp size={20}/> : <ChevronDown size={20}/>}
    </Button>
    {loadError && <div className="account-actions" role="alert"><p>{locale === 'zh' ? '读取模型设置失败，当前选择尚未确认。' : 'Could not load saved model settings.'}</p><Button onPress={() => { setLoading(true); setLoadError(false); setRetry(value => value + 1) }}>{locale === 'zh' ? '重试' : 'Retry'}</Button></div>}
    {loading && <p role="status">{locale === 'zh' ? '正在读取模型设置…' : 'Loading model settings…'}</p>}
    <div className="provider-settings-body" hidden={!expanded} id="llm-provider-settings-body">
      {demoSession && <p className="account-note">{locale === 'zh' ? '仅供预览：不读取真实配置，不提供密钥输入，也不连接模型服务。' : 'Preview only: no account configuration, key entry, or model connections.'}</p>}
      <fieldset className="provider-options"><legend className="sr-only">{copy.title}</legend>
        {(['system','preset','custom'] as const).map(value => <label key={value}><input type="radio" checked={mode === value} disabled={formDisabled} name="llm-provider-mode" onChange={() => { changed(); setMode(value) }}/>{copy[value]}</label>)}
      </fieldset>
      {visibleFields.length > 0 && <div className="provider-fields">{visibleFields.map(field => <div key={field}>{fieldControls[field]}</div>)}</div>}
      <p className="provider-disclosure">{copy.disclosure}</p>
      <div className="account-actions">
        <Button data-llm-provider-test="true" isDisabled={Boolean(demoSession) || formDisabled} onPress={() => void testProviderConnection()}>{copy.test}</Button>
        <Button tint="#6C9A80" isDisabled={Boolean(demoSession) || formDisabled} onPress={() => void saveSetting()}>{copy.save}</Button>
      </div>
      {message && <p className="account-feedback" role={messageIsError ? 'alert' : 'status'}>{message}</p>}
    </div>
  </div>
}
