import { AdditiveBlending, Color, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, PointLight } from 'three';
import type { Material } from 'three';
import { clamp } from '@/game-kit/math';
import type { Mood } from '@/game-kit/three';
import { blendTone, block, cut, dome, fbm, join, Mirror, noise, orb, piece, pill, print, Prop, ridge, ring, rod, slab, studio, StudioWorld, surface, tone, turned } from '@/game-kit/studio';
import type { Look, Piece } from '@/game-kit/studio';

export const MOODS: readonly Mood[] = [
  { sky: '#0b090e', above: '#b9b0cc', below: '#2a2228', sun: '#ffe6cc', ambient: 1.25, power: 3.6 },
  { sky: '#070c10', above: '#a8c4d0', below: '#1e2a2c', sun: '#e4f0ff', ambient: 1.25, power: 3.6 },
  { sky: '#080d0a', above: '#b8c8b4', below: '#22281e', sun: '#fff0d4', ambient: 1.25, power: 3.6 },
  { sky: '#0f090a', above: '#d0b8b4', below: '#2c2020', sun: '#ffdcc0', ambient: 1.25, power: 3.6 },
  { sky: '#090c12', above: '#c0d0e4', below: '#22262e', sun: '#eaf2ff', ambient: 1.25, power: 3.6 },
  { sky: '#0f0b06', above: '#dcc8a4', below: '#30261a', sun: '#ffe0b0', ambient: 1.25, power: 3.6 },
];
/** Piedra de la mesa y mineral de cada sala. */
export const HALL = [
  { tile: ['#736a7a', '#5e5668'], rim: '#2a262d', deco: '#6d4a8c' }, { tile: ['#587078', '#495e66'], rim: '#1f2a2e', deco: '#b86a5c' }, { tile: ['#64745f', '#536150'], rim: '#242b25', deco: '#3f8a62' },
  { tile: ['#856764', '#705553'], rim: '#2f2324', deco: '#b57a38' }, { tile: ['#76808a', '#636c76'], rim: '#2a2f36', deco: '#9ab8c8' }, { tile: ['#8c795e', '#766550'], rim: '#332a1e', deco: '#2f8580' },
] as const;
const LOOK: Look = { exposure: 1.25, bloom: 0.32, threshold: 0.95, vignette: 0.5, grain: 0.035, contrast: 1.07, saturation: 1 };

/** Mármol oscuro pulido: vetas claras muy finas. */
const marble = () => {
  const vein = (u: number, v: number) => clamp((ridge(u * 5 + fbm(u * 6, v * 6, 3) * 1.4, v * 5, 4) - 0.72) * 5, 0, 1);
  const made = surface('prismalia-marmol', {
    size: 1024, depth: 0.4, height: (u, v) => fbm(u * 6, v * 6, 4),
    color: (u, v, h) => blendTone(blendTone([0.62, 0.62, 0.64], [1, 1, 1], h), tone('#f4ead8'), vein(u, v) * 0.75).map((c) => c * (0.7 + vein(u, v) * 0.7)) as [number, number, number],
    rough: (u, v) => 0.16 + fbm(u * 9, v * 9, 4, { z: 3 }) * 0.22,
  });
  for (const map of [made.map, made.normalMap, made.roughnessMap]) {
    map?.repeat.set(1 / 8, 1 / 8);
    // El empalme cae en el borde de la mesa, no en el centro.
    map?.offset.set(0.5, 0.5);
  }
  return made;
};
const brushed = () => surface('prismalia-laton', { size: 256, depth: 1.2, height: (u, v) => fbm(u * 4, v * 90, 3), rough: (u, v) => 0.75 + fbm(u * 8, v * 60, 3) * 0.6 });

/** Prisma mineral con punta tallada. */
const shard = (r: number, h: number, x: number, z: number, lean: number, spin: number): Piece => {
  const body = join([rod(r * 0.92, r, h, { at: [0, h / 2, 0] }, 6), rod(r * 0.06, r * 0.92, h * 0.32, { at: [0, h * 1.16, 0] }, 6)]);
  body.computeVertexNormals();
  return piece(body, { at: [x, -0.05, z], turn: [Math.cos(spin) * lean, spin, -Math.sin(spin) * lean] });
};
/** Cristal tallado: corona, cintura y culata, con caras planas. */
const jewel = (): Piece => {
  const body = turned([[0, 0.16], [0.27, 0.5], [0.29, 0.56], [0.19, 0.76], [0, 0.79]], {}, 8);
  body.computeVertexNormals();
  return piece(body);
};
const glowPrint = () => print('prismalia-haz', 64, 64, (ctx) => {
  const fade = ctx.createLinearGradient(0, 0, 64, 0);
  for (const [at, power] of [[0, 0], [0.3, 0.06], [0.44, 0.3], [0.5, 0.75], [0.56, 0.3], [0.7, 0.06], [1, 0]] as const) fade.addColorStop(at, `rgb(255 255 255 / ${power})`);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 64, 64);
});
const spotPrint = () => print('prismalia-halo', 128, 128, (ctx) => {
  const fade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [at, power] of [[0, 1], [0.2, 0.55], [0.5, 0.14], [1, 0]] as const) fade.addColorStop(at, `rgb(255 255 255 / ${power})`);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 128, 128);
});
const flat = (w: number, h: number, y: number): Piece => piece(new PlaneGeometry(w, h), { at: [0, y, 0], turn: [-Math.PI / 2, 0, 0] }, true);

/** Metal y llama de cada farol. */
const METAL: Record<string, readonly [string, number]> = {
  farolero: ['#2c2a2a', 0.5], marinero: ['#b8894a', 0.25], jardin: ['#5c7a68', 0.7], cristalero: ['#8a5a44', 0.35], polar: ['#c4ccd2', 0.2], mago: ['#3a3d58', 0.3], faraon: ['#d0a040', 0.16], eclipse: ['#17161a', 0.35],
};
/** El farol que acompaña a la mesa y la luciérnaga que sale de él. */
export class Lantern {
  readonly group = new Group();
  readonly spark = new Group();
  private readonly lamp;
  private readonly flame;
  constructor(skin: string, glow: string) {
    const [color, roughness] = METAL[skin] ?? METAL.farolero!;
    const metal = new MeshStandardMaterial({ color, roughness, metalness: 0.92, vertexColors: true });
    const bars = Array.from({ length: 6 }, (_, i) => rod(0.016, 0.016, 0.78, { at: [Math.sin(i * 1.047) * 0.335, 0.62, Math.cos(i * 1.047) * 0.335] }, 8));
    const parts: [Piece[], Material, boolean][] = [
      [[turned([[0, 0], [0.42, 0], [0.44, 0.04], [0.42, 0.1], [0.34, 0.16], [0.36, 0.22], [0, 0.22]], {}, 40), ...bars, ring(0.335, 0.018, { at: [0, 0.62, 0], turn: [Math.PI / 2, 0, 0] }), turned([[0.38, 0.99], [0.4, 1.03], [0.3, 1.14], [0.14, 1.26], [0.12, 1.36], [0.17, 1.38], [0.1, 1.44], [0, 1.46]], {}, 40), ring(0.2, 0.018, { at: [0, 1.6, 0] }), rod(0.05, 0.05, 0.12, { at: [0, 0.28, 0] })], metal, true],
      [[turned([[0.29, 0.22], [0.31, 0.6], [0.28, 1]], {}, 40)], new MeshPhysicalMaterial({ color: '#f2efe6', transparent: true, opacity: 0.16, roughness: 0.05, clearcoat: 1, side: 2, depthWrite: false, vertexColors: true }), false],
    ];
    for (const [pieces, material, shadow] of parts) {
      const mesh = new Mesh(join(pieces), material);
      mesh.castShadow = mesh.receiveShadow = shadow;
      this.group.add(mesh);
    }
    const hot = new Color(glow).lerp(new Color('#ffb060'), 0.35);
    this.flame = new Mesh(turned([[0, 0.33], [0.055, 0.4], [0.05, 0.47], [0.018, 0.58], [0, 0.64]], {}, 16), new MeshBasicMaterial({ color: hot.clone().multiplyScalar(5) }));
    this.lamp = new PointLight(hot, 7, 9, 1.8);
    this.lamp.position.set(0, 0.7, 0);
    this.group.add(this.flame, this.lamp);
    const halo = new Mesh(new PlaneGeometry(0.62, 0.62), new MeshBasicMaterial({ map: spotPrint(), color: hot.clone().multiplyScalar(1.6), transparent: true, blending: AdditiveBlending, depthWrite: false }));
    const body = new Mesh(orb(0.032), new MeshBasicMaterial({ color: hot.clone().multiplyScalar(7) }));
    halo.rotation.x = -0.95;
    this.spark.add(halo, body);
  }
  burn(time: number) {
    const flick = 1 + Math.sin(time * 11) * 0.05 + Math.sin(time * 23.7) * 0.04;
    this.flame.scale.set(1, flick, 1);
    this.lamp.intensity = 7 * flick;
    this.spark.scale.setScalar(0.85 + Math.sin(time * 5) * 0.15);
  }
}

export class Hall extends StudioWorld {
  readonly bits;
  /** Cristales encendidos: cada uno alumbra la mesa de verdad. */
  readonly lamps = Array.from({ length: 5 }, () => new PointLight('#ffffff', 0, 4.5, 1.9));
  override readonly mirror = new Mirror();
  constructor() {
    super({ mood: MOODS[0]!, near: 30, far: 60, sun: [-6, 13, 3], shadow: 8, detail: 2048 });
    const { scene: s, mirror } = this;
    this.look = LOOK;
    mirror.uniforms.wetness.value = 1;
    this.surroundings = studio(dome('#1c1d22', '#2b2826', '#0a0909', 0.8), [[[-40, 60, 10], 30, 22, '#ffe4c4', 5], [[50, 40, -40], 12, 44, '#bcd0e4', 2.4], [[10, 26, 80], 60, 8, '#ffd9ac', 1.6], [[-70, 10, -30], 8, 50, '#e8ddd0', 1.4]]);
    s.add(...this.lamps);
    const [rock, brush] = [marble(), brushed()];
    const brass = new MeshStandardMaterial({ color: '#b98d4c', roughness: 0.34, roughnessMap: brush.roughnessMap, normalMap: brush.normalMap, metalness: 1, vertexColors: true });
    const steel = new MeshStandardMaterial({ color: '#a9adb2', roughness: 0.3, roughnessMap: brush.roughnessMap, metalness: 1, vertexColors: true });
    const black = new MeshStandardMaterial({ color: '#141416', roughness: 0.48, metalness: 0.6, vertexColors: true });
    const silver = new MeshPhysicalMaterial({ color: '#dfe8ee', roughness: 0.08, metalness: 0.72, envMapIntensity: 2.6, emissive: '#8fa3b0', emissiveIntensity: 0.16, vertexColors: true });
    const stone = (polish: number) => mirror.polish(new MeshPhysicalMaterial({ map: rock.map, roughnessMap: rock.roughnessMap, roughness: 1, clearcoat: 0.7, clearcoatRoughness: 0.12, vertexColors: true }), polish);
    /** Luz pura: por encima del blanco, para que resplandezca. */
    const lit = (power: number, extra = {}) => new MeshBasicMaterial({ color: new Color(power, power, power), vertexColors: true, ...extra });
    const add = (power: number, map = spotPrint()) => lit(power, { map, transparent: true, blending: AdditiveBlending, depthWrite: false });
    const count = s.children.length;
    const floor = {
      base: new Prop(s, [{ pieces: [piece(new PlaneGeometry(90, 90), { turn: [-Math.PI / 2, 0, 0] })], material: new MeshStandardMaterial({ color: '#17161a', roughness: 0.8, vertexColors: true }) }]),
      table: new Prop(s, [{ tint: true, pieces: [slab(1, 0.6, 1, 0.03)], material: new MeshPhysicalMaterial({ map: rock.map, roughness: 0.3, clearcoat: 0.6, vertexColors: true }) }], 1),
      inlay: new Prop(s, [{ pieces: [slab(1, 0.1, 1, 0.01)], material: brass }], 2),
      tile: new Prop(s, [{ tint: true, pieces: [slab(0.965, 0.16, 0.965, 0.012, { at: [0, -0.08, 0] })], material: stone(0.4) }], 70),
    };
    // La mesa no se refleja en sí misma.
    mirror.hidden.push(...s.children.slice(count));
    const pivot = [turned([[0, 0], [0.4, 0], [0.41, 0.02], [0.4, 0.05], [0.33, 0.06], [0, 0.06]], {}, 48)];
    const notches = Array.from({ length: 24 }, (_, i) => block(0.008, 0.004, i % 6 ? 0.03 : 0.06, { at: [Math.sin(i * 0.2618) * 0.365, 0.055, Math.cos(i * 0.2618) * 0.365], turn: [0, i * 0.2618, 0] }));
    const frame = (thick: number): Piece[] => [...[0.16, 0.76].map((y) => slab(0.98, 0.055, thick, 0.014, { at: [0, y, 0] })), ...[-1, 1].flatMap((k) => [slab(0.055, 0.65, thick, 0.014, { at: [k * 0.463, 0.46, 0] }), rod(0.034, 0.034, 0.06, { at: [k * 0.463, 0.81, 0] }), orb(0.042, { at: [k * 0.463, 0.86, 0] }, 14)]), rod(0.05, 0.075, 0.12, { at: [0, 0.1, 0] })];
    const hexagon = (r: number, h: number, y: number) => rod(r, r, h, { at: [0, y, 0] }, 6);
    this.bits = {
      ...floor,
      mirror: new Prop(s, [{ pieces: pivot, material: black }, { pieces: notches, material: brass, shadow: false }, { pieces: frame(0.085), material: brass }, { pieces: [block(0.87, 0.55, 0.03, { at: [0, 0.46, 0] })], material: silver }], 14),
      split: new Prop(s, [
        { pieces: pivot, material: black }, { pieces: notches, material: steel, shadow: false }, { pieces: frame(0.07), material: steel },
        { pieces: [-0.36, -0.216, -0.072, 0.072, 0.216, 0.36].map((x) => block(0.07, 0.55, 0.03, { at: [x, 0.46, 0] })), material: silver },
        { shadow: false, pieces: [block(0.87, 0.55, 0.012, { at: [0, 0.46, 0] })], material: new MeshPhysicalMaterial({ color: '#c9d8e2', transparent: true, opacity: 0.22, roughness: 0.02, clearcoat: 1, depthWrite: false, vertexColors: true }) },
      ], 8),
      lamp: new Prop(s, [
        { pieces: [turned([[0, 0], [0.38, 0], [0.39, 0.03], [0.36, 0.08], [0.12, 0.1], [0.1, 0.24], [0, 0.24]], {}, 40), ...[-0.3, -0.24, -0.18, -0.12].map((z) => rod(0.265, 0.265, 0.03, { at: [0, 0.45, z], turn: [Math.PI / 2, 0, 0] }, 40))], material: black },
        { pieces: [rod(0.225, 0.225, 0.62, { at: [0, 0.45, -0.02], turn: [Math.PI / 2, 0, 0] }, 40), ring(0.215, 0.03, { at: [0, 0.45, 0.3] }), ring(0.1, 0.016, { at: [0, 0.45, 0.36] }), rod(0.13, 0.2, 0.08, { at: [0, 0.45, 0.32], turn: [Math.PI / 2, 0, 0] }, 40), rod(0.05, 0.05, 0.05, { at: [0, 0.69, -0.02] })], material: brass },
      ], 5),
      bulb: new Prop(s, [{ tint: true, shadow: false, pieces: [rod(0.085, 0.085, 0.02, { at: [0, 0.45, 0.365], turn: [Math.PI / 2, 0, 0] }, 24), ring(0.268, 0.013, { at: [0, 0.45, 0.06] }), orb(0.036, { at: [0, 0.72, -0.02] }, 14)], material: lit(2.6) }], 5),
      stand: new Prop(s, [{ pieces: [turned([[0, 0], [0.36, 0], [0.37, 0.03], [0.33, 0.07], [0.14, 0.09], [0.1, 0.13], [0.13, 0.17], [0, 0.17]], {}, 40), ...[0, 1, 2, 3].map((i) => pill(0.016, 0.3, { at: [Math.sin(i * 1.571) * 0.2, 0.33, Math.cos(i * 1.571) * 0.2], turn: [Math.cos(i * 1.571) * 0.55, 0, -Math.sin(i * 1.571) * 0.55] }))], material: brass }], 10),
      gem: new Prop(s, [{ tint: true, pieces: [jewel()], material: new MeshPhysicalMaterial({ roughness: 0.05, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.6, transparent: true, opacity: 0.9, vertexColors: true, flatShading: true }) }], 10),
      shine: new Prop(s, [
        { tint: true, shadow: false, pieces: [jewel()], material: lit(0.85) },
        { shadow: false, pieces: [piece(jewel(), { at: [0, -0.006, 0], scale: 1.012 })], material: new MeshPhysicalMaterial({ color: '#101010', transparent: true, opacity: 0.42, roughness: 0.03, clearcoat: 1, envMapIntensity: 3, flatShading: true, blending: AdditiveBlending, depthWrite: false, vertexColors: true }) },
      ], 10),
      dot: new Prop(s, [{ tint: true, shadow: false, pieces: [orb(0.052, {}, 16)], material: lit(1.25) }], 40),
      dotRim: new Prop(s, [{ pieces: [ring(0.062, 0.015, { turn: [Math.PI / 2, 0, 0] })], material: brass, shadow: false }], 40),
      cage: new Prop(s, [{ pieces: [slab(0.8, 0.07, 0.8, 0.02, { at: [0, 0.035, 0] }), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => rod(0.025, 0.025, 0.72, { at: [a * 0.34, 0.42, b * 0.34] }, 12))), ...[0, 1, 2, 3].map((i) => slab(0.74, 0.05, 0.05, 0.012, { at: [Math.sin(i * 1.571) * 0.34, 0.78, Math.cos(i * 1.571) * 0.34], turn: [0, i * 1.571, 0] }))], material: brass }], 6),
      glass: new Prop(s, [{ tint: true, shadow: false, pieces: [slab(0.6, 0.64, 0.6, 0.02, { at: [0, 0.4, 0] })], material: new MeshPhysicalMaterial({ transparent: true, opacity: 0.5, roughness: 0.03, clearcoat: 1, envMapIntensity: 2, emissive: '#ffffff', emissiveIntensity: 0.02, depthWrite: false, vertexColors: true }) }], 6),
      gate: new Prop(s, [{ pieces: [hexagon(0.45, 0.09, 0.045)], material: black }, { pieces: [ring(0.36, 0.03, { at: [0, 0.1, 0], turn: [Math.PI / 2, 0, 0] }), ring(0.2, 0.02, { at: [0, 0.1, 0], turn: [Math.PI / 2, 0, 0] }), ...[0, 1, 2, 3, 4, 5].map((i) => rod(0.022, 0.022, 0.03, { at: [Math.sin(i * 1.047 + 0.52) * 0.4, 0.1, Math.cos(i * 1.047 + 0.52) * 0.4] }, 6))], material: brass }], 5),
      swirl: new Prop(s, [{ tint: true, shadow: false, pieces: [ring(0.29, 0.016, { at: [0, 0.45, 0] }), ring(0.24, 0.012, { at: [0, 0.45, 0], turn: [0, Math.PI / 2, 0] }), ring(0.19, 0.01, { at: [0, 0.45, 0], turn: [Math.PI / 2, 0, 0] })], material: lit(1.9) }], 6),
      beam: new Prop(s, [{ tint: true, shadow: false, pieces: [rod(0.017, 0.017, 1, { turn: [Math.PI / 2, 0, 0] }, 8)], material: lit(3.4) }], 260),
      aura: new Prop(s, [{ tint: true, shadow: false, pieces: [flat(0.72, 1, 0)], material: add(0.62, glowPrint()) }], 260),
      wash: new Prop(s, [{ tint: true, shadow: false, pieces: [flat(1.5, 1, 0)], material: add(0.2, glowPrint()) }], 260),
      glow: new Prop(s, [{ tint: true, shadow: false, pieces: [piece(new PlaneGeometry(2, 2), { turn: [-0.95, 0, 0] }, true)], material: add(0.55) }], 40),
      ring: new Prop(s, [{ tint: true, shadow: false, pieces: [ring(0.45, 0.014, { turn: [Math.PI / 2, 0, 0] })], material: lit(1.5) }], 4),
      shard: new Prop(s, [{ tint: true, pieces: [shard(0.2, 1.05, 0, 0, 0.05, 0.4), shard(0.14, 0.72, 0.24, 0.06, 0.34, 1.3), shard(0.15, 0.6, -0.2, 0.12, 0.38, 4.9), shard(0.1, 0.46, 0.05, 0.26, 0.5, 0.2), shard(0.11, 0.5, -0.06, -0.24, 0.42, 3.1), shard(0.08, 0.3, 0.32, -0.16, 0.6, 2.1), shard(0.07, 0.26, -0.34, -0.08, 0.66, 4.3)], material: new MeshPhysicalMaterial({ roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.7, flatShading: true, vertexColors: true }) }], 34),
      post: new Prop(s, [{ pieces: [turned([[0, 0], [0.2, 0], [0.2, 0.05], [0.1, 0.1], [0.08, 0.3], [0.13, 0.36], [0.13, 0.4], [0.05, 0.46], [0, 0.48]], {}, 28)], material: brass }], 4),
      claw: new Prop(s, [{ pieces: [cut([[-0.3, 0], [0.3, 0], [0.22, 0.12], [-0.22, 0.12]], 0.3, 0.02)], material: black }], 4),
    };
  }
  /** La niebla empieza detrás de la mesa, esté lejos o cerca la cámara. */
  depth() {
    const far = this.camera.position.length();
    Object.assign(this.fog, { near: far + 4, far: far + 26 });
  }
  /** Reparte las luces entre los cristales encendidos. */
  shineOn(list: readonly { x: number; z: number; color: string }[], power: number) {
    this.lamps.forEach((lamp, i) => {
      const at = list[i];
      lamp.intensity = at ? 3.2 * power : 0;
      if (!at) return;
      lamp.position.set(at.x, 0.95, at.z);
      lamp.color.set(at.color);
    });
  }
  begin() { for (const b of Object.values(this.bits)) b.begin(); }
  flush() { for (const b of Object.values(this.bits)) b.flush(); }
}
/** Motas de polvo: siempre las mismas, a la deriva. */
export const mote = (i: number, time: number, reach: number) => ({ x: (noise(i, 1.5) - 0.5) * reach * 2 + Math.sin(time * 0.2 + i) * 0.4, y: 0.4 + ((noise(i, 5.5) * 3 + time * 0.05) % 3), z: (noise(i, 9.5) - 0.5) * reach * 2 });
