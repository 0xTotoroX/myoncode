import { describe, expect, it } from 'vitest'
import type { Document, Inline } from '@firecrawl/anydoc-wasm'
import { completeDocumentText, documentPlan } from './document-plan'

const text = (value: string): Inline => ({ kind: 'text', text: value })
const image = (id: number): Inline => ({ kind: 'image', source: { kind: 'asset', assetId: id } })
function source(): Document {
  return {
    blocks: [{ kind: 'paragraph', content: [text('前文\n'), image(2), text('\n后文\n'), image(1)] }], notes: [],
    assets: [{ id: 1, mediaType: 'image/png', originPart: 'first.png', data: new Uint8Array([1]) }, { id: 2, mediaType: 'image/png', originPart: 'second.png', data: new Uint8Array([2]) }],
  }
}

describe('document completeness', () => {
  it('places OCR text at block references, not asset-array order', () => {
    const plan = documentPlan(source(), 'docx')
    const output = completeDocumentText(plan, new Map([[1, 'FT4：23.70 pmol/L'], [2, 'TSH：0.035 mIU/L']]))
    expect(output).toMatch(/前文\s+TSH：0.035 mIU\/L\s+后文\s+FT4：23.70 pmol\/L/)
    expect(() => completeDocumentText(plan, new Map([[1, 'FT4：23.70']]))).toThrow()
  })

  it.each(['external', 'unavailable'] as const)('rejects %s image sources without fetching or silently dropping them', kind => {
    const doc = source()
    doc.blocks[0].content![1] = { kind: 'image', source: { kind, url: 'https://example.invalid/report.png' } }
    expect(() => documentPlan(doc, 'docx')).toThrow()
  })

  it('rejects unreadable, missing and unreferenced assets', () => {
    const doc = source()
    doc.assets[0].mediaType = 'image/x-emf'
    expect(() => documentPlan(doc, 'doc')).toThrow()
    doc.assets = []
    expect(() => documentPlan(doc, 'docx')).toThrow()
    const orphan = source(); orphan.blocks = []
    expect(() => documentPlan(orphan, 'docx')).toThrow()
  })

  it('keeps clinical symbols and table cells together', () => {
    const rows = [['项目', '结果', '单位', '参考范围'], ['NEUT', '1.05', '10⁹/L', '1.8-6.3'], ['CEA', '<0.10', 'ng/mL', '≤3.0']]
    const doc: Document = { assets: [], notes: [], blocks: [{ kind: 'table', table: { kind: 'data', headerRows: 1, grid: rows.map(row => row.map(value => ({ kind: 'origin', cell: { colSpan: 1, rowSpan: 1, blocks: [{ kind: 'paragraph', content: [text(value)] }] } }))) } }] }
    expect(completeDocumentText(documentPlan(doc, 'docx'), new Map())).toContain('| NEUT | 1.05 | 10⁹/L | 1.8-6.3 |')
    expect(completeDocumentText(documentPlan(doc, 'docx'), new Map())).toContain('| CEA | <0.10 | ng/mL | ≤3.0 |')
  })
})
