import type { ReactNode } from 'react';
import { Play, Swords } from 'lucide-react';
import type { GameEntry } from '@/platform/registry/types';
import type { GameSession } from '@/platform/session/types';
import { boardName, formatScore } from '@/platform/registry/score';

interface Props {
  game: GameEntry;
  session: GameSession;
  best: number | null;
  onPlay: () => void;
  /** Selector de niveles: va antes de las instrucciones si ya has jugado. */
  children?: ReactNode;
}

export function StartScreen({ game, session, best, onPlay, children }: Props) {
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const hints = touch && game.controls.touch.length > 0 ? game.controls.touch : game.controls.desktop;
  const { challenge } = session;
  return (
    <div className="kit-screen kit-start">
      <img className="kit-screen__cover" src={game.coverUrl} alt="" />
      <div className="kit-panel">
        <h2 className="kit-title">{game.title}</h2>
        <p className="kit-lead">{game.tagline}</p>
        {challenge && (
          <p className="kit-challenge">
            <Swords aria-hidden size={18} />
            <span>
              <strong>{challenge.from}</strong> te reta: supera {formatScore(challenge.score, game.score.format)}
              {boardName(game.score, challenge.board) && ` en ${boardName(game.score, challenge.board)}`}
            </span>
          </p>
        )}
        {best !== null && children}
        <ol className="kit-howto">
          {game.howToPlay.map((line) => <li key={line}>{line}</li>)}
        </ol>
        <dl className="kit-controls">
          {hints.map((hint) => (
            <div key={hint.input}>
              <dt>{hint.input}</dt>
              <dd>{hint.action}</dd>
            </div>
          ))}
        </dl>
        {best === null && children}
        <div className="kit-actions">
          <button type="button" className="button button--primary button--large" onClick={onPlay}>
            <Play aria-hidden size={20} fill="currentColor" /> Jugar
          </button>
          {best !== null && <span className="kit-best">Tu récord: <strong>{formatScore(best, game.score.format)}</strong></span>}
        </div>
      </div>
    </div>
  );
}
