/**
 * [INPUT]: 已解码的 CSV 文本。
 * [OUTPUT]: 保留引号内换行/逗号和空单元格的二维值。
 * [POS]: 本地表格读取，不执行公式，不访问地址；拒绝不完整的引号。
 * [PROTOCOL]: 变更时同步 documents/AGENTS.md。
 */
export function csvRows(text: string, separator = ',') {
  const rows: string[][] = []
  let row: string[] = [], cell = '', quoted = false, closed = false
  const cellDone = () => { row.push(cell); cell = ''; closed = false }
  for (let index = 0; index < text.length; index++) {
    const char = text[index]
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') { cell += '"'; index++ }
      else if (char === '"') { quoted = false; closed = true }
      else cell += char
    } else if (char === separator) cellDone()
    else if (char === '\n') { cellDone(); rows.push(row); row = [] }
    else if (char === '"' && !cell && !closed) quoted = true
    else if (closed && /[ \t]/.test(char)) continue
    else if (closed || char === '"') throw new Error('CSV 的引号格式不完整，请检查原文件。')
    else cell += char
  }
  if (quoted) throw new Error('CSV 的引号未闭合，请检查原文件。')
  if (cell || closed || row.length) { cellDone(); rows.push(row) }
  return rows
}
