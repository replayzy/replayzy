import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import type { Gesture } from './types';

const SECONDS = 6;

/** Enseña el gesto con un dibujo animado. Se va en cuanto se toca algo. */
export function GestureHint({ gesture, touch, words }: { gesture: Gesture; touch: boolean; words?: string | undefined }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const hide = () => setVisible(false);
    const timer = setTimeout(hide, SECONDS * 1000);
    window.addEventListener('pointerdown', hide);
    window.addEventListener('keydown', hide);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pointerdown', hide);
      window.removeEventListener('keydown', hide);
    };
  }, []);
  if (visible && words) return <p className="kit-tip">{words}</p>;
  // Con botones en pantalla no hace falta dibujar otros.
  if (!visible || (touch && (gesture === 'steer' || gesture === 'run'))) return null;
  return (
    <div className="kit-gesture" data-gesture={gesture} aria-hidden>
      {gesture === 'steer' || gesture === 'run' ? (
        <>
          <kbd><ArrowLeft size={30} /></kbd>
          {gesture === 'run' && <kbd><ArrowUp size={30} /></kbd>}
          <kbd><ArrowRight size={30} /></kbd>
        </>
      ) : (
        <svg viewBox="0 0 220 120" width="220" height="120">
          {gesture !== 'tap' && <path className="kit-gesture__path" d="M40 52H170" pathLength={1} />}
          {gesture === 'tap' && <circle className="kit-gesture__ring" cx="104" cy="36" r="24" />}
          <path className="kit-gesture__hand" d="M34 52c0-8 12-8 12 0v24l22 5c8 2 12 8 10 16l-4 21H44c-6-10-14-20-22-28-6-7 2-14 9-8l3 3z" />
        </svg>
      )}
    </div>
  );
}
