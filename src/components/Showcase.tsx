import { useState } from 'react';
import { Link } from 'react-router';
import { Play } from 'lucide-react';
import type { GameEntry } from '@/platform/registry/types';
import { GameTitle } from './GameTitle';
import { worldStyle } from './worldStyle';

/**
 * Escaparate de la portada: un juego a lo grande y la estantería con los demás.
 * Con ratón o teclado, pasar por una caja la enseña arriba; al pulsarla se juega.
 */
export function Showcase({ games, initial }: { games: readonly GameEntry[]; initial: GameEntry }) {
  const [chosen, setChosen] = useState<GameEntry | null>(null);
  const game = chosen ?? initial;
  return (
    <div className="showcase" style={worldStyle(game)}>
      <div className="showcase__scene" key={game.id}>
        <img className="showcase__cover" src={game.coverUrl} alt="" width={800} height={500} fetchPriority="high" />
        <div className="showcase__text">
          <h2><GameTitle game={game} eager /></h2>
          <p>{game.tagline}</p>
          <Link className="showcase__play" to={`/games/${game.slug}`} aria-label={`Jugar a ${game.title}`}><Play aria-hidden size={26} fill="currentColor" /> Jugar</Link>
        </div>
      </div>
      <ul className="shelf" aria-label="Juegos">
        {games.map((item) => (
          <li key={item.id} style={worldStyle(item)}>
            <Link
              to={`/games/${item.slug}`}
              data-active={item.id === game.id || undefined}
              onPointerEnter={(event) => event.pointerType === 'mouse' && setChosen(item)}
              onFocus={() => setChosen(item)}
            >
              <img className="shelf__cover" src={item.coverUrl} alt="" width={800} height={500} />
              <GameTitle game={item} eager />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
