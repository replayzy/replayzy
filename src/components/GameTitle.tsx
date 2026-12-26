import type { GameEntry } from '@/platform/registry/types';

/** El logotipo del juego, o su título escrito si no tiene. */
export const GameTitle = ({ game, eager = false }: { game: GameEntry; eager?: boolean }) =>
  game.logoUrl ? <img className="game-title" src={game.logoUrl} alt={game.title} loading={eager ? 'eager' : 'lazy'} decoding="async" /> : <span className="game-title">{game.title}</span>;
