import { useEffect, useState, type FormEvent } from 'react'
import { useSubmitRatingMutation } from '../../api/mutations'
import type { TastingData } from '../../api/queries'
import { BeerHero } from '../../components/BeerHero'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { DiceRating } from '../../components/DiceRating'
import { TagPicker } from '../../components/TagPicker'
import { ratingTags, topTags } from '../../lib/tags'
import { TopTags } from '../../components/TopTags'
import { Die } from '../../components/Die'
import { ErrorText } from '../../components/Layout'
import { formatScore } from '../../lib/format'
import { useCountUpWhen } from '../../lib/useCountUp'
import type { Beer, Participant, Rating } from '../../lib/types'
import { GuessCard } from './GuessCard'
import { GuessVerdict } from './GuessVerdict'

const COMMENT_MAX = 280

interface TastingScreenProps {
  data: TastingData
  me: Participant
}

/** The main screen during tasting: the current beer and your dice score. */
export const TastingScreen = ({ data, me }: TastingScreenProps) => {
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

  return (
    <div className="flex flex-col gap-4">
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

      {data.session.blind && beer.revealed && (
        <GuessVerdict key={`verdict-${beer.id}`} beer={beer} options={guessOptions} guesses={data.guesses} participantId={me.id} />
      )}

      {/* Remount the form for every new beer so it starts empty. */}
      <RatingForm key={beer.id} beer={beer} participantId={me.id} existing={myRating} />

      {data.session.blind && data.beers.length > 1 && (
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

const RatingForm = ({ beer, participantId, existing }: RatingFormProps) => {
  const [score, setScore] = useState<number | null>(existing?.score ?? null)
  const [comment, setComment] = useState(existing?.comment ?? '')
  const savedTags = existing ? ratingTags(existing) : []
  const [tags, setTags] = useState<string[]>([...savedTags])
  const submit = useSubmitRatingMutation()

  const tagsChanged = tags.length !== savedTags.length || tags.some((tag) => !savedTags.includes(tag))
  const isDirty = score !== (existing?.score ?? null) || comment.trim() !== (existing?.comment ?? '') || tagsChanged

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (score === null) return
    submit.mutate({ participantId, beerId: beer.id, score, comment: comment.trim(), tags })
  }

  return (
    <Card>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <DiceRating value={score} onChange={setScore} disabled={submit.isPending} />

        <div className="flex flex-col gap-2">
          <label htmlFor="rating-comment" className="text-sm font-medium text-pine-300">
            Beskrivelse <span className="text-pine-300/60">(valgfritt)</span>
          </label>
          <textarea
            id="rating-comment"
            value={comment}
            onChange={(event) => setComment(event.target.value)}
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

        <TagPicker value={tags} onChange={setTags} disabled={submit.isPending} variant="scroll" />

        <ErrorText error={submit.error} />

        <Button
          type="submit"
          size="lg"
          fullWidth
          variant={existing && !isDirty ? 'secondary' : 'primary'}
          disabled={score === null || submit.isPending || !isDirty}
          className="disabled:opacity-60"
        >
          {submit.isPending ? 'Lagrer …' : existing ? (isDirty ? 'Oppdater terningkast' : 'Lagret') : 'Lagre terningkast'}
        </Button>

        {existing && !isDirty && (
          <p className="text-center text-sm text-gold-300" role="status">
            <span aria-hidden="true">✓ </span>Lagret! Du kan endre helt til neste øl starter.
          </p>
        )}
      </form>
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
