import { Link, NavLink } from 'react-router';
import { Compass, Heart, House, UserRound, UsersRound } from 'lucide-react';
import { usePlayer } from '@/platform/player/usePlayer';
import { Avatar } from './Avatar';
import { Logo } from './Logo';
import { SearchBox } from './SearchBox';

export function Header() {
  const { profile } = usePlayer();
  return (
    <header className="header">
      <Link to="/" className="header__logo" aria-label="Replayzy, inicio"><Logo compact /></Link>
      <SearchBox />
      <nav className="header__nav" aria-label="Principal">
        <NavLink to="/games"><Compass aria-hidden size={19} /> Explorar</NavLink>
        <NavLink to="/friends"><UsersRound aria-hidden size={19} /> Friends</NavLink>
        <NavLink to="/favorites" aria-label="Favoritos" title="Favoritos"><Heart aria-hidden size={19} /></NavLink>
      </nav>
      <Link to="/profile" className="header__profile" aria-label={`Tu perfil: ${profile.name}`}>
        <Avatar id={profile.avatar} size={38} />
      </Link>
    </header>
  );
}

const TABS = [
  { to: '/', label: 'Inicio', Icon: House },
  { to: '/games', label: 'Explorar', Icon: Compass },
  { to: '/friends', label: 'Friends', Icon: UsersRound },
  { to: '/favorites', label: 'Favoritos', Icon: Heart },
  { to: '/profile', label: 'Perfil', Icon: UserRound },
];

/** Navegación inferior en móviles. */
export function TabBar() {
  return (
    <nav className="tabbar" aria-label="Secciones">
      {TABS.map(({ to, label, Icon }) => (
        <NavLink key={to} to={to} end={to === '/'}><Icon aria-hidden size={22} /><span>{label}</span></NavLink>
      ))}
    </nav>
  );
}
