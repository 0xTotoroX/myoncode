/**
 * [INPUT]: 本地解析 Worker、PDF.js 图片检查、现有账号绑定的 OCR client。
 * [OUTPUT]: readMedicalDocument 返回完整的待核对文字、处理路径与本次分段耗时。
 * [POS]: 病历/化验共用摄入入口；文字文档不调用 OCR，Word 图片按位置补识别，含图 PDF 整份 OCR。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { getMedicalDocumentUserId, MedicalDocumentOcrError, recognizeMedicalDocument } from '@/lib/medical-document-ocr'
import { completeDocumentText, DOCUMENT_EXTENSIONS, IMAGE_TYPES, MAX_DOCUMENT_BYTES, type DocumentPlan, type DocumentTable } from './document-plan'
import { parseDocument } from './parse-document'

export type DocumentTimings = { parseMs: number; inspectMs: number; ocrMs: number; totalMs: number; ocrRequests: number }
export type MedicalDocumentResult = { text: string; strategy: 'parse' | 'ocr' | 'parse+ocr'; timings: DocumentTimings; tables?: DocumentTable[] }

export async function readMedicalDocument(file: File, options: { signal?: AbortSignal } = {}): Promise<MedicalDocumentResult> {
  const start = performance.now()
  const timings: DocumentTimings = { parseMs: 0, inspectMs: 0, ocrMs: 0, totalMs: 0, ocrRequests: 0 }
  const image = IMAGE_TYPES.includes(file.type)
  const pdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
  const document = DOCUMENT_EXTENSIONS.includes(file.name.split('.').pop()?.toLowerCase() ?? '') || ['application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(file.type)
  if ((!image && !pdf && !document) || !file.size || file.size > MAX_DOCUMENT_BYTES) {
    throw new MedicalDocumentOcrError('OCRInvalidFileError', 'Unsupported or oversized document.')
  }
  const userId = await getMedicalDocumentUserId()
  const checkAccount = async () => {
    options.signal?.throwIfAborted()
    if (await getMedicalDocumentUserId() !== userId) throw new MedicalDocumentOcrError('AuthError', 'Account changed during document processing.')
  }
  const ocr = async (input: File) => {
    await checkAccount()
    const began = performance.now()
    timings.ocrRequests += 1
    const result = await recognizeMedicalDocument(input, { ...options, expectedUserId: userId })
    timings.ocrMs += performance.now() - began
    return result.text
  }
  const finish = async (text: string, strategy: MedicalDocumentResult['strategy']) => {
    await checkAccount()
    if (!text.trim()) throw new MedicalDocumentOcrError('OCRInvalidResponseError', 'No readable document content.')
    timings.totalMs = performance.now() - start
    return { text: text.trim(), strategy, timings }
  }
  if (image) return finish(await ocr(file), 'ocr')
  if (pdf) {
    const began = performance.now()
    let needsOcr: boolean
    try { needsOcr = await (await import('@/lib/pdf-report-images')).pdfReportNeedsOcr(file) }
    catch { throw new MedicalDocumentOcrError('OCRInvalidRequestError', 'PDF could not be inspected.') }
    timings.inspectMs = performance.now() - began
    if (needsOcr) return finish(await ocr(file.type === 'application/pdf' ? file : new File([file], file.name, { type: 'application/pdf' })), 'ocr')
  }
  let plan: DocumentPlan
  const began = performance.now()
  try { plan = await parseDocument(file, options.signal) }
  catch (error) {
    timings.parseMs = performance.now() - began
    const code = (error as { code?: string }).code
    if (pdf && code === 'needsOcr') return finish(await ocr(new File([file], file.name, { type: 'application/pdf' })), 'ocr')
    if ((error as Error).name === 'AbortError') throw error
    throw new MedicalDocumentOcrError(code === 'timeout' ? 'OCRTimeoutError' : code === 'incomplete' ? 'DocumentIncompleteError' : 'OCRInvalidRequestError', 'Document parsing failed.')
  }
  timings.parseMs = performance.now() - began
  // 文件后缀不可让实际 PDF 绕过图片检查，避免把改名 PDF 的图片静默遗漏。
  if (plan.format === 'pdf' && !pdf) throw new MedicalDocumentOcrError('OCRInvalidFileError', 'PDF content requires a PDF file name or media type.')
  await checkAccount()
  const recognized = new Map<number, string>()
  const byDigest = new Map<string, string>()
  for (const asset of plan.images) {
    const bytes = new Uint8Array(asset.data)
    const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))).map(byte => byte.toString(16).padStart(2, '0')).join('')
    let text = byDigest.get(digest)
    if (!text) {
      text = await ocr(new File([bytes], `${file.name}.image-${asset.id}`, { type: asset.mediaType }))
      byDigest.set(digest, text)
    }
    recognized.set(asset.id, text)
  }
  return { ...await finish(completeDocumentText(plan, recognized), plan.images.length ? 'parse+ocr' : 'parse'), tables: plan.tables }
}
