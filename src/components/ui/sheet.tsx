import { forwardRef, type ComponentPropsWithoutRef, type ElementRef } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { cn } from '@/lib/utils'

interface SheetContentProps extends ComponentPropsWithoutRef<typeof Dialog.Content> {
  side?: 'left' | 'right'
}

const Sheet = Dialog.Root
const SheetTrigger = Dialog.Trigger
const SheetClose = Dialog.Close

const SheetPortal = Dialog.Portal

const SheetOverlay = forwardRef<
  ElementRef<typeof Dialog.Overlay>,
  ComponentPropsWithoutRef<typeof Dialog.Overlay>
>(({ className, ...props }, ref) => (
  <Dialog.Overlay
    className={cn('fixed inset-0 z-50 bg-black/50', className)}
    {...props}
    ref={ref}
  />
))
SheetOverlay.displayName = Dialog.Overlay.displayName

const SheetContent = forwardRef<
  ElementRef<typeof Dialog.Content>,
  SheetContentProps
>(({ side = 'left', className, children, ...props }, ref) => (
  <SheetPortal>
    <SheetOverlay />
    <Dialog.Content
      ref={ref}
      className={cn(
        'fixed z-[100] shadow-lg',
        side === 'left' && 'inset-y-0 left-0 h-full w-[280px] border-r',
        side === 'right' && 'inset-y-0 right-0 h-full w-[280px] border-l',
        className
      )}
      {...props}
    >
      {children}
    </Dialog.Content>
  </SheetPortal>
))
SheetContent.displayName = Dialog.Content.displayName

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
}
