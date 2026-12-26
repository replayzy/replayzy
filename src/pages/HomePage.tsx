import { Link } from 'react-router';
import { Play } from 'lucide-react';
import { CATEGORIES } from '@/platform/registry/categories';
import { featuredGames, games, getGamesByIds, newestGames, popularGames } from '@/platform/registry/registry';
import { recommendGames } from '@/platform/registry/recommend';
import { usePlayer } from '@/platform/player/usePlayer';
import { CategoryNav } from '@/components/CategoryNav';
import { ChallengeBuilder } from '@/components/ChallengeBuilder';
import { GameCard } from '@/components/GameCard';
import { GameGrid } from '@/components/GameGrid';
import { Section } from '@/components/Section';

const date = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export function HomePage() {
  const { recents, favorites, plays } = usePlayer();
  const played = getGamesByIds(recents.map((item) => item.gameId)).slice(0, 4);
  const featured = featuredGames().slice(0, 5);
  const known = favorites.length > 0 || Object.keys(plays).length > 0;
  // Sin historial, lo menos visible del catálogo: lo popular ya está arriba.
  const recommended = known ? recommendGames(games, { favorites, plays }, 3) : popularGames().slice(-3).reverse();

  return (
    <>
      <div className="hero">
        <header className="hero__intro">
          <h1>¿Otra partida?</h1>
          <p>Juegos originales y gratis. Entras, juegas y a por el récord.</p>
        </header>
        <ul className="mosaic" aria-label="Juegos destacados">
          {featured.map((game, i) => <li key={game.id}><GameCard game={game} variant="tile" eager={i < 3} /></li>)}
        </ul>
      </div>

      {played.length > 0 && (
        <Section title="Sigue jugando" link={{ to: '/favorites', label: 'Tu colección' }}>
          <GameGrid games={played} />
        </Section>
      )}

      <Section title="Elige tu género"><CategoryNav /></Section>

      <Section title="Lo más popular" link={{ to: '/games', label: 'Ver todos' }}>
        <ol className="ranking">
          {popularGames().slice(0, 6).map((game) => (
            <li key={game.id}>
              <Link to={`/games/${game.slug}`}>
                <img src={game.coverUrl} alt="" width={160} height={100} loading="lazy" />
                <span className="ranking__text">
                  <strong>{game.title}</strong>
                  <small>{CATEGORIES[game.category].name}</small>
                </span>
                <Play className="ranking__play" aria-hidden size={20} fill="currentColor" />
              </Link>
            </li>
          ))}
        </ol>
      </Section>

      <section className="friends-band" aria-labelledby="friends-band-title">
        <div className="friends-band__text">
          <p className="tag">Friends</p>
          <h2 id="friends-band-title">Mándale tu récord a alguien y que sufra</h2>
          <p>Elige un juego, comparte el enlace y tu marca aparecerá en su pantalla mientras juega. Sin cuentas ni registros.</p>
          <Link className="button" to="/friends">Ver Replayzy Friends</Link>
        </div>
        <ChallengeBuilder />
      </section>

      <Section title="Recién llegados">
        <GameGrid games={newestGames().slice(0, 4)} note={(game) => date.format(new Date(game.publishedAt))} />
      </Section>

      <Section title="Para ti" lead={known ? 'Según lo que juegas y lo que aún no has probado.' : 'Un buen sitio para empezar.'}>
        <ul className="recommended">
          {recommended.map((game) => <li key={game.id}><GameCard game={game} variant="tile" /></li>)}
        </ul>
      </Section>
    </>
  );
}
