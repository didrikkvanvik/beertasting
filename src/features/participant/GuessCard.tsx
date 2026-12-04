import { useId, useState } from 'react'
import { useSubmitGuessMutation } from '../../api/mutations'
import { Card } from '../../components/Card'
import { ErrorText } from '../../components/Layout'
import { cn } from '../../lib/cn'
import { isCorrectGuess, summarizeBeerGuesses } from '../../lib/guesses'
import type { Beer, Guess, GuessOption } from '../../lib/types'

interface GuessCardProps {
  /** The beer in the glass right now. */
  beer: Beer
  /**
   * Every beer of the evening plus the admin's decoys. Always all of them, so the
   * last guess is not a giveaway, sorted by name so decoys don't stand out.
   */
  options: readonly GuessOption[]
  guesses: readonly Guess[]
  participantId: string
}

// 'en' on purpose: Norwegian collation sorts "Aass" as "Ås", at the very end.
const byName = (a: GuessOption, b: GuessOption) => a.name.localeCompare(b.name, 'en')

/**
 * "Gjett ølen": pick which beer you think is in the glass. Saved on tap, can be
 * changed until the admin reveals the beer, then shows the answer.
 */
export const GuessCard = ({ beer, options, guesses, participantId }: GuessCardProps) => {
  const name = useId()
  const submit = useSubmitGuessMutation()
  const myGuess = guesses.find((guess) => guess.beer_id === beer.id && guess.participant_id === participantId)
  // Show the tap at once; the server copy takes over when it arrives.
  const [pending, setPending] = useState<string | null>(null)
  const selected = pending ?? myGuess?.guessed_id ?? null

  if (beer.revealed) return <GuessResult beer={beer} options={options} guesses={guesses} myGuess={myGuess} />

  const choose = (guessedId: string) => {
    setPending(guessedId)
    submit.mutate(
      { participantId, beerId: beer.id, guessedId },
      { onSettled: () => setPending(null) },
    )
  }

  return (
    <Card>
      <fieldset className="min-w-0">
        <legend className="text-sm font-medium text-snow">Gjett ølen</legend>
        <p className="mt-1 text-sm text-pine-300">
          Hvilken av kveldens øl tror du dette er? Valgfritt, og du kan bytte helt til fasiten kommer.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2">
          {[...options].sort(byName).map((option) => (
            <label
              key={option.id}
              className={cn(
                'flex min-h-14 cursor-pointer flex-col justify-center rounded-xl border px-3 py-2 transition',
                'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold-400',
                selected === option.id
                  ? 'border-gold-400 bg-gold-500/15'
                  : 'border-white/8 bg-pine-900/60 hover:border-white/20',
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.id}
                checked={selected === option.id}
                onChange={() => choose(option.id)}
                className="sr-only"
              />
              <span className="text-sm leading-tight font-medium text-snow">{option.name}</span>
              {option.brewery && <span className="mt-0.5 text-xs leading-tight text-pine-300">{option.brewery}</span>}
            </label>
          ))}
        </div>
      </fieldset>

      <ErrorText error={submit.error} />

      <p className="mt-3 min-h-5 text-center text-sm text-gold-300" role="status">
        {myGuess && !pending && (
          <>
            <span aria-hidden="true">✓ </span>Gjetning lagret
          </>
        )}
      </p>
    </Card>
  )
}

interface GuessResultProps {
  beer: Beer
  options: readonly GuessOption[]
  guesses: readonly Guess[]
  myGuess: Guess | undefined
}

const GuessResult = ({ beer, options, guesses, myGuess }: GuessResultProps) => {
  const summary = summarizeBeerGuesses(beer.id, guesses)
  if (summary.total === 0) return null

  const correct = myGuess ? isCorrectGuess(myGuess) : null
  const guessedName = options.find((candidate) => candidate.id === myGuess?.guessed_id)?.name

  return (
    <Card className="animate-rise text-center">
      <p className="text-xs font-medium tracking-[0.12em] text-gold-400 uppercase">Gjett ølen</p>
      {correct === null ? (
        <p className="mt-2 font-display text-2xl font-semibold">Du gjettet ikke denne</p>
      ) : correct ? (
        <p className="mt-2 font-display text-2xl font-semibold text-gold-300">Riktig! Godt luktet.</p>
      ) : (
        <p className="mt-2 font-display text-2xl font-semibold">
          {guessedName ? (
            <>
              Bom. Du tippet <span className="text-pine-300">{guessedName}</span>
            </>
          ) : (
            'Bom!'
          )}
        </p>
      )}
      <p className="mt-2 text-sm text-pine-300">
        {summary.correct} av {summary.total} gjettet riktig
      </p>
    </Card>
  )
}
