import type { CSSProperties } from 'react';
import { NavLink } from 'react-router';
import { Dices, Heart, House, LayoutGrid, UsersRound } from 'lucide-react';
import { activeCategories } from '@/platform/registry/registry';
import { CategoryIcon } from './CategoryIcon';
import { useSurprise } from './useSurprise';

const PLACES = [
  { to: '/', label: 'Inicio', Icon: House },
  { to: '/games', label: 'Todos los juegos', short: 'Todos', Icon: LayoutGrid },
  { to: '/friends', label: 'Jugar con amigos', short: 'Amigos', Icon: UsersRound },
  { to: '/favorites', label: 'Favoritos', Icon: Heart },
];

/** Menú fijo de la izquierda. En pantallas medianas y dentro de un juego se queda en iconos con su nombre debajo. */
export function Sidebar() {
  const surprise = useSurprise();
  return (
    <aside className="sidebar">
      <nav aria-label="Principal">
        <ul>
          {PLACES.map(({ to, label, short, Icon }) => (
            <li key={to}><NavLink to={to} end aria-label={label}><Icon aria-hidden size={21} /><span data-short={short ?? label}>{label}</span></NavLink></li>
          ))}
          <li><button type="button" aria-label="Un juego al azar" onClick={surprise}><Dices aria-hidden size={21} /><span data-short="Al azar">Un juego al azar</span></button></li>
        </ul>
      </nav>
      <nav aria-labelledby="sidebar-categories">
        <h2 id="sidebar-categories">Categorías</h2>
        <ul>
          {activeCategories().map(({ id, name, color, count }) => (
            <li key={id}>
              <NavLink to={`/categories/${id}`} style={{ '--accent': color } as CSSProperties}>
                <i><CategoryIcon id={id} size={18} /></i><span data-short={name}>{name}</span><small aria-label={`${count} juegos`}>{count}</small>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}

/** Las mismas categorías en móvil, donde no cabe el menú lateral. */
export function CategoryBar() {
  const surprise = useSurprise();
  return (
    <nav className="category-bar" aria-label="Categorías">
      <ul>
        <li><NavLink to="/games" end><LayoutGrid aria-hidden size={18} /> Todos</NavLink></li>
        {activeCategories().map(({ id, name, color }) => (
          <li key={id}><NavLink to={`/categories/${id}`} style={{ '--accent': color } as CSSProperties}><CategoryIcon id={id} size={18} /> {name}</NavLink></li>
        ))}
        <li><button type="button" onClick={surprise}><Dices aria-hidden size={18} /> Al azar</button></li>
      </ul>
    </nav>
  );
}
