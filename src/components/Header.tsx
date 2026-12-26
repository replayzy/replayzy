import { Link, NavLink } from 'react-router';
import { Compass, Dices, Heart, House, UserRound, UsersRound } from 'lucide-react';
import { usePlayer } from '@/platform/player/usePlayer';
import { Avatar } from './Avatar';
import { Logo } from './Logo';
import { SearchBox } from './SearchBox';
import { useSurprise } from './useSurprise';

export function Header() {
  const { profile } = usePlayer();
  const surprise = useSurprise();
  return (
    <header className="header">
      <Link to="/" className="header__logo" aria-label="Replayzy, inicio"><Logo compact /></Link>
      <SearchBox />
      <nav className="header__nav" aria-label="Principal">
        <NavLink to="/games"><Compass aria-hidden size={19} /> Explorar</NavLink>
        <NavLink to="/friends"><UsersRound aria-hidden size={19} /> Amigos</NavLink>
        <NavLink to="/favorites" aria-label="Favoritos" title="Favoritos"><Heart aria-hidden size={19} /></NavLink>
      </nav>
      <button type="button" className="header__dice" aria-label="Un juego al azar" title="Un juego al azar" onClick={surprise}><Dices aria-hidden size={23} /></button>
      <Link to="/profile" className="header__profile" aria-label={`Tu perfil: ${profile.name}`}>
        <Avatar id={profile.avatar} size={38} />
      </Link>
    </header>
  );
}

const TABS = [
  { to: '/', label: 'Inicio', Icon: House },
  { to: '/games', label: 'Explorar', Icon: Compass },
  { to: '/friends', label: 'Amigos', Icon: UsersRound },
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
