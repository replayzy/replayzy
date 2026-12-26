import { Link } from 'react-router';
import type { GameEntry } from '@/platform/registry/types';
import { CATEGORIES } from '@/platform/registry/categories';
import { FavoriteButton } from './FavoriteButton';
import { worldStyle } from './worldStyle';

interface Props {
  game: GameEntry;
  /** Etiqueta sobre la portada. */
  tag?: string;
  /** Debajo del nombre. Sobra donde todos son de la misma categoría. */
  category?: boolean;
}

/** Un juego en cualquier lista: portada, nombre y categoría, siempre en el mismo sitio. */
export function GameCard({ game, tag = game.status === 'beta' ? 'Beta' : undefined, category = true }: Props) {
  return (
    <article className="game-card" style={worldStyle(game)}>
      <Link to={`/games/${game.slug}`} className="game-card__link">
        <span className="game-card__cover">
          <img src={game.coverUrl} alt="" width={800} height={500} loading="lazy" decoding="async" />
          {game.logoUrl && <img className="game-title" src={game.logoUrl} alt="" loading="lazy" decoding="async" />}
          {tag && <span className="tag tag--small">{tag}</span>}
        </span>
        <h3>{game.title}</h3>
        {category && <small>{CATEGORIES[game.category].name}</small>}
      </Link>
      <FavoriteButton game={game} />
    </article>
  );
}
