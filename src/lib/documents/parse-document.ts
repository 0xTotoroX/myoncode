/**
 * [INPUT]: 浏览器 File、可选 AbortSignal 和本地解析 Worker。
 * [OUTPUT]: parseDocument 返回 DocumentPlan，超时/取消/完成均释放 Worker。
 * [POS]: documents 的浏览器解析边界；按需加载 WASM，不阻塞页面，也不持久化文件。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import type { DocumentPlan } from './document-plan'

export async function parseDocument(file: File, signal?: AbortSignal): Promise<DocumentPlan> {
  const bytes = await file.arrayBuffer()
  signal?.throwIfAborted()
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./parser.worker.ts', import.meta.url), { type: 'module' })
    const finish = () => { clearTimeout(timeout); signal?.removeEventListener('abort', abort); worker.terminate() }
    const abort = () => { finish(); reject(new DOMException('Document parsing cancelled.', 'AbortError')) }
    const timeout = setTimeout(() => { finish(); reject(Object.assign(new Error('Document parsing timed out.'), { code: 'timeout' })) }, 30_000)
    signal?.addEventListener('abort', abort, { once: true })
    worker.onmessage = (event: MessageEvent<{ ok: boolean; plan: DocumentPlan; code: string }>) => {
      finish()
      if (event.data.ok) resolve(event.data.plan)
      else reject(Object.assign(new Error('Document could not be completely parsed.'), { code: event.data.code }))
    }
    worker.onerror = () => { finish(); reject(Object.assign(new Error('Document parser could not be loaded.'), { code: 'parserUnavailable' })) }
    worker.postMessage({ bytes, fileName: file.name }, [bytes])
  })
}
