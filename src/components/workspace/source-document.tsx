/**
 * [INPUT]: 当前操作的本地 File，可选识别文字；PDF.js 按需加载。
 * [OUTPUT]: SourceDocument，原图/PDF 分页缩放、Word 原件下载和识别文字的就地核对。
 * [POS]: 病历和化验审核共用；文件仅留内存，关闭/切换时释放 URL、画布与 PDF worker。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, FileText, Minus, Plus } from 'lucide-react'
import type { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask } from 'pdfjs-dist'
import { Button, Dialog } from '@/design-system'
import { useLocale } from '@/lib/locale'

function FilePreview({ file }: { file: File }) {
  const { locale } = useLocale()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [document, setDocument] = useState<{ file: File; pdf: PDFDocumentProxy } | null>(null)
  const imageRef = useRef<HTMLImageElement>(null)
  const [previousFile, setPreviousFile] = useState(file)
  const [pageNumber, setPageNumber] = useState(1)
  const [zoom, setZoom] = useState(1)
  const [error, setError] = useState(false)
  const [rendered, setRendered] = useState<{ file: File; page: number; zoom: number } | null>(null)
  const downloadRef = useRef<HTMLAnchorElement>(null)
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
  const isImage = /^image\//.test(file.type)
  const isWord = /\.docx?$/i.test(file.name) || /word/.test(file.type)
  const pdf = document?.file === file ? document.pdf : null

  if (previousFile !== file) { setPreviousFile(file); setError(false); setPageNumber(1); setZoom(1) }

  useEffect(() => {
    let disposed = false
    let task: PDFDocumentLoadingTask | undefined
    let url: string | undefined
    if (isWord) {
      url = URL.createObjectURL(file)
      if (downloadRef.current) downloadRef.current.href = url
    } else if (isImage) {
      url = URL.createObjectURL(file)
      if (imageRef.current) imageRef.current.src = url
    } else if (isPdf) {
      void (async () => {
        try {
          const { openPdfReport } = await import('@/lib/pdf-report-images')
          if (disposed) return
          task = await openPdfReport(file)
          if (disposed) { await task.destroy(); return }
          const pdf = await task.promise
          if (!disposed) setDocument({ file, pdf })
        } catch { if (!disposed) setError(true) }
      })()
    }
    return () => { disposed = true; if (url) URL.revokeObjectURL(url); if (task) void task.destroy().catch(() => undefined) }
  }, [file, isImage, isPdf, isWord])

  useEffect(() => {
    if (!pdf || !canvasRef.current) return
    let disposed = false
    let render: RenderTask | undefined
    const canvas = canvasRef.current
    void (async () => {
      try {
        const page = await pdf.getPage(pageNumber)
        if (disposed) return
        const natural = page.getViewport({ scale: 1 })
        const viewport = page.getViewport({ scale: Math.min(2, 1600 / Math.max(natural.width, natural.height)) })
        canvas.width = Math.ceil(viewport.width)
        canvas.height = Math.ceil(viewport.height)
        render = page.render({ canvas, viewport })
        await render.promise
        if (!disposed) { setRendered({ file, page: pageNumber, zoom }); page.cleanup() }
      } catch { if (!disposed) setError(true) }
    })()
    return () => { disposed = true; render?.cancel() }
  }, [file, pdf, pageNumber, zoom])

  if (isWord) return <a ref={downloadRef} className="inline-flex min-h-11 items-center text-[var(--accent)] underline" download={file.name}>{locale === 'zh' ? '下载 Word 原件核对' : 'Download the original Word document'}</a>
  if (!isImage && !isPdf) return null
  const ready = isImage ? rendered?.file === file : rendered?.file === file && rendered.page === pageNumber && rendered.zoom === zoom
  return <div className="source-viewer">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] p-2">
      <div className="flex items-center gap-1">
        {isPdf ? <><Button kind="ghost" className="pearl-icon-button" aria-label={locale === 'zh' ? '上一页' : 'Previous page'} isDisabled={!pdf || pageNumber <= 1} onPress={() => setPageNumber((n) => n - 1)} type="button"><ChevronLeft size={18} /></Button><span className="min-w-14 text-center text-sm tabular-nums" aria-live="polite">{pdf ? `${pageNumber} / ${pdf.numPages}` : '…'}</span><Button kind="ghost" className="pearl-icon-button" aria-label={locale === 'zh' ? '下一页' : 'Next page'} isDisabled={!pdf || pageNumber >= pdf.numPages} onPress={() => setPageNumber((n) => n + 1)} type="button"><ChevronRight size={18} /></Button></> : null}
      </div>
      <div className="flex items-center gap-1"><Button kind="ghost" className="pearl-icon-button" aria-label={locale === 'zh' ? '缩小原文' : 'Zoom out'} isDisabled={zoom <= 1} onPress={() => setZoom((n) => Math.max(1, n - .5))} type="button"><Minus size={18} /></Button><span className="min-w-10 text-center text-sm tabular-nums">{Math.round(zoom * 100)}%</span><Button kind="ghost" className="pearl-icon-button" aria-label={locale === 'zh' ? '放大原文' : 'Zoom in'} isDisabled={zoom >= 3} onPress={() => setZoom((n) => Math.min(3, n + .5))} type="button"><Plus size={18} /></Button></div>
    </div>
    {error ? <p className="p-4 text-sm text-[var(--danger)]" role="alert">{locale === 'zh' ? '原文件暂时无法预览，请对照手头的报告核对。识别文字仍可查看。' : 'The file cannot be previewed. Check your original report; recognized text is still available.'}</p> : !ready ? <p className="p-4 text-sm" role="status">{locale === 'zh' ? '正在打开原文…' : 'Opening document…'}</p> : null}
    <div className="max-h-[65dvh] overflow-auto overscroll-contain bg-white p-2" tabIndex={0} aria-label={locale === 'zh' ? '原文件预览' : 'Source preview'}>
      {isImage ? <img ref={imageRef} alt={file.name} onLoad={() => setRendered({ file, page: 1, zoom: 1 })} onError={() => setError(true)} style={{ width: `${zoom * 100}%`, maxWidth: 'none' }} /> : null}
      {isPdf ? <canvas aria-label={`${file.name} · ${pageNumber}`} ref={canvasRef} style={{ width: `${zoom * 100}%`, maxWidth: 'none', display: ready ? 'block' : 'none' }} /> : null}
    </div>
  </div>
}

export function SourceDocument({ file, text, initiallyOpen = false, inline = false }: { file?: File | null; text?: string | null; initiallyOpen?: boolean; inline?: boolean }) {
  const { locale } = useLocale()
  const [open, setOpen] = useState(initiallyOpen)
  if (!file && !text) return null
  if (inline) return <section className="review-source-content"><h2>{locale === 'zh' ? '原始资料' : 'Source'}</h2>{file && <><p className="review-source-filename">{file.name}</p><FilePreview file={file}/></>}{text && (file && /^(image\/|application\/pdf)/.test(file.type) ? <details><summary>{locale === 'zh' ? '识别文字' : 'Recognized text'}</summary><pre>{text}</pre></details> : <pre>{text}</pre>)}</section>
  return <details className="source-document" open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
    <summary className="flex min-h-12 cursor-pointer items-center gap-3 py-3 text-sm"><FileText aria-hidden="true" size={18} /><span className="min-w-0 flex-1 break-words">{locale === 'zh' ? '查看原文' : 'View source'}{file ? ` · ${file.name}` : ''}</span></summary>
    {open ? <div className="space-y-3 pb-4">{file ? <FilePreview file={file} /> : null}{text ? <details open={!file || !/^(image\/|application\/pdf)/.test(file.type)}><summary className="min-h-11 cursor-pointer py-3 text-sm">{locale === 'zh' ? '识别文字' : 'Recognized text'}</summary><pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-[var(--surface-content)] p-4 font-[var(--font-sans)] text-base leading-7">{text}</pre></details> : null}</div> : null}
  </details>
}


export function SourceDocumentDialog({ file, text }: { file?: File | null; text?: string | null }) {
  const { locale } = useLocale()
  if (!file && !text) return null
  return <Dialog title={locale === 'zh' ? '原始资料' : 'Original information'} className="source-dialog" trigger={<Button><FileText size={18} aria-hidden="true" />{locale === 'zh' ? '对照原文' : 'Compare source'}</Button>}><div className="mt-5 space-y-4">{file ? <><p className="break-words text-sm text-[var(--muted)]">{file.name}</p><FilePreview file={file} /></> : null}{text ? (file && /^(image\/|application\/pdf)/.test(file.type) ? <details><summary className="min-h-11 cursor-pointer py-3">{locale === 'zh' ? '识别文字' : 'Recognized text'}</summary><pre className="whitespace-pre-wrap break-words font-[var(--font-sans)] text-base leading-8">{text}</pre></details> : <pre className="whitespace-pre-wrap break-words font-[var(--font-sans)] text-base leading-8">{text}</pre>) : null}</div></Dialog>
}
