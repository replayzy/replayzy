import { BufferAttribute, Color, MeshPhysicalMaterial, MeshStandardMaterial, MirroredRepeatWrapping, PlaneGeometry, PointLight } from 'three';
import { clamp, lerp } from '@/game-kit/math';
import { bright } from '@/game-kit/three';
import type { Mood } from '@/game-kit/three';
import { blendTone, cable, cut, dome, fbm, fitted, Heaven, noise, orb, piece, Prop, ring, rod, slab, studio, StudioWorld, surface, tone, turned } from '@/game-kit/studio';
import type { Look, Piece, Surface, Tone } from '@/game-kit/studio';
import { broadTree, foliage, pineTree } from '@/game-kit/studio/nature';
import { cobbles, house, plaster, tiles } from '@/game-kit/studio/town';
import { blank, Dolls } from './dolls';

const times = (c: Tone, k: number): Tone => [c[0] * k, c[1] * k, c[2] * k];
/** Nieve de mañana, tarde de abril, noche de verbena y atardecer en palacio. */
export const MOODS: readonly Mood[] = [
  { sky: '#a8b4bc', above: '#dce8f4', below: '#9c948c', sun: '#ffe8cc', ambient: 1, power: 2.7 },
  { sky: '#c0b098', above: '#e8e4d8', below: '#94806c', sun: '#ffe0b0', ambient: 1, power: 2.9 },
  { sky: '#182230', above: '#7c94b4', below: '#6c5038', sun: '#c8d4ec', ambient: 0.85, power: 1.1 },
  { sky: '#a07860', above: '#d0b8b0', below: '#7c6050', sun: '#ffb878', ambient: 0.9, power: 2.9 },
];
const look = (exposure: number, extra: Partial<Look> = {}): Look => ({ exposure, bloom: 0.12, threshold: 1.1, vignette: 0.4, grain: 0.03, contrast: 1.07, saturation: 0.98, ...extra });
export const LOOKS: readonly Look[] = [look(0.9), look(0.9), look(1.05, { bloom: 0.28, threshold: 0.95 }), look(0.92)];
const SKIES = [['#7c94a4', '#a8b4bc', 0], ['#6c98b8', '#d0c4ac', 0], ['#060a14', '#182234', 0.5], ['#3c4c6c', '#c48858', 0]] as const;
export const PLACES = [
  { name: 'Mercado de nieve', snow: 1, wall: ['#b89c74', '#a07458'], dome: '#3c6c64', leaf: '#8c9c54', lamp: 0.4 },
  { name: 'Feria de primavera', snow: 0, wall: ['#d0c0a0', '#c09074'], dome: '#34586c', leaf: '#f0c4c8', lamp: 0.15 },
  { name: 'Verbena de noche', snow: 0, wall: ['#a08c70', '#906854'], dome: '#6c2c28', leaf: '#a4b070', lamp: 1 },
  { name: 'Palacio de invierno', snow: 1, wall: ['#7c9c98', '#7c9c98'], dome: '#b8904c', leaf: '#8c9c54', lamp: 0.6 },
] as const;
export const GUEST_NAMES = ['Dunia', 'Iván', 'Pavel', 'Boris', 'Niva', 'Sasha', 'Vera', 'Misha'] as const;

/** La textura se refleja al repetirse: así la veta no da saltos. */
const mirrored = (skin: Surface) => { for (const map of [skin.map, skin.normalMap, skin.roughnessMap]) if (map) map.wrapS = map.wrapT = MirroredRepeatWrapping; return skin; };
/** Tablas con veta y algún nudo, en claro: el tinte lo pone cada pieza. */
const timber = () => mirrored(surface('matrioska-madera', {
  size: 512, depth: 2.4,
  height: (u, v) => {
    const knot = Math.exp(-(((u - 0.3) * 7) ** 2) - ((v - 0.62) * 22) ** 2) + Math.exp(-(((u - 0.78) * 9) ** 2) - ((v - 0.2) * 26) ** 2);
    return clamp(fbm(u * 3, v * 44 + knot * 3, 4, { period: 0 }) * 0.8 + noise(u * 12, v * 180, 2) * 0.2 - knot * 0.2, 0, 1);
  },
  color: (u, v, h) => times(blendTone(tone('#a89478'), tone('#fff4e4'), clamp((h - 0.2) * 1.5, 0, 1)), 0.88 + (fbm(u * 3, v * 3, 3, { period: 3 }) - 0.5) * 0.3),
  rough: (_, __, h) => 0.5 + h * 0.3,
}));
const drift = () => surface('matrioska-nieve', {
  size: 512, depth: 3, height: (u, v) => fbm(u * 6, v * 6, 5, { period: 6 }) * 0.8 + noise(u * 200, v * 200, 1, 200) * 0.2,
  color: (u, v, h) => blendTone(tone('#b8c4d0'), tone('#eceef0'), clamp(h * 1.4 + (fbm(u * 3, v * 3, 3, { period: 3, z: 5 }) - 0.5) * 0.6, 0, 1)),
});
/** Cúpula de cebolla sobre su tambor. */
const onion = () => ({
  drum: [rod(0.46, 0.5, 1.3, { at: [0, 0.65, 0] }, 24), turned([[0, 1.28], [0.62, 1.28], [0.62, 1.38], [0.5, 1.44], [0, 1.44]], {}, 24), turned([[0, 0], [0.6, 0], [0.6, 0.12], [0, 0.12]], {}, 24)],
  slits: Array.from({ length: 6 }, (_, i) => slab(0.13, 0.7, 0.06, 0.02).translate(0, 0.72, 0.475).rotateY((i / 6) * Math.PI * 2)),
  bulb: [turned([[0.46, 1.42], [0.62, 1.56], [0.72, 1.78], [0.7, 2.02], [0.54, 2.3], [0.3, 2.56], [0.12, 2.8], [0.05, 3.05], [0, 3.1]], {}, 36), ...Array.from({ length: 12 }, (_, i) => cable([[0.47, 1.43, 0], [0.63, 1.56, 0], [0.73, 1.78, 0], [0.71, 2.02, 0], [0.55, 2.3, 0], [0.31, 2.56, 0], [0.12, 2.82, 0]], 0.018).rotateY((i / 12) * Math.PI * 2))],
  gilt: [orb(0.09, { at: [0, 3.14, 0] }, 14), rod(0.018, 0.018, 0.5, { at: [0, 3.4, 0] }, 8), orb(0.04, { at: [0, 3.66, 0] }, 10)],
});
const crate = (): Piece[] => [
  ...[-1, 1].flatMap((k) => [0, 1, 2, 3].flatMap((i) => [slab(0.86, 0.16, 0.05, 0.01, { at: [0, 0.12 + i * 0.178, k * 0.4], color: i % 2 ? '#ffffff' : '#e0d8cc' }), slab(0.05, 0.16, 0.8, 0.01, { at: [k * 0.4, 0.12 + i * 0.178, 0], color: i % 2 ? '#e4dcd0' : '#ffffff' })])),
  ...[0, 1, 2, 3, 4].map((i) => slab(0.168, 0.05, 0.88, 0.01, { at: [-0.352 + i * 0.176, 0.755, 0], color: i % 2 ? '#e8e0d4' : '#ffffff' })),
  ...[-1, 1].flatMap((a) => [-1, 1].map((b) => slab(0.1, 0.74, 0.1, 0.01, { at: [a * 0.4, 0.39, b * 0.4], color: '#d0c4b4' }))),
  ...[-1, 1].map((k) => slab(0.9, 0.04, 0.12, 0.01, { at: [0, 0.79, k * 0.3], color: '#d0c4b4' })),
];
const sawBlade = () => { const teeth: [number, number][] = []; for (let i = 0; i <= 26; i++) teeth.push([-0.42 + i * 0.044, i % 2 ? -0.1 - i * 0.0012 : -0.13], [-0.42 + i * 0.044 + 0.03, -0.1]); return cut([...teeth, [0.76, 0.02], [-0.42, 0.16]], 0.012, 0); };

export class Market extends StudioWorld {
  readonly bits;
  readonly dolls: Dolls;
  private readonly heaven = new Heaven(70);
  private readonly stove = new PointLight('#ffb468', 0, 12, 1.6);
  private readonly caps: Prop[];
  private readonly houses: Prop[];
  constructor(skin: string) {
    super({ mood: MOODS[0]!, near: 22, far: 62, sun: [-5, 13, 7], shadow: 8, detail: 2048 });
    this.look = LOOKS[0]!;
    this.surroundings = studio(dome('#98a8b4', '#b8b0a4', '#4c3c30', 0.7), [[[-26, 36, 24], 24, 14, '#fff0d8', 5], [[30, 26, 10], 10, 30, '#dce8f0', 2.4], [[0, 40, -26], 40, 5, '#ffffff', 2.2]]);
    const s = this.scene;
    s.add(this.heaven, this.stove);
    this.stove.position.set(1.5, 3.4, -1.5);
    this.dolls = new Dolls(s, skin, 26);
    const [veta, snow, wall, roof, floor] = [timber(), drift(), plaster(), tiles(), cobbles()];
    const std = (color: string, roughness: number, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness, vertexColors: true });
    const textured = ({ map, normalMap, roughnessMap }: ReturnType<typeof surface>, extra: object = {}) => new MeshStandardMaterial({ map, normalMap, roughnessMap, roughness: 1, vertexColors: true, ...extra });
    const planks = (color = '#ffffff', density = 0.5) => fitted(textured(veta, { color }), density);
    const lay = (times0: number) => { const floor0 = piece(new PlaneGeometry(90, 90), { turn: [-Math.PI / 2, 0, 0] }, true); const uv = floor0.getAttribute('uv') as BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * times0, uv.getY(i) * times0); return floor0; };
    const small = (list: Piece[], k: number) => list.map((part) => part.scale(k, k, k));
    const { drum, slits, bulb, gilt } = onion();
    const [pine, white, broad] = [pineTree(false), pineTree(true), broadTree()];
    const tree = ({ trunk, leaves }: { trunk: Piece[]; leaves: Piece[] }, k: number, kind: 'pine' | 'frost' | 'bush') => new Prop(s, [{ pieces: small(trunk, k), material: std('#54402f', 0.95) }, { pieces: small(leaves, k), material: foliage(kind), tint: kind === 'bush' }], 12);
    const brass = () => std('#b8924c', 0.32, 0.95);
    this.bits = {
      plank: new Prop(s, [{ tint: true, pieces: [slab(1, 1, 1, 0.012)], material: planks() }], 40),
      cell: new Prop(s, [
        { pieces: [slab(1.08, 0.07, 1.08, 0.02, { at: [0, -0.02, 0] })], material: textured(veta, { color: '#a87c50' }), tint: true },
        { pieces: [ring(0.44, 0.012, { at: [0, 0.014, 0], turn: [Math.PI / 2, 0, 0] })], material: brass() },
      ], 16),
      crate: new Prop(s, [{ pieces: crate(), material: textured(veta, { color: '#c49c6c' }) }], 8),
      nail: new Prop(s, [{ pieces: [rod(0.05, 0.042, 0.03, { at: [0, 0.045, 0] }, 14), rod(0.018, 0.018, 0.06, {}, 8)], material: std('#a8acac', 0.35, 0.95) }], 26),
      mark: new Prop(s, [{ tint: true, shadow: false, pieces: [ring(0.445, 0.02, { turn: [Math.PI / 2, 0, 0] })], material: bright(1) }], 18),
      saw: new Prop(s, [{ pieces: [sawBlade()], material: std('#c0c4c4', 0.25, 0.95) }, { pieces: [cut([[-0.42, 0.17], [-0.7, 0.13], [-0.74, 0], [-0.66, -0.15], [-0.52, -0.14], [-0.42, -0.1]], 0.06, 0.015)], material: std('#7c4c2c', 0.5) }]),
      stand: new Prop(s, [{ pieces: [turned([[0, 0], [0.42, 0], [0.44, 0.04], [0.34, 0.09], [0.12, 0.13], [0.1, 0.2], [0.34, 0.25], [0.4, 0.28], [0.4, 0.32], [0, 0.32]], {}, 40)], material: new MeshPhysicalMaterial({ color: '#4c2c1c', roughness: 0.4, clearcoat: 0.7, vertexColors: true }) }]),
      // Lo que hay por el mostrador: muñecas sin pintar, botes y pinceles.
      raw: new Prop(s, [{ pieces: blank(), material: textured(veta, { color: '#d8b484' }) }], 8),
      jar: new Prop(s, [
        { pieces: [turned([[0, 0], [0.13, 0], [0.14, 0.02], [0.14, 0.24], [0.125, 0.25], [0.12, 0.2], [0, 0.19]])], material: new MeshPhysicalMaterial({ color: '#c8c0b0', roughness: 0.3, clearcoat: 0.8, vertexColors: true }) },
        { tint: true, pieces: [rod(0.121, 0.121, 0.01, { at: [0, 0.2, 0] }), turned([[0.142, 0.05], [0.143, 0.05], [0.143, 0.13], [0.142, 0.13]])], material: new MeshPhysicalMaterial({ roughness: 0.2, clearcoat: 1, vertexColors: true }) },
      ], 8),
      brush: new Prop(s, [{ pieces: [rod(0.012, 0.018, 0.5, { at: [0, 0.3, 0] }, 10)], material: std('#8c2c20', 0.35) }, { pieces: [rod(0.019, 0.014, 0.08, { at: [0, 0.59, 0] }, 10)], material: brass() }, { pieces: [turned([[0.018, 0.62], [0.024, 0.67], [0, 0.76]], {}, 10)], material: std('#3c2c20', 0.95) }], 8),
      cobble: new Prop(s, [{ pieces: [lay(16)], material: textured(floor) }]), snow: new Prop(s, [{ pieces: [lay(11)], material: textured(snow) }]),
      drum: new Prop(s, [{ pieces: drum, material: textured(wall, { color: '#c8c0b0' }) }, { pieces: slits, material: std('#20282c', 0.2, 0.4) }, { pieces: gilt, material: brass() }, { tint: true, pieces: bulb, material: new MeshPhysicalMaterial({ roughness: 0.38, metalness: 0.35, clearcoat: 0.6, vertexColors: true }) }], 10),
      tower: new Prop(s, [{ pieces: [slab(3, 4.4, 3, 0.04, { at: [0, 2.2, 0] }), slab(3.3, 0.2, 3.3, 0.04, { at: [0, 4.45, 0] }), ...[-1, 0, 1].flatMap((i) => [slab(0.16, 4.3, 0.1, 0.02, { at: [i * 1.38, 2.2, 1.53] })])], material: textured(wall, { color: '#d0c8b4' }) }, { pieces: [-0.7, 0.7].flatMap((x) => [1.3, 3].map((y) => slab(0.4, 1.1, 0.06, 0.02, { at: [x, y, 1.51] }))), material: std('#20282c', 0.2, 0.4) }], 2),
      pine: tree(pine, 0.42, 'pine'), white: tree(white, 0.42, 'frost'), broad: tree(broad, 0.62, 'bush'),
      post: new Prop(s, [{ pieces: [rod(0.06, 0.08, 5.6, { at: [0, 2.8, 0] }, 12), orb(0.1, { at: [0, 5.64, 0] }, 12)], material: std('#3c2c20', 0.8) }], 4),
      wire: new Prop(s, [{ shadow: false, pieces: [cable(Array.from({ length: 9 }, (_, i) => [-1 + i / 4, -(1 - (-1 + i / 4) ** 2), 0] as const), 0.004)], material: std('#1c1814', 0.8) }], 6),
      bulb: new Prop(s, [{ tint: true, shadow: false, pieces: [orb(0.06, { scale: [1, 1.2, 1] }, 12)], material: bright(1) }], 50),
      flake: new Prop(s, [{ tint: true, shadow: false, pieces: [orb(1, {}, 6)], material: bright(0.85) }], 130),
      column: new Prop(s, [{ pieces: [rod(0.16, 0.19, 3.3, { at: [0, 1.8, 0] }), slab(0.5, 0.16, 0.5, 0.02, { at: [0, 0.08, 0] }), slab(0.5, 0.16, 0.5, 0.02, { at: [0, 3.5, 0] })], material: std('#dcd4c4', 0.8) }], 18),
    };
    const kinds = [[3.6, 3, 2.8, '#3c5450'], [2.9, 3, 2.8, '#543428']] as const;
    this.houses = kinds.map(([wide, floors, deep, wood]) => {
      const parts = house(wide, floors, deep);
      return new Prop(s, [
        { tint: true, pieces: parts.walls, material: textured(wall) }, { pieces: parts.trim, material: std('#c4bcac', 0.9) }, { pieces: parts.shutters, material: std(wood, 0.75) }, { pieces: parts.iron, material: std('#1c2022', 0.5, 0.6) },
        { pieces: parts.roof, material: textured(roof) }, { pieces: parts.glass, material: this.panes },
      ], 7);
    });
    this.caps = kinds.map(([wide, floors, deep]) => new Prop(s, [{ pieces: house(wide, floors, deep).roof.map((part) => part.translate(0, 0.07, 0)), material: textured(snow) }], 7));
  }
  /** Ventanas: de noche se ve la luz de dentro. */
  private readonly panes = new MeshStandardMaterial({ color: '#1c2830', roughness: 0.1, metalness: 0.4, emissive: '#ffb868', emissiveIntensity: 0, vertexColors: true });

  private get props() { return [...Object.values(this.bits), ...this.houses, ...this.caps]; }
  begin(mood: number, time: number) {
    for (const prop of this.props) prop.begin();
    this.dolls.begin();
    const from = Math.min(3, Math.floor(mood));
    const next = Math.min(3, from + 1);
    const t = mood - from;
    this.blend(MOODS[from]!, MOODS[next]!, t);
    this.look = LOOKS[t > 0.5 ? next : from]!;
    this.heaven.blend(SKIES[from]!, SKIES[next]!, t, this.fog.color);
    this.heaven.update(time);
    const lamp = lerp(PLACES[from]!.lamp, PLACES[next]!.lamp, t);
    this.stove.intensity = lamp * lamp * 46;
    this.panes.emissiveIntensity = lamp > 0.3 ? (lamp - 0.3) * 1.6 : 0;
    this.town(Math.round(mood), lamp, time);
  }
  flush() {
    for (const prop of this.props) prop.flush();
    this.dolls.flush();
  }

  private town(place: number, lamp: number, time: number) {
    const { bits } = this;
    const { snow, wall, dome: roof, leaf } = PLACES[place]!;
    const palace = place === 3;
    const low = -1.8;
    (snow ? bits.snow : bits.cobble).put(0, low, -12);
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * (palace ? 5.3 : 5) + (palace ? 0 : Math.sin(i * 3) * 0.5);
      const z = palace ? -13 : -11.5 - (i % 2) * 2.6;
      const k = palace ? 0 : i % 2;
      const pose = { s: 1.5, sy: palace ? 1 : 1 + ((i * 5) % 4) * 0.07, ry: palace ? 0 : Math.sin(i * 7) * 0.08 };
      this.houses[k]!.put(x, low, z, { ...pose, color: wall[i % 2]! });
      if (snow) this.caps[k]!.put(x, low, z, pose);
      if (palace) for (const c of [-1, 1]) bits.column.put(x + c * 1.32, low, z + 2.5, { s: 1.35 });
    }
    // La iglesia asoma por encima de los tejados.
    bits.tower.put(-3.4, low, -19, { s: 1.5 });
    for (const [x, z, y, size] of [[0, 0, 4.5, 1.25], [-1.05, 0.8, 4.4, 0.72], [1.05, 0.8, 4.4, 0.72], [-1.05, -0.8, 4.4, 0.72], [1.05, -0.8, 4.4, 0.72]] as const) bits.drum.put(-3.4 + x * 1.5, low + y * 1.5, -19 + z * 1.5, { s: size * 1.5, color: roof });
    for (let i = 0; i < 10; i++) {
      const [x, z] = [(i < 5 ? -1 : 1) * (5.4 + (i % 5) * 2.1), -6.4 - ((i * 3) % 5) * 0.7];
      if (place === 1 || (place === 2 && i % 2)) bits.broad.put(x, low, z, { ry: i * 2, s: 0.8 + ((i * 7) % 3) * 0.14, color: leaf });
      else (snow ? bits.white : bits.pine).put(x, low, z, { ry: i * 2, s: 0.8 + ((i * 7) % 3) * 0.16 });
    }
    // Guirnalda de bombillas entre postes.
    for (const x of [-7.8, 7.8]) bits.post.put(x, low, -6.2);
    {
      const cx = 0;
      bits.wire.put(cx, 3.8, -6.2, { sx: 7.8, sy: 1.1 });
      for (let i = 0; i < 24; i++) { const t = -1 + (i + 0.5) / 12; const glow = 0.35 + lamp * (1.5 + Math.sin(time * 2.1 + i * 9) * 0.08); bits.bulb.put(cx + t * 7.8, 3.8 - (1 - t * t) * 1.1 - 0.09, -6.2, { color: GLOW.setRGB(glow, glow * 0.74, glow * 0.42).getStyle() }); }
    }
    // Nieve, o polen y ceniza en el aire.
    if (snow || place === 1) for (let i = 0; i < 120; i++) {
      const t = (time * (0.05 + (i % 5) * 0.009) + i / 120) % 1;
      bits.flake.put(((i * 7.7) % 22) - 11 + Math.sin(time * 0.8 + i) * 0.4 + t * 1.2, 6 - t * 8, ((i * 5.3) % 13) - 11, { s: snow ? 0.022 + (i % 3) * 0.009 : 0.014, color: snow ? '#e8ecf0' : '#d8c8a8' });
    }
  }
}
const GLOW = new Color();
