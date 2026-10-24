/**
 * [INPUT]: React Aria 弹窗、公共 Button、内容、色系与独立材质。
 * [OUTPUT]: 区分内容/阅读底面的 Card，以及 PageHeading、StatusPill、InlineNotice、Dialog。
 * [POS]: 内容容器不持有临床状态，说明与反馈由调用方按场景提供。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { createElement } from 'react'
import type { ComponentProps, ReactElement, ReactNode, Ref } from 'react'
import { Dialog as AriaDialog, DialogTrigger, Heading, Modal, ModalOverlay } from 'react-aria-components'
import { X, AlertCircle } from 'lucide-react'
import { Button } from './controls'
import { deriveCardTint, type CardMaterial } from './card-tint'

export type CardTone = 'plain' | 'reading' | 'glass' | 'sage' | 'sage-subtle' | 'blue' | 'peach' | 'peach-subtle' | 'lavender'
export type CardProps = ComponentProps<'section'> & { as?: 'section' | 'article' | 'aside' | 'div' } & (
  | { tone?: CardTone; tint?: never; material?: never }
  | { tone?: never; tint: string; material?: CardMaterial }
)
export function Card({ as: Element = 'section', tone, tint, material = 'glass', style, className = '', ...props }: CardProps) {
  return createElement(Element, {
    ...props, className: `pearl-card ${className}`, 'data-tone': tone,
    'data-material': tint === undefined ? undefined : material,
    style: tint === undefined ? style : { ...deriveCardTint(tint), ...style },
  })
}
export function PageHeading({ title, meta, actions, headingRef, className = '' }: {
  title: ReactNode; meta?: ReactNode; actions?: ReactNode; headingRef?: Ref<HTMLHeadingElement>; className?: string
}) {
  return <div className={`page-heading ${className}`}><div><h1 ref={headingRef} tabIndex={-1}>{title}</h1>{meta && <p>{meta}</p>}</div>{actions}</div>
}
export function StatusPill({ tone, className = '', ...props }: ComponentProps<'span'> & { tone: 'amber' | 'green' }) {
  return <span {...props} className={`status-pill ${tone} ${className}`} />
}
export function InlineNotice({ children, icon = true, ...props }: ComponentProps<'div'> & { icon?: boolean }) {
  return <div {...props} className="error-banner" role="alert">{icon && <AlertCircle size={18} aria-hidden="true" />}{children}</div>
}
export function Dialog({ title, trigger, children, className = '', closeLabel = `关闭${title}`, isDismissable = false }: {
  title: string; trigger: ReactElement; children: ReactNode | ((close: () => void) => ReactNode)
  className?: string; closeLabel?: string; isDismissable?: boolean
}) {
  return <DialogTrigger>{trigger}<ModalOverlay className="modal-overlay" isDismissable={isDismissable}>
    <Modal className={`modal ${className}`}><AriaDialog>{({ close }) => <>
      <div className="modal-head"><Heading slot="title">{title}</Heading><Button kind="ghost" aria-label={closeLabel} onPress={close}><X size={20} /></Button></div>
      {typeof children === 'function' ? children(close) : children}
    </>}</AriaDialog></Modal>
  </ModalOverlay></DialogTrigger>
}

export function ModalDialog({ title, children, isOpen, onOpenChange, className = '', closeLabel = `关闭${title}`, isDismissable = true, isBusy = false, actions }: {
  title: string; children: ReactNode; isOpen: boolean; onOpenChange: (open: boolean) => void
  className?: string; closeLabel?: string; isDismissable?: boolean; isBusy?: boolean; actions?: ReactNode
}) {
  return <ModalOverlay className="modal-overlay" isOpen={isOpen} onOpenChange={open => { if (!isBusy) onOpenChange(open) }} isDismissable={isDismissable && !isBusy} isKeyboardDismissDisabled={isBusy}>
    <Modal className={`modal ${className}`}><AriaDialog>
      <div className="modal-head"><Heading slot="title">{title}</Heading>{actions}<Button kind="ghost" isDisabled={isBusy} aria-label={closeLabel} onPress={() => onOpenChange(false)}><X size={20}/></Button></div>
      {children}
    </AriaDialog></Modal>
  </ModalOverlay>
}

export function ConfirmationDialog({ title, children, isOpen, onCancel, isBusy = false }: {
  title: string; children: ReactNode; isOpen: boolean; onCancel: () => void; isBusy?: boolean
}) {
  return <ModalOverlay className="modal-overlay" isOpen={isOpen} isKeyboardDismissDisabled={isBusy} onOpenChange={open => { if (!open && !isBusy) onCancel() }}>
    <Modal className="modal pearl-confirmation"><AriaDialog role="alertdialog"><Heading slot="title">{title}</Heading>{children}</AriaDialog></Modal>
  </ModalOverlay>
}
