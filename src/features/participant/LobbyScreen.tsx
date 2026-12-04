import type { TastingData } from '../../api/queries'
import { Card, Eyebrow } from '../../components/Card'
import type { Participant } from '../../lib/types'

interface LobbyScreenProps {
  data: TastingData
  me: Participant
}

/** Waiting room until the host starts the tasting. */
export const LobbyScreen = ({ data, me }: LobbyScreenProps) => (
  <div className="flex flex-col gap-4 animate-rise">
    <Card className="text-center">
      <Eyebrow>Hei, {me.name}!</Eyebrow>
      <h1 className="mt-3 font-display text-3xl font-black">Snart smaker vi</h1>
      <p className="mt-2 text-pine-300">Verten starter kvelden straks. Hold telefonen klar og glasset tomt.</p>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <Stat value={data.beers.length} label="juleøl i kveld" />
        <Stat value={data.participants.length} label="smakere" />
      </div>
      {data.session.blind && (
        <p className="mt-5 rounded-2xl bg-berry-500/15 px-4 py-3 text-sm text-berry-400">
          <span aria-hidden="true">🙈 </span>Blindsmaking! Navnet på ølen avsløres etter at alle har ratet.
        </p>
      )}
    </Card>

    <Card aria-labelledby="who-is-here">
      <h2 id="who-is-here" className="font-display text-lg font-bold">
        Hvem er her?
      </h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {data.participants.map((participant) => (
          <li
            key={participant.id}
            className={
              participant.id === me.id
                ? 'rounded-full bg-gold-500 px-3 py-1 text-sm font-semibold text-pine-950'
                : 'rounded-full bg-white/8 px-3 py-1 text-sm'
            }
          >
            {participant.name}
          </li>
        ))}
      </ul>
    </Card>
  </div>
)

const Stat = ({ value, label }: { value: number; label: string }) => (
  <div className="rounded-2xl bg-pine-950/50 p-4">
    <p className="font-display text-4xl font-black text-gold-400">{value}</p>
    <p className="text-sm text-pine-300">{label}</p>
  </div>
)
