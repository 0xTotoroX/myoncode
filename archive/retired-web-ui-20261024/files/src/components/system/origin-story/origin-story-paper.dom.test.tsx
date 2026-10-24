// @vitest-environment happy-dom
/** [INPUT]: Pearl reading modal and public story. [OUTPUT]: Content, source and focus regression.
 * [POS]: Tests actual portals and keyboard dismissal, not SSR markup. [PROTOCOL]: Update local AGENTS.md. */
import '@testing-library/jest-dom/vitest'
import { useRef, useState } from 'react'
import { render, screen, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { OriginStoryPaper } from './origin-story-paper'
import { originStorySourceText, originStorySubtitle, storyParagraphs } from './origin-story-content'

function Harness({ theme = 'dark' }: { theme?: 'light' | 'dark' }) {
  const [open, setOpen] = useState(false)
  const anchor = useRef<HTMLButtonElement>(null)
  return <><button ref={anchor} onClick={() => setOpen(true)}>阅读初衷</button><OriginStoryPaper anchorRef={anchor} open={open} theme={theme} onClose={() => setOpen(false)}/></>
}

describe('OriginStoryPaper', () => {
  it.each(['light','dark'] as const)('preserves the complete public story and plain source in %s', async theme => {
    render(<Harness theme={theme}/>)
    expect(screen.queryByRole('dialog')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name:'阅读初衷' }))
    const dialog = await screen.findByRole('dialog', { name:'创作初衷' })
    expect(within(dialog).getByText(originStorySubtitle)).toBeVisible()
    for (const paragraph of storyParagraphs) expect(within(dialog).getByText(paragraph)).toBeVisible()
    expect(within(dialog).getByText(originStorySourceText)).toBeVisible()
    expect(within(dialog).queryByRole('link')).toBeNull()
    expect(dialog.querySelector('canvas')).toBeNull()
    await userEvent.click(within(dialog).getByRole('button', { name:'关闭创作初衷' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await waitFor(() => expect(screen.getByRole('button', { name:'阅读初衷' })).toHaveFocus())
  })
  it('dismisses on Escape and restores the trigger', async () => {
    render(<Harness/>)
    await userEvent.click(screen.getByRole('button', { name:'阅读初衷' }))
    await screen.findByRole('dialog')
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await waitFor(() => expect(screen.getByRole('button', { name:'阅读初衷' })).toHaveFocus())
  })
})
