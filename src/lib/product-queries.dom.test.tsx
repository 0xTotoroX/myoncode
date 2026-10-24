// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ProductQueriesProvider, useInvalidateSavedPatient, useSavedPatientQuery } from './product-queries'

const auth = vi.hoisted(() => ({ id: 'owner-a' }))
vi.mock('./auth', () => ({ useOptionalAuth: () => ({ user: { id: auth.id } }) }))
vi.mock('./demo-session', () => ({ useDemoSession: () => null }))
afterEach(() => { cleanup(); auth.id = 'owner-a' })

function Probe({ id, read }: { id: string; read: () => Promise<string> }) {
  const result = useSavedPatientQuery(id, 'record', read)
  const invalidate = useInvalidateSavedPatient()
  return <><p>{result.data ?? 'Loading'}</p><button onClick={() => invalidate(id)}>Saved</button></>
}

it('keeps late patient reads out of the newly selected record and refreshes only after save', async () => {
  let release!: (value: string) => void
  const pending = new Promise<string>(resolve => { release = resolve })
  let saved = 'B before save'
  const readB = vi.fn(async () => saved)
  const tree = (id: string, read: () => Promise<string>) => <ProductQueriesProvider><Probe id={id} read={read}/></ProductQueriesProvider>
  const view = render(tree('a', () => pending))
  view.rerender(tree('b', readB))
  await screen.findByText('B before save')
  await act(async () => { release('Late A') })
  expect(screen.queryByText('Late A')).toBeNull()
  saved = 'B saved'
  expect(screen.getByText('B before save')).toBeTruthy()
  fireEvent.click(screen.getByText('Saved'))
  await screen.findByText('B saved')
  expect(readB).toHaveBeenCalledTimes(2)
})

it('does not reuse or display a previous account cache for the same patient id', async () => {
  const tree = () => <ProductQueriesProvider key={auth.id}><Probe id="same-id" read={async () => auth.id}/></ProductQueriesProvider>
  const view = render(tree())
  await screen.findByText('owner-a')
  auth.id = 'owner-b'
  view.rerender(tree())
  expect(screen.queryByText('owner-a')).toBeNull()
  await screen.findByText('owner-b')
})
