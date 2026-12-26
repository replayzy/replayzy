import { Group } from 'three';
import type { Mesh } from 'three';
import { ball, box, cone, fuse, model, tube } from '@/game-kit/three';
import type { Part } from '@/game-kit/three';

interface Coat { fur: string; belly: string; eyes: string; marks?: string; scarf?: string; extra?: 'pirate' | 'cape' | 'space' | 'crown' }

const COATS: Record<string, Coat> = {
  sombra: { fur: '#3d2c58', belly: '#57427a', eyes: '#ffe16b', scarf: '#ff4d4d' },
  teja: { fur: '#f28a2e', belly: '#ffe3bd', eyes: '#6ee06a', marks: '#c4601a', scarf: '#2f9bd6' },
  nube: { fur: '#f3f1f7', belly: '#ffffff', eyes: '#58b9ff', scarf: '#ff8fb8' },
  siames: { fur: '#ecd9b8', belly: '#fff4de', eyes: '#4fb4ff', marks: '#5b4032', scarf: '#7a55c7' },
  calico: { fur: '#fff3e2', belly: '#ffffff', eyes: '#8fd64f', marks: '#e07a2c', scarf: '#1fa38b' },
  pirata: { fur: '#7c7f92', belly: '#d9dbe6', eyes: '#ffe16b', marks: '#565a70', scarf: '#d63a3a', extra: 'pirate' },
  heroe: { fur: '#2b3a67', belly: '#ffd23f', eyes: '#ffffff', extra: 'cape' },
  astro: { fur: '#f4f6fb', belly: '#c9d2e6', eyes: '#ff9f1c', scarf: '#ff6b35', extra: 'space' },
  dorado: { fur: '#f7b500', belly: '#ffe680', eyes: '#c2186b', marks: '#d68a00', extra: 'crown' },
};

function bodyParts({ fur, belly, marks, scarf, extra }: Coat): Part[] {
  return [
    ball([0.35, 0.33, 0.64], fur, [0, 0.64, 0.02]),
    ball([0.29, 0.24, 0.5], belly, [0, 0.54, -0.08]),
    ...(marks ? [-0.12, 0.12, 0.34].map((z) => ball([0.33 - Math.abs(z) * 0.1, 0.335 - Math.abs(z) * 0.1, 0.045], marks, [0, 0.665, z])) : []),
    ...(scarf ? [tube(0.27, 0.32, 0.14, scarf, [0, 0.82, -0.46], [0.75, 0, 0]), box([0.14, 0.05, 0.42], scarf, [0.2, 0.92, -0.14], [0.25, -0.35, 0.2])] : []),
    ...(extra === 'cape' ? [box([0.62, 0.05, 0.95], '#e0263c', [0, 0.99, 0.12], [-0.12, 0, 0])] : []),
    ...(extra === 'space' ? [box([0.44, 0.34, 0.4], '#9aa6c4', [0, 1, 0.12]), tube(0.1, 0.14, 0.2, '#ff6b35', [-0.13, 0.98, 0.38], [1.57, 0, 0]), tube(0.1, 0.14, 0.2, '#ff6b35', [0.13, 0.98, 0.38], [1.57, 0, 0])] : []),
  ];
}

function headParts({ fur, belly, eyes, marks, extra }: Coat): Part[] {
  const parts = [
    ball([0.41, 0.36, 0.36], fur),
    ball([0.2, 0.13, 0.15], belly, [0, -0.13, -0.28]),
    ball([0.055, 0.04, 0.04], '#ff7d95', [0, -0.07, -0.43]),
  ];
  for (const side of [-1, 1]) {
    parts.push(
      cone(0.17, 0.34, marks ?? fur, [side * 0.24, 0.36, 0.02], [0, 0.78, side * -0.22], 4),
      cone(0.09, 0.2, '#ff9db0', [side * 0.235, 0.33, -0.06], [0, 0.78, side * -0.22], 4),
      ball([0.1, 0.125, 0.06], '#ffffff', [side * 0.16, 0.05, -0.315]),
      ball([0.082, 0.107, 0.05], eyes, [side * 0.16, 0.045, -0.34]),
      ball([0.035, 0.08, 0.03], '#1a1226', [side * 0.155, 0.045, -0.375]),
      ball([0.018, 0.022, 0.02], '#ffffff', [side * 0.155 + 0.03, 0.085, -0.395]),
      box([0.32, 0.012, 0.012], '#ffffff', [side * 0.32, -0.1, -0.31], [0, side * 0.35, side * 0.12]),
      box([0.3, 0.012, 0.012], '#ffffff', [side * 0.31, -0.16, -0.3], [0, side * 0.35, side * -0.12]),
    );
  }
  if (extra === 'pirate') parts.push(ball([0.4, 0.16, 0.38], '#1e1b2e', [0, 0.3, 0]), box([0.86, 0.26, 0.1], '#1e1b2e', [0, 0.4, -0.2], [-0.2, 0, 0]), box([0.14, 0.14, 0.02], '#ffffff', [0, 0.42, -0.262], [-0.2, 0, 0]), ball([0.13, 0.13, 0.05], '#1e1b2e', [0.16, 0.05, -0.36]));
  if (extra === 'cape') parts.push(ball([0.425, 0.13, 0.37], '#e0263c', [0, 0.05, 0.02]));
  if (extra === 'space') parts.push(tube(0.4, 0.42, 0.12, '#ff6b35', [0, -0.24, 0.04]), tube(0.02, 0.02, 0.3, '#9aa6c4', [0, 0.48, 0.1]), ball(0.06, '#ff3b5c', [0, 0.64, 0.1]));
  if (extra === 'crown') {
    parts.push(tube(0.25, 0.22, 0.13, '#fff0a0', [0, 0.4, 0]));
    for (let i = 0; i < 6; i++) parts.push(cone(0.07, 0.17, '#fff0a0', [Math.cos(i * 1.047) * 0.21, 0.53, Math.sin(i * 1.047) * 0.21], [0, 0, 0], 4));
  }
  return parts;
}

export interface Pose { run: number; air: number; slide: number; lean: number; sit?: boolean; time: number }

/** El gato, con patas, cabeza y cola que se mueven. Mira hacia -z. */
export class Cat {
  readonly group = new Group();
  private readonly spine = new Group();
  private readonly head: Mesh;
  private readonly legs: Mesh[] = [];
  private readonly tail: Group[] = [];

  constructor(skin: string) {
    const coat = COATS[skin] ?? COATS.sombra!;
    this.group.add(this.spine);
    this.head = model(fuse(headParts(coat)));
    this.head.position.set(0, 1.05, -0.62);
    this.spine.add(model(fuse(bodyParts(coat))), this.head);
    for (const [x, z] of [[-0.19, -0.4], [0.19, -0.4], [-0.2, 0.42], [0.2, 0.42]] as const) {
      const leg = model(fuse([tube(0.105, 0.085, 0.42, coat.fur, [0, -0.2, 0]), ball([0.11, 0.08, 0.14], coat.marks && coat.fur !== '#fff3e2' ? coat.marks : coat.belly, [0, -0.42, -0.03])]));
      leg.position.set(x, 0.5, z);
      this.legs.push(leg);
      this.spine.add(leg);
    }
    let parent: Group = this.spine;
    for (let i = 0; i < 6; i++) {
      const joint = new Group();
      joint.position.set(0, i ? 0 : 0.76, i ? 0.19 : 0.56);
      joint.add(model(fuse([ball([0.085 - i * 0.004, 0.085 - i * 0.004, 0.14], i === 5 && coat.marks ? coat.marks : coat.fur, [0, 0, 0.09])])));
      parent.add(joint);
      this.tail.push(joint);
      parent = joint;
    }
  }

  pose({ run, air, slide, lean, sit, time }: Pose) {
    const { spine, head, legs, tail } = this;
    const stride = Math.sin(run);
    legs.forEach((leg, i) => {
      const front = i < 2;
      const swing = Math.sin(run + (front ? 0 : Math.PI * 0.85) + (i % 2) * 0.5) * 0.95;
      leg.rotation.x = sit ? (front ? -0.05 : 1.35) : air > 0 ? (front ? 1 : -1) * 0.95 : slide > 0 ? (front ? 1.35 : -1.2) : swing;
      leg.position.y = sit && !front ? 0.28 : 0.5;
      leg.position.z = (front ? -0.4 : 0.42) - (sit && !front ? 0.12 : 0);
    });
    spine.rotation.set(sit ? 0.5 : air > 0 ? 0.12 : slide > 0 ? 0 : stride * 0.07, lean * -0.35, lean * -0.28);
    spine.position.y = sit ? -0.08 : slide > 0 ? -0.36 : air > 0 ? 0 : Math.abs(Math.cos(run)) * 0.1;
    spine.scale.set(1, slide > 0 ? 0.72 : 1, slide > 0 ? 1.12 : 1 + (air > 0 ? 0.08 : stride * 0.05));
    head.rotation.set(sit ? -0.5 + Math.sin(time * 1.3) * 0.04 : -spine.rotation.x, sit ? Math.sin(time * 0.7) * 0.3 : lean * -0.3, sit ? Math.sin(time * 0.9) * 0.1 : 0);
    tail.forEach((joint, i) => {
      joint.rotation.x = (sit ? -0.1 : slide > 0 ? -0.05 : -0.42) + (i > 2 ? 0.28 : 0);
      joint.rotation.y = Math.sin((sit ? time * 1.8 : run * 0.5) - i * 0.6) * (sit ? 0.3 : 0.16);
    });
  }
}
