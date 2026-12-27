import { createRng } from '@/game-kit/math';

export const ROOM = 4;
export interface Bench { flasks: number[][]; /** Cuántos matraces puros hacen falta para abrir cada uno; 0 = abierto. */ seals: number[] }
export interface Move { from: number; to: number; count: number }

/** Reparte los colores entre los matraces; siempre quedan dos vacíos, y el último puede llegar sellado. */
export function deal(colors: number, seed: number, seal = 0): Bench {
  const rng = createRng(seed);
  const drops = Array.from({ length: colors * ROOM }, (_, i) => Math.floor(i / ROOM));
  for (let i = drops.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [drops[i], drops[j]] = [drops[j]!, drops[i]!];
  }
  const flasks = [...Array.from({ length: colors }, (_, i) => drops.slice(i * ROOM, (i + 1) * ROOM)), [], []] as number[][];
  return { flasks, seals: flasks.map((_, i) => (i === flasks.length - 1 ? seal : 0)) };
}

/** Cuántas gotas iguales hay arriba del todo. */
export const topRun = (flask: readonly number[]) => {
  let run = 0;
  while (run < flask.length && flask.at(-1 - run) === flask.at(-1)) run += 1;
  return run;
};
export const pure = (flask: readonly number[]) => flask.length === ROOM && topRun(flask) === ROOM;
export const pureCount = ({ flasks }: Bench) => flasks.filter(pure).length;
export const solved = ({ flasks }: Bench) => flasks.every((flask) => flask.length === 0 || pure(flask));
export const sealed = (bench: Bench, index: number) => bench.seals[index]! > pureCount(bench);

/** Lo que se puede verter de uno a otro, o 0. */
export function room(bench: Bench, from: number, to: number) {
  const [a, b] = [bench.flasks[from]!, bench.flasks[to]!];
  if (from === to || a.length === 0 || b.length === ROOM || (b.length > 0 && a.at(-1) !== b.at(-1)) || sealed(bench, to) || sealed(bench, from)) return 0;
  return Math.min(topRun(a), ROOM - b.length);
}

const poured = ({ flasks, seals }: Bench, { from, to, count }: Move): Bench => ({
  seals, flasks: flasks.map((flask, i) => (i === from ? flask.slice(0, -count) : i === to ? [...flask, ...flasks[from]!.slice(-count)] : flask)),
});

/** Busca una solución corta avanzando por capas con las mesas más ordenadas. Sirve para las pistas y para comprobar recetas. */
export function solve(start: Bench, width = 90, limit = 60): Move[] | null {
  const mess = ({ flasks }: Bench) => flasks.reduce((sum, flask) => sum + flask.filter((c, i) => i > 0 && c !== flask[i - 1]).length * 2 + Number(flask.length > 0 && !pure(flask)), 0);
  let layer: { bench: Bench; path: Move[]; cost: number }[] = [{ bench: start, path: [], cost: 0 }];
  const seen = new Set<string>();
  for (let depth = 0; depth < limit && layer.length > 0; depth++) {
    const next: typeof layer = [];
    for (const { bench, path } of layer) {
      if (solved(bench)) return path;
      const empty = bench.flasks.findIndex((flask, i) => flask.length === 0 && !sealed(bench, i));
      for (let from = 0; from < bench.flasks.length; from++) for (let to = 0; to < bench.flasks.length; to++) {
        const flask = bench.flasks[from]!;
        const count = room(bench, from, to);
        // Pasar un color entero a un vacío, o usar el segundo vacío, no aporta nada.
        if (count === 0 || pure(flask) || (bench.flasks[to]!.length === 0 && (to !== empty || topRun(flask) === flask.length))) continue;
        const move = { from, to, count };
        const after = poured(bench, move);
        const key = after.flasks.map((item, i) => item.join('') + (after.seals[i] ? 's' : '')).toSorted().join('|');
        if (seen.has(key)) continue;
        seen.add(key);
        next.push({ bench: after, path: [...path, move], cost: mess(after) });
      }
    }
    layer = next.toSorted((a, b) => a.cost - b.cost).slice(0, width);
  }
  return null;
}
