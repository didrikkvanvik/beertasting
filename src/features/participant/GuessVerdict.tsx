import { Card } from '../../components/Card'
import { cn } from '../../lib/cn'
import { isCorrectGuess, summarizeBeerGuesses } from '../../lib/guesses'
import type { Beer, Guess, GuessOption } from '../../lib/types'

interface GuessVerdictProps {
  beer: Beer
  options: readonly GuessOption[]
  guesses: readonly Guess[]
  participantId: string
}

// Literal class names so Tailwind picks them up: one spark every 30 degrees.
const SPARK_ANGLES = [
  '[--angle:0deg]', '[--angle:30deg]', '[--angle:60deg]', '[--angle:90deg]',
  '[--angle:120deg]', '[--angle:150deg]', '[--angle:180deg]', '[--angle:210deg]',
  '[--angle:240deg]', '[--angle:270deg]', '[--angle:300deg]', '[--angle:330deg]',
] as const

/** Gold sparks flying out from the badge when you guessed right. Decorative. */
const Burst = () => (
  <span aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center">
    {SPARK_ANGLES.map((angle, index) => (
      <span
        key={angle}
        className={cn(
          'absolute size-2 animate-burst rounded-full [animation-delay:450ms]',
          index % 2 ? 'bg-snow' : 'bg-gold-400',
          angle,
        )}
      />
    ))}
  </span>
)

const Badge = ({ correct }: { correct: boolean }) => (
  <span className="relative grid size-16 shrink-0 place-items-center">
    {correct && <Burst />}
    <span
      className={cn(
        'grid size-16 animate-pop place-items-center rounded-full [animation-delay:400ms]',
        correct ? 'bg-gold-400 text-pine-950' : 'bg-berry-500 text-snow',
      )}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-8 fill-none stroke-current" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        {correct ? <path d="m5 12.5 4.5 4.5L19 7.5" /> : <path d="M7 7l10 10M17 7 7 17" />}
      </svg>
    </span>
  </span>
)

/**
 * The answer to "Gjett ølen", shown at the top of the screen as soon as the
 * admin reveals the beer: a big right/wrong verdict plus how the table did.
 */
export const GuessVerdict = ({ beer, options, guesses, participantId }: GuessVerdictProps) => {
  const summary = summarizeBeerGuesses(beer.id, guesses)
  if (summary.total === 0) return null

  const myGuess = guesses.find((guess) => guess.beer_id === beer.id && guess.participant_id === participantId)
  const tableLine = `${summary.correct} av ${summary.total} rundt bordet gjettet riktig`

  if (!myGuess) {
    return (
      <Card className="animate-verdict py-4 text-center [animation-delay:500ms]" role="status">
        <p className="text-sm text-pine-300">Du gjettet ikke denne. {tableLine}.</p>
      </Card>
    )
  }

  const correct = isCorrectGuess(myGuess)
  const guessedName = options.find((option) => option.id === myGuess.guessed_id)?.name

  return (
    <Card
      role="status"
      className={cn(
        'flex items-center gap-4 [animation-delay:350ms]',
        correct ? 'animate-verdict border-gold-400/60 bg-gold-500/12' : 'animate-shake border-berry-500/50 bg-berry-500/10',
      )}
    >
      <Badge correct={correct} />
      <div className="min-w-0 flex-1">
        <p className={cn('font-display text-3xl leading-tight font-semibold', correct ? 'text-gold-300' : 'text-snow')}>
          {correct ? 'Riktig!' : 'Bom!'}
        </p>
        <p className="mt-0.5 text-sm text-snow/90">
          {correct ? 'Du kjente igjen ølen. Godt luktet.' : guessedName ? `Du tippet ${guessedName}.` : 'Det var ikke den du tippet.'}
        </p>
        <p className="mt-1 text-xs text-pine-300">{tableLine}</p>
      </div>
    </Card>
  )
}
