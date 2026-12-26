import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { COLLECTIONS } from '@/platform/registry/collections';
import { featuredGames, games, getGameBySlug, getGamesByIds, popularGames } from '@/platform/registry/registry';
import { recommendGames } from '@/platform/registry/recommend';
import { AVATARS } from '@/platform/player/avatars';
import { usePlayer } from '@/platform/player/usePlayer';
import { Avatar } from '@/components/Avatar';
import { CategoryWall } from '@/components/CategoryWall';
import { ChallengeBuilder } from '@/components/ChallengeBuilder';
import { GameRow } from '@/components/GameRow';
import { Showcase } from '@/components/Showcase';
import { Today } from '@/components/Today';

const SHELF = 6;
const rows = COLLECTIONS.map(({ slugs, ...row }) => ({ ...row, games: slugs.map(getGameBySlug).filter((game) => game !== undefined) }));
const shelves = (from: number, to: number) => rows.slice(from, to).map((row) => <GameRow key={row.id} title={row.title} tall={row.tall} games={row.games} />);

export function HomePage() {
  const { recents, favorites, plays } = usePlayer();
  const shelf = featuredGames().slice(0, SHELF);
  const played = getGamesByIds(recents.map((item) => item.gameId));
  const first = shelf[0] ?? popularGames()[0];

  return (
    <div className="home">
      <h1 className="visually-hidden">Replayzy: juegos originales y gratis para jugar en el navegador</h1>
      {first && <Showcase games={shelf} initial={first} />}
      {played.length > 0 && <GameRow title="Por donde ibas" games={played} />}
      <Today />
      {played.length > 2 && <GameRow title="Sin estrenar y muy tuyos" games={recommendGames(games.filter((game) => !plays[game.id]), { favorites, plays }, 10)} />}
      {shelves(0, 3)}
      <CategoryWall />
      {shelves(3, 5)}

      <section className="friends-band" aria-labelledby="friends-band-title">
        <div className="friends-band__crowd" aria-hidden>
          {AVATARS.map((avatar) => <Avatar key={avatar.id} id={avatar.id} size={84} />)}
        </div>
        <div className="friends-band__text">
          <h2 id="friends-band-title">¿A que no me superas?</h2>
          <p>Elige un juego y manda el enlace. Quien lo abra verá tu marca mientras juega. No hace falta cuenta.</p>
          <Link className="button" to="/friends">Ver a mis amigos</Link>
        </div>
        <ChallengeBuilder />
      </section>

      {shelves(5, rows.length)}
      <Link className="home__all" to="/games">Ver los {games.length} juegos <ArrowRight aria-hidden size={30} /></Link>
    </div>
  );
}
