/**
 * [INPUT]: 依赖 @/lib/supabase 的 Edge Function env 与当前 Supabase session。
 * [OUTPUT]: OCR 错误、账号快照、recognizeMedicalDocument 与本地化消息。
 * [POS]: src/lib 的医学文档 OCR 前端协议边界，负责文件校验、PDF 页面渲染、base64 编码、JWT 透传与错误归一。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { getSupabaseClient, hasSupabaseEnv, hasSupabaseFunctionEnv, supabaseEdgeFunctionUrl } from '@/lib/supabase'
import type { Locale } from '@/lib/locale'
import { isBrowserOffline } from '@/lib/network-status'

export type MedicalDocumentOcrErrorName =
  | 'AuthError'
  | 'ConfigurationError'
  | 'OCRInvalidFileError'
  | 'OCRInvalidRequestError'
  | 'OCRInvalidResponseError'
  | 'OCRNetworkUnavailableError'
  | 'OCRTimeoutError'
  | 'OCRUpstreamError'
  | 'OCRRateLimitError'
  | 'DocumentIncompleteError'

type OcrErrorPayload = {
  error?: {
    message?: string
    name?: string
  }
}

type OcrSuccessPayload = {
  model?: string
  text?: string
}

export class MedicalDocumentOcrError extends Error {
  name: MedicalDocumentOcrErrorName
  status?: number

  constructor(name: MedicalDocumentOcrErrorName, message: string, status?: number) {
    super(message)
    this.name = name
    this.status = status
  }
}

const SUPPORTED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf'])
const MAX_FILE_SIZE_BYTES = 8 * 1024 * 1024

function buildUrl() {
  return `${supabaseEdgeFunctionUrl.replace(/\/$/, '')}/medical-document-ocr`
}

function ensureConfigured() {
  if (!hasSupabaseEnv || !hasSupabaseFunctionEnv) {
    throw new MedicalDocumentOcrError('ConfigurationError', 'Missing Supabase OCR environment variables.')
  }
}

function isSupportedFile(file: File) {
  return SUPPORTED_MIME_TYPES.has(file.type)
}

function validateFile(file: File) {
  if (!isSupportedFile(file)) {
    throw new MedicalDocumentOcrError('OCRInvalidFileError', 'Only image and PDF medical documents are supported.')
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new MedicalDocumentOcrError('OCRInvalidFileError', 'Medical document file is too large.')
  }
}

async function getAccessToken() {
  const { data, error } = await getSupabaseClient().auth.getSession()

  if (error || !data.session?.access_token) {
    throw new MedicalDocumentOcrError('AuthError', 'Missing Supabase session for OCR request.')
  }

  return { token: data.session.access_token, userId: data.session.user.id }
}

export async function getMedicalDocumentUserId() {
  ensureConfigured()
  return (await getAccessToken()).userId
}

function encodeBase64(bytes: Uint8Array) {
  let binary = ''

  for (const byte of bytes) {
    binary += String.fromCharCode(byte)
  }

  if (typeof btoa === 'function') {
    return btoa(binary)
  }

  return Buffer.from(bytes).toString('base64')
}

async function fileToBase64(file: File) {
  return encodeBase64(new Uint8Array(await file.arrayBuffer()))
}

function toOcrError(payload: OcrErrorPayload, status: number) {
  const name = payload?.error?.name
  const message = payload?.error?.message

  if (typeof name === 'string' && typeof message === 'string') {
    return new MedicalDocumentOcrError(name as MedicalDocumentOcrErrorName, message, status)
  }

  return new MedicalDocumentOcrError('OCRInvalidResponseError', 'OCR boundary returned an invalid error payload.', status)
}

function toOcrText(payload: OcrSuccessPayload) {
  if (typeof payload?.text !== 'string') {
    throw new MedicalDocumentOcrError('OCRInvalidResponseError', 'OCR boundary returned an invalid success payload.')
  }

  const text = payload.text.trim()

  if (!text) {
    throw new MedicalDocumentOcrError('OCRInvalidResponseError', 'OCR boundary returned empty text.')
  }

  return text
}

export async function recognizeMedicalDocument(file: File, options: { signal?: AbortSignal; expectedUserId?: string } = {}) {
  ensureConfigured()
  validateFile(file)

  if (isBrowserOffline()) {
    throw new MedicalDocumentOcrError('OCRNetworkUnavailableError', 'Network connection is required for OCR.')
  }

  const session = await getAccessToken()
  if (options.expectedUserId && session.userId !== options.expectedUserId) {
    throw new MedicalDocumentOcrError('AuthError', 'Account changed before OCR.')
  }
  let filePayload: { dataBase64: string } | { pages: Array<{ dataBase64: string; mimeType: string }> }
  try {
    filePayload = file.type === 'application/pdf'
      ? { pages: await (await import('./pdf-report-images')).renderPdfReportImages(file) }
      : { dataBase64: await fileToBase64(file) }
  } catch {
    throw new MedicalDocumentOcrError('OCRInvalidRequestError', 'Medical document could not be read or its rendered pages exceed the upload limit.')
  }
  if ((await getAccessToken()).userId !== session.userId) {
    throw new MedicalDocumentOcrError('AuthError', 'Account changed during OCR preparation.')
  }
  const response = await fetch(buildUrl(), {
    body: JSON.stringify({
      ...filePayload,
      fileName: file.name,
      mimeType: file.type,
    }),
    headers: {
      Authorization: `Bearer ${session.token}`,
      'Content-Type': 'application/json',
    },
    method: 'POST',
    signal: options.signal,
  })

  let payload: unknown

  try {
    payload = await response.json()
  } catch {
    throw new MedicalDocumentOcrError('OCRInvalidResponseError', 'OCR boundary returned non-JSON content.', response.status)
  }

  if (!response.ok) {
    throw toOcrError(payload as OcrErrorPayload, response.status)
  }

  return {
    text: toOcrText(payload as OcrSuccessPayload),
  }
}

export function getMedicalDocumentOcrMessage(error: unknown, locale: Locale) {
  const name = error instanceof MedicalDocumentOcrError ? error.name : 'OCRUpstreamError'
  const messages: Record<MedicalDocumentOcrErrorName, Record<Locale, string>> = {
    AuthError: {
      en: 'Please sign in again before uploading a medical document.',
      zh: '请重新登录后再上传病历文件。',
    },
    ConfigurationError: {
      en: 'OCR is not configured yet. Please try again later.',
      zh: 'OCR 服务尚未配置，请稍后重试。',
    },
    OCRInvalidFileError: {
      en: 'Use JPEG, PNG, GIF, WebP, PDF or Word files up to 8 MB.',
      zh: '支持 JPEG、PNG、GIF、WebP 图片、PDF 或 Word 文件（最大 8 MB）。',
    },
    OCRInvalidRequestError: {
      en: 'The uploaded file could not be read. Please try another image or PDF.',
      zh: '文件无法读取或转换后超过 8 MB，请使用未加密的 PDF、减少页数或换一张图片。',
    },
    OCRInvalidResponseError: {
      en: 'No readable medical text was found. You can retry or type it manually.',
      zh: '未识别到可读病历文字，可重试或手动输入。',
    },
    OCRNetworkUnavailableError: {
      en: 'Network unavailable. Reconnect before uploading a medical document.',
      zh: '当前网络不可用，请联网后再上传病历文件。',
    },
    OCRTimeoutError: {
      en: 'OCR timed out. Please retry with a smaller file.',
      zh: 'OCR 超时，请换更小的文件重试。',
    },
    OCRRateLimitError: {
      en: 'OCR request limit reached. Please try again later.',
      zh: 'OCR 请求过于频繁或额度已用完，请稍后重试。',
    },
    OCRUpstreamError: {
      en: 'OCR failed. Please retry or type the text manually.',
      zh: 'OCR 识别失败，请重试或手动输入。',
    },
    DocumentIncompleteError: {
      en: 'Some document content could not be read. Export to PDF or upload the original report images.',
      zh: '文档中有未能读取的图片或内容，请导出为 PDF 或上传原报告图片。',
    },
  }

  return (messages[name] ?? messages.OCRUpstreamError)[locale]
}
