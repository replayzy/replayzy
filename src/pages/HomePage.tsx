import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { activeCategories, games, gamesInCategory, getGamesByIds, popularGames } from '@/platform/registry/registry';
import { gameOfDay, useToday } from '@/platform/registry/daily';
import { usePlayer } from '@/platform/player/usePlayer';
import { CategoryBar } from '@/components/Sidebar';
import { GameCard } from '@/components/GameCard';
import { GameRow } from '@/components/GameRow';

const MOSAIC = 12;
const ONE_BUTTON = 'un botón';
const together = [...popularGames().filter((game) => game.versus), ...popularGames().filter((game) => !game.versus)].slice(0, 10);
const oneButton = popularGames().filter((game) => game.tags.includes(ONE_BUTTON));
const shelves = activeCategories().toSorted((a, b) => b.count - a.count);

const FAQ: { ask: string; answer: ReactNode }[] = [
  { ask: '¿Es gratis?', answer: 'Sí, todos los juegos, y sin anuncios.' },
  { ask: '¿Tengo que instalar algo o registrarme?', answer: 'No. Eliges un juego, pulsas Jugar y empieza, en el móvil o en el ordenador.' },
  { ask: '¿Cómo juego con mis amigos?', answer: <>Abre cualquier juego, pulsa Party y pasa el enlace. <Link to="/friends">Te lo explicamos aquí</Link>.</> },
  { ask: '¿Se guardan mis récords?', answer: 'Sí, en este navegador. Los tienes todos en tu perfil.' },
];

export function HomePage() {
  const { recents } = usePlayer();
  const day = useToday();
  const popular = popularGames();
  const first = (day === null ? undefined : gameOfDay(games, day)) ?? popular[0];
  const mosaic = popular.filter((game) => game !== first).slice(0, MOSAIC - 1);
  const played = getGamesByIds(recents.map((item) => item.gameId));

  return (
    <div className="home">
      <CategoryBar />
      <header className="home__intro">
        <h1>Juegos gratis para jugar ahora</h1>
        <p>Toca uno y empieza. Sin descargas ni registro.</p>
      </header>
      <ul className="mosaic">
        {first && <li><GameCard game={first} tag="Juego del día" /></li>}
        {mosaic.map((game) => <li key={game.id}><GameCard game={game} /></li>)}
      </ul>
      {played.length > 0 && <GameRow title="Sigue jugando" games={played} category />}
      <GameRow title="Para jugar con amigos" games={together} more="/friends" category />
      <GameRow title="Fáciles: con un solo botón" games={oneButton} more={`/games?q=${encodeURIComponent(ONE_BUTTON)}`} category />
      {shelves.map(({ id, name }) => <GameRow key={id} title={name} games={gamesInCategory(id)} more={`/categories/${id}`} />)}

      <section className="faq" aria-labelledby="faq">
        <h2 id="faq">¿Primera vez en Replayzy?</h2>
        <dl>{FAQ.map(({ ask, answer }) => <div key={ask}><dt>{ask}</dt><dd>{answer}</dd></div>)}</dl>
      </section>
    </div>
  );
}
