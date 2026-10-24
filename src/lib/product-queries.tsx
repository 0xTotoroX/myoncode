/**
 * [INPUT]: Account/Demo lifecycle and existing resource readers.
 * [OUTPUT]: Scoped Query cache, saved-resource reads and patient invalidation.
 * [POS]: Read cache only; drafts, edit queues, transactions and service permissions remain in their existing owners.
 * [PROTOCOL]: Update lib/AGENTS.md when this boundary changes.
 */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { useOptionalAuth } from './auth'
import { useDemoSession } from './demo-session'

type QueryScope = { client: QueryClient; identity: readonly [string, string]; revision: number }
const SavedDataContext = createContext<QueryScope | null>(null)

export function ProductQueriesProvider({ children }: { children: ReactNode }) {
  const user = useOptionalAuth()?.user
  const demo = useDemoSession()
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: {
    retry: false, staleTime: 0, gcTime: 60_000, refetchOnWindowFocus: false, refetchOnReconnect: false,
  } } }))
  useEffect(() => () => client.clear(), [client])
  const identity = [demo ? 'demo' : 'account', demo ? String(demo.state.resetVersion) : user?.id ?? 'public'] as const
  return <SavedDataContext.Provider value={{ client, identity, revision: demo?.state.revision ?? 0 }}>
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  </SavedDataContext.Provider>
}

export function useSavedPatientQuery<T>(patientId: string, resource: string, read: () => Promise<T>) {
  const scope = useContext(SavedDataContext)
  if (!scope) throw new Error('Saved patient reads require ProductQueriesProvider')
  return useQuery({
    queryKey: ['saved', ...scope.identity, patientId, resource, scope.revision],
    queryFn: async ({ signal }) => {
      signal.throwIfAborted()
      const result = await read()
      signal.throwIfAborted()
      return result
    },
  }, scope.client)
}

export function useInvalidateSavedPatient() {
  const scope = useContext(SavedDataContext)
  return useCallback((patientId: string) => {
    // Isolated controller tests and public pages have no saved-data cache.
    if (scope) void scope.client.invalidateQueries({ queryKey: ['saved', ...scope.identity, patientId] })
  }, [scope])
}
