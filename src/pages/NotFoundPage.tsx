import { Link } from 'react-router';
import { popularGames } from '@/platform/registry/registry';
import { GameGrid } from '@/components/GameGrid';

export function NotFoundPage() {
  return (
    <div className="page empty">
      <h1>Te has salido del mapa</h1>
      <p>Esta página no existe o el juego ha cambiado de sitio.</p>
      <Link className="button button--primary" to="/">Volver al inicio</Link>
      <GameGrid games={popularGames().slice(0, 3)} />
    </div>
  );
}
