import { Link } from 'react-router';
import type { GameEntry } from '@/platform/registry/types';
import { worldStyle } from './worldStyle';

export type TileSize = 's' | 'm' | 'l';

/** Un juego en el mosaico: solo su dibujo. El nombre sale al pasar por encima. */
export function GameTile({ game, size = 's', eager }: { game: GameEntry; size?: TileSize; eager?: boolean }) {
  return (
    <li data-size={size}>
      <Link to={`/games/${game.slug}`} className="tile" style={worldStyle(game)}>
        <img src={game.coverUrl} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" />
        <span>{game.title}</span>
      </Link>
    </li>
  );
}
