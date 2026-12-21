/**
 * [INPUT]: 固定版本的 AI SDK、运行时 fetch 和请求取消信号。
 * [OUTPUT]: 共享生成入口、SDK 错误类型与单次上游请求的截止时间。
 * [POS]: 文本代理和 OCR 共用的 SDK 传输边界。
 * [PROTOCOL]: 依赖或职责变化时更新此处及所属模块地图。
 */
import { APICallError, InvalidResponseDataError, TypeValidationError } from 'npm:ai@6.0.351'
export { APICallError }
export { generateText } from 'npm:ai@6.0.351'
export { createOpenAICompatible } from 'npm:@ai-sdk/openai-compatible@2.0.96'

type RuntimeFetch = typeof globalThis.fetch

export function createModelCall(runtimeFetch: RuntimeFetch, requestSignal: AbortSignal, timeoutMs: number) {
  const deadline = new AbortController()
  const timer = setTimeout(() => deadline.abort('timeout'), timeoutMs)
  const signal = AbortSignal.any([requestSignal, deadline.signal])
  let sent = false

  const fetch: RuntimeFetch = async (input, init) => {
    signal.throwIfAborted()
    // Some providers can continue a generation inside the SDK even with retries off.
    if (sent) throw new Error('Only one upstream request is allowed per quota event.')
    sent = true
    return runtimeFetch(input, { ...init, redirect: 'error', signal })
  }

  return { signal, fetch, close: () => clearTimeout(timer) }
}

export function isModelAbort(error: unknown, signal: AbortSignal) {
  return signal.aborted || (error instanceof Error && error.name === 'AbortError')
}

export function isInvalidModelPayload(error: unknown) {
  return InvalidResponseDataError.isInstance(error)
    || (APICallError.isInstance(error)
      && error.statusCode !== undefined && error.statusCode >= 200 && error.statusCode < 300
      && TypeValidationError.isInstance(error.cause))
}
