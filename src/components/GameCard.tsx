import { Link } from 'react-router';
import type { GameEntry } from '@/platform/registry/types';
import { CATEGORIES } from '@/platform/registry/categories';
import { CategoryIcon } from './CategoryIcon';
import { FavoriteButton } from './FavoriteButton';
import { GameTitle } from './GameTitle';
import { worldStyle } from './worldStyle';

/** La caja de un juego: su portada con su logotipo. */
export function GameCard({ game }: { game: GameEntry }) {
  return (
    <article className="game-card" style={worldStyle(game)}>
      <Link to={`/games/${game.slug}`} className="game-card__link">
        <span className="game-card__cover">
          <img src={game.coverUrl} alt="" width={800} height={500} loading="lazy" decoding="async" />
          <h3><GameTitle game={game} /></h3>
          {game.status === 'beta' && <span className="tag tag--small">Beta</span>}
        </span>
        <span className="game-card__body">
          <span>{game.tagline}</span>
          <small><CategoryIcon id={game.category} size={16} /> {CATEGORIES[game.category].name}</small>
        </span>
      </Link>
      <FavoriteButton game={game} />
    </article>
  );
}
