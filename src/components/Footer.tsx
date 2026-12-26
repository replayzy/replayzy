import { Link } from 'react-router';
import { activeCategories, popularGames } from '@/platform/registry/registry';
import { ACCOUNTS_ENABLED } from '@/platform/account/api';
import { Logo } from './Logo';

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer__brand">
        <Logo />
        <p>Juegos originales para jugar al momento, solo o picándote con quien quieras.</p>
      </div>
      <nav aria-label="Juegos populares">
        <h2>Juegos</h2>
        <ul>{popularGames().slice(0, 6).map((game) => <li key={game.id}><Link to={`/games/${game.slug}`}>{game.title}</Link></li>)}</ul>
      </nav>
      <nav aria-label="Categorías">
        <h2>Categorías</h2>
        <ul>{activeCategories().map((category) => <li key={category.id}><Link to={`/categories/${category.id}`}>{category.name}</Link></li>)}</ul>
      </nav>
      <nav aria-label="Replayzy">
        <h2>Replayzy</h2>
        <ul>
          <li><Link to="/games">Todos los juegos</Link></li>
          <li><Link to="/friends">Replayzy Friends</Link></li>
          <li><Link to="/favorites">Favoritos</Link></li>
          <li><Link to="/profile">Tu perfil</Link></li>
          <li><Link to="/privacy">Privacidad</Link></li>
        </ul>
      </nav>
      <p className="footer__note">{ACCOUNTS_ENABLED ? 'Sin cuenta, tus récords y favoritos solo se guardan en este navegador.' : 'Tus récords y favoritos se guardan solo en este navegador.'} No usamos cookies de seguimiento.</p>
    </footer>
  );
}
