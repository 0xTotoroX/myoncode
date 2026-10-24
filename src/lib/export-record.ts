/**
 * [INPUT]: 依赖 brand 下载前缀、html2canvas-pro 捕获正式病历 DOM，依赖 jsPDF 生成 A4 portrait PDF，依赖浏览器 Blob / URL 下载能力。
 * [OUTPUT]: 对外提供 exportElementAsPdf 与 exportElementAsPng，生成有安全边距的白色文档，按正文块和文字行分页压缩 PDF，并省略纯空白尾页。
 * [POS]: lib 的跨页面导出边界；复用病历 DOM，等待副本外部样式和字体后再隔离布局、分页；加载失败不下载无样式文件。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { brand } from '@/lib/brand'
import html2canvas from 'html2canvas-pro'
import { defaultAccentHex, deriveAccentStops } from '@/lib/accent'
import { jsPDF } from 'jspdf'

const EXPORT_BACKGROUND_COLOR = '#ffffff'
const EXPORT_WIDTH = 960
const EXPORT_SCALE = 2
const PDF_MARGIN = 10
type ProtectedRegion = { top: number; bottom: number }
function getExportFileBase() {
  const date = new Date().toISOString().slice(0, 10)
  return `${brand.slug}-${date}`
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}

function prepareRecordExportClone(cloneDocument: Document, cloneRoot: HTMLElement) {
  const root = cloneDocument.documentElement
  root.classList.remove('dark')
  root.dataset.theme = 'light'
  root.style.colorScheme = 'light'
  const accent = deriveAccentStops(root.dataset.accent ?? defaultAccentHex, 'light')
  const colors = {
    '--accent': accent.text,
    '--accent-soft': accent.soft,
    '--clinical-warning': accent.warning,
    '--clinical-success': accent.success,
    '--danger': accent.critical,
    '--clinical-low': accent.low,
  }
  for (const [property, value] of Object.entries(colors)) root.style.setProperty(property, value)
  // The app shell owns scroll and responsive widths; the export owns a standalone document.
  cloneDocument.body.replaceChildren(cloneRoot)
  cloneDocument.body.style.cssText = `margin: 0; width: ${EXPORT_WIDTH}px; min-width: 0; background: white;`
  cloneRoot.style.cssText = `box-sizing: border-box; width: ${EXPORT_WIDTH}px; max-width: none; margin: 0; padding: 40px; background: white; color: var(--text);`
  cloneRoot.setAttribute('data-firefly-export-snapshot', 'true')
  for (const node of [cloneRoot, ...cloneRoot.querySelectorAll<HTMLElement>('*')]) {
    node.style.animation = 'none'
    node.style.transition = 'none'
  }
}

async function waitForExportStyles(cloneDocument: Document) {
  // The iframe can report "complete" before the cloned, lazy-loaded CSS links finish.
  // Keep same-origin external styles under the existing CSP; fail instead of exporting unstyled text.
  await Promise.all([...cloneDocument.querySelectorAll<HTMLLinkElement>('link[rel~="stylesheet"]')]
    .filter(link => !link.disabled && !link.sheet)
    .map(link => new Promise<void>((resolve, reject) => {
      const finish = (error?: Error) => {
        clearTimeout(timeout)
        link.removeEventListener('load', loaded)
        link.removeEventListener('error', failed)
        if (error) reject(error)
        else resolve()
      }
      const loaded = () => finish()
      const failed = () => finish(new Error('Unable to load export stylesheet.'))
      const timeout = setTimeout(failed, 10_000)
      link.addEventListener('load', loaded, { once: true })
      link.addEventListener('error', failed, { once: true })
      if (link.sheet) finish()
    })))
}

function getTextLineRects(cloneDocument: Document, element: Element): DOMRect[] {
  const rects: DOMRect[] = []
  const walker = cloneDocument.createTreeWalker(element, NodeFilter.SHOW_TEXT)
  const range = cloneDocument.createRange()
  while (walker.nextNode()) {
    if (!walker.currentNode.textContent?.trim()) continue
    range.selectNodeContents(walker.currentNode)
    for (const rect of range.getClientRects()) if (rect.height > 0) rects.push(rect)
  }
  return rects
}

function collectProtectedRegions(cloneDocument: Document, cloneRoot: HTMLElement): ProtectedRegion[] {
  const offset = cloneRoot.getBoundingClientRect().top
  const regions: ProtectedRegion[] = []
  const add = (rect: DOMRect, padding = 0) => {
    if (rect.height > 0) regions.push({ top: Math.max(0, rect.top - offset - padding), bottom: rect.bottom - offset + padding })
  }
  // Adjacent blocks share a valid cut boundary; padding would accidentally join them all.
  for (const node of cloneRoot.querySelectorAll('[data-export-block], header, tr, p, li, h1, h2, h3, h4, h5')) add(node.getBoundingClientRect())
  for (const heading of cloneRoot.querySelectorAll('h1, h2, h3, h4, h5')) {
    const following = heading.nextElementSibling
    const firstLine = following ? getTextLineRects(cloneDocument, following)[0] : undefined
    if (!firstLine) continue
    const top = heading.getBoundingClientRect().top - offset
    regions.push({ top: Math.max(0, top), bottom: firstLine.bottom - offset + 2 })
  }
  // A paragraph may exceed one page. Its individual browser-measured lines remain indivisible.
  for (const rect of getTextLineRects(cloneDocument, cloneRoot)) add(rect, 2)
  return regions
}

async function renderRecordCanvas(element: HTMLElement) {
  let regions: ProtectedRegion[] = []
  const canvas = await html2canvas(element, {
    backgroundColor: EXPORT_BACKGROUND_COLOR,
    onclone: async (cloneDocument, cloneRoot) => {
      try {
        await waitForExportStyles(cloneDocument)
        prepareRecordExportClone(cloneDocument, cloneRoot)
        if (cloneDocument.fonts?.ready) await cloneDocument.fonts.ready
        regions = collectProtectedRegions(cloneDocument, cloneRoot)
      } catch (error) {
        cloneDocument.defaultView?.frameElement?.remove()
        throw error
      }
    },
    scale: EXPORT_SCALE,
    scrollX: 0,
    scrollY: 0,
    useCORS: true,
    windowWidth: EXPORT_WIDTH,
  })
  return { canvas, regions }
}

export async function exportElementAsPng(element: HTMLElement, isCurrent: () => boolean = () => true) {
  if (!isCurrent()) return
  const { canvas } = await renderRecordCanvas(element)
  if (!isCurrent()) return
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/png')
  })

  if (!isCurrent()) return
  if (!blob) {
    throw new Error('Failed to create PNG blob.')
  }

  downloadBlob(blob, `${getExportFileBase()}.png`)
}

function getCanvasContentBottom(canvas: HTMLCanvasElement): number {
  const context = canvas.getContext('2d')
  if (!context) return canvas.height
  try {
    // Read small strips from the bottom; even a faint visible pixel must keep its page.
    for (let bottom = canvas.height; bottom > 0;) {
      const top = Math.max(0, bottom - 64)
      const { data } = context.getImageData(0, top, canvas.width, bottom - top)
      for (let offset = data.length - 4; offset >= 0; offset -= 4) {
        if (data[offset + 3] > 0 && (data[offset] < 255 || data[offset + 1] < 255 || data[offset + 2] < 255)) {
          return top + Math.floor(offset / 4 / canvas.width) + 1
        }
      }
      bottom = top
    }
    return 0
  } catch {
    // If pixel reads are unavailable, keep the original canvas rather than risk losing content.
    return canvas.height
  }
}

export async function exportElementAsPdf(element: HTMLElement, isCurrent: () => boolean = () => true) {
  if (!isCurrent()) return
  const { canvas, regions } = await renderRecordCanvas(element)
  if (!isCurrent()) return
  const contentBottom = getCanvasContentBottom(canvas)
  const pdf = new jsPDF({ compress: true, format: 'a4', orientation: 'portrait', unit: 'mm' })
  const pageWidth = pdf.internal.pageSize.getWidth() - PDF_MARGIN * 2
  const pageHeight = pdf.internal.pageSize.getHeight() - PDF_MARGIN * 2
  const maxSliceHeight = Math.floor(canvas.width * pageHeight / pageWidth)
  const protectedPixels = regions.map(({ top, bottom }) => ({ top: Math.floor(top * EXPORT_SCALE), bottom: Math.ceil(bottom * EXPORT_SCALE) }))
  const pageCanvas = document.createElement('canvas')
  const context = pageCanvas.getContext('2d')
  if (!context) throw new Error('Failed to create PDF canvas.')
  pageCanvas.width = canvas.width

  // Keep existing slice boundaries and margins; only omit pages beyond the last painted pixel.
  for (let start = 0; start < contentBottom;) {
    let end = Math.min(start + maxSliceHeight, canvas.height)
    if (end < canvas.height) {
      let overlapping: ProtectedRegion | undefined
      while ((overlapping = protectedPixels.find((region) => region.top > start && region.top < end && region.bottom > end && region.bottom - region.top <= maxSliceHeight))) end = overlapping.top
    }
    pageCanvas.height = end - start
    context.fillStyle = EXPORT_BACKGROUND_COLOR
    context.fillRect(0, 0, pageCanvas.width, pageCanvas.height)
    context.drawImage(canvas, 0, start, canvas.width, pageCanvas.height, 0, 0, canvas.width, pageCanvas.height)
    if (start > 0) pdf.addPage()
    pdf.addImage(pageCanvas.toDataURL('image/jpeg', 0.94), 'JPEG', PDF_MARGIN, PDF_MARGIN, pageWidth, pageCanvas.height * pageWidth / canvas.width, undefined, 'FAST')
    start = end
  }

  if (isCurrent()) pdf.save(`${getExportFileBase()}.pdf`)
}
