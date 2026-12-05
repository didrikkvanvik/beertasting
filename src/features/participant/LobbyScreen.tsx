import { useSetAvatarMutation } from '../../api/mutations'
import type { TastingData } from '../../api/queries'
import { Avatar } from '../../components/Avatar'
import { Card, Eyebrow } from '../../components/Card'
import { ErrorText } from '../../components/Layout'
import { PhotoPicker } from '../../components/PhotoPicker'
import { avatarUrl } from '../../lib/avatar'
import { usePhoto } from '../../lib/usePhoto'
import type { Participant } from '../../lib/types'

interface LobbyScreenProps {
  data: TastingData
  me: Participant
}

/** Waiting room until the host starts the tasting. */
export const LobbyScreen = ({ data, me }: LobbyScreenProps) => (
  <div className="flex flex-col gap-4 animate-rise">
    <Card className="text-center">
      <MyPhoto me={me} />
      <Eyebrow className="mt-4">Hei, {me.name}!</Eyebrow>
      <h1 className="mt-3 font-display text-3xl font-semibold">Snart smaker vi</h1>
      <p className="mt-2 text-pine-300">Verten starter kvelden straks. Hold telefonen klar og glasset tomt.</p>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <Stat value={data.beers.length} label="juleøl i kveld" />
        <Stat value={data.participants.length} label="smakere" />
      </div>
      {data.session.blind && (
        <p className="mt-5 rounded-xl bg-berry-500/15 px-4 py-3 text-sm text-berry-400">
          Blindsmaking: Navnet på ølen avsløres etter at alle har ratet.
        </p>
      )}
    </Card>

    <Card aria-labelledby="who-is-here">
      <h2 id="who-is-here" className="text-base font-semibold">
        Hvem er her?
      </h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {data.participants.map((participant) => (
          <li
            key={participant.id}
            className={
              participant.id === me.id
                ? 'flex items-center gap-2 rounded-full bg-gold-500 py-1 pr-3 pl-1 text-sm font-semibold text-pine-950'
                : 'flex items-center gap-2 rounded-full bg-white/8 py-1 pr-3 pl-1 text-sm'
            }
          >
            <Avatar participant={participant} size="sm" />
            {participant.name}
          </li>
        ))}
      </ul>
    </Card>
  </div>
)

const Stat = ({ value, label }: { value: number; label: string }) => (
  <div className="rounded-xl bg-pine-950/50 p-4">
    <p className="font-display text-4xl font-semibold text-gold-400">{value}</p>
    <p className="text-sm text-pine-300">{label}</p>
  </div>
)

/** Lets a guest add or retake their selfie. Guests without a photo get a gentle, optional nudge. */
export const MyPhoto = ({ me }: { me: Participant }) => {
  const photo = usePhoto()
  const setAvatar = useSetAvatarMutation()
  const currentUrl = photo.previewUrl ?? (me.avatar_path ? avatarUrl(me.avatar_path) : null)

  const handlePick = async (file: File) => {
    const compressed = await photo.pick(file)
    if (compressed) setAvatar.mutate({ participantId: me.id, photo: compressed })
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <PhotoPicker
        previewUrl={currentUrl}
        onPick={(file) => void handlePick(file)}
        busy={photo.isProcessing || setAvatar.isPending}
        label={currentUrl ? 'Ta nytt bilde' : 'Legg til selfie'}
      />
      <ErrorText error={photo.error ?? setAvatar.error} />
      {!currentUrl && <p className="text-center text-sm text-gold-300">Valgfritt: et bilde vises i ruletten og kåringene. Uten bilde brukes initialene dine.</p>}
    </div>
  )
}
