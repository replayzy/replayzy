import { Atom, Car, Crosshair, Footprints, Gamepad2, Puzzle, Swords, Zap } from 'lucide-react';
import type { CategoryId } from '@/platform/registry/categories';

const ICONS = {
  reflejos: Zap, puzzles: Puzzle, carreras: Car, estrategia: Swords,
  fisica: Atom, plataformas: Footprints, arcade: Gamepad2, accion: Crosshair,
} satisfies Record<CategoryId, unknown>;

export function CategoryIcon({ id, size = 20 }: { id: CategoryId; size?: number }) {
  const Icon = ICONS[id];
  return <Icon aria-hidden size={size} />;
}
