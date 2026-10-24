/**
 * [INPUT]: 既有 Radix Dialog、ff 材质与调用方内容。
 * [OUTPUT]: Dialog、DialogTrigger、DialogContent、DialogTitle 和 DialogClose。
 * [POS]: 共用模态/手机面板，复用 Radix 焦点限制和关闭恢复，不另加弹层依赖。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { forwardRef, type ComponentPropsWithoutRef, type ElementRef } from 'react'
import { Dialog as Primitive } from 'radix-ui'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useLocale } from '@/lib/locale'
import { Button } from './button'

export const Dialog = Primitive.Root
export const DialogTrigger = Primitive.Trigger
export const DialogTitle = Primitive.Title
export const DialogDescription = Primitive.Description
export const DialogClose = Primitive.Close

export const DialogContent = forwardRef<ElementRef<typeof Primitive.Content>, ComponentPropsWithoutRef<typeof Primitive.Content>>(function DialogContent({ className, children, ...props }, ref) {
  const { locale } = useLocale()
  return <Primitive.Portal>
    <Primitive.Overlay className="ff-dialog-overlay" />
    <Primitive.Content aria-describedby={undefined} ref={ref} className={cn('ff-dialog-content', className)} {...props}>
      {children}
      <Primitive.Close asChild><Button variant="ghost" size="icon" type="button" className="ff-dialog-close" aria-label={locale === 'zh' ? '关闭' : 'Close'}><X aria-hidden="true" size={20} /></Button></Primitive.Close>
    </Primitive.Content>
  </Primitive.Portal>
})
