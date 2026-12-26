import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { activeCategories, gamesInCategory } from '@/platform/registry/registry';

/** Las categorías, cada una con el protagonista de uno de sus juegos asomando. */
export function CategoryWall() {
  return (
    <nav className="wall" aria-label="Categorías">
      <ul>
        {activeCategories().map(({ id, name, color, count }) => (
          <li key={id}>
            <Link to={`/categories/${id}`} style={{ '--accent': color } as CSSProperties}>
              <img src={gamesInCategory(id)[0]?.coverUrl} alt="" width={800} height={500} loading="lazy" decoding="async" />
              <span><strong>{name}</strong> {count} juegos</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
