import { Group } from 'three';
import type { Mesh } from 'three';
import { ball, box, fuse, model, tube } from '@/game-kit/three';
import type { Part } from '@/game-kit/three';

interface Build { style: 'coupe' | 'mini' | 'truck' | 'wedge' | 'open' | 'classic'; paint: string; trim: string; glass?: string }

/** Coches del garaje y de los rivales. Miran hacia +x. */
const CARS: Record<string, Build> = {
  chispa: { style: 'coupe', paint: '#e63329', trim: '#fff1cf' },
  mini: { style: 'mini', paint: '#29b6c9', trim: '#ffffff' },
  abuelo: { style: 'classic', paint: '#f0b429', trim: '#7a3b1e' },
  muro: { style: 'truck', paint: '#5a8f3c', trim: '#24303a' },
  rayo: { style: 'wedge', paint: '#7a4cf0', trim: '#ffe14d' },
  taxi: { style: 'coupe', paint: '#ffc400', trim: '#1f2430' },
  cometa: { style: 'open', paint: '#ff5c9a', trim: '#ffffff' },
  patrulla: { style: 'truck', paint: '#2446c4', trim: '#ffffff' },
  oro: { style: 'wedge', paint: '#ffb700', trim: '#fff6c9' },
};
const INK = '#20242f';

function shell({ style, paint, trim, glass = '#9fdcf0' }: Build): Part[] {
  const lamp = (x: number, y: number, z: number, color: string) => box([0.1, 0.16, 0.34], color, [x, y, z]);
  const lights = (front: number, rear: number, y: number, z: number) => [-1, 1].flatMap((side) => [lamp(front, y, side * z, '#fff7c2'), lamp(rear, y, side * z, '#ff3030')]);
  switch (style) {
    case 'coupe': return [
      box([2.7, 0.42, 1.36], paint, [0, 0.52, 0]), box([2.4, 0.2, 1.2], paint, [0, 0.8, 0]), box([1.3, 0.42, 1.08], glass, [-0.18, 1.06, 0]), box([0.98, 0.1, 1.12], paint, [-0.2, 1.3, 0]),
      box([2.72, 0.05, 0.34], trim, [0, 0.92, 0]), box([1, 0.05, 0.34], trim, [-0.2, 1.37, 0]), box([0.34, 0.07, 1.5], INK, [-1.3, 1.16, 0]), box([0.1, 0.3, 0.1], INK, [-1.24, 0.98, 0.5]), box([0.1, 0.3, 0.1], INK, [-1.24, 0.98, -0.5]),
      box([2.8, 0.14, 1.42], INK, [0, 0.32, 0]), ...lights(1.33, -1.33, 0.62, 0.46),
    ];
    case 'mini': return [
      box([2, 0.5, 1.3], paint, [0, 0.58, 0]), box([1.3, 0.5, 1.12], glass, [-0.14, 1.05, 0]), box([1.36, 0.14, 1.2], trim, [-0.14, 1.36, 0]), box([0.12, 0.5, 1.16], paint, [-0.2, 1.05, 0]),
      ball([0.3, 0.2, 0.3], paint, [0.9, 0.72, 0.42]), ball([0.3, 0.2, 0.3], paint, [0.9, 0.72, -0.42]), box([2.1, 0.14, 1.36], INK, [0, 0.32, 0]), ...lights(1, -1, 0.66, 0.42), box([0.9, 0.1, 0.9], '#a8643c', [-0.14, 1.48, 0]),
    ];
    case 'truck': return [
      box([2.7, 0.55, 1.5], paint, [0, 0.72, 0]), box([1, 0.55, 1.3], glass, [0.1, 1.25, 0]), box([1.1, 0.12, 1.4], paint, [0.08, 1.56, 0]), box([1.1, 0.28, 1.36], INK, [-0.8, 1.02, 0]),
      box([0.16, 0.36, 1.56], trim, [1.4, 0.62, 0]), box([2.76, 0.14, 0.4], trim, [0, 0.98, 0]), box([0.2, 0.14, 1.1], '#ffe14d', [0.1, 1.7, 0]), ...lights(1.45, -1.36, 0.8, 0.54), box([2.7, 0.14, 1.5], INK, [0, 0.42, 0]),
    ];
    case 'wedge': return [
      box([1.5, 0.4, 1.44], paint, [-0.55, 0.6, 0]), box([1.5, 0.24, 1.3], paint, [0.75, 0.48, 0], [0, 0, -0.09]), box([1.1, 0.34, 0.96], glass, [-0.1, 0.92, 0], [0, 0, -0.16]), box([0.5, 0.1, 0.9], paint, [-0.4, 1.12, 0]),
      box([0.5, 0.08, 1.7], trim, [-1.25, 1.2, 0]), box([0.12, 0.42, 0.1], trim, [-1.2, 0.98, 0.62]), box([0.12, 0.42, 0.1], trim, [-1.2, 0.98, -0.62]), box([2.6, 0.05, 0.2], trim, [0.2, 0.72, 0.5], [0, 0, -0.08]), box([2.6, 0.05, 0.2], trim, [0.2, 0.72, -0.5], [0, 0, -0.08]),
      box([2.9, 0.12, 1.46], INK, [0, 0.32, 0]), ...lights(1.42, -1.32, 0.56, 0.48),
    ];
    case 'open': return [
      box([2.9, 0.3, 0.62], paint, [0, 0.52, 0]), box([1.2, 0.36, 1.24], paint, [-0.4, 0.55, 0]), ball([0.27, 0.28, 0.27], trim, [-0.3, 1, 0]), box([0.1, 0.12, 0.3], INK, [-0.07, 1.02, 0]), box([0.6, 0.34, 0.3], paint, [-0.85, 0.9, 0]),
      box([0.36, 0.08, 1.6], trim, [1.42, 0.42, 0]), box([0.4, 0.08, 1.5], trim, [-1.4, 1.16, 0]), box([0.1, 0.5, 0.08], INK, [-1.35, 0.92, 0.4]), box([0.1, 0.5, 0.08], INK, [-1.35, 0.92, -0.4]), box([0.1, 0.16, 0.3], '#ff3030', [-1.46, 0.56, 0]),
    ];
    case 'classic': return [
      box([1.4, 0.44, 0.94], paint, [0.6, 0.72, 0]), box([1.2, 0.6, 1.24], paint, [-0.55, 0.76, 0]), box([0.86, 0.5, 1.1], glass, [-0.5, 1.26, 0]), box([1.04, 0.12, 1.26], trim, [-0.5, 1.56, 0]),
      ball([0.44, 0.24, 0.2], trim, [0.86, 0.64, 0.6]), ball([0.44, 0.24, 0.2], trim, [0.86, 0.64, -0.6]), ball([0.46, 0.26, 0.2], trim, [-0.86, 0.64, 0.66]), ball([0.46, 0.26, 0.2], trim, [-0.86, 0.64, -0.66]),
      ball(0.17, '#fff7c2', [1.3, 0.84, 0.38]), ball(0.17, '#fff7c2', [1.3, 0.84, -0.38]), box([0.1, 0.5, 0.8], '#d8dde6', [1.32, 0.7, 0]), box([0.1, 0.16, 0.9], '#ff3030', [-1.17, 0.7, 0]), box([2.5, 0.12, 1.1], INK, [0, 0.42, 0]),
    ];
  }
}

export class Car {
  readonly group = new Group();
  private readonly body: Mesh;
  private readonly wheels: Mesh[] = [];

  constructor(id: string) {
    const build = CARS[id] ?? CARS.chispa!;
    this.body = model(fuse(shell(build)));
    this.group.add(this.body);
    const radius = build.style === 'truck' ? 0.42 : build.style === 'open' ? 0.38 : 0.33;
    const reach = build.style === 'mini' ? 0.68 : 0.88;
    const half = build.style === 'open' ? 0.76 : 0.68;
    for (const [x, z] of [[reach, -half], [reach, half], [-reach, -half], [-reach, half]] as const) {
      const wheel = model(fuse([tube(radius, radius, 0.3, INK, [0, 0, 0], [Math.PI / 2, 0, 0], 14), tube(radius * 0.55, radius * 0.55, 0.32, '#dfe4ec', [0, 0, 0], [Math.PI / 2, 0, 0], 6), box([radius * 1.5, 0.08, 0.33], INK)]));
      wheel.position.set(x, radius, z);
      wheel.rotation.order = 'YXZ';
      this.wheels.push(wheel);
      this.group.add(wheel);
    }
  }

  /** `x` y `z` en metros; `heading` como en la simulación. */
  pose(x: number, z: number, heading: number, { steer = 0, roll = 0, lift = 0, turn = 0, spin = 0 } = {}) {
    this.group.position.set(x, lift, z);
    this.group.rotation.y = -heading - spin;
    this.body.rotation.set(-roll, 0, lift ? 0.04 : 0);
    this.wheels.forEach((wheel, i) => wheel.rotation.set(0, i < 2 ? -steer * 0.45 : 0, -turn));
  }
}
