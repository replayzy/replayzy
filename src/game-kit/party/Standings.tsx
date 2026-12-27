import { useEffect, useRef, useState } from 'react';
import { ArrowRight, RotateCcw, Trophy } from 'lucide-react';
import type { GameEntry } from '@/platform/registry/types';
import { teamPoints } from '@/platform/multiplayer/party';
import type { PartyLink, PartyState } from '@/platform/multiplayer/partyLink';
import type { PartyPlayer, PartyRoom } from '@/platform/multiplayer/protocol';
import { Avatar } from '@/components/Avatar';
import type { Award } from '../awards';
import type { LevelSet } from '../types';
import { levelFor } from './levelFor';
import { TEAM_NAMES } from './Lobby';
import { markText } from './RoundView';
import { LOCALE } from '@/i18n/lang';

interface Props {
  game: GameEntry;
  levels: LevelSet | undefined;
  link: PartyLink;
  state: PartyState;
  room: PartyRoom;
  onExit: () => void;
  onWin: () => Award[];
}

const number = new Intl.NumberFormat(LOCALE);

/** Quién ha ganado la ronda y, al final, el podio. */
export function Standings({ game, levels, link, state, room, onExit, onWin }: Props) {
  const { players, settings, round, pair } = room;
  const final = room.phase === 'final';
  const isHost = state.local || state.self === room.host;
  const host = players.find(({ id }) => id === room.host)?.name;
  const teams = settings.mode === 'equipos' ? teamPoints(players) : null;
  const table = players.toSorted((a, b) => b.points - a.points);
  const top = table[0]?.points ?? 0;
  const champions = teams
    ? players.filter(({ team }) => teams[team] === Math.max(...teams))
    : table.filter(({ points }) => points === top && top > 0);
  const roundWinners = players.filter(({ place, gained }) => place === 1 && gained > 0);
  const enough = players.filter(({ online }) => online).length >= 2;

  const [awards, setAwards] = useState<Award[]>([]);
  const won = final && !state.local && champions.some(({ id }) => id === state.self) && champions.length < players.length;
  const winRef = useRef(onWin);
  useEffect(() => {
    if (won) setAwards(winRef.current());
  }, [won]);

  const tied = teams ? teams[0] === teams[1] : champions.length > 1;
  const title = final
    ? champions.length === 0 || (teams && tied) ? '¡Empate!' : teams ? `¡Ganan los ${TEAM_NAMES[teams[0] > teams[1] ? 0 : 1].toLowerCase()}!` : tied ? `Empatan ${list(champions)}` : `¡Gana ${champions[0]!.name}!`
    : pair ? (roundWinners.length === 1 ? `Punto para ${roundWinners[0]!.name}` : 'Tablas') : roundWinners.length === 0 ? 'Nadie puntúa' : `${roundWinners.length > 1 ? 'Empatan' : 'Primero,'} ${list(roundWinners)}`;

  return (
    <div className="kit-screen party-result">
      {final && champions.length > 0 && <Confetti />}
      <div className="kit-panel">
        <p className="party-hint">{final ? 'Resultado final' : `${pair ? 'Duelo' : 'Ronda'} ${round} de ${settings.rounds}`}</p>
        <h2 className="kit-title">{title}</h2>
        {awards.map(({ id, name }) => <p key={id} className="kit-award"><Trophy aria-hidden size={20} /> <span>Logro: <strong>{name}</strong></span></p>)}
        {teams && (
          <p className="party-teams"><span data-team="0">{TEAM_NAMES[0]} <strong>{number.format(teams[0])}</strong></span><span data-team="1">{TEAM_NAMES[1]} <strong>{number.format(teams[1])}</strong></span></p>
        )}
        <ol className="party-table">
          {table.map((player) => (
            <li key={player.id} data-me={player.id === state.self && !state.local || undefined} data-team={teams ? player.team : undefined}>
              <b>{1 + table.findIndex(({ points }) => points === player.points)}</b>
              <Avatar id={player.avatar} size={36} />
              <span>{player.name}</span>
              {!pair && <small>{player.playing ? markText(game, player.mark, '—') : ''}</small>}
              <strong>{player.points} <em>pts</em>{player.gained > 0 && <i>+{player.gained}</i>}</strong>
            </li>
          ))}
        </ol>
        <div className="kit-actions">
          {isHost ? (final ? (
            <button type="button" className="button button--primary" onClick={() => link.act({ t: 'lobby' })}><RotateCcw aria-hidden size={18} /> Otra Party</button>
          ) : (
            <button type="button" className="button button--primary" disabled={!enough} onClick={() => link.act({ t: 'start', level: levelFor(levels, settings, round + 1) })}>
              {enough ? 'Siguiente ronda' : 'Falta gente'} <ArrowRight aria-hidden size={18} />
            </button>
          )) : <p className="kit-lead" role="status">{host} decide cuándo seguir</p>}
          <button type="button" className="button button--ghost" onClick={onExit}>Salir</button>
        </div>
      </div>
    </div>
  );
}

const list = (players: readonly PartyPlayer[]) => new Intl.ListFormat(LOCALE).format(players.map(({ name }) => name));

function Confetti() {
  return <div className="party-confetti" aria-hidden>{Array.from({ length: 28 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 9) * 0.17}s`, animationDuration: `${2.4 + (i % 5) * 0.35}s` }} />)}</div>;
}
