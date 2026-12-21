/**
 * [INPUT]: Deno 与两个 Edge handler，注入合成身份、额度和模型响应。
 * [OUTPUT]: Deno npm 模块加载、原生 provider 和独立 OCR 路径的离线运行验证。
 * [POS]: 对照项目固定的 Edge Runtime 的 Deno 版本运行，无需本地 Supabase 栈。
 * [PROTOCOL]: 依赖或职责变化时更新此处及所属模块地图。
 */
import assert from 'node:assert/strict'
import { createLlmProxyHandler } from '../functions/llm-proxy/handler.ts'
import { createMedicalDocumentOcrHandler } from '../functions/medical-document-ocr/handler.ts'

const config: Record<string, string> = {
  CLAUDE_API_KEY: 'fake-claude',
  DEEPSEEK_API_KEY: 'fake-deepseek',
  GEMINI_API_KEY: 'fake-gemini',
  SUPABASE_ANON_KEY: 'fake-anon',
  SUPABASE_URL: 'https://supabase.invalid',
}
const env = { get: (key: string) => config[key] }

type RuntimeFetch = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>

function fakeTransport(kind: 'llm_chat' | 'ocr_document', upstream: RuntimeFetch) {
  let quotaCalls = 0
  let modelCalls = 0
  const fetch: RuntimeFetch = (input, init) => {
    const url = new URL(String(input))
    if (url.hostname === 'supabase.invalid') {
      assert.equal(new Headers(init?.headers).get('authorization'), 'Bearer fake-session')
      if (url.pathname === '/auth/v1/user') return Promise.resolve(Response.json({ id: 'fake-user' }))
      if (url.pathname === '/rest/v1/llm_provider_settings') return Promise.resolve(Response.json([]))
      assert.equal(url.pathname, '/rest/v1/rpc/consume_usage')
      assert.deepEqual(JSON.parse(String(init?.body)), { event_kind: kind })
      quotaCalls++
      return Promise.resolve(Response.json({ allowed: true, reason: null }))
    }
    modelCalls++
    assert.equal(quotaCalls, 1)
    assert.equal(init?.redirect, 'error')
    return upstream(input, init)
  }
  return { fetch, assertCounts: () => assert.deepEqual([quotaCalls, modelCalls], [1, 1]) }
}

function request(path: string, payload: unknown) {
  return new Request(`https://edge.invalid/${path}`, {
    method: 'POST',
    headers: { Authorization: 'Bearer fake-session', 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

const routes = [
  {
    provider: 'gemini',
    url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
    header: ['x-goog-api-key', 'fake-gemini'],
    body: { candidates: [{ content: { role: 'model', parts: [{ text: 'synthetic answer' }] }, finishReason: 'STOP' }] },
    model: 'gemini-2.5-flash',
  },
  {
    provider: 'claude',
    url: 'https://api.anthropic.com/v1/messages',
    header: ['x-api-key', 'fake-claude'],
    body: {
      id: 'fake', model: 'claude-sonnet-4-5', type: 'message', role: 'assistant',
      content: [{ type: 'text', text: 'synthetic answer' }],
      stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 },
    },
    model: 'claude-sonnet-4-5',
  },
  {
    provider: 'deepseek',
    url: 'https://api.deepseek.com/chat/completions',
    header: ['authorization', 'Bearer fake-deepseek'],
    body: { choices: [{ message: { content: 'synthetic answer' }, finish_reason: 'stop' }] },
    model: 'deepseek-v4-flash',
  },
]

for (const route of routes) {
  Deno.test(`llm-proxy calls ${route.provider} directly`, async () => {
    const fake = fakeTransport('llm_chat', (input, init) => {
      assert.equal(String(input), route.url)
      assert.equal(new Headers(init?.headers).get(route.header[0]), route.header[1])
      const body = JSON.parse(String(init?.body))
      if (route.provider === 'claude') assert.equal(body.max_tokens, 4096)
      if (route.provider === 'deepseek') assert.deepEqual(body.response_format, { type: 'json_object' })
      return Promise.resolve(Response.json(route.body))
    })
    const response = await createLlmProxyHandler({ env, fetch: fake.fetch })(request('llm-proxy', {
      messages: [{ role: 'system', content: 'Use synthetic data.' }, { role: 'user', content: 'Fictional input.' }],
      provider: route.provider,
      responseFormat: 'json_object',
    }))
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { model: route.model, text: 'synthetic answer' })
    fake.assertCounts()
  })
}

for (const finishReason of ['stop', 'length']) {
  Deno.test(`medical-document-ocr handles ordered images with finish_reason=${finishReason}`, async () => {
    const pages = [
      { mimeType: 'image/png', dataBase64: 'ZmljdGlvbg==' },
      { mimeType: 'image/jpeg', dataBase64: 'cGFnZTI=' },
    ]
    const fake = fakeTransport('ocr_document', (input, init) => {
      assert.equal(String(input), 'https://api.deepseek.com/chat/completions')
      const body = JSON.parse(String(init?.body))
      assert.deepEqual(body.thinking, { type: 'disabled' })
      assert.equal(body.response_format, undefined)
      const images = body.messages[0].content.filter((part: { type: string }) => part.type === 'image_url')
      assert.deepEqual(images, pages.map(page => ({
        type: 'image_url',
        image_url: { url: `data:${page.mimeType};base64,${page.dataBase64}` },
      })))
      return Promise.resolve(Response.json({
        choices: [{ message: { content: 'Fictional page text' }, finish_reason: finishReason }],
      }))
    })
    const response = await createMedicalDocumentOcrHandler({ env, fetch: fake.fetch })(request('medical-document-ocr', {
      mimeType: 'application/pdf',
      pages,
    }))
    if (finishReason === 'stop') {
      assert.equal(response.status, 200)
      assert.deepEqual(await response.json(), { model: 'deepseek-flash', text: 'Fictional page text' })
    } else {
      assert.equal(response.status, 502)
      const error = await response.json()
      assert.equal(error.error.name, 'OCRInvalidResponseError')
      assert.equal(error.text, undefined)
    }
    fake.assertCounts()
  })
}
