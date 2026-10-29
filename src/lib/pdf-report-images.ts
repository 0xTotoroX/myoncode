/**
 * [INPUT]: PDF.js、同源 worker/字体资源与用户选择的 PDF File。
 * [OUTPUT]: openPdfReport、pdfReportNeedsOcr 与按页排序的 renderPdfReportImages。
 * [POS]: src/lib 的浏览器 PDF 转图边界；逐页释放画布，限制整份报告的图像载荷，不持久化文档。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部，并核对所属 AGENTS.md。
 */
import { getDocument, GlobalWorkerOptions, OPS } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

GlobalWorkerOptions.workerSrc = workerUrl
const MAX_BASE64_LENGTH = Math.ceil((8 * 1024 * 1024 * 4) / 3)
const IMAGE_OPERATORS = new Set([OPS.paintImageXObject, OPS.paintInlineImageXObject,
  OPS.paintImageMaskXObject, OPS.paintImageMaskXObjectGroup, OPS.paintImageMaskXObjectRepeat,
  OPS.paintImageXObjectRepeat, OPS.paintInlineImageXObjectGroup, OPS.paintSolidColorImageMask])

export async function pdfReportNeedsOcr(file: File) {
  const task = await openPdfReport(file)
  try {
    const pdf = await task.promise
    if (pdf.numPages > 600) throw new Error('Too many PDF pages.')
    for (let number = 1; number <= pdf.numPages; number += 1) {
      const page = await pdf.getPage(number)
      try {
        const operators = await page.getOperatorList()
        // 同页的少量报告截图也需要 OCR；不能以图片面积或已有文字数量排除。
        if (operators.fnArray.some(operator => IMAGE_OPERATORS.has(operator))) return true
        const content = await page.getTextContent()
        if (!content.items.some(item => 'str' in item && item.str.trim())) return true
      } finally { page.cleanup() }
    }
    return false
  } finally { await task.destroy() }
}

export async function openPdfReport(file: File) {
  const assetUrl = `${import.meta.env.BASE_URL}assets/pdfjs/`
  return getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    cMapUrl: `${assetUrl}cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `${assetUrl}standard_fonts/`,
    useWasm: false,
    wasmUrl: `${assetUrl}wasm/`,
    disableFontFace: true,
  })
}

export async function renderPdfReportImages(file: File) {
  const task = await openPdfReport(file)
  const pages: Array<{ dataBase64: string; mimeType: string }> = []
  let totalLength = 0
  try {
    const pdf = await task.promise
    if (pdf.numPages > 600) throw new Error('Too many PDF pages.')
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber)
      const natural = page.getViewport({ scale: 1 })
      const viewport = page.getViewport({ scale: Math.min(2, 2000 / Math.max(natural.width, natural.height)) })
      const canvas = document.createElement('canvas')
      canvas.width = Math.ceil(viewport.width)
      canvas.height = Math.ceil(viewport.height)
      try {
        await page.render({ canvas, viewport }).promise
        const dataBase64 = canvas.toDataURL('image/jpeg', 0.9).split(',')[1]
        if (!dataBase64) throw new Error('PDF page could not be rendered.')
        totalLength += dataBase64.length
        if (totalLength > MAX_BASE64_LENGTH) throw new Error('Rendered PDF exceeds the upload limit.')
        pages.push({ dataBase64, mimeType: 'image/jpeg' })
      } finally {
        canvas.width = canvas.height = 0
        page.cleanup()
      }
    }
    return pages
  } finally {
    await task.destroy()
  }
}
