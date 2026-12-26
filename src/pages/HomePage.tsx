import { Link } from 'react-router';
import { featuredGames, games, getGamesByIds, popularGames } from '@/platform/registry/registry';
import { recommendGames } from '@/platform/registry/recommend';
import { AVATARS } from '@/platform/player/avatars';
import { usePlayer } from '@/platform/player/usePlayer';
import { Avatar } from '@/components/Avatar';
import { ChallengeBuilder } from '@/components/ChallengeBuilder';
import { GameGrid } from '@/components/GameGrid';
import { Section } from '@/components/Section';
import { Showcase } from '@/components/Showcase';

const SHELF = 6;

export function HomePage() {
  const { recents, favorites, plays } = usePlayer();
  const shelf = featuredGames().slice(0, SHELF);
  const last = getGamesByIds(recents.map((item) => item.gameId))[0];
  const first = last ?? shelf[0] ?? popularGames()[0];
  const more = recommendGames(games.filter((game) => !shelf.includes(game)), { favorites, plays }, 12);

  return (
    <div className="home">
      <h1 className="visually-hidden">Replayzy: juegos originales y gratis para jugar en el navegador</h1>
      {first && <Showcase games={shelf} initial={first} />}

      {more.length > 0 && <Section title="Más juegos" link={{ to: '/games', label: 'Ver todos' }}><GameGrid games={more} /></Section>}

      <section className="friends-band" aria-labelledby="friends-band-title">
        <div className="friends-band__crowd" aria-hidden>
          {AVATARS.map((avatar) => <Avatar key={avatar.id} id={avatar.id} size={84} />)}
        </div>
        <div className="friends-band__text">
          <h2 id="friends-band-title">¿A que no me superas?</h2>
          <p>Elige un juego y manda el enlace. Quien lo abra verá tu marca mientras juega. No hace falta cuenta.</p>
          <Link className="button" to="/friends">Ir a Friends</Link>
        </div>
        <ChallengeBuilder />
      </section>
    </div>
  );
}
