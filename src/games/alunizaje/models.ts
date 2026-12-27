import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, ConeGeometry, DoubleSide, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, PointLight, Points, PointsMaterial, RingGeometry, ShaderMaterial, SphereGeometry } from 'three';
import type { Material } from 'three';
import { clamp, createRng, lerp } from '@/game-kit/math';
import { bright } from '@/game-kit/three';
import type { Mood } from '@/game-kit/three';
import { block, cut, data, dome, fbm, noise, orb, piece, pill, Prop, ridge, ring, rod, slab, spike, stone, strut, studio, StudioWorld, surface, tone, turned, blendTone } from '@/game-kit/studio';
import type { Look, Piece, Tone, Triple } from '@/game-kit/studio';
import { BAG } from './bag';
import type { Flight } from './flight';

export const MOODS: readonly Mood[] = [
  { sky: '#010103', above: '#8f9cc0', below: '#6a675f', sun: '#fff6e6', ambient: 0.1, power: 4.6 },
  { sky: '#c08a62', above: '#f0c8a0', below: '#7a4226', sun: '#ffe4c4', ambient: 0.55, power: 3.4 },
  { sky: '#02040a', above: '#9cc4e8', below: '#6f8ea8', sun: '#f2f7ff', ambient: 0.22, power: 3.6 },
  { sky: '#c99a5e', above: '#f2cf98', below: '#6a5236', sun: '#ffe0b0', ambient: 0.8, power: 3 },
];
/** Color del suelo a la luz, a la sombra de las hondonadas y del polvo que se levanta. */
export const LANDS = [
  { high: '#a7a39b', low: '#6d6963', dust: ['#b9b4aa', '#8f8a82'], hills: 26 },
  { high: '#b0683e', low: '#6d3820', dust: ['#c98a5c', '#a5613a'], hills: 34 },
  { high: '#dfe9ee', low: '#8fa9b8', dust: ['#f2f8fb', '#c4d6e0'], hills: 18 },
  { high: '#a08a68', low: '#574a38', dust: ['#c29a5c', '#8a6636'], hills: 24 },
] as const;
const LOOKS: readonly Look[] = [
  { exposure: 1, bloom: 0.22, threshold: 1, vignette: 0.4, grain: 0.045, contrast: 1.08, saturation: 0.92 },
  { exposure: 0.95, bloom: 0.2, threshold: 1, vignette: 0.42, grain: 0.04, contrast: 1.06, saturation: 0.95 },
  { exposure: 0.92, bloom: 0.22, threshold: 1, vignette: 0.4, grain: 0.04, contrast: 1.06, saturation: 0.9 },
  { exposure: 0.95, bloom: 0.24, threshold: 1, vignette: 0.48, grain: 0.045, contrast: 1.05, saturation: 0.92 },
];

const soil = () => surface('alunizaje-suelo', {
  size: 512, depth: 5,
  height: (u, v) => {
    // Polvo fino con impactos pequeños.
    let h = fbm(u * 18, v * 18, 5, { period: 18, gain: 0.66 });
    for (let i = 0; i < 46; i++) {
      const [cx, cy, r] = [noise(i, 3.5), noise(i, 9.5), 0.007 + noise(i, 5.5) ** 4 * 0.06];
      const [dx, dy] = [Math.abs(u - cx), Math.abs(v - cy)];
      const d = Math.hypot(Math.min(dx, 1 - dx), Math.min(dy, 1 - dy)) / r;
      if (d < 1.6) h += d < 1 ? (d * d - 0.8) * 0.16 : 0.032 * (1 - (d - 1) / 0.6);
    }
    return h;
  },
  color: (_, __, h) => {
    const k = 0.8 + (h - 0.5) * 0.55;
    return [k, k, k];
  },
});
const foil = () => surface('alunizaje-lamina', {
  size: 512, depth: 16,
  // Lámina arrugada: caras planas que se cortan en pliegues.
  height: (u, v) => Math.abs(noise(u * 9, v * 9, 1, 9) - 0.5) * 0.9 + Math.abs(noise(u * 21, v * 21, 5, 21) - 0.5) * 0.4,
  rough: (u, v) => 0.24 + noise(u * 12, v * 12, 3, 12) * 0.2,
});
const panel = () => surface('alunizaje-chapa', {
  size: 512, depth: 5,
  height: (u, v) => {
    const seam = Math.min(Math.abs(((u * 2) % 1) - 0.5), Math.abs(((v * 2) % 1) - 0.5)) < 0.012 ? 0 : 0.5;
    const [ru, rv] = [((u * 16) % 1) - 0.5, ((v * 16) % 1) - 0.5];
    const near = Math.min(Math.abs(((u * 2) % 1) - 0.5), Math.abs(((v * 2) % 1) - 0.5)) < 0.07;
    return seam + (near && Math.hypot(ru, rv) < 0.17 ? 0.16 : 0) + noise(u * 5, v * 5, 2, 5) * 0.12;
  },
  color: (u, v, h) => {
    const k = (h < 0.2 ? 0.45 : 0.86) + (fbm(u * 6, v * 6, 4, { period: 6 }) - 0.5) * 0.22;
    return [k, k, k];
  },
  rough: (u, v) => 0.38 + fbm(u * 6, v * 6, 4, { z: 4, period: 6 }) * 0.36,
});
const cloth = () => surface('alunizaje-tela', { size: 256, depth: 3, height: (u, v) => fbm(u * 6, v * 6, 4, { period: 6 }) + Math.sin(u * 256) * Math.sin(v * 256) * 0.05 });

/** Módulo de descenso y cabina, inspirados en los de verdad. El dibujo cuadra con los pies de la simulación. */
function hull() {
  const legs: Piece[] = [];
  const pads: Piece[] = [];
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const foot: Triple = [x * 1.42, -1.38, z * 0.95];
    legs.push(strut([x * 0.86, 0, z * 0.6], foot, 0.055), strut([x * 0.92, -0.7, z * 0.18], [x * 1.27, -1.02, z * 0.85], 0.03), strut([x * 0.35, -0.7, z * 0.78], [x * 1.27, -1.02, z * 0.85], 0.03));
    pads.push(turned([[0, -0.08], [0.2, -0.08], [0.3, 0.02], [0.27, 0.03], [0.17, -0.03], [0, -0.03]], { at: [foot[0], -1.42, foot[2]] }, 20));
  }
  const quads = [-1, 1].flatMap((x) => [-1, 1].flatMap((z) => {
    const at: Triple = [x * 0.98, 0.92, z * 0.5];
    return [slab(0.13, 0.15, 0.13, 0.02, { at }), strut([x * 0.6, 0.86, z * 0.4], at, 0.025), spike(0.06, 0.13, { at: [at[0], at[1] + 0.13, at[2]], turn: [Math.PI, 0, 0] }, 10), spike(0.06, 0.13, { at: [at[0], at[1] - 0.13, at[2]] }, 10), spike(0.06, 0.13, { at: [at[0] + x * 0.12, at[1], at[2]], turn: [0, 0, x * Math.PI / 2] }, 10)];
  }));
  const face = [[-0.5, 0.08], [0.5, 0.08], [0.74, 0.48], [0.68, 0.86], [0.44, 1.32], [-0.44, 1.32], [-0.68, 0.86], [-0.74, 0.48]] as const;
  const window = (k: number) => [[k * 0.12, 0.74], [k * 0.52, 0.84], [k * 0.4, 1.12], [k * 0.14, 1.06]].map(([x, y]) => [x!, y!] as const);
  const order = (points: (readonly [number, number])[], k: number) => (k < 0 ? points.toReversed() : points);
  return {
    foil: [rod(1.12, 1.16, 0.74, { at: [0, -0.36, 0], turn: [0, Math.PI / 8, 0] }, 8), ...[-1, 1].map((x) => slab(0.42, 0.5, 0.7, 0.05, { at: [x * 0.94, -0.36, 0.45], turn: [0, x * 0.5, 0] })), orb(0.36, { at: [-0.86, 0.56, -0.1] }), orb(0.3, { at: [0.84, 0.52, -0.1] })],
    body: [cut(face, 1.16, 0.05), slab(0.8, 0.72, 0.5, 0.05, { at: [0, 0.66, -0.74] }), rod(0.3, 0.34, 0.2, { at: [0, 1.4, -0.05] }), ring(0.3, 0.035, { at: [0, 1.5, -0.05], turn: [Math.PI / 2, 0, 0] }), slab(0.42, 0.42, 0.06, 0.02, { at: [0, 0.36, 0.6] }), turned([[0, 0], [0.16, 0.03], [0.3, 0.12], [0.34, 0.2], [0.32, 0.2], [0.15, 0.06], [0, 0.03]], { at: [0.62, 1.72, 0.1], turn: [0.9, 0, -0.5] }), ...quads],
    metal: [...legs, ...pads, strut([0.35, 1.3, 0], [0.62, 1.72, 0.08], 0.022), strut([-0.4, 1.3, -0.2], [-0.52, 2.1, -0.2], 0.014), strut([-0.36, 1.05, 0.62], [-0.02, 1.1, 0.62], 0.014), ...[0, 1, 2, 3, 4].map((i) => strut([0.98 + i * 0.09, -0.28 - i * 0.2, 0.98], [1.22 + i * 0.09, -0.28 - i * 0.2, 0.88], 0.014)), rod(1.02, 1.12, 0.05, { at: [0, 0.03, 0], turn: [0, Math.PI / 8, 0] }, 8)],
    glass: [-1, 1].map((k) => cut(order(window(k), k), 0.05, 0.008, { at: [0, 0, 0.58] })),
    accent: [block(1.18, 0.07, 0.02, { at: [0, 0.18, 0.585] }), block(0.02, 0.3, 0.42, { at: [0.735, 0.62, 0.2] }), block(0.02, 0.3, 0.42, { at: [-0.735, 0.62, 0.2] })],
    bell: [turned([[0.13, 0], [0.17, -0.08], [0.3, -0.3], [0.4, -0.46], [0.38, -0.46], [0.27, -0.29], [0.12, -0.02]], { at: [0, -0.7, 0] })],
  };
}

/** Chorro del motor: denso en el centro y transparente en el borde. */
const plume = (color: string, power: number) => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
  uniforms: { ink: { value: new Color(color).multiplyScalar(power) } },
  vertexShader: 'varying float along; varying float edge; void main() { along = uv.y; vec4 p = modelViewMatrix * vec4(position, 1.); edge = abs(dot(normalize(normalMatrix * normal), normalize(-p.xyz))); gl_Position = projectionMatrix * p; }',
  fragmentShader: 'uniform vec3 ink; varying float along; varying float edge; void main() { gl_FragColor = vec4(ink, pow(max(along, 0.), 1.8) * pow(max(edge, 0.), 1.6) * .8);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }',
});

export class Lander {
  readonly group = new Group();
  readonly flame = new Group();
  private readonly glow = new PointLight('#ffb070', 0, 22, 1.6);
  constructor(id: string) {
    const [paint, wrap] = (BAG.skins.find((skin) => skin.id === id) ?? BAG.skins[0]!).colors;
    const parts = hull();
    const [skin, crinkle] = [panel(), foil()];
    const dark = new MeshStandardMaterial({ color: '#3a3836', metalness: 0.9, roughness: 0.42, vertexColors: true });
    const add = (pieces: Piece[], material: Material) => {
      const prop = new Prop(this.group, [{ pieces, material }]);
      prop.begin();
      prop.put(0, 0, 0);
      prop.flush();
    };
    add(parts.foil, new MeshStandardMaterial({ color: wrap, metalness: 1, roughness: 0.9, roughnessMap: crinkle.roughnessMap, normalMap: crinkle.normalMap, vertexColors: true }));
    add(parts.body, new MeshStandardMaterial({ color: paint, map: skin.map, metalness: 0.55, roughness: 0.9, roughnessMap: skin.roughnessMap, normalMap: skin.normalMap, vertexColors: true }));
    add(parts.metal, new MeshStandardMaterial({ color: '#b9b6ae', metalness: 0.9, roughness: 0.4, vertexColors: true }));
    add(parts.glass, new MeshPhysicalMaterial({ color: '#0a0d12', metalness: 0, roughness: 0.06, clearcoat: 1, vertexColors: true }));
    add(parts.accent, new MeshStandardMaterial({ color: id === 'aguila' ? '#a33a24' : wrap, roughness: 0.6, vertexColors: true }));
    add(parts.bell, dark);
    for (const [radius, length, color, power] of [[0.62, 3.6, '#ff9a52', 0.8], [0.3, 2, '#fff0d6', 3]] as const) {
      const cone = new Mesh(new ConeGeometry(radius, length, 28, 6, true), plume(color, power));
      cone.rotation.x = Math.PI;
      cone.position.y = -length / 2;
      // La base ancha queda abajo; el brillo nace en la tobera.
      cone.scale.y = -1;
      this.flame.add(cone);
    }
    this.flame.position.y = -1.14;
    this.glow.position.y = -2;
    this.group.add(this.flame, this.glow);
  }
  /** Fuerza del chorro, de 0 a 1. */
  burn(power: number, flicker: number) {
    this.flame.visible = power > 0.05;
    this.flame.scale.set(0.8 + power * 0.2, power * flicker, 0.8 + power * 0.2);
    this.glow.intensity = power * flicker * 60;
  }
}

const smooth = (t: number) => {
  const k = clamp(t, 0, 1);
  return k * k * (3 - 2 * k);
};

/** Relieve continuo: el perfil del vuelo delante, un valle detrás y la cordillera al fondo. */
class Relief {
  private readonly craters: { x: number; z: number; r: number }[] = [];
  private readonly smooth: boolean;
  constructor(private readonly flight: Flight) {
    const rng = createRng(Number(flight.level.id) * 31 + 5);
    this.smooth = flight.level.moon === 3;
    const many = [80, 34, 10, 6][flight.level.moon]!;
    for (let i = 0; i < many; i++) this.craters.push({ x: rng() * (flight.length + 200) - 100, z: -12 - rng() * 90, r: 1.2 + rng() ** 3 * 13 });
    for (let i = 0; i < many * 0.6; i++) this.craters.push({ x: rng() * (flight.length + 30) - 15, z: rng() < 0.4 ? -5 - rng() * 8 : 6 + rng() * 7, r: 0.6 + rng() ** 2 * 2.6 });
  }
  at(x: number, z: number) {
    const { flight } = this;
    const line = flight.ground(clamp(x, -39, flight.length + 39));
    let y = line;
    if (z > 2.6) {
      // Delante, la ladera pierde el perfil del vuelo y sigue el suyo.
      const near = z - 2.6;
      const soft = (flight.ground(clamp(x - 5, -39, flight.length + 39)) + line + flight.ground(clamp(x + 5, -39, flight.length + 39))) / 3;
      y = lerp(line, soft, smooth(near / 5)) - near * 0.24 - near ** 2 * 0.022 + (fbm(x * 0.16 + 50, z * 0.16 + 50, 5) - 0.5) * 4.2 * smooth(near / 6);
    }
    if (z < -2.6) {
      const far = -z - 2.6;
      const valley = 2.4 + (fbm(x * 0.045 + 90, z * 0.045 + 90, 5) - 0.5) * 9 - smooth(far / 30) * 2;
      y = lerp(line, valley, smooth(far / 16)) + (fbm(x * 0.35 + 50, z * 0.35 + 50, 4) - 0.5) * 1.5 * smooth(far / 3);
      const peaks = smooth((far - 44) / 70);
      if (peaks > 0) y += peaks * (this.smooth ? fbm(x * 0.02 + 40, z * 0.02 + 40, 4) : ridge(x * 0.014 + 40, z * 0.02 + 40, 6)) * LANDS[flight.level.moon]!.hills * 1.5 - peaks * 5;
    }
    for (const { x: cx, z: cz, r } of this.craters) {
      const [dx, dz] = [x - cx, z - cz];
      if (Math.abs(dx) > r * 1.7 || Math.abs(dz) > r * 1.7) continue;
      const d = Math.hypot(dx, dz) / r;
      if (d < 1) y += (d * d * d - 0.75) * r * 0.32;
      else if (d < 1.7) y += 0.08 * r * (1 - smooth((d - 1) / 0.7));
    }
    return y;
  }
  /** Un tramo del terreno como malla, más fino cerca de la nave. */
  mesh(from: number, to: number, step: number, rows: readonly number[], material: Material, sink = 0) {
    const cols = Math.ceil((to - from) / step) + 1;
    const { high, low } = LANDS[this.flight.level.moon]!;
    const [bright, dark] = [new Color(high), new Color(low)];
    const [spots, tints, uv, index] = [new Float32Array(cols * rows.length * 3), new Float32Array(cols * rows.length * 3), new Float32Array(cols * rows.length * 2), [] as number[]];
    const mixed = new Color();
    // La textura avanza con la cuesta: así no se estira en las laderas.
    const along = [0];
    for (let i = 1; i < cols; i++) along.push(along[i - 1]! + (sink ? step : Math.hypot(step, this.at(from + i * step, 0) - this.at(from + (i - 1) * step, 0))));
    rows.forEach((z, j) => {
      for (let i = 0; i < cols; i++) {
        const n = j * cols + i;
        const x = from + i * step;
        const y = this.at(x, z) - sink;
        spots.set([x, y, z], n * 3);
        mixed.copy(dark).lerp(bright, clamp(fbm(x * 0.06 + 20, z * 0.06 + 20, 4) * 1.5 - 0.15, 0, 1)).toArray(tints, n * 3);
        uv.set([along[i]! / 8.3 + z * 0.02, (z - y * 0.8) / 8.3], n * 2);
        if (i < cols - 1 && j < rows.length - 1) index.push(n, n + cols, n + 1, n + 1, n + cols, n + cols + 1);
      }
    });
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(spots, 3));
    geometry.setAttribute('color', new BufferAttribute(tints, 3));
    geometry.setAttribute('uv', new BufferAttribute(uv, 2));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    const mesh = new Mesh(geometry, material);
    mesh.receiveShadow = mesh.castShadow = true;
    mesh.frustumCulled = false;
    return mesh;
  }
}

const planet = (name: string, size: number, paint: (x: number, y: number, z: number, lat: number) => Tone) => {
  const known = skies.get(name);
  if (known) return known;
  const pixels = new Uint8Array(size * 2 * size * 4);
  for (let j = 0; j < size; j++) for (let i = 0; i < size * 2; i++) {
    const [lon, lat] = [(i / (size * 2)) * Math.PI * 2, (j / size - 0.5) * Math.PI];
    const c = paint(Math.cos(lon) * Math.cos(lat) + 3, Math.sin(lat) + 3, Math.sin(lon) * Math.cos(lat) + 3, lat);
    pixels.set([...c.map((v) => clamp(v, 0, 1) * 255), 255], (j * size * 2 + i) * 4);
  }
  const texture = data(pixels, size * 2, size, true);
  skies.set(name, texture);
  return texture;
};
const skies = new Map<string, ReturnType<typeof data>>();
const earth = () => planet('tierra', 256, (x, y, z, lat) => {
  const land = fbm(x * 1.7, y * 1.7, 6, { z: z * 1.7 });
  const cloud = fbm(x * 2.6 + 9, y * 5, 6, { z: z * 2.6, gain: 0.58 });
  const ground = land > 0.52 ? blendTone(tone('#4a5a2e'), tone('#a08a5c'), clamp((land - 0.52) * 9, 0, 1)) : blendTone(tone('#0a2648'), tone('#174a72'), clamp((land - 0.38) * 6, 0, 1));
  return blendTone(ground, [0.95, 0.96, 0.98], Math.max(smooth((cloud - 0.5) * 6), smooth((Math.abs(lat) - 1.15) * 5)));
});
const jupiter = () => planet('jupiter', 256, (x, y, z, lat) => {
  const swirl = (fbm(x * 2, y * 9, 5, { z: z * 2 }) - 0.5) * 0.24;
  const band = Math.sin((lat + swirl) * 15) * 0.5 + 0.5;
  const base = blendTone(tone('#9a6a48'), tone('#e2d2b8'), smooth(band));
  return blendTone(base, tone('#a8553a'), smooth(1 - Math.hypot((x - 3.75) * 3, (y - 2.7) * 8)) * 0.8);
});
const saturn = () => planet('saturno', 128, (x, y, z, lat) => blendTone(tone('#b08c56'), tone('#ecd8a8'), smooth(Math.sin((lat + (noise(x * 2, y * 4, z * 2) - 0.5) * 0.05) * 22) * 0.5 + 0.5)));

export class Moon extends StudioWorld {
  readonly bits;
  readonly backdrop = new Group();
  readonly relief: Relief;
  constructor(flight: Flight) {
    const { moon } = flight.level;
    const hazy = moon % 2 === 1;
    super({ mood: MOODS[moon]!, near: hazy ? 36 : 500, far: hazy ? 230 : 600, sun: [[-26, 15, 15], [-24, 18, 16], [24, 15, 14], [-20, 24, 16]][moon] as [number, number, number], shadow: 30, detail: 2048 });
    this.look = LOOKS[moon]!;
    const land = LANDS[moon]!;
    this.surroundings = studio(
      hazy ? dome(moon === 1 ? '#a8785a' : '#a86a24', MOODS[moon]!.sky, land.low) : dome('#020204', '#0b0c10', land.low, 0.7),
      [[[-90, 60, 50], 60, 60, MOODS[moon]!.sun, hazy ? 5 : 9], [[60, 30, 80], 80, 24, '#aebbd0', hazy ? 0.8 : 0.5]],
    );
    // Tierra firme
    const dirt = soil();
    const ground = new MeshStandardMaterial({ vertexColors: true, map: dirt.map, normalMap: dirt.normalMap, roughness: moon === 2 ? 0.5 : 1, metalness: 0, envMapIntensity: moon === 2 ? 0.8 : 0.25 });
    ground.normalScale.set(0.9, 0.9);
    this.relief = new Relief(flight);
    const near = [18, 17, 15, 13, 11.5, 10, 9, 8, 7, 6.2, 5.4, 4.6, 3.8, 3.2, 2.6, 1.3, 0, -1.3, -2.6, -3.2, -3.8, -4.5, -5.2, -6, -7, -8, -9, -10, -11, -12, -13.2, -14.5, -16, -18, -20, -22.5, -25, -28].toReversed();
    const deep = Array.from({ length: 74 }, (_, i) => -26 - i * 2.2 - i * i * 0.006).toReversed();
    this.scene.add(this.relief.mesh(-50, flight.length + 50, 0.45, near, ground), this.relief.mesh(-190, flight.length + 190, 1.7, deep, ground, 0.35));
    this.space(moon, hazy);

    const [skin, weave] = [panel(), cloth()];
    const steel = (color: string, roughness = 0.75, metalness = 0.6) => new MeshStandardMaterial({ color, map: skin.map, normalMap: skin.normalMap, roughness, metalness, vertexColors: true });
    const plain = (color: string, roughness = 0.6, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness, vertexColors: true });
    const visor = new MeshPhysicalMaterial({ color: '#c8923a', metalness: 1, roughness: 0.12, vertexColors: true });
    const s = this.scene;
    const lit = () => {
      const material = bright();
      material.toneMapped = false;
      return material;
    };
    const suit = new MeshStandardMaterial({ color: '#dcd9d0', roughness: 0.92, normalMap: weave.normalMap, vertexColors: true });
    this.bits = {
      pad: new Prop(s, [{ pieces: [block(1, 0.22, 5, { at: [0, -0.08, 0] })], material: steel('#6e7074') }, { pieces: [-2.44, 2.44].map((z) => block(1, 0.34, 0.12, { at: [0, -0.1, z] })), material: steel('#3f4247') }], 8),
      mark: new Prop(s, [{ tint: true, pieces: [ring(1.5, 0.05, { turn: [Math.PI / 2, 0, 0], scale: [1, 1, 0.2] }), block(0.9, 0.02, 0.09), block(0.09, 0.02, 0.9)], material: plain('#ffffff', 0.8), shadow: false }], 8),
      post: new Prop(s, [{ pieces: [rod(0.05, 0.07, 0.62, { at: [0, 0.31, 0] }, 10), slab(0.2, 0.07, 0.2, 0.02, { at: [0, 0.62, 0] })], material: plain('#33363a', 0.5, 0.6) }], 40),
      lamp: new Prop(s, [{ tint: true, shadow: false, pieces: [rod(0.075, 0.075, 0.12, { at: [0, 0.72, 0] }, 12)], material: lit() }], 40),
      suit: new Prop(s, [
        { pieces: [slab(0.42, 0.56, 0.3, 0.1, { at: [0, 0.98, 0] }), orb(0.2, { at: [0, 1.44, 0] }), ...[-1, 1].flatMap((k) => [pill(0.1, 0.3, { at: [k * 0.12, 0.6, 0], turn: [0.06, 0, k * 0.05] }), pill(0.095, 0.26, { at: [k * 0.14, 0.24, -0.01] }), orb(0.105, { at: [k * 0.27, 1.17, 0] })])], material: suit },
        { pieces: [slab(0.4, 0.62, 0.22, 0.05, { at: [0, 1.1, -0.25] }), slab(0.24, 0.15, 0.1, 0.03, { at: [0, 0.98, 0.18] })], material: steel('#c9c7c0', 0.8, 0.1) },
        { pieces: [-1, 1].map((k) => slab(0.15, 0.1, 0.3, 0.04, { at: [k * 0.145, 0.05, 0.04] })), material: plain('#4a4a4c', 0.85) },
        { pieces: [orb(0.165, { at: [0, 1.45, 0.075], scale: [1, 0.86, 0.9] })], material: visor },
        { tint: true, pieces: [-1, 1].map((k) => ring(0.108, 0.018, { at: [k * 0.13, 0.52, 0], turn: [Math.PI / 2, 0, 0] })), material: plain('#ffffff', 0.7) },
      ], 8),
      arm: new Prop(s, [{ pieces: [pill(0.082, 0.24, { at: [0, 0.17, 0] }), pill(0.075, 0.2, { at: [0, 0.44, 0.03], turn: [0.2, 0, 0] })], material: suit }, { pieces: [orb(0.088, { at: [0, 0.63, 0.06] })], material: plain('#5b5d60', 0.8) }], 16),
      gem: new Prop(s, [{ pieces: [[0, 0, 0, 1.25], [0.2, 0.42, 0.1, 0.8], [-0.26, 0.5, 0.05, 0.7], [0.1, -0.5, 0.2, 0.62]].flatMap(([x, lean, z, h]) => [rod(0.17 * h!, 0.2 * h!, h!, { at: [x!, h! * 0.3 - 0.3, z!], turn: [0.1, 0, -lean!] }, 6), spike(0.17 * h!, 0.3 * h!, { at: [x! + Math.sin(lean!) * h! * 0.65, h! * 0.3 - 0.3 + Math.cos(lean!) * h! * 0.65, z! - 0.07 * h!], turn: [0.1, 0, -lean!] }, 6)]), material: new MeshPhysicalMaterial({ color: '#4f9fb4', emissive: '#1c8fb0', emissiveIntensity: 0.4, roughness: 0.12, metalness: 0.35, clearcoat: 1, flatShading: true, vertexColors: true }) }], 3),
      rock: new Prop(s, [{ pieces: [stone(1, 0.36, 3, 5)], material: new MeshStandardMaterial({ color: '#4a4039', roughness: 0.95, map: dirt.map, normalMap: dirt.normalMap, vertexColors: true }) }], 14),
      target: new Prop(s, [{ shadow: false, pieces: [piece(new RingGeometry(1.3, 1.4, 48), { turn: [-Math.PI / 2, 0, 0] })], material: bright(0.7), tint: true }], 14),
      vent: new Prop(s, [{ pieces: [turned([[0.5, 0.75], [0.62, 0.8], [0.95, 0.5], [1.7, 0.08], [2.3, -0.4]], {}, 24)], material: ground.clone() }], 4),
      boulder: new Prop(s, [{ tint: true, pieces: [stone(1, 0.34, 11, 4, { scale: [1, 0.72, 1] })], material: new MeshStandardMaterial({ roughness: 1, map: dirt.map, normalMap: dirt.normalMap, vertexColors: true }) }], 260),
      base: new Prop(s, [
        { pieces: [rod(1.5, 1.5, 6.2, { at: [0, 1.7, 0], turn: [0, 0, Math.PI / 2] }, 40), ...[-1, 1].map((k) => orb(1.5, { at: [k * 3.1, 1.7, 0], scale: [0.36, 1, 1] }, 40)), rod(0.85, 0.85, 2.4, { at: [1.6, 1.4, 1.5], turn: [Math.PI / 2, 0, 0] }, 28), rod(0.5, 0.5, 0.5, { at: [-1.4, 3.3, 0] }, 24)], material: steel('#d2d0c8', 0.7, 0.15) },
        { pieces: [...[-2.2, 0, 2.2].flatMap((x) => [ring(1.52, 0.05, { at: [x, 1.7, 0], turn: [0, Math.PI / 2, 0] }), strut([x, 0.6, 1], [x, -0.3, 1.5], 0.07), strut([x, 0.6, -1], [x, -0.3, -1.5], 0.07)]), ring(0.88, 0.06, { at: [1.6, 1.4, 2.7] }), slab(0.9, 1.25, 0.08, 0.06, { at: [1.6, 1.32, 2.7] }), strut([-3, 2.8, -0.6], [-3, 6.4, -0.6], 0.05), strut([-3.35, 5.4, -0.6], [-2.65, 5.4, -0.6], 0.025), strut([-3.25, 5.9, -0.6], [-2.75, 5.9, -0.6], 0.025)], material: plain('#54575b', 0.5, 0.7) },
        { pieces: [-2.4, -1.4, -0.4].map((x) => rod(0.26, 0.26, 0.1, { at: [x, 2, 1.46], turn: [Math.PI / 2 - 0.2, 0, 0] })), material: new MeshStandardMaterial({ color: '#241608', emissive: '#ffc27a', emissiveIntensity: 1.6, roughness: 0.2, vertexColors: true }) },
        { pieces: [turned([[0, 0], [0.5, 0.08], [0.95, 0.3], [1.1, 0.5], [1.06, 0.5], [0.48, 0.14], [0, 0.06]], { at: [-1.4, 3.7, 0], turn: [0.7, 0, 0.5] })], material: plain('#8f8e88', 0.7, 0.2) },
      ], 1),
      rover: new Prop(s, [
        { pieces: [slab(2.2, 0.14, 1.1, 0.04, { at: [0, 0.72, 0] }), slab(0.5, 0.42, 0.9, 0.06, { at: [-0.75, 1, 0] }), slab(0.09, 0.62, 0.42, 0.03, { at: [0.0, 1.14, -0.26], turn: [0, 0, 0.12] }), slab(0.09, 0.62, 0.42, 0.03, { at: [0.0, 1.14, 0.26], turn: [0, 0, 0.12] })], material: steel('#bcbab2', 0.6, 0.4) },
        { pieces: [-0.8, 0.8].flatMap((x) => [-0.72, 0.72].flatMap((z) => [ring(0.34, 0.075, { at: [x, 0.4, z] }), rod(0.09, 0.09, 0.18, { at: [x, 0.4, z], turn: [Math.PI / 2, 0, 0] }), ...[0, 1, 2].map((i) => block(0.6, 0.03, 0.05, { at: [x, 0.4, z], turn: [0, 0, i * 1.05] }))])), material: plain('#6b6a66', 0.5, 0.8) },
        { pieces: [strut([0.9, 0.78, 0], [0.9, 1.9, 0], 0.025), turned([[0, 0], [0.2, 0.03], [0.4, 0.14], [0.38, 0.14], [0.18, 0.05], [0, 0.02]], { at: [0.9, 1.9, 0], turn: [0.5, 0, -0.4] })], material: plain('#c79a45', 0.35, 0.9) },
      ], 1),
    };
  }

  /** Lo que hay en el cielo de cada mundo. */
  private space(moon: number, hazy: boolean) {
    const { backdrop } = this;
    const globe = (radius: number, texture: ReturnType<typeof data>, at: Triple, tilt = 0) => {
      const ball = new Mesh(new SphereGeometry(radius, 64, 48), new MeshStandardMaterial({ map: texture, roughness: 1, envMapIntensity: 0, fog: false }));
      ball.position.set(...at);
      ball.rotation.z = tilt;
      ball.rotation.y = 0.6;
      backdrop.add(ball);
      return ball;
    };
    if (hazy) {
      const sky = dome(moon === 1 ? '#8a6a58' : '#8f7450', MOODS[moon]!.sky, MOODS[moon]!.sky);
      backdrop.add(sky);
    } else {
      const rng = createRng(4);
      const [spots, tints] = [[] as number[], [] as number[]];
      for (let i = 0; i < 1500; i++) {
        const [a, h] = [Math.PI * (1 + rng()), rng() ** 1.3 * 1.2 - 0.1];
        spots.push(Math.cos(a) * Math.cos(h) * 480, Math.sin(h) * 480, Math.sin(a) * Math.cos(h) * 480);
        // La mayoría casi no se ven; unas pocas destacan.
        const k = 0.05 + rng() ** 9 * 1.3;
        tints.push(k, k * (0.93 + rng() * 0.07), k * (0.88 + rng() * 0.18));
      }
      const geometry = new BufferGeometry();
      geometry.setAttribute('position', new BufferAttribute(new Float32Array(spots), 3));
      geometry.setAttribute('color', new BufferAttribute(new Float32Array(tints), 3));
      backdrop.add(new Points(geometry, new PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, fog: false })));
    }
    if (moon === 0) globe(15, earth(), [88, 82, -420], 0.4);
    if (moon === 2) globe(34, jupiter(), [92, 84, -430], 0.12);
    if (moon === 1) {
      const sun = new Mesh(new SphereGeometry(1.6, 24, 16), bright());
      (sun.material as ReturnType<typeof bright>).color.set('#fff4e0').multiplyScalar(5);
      (sun.material as ReturnType<typeof bright>).vertexColors = false;
      (sun.material as ReturnType<typeof bright>).fog = false;
      sun.position.set(-52, 62, -160);
      backdrop.add(sun);
    }
    if (moon === 3) {
      const ball = globe(20, saturn(), [44, 56, -165], 0.4);
      const halo = new Mesh(new RingGeometry(1.35, 2.15, 96), new MeshStandardMaterial({ color: '#c9ac74', transparent: true, opacity: 0.5, side: DoubleSide, fog: false }));
      halo.rotation.x = -1.32;
      halo.scale.setScalar(20);
      ball.add(halo);
      for (const child of [ball, halo]) {
        const material = child.material as MeshStandardMaterial;
        material.transparent = true;
        material.opacity = 0.42;
      }
    }
    this.scene.add(backdrop);
  }

  begin() { for (const b of Object.values(this.bits)) b.begin(); }
  flush() { for (const b of Object.values(this.bits)) b.flush(); }
}
