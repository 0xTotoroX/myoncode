/**
 * [INPUT]: 同源 AnyDoc WASM 与单次 ArrayBuffer 任务。
 * [OUTPUT]: 文档文字/表格/图片计划或有类型的解析失败。
 * [POS]: 隔离同步解析的 Worker；主线程超时/取消后终止，不接触账号或网络 OCR。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import init, * as anydoc from '@firecrawl/anydoc-wasm'
import wasmUrl from '@firecrawl/anydoc-wasm/anydoc_wasm_bg.wasm?url'
import { parseDocumentBytes } from './document-plan'

self.onmessage = async (event: MessageEvent<{ bytes: ArrayBuffer; fileName: string }>) => {
  try {
    await init({ module_or_path: wasmUrl })
    const plan = parseDocumentBytes(anydoc, new Uint8Array(event.data.bytes), event.data.fileName)
    self.postMessage({ ok: true, plan })
  } catch (error) {
    self.postMessage({ ok: false, code: (error as { code?: string }).code ?? 'malformed' })
  }
}
