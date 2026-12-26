import type { GameEntry } from '@/platform/registry/types';
import { boardName, formatScore } from '@/platform/registry/score';
import { usePlayer } from '@/platform/player/usePlayer';

/** Tus marcas en un juego, con las últimas partidas. */
export function PlayerRecords({ game }: { game: GameEntry }) {
  const { records, history } = usePlayer();
  const marks = Object.entries(records[game.id] ?? {});
  const recent = history.filter((item) => item.gameId === game.id).slice(0, 5);
  if (marks.length === 0) return <p className="muted">Tu primera partida pondrá aquí la marca a batir.</p>;
  return (
    <>
      <dl className="records">
        {marks.map(([board, record]) => (
          <div key={board}><dt>{boardName(game.score, board) || 'Récord'}</dt><dd>{formatScore(record.value, game.score.format)}</dd></div>
        ))}
      </dl>
      {recent.length > 1 && (
        <p className="muted">Últimas: {recent.map((item) => formatScore(item.value, game.score.format)).join(' · ')}</p>
      )}
    </>
  );
}
