import type { CSSProperties } from 'react';
import { NavLink } from 'react-router';
import { Dices, LayoutGrid } from 'lucide-react';
import { activeCategories } from '@/platform/registry/registry';
import { CategoryIcon } from './CategoryIcon';
import { useSurprise } from './useSurprise';

/** Categorías en una fila que se desliza. */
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
