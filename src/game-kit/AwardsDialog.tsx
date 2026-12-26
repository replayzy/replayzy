import type { Ref, RefObject } from 'react';
import { Lock, Trophy, X } from 'lucide-react';
import type { GameEntry } from '@/platform/registry/types';
import type { GameSession } from '@/platform/session/types';
import { formatScore, MAIN_BOARD, variantBoard } from '@/platform/registry/score';
import { awardsOf } from './awards';

interface Props {
  ref: RefObject<HTMLDialogElement | null> & Ref<HTMLDialogElement>;
  game: GameEntry;
  session: GameSession;
  earned: string[];
}

/** Vitrina del juego: tus marcas en cada modo y los logros, con lo que falta para cada uno. */
export function AwardsDialog({ ref, game, session, earned }: Props) {
  const boards = [
    ...(game.score.boards ? Object.entries(game.score.boards) : [[MAIN_BOARD, game.variants?.length ? 'Clásico' : 'Récord'] as const]),
    ...(game.variants ?? []).map(({ id, name }) => [variantBoard(id), name] as const),
  ].flatMap(([board, name]) => {
    const value = session.best(board);
    return value === null ? [] : [{ name, value }];
  });
  return (
    <dialog ref={ref} className="kit-panel kit-help" aria-label={`Logros de ${game.title}`}>
      <button type="button" className="kit-round kit-help__close" aria-label="Cerrar" onClick={() => ref.current?.close()}><X aria-hidden size={22} /></button>
      <h3 className="kit-title">Logros</h3>
      <ul className="kit-awards">
        {awardsOf(game).map(({ id, name, hint }) => {
          const done = earned.includes(id);
          return (
            <li key={id} data-done={done || undefined}>
              <span className="kit-awards__icon">{done ? <Trophy aria-hidden size={22} /> : <Lock aria-hidden size={18} />}</span>
              <span><strong>{name}</strong><small>{hint}{done && <span className="visually-hidden"> (conseguido)</span>}</small></span>
            </li>
          );
        })}
      </ul>
      {boards.length > 0 && (
        <dl className="kit-stats kit-stats--boards">
          {boards.map(({ name, value }) => <div key={name}><dt>{name}</dt><dd>{formatScore(value, game.score.format)}</dd></div>)}
        </dl>
      )}
    </dialog>
  );
}
