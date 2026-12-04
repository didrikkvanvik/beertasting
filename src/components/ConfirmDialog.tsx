import * as Dialog from '@radix-ui/react-dialog'
import type { ReactNode } from 'react'
import { Button, type ButtonProps } from './Button'

interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: ReactNode
  confirmLabel: string
  cancelLabel?: string
  onConfirm: () => void
  /** Use `danger` for destructive actions. Defaults to `primary`. */
  confirmVariant?: ButtonProps['variant']
  /** Extra content between the description and the buttons. */
  children?: ReactNode
}

/** Accessible yes/no dialog built on Radix Dialog. Focus starts on "cancel". */
export const ConfirmDialog = ({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Vent litt',
  onConfirm,
  confirmVariant = 'primary',
  children,
}: ConfirmDialogProps) => (
  <Dialog.Root open={open} onOpenChange={onOpenChange}>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-40 bg-pine-950/80 backdrop-blur-sm" />
      <Dialog.Content className="fixed inset-x-4 top-1/2 z-50 mx-auto max-w-sm -translate-y-1/2 animate-rise rounded-2xl border border-white/10 bg-pine-800 p-6 shadow-2xl focus:outline-none">
        <Dialog.Title className="font-display text-2xl font-semibold">{title}</Dialog.Title>
        <Dialog.Description className="mt-1 text-sm text-pine-300">{description}</Dialog.Description>
        {children}
        <div className="mt-6 flex flex-col-reverse gap-2">
          <Dialog.Close asChild>
            <Button variant="secondary" fullWidth autoFocus>
              {cancelLabel}
            </Button>
          </Dialog.Close>
          <Button
            variant={confirmVariant}
            fullWidth
            onClick={() => {
              onConfirm()
              onOpenChange(false)
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
)
