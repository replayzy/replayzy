import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { GameEntry } from '@/platform/registry/types';
import type { GameSession } from '@/platform/session/types';
import type { PartyLink, PartyState } from '@/platform/multiplayer/partyLink';
import type { PartyError } from '@/platform/multiplayer/protocol';
import type { Award } from '../awards';
import type { LevelSet } from '../types';
import { Lobby } from './Lobby';
import { Pranks } from './Pranks';
import { Reactions } from './Reactions';
import { RoundView } from './RoundView';
import { Standings } from './Standings';
import { Setup } from './Setup';
import type { RoundStage } from './usePartyRound';

interface Props {
  game: GameEntry;
  session: GameSession;
  levels: LevelSet | undefined;
  link: PartyLink | null;
  state: PartyState | null;
  stage: RoundStage;
  onLink: (link: PartyLink) => void;
  onExit: () => void;
  onWin: () => Award[];
}

const ERRORS: Record<PartyError | 'offline', string> = {
  no_room: 'Esa sala no existe o ya se ha cerrado. Comprueba el código.',
  full: 'La sala está llena: caben ocho personas.',
  kicked: 'Quien creó la sala te ha sacado de ella.',
  too_many: 'Demasiados intentos seguidos. Espera un poco y prueba otra vez.',
  bad_request: 'Algo no ha ido bien. Prueba otra vez.',
  closed: 'La sala se ha cerrado.',
  offline: 'No conseguimos conectar. Revisa tu conexión y prueba otra vez.',
};

/** Todo lo que se ve de una Party por encima del juego: entrar, esperar, competir y celebrar. */
export function PartyLayer({ game, session, levels, link, state, stage, onLink, onExit, onWin }: Props) {
  const room = state?.room ?? null;
  const code = room?.code ?? '';
  const { showRoom } = session;
  const showRef = useRef(showRoom);
  useEffect(() => {
    showRef.current = showRoom;
  }, [showRoom]);
  useEffect(() => {
    if (code) showRef.current(code);
  }, [code]);

  if (!link || !state) return <Setup game={game} session={session} onLink={onLink} onExit={onExit} />;
  if (state.status === 'closed') {
    return (
      <Backdrop game={game}>
        <div className="kit-panel kit-panel--small" role="alert">
          <h2 className="kit-title">Vaya</h2>
          <p className="kit-lead">{ERRORS[state.error ?? 'closed']}</p>
          <button type="button" className="button button--primary" onClick={onExit}>Volver al menú</button>
        </div>
      </Backdrop>
    );
  }
  if (!room) {
    return (
      <Backdrop game={game}>
        <div className="kit-panel kit-panel--small" role="status">
          <h2 className="kit-title">{state.status === 'waking' ? 'Preparando la sala' : 'Entrando'}<Dots /></h2>
          {state.status === 'waking' && <p className="kit-lead">Si hace rato que nadie juega, la sala tarda hasta un minuto en abrirse. Solo pasa la primera vez.</p>}
          <button type="button" className="button button--ghost" onClick={onExit}>Cancelar</button>
        </div>
      </Backdrop>
    );
  }

  const playing = room.phase === 'playing';
  return (
    <>
      {room.phase === 'lobby' && <Backdrop game={game}><Lobby game={game} levels={levels} link={link} state={state} room={room} onExit={onExit} /></Backdrop>}
      {playing && <RoundView game={game} link={link} state={state} room={room} stage={stage} />}
      {(room.phase === 'ranking' || room.phase === 'final') && (
        <Standings key={room.round} game={game} levels={levels} link={link} state={state} room={room} onExit={onExit} onWin={onWin} />
      )}
      <Pranks link={link} state={state} room={room} live={stage === 'live'} reducedMotion={session.reducedMotion} />
      {!state.local && <Reactions link={link} room={room} self={state.self} open={room.phase !== 'playing' || stage === 'sent' || stage === 'idle'} />}
      {state.status === 'lost' && <p className="party-lost" role="status">Se ha cortado la conexión. Volviendo a entrar<Dots /></p>}
    </>
  );
}

export function Backdrop({ game, children }: { game: GameEntry; children: ReactNode }) {
  return (
    <div className="kit-screen party-screen">
      <img className="party-screen__cover" src={game.coverUrl} alt="" />
      {children}
    </div>
  );
}

function Dots() {
  const [n, setN] = useState(1);
  useEffect(() => {
    const timer = setInterval(() => setN((now) => (now % 3) + 1), 500);
    return () => clearInterval(timer);
  }, []);
  return <span aria-hidden className="party-dots">{'.'.repeat(n)}</span>;
}
