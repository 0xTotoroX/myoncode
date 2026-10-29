/**
 * [INPUT]: AnyDoc 0.2.4 的文档模型和内容检测 API。
 * [OUTPUT]: parseDocumentBytes、DocumentPlan 与可顺序补识别的图片片段。
 * [POS]: 本地文档解析纯逻辑；沿块引用保留图片位置，拒绝无法处理的资源，不请求外链。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import type { Block, Document, Format, Inline } from '@firecrawl/anydoc-wasm'

export type DocumentPart = { kind: 'text'; text: string } | { kind: 'image'; assetId: number }
export type DocumentImage = { id: number; mediaType: string; data: Uint8Array }
export type DocumentPlan = { parts: DocumentPart[]; images: DocumentImage[]; format: 'pdf' | 'doc' | 'docx' }
export type AnyDocApi = {
  formatFromBytes(bytes: Uint8Array): Format | undefined
  toDocument(bytes: Uint8Array): Document
  toMarkdownBytes(bytes: Uint8Array): string
}

export const MAX_DOCUMENT_BYTES = 8 * 1024 * 1024
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
export const MEDICAL_DOCUMENT_TYPES = [...IMAGE_TYPES, 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', '.doc', '.docx']

function incomplete() {
  return Object.assign(new Error('The document contains an image or object that cannot be processed.'), { code: 'incomplete' })
}

export function documentPlan(document: Document, format: 'doc' | 'docx'): DocumentPlan {
  const used = new Set<number>()
  const text = (value: string): DocumentPart[] => value ? [{ kind: 'text', text: value }] : []
  function inlines(items: Inline[]): DocumentPart[] {
    return items.flatMap((inline): DocumentPart[] => {
      switch (inline.kind) {
        case 'text': case 'math': return text(inline.text ?? '')
        case 'link': return inlines(inline.content ?? [])
        case 'lineBreak': return text('\n')
        case 'checkbox': return text(inline.checked ? '[x] ' : '[ ] ')
        case 'anchor': return []
        case 'noteRef': return text(`[${inline.noteId}]`)
        case 'image': {
          const id = inline.source?.assetId
          if (inline.source?.kind !== 'asset' || id === undefined || !document.assets.some(asset => asset.id === id)) throw incomplete()
          used.add(id)
          return [{ kind: 'image', assetId: id }]
        }
        default: throw incomplete()
      }
    })
  }
  function blocks(items: Block[]): DocumentPart[] {
    return items.flatMap((block): DocumentPart[] => {
      switch (block.kind) {
        case 'heading': return [...text('#'.repeat(Math.min(6, block.level || 1)) + ' '), ...inlines(block.content ?? []), ...text('\n\n')]
        case 'paragraph': return [...inlines(block.content ?? []), ...text('\n\n')]
        case 'codeBlock': case 'math': return text((block.text ?? '') + '\n\n')
        case 'rule': return text('\n---\n')
        case 'blockQuote': return blocks(block.blocks ?? [])
        case 'list': return (block.list?.items ?? []).flatMap((item, index) => [
          ...text(`${item.markerLabel ?? (block.list?.marker === 'bullet' ? '-' : `${(block.list?.start ?? 1) + index}.`)} `), ...blocks(item.blocks),
        ])
        case 'table': return (block.table?.grid ?? []).flatMap((row, index) => [
          ...text('| '),
          ...row.flatMap(slot => [
            ...blocks(slot.cell?.blocks ?? []).map(part => part.kind === 'text'
              ? { ...part, text: part.text.trim().replace(/\|/g, '\\|').replace(/\n+/g, '<br>') } : part),
            ...text(' | '),
          ]),
          ...text(index === 0 ? `\n| ${row.map(() => '---').join(' | ')} |\n` : '\n'),
        ]).concat(text('\n'))
        default: throw incomplete()
      }
    })
  }
  const parts = [...blocks(document.blocks), ...document.notes.flatMap(note => [...text(`\n[${note.id}]\n`), ...blocks(note.blocks)])]
  const images = document.assets.map(asset => {
    // 未引用资源可能属于未解析的对象，不能把无内容的 Markdown 当成完整成功。
    if (!used.has(asset.id) || !IMAGE_TYPES.includes(asset.mediaType) || !asset.data.length) throw incomplete()
    return { id: asset.id, mediaType: asset.mediaType, data: asset.data }
  })
  if (images.length > 600 || images.reduce((total, image) => total + image.data.length, 0) > MAX_DOCUMENT_BYTES) {
    throw Object.assign(new Error('Embedded images exceed the document limit.'), { code: 'resourceLimit' })
  }
  return { parts, images, format }
}

export function parseDocumentBytes(api: AnyDocApi, bytes: Uint8Array): DocumentPlan {
  if (bytes.length > MAX_DOCUMENT_BYTES) throw Object.assign(new Error('Document exceeds the size limit.'), { code: 'resourceLimit' })
  const format = api.formatFromBytes(bytes)
  if (format === 'pdf') return { format, parts: [{ kind: 'text', text: api.toMarkdownBytes(bytes) }], images: [] }
  if (format === 'doc' || format === 'docx') return documentPlan(api.toDocument(bytes), format)
  throw Object.assign(new Error('Unsupported document format.'), { code: 'unsupported' })
}

export function completeDocumentText(plan: DocumentPlan, recognized: ReadonlyMap<number, string>) {
  return plan.parts.map(part => {
    if (part.kind === 'text') return part.text
    const value = recognized.get(part.assetId)?.trim()
    if (!value) throw incomplete()
    return `\n${value}\n`
  }).join('').trim()
}
