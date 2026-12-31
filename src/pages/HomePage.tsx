import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router';
import { UsersRound } from 'lucide-react';
import { activeCategories, getGamesByIds, popularGames } from '@/platform/registry/registry';
import { usePlayer } from '@/platform/player/usePlayer';
import { CategoryIcon } from '@/components/CategoryIcon';
import { GameTile } from '@/components/GameTile';
import type { TileSize } from '@/components/GameTile';

const RECENT = 6;
const popular = popularGames();
/** Los rehechos a fondo van en grande, el primero el que más. Entre los demás, uno de cada seis destaca para romper la cuadrícula; al final no, para que acabe recta. */
const sizes = popular.map(({ flagship }, i): TileSize => (i === 0 ? 'l' : flagship || (i % 6 === 2 && i < popular.length - 9) ? 'm' : 's'));
const shelves = activeCategories().toSorted((a, b) => b.count - a.count);

const FAQ: { ask: string; answer: ReactNode }[] = [
  { ask: '¿Es gratis?', answer: 'Sí, todos los juegos. Replayzy se mantiene con publicidad.' },
  { ask: '¿Tengo que instalar algo o registrarme?', answer: 'No. Eliges un juego, pulsas Jugar y empieza, en el móvil o en el ordenador.' },
  { ask: '¿Cómo juego con mis amigos?', answer: <>Abre cualquier juego, pulsa Party y pasa el enlace. <Link to="/friends">Te lo explicamos aquí</Link>.</> },
  { ask: '¿Se guardan mis récords?', answer: 'Sí, en este navegador. Los tienes todos en tu perfil.' },
  { ask: '¿Quién hace los juegos?', answer: <>Nosotros. Cada uno tiene sus reglas, su mundo y su guía con trucos. <Link to="/about">Conoce Replayzy</Link>.</> },
];

export function HomePage() {
  const { recents } = usePlayer();
  const played = getGamesByIds(recents.map((item) => item.gameId)).slice(0, RECENT);

  return (
    <div className="home">
      <h1 className="visually-hidden">Juegos gratis para jugar ahora</h1>
      {played.length > 0 && (
        <section aria-labelledby="again" className="again">
          <h2 id="again">Sigue jugando</h2>
          <ul className="tiles">{played.map((game) => <GameTile key={game.id} game={game} eager />)}</ul>
        </section>
      )}
      <ul className="tiles">
        {popular.map((game, i) => <GameTile key={game.id} game={game} size={sizes[i]!} eager={i < 14} />)}
      </ul>
      <nav aria-label="Categorías">
        <ul className="topics">
          {shelves.map(({ id, name, color, count }) => (
            <li key={id}><Link to={`/categories/${id}`} style={{ '--accent': color } as CSSProperties}><CategoryIcon id={id} size={34} /><strong>{name}</strong><small>{count} juegos</small></Link></li>
          ))}
          <li><Link to="/friends" style={{ '--accent': 'var(--sun)' } as CSSProperties}><UsersRound aria-hidden size={34} /><strong>Con amigos</strong><small>Hasta 8 a la vez</small></Link></li>
        </ul>
      </nav>

      <section className="faq" aria-labelledby="faq">
        <h2 id="faq">¿Primera vez en Replayzy?</h2>
        <dl>{FAQ.map(({ ask, answer }) => <div key={ask}><dt>{ask}</dt><dd>{answer}</dd></div>)}</dl>
      </section>
    </div>
  );
}
