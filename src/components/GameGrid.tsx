import type { GameEntry } from '@/platform/registry/types';
import { GameCard } from './GameCard';

export function GameGrid({ games }: { games: readonly GameEntry[] }) {
  return (
    <ul className="game-grid">
      {games.map((game) => <li key={game.id}><GameCard game={game} /></li>)}
    </ul>
  );
}
