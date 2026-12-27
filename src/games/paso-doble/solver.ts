import { STEP } from '@/game-kit/types';
import { RUN, spawn, step, TILE } from './sim';
import type { Input, Level, PlayerState } from './sim';

const MAX_STATES = 1_500_000;
export const HOLD = 8; // pasos que dura cada decisión (~67 ms, parecido a una persona)
const INPUTS: Input[] = [1, -1, 0].flatMap((move) => [{ move, jump: false }, { move, jump: true }]);

export interface Solution {
  time: number;
  /** Una decisión por cada `HOLD` pasos de simulación. */
  inputs: Input[];
}

interface Node {
  p: PlayerState;
  depth: number;
  input: Input | null;
  parent: Node | null;
}

function inputsOf(last: Node): Input[] {
  const inputs: Input[] = [];
  for (let node: Node | null = last; node?.input; node = node.parent) inputs.push(node.input);
  return inputs.reverse();
}

/** Estados casi iguales comparten clave numérica. */
const keyOf = (p: PlayerState) => {
  let key = Math.round(p.x / 10);
  key = key * 256 + Math.round(p.y / 10) + 20;
  key = key * 5 + Math.round(p.vx / 125) + 2;
  key = key * 24 + Math.round(p.vy / 120) + 10;
  return key * 16 + (p.world === 'A' ? 8 : 0) + (p.grounded ? 4 : 0) + (p.jumpHeld ? 2 : 0) + (p.crystal ? 1 : 0);
};

/**
 * Busca (A*) el camino más rápido hasta la meta. Solo lo usan los tests:
 * demuestra que el nivel es superable y calcula su tiempo objetivo.
 */
export function solve(level: Level, needCrystal: boolean): Solution | null {
  const perStep = RUN * HOLD * STEP;
  const gem = needCrystal ? level.crystal : null;
  const remaining = (p: PlayerState) => {
    const viaGem = gem && !p.crystal;
    const distance = viaGem
      ? Math.max(0, Math.abs(p.x - gem.x) - 28) + Math.max(0, Math.abs(gem.x - level.exit.x) - 48)
      : Math.max(0, Math.abs(p.x - level.exit.x) - 20);
    return Math.floor(distance / perStep);
  };
  // Cola de prioridad por cubetas: la estimación total siempre es un entero.
  const buckets: Node[][] = [];
  const push = (node: Node) => (buckets[node.depth + remaining(node.p)] ??= []).push(node);
  const seen = new Set<number>();
  push({ p: spawn(level), depth: 0, input: null, parent: null });
  for (let total = 0; total < Math.min(buckets.length, 900); total++) {
    const bucket = buckets[total] ?? [];
    for (let node = bucket.pop(); node; node = bucket.pop()) {
      for (const input of INPUTS) {
        let { p } = node;
        for (let i = 0; i < HOLD && p.event !== 'dead' && p.event !== 'exit'; i++) p = step(level, p, input, STEP);
        const next: Node = { p, depth: node.depth + 1, input, parent: node };
        if (p.event === 'exit' && (!needCrystal || p.crystal)) return { time: next.depth * HOLD * STEP, inputs: inputsOf(next) };
        if (p.event === 'dead' || p.y < -TILE * 7) continue;
        const key = keyOf(p);
        if (seen.has(key)) continue;
        seen.add(key);
        if (seen.size > MAX_STATES) return null;
        push({ ...next, p: { ...p, event: null } });
      }
    }
  }
  return null;
}
