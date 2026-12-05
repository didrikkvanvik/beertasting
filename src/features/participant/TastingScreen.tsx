import { useEffect, useRef, useState } from 'react'
import { RATING_LOCKED_MESSAGE, useSubmitRatingMutation } from '../../api/mutations'
import type { TastingData } from '../../api/queries'
import { BeerHero } from '../../components/BeerHero'
import { Card } from '../../components/Card'
import { DiceRating } from '../../components/DiceRating'
import { TagPicker } from '../../components/TagPicker'
import { ratingTags, tagLabel, topTags } from '../../lib/tags'
import { TopTags } from '../../components/TopTags'
import { Die } from '../../components/Die'
import { ErrorText } from '../../components/Layout'
import { cn } from '../../lib/cn'
import { formatScore } from '../../lib/format'
import { useCountUpWhen } from '../../lib/useCountUp'
import type { Beer, Participant, Rating } from '../../lib/types'
import { GuessCard } from './GuessCard'
import { GuessVerdict } from './GuessVerdict'
import { MyPhoto } from './LobbyScreen'
import { NudgeBanner } from './NudgeBanner'
import { computeProgress } from '../../lib/nudges'

const COMMENT_MAX = 280

interface TastingScreenProps {
  data: TastingData
  me: Participant
  /** Off for the admin, who knows which beer is which. */
  canGuess?: boolean
}

/** The main screen during tasting: the current beer and your dice score. */
export const TastingScreen = ({ data, me, canGuess = true }: TastingScreenProps) => {
  const beer = data.beers.find((candidate) => candidate.id === data.session.current_beer_id)

  if (!beer) {
    return (
      <Card className="text-center">
        <p className="text-pine-300">Venter på neste øl …</p>
      </Card>
    )
  }

  const beerRatings = data.ratings.filter((rating) => rating.beer_id === beer.id)
  const myRating = beerRatings.find((rating) => rating.participant_id === me.id)
  const beerTags = topTags(beerRatings, 4)
  const average = beerRatings.length
    ? beerRatings.reduce((sum, rating) => sum + rating.score, 0) / beerRatings.length
    : null

  const guessOptions = [...data.beers, ...data.decoys]
  const [myProgress] = computeProgress([me], data.ratings, beer.id)

  return (
    <div className="flex flex-col gap-4">
      <NudgeBanner
        nudges={data.nudges}
        participantId={me.id}
        beer={beer}
        rated={myProgress?.rated ?? false}
        noted={myProgress?.noted ?? false}
      />

      {!me.avatar_path && (
        <Card className="py-5">
          <MyPhoto me={me} />
        </Card>
      )}

      <Card className="pt-6">
        <BeerHero beer={beer} total={data.beers.length} hidden={data.session.blind && !beer.revealed} />
        {beer.revealed && average !== null && (
          <div className="mt-5 flex items-center justify-center gap-3 rounded-xl bg-gold-500/10 px-4 py-3 animate-rise [animation-delay:500ms]">
            <Die value={Math.round(average)} tone="gold" className="size-9" />
            <p className="text-gold-300">
              Gjengens snitt: <strong className="font-display text-xl tabular-nums"><RevealedAverage value={average} /></strong>
            </p>
          </div>
        )}
        {beer.revealed && beerTags.length > 0 && (
          <div className="mt-4 text-center">
            <p className="text-xs font-medium tracking-[0.12em] text-pine-300 uppercase">Gjengen smakte</p>
            <TopTags tags={beerTags} startDelay={700} className="mt-2" />
          </div>
        )}
      </Card>

      {canGuess && data.session.blind && beer.revealed && (
        <GuessVerdict key={`verdict-${beer.id}`} beer={beer} options={guessOptions} guesses={data.guesses} participantId={me.id} />
      )}

      {/* Once revealed, the rating is final. Remount the form for every new beer so it starts empty. */}
      {beer.revealed ? (
        <LockedRating rating={myRating} />
      ) : (
        <RatingForm key={beer.id} beer={beer} participantId={me.id} existing={myRating} />
      )}

      {canGuess && data.session.blind && data.beers.length > 1 && (
        <GuessCard key={`guess-${beer.id}`} beer={beer} options={guessOptions} guesses={data.guesses} participantId={me.id} />
      )}

      <p className="text-center text-sm text-pine-300" aria-live="polite">
        {beerRatings.length} av {data.participants.length} har ratet denne ølen
      </p>
    </div>
  )
}

interface RatingFormProps {
  beer: Beer
  participantId: string
  existing: Rating | undefined
}

/** How long to wait after the last keystroke before saving the comment. */
const COMMENT_SAVE_DELAY_MS = 800

/**
 * Dice score, comment and tags for the current beer. Everything saves on its own:
 * dice and tags right away, the comment shortly after you stop typing.
 */
const RatingForm = ({ beer, participantId, existing }: RatingFormProps) => {
  const [score, setScore] = useState<number | null>(existing?.score ?? null)
  const [comment, setComment] = useState(existing?.comment ?? '')
  const [tags, setTags] = useState<string[]>(() => [...(existing ? ratingTags(existing) : [])])
  const submit = useSubmitRatingMutation()
  const { mutate } = submit

  const savedTags = existing ? ratingTags(existing) : []
  const isDirty =
    score !== (existing?.score ?? null) ||
    comment.trim() !== (existing?.comment ?? '') ||
    tags.length !== savedTags.length ||
    tags.some((tag) => !savedTags.includes(tag))

  const save = (next: { score?: number | null; comment?: string; tags?: string[] }) => {
    const nextScore = next.score === undefined ? score : next.score
    if (nextScore === null) return
    mutate({
      participantId,
      beerId: beer.id,
      score: nextScore,
      comment: (next.comment ?? comment).trim(),
      tags: next.tags ?? tags,
    })
  }

  const savedComment = existing?.comment ?? ''
  // The newest values, for timers and listeners that outlive the render that set them up.
  const latest = useRef({ score, comment, tags, savedComment })
  useEffect(() => {
    latest.current = { score, comment, tags, savedComment }
  })

  // Save the comment once typing pauses. Only the comment drives this timer;
  // dice and tags save directly from their handlers. The timer reads the newest
  // dice and tags when it fires, so changing the dice mid-sentence isn't undone.
  useEffect(() => {
    if (score === null || comment.trim() === savedComment) return
    const timer = window.setTimeout(() => {
      const { score: s, comment: c, tags: t } = latest.current
      if (s === null) return
      mutate({ participantId, beerId: beer.id, score: s, comment: c.trim(), tags: t })
    }, COMMENT_SAVE_DELAY_MS)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only restart the timer when the comment changes
  }, [comment])

  // Locking the phone or switching app right after typing must not lose the note:
  // save straight away when the page is hidden instead of waiting for the timer.
  useEffect(() => {
    const flush = () => {
      if (document.visibilityState !== 'hidden') return
      const { score: s, comment: c, tags: t, savedComment: saved } = latest.current
      if (s === null || c.trim() === saved) return
      mutate({ participantId, beerId: beer.id, score: s, comment: c.trim(), tags: t })
    }
    document.addEventListener('visibilitychange', flush)
    return () => document.removeEventListener('visibilitychange', flush)
  }, [mutate, participantId, beer.id])

  // The beer was revealed before this phone noticed (it polls every few seconds):
  // show the locked view at once instead of a red error.
  if (submit.error?.message === RATING_LOCKED_MESSAGE) return <LockedRating rating={existing} />

  const status = submit.isPending
    ? 'Lagrer …'
    : score === null
      ? 'Velg et terningkast, så lagres alt automatisk.'
      : existing && !isDirty
        ? 'Lagret. Du kan endre helt til ølen avsløres.'
        : ''

  return (
    <Card>
      <form onSubmit={(event) => event.preventDefault()} className="flex flex-col gap-4">
        <DiceRating
          value={score}
          onChange={(value) => {
            setScore(value)
            save({ score: value })
          }}
        />

        <div className="flex flex-col gap-2">
          <label htmlFor="rating-comment" className="text-sm font-medium text-pine-300">
            Beskrivelse <span className="text-pine-300/60">(valgfritt)</span>
          </label>
          <textarea
            id="rating-comment"
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            onBlur={() => {
              if (comment.trim() !== savedComment) save({})
            }}
            maxLength={COMMENT_MAX}
            rows={3}
            placeholder="Noe mer? Lukt, ettersmak, første tanke …"
            aria-describedby="rating-comment-count"
            className="resize-none rounded-xl border border-white/10 bg-pine-950/60 px-4 py-3 text-snow placeholder:text-pine-300/50 focus:border-gold-500 focus:outline-none"
          />
          <p id="rating-comment-count" className="text-right text-xs text-pine-300/70">
            {comment.length}/{COMMENT_MAX}
          </p>
        </div>

        <TagPicker
          value={tags}
          onChange={(next) => {
            setTags(next)
            save({ tags: next })
          }}
          variant="scroll"
        />

        <ErrorText error={submit.error} />

        <p
          role="status"
          className={cn(
            'flex min-h-5 items-center justify-center gap-1.5 text-center text-sm',
            score === null ? 'text-pine-300' : 'text-gold-300',
          )}
        >
          {existing && !isDirty && !submit.isPending && (
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 animate-pop fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m3.5 8.5 3 3 6-7" />
            </svg>
          )}
          {status}
        </p>
      </form>
    </Card>
  )
}

/**
 * Your rating for a revealed beer, read-only. The admin's reveal locks it so
 * nobody can tweak their score after seeing the answer and the group average.
 */
export const LockedRating = ({ rating }: { rating: Rating | undefined }) => {
  const tags = rating ? ratingTags(rating) : []

  return (
    <Card>
      <section aria-labelledby="locked-rating-title" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id="locked-rating-title" className="text-sm font-medium text-snow">
            Ditt terningkast
          </h2>
          <span className="flex items-center gap-1.5 rounded-full bg-white/5 px-2.5 py-1 text-xs font-medium text-pine-300">
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 fill-none stroke-current" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="7" width="10" height="7" rx="1.5" />
              <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
            </svg>
            Låst
          </span>
        </div>

        {rating ? (
          <>
            <div className="flex items-center gap-3">
              <Die value={rating.score} tone="gold" className="size-12" />
              <p className="font-display text-2xl text-gold-300">
                <span className="sr-only">Terningkast </span>
                {rating.score}
              </p>
            </div>
            {rating.comment && (
              <blockquote className="rounded-xl bg-pine-950/60 px-4 py-3 text-snow/90 italic">«{rating.comment}»</blockquote>
            )}
            {tags.length > 0 && (
              <ul aria-label="Dine stikkord" className="flex flex-wrap gap-1.5">
                {tags.map((tag) => (
                  <li key={tag} className="rounded-full border border-white/10 bg-pine-900/60 px-3 py-1 text-[13px] font-medium text-snow">
                    {tagLabel(tag)}
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <p className="text-pine-300">Du rakk ikke å gi terningkast på denne ølen.</p>
        )}

        <p className="text-center text-sm text-pine-300">Ølen er avslørt, så vurderingen kan ikke endres lenger.</p>
      </section>
    </Card>
  )
}

/** The group average counts up once the beer is revealed (after the name flips in). */
const RevealedAverage = ({ value }: { value: number }) => {
  const [started, setStarted] = useState(false)
  useEffect(() => {
    const timer = window.setTimeout(() => setStarted(true), 500)
    return () => window.clearTimeout(timer)
  }, [])
  return <>{formatScore(useCountUpWhen(value, started, 1000))}</>
}
