import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { GameEntry } from '@/platform/registry/types';
import { GameCard } from './GameCard';

interface Props {
  title: string;
  games: readonly GameEntry[];
  /** Página con la lista completa. */
  more?: string;
  /** Escribe la categoría de cada juego. */
  category?: boolean;
}

/** Una fila de juegos que se desliza. Con ratón aparecen flechas si hay más a los lados. */
export function GameRow({ title, games, more, category }: Props) {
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
    <section className="row" aria-labelledby={id}>
      <header>
        <h2 id={id}>{title}</h2>
        {more && <Link to={more} aria-label={`Ver todos: ${title}`}>Ver todos <ArrowRight aria-hidden size={17} /></Link>}
      </header>
      <div className="row__frame">
        <ul className="row__list" ref={list}>
          {games.map((game) => (
            <li key={game.id}><GameCard game={game} category={category ?? false} /></li>
          ))}
        </ul>
        {/* Con teclado se recorre la lista enlace a enlace; las flechas son solo para el ratón. */}
        {room.left && <button type="button" className="row__arrow row__arrow--left" tabIndex={-1} aria-hidden onClick={() => move(-1)}><ChevronLeft size={28} /></button>}
        {room.right && <button type="button" className="row__arrow row__arrow--right" tabIndex={-1} aria-hidden onClick={() => move(1)}><ChevronRight size={28} /></button>}
      </div>
    </section>
  );
}
