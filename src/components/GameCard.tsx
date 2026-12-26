import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import type { GameEntry } from '@/platform/registry/types';
import { CATEGORIES } from '@/platform/registry/categories';
import { FavoriteButton } from './FavoriteButton';

interface Props {
  game: GameEntry;
  /** `tile`: portada con el título encima, para mosaicos. */
  variant?: 'card' | 'tile';
  note?: string;
  eager?: boolean;
}

export function GameCard({ game, variant = 'card', note, eager = false }: Props) {
  const category = CATEGORIES[game.category];
  return (
    <article className={`game-card game-card--${variant}`} style={{ '--accent': game.accent } as CSSProperties}>
      <Link to={`/games/${game.slug}`} className="game-card__link">
        <span className="game-card__cover">
          <img src={game.coverUrl} alt="" width={800} height={500} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} decoding="async" />
        </span>
        <span className="game-card__body">
          <h3 className="game-card__title">
            {game.title}
            {game.status === 'beta' && <span className="tag tag--small">Beta</span>}
          </h3>
          {variant === 'tile' && <span className="game-card__tagline">{game.tagline}</span>}
          <span className="game-card__meta">
            <i className="dot" style={{ background: category.color }} />
            {category.name}
            {note && <span className="game-card__note">{note}</span>}
          </span>
        </span>
      </Link>
      <FavoriteButton game={game} />
    </article>
  );
}
