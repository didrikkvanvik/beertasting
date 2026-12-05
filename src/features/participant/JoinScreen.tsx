import { useState, type FormEvent } from 'react'
import { useJoinMutation } from '../../api/mutations'
import { Button } from '../../components/Button'
import { Card, Eyebrow } from '../../components/Card'
import { ErrorText } from '../../components/Layout'
import { PhotoPicker } from '../../components/PhotoPicker'
import { ReclaimCard } from './ReclaimCard'
import type { Participant } from '../../lib/types'
import { usePhoto } from '../../lib/usePhoto'

interface JoinScreenProps {
  onJoined: (participantId: string) => void
  /** Guests already in, so someone on a new browser can pick themselves instead of joining twice. */
  participants?: readonly Participant[]
}

/** First screen for guests: take a selfie, type your name and you're in. */
export const JoinScreen = ({ onJoined, participants = [] }: JoinScreenProps) => {
  const [name, setName] = useState('')
  const join = useJoinMutation()
  const photo = usePhoto()
  const trimmed = name.trim()
  // Two guests with the same name are impossible to tell apart on the wheel and in the awards.
  const nameTaken = participants.some(
    (participant) => participant.name.trim().toLocaleLowerCase('nb') === trimmed.toLocaleLowerCase('nb'),
  )

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!trimmed || nameTaken || !photo.photo) return
    join.mutate({ name: trimmed, photo: photo.photo }, { onSuccess: onJoined })
  }

  return (
    <div className="flex flex-1 flex-col justify-center gap-6 animate-rise">
      <div className="text-center">
        <Eyebrow>Julebord · ølsmaking</Eyebrow>
        <h1 className="mt-3 font-display text-4xl leading-[1.1] font-semibold tracking-tight text-balance">
          Velkommen til juleølsmaking
        </h1>
        <p className="mt-3 text-pine-300">Smak, kast terningen og kår kveldens beste juleøl.</p>
      </div>

      <Card>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <PhotoPicker
            previewUrl={photo.previewUrl}
            onPick={(file) => void photo.pick(file)}
            busy={photo.isProcessing}
            label={photo.previewUrl ? 'Ta nytt bilde' : 'Ta en selfie'}
          />
          <ErrorText error={photo.error} />
          <div className="flex flex-col gap-2">
            <Eyebrow>Bli med</Eyebrow>
            <label htmlFor="participant-name" className="text-base font-semibold">
              Hva heter du?
            </label>
            <input
              id="participant-name"
              name="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={40}
              autoComplete="given-name"
              autoCapitalize="words"
              enterKeyHint="go"
              required
              placeholder="Navnet ditt"
              aria-describedby={nameTaken ? 'participant-name-taken' : undefined}
              className="h-14 rounded-xl border border-white/10 bg-pine-950/60 px-4 text-lg text-snow placeholder:text-pine-300/60 focus:border-gold-500 focus:outline-none"
            />
            {nameTaken && (
              <p id="participant-name-taken" className="text-sm text-gold-300">
                Noen heter allerede {trimmed}. Er det deg, trykk på deg selv under «Allerede med?». Ellers legg til
                etternavn eller forbokstav.
              </p>
            )}
          </div>
          <ErrorText error={join.error} />
          <Button type="submit" size="lg" fullWidth disabled={!trimmed || nameTaken || !photo.photo || join.isPending || photo.isProcessing}>
            {join.isPending ? 'Blir med …' : photo.photo ? 'Bli med' : 'Ta en selfie for å bli med'}
          </Button>
        </form>
      </Card>

      {participants.length > 0 && <ReclaimCard participants={participants} onPick={onJoined} />}
    </div>
  )
}
