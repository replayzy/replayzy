import type { GameEntry } from '@/platform/registry/types';
import { GameCard } from './GameCard';

export function GameGrid({ games, note }: { games: readonly GameEntry[]; note?: (game: GameEntry) => string | undefined }) {
  return (
    <ul className="game-grid">
      {games.map((game) => <li key={game.id}><GameCard game={game} note={note?.(game)} /></li>)}
    </ul>
  );
}
