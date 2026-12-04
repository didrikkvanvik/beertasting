import { cva, type VariantProps } from 'class-variance-authority'
import { useState } from 'react'
import { avatarUrl } from '../lib/avatar'
import { cn } from '../lib/cn'
import type { Participant } from '../lib/types'

const avatarVariants = cva(
  'inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-linear-to-br from-pine-600 to-pine-800 font-display font-semibold text-gold-300 ring-2 ring-pine-900',
  {
    variants: {
      size: {
        xs: 'size-6 text-[0.6rem]',
        sm: 'size-8 text-xs',
        md: 'size-10 text-sm',
        lg: 'size-16 text-xl',
        xl: 'size-24 text-3xl',
      },
    },
    defaultVariants: { size: 'md' },
  },
)

const initials = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')

type AvatarProps = VariantProps<typeof avatarVariants> & {
  participant: Pick<Participant, 'name' | 'avatar_path'>
  className?: string
}

/**
 * Round profile photo with an initials fallback. Decorative: always render the
 * person's name as text next to it.
 */
export const Avatar = ({ participant, size, className }: AvatarProps) => {
  const [failed, setFailed] = useState(false)
  const showPhoto = participant.avatar_path && !failed

  return (
    <span aria-hidden="true" className={cn(avatarVariants({ size }), className)}>
      {showPhoto ? (
        <img
          src={avatarUrl(participant.avatar_path as string)}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="size-full object-cover"
        />
      ) : (
        initials(participant.name)
      )}
    </span>
  )
}
