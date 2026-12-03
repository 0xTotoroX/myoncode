import { createClient } from '@supabase/supabase-js'
import { describe, expect, it, vi } from 'vitest'
import { loadFollowUpVisits } from './follow-up-storage'

const { getSupabaseClient } = vi.hoisted(() => ({ getSupabaseClient: vi.fn() }))
vi.mock('@/lib/supabase', () => ({ hasSupabaseEnv: true, getSupabaseClient }))

function history(serverLimit: number, failPage?: number) {
  const rows = ['a', 'b', 'c', 'd', 'e'].map((id, index) => ({
    id, patient_id: 'patient', visited_on: index % 2 ? '2026-01-01' : '2026-01-02',
    created_at: index < 3 ? '2026-01-01T10:00:00.123456+00:00' : '2026-01-02T10:00:00.123456+00:00',
  }))
  const requests: URLSearchParams[] = []
  const counts: boolean[] = []
  getSupabaseClient.mockReturnValue(createClient('https://history.example.test', 'synthetic-key', {
    accessToken: async () => 'synthetic-token',
    global: { fetch: async (input, init) => {
      const params = new URL(String(input)).searchParams
      requests.push(params)
      const exact = new Headers(init?.headers).get('prefer')?.includes('count=exact') ?? false
      counts.push(exact)
      if (requests.length === failPage) return Response.json({ message: 'second page unavailable' }, { status: 403 })
      expect(params.get('patient_id')).toBe('eq.patient')
      const ordered = [...rows].sort((a, b) => {
        for (const field of (params.get('order') ?? '').split(',')) {
          const [key] = field.split('.')
          const comparison = String(b[key as keyof typeof b]).localeCompare(String(a[key as keyof typeof a]))
          if (comparison) return comparison
        }
        return 0
      })
      const filter = params.get('or')
      const cursor = ordered.find(row => filter === `(created_at.lt.${row.created_at},and(created_at.eq.${row.created_at},id.lt.${row.id}))`)
      if (filter) expect(cursor).toBeDefined()
      const remaining = ordered.slice(cursor ? ordered.indexOf(cursor) + 1 : 0)
      const data = remaining.slice(0, Math.min(serverLimit, Number(params.get('limit') ?? 1000)))
      return Response.json(data, { headers: { 'Content-Range': `0-${data.length - 1}/${exact ? remaining.length : '*'}` } })
    } },
  }))
  return { requests, counts }
}

describe('follow-up history readback', () => {
  it('reads past the API cap and returns visits in clinical date order with deterministic ties', async () => {
    const { requests, counts } = history(2)
    const visits = await loadFollowUpVisits('patient')
    expect(visits.map(visit => visit.id)).toEqual(['e', 'c', 'a', 'd', 'b'])
    expect(requests).toHaveLength(3)
    expect(counts).toEqual([true, false, false])
  })
  it('finishes a complete history in the first request', async () => {
    const { requests } = history(1000)
    expect(await loadFollowUpVisits('patient')).toHaveLength(5)
    expect(requests).toHaveLength(1)
  })
  it('rejects a partial history when a later read fails', async () => {
    history(2, 2)
    await expect(loadFollowUpVisits('patient')).rejects.toThrow('second page unavailable')
  })
})
