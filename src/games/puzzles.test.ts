import { describe, expect, it } from 'vitest';
import { deal } from './alquimia/scene';
import { LEVELS as RECIPES } from './alquimia/levels';
import { LEVELS as SKIES } from './constelario/levels';
import { LEVELS as FLOORS } from './mudanza/levels';
import { clues } from './tesela/scene';
import { LEVELS as MOSAICS } from './tesela/levels';

/** Todos los puzles dibujados a mano o sacados de una semilla tienen que poder resolverse. */
describe('mudanza', () => {
  it.each(FLOORS)('$name se resuelve en $par pasos', ({ rows, par }) => {
    const width = rows[0]!.length;
    const cells = [...rows.join('')];
    const find = (mark: string) => cells.flatMap((c, i) => (c === mark ? [i] : []));
    const goals = new Set(find('.'));
    const boxes = find('$');
    expect(boxes.length).toBe(goals.size);
    const start: [number, number[], number] = [find('@')[0]!, boxes, 0];
    const seen = new Set([`${start[0]}|${boxes.join()}`]);
    const queue = [start];
    let best = -1;
    for (const [hero, now, steps] of queue) {
      if (now.every((box) => goals.has(box))) {
        best = steps;
        break;
      }
      for (const move of [1, -1, width, -width]) {
        const to = hero + move;
        if (cells[to] === '#') continue;
        let next = now;
        if (now.includes(to)) {
          if (cells[to + move] === '#' || now.includes(to + move)) continue;
          next = now.map((box) => (box === to ? to + move : box)).toSorted((a, b) => a - b);
        }
        const key = `${to}|${next.join()}`;
        if (seen.has(key)) continue;
        seen.add(key);
        queue.push([to, next, steps + 1]);
      }
    }
    expect(best).toBe(par);
  });
});

describe('constelario', () => {
  it.each(SKIES)('$name se dibuja de un trazo', ({ stars, links }) => {
    const degree = stars.map((_, i) => links.filter((pair) => pair.includes(i)).length);
    expect(degree.filter((n) => n % 2 === 1).length).toBeLessThanOrEqual(2);
    expect(new Set(links.map((pair) => pair.toSorted().join())).size).toBe(links.length);
    const seen = new Set([0]);
    for (const from of seen) for (const [a, b] of links) {
      if (a === from) seen.add(b);
      if (b === from) seen.add(a);
    }
    expect(seen.size).toBe(stars.length);
    // Ninguna línea pasa por encima de una estrella que no es suya
    for (const [a, b] of links) for (const [i, [x, y]] of stars.entries()) {
      if (i === a || i === b) continue;
      const [[ax, ay], [bx, by]] = [stars[a]!, stars[b]!];
      const t = ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2);
      if (t > 0 && t < 1) expect(Math.hypot(ax + (bx - ax) * t - x, ay + (by - ay) * t - y), `${a}-${b} y ${i}`).toBeGreaterThan(5);
    }
  });
});

describe('tesela', () => {
  const lines = (groups: number[], size: number): boolean[][] => {
    if (groups.length === 0 || groups[0] === 0) return [Array.from({ length: size }, () => false)];
    const [first, ...rest] = groups as [number, ...number[]];
    const all: boolean[][] = [];
    for (let gap = 0; gap + first <= size; gap++) {
      const head = Array.from({ length: gap + first }, (_, i) => i >= gap);
      if (rest.length === 0) all.push([...head, ...Array.from({ length: size - head.length }, () => false)]);
      else if (head.length < size) for (const tail of lines(rest, size - head.length - 1)) all.push([...head, false, ...tail]);
    }
    return all;
  };
  it.each(MOSAICS)('$name se deduce sin adivinar', ({ rows }) => {
    const art = rows.map((row) => [...row].map((c) => c !== '.'));
    const known: (boolean | null)[][] = art.map((row) => row.map(() => null));
    const solve = (cells: { y: number; x: number }[]) => {
      const options = lines(clues(cells.map(({ y, x }) => art[y]![x]!)), cells.length).filter((line) => line.every((v, i) => {
        const now = known[cells[i]!.y]![cells[i]!.x];
        return now === null || now === v;
      }));
      let changed = false;
      for (const [i, { y, x }] of cells.entries()) if (known[y]![x] === null && options.every((line) => line[i] === options[0]![i])) {
        known[y]![x] = options[0]![i]!;
        changed = true;
      }
      return changed;
    };
    for (let go = true; go;) {
      go = false;
      for (let y = 0; y < art.length; y++) go = solve(art[y]!.map((_, x) => ({ y, x }))) || go;
      for (let x = 0; x < art[0]!.length; x++) go = solve(art.map((_, y) => ({ y, x }))) || go;
    }
    expect(known).toEqual(art);
  });
});

describe('alquimia', () => {
  it.each(RECIPES)('$name tiene solución', ({ colors, seed }) => {
    const mess = (flasks: number[][]) => flasks.reduce((sum, flask) => sum + flask.filter((c, i) => i > 0 && c !== flask[i - 1]).length, 0);
    const done = (flask: number[]) => flask.length === 0 || (flask.length === 4 && flask.every((c) => c === flask[0]));
    const seen = new Set<string>();
    const stacks: number[][][][] = [];
    const push = (flasks: number[][]) => {
      const key = flasks.map((flask) => flask.join('')).toSorted().join('|');
      if (seen.has(key)) return;
      seen.add(key);
      (stacks[mess(flasks)] ??= []).push(flasks);
    };
    push(deal(colors, seed));
    let solved = false;
    while (!solved) {
      const flasks = stacks.find((stack) => stack && stack.length > 0)?.pop();
      if (!flasks) break;
      solved = flasks.every(done);
      for (const [i, from] of flasks.entries()) for (const [j, to] of flasks.entries()) {
        if (i === j || from.length === 0 || to.length === 4 || (to.length > 0 && to.at(-1) !== from.at(-1))) continue;
        const run = from.length - 1 - from.findLastIndex((c) => c !== from.at(-1));
        const count = Math.min(run, 4 - to.length);
        push(flasks.map((flask, k) => (k === i ? flask.slice(0, -count) : k === j ? [...flask, ...from.slice(-count)] : flask)));
      }
    }
    expect(solved).toBe(true);
  });
});
