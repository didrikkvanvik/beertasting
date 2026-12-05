import * as Dialog from '@radix-ui/react-dialog'
import { cn } from '../lib/cn'

interface ZoomablePhotoProps {
  src: string
  /** Describes the photo; also used for the button and dialog labels. */
  alt: string
  /** Classes for the button that wraps the small photo (size, margin, animation). */
  className?: string
  /** Classes for the small photo itself. */
  imgClassName?: string
}

/**
 * A photo that opens fullscreen when tapped. Tapping the big photo, tapping
 * outside it or pressing Escape closes it again. Built on Radix Dialog, so
 * focus is trapped while open and returns to the small photo afterwards.
 */
export const ZoomablePhoto = ({ src, alt, className, imgClassName }: ZoomablePhotoProps) => (
  <Dialog.Root>
    <Dialog.Trigger
      aria-label={`Vis større: ${alt}`}
      className={cn(
        'block cursor-zoom-in rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400',
        className,
      )}
    >
      <img src={src} alt="" className={imgClassName} />
    </Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-40 bg-pine-950/95 backdrop-blur-sm" />
      <Dialog.Content
        aria-describedby={undefined}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 focus:outline-none"
      >
        <Dialog.Title className="sr-only">{alt}</Dialog.Title>
        <Dialog.Close
          aria-label="Lukk bildet"
          className="flex size-full cursor-zoom-out items-center justify-center focus:outline-none"
        >
          <img
            src={src}
            alt={alt}
            className="max-h-full max-w-full animate-rise rounded-2xl object-contain shadow-2xl ring-1 ring-gold-400/30"
          />
        </Dialog.Close>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
)
