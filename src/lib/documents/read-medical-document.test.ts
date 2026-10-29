import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MedicalDocumentOcrError } from '@/lib/medical-document-ocr'
import { readMedicalDocument } from './read-medical-document'
import type { DocumentPlan } from './document-plan'

const mocks = vi.hoisted(() => ({ account: vi.fn(), parse: vi.fn(), inspect: vi.fn(), ocr: vi.fn() }))
vi.mock('@/lib/medical-document-ocr', () => ({
  getMedicalDocumentUserId: mocks.account, recognizeMedicalDocument: mocks.ocr,
  MedicalDocumentOcrError: class extends Error { constructor(name: string, message: string) { super(message); this.name = name } },
}))
vi.mock('./parse-document', () => ({ parseDocument: mocks.parse }))
vi.mock('@/lib/pdf-report-images', () => ({ pdfReportNeedsOcr: mocks.inspect }))
const file = (name: string, type = '') => new File(['synthetic'], name, { type })
const plain: DocumentPlan = { format: 'docx', parts: [{ kind: 'text', text: '报告日期：2026-10-28\n白细胞 3.20' }], images: [] }

describe('medical document routing', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mocks.account.mockResolvedValue('account-a')
    mocks.parse.mockResolvedValue(plain)
    mocks.inspect.mockResolvedValue(false)
    mocks.ocr.mockResolvedValue({ text: 'TSH：0.035 mIU/L' })
  })

  it.each(['report.doc', 'report.docx', 'report.pdf'])('reads %s without OCR when it is pure text', async name => {
    expect(await readMedicalDocument(file(name))).toMatchObject({ text: plain.parts[0].kind === 'text' ? plain.parts[0].text : '', strategy: 'parse', timings: { ocrRequests: 0 } })
    expect(mocks.ocr).not.toHaveBeenCalled()
  })

  it('routes a same-page report image PDF directly to full-page OCR', async () => {
    mocks.inspect.mockResolvedValue(true)
    expect(await readMedicalDocument(file('mixed.pdf'))).toMatchObject({ strategy: 'ocr', timings: { ocrRequests: 1 } })
    expect(mocks.parse).not.toHaveBeenCalled()
    expect(mocks.ocr.mock.calls[0][0].type).toBe('application/pdf')
  })

  it('falls back when AnyDoc also identifies a textless PDF', async () => {
    mocks.parse.mockRejectedValue(Object.assign(new Error('needs OCR'), { code: 'needsOcr' }))
    expect(await readMedicalDocument(file('scan.pdf'))).toMatchObject({ strategy: 'ocr' })
  })

  it('supplements Word images and deduplicates repeated image bytes', async () => {
    mocks.parse.mockResolvedValue({ ...plain, parts: [...plain.parts, { kind: 'image', assetId: 0 }, { kind: 'image', assetId: 1 }], images: [0, 1].map(id => ({ id, data: new Uint8Array([1, 2]), mediaType: 'image/png' })) })
    const result = await readMedicalDocument(file('images.docx'))
    expect(result).toMatchObject({ strategy: 'parse+ocr', timings: { ocrRequests: 1 } })
    expect(result.text.match(/TSH：0.035/g)).toHaveLength(2)
    expect(mocks.ocr).toHaveBeenCalledWith(expect.any(File), expect.objectContaining({ expectedUserId: 'account-a' }))
  })

  it('rejects the whole import if any embedded image fails', async () => {
    mocks.parse.mockResolvedValue({ ...plain, parts: [...plain.parts, { kind: 'image', assetId: 0 }], images: [{ id: 0, data: new Uint8Array([1]), mediaType: 'image/png' }] })
    mocks.ocr.mockRejectedValue(new MedicalDocumentOcrError('OCRUpstreamError', 'failed'))
    await expect(readMedicalDocument(file('images.docx'))).rejects.toMatchObject({ name: 'OCRUpstreamError' })
  })

  it('rejects account changes after local parsing before any image upload', async () => {
    mocks.account.mockResolvedValueOnce('account-a').mockResolvedValue('account-b')
    await expect(readMedicalDocument(file('report.docx'))).rejects.toMatchObject({ name: 'AuthError' })
    expect(mocks.ocr).not.toHaveBeenCalled()
  })

  it('preserves parse failures and never returns a partial document', async () => {
    mocks.parse.mockRejectedValue(Object.assign(new Error('missing image'), { code: 'incomplete' }))
    await expect(readMedicalDocument(file('report.docx'))).rejects.toMatchObject({ name: 'DocumentIncompleteError' })
    expect(mocks.ocr).not.toHaveBeenCalled()
  })

  it('does not parse standalone images', async () => {
    expect(await readMedicalDocument(file('report.png', 'image/png'))).toMatchObject({ strategy: 'ocr' })
    expect(mocks.parse).not.toHaveBeenCalled()
  })

  it('rejects a renamed PDF instead of skipping its image inspection', async () => {
    mocks.parse.mockResolvedValue({ ...plain, format: 'pdf' })
    await expect(readMedicalDocument(file('renamed.docx'))).rejects.toMatchObject({ name: 'OCRInvalidFileError' })
    expect(mocks.ocr).not.toHaveBeenCalled()
  })
})
