import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import init, * as anydoc from '@firecrawl/anydoc-wasm'
import { completeDocumentText, decodeDocumentText, parseDocumentBytes } from './document-plan'
const bytes = (text: string) => new TextEncoder().encode(text)
beforeAll(async () => { await init({ module_or_path: readFileSync(new URL('../../../node_modules/@firecrawl/anydoc-wasm/anydoc_wasm_bg.wasm', import.meta.url)) }) })
describe('actual local file formats', () => {
  it('reads Unicode Markdown without rendering or fetching links', () => {
    const source = '\uFEFF# 随访\r\n2026-09-01：结节1.2mm，未增大。\r\n![[report.pdf]]'
    const plan = parseDocumentBytes(anydoc, bytes(source), 'notes.md')
    expect(plan.format).toBe('text')
    expect(completeDocumentText(plan, new Map())).toContain('结节1.2mm')
    expect(plan.images).toEqual([])
    expect(decodeDocumentText(new Uint8Array([255,254,65,0]))).toBe('A')
  })
  it('reads quoted CSV with embedded commas, newlines and escaped quotes', () => {
    const plan = parseDocumentBytes(anydoc, bytes('\uFEFF检查时间,检查项目,所见\r\n2026-09-01,CT,"1.2mm, stable\n""no new lesion"""'), 'visits.csv')
    expect(plan.tables?.[0].rows).toEqual([['检查时间','检查项目','所见'],['2026-09-01','CT','1.2mm, stable\n"no new lesion"']])
  })
  it('reads every XLSX sheet and keeps visible link labels without link targets', () => {
    const plan = parseDocumentBytes(anydoc, readFileSync(new URL('./fixtures/follow-up-synthetic.xlsx', import.meta.url)), 'visits.xlsx')
    expect(plan.tables?.map(table => table.title)).toEqual(['影像随访','其他检查'])
    expect(plan.tables?.[0].rows[1]).toContain('结节1.2mm，未增大。')
    expect(completeDocumentText(plan, new Map())).toContain('报告一')
    expect(JSON.stringify(plan)).not.toContain('https://')
  })
  it('preserves TSV empty cells and rejects unterminated CSV fields', () => {
    expect(parseDocumentBytes(anydoc, bytes('日期\t项目\t结论\n2026-09-01\tCT\t'), 'report.tsv').tables?.[0].rows[1]).toEqual(['2026-09-01','CT',''])
    expect(() => parseDocumentBytes(anydoc, bytes('date,exam\n"2026-09-01,CT'), 'report.csv')).toThrow('未闭合')
    expect(decodeDocumentText(new Uint8Array([0xd6,0xd0,0xce,0xc4]))).toBe('中文')
  })
  it('rejects binary data renamed as Markdown or CSV and malformed workbooks', () => {
    const workbook = readFileSync(new URL('./fixtures/follow-up-synthetic.xlsx', import.meta.url))
    expect(() => parseDocumentBytes(anydoc, workbook, 'renamed.md')).toThrow()
    expect(() => parseDocumentBytes(anydoc, workbook, 'renamed.csv')).toThrow()
    expect(() => parseDocumentBytes(anydoc, bytes('%PDF-1.7'), 'renamed.md')).toThrow()
    expect(() => parseDocumentBytes(anydoc, bytes('invalid'), 'broken.xlsx')).toThrow()
  })
})
