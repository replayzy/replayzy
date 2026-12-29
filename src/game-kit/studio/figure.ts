import { Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import type { Material, Object3D } from 'three';
import { join, orb, rod, slab, turned } from './model';
import type { Piece } from './model';
import { fbm, noise } from './noise';
import { surface } from './surface';

export interface Outfit {
  skin?: string; hair?: string; top: string; trousers: string; boots?: string; gloves?: string;
  /** Chaleco, peto o plumas encima de la camiseta. */
  vest?: string;
  head?: 'helmet' | 'beanie' | 'cap' | 'hair'; headColor?: string;
  goggles?: string;
  bulk?: number;
  /** Color de los ribetes si lleva chaqueta, y de la mochila. */
  coat?: string; pack?: string;
}
export interface Stance {
  hip: readonly [number, number, number];
  /** Inclinación del tronco: adelante, giro y a un lado. */
  lean: readonly [number, number, number];
  hands: readonly [readonly [number, number, number], readonly [number, number, number]];
  feet: readonly [readonly [number, number, number], readonly [number, number, number]];
  /** Giro de la cabeza, y cuánto se abren rodillas y codos. */
  look?: readonly [number, number];
  knees?: number; elbows?: number; toes?: number;
}
const UP = new Vector3(0, 1, 0);
const [A, B, C, D, E] = Array.from({ length: 5 }, () => new Vector3()) as [Vector3, Vector3, Vector3, Vector3, Vector3];
const TURN = new Quaternion();
const cloth = () => surface('tela', { size: 256, depth: 3, height: (u, v) => (1 - Math.abs(fbm(u * 4, v * 4, 4, { period: 4 }) - 0.5) * 2.6) * 0.85 + noise(u * 90, v * 90, 2, 90) * 0.15 });

/** Tramo de brazo o pierna de largo 1, que se estira entre dos articulaciones. */
const limb = (r0: number, r1: number, color: string): Piece => turned([[0, -0.1], [r0 * 0.75, -0.08], [r0, 0.04], [(r0 + r1) * 0.52, 0.5], [r1, 0.96], [r1 * 0.75, 1.06], [0, 1.09]], { color }, 16);

/** Persona de proporciones reales, de cara a -z. Se le dice dónde van manos y pies y ella dobla codos y rodillas. */
export class Figure {
  readonly group = new Group();
  readonly torso = new Group();
  readonly head = new Group();
  private readonly arms;
  private readonly legs;
  constructor({ skin = '#c08a68', hair = '#2c2018', top, trousers, boots = '#1c1e20', gloves = '#24282a', vest, head = 'hair', headColor = '#c8ccd0', goggles, bulk = 1, coat, pack }: Outfit) {
    const weave = cloth();
    const soft = new MeshStandardMaterial({ normalMap: weave.normalMap, roughness: 0.88, vertexColors: true });
    const shine = new MeshPhysicalMaterial({ roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.2, vertexColors: true });
    const add = (parent: Object3D, pieces: Piece[], material: Material) => { const mesh = new Mesh(join(pieces), material); mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh; };
    const b = bulk;
    add(this.torso, [
      turned([[0, -0.1], [0.12 * b, -0.09], [0.165 * b, 0], [0.155 * b, 0.12], [0.165 * b, 0.26], [0.195 * b, 0.4], [0.175 * b, 0.47], [0.09, 0.525], [0.055, 0.56]], { scale: [1, 1, 0.68], color: top }, 24),
      orb(0.15 * b, { at: [0, -0.01, 0.015], scale: [1.08, 0.8, 0.86], color: trousers }), ...[-1, 1].map((k) => orb(0.083 * b, { at: [k * 0.185 * b, 0.41, 0], color: top })),
      rod(0.05, 0.056, 0.12, { at: [0, 0.57, 0], color: skin }, 14),
    ], soft);
    const thick = coat ? 1.2 : 1;
    if (coat) add(this.torso, [
      turned([[0.17 * b, -0.14], [0.2 * b, -0.13], [0.196 * b, 0], [0.183 * b, 0.1], [0.192 * b, 0.24], [0.206 * b, 0.36], [0.184 * b, 0.455], [0.1, 0.52], [0.082, 0.6], [0.07, 0.605]], { scale: [1, 1, 0.76], color: top }, 28),
      turned([[0.203 * b, -0.142], [0.205 * b, -0.12], [0.2 * b, -0.1]], { scale: [1, 1, 0.76], color: coat }, 28), turned([[0.209 * b, 0.33], [0.2 * b, 0.41]], { scale: [1.005, 1, 0.77], color: coat }, 28), turned([[0.086, 0.565], [0.087, 0.607], [0.07, 0.612]], { scale: [1, 1, 0.77], color: coat }, 24),
      slab(0.014, 0.6, 0.012, 0.004, { at: [0, 0.18, -0.151 * b], color: '#1c1e20' }), ...[-1, 1].map((k) => slab(0.09, 0.012, 0.012, 0.004, { at: [k * 0.1, 0.03, -0.136 * b], turn: [0, -k * 0.4, k * 0.5], color: '#1c1e20' })),
    ], soft);
    if (pack) add(this.torso, [
      slab(0.27, 0.4, 0.15, 0.055, { at: [0, 0.24, 0.2 * b], color: pack }), slab(0.2, 0.17, 0.06, 0.028, { at: [0, 0.14, 0.285 * b], color: pack }), slab(0.24, 0.05, 0.16, 0.022, { at: [0, 0.435, 0.2 * b], color: '#1c1e20' }),
      ...[0.13, 0.33].map((y) => slab(0.278, 0.018, 0.155, 0.006, { at: [0, y, 0.202 * b], color: '#1c1e20' })), ...[-1, 1].map((k) => slab(0.045, 0.36, 0.33, 0.016, { at: [k * 0.115, 0.28, 0], color: '#1c1e20' })),
    ], soft);
    if (vest) add(this.torso, [
      turned([[0.17 * b, 0.05], [0.2 * b, 0.07], [0.205 * b, 0.2], [0.215 * b, 0.38], [0.17 * b, 0.47], [0.1, 0.5]], { scale: [0.98, 1, 0.84], color: vest }, 24),
      ...[0.15, 0.29].flatMap((y) => [slab(0.36 * b, 0.028, 0.35 * b, 0.012, { at: [0, y, 0], color: '#1c1e20' })]), slab(0.05, 0.05, 0.03, 0.01, { at: [0, 0.29, -0.18 * b], color: '#c8ccd0' }),
    ], soft);
    this.head.position.set(0, 0.7, -0.012);
    add(this.head, [
      orb(0.1, { scale: [0.88, 1.16, 1], color: skin }), orb(0.07, { at: [0, -0.06, -0.028], scale: [0.86, 0.8, 0.95], color: skin }), orb(0.016, { at: [0, -0.015, -0.103], scale: [0.8, 1.5, 1], color: skin }), ...[-1, 1].map((k) => orb(0.02, { at: [k * 0.089, -0.005, 0.005], scale: [0.4, 1.3, 0.8], color: skin })),
      slab(0.044, 0.008, 0.01, 0.003, { at: [0, -0.068, -0.091], color: '#7c4a40' }),
      ...(goggles ? [] : [-1, 1].flatMap((k) => [orb(0.0095, { at: [k * 0.034, 0.012, -0.091], color: '#1a1614' }), slab(0.03, 0.006, 0.012, 0.002, { at: [k * 0.034, 0.034, -0.092], color: hair })])),
      ...(head === 'cap' || head === 'hair' ? [turned([[0.1, -0.015], [0.103, 0.03], [0.085, 0.085], [0.045, 0.118], [0, 0.125]], { at: [0, 0.012, 0.012], scale: [0.95, 1, 1.05], color: head === 'cap' ? headColor : hair }, 24), orb(0.09, { at: [0, -0.02, 0.03], scale: [0.98, 1, 0.9], color: hair })] : []),
      ...(head === 'cap' ? [slab(0.15, 0.012, 0.1, 0.005, { at: [0, 0.05, -0.13], turn: [0.16, 0, 0], color: headColor })] : []),
      ...(head === 'beanie' ? [turned([[0.106, 0.0], [0.112, 0.02], [0.108, 0.05], [0.104, 0.06], [0.094, 0.1], [0.055, 0.145], [0, 0.155]], { at: [0, 0.01, 0.008], scale: [0.95, 1, 1.04], color: headColor }, 24), orb(0.092, { at: [0, -0.03, 0.028], scale: [0.98, 0.9, 0.9], color: hair })] : []),
    ], soft);
    const gloss: Piece[] = [];
    if (head === 'helmet') gloss.push(turned([[0.108, -0.045], [0.121, -0.035], [0.125, 0.02], [0.112, 0.075], [0.075, 0.125], [0, 0.145]], { at: [0, 0.018, 0.012], scale: [0.94, 1, 1.12], color: headColor }, 28), slab(0.17, 0.014, 0.05, 0.006, { at: [0, 0.052, -0.123], turn: [0.25, 0, 0], color: headColor }), ...[-0.045, 0, 0.045].map((x) => slab(0.014, 0.02, 0.09, 0.005, { at: [x, 0.145 - Math.abs(x) * 0.5, 0.02], color: '#15171a' })), ...[-1, 1].map((k) => slab(0.02, 0.085, 0.055, 0.009, { at: [k * 0.104, -0.045, 0.012], color: '#1c1e20' })));
    if (goggles) gloss.push(slab(0.158, 0.062, 0.05, 0.022, { at: [0, 0.014, -0.082], color: goggles }), slab(0.205, 0.024, 0.2, 0.01, { at: [0, 0.014, 0.012], color: '#1c1e20' }));
    if (gloss.length) add(this.head, gloss, shine);
    this.torso.add(this.head);
    this.arms = [-1, 1].map(() => ({ upper: add(this.group, [limb(0.062 * b * thick, 0.05 * b * thick, top)], soft), fore: add(this.group, [limb(0.05 * b * thick, 0.038 * b * thick, top)], soft), hand: add(this.group, [orb(0.05 * thick, { scale: [0.85, 1.1, 0.95], color: gloves }), ...(coat ? [rod(0.05, 0.056, 0.05, { at: [0, 0.045, 0.02], color: gloves }, 14)] : [])], soft) }));
    this.legs = [-1, 1].map(() => ({ upper: add(this.group, [limb(0.092 * b * (coat ? 1.1 : 1), 0.068 * b * thick, trousers)], soft), fore: add(this.group, [limb(0.07 * b * thick, 0.06 * b * thick, trousers)], soft), hand: add(this.group, [slab(0.1, 0.11, 0.27, 0.04, { at: [0, 0.02, -0.055], color: boots }), rod(0.06, 0.066, 0.18, { at: [0, 0.11, 0.02], color: boots }, 16)], soft) }));
    this.group.add(this.torso);
  }

  private bone(mesh: Mesh, from: Vector3, to: Vector3) {
    const long = D.copy(to).sub(from).length();
    mesh.position.copy(from);
    mesh.quaternion.setFromUnitVectors(UP, D.divideScalar(long || 1));
    mesh.scale.set(1, long, 1);
  }
  /** Dobla la articulación del medio hacia `pole`. */
  private bend(limbs: { upper: Mesh; fore: Mesh; hand: Mesh }, from: Vector3, to: Vector3, pole: Vector3, a: number, b: number) {
    const way = D.copy(to).sub(from);
    const long = Math.min(way.length(), (a + b) * 0.995);
    way.normalize();
    const end = E.copy(from).addScaledVector(way, long);
    const along = (a * a - b * b + long * long) / (2 * long);
    const out = Math.sqrt(Math.max(0, a * a - along * along));
    pole.addScaledVector(way, -pole.dot(way)).normalize();
    const middle = pole.multiplyScalar(out).add(from).addScaledVector(way, along);
    this.bone(limbs.upper, from, middle);
    this.bone(limbs.fore, middle, end);
    limbs.hand.position.copy(end);
  }
  pose({ hip, lean, hands, feet, look = [0, 0], knees = 0.25, elbows = 0.5, toes = 0 }: Stance) {
    this.torso.position.set(...hip);
    this.torso.rotation.set(-lean[0], lean[1], lean[2], 'YXZ');
    this.torso.updateMatrix();
    this.head.rotation.set(lean[0] * 0.75 + look[0], look[1] - lean[1] * 0.7, -lean[2] * 0.6, 'YXZ');
    this.arms.forEach((arm, i) => {
      const k = i ? 1 : -1;
      A.set(k * 0.185, 0.41, 0).applyMatrix4(this.torso.matrix);
      this.bend(arm, A, B.set(...hands[i]!), C.set(k * elbows, -0.8, 0.45), 0.3, 0.29);
    });
    this.legs.forEach((leg, i) => {
      const k = i ? 1 : -1;
      A.set(k * 0.09, -0.04, 0).applyMatrix4(this.torso.matrix);
      this.bend(leg, A, B.set(...feet[i]!), C.set(k * knees, 0.35, -1), 0.44, 0.44);
      leg.hand.quaternion.copy(TURN.setFromAxisAngle(A.set(1, 0, 0), toes));
    });
  }
}
