/**
 * [INPUT]: Owner-scoped PostgREST queries ordered by an immutable UUID primary key.
 * [OUTPUT]: Complete rows or a read error, and UTC creation ordering for paged histories.
 * [POS]: Shared by account export and patient history readers.
 */
type PageError = { message: string; code?: string }
export type IdPageQuery = PromiseLike<{ data: unknown; error: PageError | null; count?: number | null }> & {
  gt(column: 'id', value: string): IdPageQuery
  limit(count: number): IdPageQuery
  order(column: 'id', options: { ascending: true }): IdPageQuery
}
type Result<Row> = { data: Row[]; error: null } | { data: null; error: PageError }

// PostgREST returns UTC timestamps with optional fractional seconds. Use ordinal comparison
// so a whole second precedes its fractions, including differences smaller than a millisecond.
export function newestCreationFirst(left: { created_at: string | null }, right: { created_at: string | null }) {
  const a = left.created_at ?? ''
  const b = right.created_at ?? ''
  if (a === b) return 0
  return a > b ? -1 : 1
}

export async function readRowsById<Row extends { id?: unknown }>(
  makeQuery: (firstPage: boolean) => IdPageQuery,
  checkIdentity?: () => void,
): Promise<Result<Row>> {
  const rows: Row[] = []
  let cursor: string | undefined
  while (true) {
    checkIdentity?.()
    let query = makeQuery(cursor === undefined).order('id', { ascending: true }).limit(500)
    if (cursor !== undefined) query = query.gt('id', cursor)
    const { data, error, count } = await query
    checkIdentity?.()
    if (error) return { data: null, error }
    if (!Array.isArray(data)) return { data: null, error: { message: 'Invalid list response.' } }
    if (!data.length) return { data: rows, error: null }
    const lastId = data[data.length - 1].id
    if (typeof lastId !== 'string' || (cursor !== undefined && lastId <= cursor)) {
      return { data: null, error: { message: 'List pagination did not advance.' } }
    }
    // Each caller specifies the row type for its selected columns; PostgREST projections may be dynamic.
    rows.push(...data as Row[])
    // An exact first-page count avoids a second request for small histories.
    // A short response alone can be a server cap, even below our requested limit.
    if (cursor === undefined && count === data.length) return { data: rows, error: null }
    cursor = lastId
  }
}
