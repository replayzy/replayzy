import { Suspense } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { CATEGORIES, isCategoryId } from '@/platform/registry/categories';
import type { CategoryId } from '@/platform/registry/categories';
import { activeCategories, games, gamesInCategory, popularGames } from '@/platform/registry/registry';
import { searchGames } from '@/platform/registry/search';
import { CategoryBar } from '@/components/CategoryBar';
import { GuideText } from '@/components/GuideText';
import { GameGrid } from '@/components/GameGrid';
import { useCategoryGuide } from '@/platform/content/content';
import { NotFoundPage } from './NotFoundPage';
import { LOCALE } from '@/i18n/lang';

const SORTS = { popular: 'Recomendados', new: 'Novedades', name: 'A–Z' } as const;
type Sort = keyof typeof SORTS;
/** Atajos a etiquetas que comparten muchos juegos. */
const MOODS = [
  { tag: 'un botón', label: 'Un solo botón' },
  { tag: 'partidas cortas', label: 'Partidas cortas' },
  { tag: 'relajante', label: 'Relajantes' },
  { tag: 'niveles', label: 'Con niveles' },
  { tag: 'sin fin', label: 'Sin final' },
  { tag: 'contra la máquina', label: 'Contra la máquina' },
  { tag: 'clásico', label: 'Clásicos' },
  { tag: 'animales', label: 'De animales' },
];
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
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
  if (sort === 'name') sorted.sort((a, b) => a.title.localeCompare(b.title, LOCALE));
  else if (sort === 'popular' && !query) sorted.sort((a, b) => b.popularity - a.popularity);
  else if (sort === 'new') sorted.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

  const update = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };
  const title = category ? capital(`Juegos de ${CATEGORIES[category].name.toLowerCase()}`) : query ? MOODS.find((mood) => mood.tag === query)?.label ?? `Resultados para «${query}»` : 'Todos los juegos';

  return (
    <div className="page">
      <CategoryBar />
      <header className="catalog-head">
        <div>
          <h1>{title}</h1>
          <p>{category ? CATEGORIES[category].blurb : 'Elige una categoría o prueba uno de estos filtros.'}</p>
        </div>
        <label className="catalog-head__sort">
          Ordenar
          <select value={sort} onChange={(event) => update('orden', event.target.value === 'popular' ? null : event.target.value)}>
            {Object.entries(SORTS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </header>

      {!category && (
        <ul className="moods" aria-label="Filtros">
          {MOODS.map(({ tag, label }) => (
            <li key={tag}>
              <button type="button" aria-pressed={query === tag} onClick={() => update('q', query === tag ? null : tag)}>{label}</button>
            </li>
          ))}
        </ul>
      )}

      <p className="catalog-count" role="status">{sorted.length === 1 ? '1 juego' : `${sorted.length} juegos`}</p>
      {sorted.length > 0 ? (
        <GameGrid games={sorted} category={!category} />
      ) : (
        <div className="empty">
          <h2>No hay nada para «{query}»</h2>
          <p>Prueba con otra palabra o echa un vistazo a los que más nos gustan.</p>
          <button type="button" className="button button--primary" onClick={() => update('q', null)}>Limpiar búsqueda</button>
          <GameGrid games={popularGames().slice(0, 5)} />
        </div>
      )}
      {category && <CategoryText id={category} />}
    </div>
  );
}

/** Los juegos de la categoría, uno a uno, y su guía. */
function CategoryText({ id }: { id: CategoryId }) {
  return (
    <div className="category-text">
      <Suspense><CategoryGuide id={id} /></Suspense>
      <section aria-labelledby="one-by-one">
        <h2 id="one-by-one">Los juegos, uno a uno</h2>
        <dl>{gamesInCategory(id).map((game) => <div key={game.id}><dt><Link to={`/games/${game.slug}`}>{game.title}</Link></dt><dd>{game.description}</dd></div>)}</dl>
      </section>
    </div>
  );
}

function CategoryGuide({ id }: { id: CategoryId }) {
  const guide = useCategoryGuide(id);
  return guide && <GuideText guide={guide} title={`Sobre los juegos de ${CATEGORIES[id].name.toLowerCase()}`} />;
}
