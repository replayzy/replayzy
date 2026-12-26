import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { GameEntry } from '@/platform/registry/types';
import { GameTitle } from './GameTitle';
import { worldStyle } from './worldStyle';

/** Una balda de cajas que se desliza. Con ratón aparecen flechas si hay más a los lados. */
export function GameRow({ title, games, tall }: { title: string; games: readonly GameEntry[]; tall?: boolean }) {
  const id = useId();
  const list = useRef<HTMLUListElement>(null);
  const [room, setRoom] = useState({ left: false, right: false });

  useEffect(() => {
    const node = list.current;
    if (!node) return;
    const measure = () => {
      const left = node.scrollLeft > 8;
      const right = node.scrollLeft + node.clientWidth < node.scrollWidth - 8;
      setRoom((old) => (old.left === left && old.right === right ? old : { left, right }));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    node.addEventListener('scroll', measure, { passive: true });
    return () => {
      observer.disconnect();
      node.removeEventListener('scroll', measure);
    };
  }, [games.length]);

  const move = (side: number) => list.current?.scrollBy({ left: side * list.current.clientWidth * 0.8, behavior: 'smooth' });

  return (
    <section className="row" data-tall={tall || undefined} aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <div className="row__frame">
        <ul className="row__list" ref={list}>
          {games.map((game) => (
            <li key={game.id}>
              <Link className="tile" to={`/games/${game.slug}`} style={worldStyle(game)}>
                <img className="tile__cover" src={game.coverUrl} alt="" width={800} height={500} loading="lazy" decoding="async" />
                <GameTitle game={game} />
              </Link>
            </li>
          ))}
        </ul>
        {/* Con teclado se recorre la lista enlace a enlace; las flechas son solo para el ratón. */}
        {room.left && <button type="button" className="row__arrow row__arrow--left" tabIndex={-1} aria-hidden onClick={() => move(-1)}><ChevronLeft size={28} /></button>}
        {room.right && <button type="button" className="row__arrow row__arrow--right" tabIndex={-1} aria-hidden onClick={() => move(1)}><ChevronRight size={28} /></button>}
      </div>
    </section>
  );
}
