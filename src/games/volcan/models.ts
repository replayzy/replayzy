import { AdditiveBlending, CircleGeometry, Color, DoubleSide, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, SphereGeometry } from 'three';
import type { Material } from 'three';
import { clamp } from '@/game-kit/math';
import type { Mood } from '@/game-kit/three';
import { blendTone, block, cut, dome, fbm, fitted, halo, join, Mirror, noise, orb, piece, Prop, ring, rod, slab, strut, studio, StudioWorld, surface, tone, turned } from '@/game-kit/studio';
import type { Look, Piece, Tone, Triple } from '@/game-kit/studio';
import { backglass, cap, field, plastic, target } from './art';
import { CRATER } from './table';

export const X = (x: number) => (x - 190) / 40;
export const Z = (y: number) => (y - 330) / 40;
export const LIT = '#ff8c2c';
/** La sala se va apagando con cada erupción, y la mesa manda más. */
export const MOODS: readonly Mood[] = [
  { sky: '#14181c', above: '#b8c4cc', below: '#5c4030', sun: '#ffe8c8', ambient: 0.9, power: 2.4 },
  { sky: '#14141a', above: '#a8a8c4', below: '#5c3428', sun: '#ffd8b0', ambient: 0.75, power: 2.1 },
  { sky: '#100e14', above: '#8c8cb0', below: '#5c2c24', sun: '#ffc89c', ambient: 0.62, power: 1.8 },
];
export const HEAT: Mood = { sky: '#1c0c0a', above: '#d88c6c', below: '#8c2c14', sun: '#ffb484', ambient: 0.95, power: 2.3 };
const LOOK: Look = { exposure: 1, bloom: 0.26, threshold: 1.05, vignette: 0.42, grain: 0.03, contrast: 1.08, saturation: 0.97 };
const times = (c: Tone, k: number): Tone => [c[0] * k, c[1] * k, c[2] * k];
const flat: Triple = [-Math.PI / 2, 0, 0];
/** Silueta en unidades de la mesa, tumbada a la altura `y`. */
const lying = (points: readonly (readonly [number, number])[], y: number, thick: number, bevel = 0.02, color = '#ffffff') => cut(points.map(([x, z]) => [X(x), -Z(z)] as const), thick, bevel, { at: [0, y, 0], turn: flat, color });
const twice = <T>(make: (k: -1 | 1) => T): [T, T] => [make(-1), make(1)];
const flip = (points: readonly (readonly [number, number])[], k: number) => (k < 0 ? points : points.map(([x, y]) => [380 - x, y] as const).toReversed());

/** Nogal barnizado de los costados. */
const walnut = () => surface('volcan-nogal', {
  size: 512, depth: 2, height: (u, v) => fbm(u * 60, v * 3, 3, { period: 0 }) * 0.6 + fbm(u * 9, v * 2, 4, { period: 0 }) * 0.4,
  color: (u, v, h) => { const grain = Math.abs(((fbm(u * 5, v * 1.4, 4, { period: 0, z: 3 }) * 14) % 1) - 0.5) * 2; return times(blendTone(tone('#38200f'), tone('#7c4c28'), clamp(h * 0.7 + grain * 0.4, 0, 1)), 0.9); },
  rough: () => 0.36,
});
const carpet = () => surface('volcan-moqueta', {
  size: 512, depth: 5, height: (u, v) => noise(u * 170, v * 170, 1, 170),
  color: (u, v, h) => { const d = Math.abs((u * 6) % 1 - 0.5) + Math.abs((v * 6) % 1 - 0.5); return times(d < 0.18 ? tone('#6c3820') : d < 0.24 ? tone('#8c6c3c') : tone('#1c2830'), 0.55 + h * 0.7); },
});
const basalt = () => surface('volcan-basalto', {
  size: 512, depth: 9, height: (u, v) => fbm(u * 9, v * 9, 6, { period: 9 }), color: (_, __, h) => blendTone(tone('#1c1614'), tone('#6c5448'), clamp((h - 0.3) * 1.8, 0, 1)), rough: (_, __, h) => 0.7 + h * 0.3,
});
/** Lava con costra: donde la grieta es profunda, brilla. */
const molten = () => surface('volcan-lava', {
  size: 512, depth: 5, height: (u, v) => (1 - Math.abs(fbm(u * 5, v * 5, 5, { period: 5 }) - 0.5) * 4) ** 3 * 0.8,
  color: (_, __, h) => { const k = clamp((h - 0.48) * 3.2, 0, 1); return k < 0.5 ? blendTone([0.05, 0.02, 0.02], tone('#c83808'), k * 2) : blendTone(tone('#c83808'), tone('#ffc860'), k * 2 - 1); },
});

/** Acabados de la bola. */
function finish(id: string): MeshPhysicalMaterial {
  const own = (extra: ConstructorParameters<typeof MeshPhysicalMaterial>[0]) => new MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.4, ...extra });
  switch (id) {
    case 'coco': { const wood = walnut(); return own({ map: wood.map, color: '#ffd8b0', roughness: 0.35 }); }
    case 'playa': return own({ map: surface('volcan-billar', { size: 256, height: () => 0, color: (_, v) => tone(Math.abs(v - 0.5) < 0.2 ? '#a82420' : '#ece4d0') }).map, roughness: 0.12 });
    case 'pina': return own({ map: surface('volcan-laton', { size: 256, height: (u, v) => fbm(u * 6, v * 6, 4, { period: 6 }), color: (_, __, h) => times(tone('#d8a848'), 0.75 + h * 0.5) }).map, metalness: 1, roughness: 0.2, clearcoat: 0 });
    case 'pez': return own({ map: surface('volcan-vidrio', { size: 512, height: () => 0, color: (u, v) => { const t = Math.abs(((u * 3 + fbm(u * 6, v * 6, 4, { period: 6 }) * 1.1 + v) % 1) - 0.5) * 2; return blendTone(tone('#0c3c6c'), tone('#a8dce8'), clamp((t - 0.55) * 3, 0, 1)); } }).map, roughness: 0.04 });
    case 'lava': { const { map, normalMap } = molten(); return own({ color: '#181414', normalMap, roughness: 0.4, clearcoat: 0.5, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 1.7 }); }
    case 'perla': return own({ color: '#1c2028', metalness: 0.55, roughness: 0.2, iridescence: 1, iridescenceIOR: 1.8, sheen: 0.3, sheenColor: new Color('#80a0b0') });
    case 'tiki': { const { map, normalMap } = surface('volcan-jade', { size: 512, depth: 4, height: (u, v) => Math.abs(v - 0.5) < 0.2 ? (Math.min((u * 14) % 1, 1 - ((u * 14) % 1)) + Math.abs(v - 0.5) * 2 < 0.34 ? 0 : 1) : Math.abs(Math.abs(v - 0.5) - 0.24) < 0.015 ? 0 : 1, color: (u, v, h) => times(blendTone(tone('#1c6048'), tone('#78b08c'), fbm(u * 6, v * 6, 5, { period: 6 })), h ? 1 : 0.45) }); return own({ map, normalMap, roughness: 0.22 }); }
    default: return own({ color: '#dce0e4', metalness: 1, roughness: 0.05, clearcoat: 0, envMapIntensity: 1.7 });
  }
}

/** Vieira: abanico con costillas y borde ondulado. */
function scallop(): Piece {
  const geometry = new PlaneGeometry(1, 1, 108, 12);
  const [spots, uv] = [geometry.getAttribute('position'), geometry.getAttribute('uv')];
  for (let i = 0; i < spots.count; i++) {
    const [a, t] = [(uv.getX(i) - 0.5) * 2.5, uv.getY(i)];
    const rib = Math.cos(a * 22.6);
    const r = t * (1 + rib * 0.018 * t) * (1 - Math.abs(a) * 0.09);
    spots.setXYZ(i, Math.sin(a) * r * 0.46, Math.sin(Math.min(1, t * 1.06) * Math.PI * 0.86 + 0.12) * 0.17 + rib * 0.012 * t, 0.2 - Math.cos(a) * r * 0.46);
  }
  geometry.computeVertexNormals();
  return piece(geometry, {}, true);
}
/** Pala: dos círculos unidos, de la base a la punta. */
const paddle = (base: number, tip: number, long: number, y: number, thick: number) => {
  const lean = Math.asin((base - tip) / long);
  const arc = (r: number, x: number, from: number, to: number) => Array.from({ length: 13 }, (_, i) => { const a = from + ((to - from) * i) / 12; return [x + Math.cos(a) * r, Math.sin(a) * r] as const; });
  return cut([...arc(tip, long, -Math.PI / 2 + lean, Math.PI / 2 - lean), ...arc(base, 0, Math.PI / 2 - lean, Math.PI * 1.5 + lean)], thick, 0.02, { at: [0, y, 0], turn: flat });
};

export class Machine extends StudioWorld {
  readonly bits;
  readonly balls: Mesh[];
  private readonly caps: MeshPhysicalMaterial[];
  private readonly lamps: PointLight[];
  private readonly pit: PointLight;
  private readonly magma: MeshStandardMaterial;
  private readonly glass: MeshStandardMaterial;

  constructor(skin: string) {
    super({ mood: MOODS[0]!, near: 46, far: 100, sun: [-8, 15, 7], shadow: 11, detail: 2048 });
    this.look = LOOK;
    // Tubos del techo, la barra del fondo y un letrero cálido: es lo que se ve en el cromo.
    this.surroundings = studio(dome('#2c343c', '#4c443c', '#2c1c10', 1), [[[-14, 30, -10], 5, 40, '#fff0d8', 4.5], [[16, 30, 4], 4, 40, '#e0ecff', 4], [[0, 7, 40], 50, 9, '#c8d4dc', 1.7], [[0, 9, -40], 44, 7, '#ff9c50', 2.4], [[36, 12, 10], 14, 10, '#4c90a0', 2], [[-36, 12, 14], 14, 10, '#d08040', 2]]);
    const s = this.scene;
    const std = (color: string, roughness: number, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness, vertexColors: true });
    const gloss = (color: string, roughness = 0.25) => new MeshPhysicalMaterial({ color, roughness, clearcoat: 1, clearcoatRoughness: 0.05, vertexColors: true });
    const steel = () => std('#d4d8dc', 0.24, 1);
    const wood = walnut();
    const veneer = () => fitted(new MeshPhysicalMaterial({ map: wood.map, normalMap: wood.normalMap, roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.12, vertexColors: true }), 0.28);
    const still = (geometry: Piece | PlaneGeometry | CircleGeometry, material: Material, shadow = true) => { const mesh = new Mesh(geometry, material); mesh.castShadow = shadow; mesh.receiveShadow = true; s.add(mesh); return mesh; };

    // Tablero serigrafiado y encerado: refleja lo que tiene encima.
    this.mirror = new Mirror();
    this.mirror.uniforms.wetness.value = 1;
    const board = still(new PlaneGeometry(9.5, 16).rotateX(-Math.PI / 2).translate(0, 0, -0.25), this.mirror.polish(new MeshPhysicalMaterial({ map: field(), roughness: 0.2, envMapIntensity: 0.55 }), 0.34), false);
    this.mirror.hidden.push(board);

    const chrome = [
      ...twice((k) => slab(0.62, 0.09, 17.3, 0.03, { at: [k * 4.68, 1.0, -0.2] })), slab(10, 0.34, 0.7, 0.12, { at: [0, 0.86, 8.42] }),
      ...twice((k) => rod(0.045, 0.045, 0.62, { at: [k * 4.1, 0.31, -7.1] }, 12)),
    ];
    still(join(chrome), std('#8c9094', 0.36, 1));
    // Costados, frontal y cabezal.
    const wall = new Prop(s, [{ pieces: [block(1, 1, 1)], material: veneer() }], 16);
    const dark = [slab(9.6, 0.5, 0.3, 0.02, { at: [0, 0.2, -8.35] }), slab(11.2, 7.6, 1.5, 0.08, { at: [0, 3.5, -10] })];
    still(join(dark), std('#181614', 0.55));
    this.glass = new MeshStandardMaterial({ map: backglass(), roughness: 0.12, emissive: '#ffffff', emissiveMap: backglass(), emissiveIntensity: 1 });
    still(new PlaneGeometry(10.2, 4.7).translate(0, 4.75, -9.23), this.glass, false);
    still(join([slab(10.6, 0.1, 0.12, 0.03, { at: [0, 2.34, -9.2] }), slab(10.6, 0.1, 0.12, 0.03, { at: [0, 7.16, -9.2] }), ...twice((k) => slab(0.1, 4.9, 0.12, 0.03, { at: [k * 5.2, 4.75, -9.2] }))]), steel());
    // Marcador inclinado hacia quien juega.
    still(slab(7.6, 1.5, 0.16, 0.04, { at: [0, 1.36, -8.98], turn: [-0.5, 0, 0] }), gloss('#0c0a0a', 0.2));
    // Esquinas del arco, delantal y tarjetas.
    still(join([...twice((k) => lying(flip([[2, 14], [106, 14], [106, 24], [38, 72], [10, 152], [2, 152]], k), 0.44, 0.1, 0.02, '#8c2c1c')), ...twice((k) => lying(flip([[14, 604], [120, 618], [166, 650], [14, 650]], k), 0.6, 0.08, 0.02, '#241c1a'))]), gloss('#ffffff', 0.35));
    still(join([...twice((k) => slab(1.7, 0.02, 0.62, 0.005, { at: [k * 3.45, 0.655, 7.4], color: '#d8ccac' })), ...twice((k) => slab(1.5, 0.022, 0.05, 0.005, { at: [k * 3.45, 0.657, 7.22], color: '#8c2c1c' })), ...[0, 1, 2].flatMap((i) => twice((k) => slab(1.3 - i * 0.2, 0.022, 0.03, 0.005, { at: [k * 3.45, 0.657, 7.36 + i * 0.1], color: '#4c443c' })))]), std('#ffffff', 0.7), false);

    // Cráter: cono de basalto con su lava.
    const rock = basalt();
    const cone = turned([[1.06, 0], [0.96, 0.04], [0.8, 0.13], [0.66, 0.21], [0.58, 0.2], [0.51, 0.1], [0.48, -0.05]], {}, 72);
    const spots = cone.getAttribute('position');
    for (let i = 0; i < spots.count; i++) { const [x, y, z] = [spots.getX(i), spots.getY(i), spots.getZ(i)]; const k = 1 + (fbm(x * 3 + 9, z * 3 + 9, 4, { z: y * 4 }) - 0.5) * 0.24; spots.setXYZ(i, x * k, Math.max(-0.05, y * (0.7 + fbm(x * 5 + 4, z * 5 + 4, 3) * 0.6)), z * k); }
    cone.computeVertexNormals();
    const crater = still(cone, new MeshStandardMaterial({ map: rock.map, normalMap: rock.normalMap, roughness: 0.85, vertexColors: true }));
    crater.position.set(X(CRATER.x), 0.005, Z(CRATER.y));
    const lava = molten();
    this.magma = new MeshStandardMaterial({ color: '#1c1210', normalMap: lava.normalMap, roughness: 0.6, emissive: '#ffffff', emissiveMap: lava.map, emissiveIntensity: 1 });
    still(new CircleGeometry(0.56, 40).rotateX(-Math.PI / 2).translate(X(CRATER.x), 0.03, Z(CRATER.y)), this.magma, false);

    // Setas: falda, cuerpo, aro cromado y tapa iluminada por dentro.
    this.caps = [0, 1, 2].map((i) => new MeshPhysicalMaterial({ map: cap(i), emissive: '#ffb870', emissiveMap: cap(i), emissiveIntensity: 0.3, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06 }));
    const lamp = (reach: number) => { const one = new PointLight('#ffa860', 0, reach, 1.6); s.add(one); return one; };
    this.lamps = this.caps.map(() => lamp(4.5));
    this.pit = lamp(7);
    this.pit.color.set('#ff6c28');
    this.pit.position.set(X(CRATER.x), 0.9, Z(CRATER.y));

    const additive = (geometry: Piece[]) => ({ pieces: geometry, material: new MeshBasicMaterial({ transparent: true, blending: AdditiveBlending, depthWrite: false, vertexColors: true }), tint: true, shadow: false });
    const disc = (r: number, sides = 32) => piece(new CircleGeometry(r, sides), { turn: flat }, true);
    const rubber = () => std('#e8e0d0', 0.7);
    const post = [rod(0.055, 0.055, 0.62, { at: [0, 0.31, 0] }, 12), rod(0.1, 0.1, 0.05, { at: [0, 0.6, 0] }, 6)];
    const bands = [ring(0.075, 0.045, { at: [0, 0.24, 0], turn: flat })];
    this.bits = {
      wall,
      guide: new Prop(s, [{ pieces: [block(1, 1, 1)], material: steel() }], 24),
      post: new Prop(s, [{ pieces: post, material: steel() }, { pieces: bands, material: rubber() }], 24),
      mask: new Prop(s, [
        { pieces: [turned([[0, 0.07], [0.66, 0.07], [0.7, 0.1], [0.66, 0.14], [0.5, 0.17], [0.46, 0.2], [0.46, 0.55]])], material: gloss('#e0d4b8') },
        { pieces: [ring(0.6, 0.05, { at: [0, 0.4, 0], turn: flat }), ...[0, 1, 2, 3].map((i) => strut([Math.cos(i * 1.571) * 0.6, 0.4, Math.sin(i * 1.571) * 0.6], [Math.cos(i * 1.571) * 0.5, 0.66, Math.sin(i * 1.571) * 0.5], 0.03))], material: steel() },
      ], 3),
      wire: new Prop(s, [{ pieces: [...twice((k) => orb(0.045, { at: [0, 0.03, k * 0.3] }, 10)), ring(0.3, 0.022, { at: [0, 0, 0], turn: [0, Math.PI / 2, 0], scale: [1, 0.35, 1] }, Math.PI)], material: steel() }], 3),
      totem: new Prop(s, [
        { pieces: [slab(0.1, 0.74, 0.72, 0.02, { at: [0, 0.37, 0] })], material: gloss('#e0d4b8') },
        { pieces: [piece(new PlaneGeometry(0.68, 0.7), { at: [0.053, 0.37, 0], turn: [0, Math.PI / 2, 0] }, true)], material: new MeshPhysicalMaterial({ map: target(), roughness: 0.3, clearcoat: 1, vertexColors: true }) },
      ], 4),
      band: new Prop(s, [{ pieces: [slab(1, 0.12, 0.12, 0.05, { at: [0, 0.3, 0] })], material: std('#ffffff', 0.7), tint: true }], 8),
      flipper: new Prop(s, [
        { pieces: [paddle(0.27, 0.17, 1.72, 0.25, 0.26)], material: std('#a82c18', 0.6) },
        { pieces: [paddle(0.2, 0.11, 1.72, 0.34, 0.24)], material: gloss('#ece4d0') },
        { pieces: [rod(0.09, 0.09, 0.05, { at: [0, 0.48, 0] }, 20), rod(0.04, 0.04, 0.09, { at: [0, 0.48, 0] }, 6)], material: steel() },
      ], 2),
      shell: new Prop(s, [{ pieces: [scallop()], material: new MeshPhysicalMaterial({ color: '#f0d4c0', roughness: 0.24, clearcoat: 0.8, iridescence: 0.7, iridescenceIOR: 1.5, side: DoubleSide, vertexColors: true }) }], 10),
      segment: new Prop(s, [{ pieces: [slab(0.36, 0.075, 0.02, 0.02)], material: new MeshBasicMaterial({ vertexColors: true }), tint: true, shadow: false }], 56),
      disc: new Prop(s, [additive([disc(1)])], 24), arrow: new Prop(s, [additive([piece(new CircleGeometry(1, 3), { turn: [-Math.PI / 2, 0, Math.PI / 2] }, true)])], 8),
      halo: new Prop(s, [{ pieces: [piece(new PlaneGeometry(2, 2), { turn: flat }, true)], material: halo(), tint: true, shadow: false }], 40),
    };
    this.caps.forEach((material, i) => {
      const [x, y] = [[122, 236], [258, 236], [190, 306]][i]!;
      still(piece(new CircleGeometry(0.66, 48), { at: [X(x!), 0.745, Z(y!)], turn: flat }, true), material, false);
      still(turned([[0.68, 0.6], [0.71, 0.62], [0.71, 0.7], [0.66, 0.745]], { at: [X(x!), 0, Z(y!)] }, 48), gloss('#d8c8a4'));
      this.lamps[i]!.position.set(X(x!), 1.1, Z(y!));
    });
    // Plásticos de los rebotadores: el dibujo se mide en la propia mesa.
    twice((k) => {
      const plate = lying(flip([[80, 404], [87, 404], [127, 486], [122, 490], [80, 466]], k), 0.64, 0.05, 0.01);
      const [at, uv] = [plate.getAttribute('position'), plate.getAttribute('uv')];
      for (let i = 0; i < at.count; i++) uv.setXY(i, ((at.getX(i) * -k - (81 - 190) / 40) * 40) / 44, 1 - (at.getZ(i) - Z(406)) / 2.05);
      return still(plate, new MeshPhysicalMaterial({ map: plastic(), roughness: 0.15, clearcoat: 1, transparent: true, opacity: 0.94 }));
    });

    // La sala: moqueta, pared y las dos mesas vecinas.
    const rug = carpet();
    const ground = new PlaneGeometry(80, 60).rotateX(-Math.PI / 2);
    const uv = ground.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 12, uv.getY(i) * 9);
    still(ground.translate(0, -8, 0), new MeshStandardMaterial({ map: rug.map, normalMap: rug.normalMap, roughness: 1 }), false);
    still(block(80, 24, 0.4, { at: [0, 4, -14] }), std('#2c201c', 0.8), false);
    const room = s.children.length;
    twice((k) => {
      still(new PlaneGeometry(9.2, 16).rotateX(-Math.PI / 2).translate(k * 12.4, 0.2, -0.4), new MeshStandardMaterial({ map: field(), color: k < 0 ? '#80a078' : '#a88098', roughness: 0.15, emissiveMap: field(), emissive: k < 0 ? '#406048' : '#604058', emissiveIntensity: 0.4 }), false);
      const box = join([...twice((side) => slab(0.5, 2.6, 17, 0.05, { at: [k * 12.4 + side * 4.8, -0.1, -0.2] })), slab(9.4, 0.4, 0.8, 0.1, { at: [k * 12.4, 0.8, 8.2] }), slab(10.6, 7, 1.5, 0.08, { at: [k * 12.4, 3.4, -10] })]);
      still(box, gloss(k < 0 ? '#1c2c28' : '#2c1c24', 0.4));
      const spots = [[122, 236], [258, 236], [190, 306]] as const;
      still(join(spots.map(([x, y]) => rod(0.66, 0.6, 0.6, { at: [k * 12.4 + X(x) * 0.97, 0.5, Z(y) - 0.15] }, 32))), std('#a89878', 0.4));
      still(join(spots.map(([x, y]) => piece(new CircleGeometry(0.66, 40), { at: [k * 12.4 + X(x) * 0.97, 0.81, Z(y) - 0.15], turn: flat }, true))), new MeshStandardMaterial({ map: cap(k < 0 ? 0 : 1), emissive: '#ffffff', emissiveMap: cap(k < 0 ? 0 : 1), emissiveIntensity: 0.5, roughness: 0.3 }), false);
      return still(new PlaneGeometry(9.6, 4.6).translate(k * 12.4, 4.7, -9.2), new MeshStandardMaterial({ map: backglass(), color: k < 0 ? '#80b090' : '#b080a0', emissive: k < 0 ? '#507858' : '#785070', emissiveMap: backglass(), emissiveIntensity: 0.8 }), false);
    });

    // El tablero solo refleja lo que tiene encima, no la sala.
    this.mirror.hidden.push(...s.children.slice(room));
    const material = finish(skin);
    this.balls = Array.from({ length: 6 }, () => { const mesh = still(new SphereGeometry(1, 40, 28), material); mesh.visible = false; return mesh; });
  }

  /** `glow` son los golpes de cada seta; `fire`, de 0 (dormido) a 1 (en erupción). */
  shine(glow: readonly number[], fire: number, time: number) {
    this.caps.forEach((material, i) => { material.emissiveIntensity = 0.32 + fire * 0.25 + glow[i]! * 1.9; this.lamps[i]!.intensity = 1.4 + fire * 2 + glow[i]! * 16; });
    const breath = 0.85 + Math.sin(time * 2.4) * 0.15;
    this.magma.emissiveIntensity = (0.55 + fire * 2.4) * breath;
    this.magma.emissiveMap!.offset.set(time * 0.008, time * 0.012);
    this.pit.intensity = (1.5 + fire * 20) * breath;
    this.glass.emissiveIntensity = 0.95 + fire * 0.6 * breath;
  }
  begin() { for (const b of Object.values(this.bits)) b.begin(); }
  flush() { for (const b of Object.values(this.bits)) b.flush(); }
}
/** Lo que sube la bola al pasar por el borde del cráter. */
export const climb = (x: number, y: number) => 0.2 * Math.exp(-(((Math.hypot(x - CRATER.x, y - CRATER.y) / 40 - 0.68) / 0.17) ** 2));
