/** [INPUT]: Public story content and controlled open state. [OUTPUT]: OriginStoryPaper.
 * [POS]: Pearl reading modal; React Aria owns focus, Escape and scroll lock. [PROTOCOL]: Update local AGENTS.md. */
import type { RefObject } from 'react'
import { ModalDialog } from '@/design-system'
import { originStoryFooter, originStorySourceText, originStorySubtitle, storyParagraphs } from './origin-story-content'

type OriginStoryPaperProps = { anchorRef: RefObject<HTMLElement>; onClose: () => void; open: boolean; theme: 'dark' | 'light' }
export function OriginStoryPaper({ anchorRef, onClose, open, theme }: OriginStoryPaperProps) {
  return <ModalDialog title="创作初衷" closeLabel="关闭创作初衷" className="pearl-story" isOpen={open} onOpenChange={next => { if (!next) { onClose(); requestAnimationFrame(() => anchorRef.current?.focus()) } }}>
    <article data-origin-story-theme={theme}>
      <h3>{originStorySubtitle}</h3>
      <div className="pearl-story-copy">{storyParagraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}</div>
      <p className="pearl-story-source">{originStorySourceText}</p>
      <footer className="pearl-story-footer">{originStoryFooter}</footer>
    </article>
  </ModalDialog>
}
