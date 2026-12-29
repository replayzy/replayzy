import { AdditiveBlending, BufferAttribute, Color, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, Vector2 } from 'three';
import type { Material } from 'three';
import { clamp } from '@/game-kit/math';
import type { Mood } from '@/game-kit/three';
import { blendTone, block, cable, cliffSkin, cut, dome, fbm, Figure, join, Mirror, noise, orb, piece, print, Prop, ridge, ring, rod, slab, spike, stone, strut, studio, StudioWorld, surface, terrain, tone, turned, Water } from '@/game-kit/studio';
import type { Look, Outfit, Piece, Tone } from '@/game-kit/studio';
import { broadTree, facade, foliage, pineTree, soil, tuft, wood } from '@/game-kit/studio/nature';

export const MOODS: readonly Mood[] = [
  { sky: '#c8b08c', above: '#b8c4cc', below: '#847850', sun: '#ffd49c', ambient: 0.75, power: 3.3 },
  { sky: '#a4c4d0', above: '#b0ccdc', below: '#8c8468', sun: '#fff0d4', ambient: 0.8, power: 3.1 },
  { sky: '#b0c0d0', above: '#b0c4dc', below: '#7c8898', sun: '#ffecd8', ambient: 0.8, power: 2.3 },
  { sky: '#10161e', above: '#6c84a4', below: '#2c3038', sun: '#a4bcdc', ambient: 0.9, power: 1.5 },
];
export const LANDS = ['Los trigales', 'La costa', 'La montaña', 'La gran ciudad'] as const;
const LOOK: Look = { exposure: 1.12, bloom: 0.28, threshold: 1, vignette: 0.3, grain: 0.03, contrast: 1.07, saturation: 0.94 };
/** Altura del carril, donde apoyan las ruedas. */
export const RAIL = 0.1;
const SEA = -0.42;

type Kind = 'steam' | 'stream' | 'tank' | 'diesel' | 'electric';
interface Livery { kind: Kind; body: string; trim: string; roof: string }
const LIVERIES: Record<string, Livery> = {
  tarde: { kind: 'steam', body: '#8c1c18', trim: '#c89c44', roof: '#34302c' },
  verde: { kind: 'steam', body: '#1c4c30', trim: '#d8c890', roof: '#c8c0ac' },
  bala: { kind: 'stream', body: '#2c5c94', trim: '#d0d4d4', roof: '#8c9498' },
  mina: { kind: 'tank', body: '#34363a', trim: '#c8942c', roof: '#24262a' },
  circo: { kind: 'diesel', body: '#246870', trim: '#e0d8c0', roof: '#70787c' },
  gato: { kind: 'electric', body: '#c0541c', trim: '#e4e0d4', roof: '#50565c' },
  noche: { kind: 'steam', body: '#1c2848', trim: '#c0a058', roof: '#5c6470' },
  oro: { kind: 'stream', body: '#5c1424', trim: '#c89c3c', roof: '#ccc4b0' },
};
export const livery = (id: string) => LIVERIES[id] ?? LIVERIES.tarde!;
const BLACK = '#1a1b1d';
const STEEL = '#a4a8ac';

const paintwork = () => new MeshPhysicalMaterial({ roughness: 0.38, metalness: 0.12, clearcoat: 0.7, clearcoatRoughness: 0.22, vertexColors: true });
const metal = () => new MeshStandardMaterial({ roughness: 0.4, metalness: 0.75, vertexColors: true });
const matte = (roughness = 0.88) => new MeshStandardMaterial({ roughness, vertexColors: true });
const lamp = (power: number) => new MeshBasicMaterial({ color: new Color(power, power, power), vertexColors: true });
const both = (make: (k: number) => Piece[]) => [-1, 1].flatMap(make);

/** Rueda con radios, de canto hacia x. */
const wheel = (r: number, color: string, spokes = 10): Piece[] => [
  ring(r - 0.012, 0.014, { turn: [0, Math.PI / 2, 0], color: STEEL }), rod(r + 0.012, r + 0.012, 0.008, { at: [-0.012, 0, 0], turn: [0, 0, Math.PI / 2], color: STEEL }, 28),
  ...Array.from({ length: spokes }, (_, i) => i * ((Math.PI * 2) / spokes)).map((a) => strut([0.004, 0, 0], [0.004, Math.cos(a) * (r - 0.012), Math.sin(a) * (r - 0.012)], 0.0065, color)), rod(0.028, 0.028, 0.036, { turn: [0, 0, Math.PI / 2], color }, 14),
];
/** Bogie de dos ejes centrado en `z`. */
const bogie = (z: number): Piece[] => both((k) => [
  slab(0.03, 0.05, 0.27, 0.01, { at: [k * 0.215, 0.185, z], color: BLACK }),
  ...[-0.075, 0.075].flatMap((dz) => [rod(0.062, 0.062, 0.024, { at: [k * 0.185, RAIL + 0.062, z + dz], turn: [0, 0, Math.PI / 2], color: '#54565a' }, 18), rod(0.03, 0.03, 0.03, { at: [k * 0.232, RAIL + 0.068, z + dz], turn: [0, 0, Math.PI / 2], color: BLACK }, 10)]),
]);
const buffers = (z: number): Piece[] => both((k) => [rod(0.016, 0.02, 0.05, { at: [k * 0.13, 0.235, z], turn: [Math.PI / 2, 0, 0], color: STEEL }, 12), rod(0.032, 0.032, 0.012, { at: [k * 0.13, 0.235, z + Math.sign(z) * 0.028], turn: [Math.PI / 2, 0, 0], color: STEEL }, 16)]);
/** Techo abombado a lo largo de z. */
const vault = (width: number, rise: number, long: number, y: number, color: string, z = 0) => cut(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI; return [Math.cos(a) * width / 2, y + Math.sin(a) ** 0.8 * rise] as const; }), long, 0.006, { at: [0, 0, z], color });

/** Locomotora: mira hacia +z y mide casi una casilla. */
export class Engine {
  readonly group = new Group();
  private readonly wheels: { mesh: Mesh; r: number }[] = [];
  private readonly rods: { mesh: Mesh; y: number; z: number }[] = [];
  private roll = 0;
  /** De dónde sale el humo; sin altura, no echa. */
  readonly stack: readonly [number, number];

  constructor(id: string) {
    const { kind, body, trim, roof } = livery(id);
    const [skin, iron, brass, dark, light]: Piece[][] = [[], [], [], [], []] as unknown as Piece[][];
    const lamps = (z: number, y: number, spread: number) => light!.push(...both((k) => [rod(0.02, 0.02, 0.012, { at: [k * spread, y, z], turn: [Math.PI / 2, 0, 0], color: '#ffe4b0' }, 16)]));
    if (kind === 'steam' || kind === 'tank') {
      const tank = kind === 'tank';
      const y = 0.45;
      const lying = (r: number, long: number, z: number, color: string) => rod(r, r, long, { at: [0, y, z], turn: [Math.PI / 2, 0, 0], color }, 36);
      skin!.push(lying(0.152, 0.5, 0.06, body), slab(0.4, 0.3, 0.27, 0.012, { at: [0, 0.4, -0.33], color: body }), ...both((k) => [
        slab(0.055, 0.17, 0.028, 0.008, { at: [k * 0.17, 0.62, -0.208], color: body }), slab(0.02, 0.17, 0.05, 0.006, { at: [k * 0.19, 0.62, -0.22], color: body }), slab(0.02, 0.17, 0.05, 0.006, { at: [k * 0.19, 0.62, -0.44], color: body }),
        ...(tank ? [slab(0.09, 0.2, 0.46, 0.012, { at: [k * 0.165, 0.4, 0.05], color: body })] : [-0.14, 0.07].map((z) => cut(Array.from({ length: 11 }, (_, i) => [Math.cos((i / 10) * Math.PI) * 0.1, Math.sin((i / 10) * Math.PI) * 0.1] as const), 0.05, 0.004, { at: [k * 0.2, 0.275, z], turn: [0, Math.PI / 2, 0], color: body }))),
      ]));
      iron!.push(lying(0.158, 0.16, 0.38, BLACK), turned([[0.158, 0], [0.15, 0.018], [0.09, 0.034], [0, 0.04]], { at: [0, y, 0.46], turn: [Math.PI / 2, 0, 0], color: BLACK }, 36), ring(0.118, 0.007, { at: [0, y, 0.482], color: '#54565a' }), slab(0.012, 0.09, 0.014, 0.004, { at: [0, y, 0.505], color: STEEL }), slab(0.44, 0.018, 0.96, 0.005, { at: [0, 0.272, 0.02], color: BLACK }), slab(0.13, 0.13, 0.86, 0.01, { at: [0, 0.21, 0], color: BLACK }), vault(0.47, 0.06, 0.36, 0.7, roof, -0.33), slab(0.42, 0.055, 0.03, 0.008, { at: [0, 0.235, 0.5], color: tank ? trim : '#8c1c18' }), ...buffers(0.53), ...both((k) => [rod(0.052, 0.052, 0.17, { at: [k * 0.2, 0.2, 0.36], turn: [Math.PI / 2, 0, 0], color: BLACK }, 18), cable([[k * 0.17, 0.52, -0.18], [k * 0.172, 0.53, 0.1], [k * 0.168, 0.52, 0.42]], 0.0055, { color: STEEL }), strut([k * 0.2, 0.29, -0.46], [k * 0.2, 0.68, -0.46], 0.006, STEEL)]), turned([[0.05, 0], [0.045, 0.02], [0.042, 0.13], [0.05, 0.15], [0.056, 0.165], [0.046, 0.17], [0.038, 0.16], [0, 0.1]], { at: [0, 0.6, 0.38], color: BLACK }, 24), slab(0.36, 0.1, 0.012, 0.004, { at: [0, 0.14, 0.47], color: BLACK }), ...[-1.5, -0.5, 0.5, 1.5].map((i) => strut([i * 0.09, 0.2, 0.5], [i * 0.12, 0.11, 0.55], 0.007, '#54565a')));
      brass!.push(turned([[0.056, 0], [0.05, 0.02], [0.046, 0.05], [0.03, 0.08], [0, 0.09]], { at: [0, 0.59, 0.1], color: trim }, 24), turned([[0.03, 0], [0.026, 0.05], [0.014, 0.07], [0, 0.072]], { at: [0, 0.595, -0.08], color: trim }, 18), ...[-0.13, 0.02, 0.17, 0.3].map((z) => ring(0.153, 0.0045, { at: [0, y, z], color: trim })), ring(0.053, 0.005, { at: [0, 0.762, 0.38], turn: [Math.PI / 2, 0, 0], color: trim }), rod(0.012, 0.012, 0.05, { at: [0.05, 0.63, -0.15], color: trim }, 10), ...both((k) => [slab(0.006, 0.075, 0.14, 0.002, { at: [k * 0.203, 0.4, -0.33], color: trim }), slab(0.004, 0.006, 0.24, 0.001, { at: [k * 0.202, 0.52, -0.33], color: trim }), slab(0.004, 0.006, 0.24, 0.001, { at: [k * 0.202, 0.3, -0.33], color: trim })]));
      dark!.push(slab(0.3, 0.12, 0.012, 0.003, { at: [0, 0.62, -0.2] }));
      lamps(0.525, 0.31, 0.14);
      light!.push(rod(0.026, 0.026, 0.012, { at: [0, 0.645, 0.462], turn: [Math.PI / 2, 0, 0], color: '#ffe4b0' }, 18), slab(0.22, 0.1, 0.01, 0.003, { at: [0, 0.39, -0.19], color: '#c85414' }));
      brass!.push(rod(0.034, 0.034, 0.05, { at: [0, 0.645, 0.432], turn: [Math.PI / 2, 0, 0], color: trim }, 18));
      this.drive([-0.15, 0.06, 0.24], 0.098, body);
      iron!.push(...both((k) => [0.4, 0.5].map((z) => rod(0.05, 0.05, 0.02, { at: [k * 0.19, RAIL + 0.05, z - 0.02], turn: [0, 0, Math.PI / 2], color: '#54565a' }, 18)).concat(rod(0.055, 0.055, 0.02, { at: [k * 0.19, RAIL + 0.055, -0.38], turn: [0, 0, Math.PI / 2], color: '#54565a' }, 18))));
      this.stack = [0.8, 0.38];
    } else if (kind === 'stream') {
      // Carenado aerodinámico: el morro baja en una sola curva.
      const shell = new PlaneGeometry(1, 1, 22, 30);
      const spots = shell.getAttribute('position');
      for (let i = 0; i < spots.count; i++) {
        const [a, t] = [(spots.getX(i) + 0.5) * Math.PI, 0.5 - spots.getY(i)];
        const z = -0.2 + t * 0.74;
        const nose = clamp((z - 0.12) / 0.42, 0, 1);
        const [w, h] = [0.2 * Math.sqrt(Math.max(0, 1 - nose ** 4)) + 0.004, 0.5 * Math.sqrt(Math.max(0, 1 - nose ** 2.2))];
        spots.setXYZ(i, Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.55 * w, 0.17 + Math.abs(Math.sin(a)) ** 0.6 * h, z);
      }
      shell.computeVertexNormals();
      skin!.push(piece(shell, { color: body }), slab(0.405, 0.42, 0.3, 0.02, { at: [0, 0.4, -0.34], color: body }));
      iron!.push(vault(0.41, 0.09, 0.32, 0.6, roof, -0.34), slab(0.13, 0.12, 0.9, 0.01, { at: [0, 0.18, 0], color: BLACK }), ...buffers(0.52), slab(0.05, 0.02, 0.17, 0.008, { at: [0, 0.675, 0.09], color: BLACK }), ...both((k) => [0.36, 0.45].map((z) => rod(0.05, 0.05, 0.02, { at: [k * 0.17, RAIL + 0.05, z], turn: [0, 0, Math.PI / 2], color: '#54565a' }, 18))));
      brass!.push(...both((k) => [0.29, 0.33, 0.37].map((y, i) => cable([[k * 0.206, y, -0.48], [k * 0.206, y, 0.05], [k * (0.196 - i * 0.004), y, 0.28], [k * 0.13, y, 0.46 - i * 0.015]], 0.0055, { color: trim }))));
      dark!.push(...both((k) => [slab(0.008, 0.1, 0.13, 0.003, { at: [k * 0.203, 0.53, -0.34] }), slab(0.11, 0.075, 0.012, 0.003, { at: [k * 0.09, 0.625, -0.186] })]));
      lamps(0.5, 0.3, 0.07);
      this.drive([-0.17, 0.04, 0.23], 0.095, '#8c1c18');
      this.stack = [0.72, 0.09];
    } else {
      const wire = kind === 'electric';
      // Caja con dos cabinas y morro inclinado.
      const side = [[-0.5, 0.22], [0.5, 0.22], [0.52, 0.36], [0.44, 0.6], [0.4, 0.635], [-0.4, 0.635], [-0.44, 0.6], [-0.52, 0.36]] as const;
      skin!.push(cut(side, 0.4, 0.018, { turn: [0, -Math.PI / 2, 0], color: body }));
      brass!.push(...both((k) => [slab(0.006, 0.07, 0.93, 0.002, { at: [k * 0.201, 0.34, 0], color: trim })]), ...[-1, 1].map((k) => slab(0.36, 0.07, 0.012, 0.004, { at: [0, 0.33, k * 0.515], turn: [k * -0.14, 0, 0], color: trim })));
      dark!.push(...both((k) => [slab(0.165, 0.13, 0.012, 0.004, { at: [k * 0.092, 0.5, 0.482], turn: [-0.32, 0, 0] }), slab(0.165, 0.13, 0.012, 0.004, { at: [k * 0.092, 0.5, -0.482], turn: [0.32, 0, 0] }), slab(0.008, 0.1, 0.1, 0.003, { at: [k * 0.202, 0.51, 0.36] }), slab(0.008, 0.1, 0.1, 0.003, { at: [k * 0.202, 0.51, -0.36] }), ...[-0.18, -0.06, 0.06, 0.18].map((z) => slab(0.008, 0.075, 0.09, 0.003, { at: [k * 0.202, 0.52, z] }))]));
      iron!.push(slab(0.33, 0.03, 0.78, 0.012, { at: [0, 0.645, 0], color: roof }), ...[-0.2, 0, 0.2].map((z) => rod(0.05, 0.055, 0.024, { at: [0, 0.665, z], color: roof }, 20)), ...bogie(0.31), ...bogie(-0.31), ...buffers(0.53), ...buffers(-0.53), slab(0.34, 0.1, 0.36, 0.02, { at: [0, 0.18, 0], color: BLACK }));
      if (wire) iron!.push(...[-1, 1].flatMap((k) => [strut([k * 0.09, 0.67, 0.22], [k * 0.07, 0.76, 0.05], 0.007, STEEL), strut([k * 0.07, 0.76, 0.05], [k * 0.1, 0.87, 0.2], 0.006, STEEL)]), strut([-0.15, 0.875, 0.2], [0.15, 0.875, 0.2], 0.009, STEEL), ...both((k) => [0.05, 0.25].map((z) => turned([[0.018, 0], [0.012, 0.012], [0.018, 0.024], [0.012, 0.036], [0.016, 0.045]], { at: [k * 0.09, 0.65, z], color: '#8c5c44' }, 12))));
      lamps(0.525, 0.4, 0.135);
      this.stack = wire ? [0, 0] : [0.7, -0.2];
    }
    const add = (pieces: Piece[], material: Material) => { const mesh = new Mesh(join(pieces), material); mesh.castShadow = mesh.receiveShadow = true; this.group.add(mesh); };
    const shell = paintwork();
    shell.side = DoubleSide;
    add(skin!, shell);
    add(iron!, new MeshStandardMaterial({ roughness: 0.5, metalness: 0.45, vertexColors: true }));
    add(brass!, metal());
    add(dark!, new MeshPhysicalMaterial({ color: '#0c1216', roughness: 0.08, clearcoat: 1, vertexColors: true }));
    add(light!, lamp(2.6));
  }

  private drive(axles: readonly number[], r: number, color: string) {
    const material = metal();
    const geometry = join(wheel(r, color));
    for (const k of [-1, 1]) {
      for (const z of axles) {
        const mesh = new Mesh(geometry, material);
        mesh.position.set(k * 0.19, RAIL + r + 0.004, z);
        if (k < 0) mesh.rotation.y = Math.PI;
        mesh.castShadow = true;
        this.group.add(mesh);
        this.wheels.push({ mesh, r });
      }
      const [a, b] = [axles[0]!, axles.at(-1)!];
      const bar = new Mesh(join([slab(0.012, 0.022, b - a + 0.04, 0.004, { color: STEEL }), ...axles.map((z) => rod(0.017, 0.017, 0.02, { at: [0, 0, z - (a + b) / 2], turn: [0, 0, Math.PI / 2], color: STEEL }, 12))]), material);
      bar.position.x = k * 0.225;
      this.group.add(bar);
      this.rods.push({ mesh: bar, y: RAIL + r, z: (a + b) / 2 });
    }
  }
  /** Avanza `way` casillas: giran las ruedas y las bielas las siguen. */
  run(way: number) {
    this.roll += way / 0.1;
    this.wheels.forEach(({ mesh }) => { mesh.rotation.x = mesh.rotation.y ? -this.roll : this.roll; });
    this.rods.forEach(({ mesh, y, z }, i) => {
      const a = this.roll + i * Math.PI * 0.5;
      mesh.position.y = y + Math.cos(a) * 0.045;
      mesh.position.z = z + Math.sin(a) * 0.045;
    });
  }
}

const gravel = () => surface('balasto', {
  size: 256, depth: 8,
  height: (u, v) => noise(u * 42, v * 42, 2, 42) * 0.6 + noise(u * 90, v * 90, 4, 90) * 0.4,
  color: (u, v, h) => { const k = 0.36 + h * 0.5 + (noise(u * 42, v * 42, 9, 42) - 0.5) * 0.24; return [k, k * 0.97, k * 0.92]; },
});
const brick = () => surface('ladrillo', {
  size: 256, depth: 4,
  height: (u, v) => { const row = Math.floor(v * 16); const x = (u * 8 + (row % 2) * 0.5) % 1; const y = (v * 16) % 1; return (x > 0.05 && y > 0.1 ? 0.8 : 0.2) + noise(u * 60, v * 60, 2, 60) * 0.2; },
  color: (u, v, h) => { const row = Math.floor(v * 16); const one = noise(Math.floor(u * 8 + (row % 2) * 0.5) * 3 + 0, row * 5 + 0, 3); return h < 0.45 ? [0.6, 0.56, 0.5] : blendTone(tone('#7c4030'), tone('#a86848'), one); },
});
const dial = () => print('esfera', 128, 128, (ctx) => {
  ctx.fillStyle = '#f0ead8';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = ctx.fillStyle = '#1c1c1e';
  ctx.translate(64, 64);
  for (let i = 0; i < 12; i++) { ctx.fillRect(-2, -56, 4, i % 3 ? 8 : 14); ctx.rotate(Math.PI / 6); }
  ctx.lineCap = 'round';
  for (const [turn, long, wide] of [[3.67, 30, 6], [0, 44, 4]] as const) { ctx.save(); ctx.rotate(turn); ctx.lineWidth = wide; ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, -long); ctx.stroke(); ctx.restore(); }
});
const pool = () => print('charco-luz', 128, 128, (ctx) => {
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#6c6c6c'); g.addColorStop(1, '#000000');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
});

// El campo: la vía es llana y alrededor cambia con cada línea.
const PLOTS = ['#e4bc5c', '#d8b050', '#94a44c', '#ecca74', '#a07c58', '#b4b058'] as const;
/** Altura y color del campo a `out` casillas de la valla. */
function field(kind: number, x: number, z: number, out: number, w: number): { y: number; c: Tone; snow: number } {
  const n = fbm(x * 0.5 + 40, z * 0.5 + 40, 4);
  const far = clamp((out - 0.6) / 3, 0, 1);
  // Donde se juega, la hierba va segada: menos manchas y se ven mejor las casillas.
  const calm = clamp(0.6 - out * 0.4, 0, 0.6);
  if (kind === 0) {
    const [i, j] = [Math.floor((x + 40 + Math.sin(z * 0.3) * 0.4) / 5.2), Math.floor((z + 40) / 3.8)];
    const [a, b] = [((x + 40 + Math.sin(z * 0.3) * 0.4) / 5.2) % 1, ((z + 40) / 3.8) % 1];
    const grass = blendTone(tone('#98a854'), tone('#a4ac5c'), n);
    const rows = 0.9 + Math.sin((i + j) % 2 ? x * 16 : z * 16) * 0.12;
    const plot = tone(PLOTS[(i * 3 + j * 5) % 6]!).map((v) => v * rows * (0.8 + n * 0.4)) as unknown as Tone;
    const crop = clamp(far * 3, 0, 1) * clamp(Math.min(a, 1 - a) * 5.2 * 4 - 0.6, 0, 1) * clamp(Math.min(b, 1 - b) * 3.8 * 4 - 0.6, 0, 1);
    return { y: far * (n - 0.4) * 1.1 + clamp((out - 6) / 12, 0, 1) * n * 5, c: blendTone(grass.map((v) => v * (1 - calm * 0.24)) as unknown as Tone, plot, crop), snow: calm * (1 - crop) };
  }
  if (kind === 1) {
    // Al oeste sigue la tierra; por lo demás, playa y mar.
    const inland = clamp((-x - w + 0.5) / 3, 0, 1);
    const drop = clamp((out - 0.5 - n * 1.3) / 1.6, 0, 1);
    const y = drop * -1.3 * (1 - inland) + inland * (far * (n * 1.4 - 0.2) + clamp((out - 3) / 8, 0, 1) * n * 5);
    const sand = blendTone(tone('#ecd4a4'), tone('#c8a878'), clamp(n * 1.2 - 0.2 + clamp(-y * 3, 0, 0.6), 0, 1));
    const scrub = blendTone(tone('#94a454'), tone('#b8b878'), n);
    return { y, c: blendTone(sand, scrub, clamp(1.25 - out * 1.8 + inland * 2 + (n - 0.5) * 2, 0, 1)).map((v) => v * (1 - calm * 0.24)) as unknown as Tone, snow: calm };
  }
  if (kind === 2) {
    const y = far * (n - 0.35) * 1.6 + clamp((out - 1.6) / 9, 0, 1) ** 1.2 * ridge(x * 0.12 + 20, z * 0.12 + 20, 5) * 15 * (z > 4 ? 0.12 : 1);
    return { y, c: blendTone(tone('#e4eaf0'), tone('#c8d4e0'), n), snow: 1 };
  }
  const street = Math.min(Math.abs(((x + 42) % 4.2) - 2.1), Math.abs(((z + 42) % 4.2) - 2.1));
  return { y: 0, c: out < 0.5 ? blendTone(tone('#70767a'), tone('#888c8c'), n) : blendTone(tone('#4c5054'), tone('#5c6064'), n + (street < 0.5 ? -0.4 : 0.3)), snow: 0 };
}

/** Quienes esperan en el andén. */
const WAITING: readonly Outfit[] = [
  { top: '#7c2c24', coat: '#c8a878', trousers: '#2c3038', head: 'cap', headColor: '#3c3830', skin: '#d0a084', gloves: '#c89478' },
  { top: '#2c4c6c', coat: '#c0c4c4', trousers: '#4c4438', pack: '#a8842c', head: 'hair', hair: '#3c2418', skin: '#a87450', gloves: '#a87450' },
  { top: '#c49438', coat: '#4c3c28', trousers: '#34404c', head: 'beanie', headColor: '#6c2c24', skin: '#7c5038', gloves: '#7c5038' },
  { top: '#3c5c44', coat: '#c8c0a8', trousers: '#24262c', pack: '#5c3428', head: 'hair', hair: '#a8a49c', skin: '#dcb498', gloves: '#dcb498' },
  { top: '#c4c4bc', coat: '#5c6468', trousers: '#5c3c34', head: 'hair', hair: '#8c4c24', skin: '#dcac90', gloves: '#dcac90' },
];

const arch = (r: number, depth: number, pose: Parameters<typeof cut>[3]) => cut([[-r, 0], [r, 0], ...Array.from({ length: 13 }, (_, i) => [Math.cos((i / 12) * Math.PI) * r, 0.28 + Math.sin((i / 12) * Math.PI) * r] as const)], depth, 0, pose);

export class Diorama extends StudioWorld {
  readonly bits;
  private readonly people = WAITING.map((one) => new Figure({ goggles: '', ...one, boots: '#2c2420' }));
  private readonly ground: Mesh<PlaneGeometry, MeshStandardMaterial>;
  private readonly sea: Water;
  private readonly glass = new Mirror();
  private readonly night: { material: MeshStandardMaterial; day: number; dark: number }[] = [];
  private laid = '';

  constructor(id: string) {
    super({ mood: MOODS[0]!, near: 30, far: 74, sun: [-9, 13, 5], shadow: 13, detail: 2048 });
    const s = this.scene;
    this.look = LOOK;
    this.surroundings = studio(dome('#54789c', '#d0d4d0', '#6c6450', 1), [[[-40, 50, 10], 26, 22, '#ffe8c8', 5]]);
    const { body, trim, roof } = livery(id);
    const [grain, cliff, ballast, bricks] = [soil(), cliffSkin(), gravel(), brick()];
    this.ground = new Mesh(new PlaneGeometry(64, 56, 256, 224).rotateX(-Math.PI / 2).translate(0, 0, -6), terrain(grain, cliff, { scale: 1.3, steep: [0.34, 0.62], roughness: 0.96 }));
    this.ground.receiveShadow = true;
    const spots = this.ground.geometry.getAttribute('position');
    this.ground.geometry.setAttribute('brew', new BufferAttribute(new Float32Array(spots.count * 2), 2)).setAttribute('color', new BufferAttribute(new Float32Array(spots.count * 3), 3));
    this.sea = new Water(this.glass, [64, 56], [80, 70], SEA, [0, -6], { deep: '#1c4450', shallow: '#5c948c', scale: 0.4, choppy: 0.26, gloss: 0.12 });
    s.add(this.ground, this.sea.mesh, ...this.people.map((one) => one.group));
    for (const one of this.people) one.group.scale.setScalar(0.48);

    const lit = (material: MeshStandardMaterial, day: number, dark: number) => { this.night.push({ material, day, dark }); return material; };
    const [oak, pine, fir, bark] = [broadTree(), pineTree(false), pineTree(true), wood()];
    const stoneSkin = () => new MeshStandardMaterial({ map: cliff.map, normalMap: cliff.normalMap, roughness: 0.92, vertexColors: true });
    const white = () => new MeshStandardMaterial({ color: '#e8eef4', normalMap: grain.normalMap, normalScale: new Vector2(0.4, 0.4), roughness: 0.85, vertexColors: true });
    const glazed = () => lit(new MeshPhysicalMaterial({ color: '#18242c', emissive: '#ffc070', roughness: 0.1, clearcoat: 1, vertexColors: true }), 0.12, 1.5);
    const tower = (name: string, wall: string, pane: string, band: boolean) => {
      const skin = facade(name, wall, pane, band);
      return lit(new MeshStandardMaterial({ map: skin.map, emissiveMap: skin.lights, emissive: '#ffffff', roughnessMap: skin.shine, roughness: 1, vertexColors: true }), 0, 0.75);
    };
    /** Bloque de pisos: las ventanas se miden en casillas. */
    const flats = (name: string, wall: string, pane: string, band: boolean, tall: number) => {
      const shell = block(1.5, tall, 1.5, { at: [0, tall / 2, 0] });
      const uv = shell.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.5, uv.getY(i) * 0.42);
      return [{ pieces: [shell], material: tower(name, wall, pane, band) }, { pieces: [slab(1.56, 0.08, 1.56, 0.01, { at: [0, tall + 0.02, 0], color: '#3c3e40' }), slab(0.4, 0.2, 0.3, 0.02, { at: [0.3, tall + 0.14, 0.2], color: '#7c8084' }), slab(0.25, 0.28, 0.25, 0.02, { at: [-0.4, tall + 0.16, -0.3], color: '#5c5450' }), rod(0.012, 0.016, 0.7, { at: [-0.1, tall + 0.36, 0.4], color: '#8c9094' })], material: matte() }];
    };
    const windows = (z: number, y: number, list: readonly number[], w = 0.085) => both((k) => list.map((at) => slab(0.008, 0.1, w, 0.003, { at: [k * 0.197, y, z + at] })));
    const face = new MeshStandardMaterial({ map: dial(), roughness: 0.4, emissive: '#fff0d0', emissiveMap: dial(), emissiveIntensity: 0.3 });
    const clockFace = (r: number, at: readonly [number, number, number], turn = 0) => {
      const disc = new PlaneGeometry(r * 2, r * 2);
      return piece(disc, { at, turn: [0, turn, 0] }, true);
    };
    const light = (color: string, opacity: number) => new MeshBasicMaterial({ color, map: pool(), transparent: true, opacity, blending: AdditiveBlending, depthWrite: false });
    this.bits = {
      bed: new Prop(s, [{ shadow: false, pieces: [cut([[-0.36, -0.03], [0.36, -0.03], [0.29, 0.032], [-0.29, 0.032]], 0.19, 0)], material: Object.assign(new MeshStandardMaterial({ map: ballast.map, normalMap: ballast.normalMap, roughness: 1, vertexColors: true }), { color: new Color('#a8a298') }) }], 340),
      sleeper: new Prop(s, [{ pieces: [slab(0.56, 0.035, 0.085, 0.008, { at: [0, 0.045, 0], color: '#6c5444' })], material: bark }, { pieces: both((k) => [slab(0.06, 0.012, 0.07, 0.003, { at: [k * 0.19, 0.066, 0], color: '#5c4438' })]), material: metal() }], 240),
      rail: new Prop(s, [{ pieces: both((k) => [block(0.016, 0.03, 0.15, { at: [k * 0.19, 0.082, 0], color: '#6c4c3c' }), block(0.026, 0.01, 0.15, { at: [k * 0.19, 0.096, 0], color: '#d0d4d8' })]), material: metal() }], 380),
      car: new Prop(s, [
        { pieces: [slab(0.39, 0.34, 0.83, 0.02, { at: [0, 0.41, 0], color: body }), ...both((k) => [slab(0.004, 0.012, 0.81, 0.001, { at: [k * 0.196, 0.345, 0], color: trim }), slab(0.004, 0.02, 0.81, 0.001, { at: [k * 0.196, 0.545, 0], color: trim })]), ...[-1, 1].map((k) => slab(0.18, 0.3, 0.05, 0.01, { at: [0, 0.4, k * 0.43], color: BLACK }))], material: paintwork() },
        { pieces: [vault(0.42, 0.075, 0.85, 0.575, roof), ...[-0.28, 0, 0.28].map((z) => slab(0.07, 0.025, 0.06, 0.008, { at: [0, 0.655, z], color: roof })), slab(0.3, 0.06, 0.8, 0.01, { at: [0, 0.22, 0], color: BLACK }), slab(0.22, 0.07, 0.2, 0.01, { at: [0, 0.17, 0], color: BLACK })], material: matte(0.6) },
        { pieces: [...bogie(0.28), ...bogie(-0.28)], material: metal() },
        { shadow: false, pieces: windows(0, 0.465, [-0.24, -0.12, 0, 0.12, 0.24]).concat(both((k) => [-0.355, 0.355].map((z) => slab(0.008, 0.08, 0.05, 0.003, { at: [k * 0.197, 0.475, z] })))), material: glazed() },
      ], 60),
      tender: new Prop(s, [
        { pieces: [slab(0.38, 0.27, 0.72, 0.014, { at: [0, 0.37, 0], color: body }), ...both((k) => [slab(0.004, 0.008, 0.66, 0.001, { at: [k * 0.191, 0.47, 0], color: trim }), slab(0.004, 0.008, 0.66, 0.001, { at: [k * 0.191, 0.28, 0], color: trim })])], material: paintwork() },
        { pieces: Array.from({ length: 46 }, (_, i) => stone(0.032 + noise(i * 3 + 0.5, 1) * 0.02, 0.5, i, 1, { at: [(noise(i * 7.3, 2) - 0.5) * 0.36, 0.51 + noise(i * 2.1, 9) * 0.05, (noise(i * 5.7, 5) - 0.5) * 0.8], color: '#1c1c1e' })), material: matte(0.55) },
        { pieces: [...bogie(0.22), ...bogie(-0.22), slab(0.3, 0.05, 0.74, 0.01, { at: [0, 0.22, 0], color: BLACK })], material: metal() },
      ], 2),
      plow: new Prop(s, [{ pieces: both((k) => [cut([[0, 0], [0.31, 0], [0.31, 0.2], [0, 0.3]], 0.016, 0.003, { at: [0, 0.09, 0.14], turn: [-0.2, k > 0 ? 0.85 : Math.PI - 0.85, 0], color: '#c88c24' }), slab(0.1, 0.012, 0.17, 0.003, { at: [k * 0.1, 0.2, 0], color: BLACK })]), material: Object.assign(metal(), { side: DoubleSide }) }], 2),
      halt: new Prop(s, [
        { pieces: [...Array.from({ length: 9 }, (_, i) => slab(0.86, 0.03, 0.088, 0.005, { at: [0, 0.075, -0.38 + i * 0.095] })), ...[-1, 1].map((k) => slab(0.06, 0.06, 0.84, 0.005, { at: [k * 0.34, 0.03, 0] }))], material: bark },
        { pieces: [rod(0.014, 0.018, 0.92, { at: [-0.36, 0.5, -0.36], color: '#24382c' }), strut([-0.36, 0.93, -0.36], [-0.26, 0.96, -0.26], 0.01, '#24382c'), turned([[0.05, 0], [0.03, 0.03], [0, 0.04]], { at: [-0.25, 0.93, -0.25], color: '#24382c' }), slab(0.13, 0.17, 0.085, 0.014, { at: [0.25, 0.175, 0.12], color: '#6c3c20' }), slab(0.05, 0.02, 0.015, 0.005, { at: [0.25, 0.27, 0.12], color: '#2c1c14' })], material: matte(0.6) },
        { shadow: false, pieces: [orb(0.03, { at: [-0.25, 0.925, -0.25], color: '#ffdca0' }, 14)], material: lamp(2.4) },
      ], 1),
      ring: new Prop(s, [{ tint: true, shadow: false, pieces: [ring(0.56, 0.018, { turn: [Math.PI / 2, 0, 0] })], material: lamp(1.25) }], 4),
      pool: new Prop(s, [{ shadow: false, pieces: [piece(new PlaneGeometry(2, 2).rotateX(-Math.PI / 2), {}, true)], material: light('#ffb464', 0.42) }], 40),
      sack: new Prop(s, [{ pieces: [stone(0.2, 0.14, 3, 6, { at: [0, 0.22, 0], scale: [1, 1.15, 0.8], color: '#b89c70' }), turned([[0.05, 0], [0.035, 0.03], [0.08, 0.1], [0.05, 0.09]], { at: [0, 0.42, 0], color: '#a88c60' }), ring(0.045, 0.011, { at: [0, 0.445, 0], turn: [Math.PI / 2, 0, 0], color: '#5c3c24' })], material: matte() }, { pieces: [slab(0.2, 0.13, 0.012, 0.003, { at: [0.02, 0.24, 0.175], turn: [-0.05, 0, 0.12], color: '#ece4d0' }), slab(0.035, 0.04, 0.015, 0.003, { at: [0.085, 0.28, 0.177], turn: [-0.05, 0, 0.12], color: '#a83020' })], material: matte() }], 1),
      clock: new Prop(s, [{ pieces: [rod(0.22, 0.22, 0.06, { at: [0, 0.32, 0], turn: [Math.PI / 2, 0, 0], color: '#c09440' }, 40), ring(0.215, 0.022, { at: [0, 0.32, 0.03], color: '#c09440' }), rod(0.022, 0.022, 0.06, { at: [0, 0.57, 0], color: '#c09440' }), ring(0.045, 0.01, { at: [0, 0.63, 0], color: '#c09440' })], material: metal() }, { shadow: false, pieces: [clockFace(0.15, [0, 0.32, 0.034]), clockFace(0.15, [0, 0.32, -0.034], Math.PI)], material: face }], 1),
      station: new Prop(s, [
        { pieces: [slab(1.02, 0.09, 1.02, 0.01, { at: [0, 0.035, 0], color: '#8c8880' })], material: stoneSkin() },
        { pieces: both((k) => [slab(0.16, 0.62, 0.9, 0.006, { at: [k * 0.43, 0.39, 0] }), slab(0.2, 0.1, 0.94, 0.006, { at: [k * 0.43, 0.1, 0], color: '#c8c0b0' })]), material: Object.assign(new MeshStandardMaterial({ map: bricks.map, normalMap: bricks.normalMap, roughness: 0.95, vertexColors: true }), {}) },
        { pieces: [...both((k) => [slab(0.72, 0.035, 1.12, 0.008, { at: [k * 0.29, 0.86, 0], turn: [0, 0, -k * 0.5], color: '#4c545c' }), ...[-0.46, 0.46].flatMap((z) => [rod(0.018, 0.022, 0.6, { at: [k * 0.33, 0.38, z], color: '#24382c' }), cable([[k * 0.33, 0.6, z], [k * 0.22, 0.72, z], [0, 0.76, z]], 0.012, { color: '#24382c' })])]), ...Array.from({ length: 7 }, (_, i) => both((k) => [slab(0.7, 0.012, 0.012, 0.002, { at: [k * 0.292, 0.883, -0.5 + i * 0.166], turn: [0, 0, -k * 0.5], color: '#646c74' })])).flat(), slab(0.05, 0.04, 1.14, 0.01, { at: [0, 1.025, 0], color: '#34383c' })], material: matte(0.55) },
        { pieces: [slab(0.26, 0.46, 0.26, 0.01, { at: [0, 1.16, 0], color: '#c8bca4' }), slab(0.32, 0.04, 0.32, 0.01, { at: [0, 1.39, 0], color: '#a89c84' }), spike(0.24, 0.3, { at: [0, 1.56, 0], turn: [0, Math.PI / 4, 0], color: '#4c545c' }, 4), rod(0.008, 0.008, 0.16, { at: [0, 1.76, 0], color: '#c09440' })], material: matte() },
        { shadow: false, pieces: [0, 1, 2, 3].map((i) => clockFace(0.095, [Math.sin(i * Math.PI / 2) * 0.133, 1.23, Math.cos(i * Math.PI / 2) * 0.133], i * Math.PI / 2)), material: face },
        { shadow: false, pieces: both((k) => [-0.28, 0, 0.28].flatMap((z) => [slab(0.012, 0.26, 0.14, 0.004, { at: [k * 0.512, 0.42, z] }), slab(0.012, 0.26, 0.14, 0.004, { at: [k * 0.348, 0.42, z] })])), material: glazed() },
      ], 1),
      signal: new Prop(s, [{ pieces: [rod(0.018, 0.024, 1.1, { at: [0, 0.55, 0], color: '#5c6064' }), slab(0.1, 0.19, 0.06, 0.015, { at: [0, 1.08, 0], color: BLACK }), slab(0.12, 0.012, 0.09, 0.004, { at: [0, 1.185, 0.02], color: BLACK })], material: matte(0.6) }, { tint: true, shadow: false, pieces: [orb(0.036, { at: [0, 1.08, 0.03] }, 16)], material: lamp(2.6) }], 2),
      barrier: new Prop(s, [{ pieces: Array.from({ length: 6 }, (_, i) => slab(0.112, 0.055, 0.03, 0.004, { at: [-0.28 + i * 0.112, 0.36, 0], color: i % 2 ? '#dcd8cc' : '#a82c20' })), material: matte(0.6) }], 2),
      tunnel: new Prop(s, [
        { pieces: [stone(0.6, 0.12, 5, 9, { at: [0, 0.26, 0], scale: [0.92, 1.1, 0.92] })], material: Object.assign(stoneSkin(), {}), tint: true },
        { pieces: [0, 1, 2, 3].flatMap((i) => { const a = i * Math.PI / 2; const at = (r: number) => [Math.sin(a) * r, 0, Math.cos(a) * r] as const; return [arch(0.36, 0.14, { at: at(0.47), turn: [0, a, 0], color: '#b0a898' }), slab(0.12, 0.13, 0.17, 0.01, { at: [Math.sin(a) * 0.47, 0.6, Math.cos(a) * 0.47], turn: [0, a, 0], color: '#c8c0b0' })]; }), material: stoneSkin() },
        { shadow: false, pieces: [0, 1, 2, 3].map((i) => arch(0.265, 0.02, { at: [Math.sin(i * Math.PI / 2) * 0.538, 0.03, Math.cos(i * Math.PI / 2) * 0.538], turn: [0, i * Math.PI / 2, 0] })), material: new MeshBasicMaterial({ color: '#060708' }) },
      ], 2),
      oak: new Prop(s, [{ pieces: oak.trunk, material: bark }, { pieces: oak.leaves, material: foliage('bush'), tint: true }], 60),
      pine: new Prop(s, [{ pieces: pine.trunk, material: bark }, { pieces: pine.leaves, material: foliage('pine') }], 60),
      fir: new Prop(s, [{ pieces: fir.trunk, material: bark }, { pieces: fir.leaves, material: foliage('frost') }], 90),
      grass: new Prop(s, [{ shadow: false, pieces: tuft('grass'), material: foliage('grass'), tint: true }], 620),
      bush: new Prop(s, [{ pieces: tuft('bush'), material: foliage('bush'), tint: true }], 60),
      bale: new Prop(s, [{ pieces: [rod(0.22, 0.22, 0.34, { at: [-0.2, 0.21, 0.06], turn: [Math.PI / 2, 0, 0.35] }, 28), rod(0.22, 0.22, 0.34, { at: [0.24, 0.21, -0.08], turn: [Math.PI / 2, 0, 1] }, 28), rod(0.21, 0.21, 0.34, { at: [0.02, 0.56, 0], turn: [Math.PI / 2, 0, 0.2] }, 28)], material: new MeshStandardMaterial({ color: '#d0ac5c', map: grain.map, normalMap: ballast.normalMap, roughness: 1, vertexColors: true }) }], 9),
      cow: new Prop(s, [{ pieces: [
        stone(0.2, 0.07, 3, 6, { at: [0, 0.38, -0.02], scale: [0.78, 0.86, 1.6], color: '#dcd4c8' }), stone(0.13, 0.1, 5, 4, { at: [0.09, 0.45, 0.06], scale: [0.62, 0.75, 1], color: '#3c241c' }), stone(0.12, 0.1, 8, 4, { at: [-0.08, 0.43, -0.16], scale: [0.7, 0.85, 1.1], color: '#3c241c' }),
        cable([[0, 0.42, 0.22], [0, 0.48, 0.34], [0, 0.5, 0.42]], 0.075, { color: '#3c241c' }), stone(0.075, 0.05, 2, 4, { at: [0, 0.49, 0.47], scale: [0.85, 0.85, 1.35], color: '#3c241c' }), stone(0.05, 0.05, 2, 3, { at: [0, 0.46, 0.555], scale: [0.95, 0.75, 0.7], color: '#c89c8c' }),
        ...both((k) => [cable([[k * 0.04, 0.545, 0.43], [k * 0.1, 0.57, 0.44], [k * 0.12, 0.62, 0.46]], 0.01, { color: '#d8ccb0' }), stone(0.035, 0.05, 1, 2, { at: [k * 0.1, 0.52, 0.42], scale: [1.3, 0.5, 0.6], color: '#3c241c' }), ...[0.18, -0.25].flatMap((z) => [strut([k * 0.09, 0.3, z], [k * 0.09, 0.14, z + 0.01], 0.032, '#dcd4c8'), strut([k * 0.09, 0.15, z + 0.01], [k * 0.09, 0, z], 0.022, '#c8bcac'), rod(0.026, 0.03, 0.035, { at: [k * 0.09, 0.017, z], color: '#2c2420' }, 10)])]),
        cable([[0, 0.48, -0.33], [0.01, 0.36, -0.37], [0.02, 0.2, -0.36]], 0.012, { color: '#3c241c' }), stone(0.055, 0.05, 2, 3, { at: [0, 0.22, -0.16], color: '#d8a898' }),
      ], material: matte() }], 9),
      rock: new Prop(s, [{ tint: true, pieces: [stone(0.38, 0.42, 4, 7, { at: [0, 0.2, 0], scale: [1.05, 0.95, 0.9] }), stone(0.2, 0.4, 9, 5, { at: [0.3, 0.08, 0.24] }), stone(0.15, 0.4, 6, 5, { at: [-0.32, 0.06, 0.2] })], material: stoneSkin() }], 60),
      cap: new Prop(s, [{ pieces: [stone(0.28, 0.25, 6, 5, { at: [-0.02, 0.47, -0.03], scale: [1.05, 0.38, 0.9] })], material: white() }], 9),
      crate: new Prop(s, [{ tint: true, pieces: [slab(0.36, 0.38, 0.86, 0.012, { at: [-0.2, 0.22, 0] }), ...Array.from({ length: 15 }, (_, i) => both((k) => [slab(0.014, 0.33, 0.026, 0.004, { at: [-0.2 + k * 0.183, 0.22, -0.38 + i * 0.054] })])).flat(), ...Array.from({ length: 12 }, (_, i) => slab(0.32, 0.012, 0.03, 0.003, { at: [-0.2, 0.413, -0.37 + i * 0.067] }))], material: matte(0.6) }, { pieces: [slab(0.36, 0.38, 0.86, 0.012, { at: [0.2, 0.22, 0.02], color: '#70787c' }), ...Array.from({ length: 12 }, (_, i) => slab(0.32, 0.012, 0.03, 0.003, { at: [0.2, 0.413, -0.35 + i * 0.067], color: '#70787c' })), ...[-0.32, -0.08, 0.08, 0.32].map((x) => rod(0.006, 0.006, 0.33, { at: [x, 0.22, 0.452], color: '#c0c4c8' }, 8))], material: matte(0.6) }], 9),
      house: new Prop(s, [
        { pieces: [slab(1.5, 0.75, 1.05, 0.01, { at: [0, 0.3, 0], color: '#dcd0b8' }), cut([[-0.525, 0], [0.525, 0], [0, 0.42]], 1.5, 0, { at: [0, 0.67, 0], turn: [0, Math.PI / 2, 0], color: '#dcd0b8' }), slab(0.17, 0.42, 0.17, 0.01, { at: [0.42, 1.08, -0.16], color: '#94604c' })], material: matte(0.95) },
        { tint: true, pieces: both((k) => [slab(1.66, 0.05, 0.74, 0.01, { at: [0, 0.88, k * 0.29], turn: [k * 0.675, 0, 0] }), ...Array.from({ length: 16 }, (_, i) => slab(0.05, 0.025, 0.73, 0.01, { at: [-0.78 + i * 0.104, 0.905, k * 0.3], turn: [k * 0.675, 0, 0] }))]), material: matte() },
        { pieces: [slab(0.2, 0.42, 0.03, 0.005, { at: [0, 0.2, 0.53], color: '#4c3424' }), ...[-0.48, 0.48].flatMap((x) => [slab(0.23, 0.26, 0.015, 0.004, { at: [x, 0.38, 0.53], color: '#ece4d4' }), ...[-1, 1].map((k) => slab(0.07, 0.25, 0.02, 0.004, { at: [x + k * 0.145, 0.38, 0.535], color: '#3c5c50' }))])], material: matte() },
        { shadow: false, pieces: [-0.48, 0.48].map((x) => slab(0.18, 0.21, 0.02, 0.004, { at: [x, 0.38, 0.535] })), material: glazed() },
      ], 14),
      flatsA: new Prop(s, flats('vivienda', '#8c6c58', '#24303c', false, 3), 34),
      flatsB: new Prop(s, flats('oficina', '#5c6468', '#1c2c3c', true, 4.4), 34),
      lighthouse: new Prop(s, [
        { pieces: [turned([[0.36, -0.6], [0.34, 0], [0.25, 1.9], [0.25, 1.95]], { color: '#e4e0d4' }), ...[0.35, 1.15].map((y) => turned([[0.336 - y * 0.047, 0], [0.336 - (y + 0.4) * 0.047, 0.4]], { at: [0, y, 0], color: '#a03024' })), rod(0.33, 0.3, 0.05, { at: [0, 1.97, 0], color: '#3c4044' }, 28), turned([[0.22, 0], [0.12, 0.13], [0.03, 0.2], [0, 0.26]], { at: [0, 2.3, 0], color: '#a03024' }), ...Array.from({ length: 10 }, (_, i) => rod(0.007, 0.007, 0.16, { at: [Math.cos(i * 0.628) * 0.31, 2.07, Math.sin(i * 0.628) * 0.31], color: '#3c4044' }, 6)), ring(0.31, 0.007, { at: [0, 2.15, 0], turn: [Math.PI / 2, 0, 0], color: '#3c4044' })], material: matte(0.7) },
        { shadow: false, pieces: [rod(0.15, 0.15, 0.3, { at: [0, 2.15, 0], color: '#ffe0a8' })], material: lamp(1.6) },
      ], 1),
      boat: new Prop(s, [{ pieces: [cut([[-0.6, 0], [-0.4, 0.17], [0.1, 0.2], [0.6, 0.12], [0.6, -0.05], [-0.4, -0.1]], 0.26, 0.05, { at: [0, 0.03, 0], color: '#e0dccf' }), slab(0.7, 0.02, 0.2, 0.005, { at: [0.12, 0.2, 0], color: '#a87c50' }), rod(0.012, 0.016, 1.5, { at: [0, 0.92, 0], color: '#c8c4bc' }), rod(0.01, 0.01, 0.62, { at: [0.31, 0.36, 0], turn: [0, 0, Math.PI / 2], color: '#c8c4bc' })], material: matte(0.5) }, { pieces: [cut([[0.02, 0.4], [0.6, 0.4], [0.02, 1.6]], 0.008, 0, { color: '#ece8dc' }), cut([[-0.02, 1.4], [-0.02, 0.32], [-0.56, 0.24]], 0.008, 0, { color: '#d8d0bc' })], material: Object.assign(matte(0.9), { side: DoubleSide }) }], 5),
      post: new Prop(s, [{ pieces: [slab(0.05, 0.36, 0.05, 0.008, { at: [0, 0.15, 0] }), ...[0.16, 0.27].map((y) => slab(1, 0.04, 0.022, 0.006, { at: [0.5, y, 0] }))], material: bark }], 64),
      fence: new Prop(s, [{ pieces: [rod(0.014, 0.014, 0.4, { at: [0, 0.2, 0], color: '#8c9094' }, 8), ...[0.1, 0.22, 0.38].map((y) => rod(0.007, 0.007, 1, { at: [0.5, y, 0], turn: [0, 0, Math.PI / 2], color: '#8c9094' }, 6))], material: metal() }], 64),
      lamp: new Prop(s, [{ pieces: [rod(0.016, 0.024, 1.35, { at: [0, 0.67, 0], color: '#4c5458' }), cable([[0, 1.3, 0], [0, 1.45, 0.08], [0, 1.47, 0.3]], 0.013, { color: '#4c5458' }), slab(0.07, 0.025, 0.17, 0.01, { at: [0, 1.465, 0.34], color: '#4c5458' })], material: metal() }, { shadow: false, pieces: [slab(0.05, 0.012, 0.13, 0.004, { at: [0, 1.447, 0.34], color: '#ffd090' })], material: lamp(3) }], 24),
      flake: new Prop(s, [{ shadow: false, pieces: [stone(0.022, 0.2, 2, 1)], material: lamp(0.95) }], 90),
    };
  }

  /** Rehace el campo al cambiar de línea. */
  lay(kind: number, cols: number, rows: number) {
    const key = `${kind}--${cols}`;
    if (key === this.laid) return;
    this.laid = key;
    const [w, d] = [cols / 2, rows / 2];
    const { geometry } = this.ground;
    const [spots, colors, brew] = [geometry.getAttribute('position'), geometry.getAttribute('color'), geometry.getAttribute('brew')];
    for (let i = 0; i < spots.count; i++) {
      const [x, z] = [spots.getX(i), spots.getZ(i)];
      const out = Math.max(Math.abs(x) - w, Math.abs(z) - d);
      const { y, c, snow } = field(kind, x, z, out, w);
      // Dentro de la valla, el césped alterna de tono por casillas para medir los giros.
      const shade = out < 0 && (Math.floor(x + w) + Math.floor(z + d)) % 2 ? 0.95 : 1.03;
      spots.setY(i, y);
      colors.setXYZ(i, (c[0] * shade) ** 2.2, (c[1] * shade) ** 2.2, (c[2] * shade) ** 2.2);
      brew.setXY(i, snow, 0);
    }
    for (const one of [spots, colors, brew]) one.needsUpdate = true;
    geometry.computeVertexNormals();
    const coast = kind === 1;
    this.sea.mesh.visible = coast;
    this.mirror = coast ? this.glass : null;
    if (coast) {
      const [at, mix] = [this.sea.mesh.geometry.getAttribute('position'), this.sea.mesh.geometry.getAttribute('brew')];
      for (let i = 0; i < at.count; i++) {
        const [x, z] = [at.getX(i), at.getZ(i)];
        const deep = SEA - field(1, x, z, Math.max(Math.abs(x) - w, Math.abs(z) - d), w).y;
        mix.setXY(i, clamp(0.8 - Math.abs(deep) * 2.2, 0, 0.8), clamp(1 - deep * 1.1, 0, 1));
      }
      mix.needsUpdate = true;
    }
    for (const { material, day, dark } of this.night) material.emissiveIntensity = kind === 3 ? dark : day;
  }
  heightAt(kind: number, x: number, z: number, w: number, d: number) { return field(kind, x, z, Math.max(Math.abs(x) - w, Math.abs(z) - d), w).y; }
  tide(time: number) { this.sea.update(time); }

  /** Quien espera el tren: saluda con el brazo. */
  passenger(which: number, x: number, z: number, time: number) {
    this.people.forEach((one, i) => { one.group.visible = i === which % this.people.length; });
    const one = this.people[which % this.people.length]!;
    one.group.position.set(x - 0.04, 0.095, z + 0.05);
    one.group.rotation.y = Math.PI + 0.25;
    const wave = Math.sin(time * 5);
    one.pose({ hip: [0, 0.92, 0], lean: [0.02, 0, wave * 0.02], hands: [[-0.4 + wave * 0.12, 1.86, -0.08], [0.3, 0.86, -0.02]], feet: [[-0.12, 0.05, 0], [0.12, 0.05, 0.03]], look: [0.05, 0.1], knees: 0, elbows: 0.4 });
  }
  begin() { for (const prop of Object.values(this.bits)) prop.begin(); }
  flush() { for (const prop of Object.values(this.bits)) prop.flush(); }
}
