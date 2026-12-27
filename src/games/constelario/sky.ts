export type Point = readonly [number, number];
export interface Drawing {
  id: string;
  name: string;
  /** Estrellas, en una lámina de 100×100. */
  stars: readonly Point[];
  /** Parejas de estrellas unidas. */
  links: readonly Point[];
  /** Líneas que hay que recorrer dos veces. */
  twice: readonly number[];
  /** Líneas que solo se recorren en el orden escrito. */
  arrows: readonly number[];
  /** Con niebla solo se ven las líneas que salen de estrellas ya visitadas. */
  fog: boolean;
  /** Colores de los cristales y sitio del ojo, si lo hay. */
  colors: readonly string[];
  eyes: readonly Point[];
}

/** Trazo sobre una constelación: por dónde se ha pasado y qué queda. */
export class Trace {
  route: number[] = [];
  readonly uses: number[];
  private trail: number[] = [];
  constructor(readonly drawing: Drawing, route: readonly number[] = []) {
    this.uses = drawing.links.map(() => 0);
    for (const star of route) this.visit(star);
  }

  need(link: number) { return this.drawing.twice.includes(link) ? 2 : 1; }
  left(link: number) { return this.need(link) - this.uses[link]!; }
  get total() { return this.drawing.links.length + this.drawing.twice.length; }
  get drawn() { return this.trail.length; }
  get done() { return this.drawn === this.total; }
  /** Última línea trazada. */
  get lastLink() { return this.trail.at(-1) ?? -1; }

  /** Línea por la que se puede ir de una estrella a otra. */
  way(from: number, to: number) {
    const { links, arrows } = this.drawing;
    return links.findIndex(([a, b], i) => this.left(i) > 0 && ((a === from && b === to) || (a === to && b === from && !arrows.includes(i))));
  }

  get stuck() {
    const last = this.route.at(-1);
    return last !== undefined && !this.done && this.drawing.stars.every((_, i) => this.way(last, i) < 0);
  }

  visit(star: number) {
    const last = this.route.at(-1);
    if (last === undefined) {
      this.route.push(star);
      return true;
    }
    const link = this.way(last, star);
    if (link < 0) return false;
    this.uses[link]! += 1;
    this.trail.push(link);
    this.route.push(star);
    return true;
  }

  undo() {
    if (this.route.pop() === undefined) return false;
    const link = this.trail.pop();
    if (link !== undefined) this.uses[link]! -= 1;
    return true;
  }
}

/** Completa un trazo empezado; `null` si ya no tiene arreglo. */
export function solve(drawing: Drawing, route: readonly number[] = [], budget = 60000): number[] | null {
  const trace = new Trace(drawing, route);
  const around = drawing.stars.map((_, i) => drawing.links.flatMap(([a, b]) => (a === i ? [b] : b === i ? [a] : [])));
  let steps = 0;
  /** Lo que queda tiene que ser una sola pieza y con las cuentas de cada estrella cuadradas. */
  const possible = (at: number) => {
    const free = drawing.stars.map(() => 0);
    drawing.links.forEach(([a, b], i) => {
      free[a]! += trace.left(i);
      free[b]! += trace.left(i);
    });
    const odd = free.flatMap((n, i) => (n % 2 === 1 ? [i] : []));
    if (odd.length > 2 || (odd.length === 2 && !odd.includes(at))) return false;
    const seen = new Set([at]);
    for (const star of seen) for (const [i, [a, b]] of drawing.links.entries()) if (trace.left(i) > 0) {
      if (a === star) seen.add(b);
      if (b === star) seen.add(a);
    }
    return free.every((n, i) => n === 0 || seen.has(i));
  };
  const go = (at: number): boolean => {
    if (trace.done) return true;
    if (++steps > budget || !possible(at)) return false;
    for (const next of around[at]!) if (trace.way(at, next) >= 0) {
      trace.visit(next);
      if (go(next)) return true;
      trace.undo();
    }
    return false;
  };
  const last = trace.route.at(-1);
  if (last !== undefined) return go(last) ? trace.route : null;
  for (let i = 0; i < drawing.stars.length; i++) {
    trace.visit(i);
    if (go(i)) return trace.route;
    trace.undo();
  }
  return null;
}

/** Trozos de lámina que encierran las líneas, con las líneas que los bordean. */
export function panes({ stars, links }: Pick<Drawing, 'stars' | 'links'>) {
  const spots: Point[] = [...stars];
  const parts: { a: number; b: number; link: number }[] = [];
  const cuts = links.map(([a, b]) => [{ t: 0, spot: a }, { t: 1, spot: b }]);
  links.forEach(([a, b], i) => {
    const [p, q] = [stars[a]!, stars[b]!];
    for (let j = i + 1; j < links.length; j++) {
      const [c, d] = links[j]!;
      if ([c, d].includes(a) || [c, d].includes(b)) continue;
      const [r, s] = [stars[c]!, stars[d]!];
      const [ux, uy, vx, vy] = [q[0] - p[0], q[1] - p[1], s[0] - r[0], s[1] - r[1]];
      const cross = ux * vy - uy * vx;
      if (Math.abs(cross) < 1e-6) continue;
      const t = ((r[0] - p[0]) * vy - (r[1] - p[1]) * vx) / cross;
      const u = ((r[0] - p[0]) * uy - (r[1] - p[1]) * ux) / cross;
      if (t <= 0 || t >= 1 || u <= 0 || u >= 1) continue;
      const [x, y] = [p[0] + ux * t, p[1] + uy * t];
      let spot = spots.findIndex(([sx, sy], n) => n >= stars.length && Math.hypot(sx - x, sy - y) < 0.01);
      if (spot < 0) spot = spots.push([x, y]) - 1;
      cuts[i]!.push({ t, spot });
      cuts[j]!.push({ t: u, spot });
    }
  });
  cuts.forEach((list, link) => {
    const order = list.toSorted((x, y) => x.t - y.t);
    for (let k = 1; k < order.length; k++) if (order[k]!.spot !== order[k - 1]!.spot) parts.push({ a: order[k - 1]!.spot, b: order[k]!.spot, link });
  });
  // Se recorre cada borde girando siempre hacia el mismo lado.
  const angle = (a: number, b: number) => Math.atan2(spots[b]![1] - spots[a]![1], spots[b]![0] - spots[a]![0]);
  const next = spots.map((_, i) => parts.flatMap(({ a, b, link }) => (a === i ? [{ to: b, link }] : b === i ? [{ to: a, link }] : [])).toSorted((x, y) => angle(i, x.to) - angle(i, y.to)));
  const seen = new Set<string>();
  const result: { points: Point[]; links: number[] }[] = [];
  for (const start of parts.flatMap(({ a, b, link }) => [{ from: a, to: b, link }, { from: b, to: a, link }])) {
    if (seen.has(`${start.from}-${start.to}`)) continue;
    const points: Point[] = [];
    const around = new Set<number>();
    let { from, to, link } = start;
    while (!seen.has(`${from}-${to}`)) {
      seen.add(`${from}-${to}`);
      points.push(spots[from]!);
      around.add(link);
      const list = next[to]!;
      const k = list.findIndex((item) => item.to === from);
      const turn = list[(k + 1) % list.length]!;
      [from, to, link] = [to, turn.to, turn.link];
    }
    const area = points.reduce((sum, [x, y], i) => sum + x * points[(i + 1) % points.length]![1] - y * points[(i + 1) % points.length]![0], 0) / 2;
    if (area < -4) result.push({ points, links: [...around] });
  }
  return result;
}
