import { between, createRng, distance } from '@/game-kit';
import type { Track } from './tracks';

export interface Prop {
  x: number;
  y: number;
  r: number;
  tone: number;
}

export interface Scenery {
  road: Path2D;
  props: Prop[];
  /** Manchas grandes del terreno, sin relieve. */
  patches: Prop[];
}

/** Trazado y decorado fijos de un circuito, para no recalcularlos en cada fotograma. */
export function buildScenery(track: Track): Scenery {
  const { line, width } = track;
  const road = new Path2D();
  line.forEach((point, i) => (i === 0 ? road.moveTo(point.x, point.y) : road.lineTo(point.x, point.y)));
  road.closePath();

  const rng = createRng(track.line.length * 31);
  const xs = line.map((point) => point.x);
  const ys = line.map((point) => point.y);
  const [minX, maxX, minY, maxY] = [Math.min(...xs) - 500, Math.max(...xs) + 500, Math.min(...ys) - 400, Math.max(...ys) + 400];
  const props: Prop[] = [];
  for (let i = 0; i < 700 && props.length < 260; i++) {
    const prop = { x: between(rng, minX, maxX), y: between(rng, minY, maxY), r: between(rng, 12, 34), tone: rng() };
    const clear = line.every((point) => distance(point.x, point.y, prop.x, prop.y) > width / 2 + prop.r + 22);
    if (clear) props.push(prop);
  }
  const patches = Array.from({ length: 70 }, () => ({ x: between(rng, minX, maxX), y: between(rng, minY, maxY), r: between(rng, 60, 190), tone: rng() }));
  return { road, props, patches };
}
