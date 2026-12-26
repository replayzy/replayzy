import { Link } from 'react-router';
import { getGamesByIds } from '@/platform/registry/registry';
import { usePlayer } from '@/platform/player/usePlayer';
import { GameGrid } from '@/components/GameGrid';
import { Section } from '@/components/Section';

export function FavoritesPage() {
  const { favorites, recents } = usePlayer();
  const saved = getGamesByIds(favorites);
  const played = getGamesByIds(recents.map((item) => item.gameId));
  return (
    <div className="page">
      <header className="page__header"><h1>Tu colección</h1><p>Lo que has guardado y lo último que has jugado.</p></header>
      <Section title="Favoritos">
        {saved.length > 0 ? <GameGrid games={saved} /> : (
          <div className="empty">
            <p>Pulsa el corazón de cualquier juego para tenerlo siempre aquí.</p>
            <Link className="button button--primary" to="/games">Explorar juegos</Link>
          </div>
        )}
      </Section>
      {played.length > 0 && <Section title="Jugados hace poco"><GameGrid games={played} /></Section>}
    </div>
  );
}
