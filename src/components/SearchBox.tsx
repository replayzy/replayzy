import { useEffect, useId, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Search, X } from 'lucide-react';
import { games, popularGames } from '@/platform/registry/registry';
import { CATEGORIES } from '@/platform/registry/categories';
import { searchGames } from '@/platform/registry/search';

const MAX_SUGGESTIONS = 5;

/**
 * Buscador de la cabecera. En el catálogo filtra la página en vivo; en el resto
 * de páginas muestra sugerencias y Intro lleva al catálogo con la búsqueda.
 */
export function SearchBox() {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const live = pathname === '/games';
  const urlQuery = live ? (new URLSearchParams(search).get('q') ?? '') : '';
  const [draft, setDraft] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const root = useRef<HTMLFormElement>(null);
  const listId = useId();

  const query = live ? urlQuery : draft;
  const trimmed = query.trim();
  const results = (trimmed ? searchGames(games, trimmed) : popularGames()).slice(0, MAX_SUGGESTIONS);
  const showList = open && !live;

  useEffect(() => {
    const close = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    const focus = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && event.target.closest('input, textarea, select');
      if (event.key === '/' && !typing) {
        event.preventDefault();
        input.current?.focus();
      }
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', focus);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', focus);
    };
  }, []);

  const change = (value: string) => {
    setActive(-1);
    setOpen(true);
    if (!live) {
      setDraft(value);
      return;
    }
    const params = new URLSearchParams(search);
    if (value) params.set('q', value);
    else params.delete('q');
    void navigate({ pathname: '/games', search: params.toString() }, { replace: true });
  };
  const go = (to: string) => {
    setOpen(false);
    setDraft('');
    input.current?.blur();
    void navigate(to);
  };
  const submit = () => {
    const chosen = showList ? results[active] : undefined;
    if (chosen) go(`/games/${chosen.slug}`);
    else if (live) input.current?.blur();
    else if (trimmed) go(`/games?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <form
      ref={root}
      className="search"
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') setOpen(false);
        if (!showList || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;
        event.preventDefault();
        const step = event.key === 'ArrowDown' ? 1 : -1;
        const slots = results.length + 1; // la posición extra es el propio campo de texto
        setActive((current) => ((current + 1 + step + slots) % slots) - 1);
      }}
    >
      <Search className="search__icon" aria-hidden size={18} />
      <input
        ref={input}
        type="text"
        inputMode="search"
        enterKeyHint="search"
        placeholder="Buscar juegos"
        aria-label="Buscar juegos"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && results[active] ? `${listId}-${active}` : undefined}
        autoComplete="off"
        maxLength={60}
        value={query}
        onChange={(event) => change(event.target.value)}
        onFocus={() => setOpen(true)}
      />
      {query && (
        <button type="button" className="search__clear" aria-label="Limpiar búsqueda" onClick={() => { change(''); input.current?.focus(); }}>
          <X aria-hidden size={18} />
        </button>
      )}
      {showList && (
        <div className="search__panel">
          {!trimmed && <p className="search__hint">Para empezar</p>}
          <ul id={listId} role="listbox" aria-label="Sugerencias">
            {results.map((game, i) => (
              <li
                key={game.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                onPointerEnter={() => setActive(i)}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => go(`/games/${game.slug}`)}
              >
                <img src={game.coverUrl} alt="" width={64} height={40} />
                <span><strong>{game.title}</strong><small>{CATEGORIES[game.category].name}</small></span>
              </li>
            ))}
          </ul>
          {results.length === 0
            ? <p className="search__empty">Nada para «{trimmed}». Prueba con «coches», «puzzle» o «saltos».</p>
            : <button type="button" className="search__all" onClick={() => go(trimmed ? `/games?q=${encodeURIComponent(trimmed)}` : '/games')}>{trimmed ? 'Ver todos los resultados' : 'Ver todos los juegos'}</button>}
        </div>
      )}
    </form>
  );
}
