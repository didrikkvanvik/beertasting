import { cva, type VariantProps } from 'class-variance-authority'
import type { ButtonHTMLAttributes } from 'react'
import { cn } from '../lib/cn'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100',
  {
    variants: {
      variant: {
        primary: 'bg-gold-500 text-pine-950 hover:bg-gold-400',
        secondary: 'border border-white/12 bg-transparent text-snow hover:bg-white/5',
        danger: 'border border-berry-500/40 bg-transparent text-berry-400 hover:bg-berry-500/10',
        ghost: 'text-pine-300 hover:bg-white/5 hover:text-snow',
      },
      size: {
        sm: 'h-9 px-3 text-sm',
        md: 'h-12 px-5 text-base',
        lg: 'h-13 px-6 text-base',
        icon: 'size-10 text-lg',
      },
      fullWidth: { true: 'w-full' },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
)

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>

/** Themed button. Defaults to `type="button"` so it never submits forms by accident. */
export const Button = ({ className, variant, size, fullWidth, type = 'button', ...props }: ButtonProps) => (
  <button type={type} className={cn(buttonVariants({ variant, size, fullWidth }), className)} {...props} />
)
