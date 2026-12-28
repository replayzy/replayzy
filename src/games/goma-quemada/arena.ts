import { BufferAttribute, BufferGeometry, Color, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, SpotLight } from 'three';
import type { Material } from 'three';
import { between, createRng, TAU } from '@/game-kit/math';
import { block, dome, fbm, Haze, Mirror, noise, orb, piece, pill, print, Prop, Rain, ridge, rod, slab, spike, stone, strut, studio, StudioWorld, surface, turned } from '@/game-kit/studio';
import { FACE, glow, lying, makeCity, matte, sheet, smooth, softDisc, steel } from '@/game-kit/studio/city';
import { asphalt, boulders, broadTree, butte, cottage, foliage, palmTree, pineTree, rockSkin, saguaro, soil, tuft, waves, wood } from '@/game-kit/studio/nature';
import { Sky } from '@/game-kit/studio/sky';
import { face, M } from './cars';
import type { Look, Track } from './tracks';

/** Altura del asfalto. */
const ROAD = 0.04;
const INK = '#17181a';

const letters = (name: string, words: string, back: string, ink: string, width = 1024) => print(name, width, 128, (ctx) => {
  ctx.fillStyle = back;
  ctx.fillRect(0, 0, width, 128);
  ctx.fillStyle = ink;
  ctx.font = `700 92px ${FACE}, Arial Narrow, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.letterSpacing = '10px';
  ctx.fillText(words, width / 2, 68);
}, `700 92px ${FACE}`);
const chequer = () => print('cuadros', 256, 64, (ctx) => {
  for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) {
    ctx.fillStyle = (i + j) % 2 ? '#d9d6cc' : '#1b1c1e';
    ctx.fillRect(i * 16, j * 16, 16, 16);
  }
});
const chevron = () => print('curva', 128, 128, (ctx) => {
  ctx.fillStyle = '#e6e2d6';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#a3281e';
  for (const x of [0, 58]) {
    ctx.beginPath();
    for (const [px, py] of [[8, 8], [38, 8], [70, 64], [38, 120], [8, 120], [40, 64]] as const) ctx.lineTo(px + x, py);
    ctx.fill();
  }
});
const boostArrows = () => print('turbo-suelo', 128, 256, (ctx) => {
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 17;
  for (const y of [84, 146, 208]) {
    ctx.beginPath();
    ctx.moveTo(16, y + 28);
    ctx.lineTo(64, y - 22);
    ctx.lineTo(112, y + 28);
    ctx.stroke();
  }
});
const magma = () => surface('magma', {
  size: 512, depth: 9, height: (u, v) => 1 - ridge(u * 7, v * 7, 4) * 0.8,
  color: (u, v) => {
    const vein = smooth(0.68, 0.84, ridge(u * 5, v * 5, 3)) * smooth(0.52, 0.72, noise(u * 4, v * 4, 4, 4));
    return [vein, vein * vein * 0.42, vein ** 4 * 0.1];
  },
});

/** Tiras de asfalto, pianos y líneas: una malla con filas a lo largo de la pista. */
function strip(rows: readonly (readonly { x: number; y: number; z: number; u: number; v: number; tint: Color }[])[], material: Material) {
  const [spots, uv, tints, index]: number[][] = [[], [], [], []];
  const cols = rows[0]!.length;
  rows.forEach((row, r) => row.forEach(({ x, y, z, u, v, tint }, c) => {
    spots!.push(x, y, z);
    uv!.push(u, v);
    tints!.push(tint.r, tint.g, tint.b);
    const i = r * cols + c;
    if (r < rows.length - 1 && c < cols - 1) index!.push(i, i + 1, i + cols, i + 1, i + cols + 1, i + cols);
  }));
  const geometry = new BufferGeometry();
  for (const [name, list, size] of [['position', spots, 3], ['uv', uv, 2], ['color', tints, 3]] as const) geometry.setAttribute(name, new BufferAttribute(new Float32Array(list!), size));
  geometry.setIndex(index!);
  geometry.computeVertexNormals();
  // Todo mira hacia arriba, vaya la tira en el sentido que vaya.
  if (geometry.getAttribute('normal').getY(cols) < 0) {
    geometry.setIndex(index!.toReversed());
    geometry.computeVertexNormals();
  }
  const mesh = new Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}
const painted = (order: number, roughness = 0.65) => new MeshStandardMaterial({ roughness, vertexColors: true, side: 2, polygonOffset: true, polygonOffsetFactor: -order, polygonOffsetUnits: -order });

/** Relieve del terreno a `d` metros de la zona llana. */
function relief(prop: Look['prop'], x: number, z: number, d: number) {
  const rough = fbm(x * 0.02 + 40, z * 0.02 + 40, 4) - 0.42;
  const near = (noise(x * 0.3 + 90, z * 0.3 + 90) - 0.5) * 0.22 * smooth(0, 5, d);
  switch (prop) {
    case 'tower': case 'house': return 0;
    case 'palm': return near + rough * 7 * smooth(4, 40, d);
    case 'cactus': return near + rough * 14 * smooth(3, 50, d) + smooth(40, 120, d) * 6;
    case 'pine': return near + rough * 22 * smooth(3, 45, d) + smooth(20, 120, d) * 26;
    case 'lava': return near + ridge(x * 0.018 + 9, z * 0.018 + 9, 4) * 20 * smooth(4, 45, d) + smooth(40, 120, d) * 20;
    default: return near + rough * 12 * smooth(3, 45, d) + smooth(25, 120, d) * 13;
  }
}

/** El circuito: asfalto, pianos, escapatorias, decorado, gradas y tiempo atmosférico. */
export class Arena extends StudioWorld {
  readonly items;
  /** De 0 (día) a 1 (noche). */
  readonly night: number;
  readonly rainfall: number;
  override readonly mirror = new Mirror();
  override readonly haze = new Haze();
  private readonly rain: Rain;
  private readonly heaven = new Sky(350);
  private readonly air: Look['air'];
  private readonly lamps: { x: number; z: number }[] = [];
  private readonly beams: SpotLight[] = [];
  private readonly start: MeshBasicMaterial[] = [];
  /** Vecino más cercano de la pista, en metros. */
  private readonly away: (x: number, z: number) => number;

  constructor(track: Track) {
    const { look, line, width } = track;
    super({ mood: look.mood, near: 70, far: 330, sun: [-10, 8 + look.air.high * 18, -22], shadow: 30, detail: 2048 });
    const { scene, mirror, haze } = this;
    this.air = look.air;
    this.night = look.air.night;
    this.rainfall = look.rain;
    this.camera.far = 420;
    this.look = this.night > 0.5
      ? { exposure: look.light, bloom: 0.42, threshold: 1, vignette: 0.4, grain: 0.045, contrast: 1.08, saturation: 0.96, shades: look.prop === 'lava' ? '#e8dcdc' : '#d3dff5', lights: '#fff1de' }
      : { exposure: look.light, bloom: 0.18, threshold: 1, vignette: 0.32, grain: 0.035, contrast: 1.08, saturation: 0.95, shades: '#dce7f1', lights: '#fff5e8' };
    this.heaven.set(look.air, look.air, 0);
    scene.add(this.heaven.mesh);
    this.surroundings = studio(dome(look.air.top, look.air.horizon, look.a, this.night > 0.5 ? 0.6 : 0.8), this.night > 0.5
      ? [[[-40, 60, -10], 10, 70, '#ffc080', 3], [[40, 60, -10], 10, 70, '#ffc080', 3]] : [[[-60, 40, -60], 22, 22, look.air.sun, 9]]);
    const { uniforms } = mirror;
    uniforms.mirrorLevel.value = ROAD;
    uniforms.wetness.value = look.wet;
    uniforms.rainfall.value = look.rain;
    haze.density = look.fog;
    haze.color.set(look.mist);
    haze.sun.set(look.mood.sun).multiplyScalar(1 - this.night * 0.9);
    haze.toSun.set(-0.42, 0.09 + look.air.high * 0.51, -1).normalize();

    const rng = createRng(line.length * 31);
    const n = line.length;
    const half = (width / 2) * M;
    const spots = line.map((p, i) => {
      const [a, c] = [line[(i - 1 + n) % n]!, line[(i + 1) % n]!];
      return { x: p.x * M, z: p.y * M, h: Math.atan2(c.y - a.y, c.x - a.x) };
    });
    this.away = (x, z) => {
      let best = Infinity;
      for (const p of spots) best = Math.min(best, (p.x - x) ** 2 + (p.z - z) ** 2);
      return Math.sqrt(best);
    };
    /** Punto a `d` metros del centro en el tramo `i`. */
    const beside = (i: number, d: number) => {
      const { x, z, h } = spots[((i % n) + n) % n]!;
      return { x: x - Math.sin(h) * d, z: z + Math.cos(h) * d, h };
    };
    const turnAt = spots.map((_, i) => {
      let sum = 0;
      for (let k = -3; k <= 3; k++) {
        const [a, b] = [spots[(i + k + n) % n]!, spots[(i + k + 1 + n) % n]!];
        sum += Math.atan2(Math.sin(b.h - a.h), Math.cos(b.h - a.h));
      }
      return sum / 7;
    });
    /** Hasta aquí se puede llegar conduciendo: lo macizo va siempre más allá. */
    const wall = width * 1.5 * M + 0.7;

    this.pave(look, spots, half, turnAt);
    this.terrain(look, spots, wall, half);
    this.rain = new Rain(scene);
    mirror.hidden.push(...this.rain.meshes);
    if (this.night > 0.5) this.beams = [-1, 1].map(() => {
      const beam = new SpotLight('#ffe9c4', 14, 80, 0.38, 0.8, 1.1);
      scene.add(beam, beam.target);
      return beam;
    });

    // Vallas, neumáticos y paneles de curva
    const urban = look.prop === 'tower' || look.prop === 'house';
    const fence = urban
      ? new Prop(scene, [{ pieces: [slab(0.4, 1.05, 2.02, 0.05, { at: [0, 0.5, 0] }), block(0.42, 0.16, 2.02, { at: [0, 0.8, 0], color: look.curb })], material: matte('#a9a6a0') }, { pieces: [rod(0.03, 0.03, 2.6, { at: [0, 2.2, -1] }, 8), ...[1.4, 1.85, 2.3, 2.75, 3.2, 3.5].map((y) => block(0.014, 0.014, 2.02, { at: [0, y, 0] })), ...[-0.6, -0.2, 0.2, 0.6].map((z) => block(0.01, 2.2, 0.01, { at: [0, 2.3, z] }))], material: steel('#80868a', 0.6), shadow: false }], n * 2)
      : new Prop(scene, [{ pieces: [block(0.03, 0.1, 2.02, { at: [0, 0.76, 0] }), block(0.05, 0.1, 2.02, { at: [0.03, 0.66, 0] }), block(0.03, 0.1, 2.02, { at: [0, 0.56, 0] }), block(0.03, 0.1, 2.02, { at: [0, 0.38, 0] }), block(0.05, 0.1, 2.02, { at: [0.03, 0.28, 0] }), block(0.09, 0.95, 0.12, { at: [0.09, 0.35, 0] })], material: steel('#b4b8bb', 0.48) }], n * 2);
    const tyre = (y: number) => turned([[0.2, -0.1], [0.3, -0.11], [0.35, -0.06], [0.35, 0.06], [0.3, 0.11], [0.2, 0.1]], { at: [0, y, 0] }, 18);
    const tyres = new Prop(scene, [{ pieces: [0.11, 0.33, 0.55, 0.77].flatMap((y) => [-0.7, 0, 0.7].map((z) => piece(tyre(y), { at: [0, 0, z] }))), material: matte('#1d1d1e', 0.9) }, { pieces: [slab(0.03, 0.4, 2.05, 0.01, { at: [-0.37, 0.55, 0] })], material: matte('#ffffff', 0.5), tint: true }], n);
    const signs = new Prop(scene, [{ pieces: [sheet(1.5, 1.5, [0, 1.5, 0.05])], material: new MeshStandardMaterial({ map: chevron(), roughness: 0.6, emissive: '#ffffff', emissiveMap: chevron(), emissiveIntensity: this.night * 0.35 }) }, { pieces: [slab(1.56, 1.56, 0.06, 0.02, { at: [0, 1.5, 0] }), ...[-0.5, 0.5].map((x) => rod(0.04, 0.04, 1.2, { at: [x, 0.5, -0.03] }, 8))], material: steel('#6f7478', 0.6) }], 90);
    for (let i = 0; i < n; i++) for (const side of [-1, 1]) {
      const [p, q] = [beside(i, side * wall), beside(i + 1, side * wall)];
      const long = Math.hypot(q.x - p.x, q.z - p.z);
      // Donde dos tramos van juntos, o en la cara interior de una horquilla, no cabe la valla.
      if (long < 0.3 || this.away(p.x, p.z) < wall - 0.5 || this.away(q.x, q.z) < wall - 0.5) continue;
      const ry = Math.atan2(q.x - p.x, q.z - p.z);
      const [x, z] = [(p.x + q.x) / 2, (p.z + q.z) / 2];
      fence.put(x, ROAD - 0.05, z, { ry: ry + (side > 0 ? Math.PI : 0), sz: long / 2 });
      const outside = -side * turnAt[i]! > 0.045;
      if (outside && look.prop !== 'house') tyres.put(x + Math.sin(p.h) * side * 0.65, 0, z - Math.cos(p.h) * side * 0.65, { ry: ry + (side > 0 ? 0 : Math.PI), sz: Math.min(1.1, long / 2), color: Math.floor(i / 2) % 2 ? '#a3281e' : '#e6e2d6' });
      if (-side * turnAt[i]! > 0.06 && i % 4 === 0) signs.put(x + Math.sin(p.h) * side * 1.3, 0, z - Math.cos(p.h) * side * 1.3, { ry: face(p.h) + side * 0.5, sx: side > 0 ? -1 : 1 });
    }
    for (const prop of [fence, tyres, signs]) prop.flush();

    this.paddock(track, beside, half, wall, rng);
    if (look.lights) this.poles(n, beside, half);
    this.scenery(look, n, beside, wall, half, rng);

    const hex = (r: number, y: number) => {
      const made = turned([[r * 0.52, -y], [r, -y], [r, y], [r * 0.52, y], [r * 0.52, -y]], { turn: [Math.PI / 2, 0, 0] }, 6);
      made.computeVertexNormals();
      return made;
    };
    const decal = (map: ReturnType<typeof print>, color: string, power = 1) => new MeshBasicMaterial({ map, color: new Color(color).multiplyScalar(power), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8, vertexColors: true });
    const flat = (w: number, d: number) => piece(new PlaneGeometry(w, d), { turn: [-Math.PI / 2, 0, 0] }, true);
    this.items = {
      coin: new Prop(scene, [{ pieces: [hex(0.42, 0.13)], material: new MeshStandardMaterial({ color: '#d0a24a', metalness: 1, roughness: 0.28, emissive: '#6a4210', emissiveIntensity: 0.5, vertexColors: true }) }], 90),
      box: new Prop(scene, [
        { pieces: [slab(1.02, 0.78, 0.78, 0.04)], material: matte('#22262a', 0.5) },
        { pieces: [...[-0.5, 0.5].flatMap((x) => [slab(0.05, 0.82, 0.82, 0.015, { at: [x, 0, 0] })]), ...[-0.38, 0.38].flatMap((y) => [-0.38, 0.38].map((z) => slab(1.04, 0.05, 0.05, 0.015, { at: [0, y, z] }))), slab(0.3, 0.06, 0.05, 0.02, { at: [0, 0.12, 0.43] }), slab(0.3, 0.06, 0.05, 0.02, { at: [0, 0.12, -0.43] })], material: steel('#c4c8cb', 0.32) },
        { pieces: [slab(1.03, 0.055, 0.795, 0.01, { at: [0, -0.12, 0], color: '#ffa63a' })], material: glow(2.2), shadow: false },
      ], 24),
      pad: new Prop(scene, [{ pieces: [flat(2.6, 4.4)], material: decal(boostArrows(), '#ffb23c', 1.9), shadow: false }], 12),
      oil: new Prop(scene, [{ pieces: [stone(1, 0.3, 3, 3, { scale: [1, 0.014, 1] })], material: new MeshPhysicalMaterial({ color: '#070708', roughness: 0.04, metalness: 0.3, clearcoat: 1, iridescence: 0.7, vertexColors: true }) }], 14),
      rocket: new Prop(scene, [{ pieces: [rod(0.13, 0.13, 1.1, { turn: [Math.PI / 2, 0, 0] }), spike(0.13, 0.36, { at: [0, 0, -0.73], turn: [-Math.PI / 2, 0, 0], color: '#a3281e' }), ...[0, 1, 2, 3].map((k) => piece(slab(0.02, 0.26, 0.3, 0.008, { at: [0, 0.2, 0.42] }), { turn: [0, 0, (k * Math.PI) / 2] }))], material: matte('#d8d6ce', 0.4) }], 8),
      flame: new Prop(scene, [{ pieces: [spike(0.06, 0.85, { at: [0, 0, 0.42], turn: [Math.PI / 2, 0, 0], color: '#4a9cff' }), spike(0.034, 0.46, { at: [0, 0, 0.24], turn: [Math.PI / 2, 0, 0], color: '#eaf4ff' })], material: glow(3, 0.75), shadow: false }], 14),
      skid: new Prop(scene, [{ pieces: [flat(0.24, 0.72)], material: decal(softDisc('derrape', 0.75), '#0b0b0c'), shadow: false }], 700),
      shade: new Prop(scene, [{ pieces: [flat(1, 1)], material: decal(softDisc('sombra', 0.75), '#000000'), shadow: false }], 14),
    };
  }

  /** Asfalto, líneas blancas y pianos en las curvas. */
  private pave(look: Look, spots: readonly { x: number; z: number; h: number }[], half: number, turnAt: readonly number[]) {
    const n = spots.length;
    const tar = asphalt();
    const long = [0];
    for (let i = 0; i < n; i++) long.push(long[i]! + Math.hypot(spots[(i + 1) % n]!.x - spots[i]!.x, spots[(i + 1) % n]!.z - spots[i]!.z));
    const total = long[n]!;
    const stretch = Math.round(total / 8) / total;
    const base = new Color(look.road);
    const ring0 = Array.from({ length: n + 1 }, (_, i) => i);
    const at = (i: number, d: number, y: number, tint: Color, u = 0) => {
      const { x, z, h } = spots[i % n]!;
      return { x: x - Math.sin(h) * d, y, z: z + Math.cos(h) * d, u, v: long[i]! * stretch, tint };
    };
    const lanes = Array.from({ length: 13 }, (_, c) => (c / 6 - 1) * (half + 0.45));
    // La trazada buena está más negra: por dentro de las curvas y centrada en las rectas.
    const flow = turnAt.map((_, i) => {
      let sum = 0;
      for (let k = -8; k <= 8; k++) sum += turnAt[(i + k + n) % n]!;
      return Math.max(-1, Math.min(1, (sum / 17) * 14)) * half * 0.55;
    });
    const road = strip(ring0.map((i) => lanes.map((d) => {
      const rubber = Math.exp(-(((d - flow[i % n]!) / 1.7) ** 2)) * 0.22;
      return at(i, d, ROAD, base.clone().multiplyScalar((0.94 + noise((i % n) * 0.13 + 40, d * 0.3 + 20) * 0.14) * (1 - rubber)), d / 3.74 + 0.5);
    })), this.mirror.wet(new MeshStandardMaterial({ map: tar.map, normalMap: tar.normalMap, roughnessMap: tar.roughnessMap, vertexColors: true, side: 2 }), [0.27, 0.2]));
    const white = new Color('#d9d6cc');
    const edges = [-1, 1].map((s) => strip(ring0.map((i) => [0, 0.14].map((k) => at(i, s * (half - 0.16 - k), ROAD + 0.006, white.clone().multiplyScalar(0.82 + noise((i % n) * 0.6 + 9, s + 4) * 0.2)))), painted(3)));
    this.scene.add(road, ...edges);
    this.mirror.hidden.push(road, ...edges);
    const [red, pale] = [new Color(look.curb), new Color('#d6d2c6')];
    for (const side of [-1, 1]) {
      const rows: ReturnType<typeof at>[][][] = [];
      for (let i = 0; i < n; i++) {
        if (Math.max(...[-4, -2, 0, 2, 4].map((k) => Math.abs(turnAt[(i + k + n) % n]!))) < 0.035) continue;
        const tint = i % 2 ? red : pale;
        rows.push([i, i + 1].map((k) => ([[0, 0.004], [0.3, 0.05], [0.75, 0.06], [1.05, -0.04]] as const).map(([d, y]) => at(k, side * (half + d), ROAD + y, tint))));
      }
      const kerb = new Group();
      const material = painted(2, 0.55);
      for (const pairOf of rows) kerb.add(strip(pairOf, material));
      this.scene.add(merged(kerb, material));
    }
  }

  /** Terreno alrededor de la pista, y el mar en la bahía. */
  private terrain(look: Look, spots: readonly { x: number; z: number }[], wall: number, half: number) {
    const [xs, zs] = [spots.map(({ x }) => x), spots.map(({ z }) => z)];
    const margin = 170;
    const [x0, x1, z0, z1] = [Math.min(...xs) - margin, Math.max(...xs) + margin, Math.min(...zs) - margin, Math.max(...zs) + margin];
    const cell = 2.6;
    const [nx, nz] = [Math.ceil((x1 - x0) / cell), Math.ceil((z1 - z0) / cell)];
    const shore = Math.min(...zs) - wall - 6;
    const [a, b, edge, tint] = [new Color(look.a), new Color(look.b), new Color(look.a).lerp(new Color('#8a8274'), 0.5), new Color()];
    const rows = Array.from({ length: nz + 1 }, (_, r) => Array.from({ length: nx + 1 }, (__, c) => {
      const [x, z] = [x0 + c * cell, z0 + r * cell];
      const d = this.away(x, z);
      const drop = look.prop === 'palm' ? smooth(0, 34, shore - z) : 0;
      const y = relief(look.prop, x, z, d - wall - 1) * (1 - drop) - drop * 6;
      tint.copy(a).lerp(b, Math.max(0, Math.min(1, fbm(x * 0.07 + 60, z * 0.07 + 60, 3) * 2.6 - 0.8))).lerp(edge, (1 - smooth(half, half + 5, d)) * 0.7);
      return { x, y: y - 0.02, z, u: x / 5, v: z / 5, tint: tint.clone() };
    }));
    const urban = look.prop === 'tower' || look.prop === 'house';
    const [dirt, lava] = [urban ? asphalt() : soil(), look.prop === 'lava' ? magma() : null];
    lava?.map?.repeat.set(0.4, 0.4);
    lava?.normalMap.repeat.set(0.4, 0.4);
    const material = new MeshStandardMaterial({ map: dirt.map, normalMap: lava?.normalMap ?? dirt.normalMap, roughness: 0.95, vertexColors: true, side: 2, ...(lava ? { emissiveMap: lava.map, emissive: '#ff8a4a', emissiveIntensity: 4 } : {}) });
    this.scene.add(strip(rows, urban ? this.mirror.wet(material, [0.21, 0.21], 0.85) : material));
    if (look.prop !== 'palm') return;
    const foam = waves();
    foam.normalMap.repeat.set(40, 26);
    const sea = new Mesh(new PlaneGeometry(900, 420).rotateX(-Math.PI / 2), new MeshPhysicalMaterial({ color: '#1c5560', normalMap: foam.normalMap, roughness: 0.12, envMapIntensity: 1.3 }));
    sea.position.set((x0 + x1) / 2, -2.4, shore - 14 - 210);
    this.scene.add(sea);
  }

  /** Meta, pórtico con semáforo, gradas y boxes. */
  private paddock(track: Track, beside: (i: number, d: number) => { x: number; z: number; h: number }, half: number, wall: number, rng: () => number) {
    const { scene } = this;
    const first = beside(0, 0);
    const line = strip([-0.9, 0.9].map((k, r) => [-1, 1].map((s) => ({ x: first.x + Math.cos(first.h) * k - Math.sin(first.h) * s * half, y: ROAD + 0.008, z: first.z + Math.sin(first.h) * k + Math.cos(first.h) * s * half, u: (s + 1) / 2 * 1.4, v: r, tint: new Color('#ffffff') }))), Object.assign(painted(5), { map: chequer() }));
    scene.add(line);
    this.mirror.hidden.push(line);
    const box = new Prop(scene, [{ pieces: [block(2.4, 0.01, 0.12), block(0.12, 0.01, 1.2, { at: [-1.2, 0, 0.6] }), block(0.12, 0.01, 1.2, { at: [1.2, 0, 0.6] })], material: painted(5), shadow: false }], 6);
    for (let i = 0; i < 6; i++) {
      const s = (330 - i * 62 + 28) / track.length * track.line.length;
      const p = beside(Math.floor(s), (i % 2 ? 1 : -1) * track.width * 0.2 * M);
      box.put(p.x, ROAD + 0.004, p.z, { ry: face(p.h) });
    }
    box.flush();

    const w = wall;
    const lamp = () => {
      const material = glow(1);
      material.color.set('#1a0504');
      this.start.push(material);
      return material;
    };
    const gate = beside(17, 0);
    const banner = new MeshStandardMaterial({ map: letters('portico', 'REPLAYZY', INK, '#ece6d8'), roughness: 0.6, emissiveMap: letters('portico', 'REPLAYZY', INK, '#ece6d8'), emissive: '#ffffff', emissiveIntensity: this.night * 0.5 });
    const arch = new Prop(scene, [
      { pieces: [...[-1, 1].flatMap((s) => [-0.35, 0.35].flatMap((z) => [rod(0.07, 0.08, 6.6, { at: [s * w, 3.3, z] }, 10), ...Array.from({ length: 6 }, (_, k) => strut([s * w, k * 1.1 + 0.1, -0.35], [s * w, k * 1.1 + 1.1, 0.35], 0.03))])), ...[5.3, 6.5].flatMap((y) => [-0.35, 0.35].map((z) => block(w * 2, 0.1, 0.1, { at: [0, y, z] }))), ...Array.from({ length: 14 }, (_, k) => strut([-w + (k * w) / 7, k % 2 ? 6.5 : 5.3, 0.35], [-w + ((k + 1) * w) / 7, k % 2 ? 5.3 : 6.5, 0.35], 0.03))], material: steel('#8e9296', 0.5) },
      { pieces: [sheet(half * 1.5, 1.0, [0, 5.95, 0.44])], material: banner },
      { pieces: [slab(half * 1.52, 1.04, 0.1, 0.02, { at: [0, 5.95, 0.36] }), slab(3.3, 0.86, 0.3, 0.05, { at: [0, 4.75, 0.3] }), ...[-1, 0, 1].map((k) => rod(0.36, 0.36, 0.12, { at: [k, 4.75, 0.46], turn: [Math.PI / 2, 0, 0] }, 24))], material: matte('#141517', 0.6) },
      ...[-1, 0, 1].map((k) => ({ pieces: [rod(0.27, 0.27, 0.08, { at: [k, 4.75, 0.52], turn: [Math.PI / 2, 0, 0] }, 24)], material: lamp(), shadow: false })),
    ]);
    arch.put(gate.x, 0, gate.z, { ry: face(gate.h) });
    arch.flush();

    // La grada va en el lado que tenga sitio.
    const clear = (side: number) => Math.min(...[2, 8, 14].map((i) => { const p = beside(i, side * (wall + 8)); return this.away(p.x, p.z); }));
    const side = clear(-1) >= clear(1) ? -1 : 1;
    const tiers = 8;
    const long = 24;
    const seats = Array.from({ length: tiers }, (_, r) => slab(long, 0.3, 0.92, 0.03, { at: [0, 0.9 + r * 0.46, -r * 0.88] }));
    const stand = new Prop(scene, [
      { pieces: [...seats, slab(long, 1, 0.2, 0.03, { at: [0, 0.5, 0.6] }), slab(long, 5, 0.25, 0.03, { at: [0, 2.5, -tiers * 0.88] }), ...[-1, 1].map((s) => slab(0.25, 4.6, tiers * 0.88, 0.03, { at: [s * long / 2, 2.2, -tiers * 0.44] }))], material: matte('#a5a29b') },
      { pieces: seats.flatMap((_, r) => Array.from({ length: 34 }, (__, k) => slab(0.5, 0.34, 0.08, 0.03, { at: [(k - 16.5) * 0.69, 1.22 + r * 0.46, -r * 0.88 - 0.32] }))), material: matte(track.look.curb, 0.6) },
      { pieces: [block(long + 1, 0.12, tiers * 0.98, { at: [0, 7.4, -tiers * 0.42], turn: [0.07, 0, 0] })], material: steel('#c9ccce', 0.55) },
      { pieces: [-0.5, -0.17, 0.17, 0.5].flatMap((k) => [rod(0.1, 0.12, 7.6, { at: [k * long, 3.8, -tiers * 0.88 + 0.2] }, 10), strut([k * long, 7.1, -tiers * 0.8], [k * long, 7.5, 0.1], 0.06)]), material: steel('#5e6367', 0.6) },
    ], 2);
    const people = new Prop(scene, [
      { pieces: [pill(0.17, 0.34, { scale: [1.25, 1, 0.85], at: [0, 0.34, 0] }), slab(0.34, 0.14, 0.44, 0.05, { at: [0, 0.1, 0.18], color: '#4a4e58' })], material: matte('#ffffff'), tint: true },
      { pieces: [orb(0.115, { at: [0, 0.79, 0] }, 12)], material: matte('#c99a7a') },
      { pieces: [orb(0.124, { at: [0, 0.82, -0.02], scale: [1, 0.86, 1] }, 12)], material: matte('#2c221c') },
    ], 640);
    const shirts = ['#8a3a30', '#33475c', '#d8d4c8', '#4c5a44', '#6a6d72', '#b08a48', '#23262b'];
    for (const i of [4, 17]) {
      const p = beside(i, side * (wall + 1.6));
      const turn = -p.h + (side > 0 ? Math.PI : 0);
      if (this.away(p.x, p.z) < wall) continue;
      stand.put(p.x, 0, p.z, { ry: turn });
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      for (let r = 0; r < tiers; r++) for (let k = 0; k < 34; k++) if (rng() < 0.7) {
        const [lx, lz] = [(k - 16.5) * 0.69, -r * 0.88 - 0.08];
        people.put(p.x + lx * c + lz * s, 1.05 + r * 0.46, p.z - lx * s + lz * c, { ry: turn + between(rng, -0.3, 0.3), s: between(rng, 0.92, 1.08), color: shirts[Math.floor(rng() * shirts.length)]! });
      }
    }
    stand.flush();
    people.flush();

    const pit = beside(11, -side * (wall + 5.5));
    if (this.away(pit.x, pit.z) > wall + 4) {
      const doors = Array.from({ length: 7 }, (_, k) => (k - 3) * 5.6);
      const pits = new Prop(scene, [
        { pieces: [slab(41, 4, 8, 0.05, { at: [0, 2, -1] }), slab(41, 2.8, 6, 0.05, { at: [0, 5.6, -2] }), slab(42, 0.25, 9.6, 0.04, { at: [0, 4.1, -0.4] }), slab(42, 0.25, 8, 0.04, { at: [0, 7.1, -1.6] })], material: matte('#c8c5bd', 0.7) },
        { pieces: doors.map((x) => slab(4.4, 3, 0.1, 0.02, { at: [x, 1.6, 3.01] })), material: matte('#35393e', 0.6) },
        { pieces: [block(39, 1.5, 0.08, { at: [0, 5.75, 1.02] })], material: new MeshPhysicalMaterial({ color: '#141b20', roughness: 0.05, clearcoat: 1, emissive: '#ffb765', emissiveIntensity: this.night * 0.5, vertexColors: true }) },
        { pieces: [sheet(16, 0.9, [0, 3.62, 3.1])], material: new MeshStandardMaterial({ map: letters('boxes', 'GOMA QUEMADA', '#7f1f17', '#ece6d8', 1536), roughness: 0.6 }) },
      ]);
      pits.put(pit.x, 0, pit.z, { ry: -pit.h + (side > 0 ? 0 : Math.PI) });
      pits.flush();
    }
  }

  /** Farolas a los lados y su charco de luz. */
  private poles(n: number, beside: (i: number, d: number) => { x: number; z: number; h: number }, half: number) {
    const lamp = new Prop(this.scene, [{ pieces: [rod(0.07, 0.12, 8.4, { at: [0, 4.2, 0] }, 10), strut([0, 8.35, 0], [2.3, 8.75, 0], 0.045), slab(0.85, 0.12, 0.3, 0.05, { at: [2.5, 8.75, 0] })], material: steel('#6c7074', 0.55) }, { pieces: [slab(0.62, 0.05, 0.22, 0.02, { at: [2.5, 8.68, 0], color: '#ffc27a' })], material: glow(4.5), shadow: false }], 90);
    const pool = new Prop(this.scene, [{ pieces: [lying(6)], material: new MeshBasicMaterial({ map: softDisc('charco-luz', 0.18), color: '#ffb066', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexColors: true }), shadow: false }], 90);
    for (let i = 5, k = 0; i < n; i += 10, k++) {
      const side = k % 2 ? 1 : -1;
      const p = beside(i, side * (half + 1.5));
      if (this.away(p.x, p.z) < half + 1) continue;
      lamp.put(p.x, 0, p.z, { ry: -p.h + side * (Math.PI / 2) });
      const q = beside(i, side * (half - 0.9));
      pool.put(q.x, ROAD + 0.012, q.z);
      this.lamps.push(q);
    }
    lamp.flush();
    pool.flush();
  }

  /** Bosque, palmeras, desierto, nieve, ciudad o volcán. */
  private scenery(look: Look, n: number, beside: (i: number, d: number) => { x: number; z: number; h: number }, wall: number, half: number, rng: () => number) {
    const { scene } = this;
    const taken: { x: number; z: number; r: number }[] = [];
    const height = (x: number, z: number) => relief(look.prop, x, z, this.away(x, z) - wall - 1) * (look.prop === 'palm' ? 0.98 : 1) - 0.1;
    /** Busca sitios libres cerca de la pista y pone algo en ellos. */
    const scatter = (count: number, r: number, far: number, put: (x: number, y: number, z: number, h: number) => void) => {
      for (let i = 0, done = 0; i < count * 5 && done < count; i++) {
        const p = beside(Math.floor(rng() * n), (rng() < 0.5 ? -1 : 1) * (wall + r + rng() ** 1.5 * far));
        if (this.away(p.x, p.z) < wall + r || taken.some((t) => Math.hypot(t.x - p.x, t.z - p.z) < t.r + r)) continue;
        taken.push({ x: p.x, z: p.z, r });
        put(p.x, height(p.x, p.z), p.z, p.h);
        done += 1;
      }
    };
    const tint = (list: readonly string[]) => list[Math.floor(rng() * list.length)]!;
    const show = (...props: Prop[]) => props.forEach((prop) => prop.flush());
    const cliff = rockSkin();
    const arid = new MeshStandardMaterial({ map: cliff.map, normalMap: cliff.normalMap, roughness: 1, vertexColors: true });
    // La grada y los boxes ya ocupan su sitio.
    for (const i of [4, 11, 17]) for (const side of [-1, 1]) { const p = beside(i, side * (wall + 6)); taken.push({ x: p.x, z: p.z, r: 11 }); }

    const wild = look.prop !== 'tower' && look.prop !== 'house' && look.prop !== 'lava';
    if (wild) {
      const grass = new Prop(scene, [{ pieces: tuft('grass'), material: foliage('grass'), tint: true, shadow: false }], 2600);
      const tone = { tree: ['#6f7d42', '#8a8f50', '#5f7038'], maple: ['#a08a50', '#b08848', '#7f7f46'], palm: ['#cfc08e', '#b7ae7c'], cactus: ['#c9a070', '#d8b888'], pine: ['#b4b0a4', '#d8dce0'] }[look.prop as 'tree'];
      for (let i = 0; i < 2600; i++) {
        const p = beside(Math.floor(rng() * n), (rng() < 0.5 ? -1 : 1) * (half + 1.7 + rng() ** 1.4 * 20));
        const [x, z] = [p.x + between(rng, -1.2, 1.2), p.z + between(rng, -1.2, 1.2)];
        if (this.away(x, z) > half + 1.5) grass.put(x, height(x, z) + 0.06, z, { s: between(rng, 0.3, 0.85), ry: rng() * TAU, color: tint(tone) });
      }
      show(grass);
    }
    if (look.prop === 'tree' || look.prop === 'maple') {
      const made = broadTree();
      const trees = new Prop(scene, [{ pieces: made.trunk, material: wood() }, { pieces: made.leaves, material: foliage(look.prop === 'tree' ? 'bush' : 'autumn'), tint: true }], 260);
      const bushes = new Prop(scene, [{ pieces: tuft('bush'), material: foliage(look.prop === 'tree' ? 'bush' : 'autumn'), tint: true }], 160);
      const greens = look.prop === 'tree' ? ['#ffffff', '#e4e8c8', '#d0dcb4'] : ['#ffffff', '#f0d0a0', '#d8a878', '#e8e0a0'];
      scatter(260, 2.4, 60, (x, y, z) => trees.put(x, y, z, { s: between(rng, 1.15, 2), sy: between(rng, 0.95, 1.2), ry: rng() * TAU, color: tint(greens) }));
      scatter(160, 1.2, 24, (x, y, z) => bushes.put(x, y, z, { s: between(rng, 0.5, 0.95), ry: rng() * TAU, color: tint(greens) }));
      show(trees, bushes);
    } else if (look.prop === 'palm') {
      const palm = palmTree();
      const palms = new Prop(scene, [{ pieces: palm.trunk, material: wood() }, { pieces: palm.leaves, material: foliage('palm'), tint: true }], 170);
      const bushes = new Prop(scene, [{ pieces: tuft('bush'), material: foliage('bush'), tint: true }], 170);
      scatter(170, 2, 45, (x, y, z) => y > -2.2 && palms.put(x, y, z, { s: between(rng, 0.85, 1.3), ry: rng() * TAU, color: tint(['#ffffff', '#e4e8d2', '#f0e6cc']) }));
      scatter(170, 1.1, 40, (x, y, z) => y > -1.8 && bushes.put(x, y, z, { s: between(rng, 0.5, 1), ry: rng() * TAU, color: '#c2c89a' }));
      show(palms, bushes);
    } else if (look.prop === 'cactus') {
      const cacti = new Prop(scene, [{ pieces: saguaro(), material: matte('#56683c'), tint: true }], 80);
      const rocks = new Prop(scene, [{ pieces: boulders(), material: arid, tint: true }], 90);
      const mesas = new Prop(scene, [{ pieces: butte(), material: arid, tint: true }], 10);
      const bushes = new Prop(scene, [{ pieces: tuft('bush'), material: foliage('bush'), tint: true }], 140);
      scatter(10, 15, 90, (x, y, z) => mesas.put(x, y - 2, z, { s: between(rng, 1, 1.6), ry: rng() * TAU, color: '#c98a64' }));
      scatter(80, 1.6, 50, (x, y, z) => cacti.put(x, y, z, { s: between(rng, 0.7, 1.15), ry: rng() * TAU }));
      scatter(90, 2, 50, (x, y, z) => rocks.put(x, y, z, { s: between(rng, 0.6, 1.8), ry: rng() * TAU, color: '#d9a27c' }));
      scatter(140, 1, 30, (x, y, z) => bushes.put(x, y, z, { s: between(rng, 0.3, 0.6), ry: rng() * TAU, color: '#cdb98a' }));
      show(cacti, rocks, mesas, bushes);
    } else if (look.prop === 'pine') {
      const [pine, home] = [pineTree(true), cottage()];
      const pines = new Prop(scene, [{ pieces: pine.trunk, material: wood() }, { pieces: pine.leaves, material: foliage('frost'), tint: true }], 300);
      const rocks = new Prop(scene, [{ pieces: boulders(), material: arid, tint: true }], 50);
      const cabins = new Prop(scene, [{ pieces: home.walls, material: new MeshStandardMaterial({ color: '#7a5a3e', roughness: 0.95, vertexColors: true }) }, { pieces: home.roof, material: matte('#e4eaf0') }, { pieces: home.windows, material: new MeshStandardMaterial({ color: '#1d2327', roughness: 0.1, emissive: '#ffb765', emissiveIntensity: 0.9, vertexColors: true }) }], 7);
      scatter(7, 7, 14, (x, y, z, h) => cabins.put(x, y - 0.2, z, { ry: -h + between(rng, -0.4, 0.4) }));
      scatter(300, 2, 60, (x, y, z) => pines.put(x, y, z, { s: between(rng, 0.8, 1.5), ry: rng() * TAU, color: '#f4f8ff' }));
      scatter(50, 2, 40, (x, y, z) => rocks.put(x, y, z, { s: between(rng, 0.5, 1.2), ry: rng() * TAU, color: '#e8eef4' }));
      show(pines, rocks, cabins);
    } else if (look.prop === 'lava') {
      const dark = new MeshStandardMaterial({ map: cliff.map, normalMap: cliff.normalMap, color: '#4a3c3a', roughness: 1, vertexColors: true });
      const spires = new Prop(scene, [{ pieces: [stone(1.6, 0.4, 3, 4, { at: [0, 2.4, 0], scale: [1, 2.8, 1] }), stone(1.1, 0.4, 8, 3, { at: [1.5, 0.9, 0.5], scale: [1, 2, 1] })], material: dark }], 70);
      const rocks = new Prop(scene, [{ pieces: boulders(), material: dark }], 120);
      const veins = magma();
      const pools = new Prop(scene, [{ pieces: [stone(3, 0.35, 5, 4, { scale: [1.3, 0.03, 1] })], material: new MeshStandardMaterial({ color: '#1a0d0a', roughness: 0.7, normalMap: veins.normalMap, emissive: '#ff5a1c', emissiveIntensity: 5, vertexColors: true }), shadow: false }], 34);
      scatter(34, 4, 16, (x, y, z) => pools.put(x, y + 0.16, z, { s: between(rng, 0.6, 1.3), ry: rng() * TAU }));
      scatter(70, 2.6, 45, (x, y, z) => spires.put(x, y, z, { s: between(rng, 0.7, 2), ry: rng() * TAU }));
      scatter(120, 2, 40, (x, y, z) => rocks.put(x, y, z, { s: between(rng, 0.6, 1.7), ry: rng() * TAU }));
      show(spires, rocks, pools);
    } else {
      const city = makeCity(scene, 80, 26);
      for (const { material, day, night } of city.lit) material.emissiveIntensity = day + (night - day) * Math.max(this.night, 0.22);
      const tall = look.prop === 'tower';
      for (let i = 0; i < n; i += 5) for (const side of [-1, 1]) for (const back of [0, 26]) {
        const p = beside(i, side * (wall + 10.5 + back + rng() * 3));
        const r = 9.5;
        if (this.away(p.x, p.z) < wall + 9 || taken.some((t) => Math.hypot(t.x - p.x, t.z - p.z) < t.r + r)) continue;
        taken.push({ x: p.x, z: p.z, r });
        city.towers[tall ? Math.floor(rng() * 3) : rng() < 0.75 ? 2 : 0]!.put(p.x, -0.3, p.z, { sy: between(rng, 0.65, 1.25) * (back ? 1.3 : 1), ry: -p.h + (side > 0 ? Math.PI : 0), color: tint(['#ffffff', '#d8d2c8', '#c4ccd2', '#e0cdb8']) });
        if (!back && rng() < (tall ? 0.3 : 0.7)) {
          const q = beside(i + 2, side * (wall + 1.6));
          if (this.away(q.x, q.z) > wall + 0.8) city.signs[Math.floor(rng() * 4)]!.put(q.x, 0, q.z, { ry: face(q.h) - side * 0.25 });
        }
      }
      show(...city.towers, ...city.signs);
    }
  }

  /** Semáforo de salida: cuántas luces hay encendidas. */
  signal(lit: number) {
    this.start.forEach((material, i) => material.color.set(lit > i ? '#ff2a14' : '#1a0504').multiplyScalar(lit > i ? 4 : 1));
  }

  begin() {
    this.haze.begin();
    for (const prop of Object.values(this.items)) prop.begin();
  }

  /** Lluvia, niebla, faros y cielo de este fotograma. `vx` y `vz`: velocidad de la cámara en m/s. */
  weather(time: number, x: number, z: number, heading: number, vx = 0, vz = 0) {
    const { haze, camera } = this;
    for (const prop of Object.values(this.items)) prop.flush();
    this.heaven.set(this.air, this.air, 0, 0, time);
    this.heaven.mesh.position.copy(camera.position).setY(camera.position.y * 0.2);
    this.mirror.uniforms.rainTime.value = time % 600;
    haze.drift.set(time * 0.5, 0, time * 0.2);
    const [c, s] = [Math.cos(heading), Math.sin(heading)];
    if (this.night > 0.5) for (const [i, side] of [-0.55, 0.55].entries()) {
      const [px, pz] = [x + c * 1.9 - s * side, z + s * 1.9 + c * side];
      haze.lamp(px, 0.66, pz, '#ffe2b4', 5, 40, [c - s * side * 0.05, -0.03, s + c * side * 0.05], 0.955);
      const beam = this.beams[i]!;
      beam.position.set(px, 0.85, pz);
      beam.target.position.set(x + c * 24 - s * side * 3, -0.8, z + s * 24 + c * side * 3);
    }
    // Solo las farolas más cercanas por delante alumbran la niebla.
    const near = this.lamps.map((lamp) => ({ ...lamp, d: Math.hypot(lamp.x - x - c * 22, lamp.z - z - s * 22) })).filter(({ d }) => d < 48).toSorted((a, b) => a.d - b.d);
    for (const lamp of near.slice(0, 5)) haze.lamp(lamp.x, 8, lamp.z, '#ffb468', 11, 15, [0, -1, 0], 0.45);
    this.rain.update(camera, { amount: this.rainfall, time, level: ROAD, speed: [-vx, 0, -vz], color: this.night > 0.5 ? '#8d9ab0' : '#dfe6ec' });
  }
}

/** Une las tiras sueltas de un grupo en una sola malla. */
function merged(group: Group, material: Material) {
  const parts = group.children.map((child) => (child as Mesh).geometry.toNonIndexed());
  const geometry = new BufferGeometry();
  for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]] as const) {
    const lists = parts.map((part) => part.getAttribute(name).array as Float32Array);
    const all = new Float32Array(lists.reduce((sum, list) => sum + list.length, 0));
    let at = 0;
    for (const list of lists) { all.set(list, at); at += list.length; }
    geometry.setAttribute(name, new BufferAttribute(all, size));
  }
  const mesh = new Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}
