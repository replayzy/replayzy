import { Color, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial } from 'three';
import type { Material, Object3D } from 'three';
import { clamp } from '@/game-kit/math';
import { block, cable, fbm, fin, join, loft, orb, pill, ring, rod, slab, strut, submerged, surface, tone, turned } from '@/game-kit/studio';
import type { Piece, Slice, Triple } from '@/game-kit/studio';

/** Pintura de casco con juntas, remaches y roces. */
const plate = () => surface('submarino-chapa', {
  size: 512, depth: 2,
  height: (u, v) => {
    const [x, y] = [(u * 4) % 1, (v * 4) % 1];
    const seam = Math.min(x, y) < 0.025 ? 0.25 : 0.55;
    const bolt = Math.hypot(((u * 40) % 1) - 0.5, (Math.min(y, 1 - y) - 0.08) * 10) < 0.22 ? 0.25 : 0;
    return seam + bolt + fbm(u * 8, v * 8, 3, { period: 8 }) * 0.06;
  },
  color: (u, v) => { const worn = clamp((fbm(u * 12, v * 12, 5, { period: 12 }) - 0.62) * 8, 0, 1) * 0.45; const k = 0.88 + fbm(u * 5, v * 5, 4, { period: 5, z: 4 }) * 0.2; return [k * (1 - worn * 0.4), k * (1 - worn * 0.45), k * (1 - worn * 0.5)]; },
  rough: (u, v) => 0.3 + fbm(u * 7, v * 7, 4, { period: 7, z: 9 }) * 0.45,
});

interface Kit { hull: Piece[]; trim: Piece[]; steel: Piece[]; glass: Piece[]; lamps: Piece[]; prop?: Triple; size?: number }
/** Ojo de buey: aro atornillado y cristal. */
const port = (x: number, y: number, z: number, r: number): { trim: Piece[]; glass: Piece[] } => ({
  trim: [ring(r, r * 0.2, { at: [x, y, z] }), ...Array.from({ length: 8 }, (_, i) => orb(r * 0.09, { at: [x + Math.cos(i * 0.785) * r, y + Math.sin(i * 0.785) * r, z + r * 0.18] }, 8))],
  glass: [orb(r * 0.96, { at: [x, y, z - r * 0.12], scale: [1, 1, 0.4] }, 18)],
});
const ports = (list: readonly (readonly [number, number, number, number])[]) => { const made = list.map((at) => port(...at)); return { trim: made.flatMap(({ trim }) => trim), glass: made.flatMap(({ glass }) => glass) }; };
/** Cilindro tumbado con los extremos redondeados: un tanque. */
const tank = (long: number, r: number, at: Triple, color?: string) => turned([[0, -long / 2], [r * 0.55, -long / 2 + r * 0.08], [r * 0.88, -long / 2 + r * 0.32], [r, -long / 2 + r * 0.7], [r, long / 2 - r * 0.7], [r * 0.88, long / 2 - r * 0.32], [r * 0.55, long / 2 - r * 0.08], [0, long / 2]], { at, turn: [0, 0, -Math.PI / 2], ...(color ? { color } : {}) }, 26);
const skids = (long: number, y: number, z: number): Piece[] => [-1, 1].flatMap((k) => [cable([[-long / 2, y, k * z], [long / 2 - 0.08, y, k * z], [long / 2 + 0.06, y + 0.12, k * z]], 0.03), ...[-0.3, 0.3].map((x) => strut([x * long, y, k * z], [x * long, y + 0.24, k * z * 0.7], 0.022))]);
const lamp = (x: number, y: number, z: number, r = 0.06): { steel: Piece[]; lamps: Piece[] } => ({ steel: [turned([[r * 0.5, -0.1], [r * 0.9, -0.07], [r * 1.15, 0.03], [r * 1.15, 0.05], [r, 0.05]], { at: [x, y, z], turn: [0, 0, -Math.PI / 2] }, 16)], lamps: [orb(r * 0.95, { at: [x + 0.035, y, z], scale: [0.45, 1, 1] }, 12)] });
const lights = (list: readonly Triple[], r?: number) => { const made = list.map(([x, y, z]) => lamp(x, y, z, r)); return { steel: made.flatMap(({ steel }) => steel), lamps: made.flatMap(({ lamps }) => lamps) }; };
const c = (css: string) => tone(css);
const HULL: readonly Slice[] = [[0, 0.09, -0.09, 0.09], [0.16, 0.24, -0.24, 0.23], [0.4, 0.43, -0.42, 0.42], [0.66, 0.46, -0.46, 0.45], [0.86, 0.36, -0.36, 0.35], [0.96, 0.18, -0.18, 0.18], [1, 0.02, -0.02, 0.02]];

/** Ocho sumergibles, con la proa hacia +x. */
const SUBS: Record<string, () => Kit> = {
  // Explorador de los años setenta.
  limon: () => {
    const [eyes, front] = [ports([[0.42, 0.08, 0.41, 0.12], [0.02, 0.08, 0.44, 0.12]]), lights([[0.72, 0.42, 0.2], [0.72, 0.42, -0.2], [0.8, -0.36, 0]])];
    return { hull: [loft(1.95, HULL, () => c('#d8a020')), turned([[0.27, 0], [0.25, 0.3], [0.22, 0.34], [0, 0.36]], { at: [-0.05, 0.36, 0], scale: [1.3, 1, 1], color: '#d8a020' }, 28)], trim: [...eyes.trim, ring(0.28, 0.025, { at: [-0.05, 0.42, 0], turn: [Math.PI / 2, 0, 0], scale: [1.3, 1, 1] })], glass: [...eyes.glass, orb(0.19, { at: [0.83, 0.02, 0], scale: [0.7, 1, 1] })], steel: [...front.steel, ...skids(1.3, -0.62, 0.32), rod(0.02, 0.02, 0.4, { at: [-0.15, 0.88, 0] }), cable([[0.1, 0.7, 0], [0.1, 1.02, 0], [0.24, 1.06, 0]], 0.025), strut([0.6, 0.38, -0.24], [0.6, 0.38, 0.24], 0.02), ...fins(-0.78, 0.4)], lamps: front.lamps, prop: [-1.05, 0, 0] };
  },
  // Esfera de metacrilato sobre dos flotadores.
  pezglobo: () => {
    const front = lights([[0.55, -0.42, 0.34], [0.55, -0.42, -0.34]], 0.07);
    return { hull: [...[-1, 1].map((k) => tank(1.6, 0.2, [-0.12, -0.38, k * 0.42], '#c85424')), slab(0.7, 0.5, 0.6, 0.12, { at: [-0.62, 0.06, 0], color: '#dcd8cc' })], trim: [ring(0.5, 0.04, { at: [0.12, 0.08, 0], turn: [0, Math.PI / 2, 0] }), ring(0.2, 0.03, { at: [0.12, 0.56, 0], turn: [Math.PI / 2, 0, 0] })], glass: [orb(0.52, { at: [0.2, 0.08, 0] }, 36)], steel: [...front.steel, slab(0.3, 0.32, 0.3, 0.05, { at: [0.12, -0.14, 0], color: '#54585c' }), ...[-0.3, 0.25].map((x) => strut([x, -0.36, -0.42], [x, -0.36, 0.42], 0.035)), rod(0.17, 0.2, 0.1, { at: [0.12, 0.6, 0] })], lamps: front.lamps, prop: [-1.02, 0, 0] };
  },
  // Casco fino con alas: vuela bajo el agua.
  tiburon: () => {
    const front = lights([[0.7, -0.16, 0.2], [0.7, -0.16, -0.2]], 0.045);
    return { hull: [loft(2.3, [[0, 0.05, -0.05, 0.05], [0.2, 0.2, -0.16, 0.18], [0.5, 0.33, -0.28, 0.3], [0.76, 0.26, -0.24, 0.25], [0.93, 0.12, -0.13, 0.12], [1, 0.01, -0.03, 0.01]], (_, up) => c(up < -0.25 ? '#c4c8c8' : '#4c5c68')), ...[-1, 1].flatMap((k) => [fin([[0.3, 0, k * 0.26], [-0.25, 0, k * 0.26]], [[-0.1, 0.03, k * 0.95], [-0.38, 0.03, k * 0.95]], c('#4c5c68'), { rays: 1, bulge: 0 }), slab(0.42, 0.045, 0.7, 0.02, { at: [-0.12, 0, k * 0.55], turn: [0, k * 0.36, 0], color: '#4c5c68' })]), slab(0.36, 0.44, 0.05, 0.02, { at: [-0.92, 0.26, 0], turn: [0, 0, 0.5], color: '#b0502c' })], trim: [ring(0.24, 0.018, { at: [0.3, 0.17, 0], turn: [1.35, 0, 0], scale: [1.5, 1, 1] })], glass: [orb(0.24, { at: [0.3, 0.16, 0], scale: [1.5, 0.95, 0.92] }, 28)], steel: front.steel, lamps: front.lamps, prop: [-1.2, 0, 0] };
  },
  // Remolcador de trabajo, ancho y lento.
  tortuga: () => {
    const [eyes, front] = [ports([[0.5, 0.16, 0.38, 0.1], [0.2, 0.16, 0.42, 0.1]]), lights([[0.86, 0.3, 0.24], [0.86, 0.3, -0.24]], 0.075)];
    return { hull: [loft(1.8, HULL.map(([t, a, b, w]) => [t, a * 0.92, b * 0.92, w] as const), () => c('#34543c')), ...[-1, 1].map((k) => tank(1.35, 0.17, [-0.1, -0.3, k * 0.46], '#8c6c34')), slab(0.5, 0.26, 0.4, 0.05, { at: [-0.25, 0.48, 0], color: '#34543c' })], trim: eyes.trim, glass: [...eyes.glass, orb(0.2, { at: [0.75, 0.05, 0], scale: [0.7, 1, 1] })], steel: [...front.steel, ...skids(1.5, -0.6, 0.4), cable([[0.6, -0.3, 0.3], [0.92, -0.42, 0.34], [1.1, -0.26, 0.3]], 0.035), ...[-1, 1].map((k) => strut([1.1, -0.26, 0.3], [1.22, -0.26 + k * 0.05, 0.3], 0.016)), rod(0.09, 0.09, 0.4, { at: [-0.25, 0.65, 0], turn: [Math.PI / 2, 0, 0] })], lamps: front.lamps, prop: [-1, 0, 0] };
  },
  // Rastreador con una parrilla de focos.
  medusa: () => {
    const front = lights([[0.62, 0.56, -0.36], [0.62, 0.56, -0.12], [0.62, 0.56, 0.12], [0.62, 0.56, 0.36], [0.66, -0.42, 0.3], [0.66, -0.42, -0.3]], 0.075);
    return { hull: [orb(0.5, { at: [0.15, 0, 0], color: '#dcdcd4' }, 32), loft(1.5, HULL.map(([t, a, b, w]) => [t, a * 0.8, b * 0.8, w * 0.8] as const), () => c('#1f4c54'), { at: [-0.3, 0, 0] }), slab(0.9, 0.14, 0.9, 0.05, { at: [-0.25, 0.42, 0], color: '#1f4c54' })], trim: [ring(0.25, 0.035, { at: [0.56, 0.06, 0], turn: [0, Math.PI / 2, 0] })], glass: [orb(0.25, { at: [0.53, 0.06, 0], scale: [0.6, 1, 1] }, 28)], steel: [...front.steel, strut([0.58, 0.56, -0.48], [0.58, 0.56, 0.48], 0.022), ...[-0.3, 0.3].map((z) => strut([0.1, 0.44, z], [0.58, 0.56, z], 0.018)), ...skids(1.2, -0.56, 0.32)], lamps: front.lamps, prop: [-1.08, 0, 0] };
  },
  // Robot de trabajo: jaula, flotador y brazos.
  robot: () => {
    const front = lights([[0.6, 0.12, 0.3], [0.6, 0.12, -0.3], [0.6, -0.3, 0.3], [0.6, -0.3, -0.3]], 0.065);
    const cage = ([-1, 1] as const).flatMap((k) => [...[-0.5, 0.22].map((y) => strut([-0.7, y, k * 0.4], [0.6, y, k * 0.4], 0.032)), ...[-0.7, -0.05, 0.6].map((x) => strut([x, -0.5, k * 0.4], [x, 0.24, k * 0.4], 0.032))]);
    return { hull: [slab(1.42, 0.34, 0.86, 0.07, { at: [-0.05, 0.4, 0], color: '#d09424' }), slab(0.5, 0.12, 0.88, 0.02, { at: [-0.3, 0.4, 0], color: '#1c2024' })], trim: [], glass: [orb(0.13, { at: [0.58, -0.08, 0], scale: [0.7, 1, 1] }, 20)], steel: [...cage, ...front.steel, ...[-0.7, 0.6].map((x) => strut([x, -0.5, -0.4], [x, -0.5, 0.4], 0.028)), rod(0.13, 0.13, 0.4, { at: [0.36, -0.08, 0], turn: [0, 0, Math.PI / 2] }), slab(0.6, 0.4, 0.4, 0.03, { at: [-0.3, -0.18, 0], color: '#3c4448' }), cable([[0.5, -0.4, 0.16], [0.82, -0.3, 0.2], [0.94, -0.46, 0.2], [1.12, -0.42, 0.2]], 0.034), ...[-1, 1].map((k) => strut([1.12, -0.42, 0.2], [1.24, -0.42 + k * 0.05, 0.2], 0.016)), rod(0.05, 0.05, 0.16, { at: [-0.4, 0.62, 0] })], lamps: front.lamps, prop: [-0.86, -0.08, 0], size: 0.7 };
  },
  // Investigación polar, con una sonda larga en la proa.
  narval: () => {
    const [eyes, front] = [ports([[0.36, 0.1, 0.4, 0.09], [0.08, 0.1, 0.42, 0.09], [-0.2, 0.1, 0.39, 0.09]]), lights([[0.76, -0.3, 0.18], [0.76, -0.3, -0.18]])];
    return { hull: [loft(2.05, HULL.map(([t, a, b, w]) => [t, a * 0.95, b * 0.92, w * 0.95] as const), (_, up) => c(up < -0.2 ? '#1c3c5c' : '#d8dcd8')), slab(0.62, 0.36, 0.24, 0.1, { at: [-0.1, 0.52, 0], color: '#1c3c5c' })], trim: eyes.trim, glass: [...eyes.glass, orb(0.17, { at: [0.88, 0.02, 0], scale: [0.7, 1, 1] })], steel: [...front.steel, ...fins(-0.8, 0.42), turned([[0.035, 0], [0.025, 0.4], [0.012, 0.95], [0, 1]], { at: [0.86, 0.24, 0], turn: [0, 0, -Math.PI / 2 + 0.05] }, 12), ...[0.15, 0.35, 0.55].map((d) => ring(0.035, 0.009, { at: [0.86 + d, 0.24 + d * 0.05, 0], turn: [0, Math.PI / 2, 0] })), rod(0.016, 0.016, 0.42, { at: [-0.2, 0.88, 0] })], lamps: front.lamps, prop: [-1.1, 0, 0] };
  },
  // Latón y remaches, como los de hace siglo y medio.
  dorado: () => {
    const [eyes, front] = [ports([[0.28, 0.06, 0.4, 0.17], [-0.2, 0.06, 0.38, 0.12]]), lights([[0.66, 0.4, 0]], 0.09)];
    return { hull: [loft(2.15, [[0, 0.06, -0.06, 0.06], [0.2, 0.25, -0.25, 0.24], [0.5, 0.43, -0.43, 0.42], [0.76, 0.34, -0.34, 0.33], [0.94, 0.12, -0.12, 0.12], [1, 0, 0, 0.003]], () => c('#a87c3c')), turned([[0.26, 0], [0.24, 0.24], [0.16, 0.34], [0, 0.37]], { at: [-0.05, 0.34, 0], scale: [1.3, 1, 1], color: '#a87c3c' }, 28)], trim: [...eyes.trim, ...[-0.55, 0.05, 0.6].map((x) => ring(0.435 - Math.abs(x - 0.05) ** 1.8 * 0.33, 0.024, { at: [x, 0, 0], turn: [0, Math.PI / 2, 0] })), ...Array.from({ length: 9 }, (_, i) => block(0.07, 0.07, 0.03, { at: [0.55 - i * 0.12, 0.48 + Math.sin((i / 8) * Math.PI) * 0.18, 0], turn: [0, 0, 0.785] }))], glass: eyes.glass, steel: [...front.steel, ...fins(-0.86, 0.46)], lamps: front.lamps, prop: [-1.15, 0, 0] };
  },
};
/** Timones de cola en cruz. */
function fins(x: number, reach: number): Piece[] {
  return [0, 1, 2, 3].map((i) => { const a = (i * Math.PI) / 2; return slab(0.3, i % 2 ? reach : 0.035, i % 2 ? 0.035 : reach, 0.015, { at: [x, Math.sin(a) * reach * 0.6, Math.cos(a) * reach * 0.6] }); });
}

export class Sub {
  readonly group = new Group();
  readonly prop = new Group();
  constructor(id: string) {
    const kit = (SUBS[id] ?? SUBS.limon!)();
    const skin = plate();
    const add = (pieces: Piece[], material: Material, parent: Object3D = this.group) => { if (!pieces.length) return; const mesh = new Mesh(join(pieces), material); mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); };
    const brass = id === 'dorado';
    const steel = () => submerged(new MeshStandardMaterial({ color: '#8c9498', roughness: 0.38, metalness: 0.85, vertexColors: true }));
    add(kit.hull, submerged(new MeshPhysicalMaterial({ map: skin.map, normalMap: skin.normalMap, roughnessMap: skin.roughnessMap, roughness: 1, metalness: brass ? 0.8 : 0.05, clearcoat: brass ? 0 : 0.6, clearcoatRoughness: 0.3, vertexColors: true })));
    add(kit.trim, submerged(new MeshStandardMaterial({ color: brass ? '#c89c54' : '#b0a488', roughness: 0.32, metalness: 0.9, vertexColors: true })));
    add(kit.steel, steel());
    const clear = id === 'pezglobo';
    add(kit.glass, new MeshPhysicalMaterial({ color: clear ? '#a8ccd4' : '#1c343c', roughness: 0.05, metalness: 0.1, clearcoat: 1, envMapIntensity: 1.6, transparent: clear, opacity: clear ? 0.3 : 1, emissive: '#e8b468', emissiveIntensity: clear ? 0.02 : 0.22, vertexColors: true }));
    add(kit.lamps, new MeshBasicMaterial({ color: new Color('#ffecc4').multiplyScalar(3.5), vertexColors: true }));
    const size = kit.size ?? 1;
    // Hélice dentro de su tobera.
    this.prop.position.set(...(kit.prop ?? [-1, 0, 0]));
    add([...Array.from({ length: 4 }, (_, i) => { const a = (i * Math.PI) / 2; return slab(0.035, 0.2 * size, 0.1 * size, 0.012, { at: [0, Math.cos(a) * 0.13 * size, Math.sin(a) * 0.13 * size], turn: [a, 0.6, 0], color: '#c8a464' }); }), pill(0.045 * size, 0.08, { turn: [0, 0, Math.PI / 2], color: '#c8a464' })], steel(), this.prop);
    const [px, py, pz] = kit.prop ?? [-1, 0, 0];
    add([turned([[0.27, -0.08], [0.29, 0], [0.27, 0.09], [0.25, 0.09], [0.255, 0], [0.25, -0.08]].map(([r, y]) => [r! * size, y!] as const), { at: [px, py, pz], turn: [0, 0, Math.PI / 2] }, 28), ...[0, 1, 2].map((i) => strut([px + 0.12, py, pz], [px, py + Math.cos(i * 2.094) * 0.27 * size, pz + Math.sin(i * 2.094) * 0.27 * size], 0.014))], steel());
    this.group.add(this.prop);
  }
}
