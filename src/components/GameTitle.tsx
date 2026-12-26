import type { GameEntry } from '@/platform/registry/types';

/** El logotipo del juego, o su título escrito si no tiene. */
export const GameTitle = ({ game }: { game: GameEntry }) =>
  game.logoUrl ? <img className="game-title" src={game.logoUrl} alt={game.title} /> : <span className="game-title">{game.title}</span>;
