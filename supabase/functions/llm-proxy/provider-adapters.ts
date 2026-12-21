/**
 * [INPUT]: 依赖 Vercel AI SDK 的 Google、Anthropic 与 OpenAI Compatible provider。
 * [OUTPUT]: 对外提供 provider id、preset registry、生成入口与错误映射。
 * [POS]: supabase/functions/llm-proxy 的 provider 适配层，被 handler.ts 调用以避免代理核心膨胀。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { createAnthropic } from 'npm:@ai-sdk/anthropic@3.0.148'
import { createGoogleGenerativeAI } from 'npm:@ai-sdk/google@3.0.156'
import { createOpenAICompatible, generateText } from '../_shared/ai-sdk.ts'

export const DEFAULT_DEEPSEEK_MODEL = 'deepseek-v4-flash'
export const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash'
export const DEFAULT_CLAUDE_MODEL = 'claude-sonnet-4-5'
export const DEFAULT_OPENAI_MODEL = 'gpt-4.1-mini'
export const DEFAULT_GLM_MODEL = 'glm-4.5-flash'
export const DEFAULT_KIMI_MODEL = 'moonshot-v1-8k'

export type ChatProvider = 'gemini' | 'claude' | 'openai' | 'glm' | 'deepseek' | 'kimi' | 'custom_openai'
export type PresetProvider = Exclude<ChatProvider, 'custom_openai'>
export type ResponseFormat = 'text' | 'json_object'

export type Message = {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export type ErrorCode =
  | 'AuthError'
  | 'ConfigurationError'
  | 'LLMInvalidRequestError'
  | 'LLMInvalidResponseError'
  | 'LLMRateLimitError'
  | 'LLMTimeoutError'
  | 'LLMUpstreamError'

export type ErrorResponse = {
  error: {
    message: string
    name: ErrorCode
  }
}

export type ProviderOptions = {
  apiKey: string
  baseUrl: string
  model: string
}

export const presetProviders: PresetProvider[] = ['gemini', 'claude', 'openai', 'glm', 'deepseek', 'kimi']

export function isChatProvider(provider: string | undefined): provider is ChatProvider {
  return provider === 'gemini'
    || provider === 'claude'
    || provider === 'openai'
    || provider === 'glm'
    || provider === 'deepseek'
    || provider === 'kimi'
    || provider === 'custom_openai'
}

export function isPresetProvider(provider: string | undefined): provider is PresetProvider {
  return provider !== 'custom_openai' && presetProviders.includes(provider as PresetProvider)
}

function collectSystemText(messages: Message[]) {
  return messages
    .filter((message) => message.role === 'system')
    .map((message) => message.content.trim())
    .join('\n\n')
    .trim()
}

export function generateProviderText(
  provider: ChatProvider,
  messages: Message[],
  options: ProviderOptions,
  responseFormat: ResponseFormat | undefined,
  call: { fetch: typeof globalThis.fetch; signal: AbortSignal },
) {
  const config = { apiKey: options.apiKey, baseURL: options.baseUrl, fetch: call.fetch }
  const settings = { abortSignal: call.signal, maxRetries: 0 }

  if (provider === 'gemini' || provider === 'claude') {
    const system = collectSystemText(messages)
    const conversation = messages.filter(message => message.role !== 'system')
    if (provider === 'gemini' && conversation.length === 0) {
      conversation.push({ role: 'user', content: system || 'Continue.' })
    }
    if (system) conversation.unshift({ role: 'system', content: system })

    const model = provider === 'gemini'
      ? createGoogleGenerativeAI(config).chat(encodeURIComponent(options.model))
      : createAnthropic(config).messages(options.model)

    return generateText({
      ...settings,
      model,
      messages: conversation,
      allowSystemInMessages: true,
      maxOutputTokens: provider === 'claude' ? 4096 : undefined,
    })
  }

  return generateText({
    ...settings,
    model: createOpenAICompatible({ ...config, name: 'openaiCompatible' }).chatModel(options.model),
    messages,
    allowSystemInMessages: true,
    providerOptions: {
      openaiCompatible: {
        // Keep the wire option. The caller owns parsing the generated text.
        ...(responseFormat === 'json_object' ? { response_format: { type: 'json_object' } } : {}),
        stream: false,
      },
    },
  })
}

export function mapProviderError(status: number): { name: ErrorCode; status: number } {
  if (status === 429) {
    return { name: 'LLMRateLimitError', status: 429 }
  }

  if (status === 400 || status === 422) {
    return { name: 'LLMInvalidRequestError', status: 400 }
  }

  if (status === 401 || status === 403) {
    return { name: 'ConfigurationError', status: 500 }
  }

  return { name: 'LLMUpstreamError', status: 502 }
}
