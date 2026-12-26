import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { activeCategories } from '@/platform/registry/registry';
import { CategoryIcon } from './CategoryIcon';

export function CategoryNav() {
  return (
    <ul className="category-nav">
      {activeCategories().map((category) => (
        <li key={category.id}>
          <Link to={`/categories/${category.id}`} style={{ '--accent': category.color } as CSSProperties}>
            <span className="category-nav__icon"><CategoryIcon id={category.id} size={24} /></span>
            <span>
              <strong>{category.name}</strong>
              <small>{category.count} {category.count === 1 ? 'juego' : 'juegos'}</small>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
