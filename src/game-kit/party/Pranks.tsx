import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { WandSparkles } from 'lucide-react';
import type { PartyLink, PartyState } from '@/platform/multiplayer/partyLink';
import type { PartyRoom } from '@/platform/multiplayer/protocol';
import { PRANKS } from '@/platform/multiplayer/protocol';

/** Lo que se lee, en el orden de `PRANKS`. */
const PRANK_TEXTS = ['¡Tinta de {0}!', '¡Niebla de {0}!', '¡Terremoto de {0}!', '¡Apagón de {0}!', '¡Pegatinas de {0}!'];

const RECHARGE_MS = 14_000;
const LASTS_MS = 4200;

interface Props {
  link: PartyLink;
  state: PartyState;
  room: PartyRoom;
  live: boolean;
  reducedMotion: boolean;
}

/** Jugarretas: cada cierto tiempo puedes fastidiar un poco a quien va por delante. */
export function Pranks({ link, state, room, live, reducedMotion }: Props) {
  const enabled = room.settings.pranks && !state.local && !room.pair && live;
  const { self } = state;
  const [hits, setHits] = useState<{ key: number; n: number; from: string }[]>([]);
  const [charge, setCharge] = useState(0);
  const loaded = charge >= 1;

  useEffect(() => link.onLive((event) => {
    if (event.t !== 'prank' || event.to !== self) return;
    const key = Math.random();
    const n = reducedMotion && PRANKS[event.n] === 'terremoto' ? 0 : event.n;
    setHits((now) => [...now.slice(-2), { key, n, from: event.from }]);
    setTimeout(() => setHits((now) => now.filter((hit) => hit.key !== key)), LASTS_MS);
  }), [link, self, reducedMotion]);
  useEffect(() => {
    if (!enabled) return;
    const timer = setInterval(() => setCharge((now) => Math.min(1, now + 250 / RECHARGE_MS)), 250);
    return () => clearInterval(timer);
  }, [enabled]);

  if (!enabled) return null;
  const targets = room.players.filter((player) => player.id !== self && player.playing && !player.mark?.done);
  const fire = () => {
    // La mitad de las veces le cae a quien va primero; el resto, a cualquiera.
    const leader = targets.toSorted((a, b) => (b.mark?.score ?? 0) - (a.mark?.score ?? 0))[0];
    const target = Math.random() < 0.5 ? leader : targets[Math.floor(Math.random() * targets.length)];
    if (!target || !loaded) return;
    link.act({ t: 'prank', n: Math.floor(Math.random() * PRANKS.length), to: target.id });
    setCharge(0);
  };
  return (
    <>
      {hits.map(({ key, n, from }) => (
        <div key={key} className="party-prank" data-kind={PRANKS[n]} aria-hidden>
          {(PRANKS[n] === 'tinta' || PRANKS[n] === 'pegatinas') && Array.from({ length: 7 }, (_, i) => <i key={i} />)}
          <p>{PRANK_TEXTS[n]!.replace('{0}', room.players.find(({ id }) => id === from)?.name ?? '')}</p>
        </div>
      ))}
      {targets.length > 0 && (
        <button type="button" className="party-prank__button" disabled={!loaded} aria-label="Hacer una jugarreta" style={{ '--charge': `${charge * 100}%` } as CSSProperties} onClick={(event) => { fire(); event.currentTarget.blur(); }}>
          <WandSparkles aria-hidden size={26} />
        </button>
      )}
    </>
  );
}
