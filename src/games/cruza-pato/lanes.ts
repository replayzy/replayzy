import { clamp } from '@/game-kit/math';

export const COLS = 9;
/** Largo de la vuelta que da el tráfico, en casillas. */
export const LOOP = 17;
/** Filas que ocupa cada barrio. */
export const ZONE = 45;

export type Kind = 'grass' | 'road' | 'river' | 'pads' | 'rail';
export type Power = 'helmet' | 'wings' | 'clock' | 'magnet';
export interface Lane {
  kind: Kind;
  speed: number;
  items: { x: number; w: number; look: number }[];
  /** Columnas que no se pueden pisar. En los nenúfares, las que no tienen hoja. */
  trees: number[];
  phase: number;
  coins: number[];
  big: boolean;
  power: { col: number; kind: Power } | null;
}

export const zoneAt = (row: number) => Math.floor(Math.max(0, row) / ZONE);
const range = [...Array(COLS).keys()];

/** Va escribiendo el camino por tandas: tráfico, río o vía, y después un respiro. */
export class Course {
  readonly lanes: Lane[] = [];
  private readonly rng: () => number;
  private readonly rich: number;
  private wait = 14;

  constructor(rng: () => number, rich: number) {
    this.rng = rng;
    this.rich = rich;
  }

  private add(lane: Partial<Lane> & { kind: Kind }) {
    this.lanes.push({ speed: 0, items: [], trees: [], phase: this.rng() * 6, coins: [], big: false, power: null, ...lane });
  }

  grow(until: number) {
    const { rng, lanes } = this;
    while (lanes.length < until) {
      const i = lanes.length;
      if (i < 4) {
        this.add({ kind: 'grass', trees: i === 0 ? [0, 1, 7, 8] : i === 2 ? [0, 8] : [], coins: i === 3 ? [4] : [] });
        continue;
      }
      const hard = clamp(i / 190, 0, 1);
      const roll = rng();
      const kind: Kind = i < 8 ? 'road' : roll < 0.52 ? 'road' : roll < 0.74 ? 'river' : roll < 0.84 ? 'pads' : 'rail';
      const size = kind === 'rail' ? 1 + Number(rng() < hard * 0.6) : kind === 'pads' ? 1 : i < 8 ? 1 : 1 + Math.floor(rng() * (2 + hard * 2.5));
      let way = rng() < 0.5 ? 1 : -1;
      for (let n = 0; n < size; n++) {
        way = rng() < 0.7 ? -way : way;
        this.lane(kind, way, hard);
      }
      const rest = 1 + Math.floor(rng() * 2);
      for (let n = 0; n < rest; n++) {
        const trees = lanes.at(-1)?.kind === 'pads' ? [] : range.filter(() => rng() < 0.26).slice(0, 4);
        const free = range.filter((col) => !trees.includes(col));
        const spot = free[Math.floor(rng() * free.length)]!;
        this.wait -= 1;
        const power = this.wait <= 0 && spot > 0 && spot < 8;
        if (power) this.wait = 11 + Math.floor(rng() * 8);
        this.add({ kind: 'grass', trees, coins: !power && rng() < 0.45 ? [spot] : [], big: rng() < 0.05 + this.rich * 0.06, power: power ? { col: spot, kind: (['helmet', 'wings', 'clock', 'magnet'] as const)[Math.floor(rng() * 4)]! } : null });
      }
    }
  }

  private lane(kind: Kind, way: number, hard: number) {
    const { rng } = this;
    if (kind === 'rail') this.add({ kind, speed: way * 26 });
    else if (kind === 'pads') {
      // Al menos una hoja se alcanza en línea recta desde la fila anterior.
      const before = this.lanes.at(-1)!.trees;
      const open = range.filter((col) => !before.includes(col) && col > 0 && col < 8);
      const sure = open[Math.floor(rng() * open.length)] ?? 4;
      this.add({ kind, trees: range.filter((col) => col !== sure && rng() < 0.52), coins: rng() < 0.4 ? [sure] : [] });
    } else {
      const river = kind === 'river';
      const speed = way * (river ? 0.9 + rng() * (0.8 + hard * 0.7) : 1.4 + rng() * (1.4 + hard * 2.2));
      const items: Lane['items'] = [];
      for (let x = 0; x < LOOP - 3.6;) {
        const w = river ? 2.4 + Math.floor(rng() * 2) : rng() < 0.28 ? 2.3 : 1.35;
        items.push({ x, w, look: Math.floor(rng() * 6) });
        x += w + (river ? 1.3 + rng() * (1 + hard * 0.6) : 2.4 + rng() * (2.6 - hard * 1.1));
      }
      this.add({ kind, speed, items, coins: !river && rng() < 0.4 ? [Math.floor(rng() * COLS)] : [], big: rng() < 0.05 + this.rich * 0.06 });
    }
  }
}
