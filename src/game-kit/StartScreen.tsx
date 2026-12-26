import { useRef } from 'react';
import type { ReactNode } from 'react';
import { CircleHelp, Play, Swords, Turtle, X } from 'lucide-react';
import type { GameEntry } from '@/platform/registry/types';
import type { GameSession } from '@/platform/session/types';
import { boardName, formatScore } from '@/platform/registry/score';

interface Props {
  game: GameEntry;
  session: GameSession;
  best: number | null;
  /** Muestra el interruptor del modo tranquilo. */
  calm: boolean;
  onPlay: () => void;
  /** Selector de niveles. */
  children?: ReactNode;
}

/** Menú del juego: su portada, su logotipo y un botón enorme. Lo demás está a un toque. */
export function StartScreen({ game, session, best, calm, onPlay, children }: Props) {
  const help = useRef<HTMLDialogElement>(null);
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const hints = touch && game.controls.touch.length > 0 ? game.controls.touch : game.controls.desktop;
  const { challenge } = session;
  return (
    <div className="kit-screen kit-start">
      <img className="kit-start__cover" src={game.coverUrl} alt="" />
      <div className="kit-menu">
        <h2 className="kit-logo">{game.logoUrl ? <img src={game.logoUrl} alt={game.title} /> : game.title}</h2>
        <div className="kit-dock">
          {challenge && (
            <p className="kit-challenge">
              <Swords aria-hidden size={20} />
              <span>
                <strong>{challenge.from}</strong> te reta: supera {formatScore(challenge.score, game.score.format)}
                {boardName(game.score, challenge.board) && ` en ${boardName(game.score, challenge.board)}`}
              </span>
            </p>
          )}
          {children}
          <div className="kit-start__actions">
            <button type="button" className="kit-play" onClick={onPlay}>
              <Play aria-hidden size={26} fill="currentColor" /> <span>Jugar</span>
            </button>
            <button type="button" className="kit-round" aria-label="Cómo se juega" title="Cómo se juega" onClick={() => help.current?.showModal()}>
              <CircleHelp aria-hidden size={26} />
            </button>
            {calm && (
              <button type="button" className="kit-round" aria-pressed={session.calm} aria-label="Modo tranquilo" title="Modo tranquilo: todo va más despacio" onClick={() => session.setCalm(!session.calm)}>
                <Turtle aria-hidden size={26} />
              </button>
            )}
          </div>
          <p className="kit-start__note" aria-live="polite">
            {calm && session.calm
              ? `Modo tranquilo: todo va más despacio${game.score.format === 'stars' ? '.' : ' y no cuenta para el récord.'}`
              : best !== null && <>Tu récord: <strong>{formatScore(best, game.score.format)}</strong></>}
          </p>
        </div>
      </div>
      <dialog ref={help} className="kit-panel kit-help" aria-label={`Cómo se juega a ${game.title}`}>
        <button type="button" className="kit-round kit-help__close" aria-label="Cerrar" onClick={() => help.current?.close()}><X aria-hidden size={22} /></button>
        <h3 className="kit-title">Cómo se juega</h3>
        <ol className="kit-howto">{game.howToPlay.map((line) => <li key={line}>{line}</li>)}</ol>
        <dl className="kit-controls">
          {hints.map((hint) => <div key={hint.input}><dt>{hint.input}</dt><dd>{hint.action}</dd></div>)}
        </dl>
      </dialog>
    </div>
  );
}
