import { useEffect, useRef, useState } from 'react';
import type { PartyLink } from '@/platform/multiplayer/partyLink';
import type { PartyRoom } from '@/platform/multiplayer/protocol';
import { REACTIONS } from '@/platform/multiplayer/protocol';
import { Avatar } from '@/components/Avatar';

interface Bubble {
  key: number;
  from: string;
  n: number;
  x: number;
}

const COOLDOWN_MS = 350;

/** Caras que suben por la pantalla. Es la única forma de decirse algo: no hay chat. */
export function Reactions({ link, room, self, open }: { link: PartyLink; room: PartyRoom; self: string; open: boolean }) {
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const next = useRef(0);
  const last = useRef(0);
  useEffect(() => link.onLive((event) => {
    if (event.t !== 'react') return;
    const key = next.current++;
    setBubbles((now) => [...now.slice(-14), { key, from: event.from, n: event.n, x: (key * 29) % 80 }]);
    setTimeout(() => setBubbles((now) => now.filter((bubble) => bubble.key !== key)), 2600);
  }), [link]);

  const react = (n: number) => {
    if (performance.now() - last.current < COOLDOWN_MS) return;
    last.current = performance.now();
    link.act({ t: 'react', n });
  };
  return (
    <>
      <div className="party-bubbles" aria-hidden>
        {bubbles.map(({ key, from, n, x }) => {
          const player = room.players.find(({ id }) => id === from);
          return <span key={key} style={{ left: `${10 + x}%` }}>{REACTIONS[n]}{player && from !== self && <Avatar id={player.avatar} size={24} />}</span>;
        })}
      </div>
      {open && room.players.length > 1 && (
        <div className="party-react" role="group" aria-label="Reaccionar">
          {REACTIONS.map((face, n) => <button key={face} type="button" aria-label={`Enviar ${face}`} onClick={() => react(n)}>{face}</button>)}
        </div>
      )}
    </>
  );
}
