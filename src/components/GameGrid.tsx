import type { GameEntry } from '@/platform/registry/types';
import { GameCard } from './GameCard';

export function GameGrid({ games, category }: { games: readonly GameEntry[]; category?: boolean }) {
  return (
    <ul className="game-grid">
      {games.map((game) => <li key={game.id}><GameCard game={game} category={category} /></li>)}
    </ul>
  );
}
