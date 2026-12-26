import type { CSSProperties } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { CATEGORIES, isCategoryId } from '@/platform/registry/categories';
import type { CategoryId } from '@/platform/registry/categories';
import { activeCategories, games, popularGames } from '@/platform/registry/registry';
import { searchGames } from '@/platform/registry/search';
import { CategoryIcon } from '@/components/CategoryIcon';
import { GameGrid } from '@/components/GameGrid';
import { NotFoundPage } from './NotFoundPage';

const SORTS = { popular: 'Populares', new: 'Novedades', name: 'A–Z' } as const;
type Sort = keyof typeof SORTS;
/** Atajos a etiquetas que comparten muchos juegos. */
const MOODS = ['un botón', 'relajante', 'sin fin', 'niveles', 'contra la máquina', 'partidas cortas', 'clásico', 'animales'];
const isSort = (value: string | null): value is Sort => value !== null && Object.hasOwn(SORTS, value);

/** Catálogo completo (`/games`, con búsqueda) y página de cada categoría. */
export function CatalogPage() {
  const { category: slug } = useParams();
  const [params, setParams] = useSearchParams();
  const categories = activeCategories();
  if (slug !== undefined && !categories.some((item) => item.id === slug)) return <NotFoundPage />;

  const category: CategoryId | null = isCategoryId(slug) ? slug : null;
  const query = category ? '' : (params.get('q') ?? '').slice(0, 60);
  const sortParam = params.get('orden');
  const sort: Sort = isSort(sortParam) ? sortParam : 'popular';

  const found = searchGames(games, query).filter((game) => !category || game.category === category);
  const sorted = [...found];
  // Con búsqueda y sin orden elegido manda la relevancia.
  if (sort === 'name') sorted.sort((a, b) => a.title.localeCompare(b.title, 'es'));
  else if (sort === 'popular' && !query) sorted.sort((a, b) => b.popularity - a.popularity);
  else if (sort === 'new') sorted.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

  const update = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };
  const title = category ? `Juegos de ${CATEGORIES[category].name.toLowerCase()}` : query ? `Resultados para «${query}»` : 'Todos los juegos';

  return (
    <div className="page">
      <header className="page__header">
        <h1>{title}</h1>
        <p>{category ? CATEGORIES[category].blurb : 'Todos se juegan aquí mismo, sin instalar nada.'}</p>
      </header>

      <div className="filters">
        <nav aria-label="Filtrar por categoría">
          <ul>
            <li><Link to="/games" aria-current={!category ? 'page' : undefined}>Todos <small>{games.length}</small></Link></li>
            {categories.map((item) => (
              <li key={item.id}>
                <Link to={`/categories/${item.id}`} aria-current={item.id === category ? 'page' : undefined} style={{ '--accent': item.color } as CSSProperties}>
                  <CategoryIcon id={item.id} size={16} /> {item.name} <small>{item.count}</small>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <label className="filters__sort">
          Ordenar
          <select value={sort} onChange={(event) => update('orden', event.target.value === 'popular' ? null : event.target.value)}>
            {Object.entries(SORTS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </div>

      {!category && (
        <ul className="moods" aria-label="Búsquedas rápidas">
          {MOODS.map((mood) => (
            <li key={mood}>
              <button type="button" aria-pressed={query === mood} onClick={() => update('q', query === mood ? null : mood)}>{mood}</button>
            </li>
          ))}
        </ul>
      )}

      <p className={query ? 'catalog-count' : 'visually-hidden'} role="status">{sorted.length === 1 ? '1 juego' : `${sorted.length} juegos`}</p>
      {sorted.length > 0 ? (
        <GameGrid games={sorted} />
      ) : (
        <div className="empty">
          <h2>No hay nada para «{query}»</h2>
          <p>Prueba con otra palabra o echa un vistazo a lo que más se juega.</p>
          <button type="button" className="button button--primary" onClick={() => update('q', null)}>Limpiar búsqueda</button>
          <GameGrid games={popularGames().slice(0, 3)} />
        </div>
      )}
    </div>
  );
}
