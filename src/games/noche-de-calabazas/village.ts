import { clamp } from '@/game-kit/math';
import { ball, Batch, box, bright, cone, fuse, rock, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';
import { FOE_PARTS } from './models';
import type { FoeKind } from './models';

const NIGHT: Mood = { sky: '#262a4e', above: '#cfd0f2', below: '#5f5a86', sun: '#e8e6ff', ambient: 1.8, power: 1.9 };
const DAWN: Mood = { sky: '#ffb98a', above: '#ffe8d6', below: '#a87890', sun: '#ffe0a8', ambient: 2, power: 2.4 };
const CELL = 7;

export const hash = (x: number, y: number) => {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
};

export interface Prop { kind: 'tree' | 'grave' | 'lamp' | 'patch' | 'fence' | 'mush'; x: number; y: number; r: number; turn: number }

/** Lo que hay en cada casilla del pueblo: siempre lo mismo en el mismo sitio. */
export function propAt(cx: number, cy: number): Prop | null {
  if (Math.abs(cx) + Math.abs(cy) < 1) return null;
  const roll = hash(cx, cy);
  const [x, y, turn] = [(cx + 0.2 + hash(cx, cy + 9) * 0.6) * CELL, (cy + 0.2 + hash(cx + 9, cy) * 0.6) * CELL, hash(cx + 4, cy + 4) * 6];
  if (roll < 0.17) return { kind: 'tree', x, y, r: 0.55, turn };
  if (roll < 0.34) return { kind: 'grave', x, y, r: 0.5, turn: (turn % 0.6) - 0.3 };
  if (roll < 0.42) return { kind: 'lamp', x, y, r: 0.3, turn };
  if (roll < 0.52) return { kind: 'patch', x, y, r: 0, turn };
  if (roll < 0.6) return { kind: 'fence', x, y, r: 0, turn: Math.round(turn) * 1.57 };
  if (roll < 0.7) return { kind: 'mush', x, y, r: 0, turn };
  return null;
}

export class Village extends World {
  readonly foes: Record<FoeKind, Batch>;
  readonly bits: Record<'gem' | 'coin' | 'chest' | 'candy' | 'broom' | 'bat' | 'ghost' | 'orb' | 'aura' | 'puddle' | 'ray' | 'ring' | 'heart', Batch>;
  private readonly props: Record<Prop['kind'] | 'glow' | 'tile' | 'ground', Batch>;

  constructor() {
    super({ mood: NIGHT, near: 26, far: 58, sun: [-8, 18, 5], shadow: 19 });
    const make = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const many: Partial<Record<FoeKind, number>> = { king: 3, hag: 3, count: 3 };
    this.foes = Object.fromEntries(Object.entries(FOE_PARTS).map(([kind, parts]) => [kind, make(parts(), many[kind as FoeKind] ?? 170)])) as Record<FoeKind, Batch>;
    const glow = { material: bright(), shadow: false };
    const soft = (opacity: number) => ({ material: bright(opacity), shadow: false });
    this.bits = {
      gem: make([ball([0.17, 0.15, 0.17], '#ffffff', [0, 0, 0], [0, 0, 0], 8), cone(0.13, 0.17, '#ffffff', [-0.22, 0, 0], [0, 0, -1.57], 5), cone(0.13, 0.17, '#ffffff', [0.22, 0, 0], [0, 0, 1.57], 5)], 420, glow),
      coin: make([tube(0.26, 0.26, 0.07, '#ffb52e', [0, 0, 0], [1.57, 0, 0], 14), tube(0.16, 0.16, 0.09, '#fff0a0', [0, 0, 0], [1.57, 0, 0], 14)], 120, glow),
      chest: make([box([1.2, 0.6, 0.8], '#8a4b2a', [0, 0.3, 0]), box([1.24, 0.3, 0.84], '#a85f36', [0, 0.72, 0]), box([0.2, 0.96, 0.86], '#ffd23f', [-0.36, 0.45, 0]), box([0.2, 0.96, 0.86], '#ffd23f', [0.36, 0.45, 0]), box([0.24, 0.26, 0.1], '#fff0a0', [0, 0.56, 0.42])], 5),
      candy: make([ball([0.2, 0.17, 0.17], '#ffffff', [0, 0, 0], [0, 0, 0], 8), ball([0.08, 0.175, 0.175], '#ff3b8a', [0, 0, 0], [0, 0, 0], 8), cone(0.15, 0.2, '#ffd1ea', [-0.27, 0, 0], [0, 0, -1.57], 5), cone(0.15, 0.2, '#ffd1ea', [0.27, 0, 0], [0, 0, 1.57], 5)], 130, glow),
      broom: make([tube(0.05, 0.05, 1.2, '#b5794a', [0.2, 0, 0], [0, 0, 1.57]), cone(0.26, 0.7, '#ffc861', [-0.7, 0, 0], [0, 0, -1.57], 7), tube(0.13, 0.13, 0.1, '#e0263c', [-0.4, 0, 0], [0, 0, 1.57])], 8),
      bat: make([box([0.8, 0.09, 0.2], '#c9b6ff', [0.28, 0, 0.18], [0, 0.6, 0]), box([0.8, 0.09, 0.2], '#a78bff', [-0.28, 0, 0.18], [0, -0.6, 0]), ball([0.17, 0.1, 0.17], '#fff36b', [0, 0, -0.02])], 12, glow),
      ghost: make([ball([0.3, 0.36, 0.3], '#e4f4ff'), tube(0.29, 0.34, 0.32, '#e4f4ff', [0, -0.2, 0]), ball([0.05, 0.08, 0.04], '#2a1f3a', [-0.11, 0.06, 0.28]), ball([0.05, 0.08, 0.04], '#2a1f3a', [0.11, 0.06, 0.28]), ball([0.07, 0.04, 0.03], '#ff9ab8', [0, -0.08, 0.3])], 8, soft(0.85)),
      orb: make([ball(0.24, '#ffffff', [0, 0, 0], [0, 0, 0], 8)], 90, glow),
      aura: make([tube(1, 1, 0.02, '#ffffff', [0, 0, 0], [0, 0, 0], 40)], 3, soft(0.2)),
      puddle: make([tube(1, 1, 0.03, '#8ee04a', [0, 0, 0], [0, 0, 0], 14), tube(0.6, 0.6, 0.035, '#c4ff7a', [0.12, 0.01, 0.1], [0, 0, 0], 12)], 40, soft(0.6)),
      ray: make([box([0.16, 1, 0.16], '#ffffff', [0, 0.5, 0])], 60, soft(0.9)),
      ring: make([tube(1, 1, 0.02, '#ffffff', [0, 0, 0], [0, 0, 0], 28)], 14, soft(0.3)),
      heart: make([ball([0.2, 0.18, 0.12], '#ff4d6b', [-0.13, 0.08, 0]), ball([0.2, 0.18, 0.12], '#ff4d6b', [0.13, 0.08, 0]), cone(0.27, 0.36, '#ff4d6b', [0, -0.14, 0], [3.14, 0, 0], 8)], 12, glow),
    };
    this.props = {
      ground: make([box([90, 0.1, 90], '#4a6e66', [0, -0.12, 0])], 1),
      tile: make([tube(1, 1, 0.03, '#ffffff', [0, -0.05, 0], [0, 0, 0], 7)], 160),
      tree: make([tube(0.2, 0.36, 2.2, '#4a3350', [0, 1.1, 0], [0, 0, 0.06], 7), box([0.12, 1.3, 0.12], '#4a3350', [0.5, 2.2, 0], [0, 0, -0.9]), box([0.12, 1.2, 0.12], '#4a3350', [-0.44, 2.4, 0.1], [0.2, 0, 0.8]), rock([0.95, 0.8, 0.95], '#d9642b', [0.5, 2.95, 0]), rock([0.85, 0.7, 0.85], '#b5487a', [-0.62, 3, 0.1]), rock([0.7, 0.6, 0.7], '#f0953a', [0, 3.5, -0.1])], 60),
      grave: make([box([0.95, 0.95, 0.24], '#8f8bb5', [0, 0.48, 0]), tube(0.475, 0.475, 0.24, '#8f8bb5', [0, 0.95, 0], [1.57, 0, 0], 14), box([0.12, 0.5, 0.05], '#6b6694', [0, 0.92, 0.12]), box([0.36, 0.12, 0.05], '#6b6694', [0, 1.02, 0.12]), box([1.2, 0.12, 0.6], '#5a4f86', [0, 0.05, 0.1])], 60),
      lamp: make([tube(0.07, 0.1, 2.6, '#2a2040', [0, 1.3, 0]), box([0.5, 0.56, 0.5], '#ffcf5a', [0, 2.8, 0]), cone(0.46, 0.34, '#2a2040', [0, 3.24, 0], [0, 0.78, 0], 4), box([0.56, 0.08, 0.56], '#2a2040', [0, 2.5, 0])], 40),
      glow: make([tube(2.6, 2.6, 0.02, '#ffcf5a', [0, 0, 0], [0, 0, 0], 24)], 40, soft(0.16)),
      patch: make([...FOE_PARTS.pumpkin().slice(0, 10), ball([0.5, 0.07, 0.5], '#5a8f3c', [0.5, 0.05, 0.3]), ball([0.4, 0.07, 0.4], '#6ba346', [-0.6, 0.05, -0.1])], 40),
      fence: make([box([3, 0.1, 0.08], '#6a4a70', [0, 0.45, 0]), box([3, 0.1, 0.08], '#6a4a70', [0, 0.8, 0]), ...[-1.3, -0.65, 0, 0.65, 1.3].flatMap((x) => [box([0.16, 1, 0.12], '#7f5a86', [x, 0.5, 0]), cone(0.12, 0.2, '#7f5a86', [x, 1.08, 0], [0, 0.78, 0], 4)])], 40),
      mush: make([tube(0.1, 0.13, 0.34, '#f4ead2', [0, 0.17, 0]), ball([0.32, 0.2, 0.32], '#e0263c', [0, 0.38, 0]), ball(0.06, '#ffffff', [0.12, 0.54, 0.12]), ball(0.05, '#ffffff', [-0.14, 0.52, 0.04]), tube(0.07, 0.09, 0.22, '#f4ead2', [0.42, 0.11, 0.1]), ball([0.2, 0.13, 0.2], '#ff8a1e', [0.42, 0.25, 0.1])], 40),
    };
  }

  /** Suelo y decorado alrededor de un punto. `dawn` va de 0 a 1 al final de la noche. */
  ground(x: number, y: number, dawn: number) {
    this.blend(NIGHT, DAWN, clamp(dawn, 0, 1));
    const { props } = this;
    for (const batch of Object.values(props)) batch.begin();
    props.ground.put(x, 0, y);
    const [cx, cy] = [Math.floor(x / CELL), Math.floor(y / CELL)];
    for (let i = -6; i <= 6; i++) for (let j = -7; j <= 4; j++) {
      const [gx, gy] = [cx + i, cy + j];
      const tone = hash(gx + 31, gy);
      props.tile.put((gx + tone) * CELL, 0, (gy + hash(gx, gy + 17)) * CELL, { s: 1.6 + tone * 2.4, sy: 1, ry: tone * 6, color: tone < 0.5 ? '#5a8272' : '#3f5f5e' });
      const prop = propAt(gx, gy);
      if (!prop) continue;
      props[prop.kind].put(prop.x, 0, prop.y, { ry: prop.turn, s: prop.kind === 'tree' ? 0.62 + tone * 0.2 : 1 });
      if (prop.kind === 'lamp') props.glow.put(prop.x, 0.02, prop.y);
    }
    for (const batch of Object.values(props)) batch.flush();
  }

  /** Empuja un punto fuera de árboles y lápidas. */
  static solid(x: number, y: number, r: number) {
    const [cx, cy] = [Math.floor(x / CELL), Math.floor(y / CELL)];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const prop = propAt(cx + i, cy + j);
      if (!prop?.r) continue;
      const [dx, dy] = [x - prop.x, y - prop.y];
      const gap = Math.hypot(dx, dy) || 0.01;
      if (gap < prop.r + r) return { x: prop.x + (dx / gap) * (prop.r + r), y: prop.y + (dy / gap) * (prop.r + r) };
    }
    return null;
  }

  begin() {
    for (const batch of [...Object.values(this.foes), ...Object.values(this.bits)]) batch.begin();
  }
  flush() {
    for (const batch of [...Object.values(this.foes), ...Object.values(this.bits)]) batch.flush();
  }
}
