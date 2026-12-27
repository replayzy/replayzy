import { useEffect } from 'react';
import type { GameEntry } from '@/platform/registry/types';
import { compareMarks } from '@/platform/multiplayer/party';
import type { PartyLink, PartyState } from '@/platform/multiplayer/partyLink';
import type { Mark, PartyRoom } from '@/platform/multiplayer/protocol';
import { formatScore } from '@/platform/registry/score';
import { Avatar } from '@/components/Avatar';
import { playSound } from '../audio';
import { useSecondsUntil } from './Lobby';
import { Backdrop } from './PartyLayer';
import type { RoundStage } from './usePartyRound';

interface Props {
  game: GameEntry;
  link: PartyLink;
  state: PartyState;
  room: PartyRoom;
  stage: RoundStage;
}

export function markText(game: GameEntry, mark: Mark | null, waiting = '…'): string {
  if (!mark) return waiting;
  if (mark.stars !== null && (mark.stars > 0 || !mark.score)) return '★'.repeat(mark.stars) || '—';
  if (mark.score === null) return mark.done ? '—' : waiting;
  return formatScore(mark.score, game.score.format);
}

/** Lo que se ve durante la ronda: cuenta atrás, cómo van los demás y la espera al terminar. */
export function RoundView({ game, link, state, room, stage }: Props) {
  const toGo = useSecondsUntil(state.goAt);
  const left = useSecondsUntil(state.endsAt);
  const { players, pair } = room;
  const self = players.find(({ id }) => id === state.self);
  const compare = compareMarks(game.score.order);
  const racing = players.filter((player) => player.playing).toSorted((a, b) => compare(a.mark, b.mark));

  useEffect(() => {
    if (stage === 'hold' && toGo > 0 && toGo <= 3) playSound('tap');
  }, [stage, toGo]);

  if (stage === 'handoff') {
    return (
      <Backdrop game={game}>
        <div className="kit-panel kit-panel--small">
          <p className="party-hint">Ronda {room.round} de {room.settings.rounds}</p>
          {self && <Avatar id={self.avatar} size={92} />}
          <h2 className="kit-title">Le toca a {self?.name}</h2>
          <button type="button" className="kit-play" onClick={() => link.ready()}>¡Listo!</button>
        </div>
      </Backdrop>
    );
  }

  const names = pair?.map((id) => players.find((player) => player.id === id)?.name ?? '');
  const waiting = !pair && (stage === 'sent' || stage === 'idle') && !state.local;
  return (
    <>
      {stage === 'hold' && (
        <div className="party-count" role="status">
          <p>{names ? names.join(' contra ') : `Ronda ${room.round} de ${room.settings.rounds}`}</p>
          <strong key={toGo}>{toGo > 3 ? '¿Listos?' : toGo || '¡Ya!'}</strong>
        </div>
      )}
      {state.endsAt !== null && stage === 'live' && <p className="party-clock" data-hot={left <= 10 || undefined} aria-label={`Quedan ${left} segundos`}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</p>}
      {!state.local && !pair && stage === 'live' && (
        <ol className="party-strip" aria-label="Cómo van">
          {racing.map((player) => (
            <li key={player.id} data-me={player.id === state.self || undefined} data-done={player.mark?.done || undefined}>
              <Avatar id={player.avatar} size={26} /><span>{markText(game, player.mark)}</span>
            </li>
          ))}
        </ol>
      )}
      {pair && !state.local && !pair.includes(state.self) && <p className="party-watch">Estás mirando. Tu turno llegará.</p>}
      {waiting && (
        <div className="kit-screen">
          <div className="kit-panel kit-panel--small party-wait" role="status">
            <h2 className="kit-title">{self?.playing ? '¡Terminado!' : 'Entras en la próxima'}</h2>
            <ol className="party-table">
              {racing.map((player) => (
                <li key={player.id} data-me={player.id === state.self || undefined}>
                  <Avatar id={player.avatar} size={36} />
                  <span>{player.name}</span>
                  <strong>{markText(game, player.mark)}</strong>
                  <small>{player.mark?.done ? 'Listo' : player.online ? 'Jugando' : 'Sin conexión'}</small>
                </li>
              ))}
            </ol>
            {state.self === room.host && <button type="button" className="button button--ghost" onClick={() => link.act({ t: 'close' })}>Cerrar la ronda ya</button>}
          </div>
        </div>
      )}
    </>
  );
}
