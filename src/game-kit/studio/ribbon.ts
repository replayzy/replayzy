import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Mesh, MeshStandardMaterial } from 'three';
import type { Material } from 'three';
import { fbm, ridge } from './noise';
import { surface } from './surface';
import type { Surface } from './surface';

/** Un punto del terreno: sitio, color lineal y dos números para el material. */
export type Spot = { x: number; y: number; r: number; g: number; b: number; m: number; n: number };

/** Banda de terreno que avanza con quien juega. Cada fila se calcula una sola vez, al entrar por delante. */
export class Ribbon<T extends Material = Material> {
  readonly mesh: Mesh<BufferGeometry, T>;
  private first = Number.NaN;
  private readonly rows: number;
  private readonly cols: number;
  private readonly step: number;
  private readonly shape: (d: number, col: number, out: Spot) => void;
  private readonly spots: Float32Array;
  private readonly arrays;
  private readonly spot: Spot = { x: 0, y: 0, r: 1, g: 1, b: 1, m: 0, n: 0 };

  constructor(material: T, { rows, cols, step }: { rows: number; cols: number; step: number }, shape: (d: number, col: number, out: Spot) => void) {
    this.rows = rows;
    this.cols = cols;
    this.step = step;
    this.shape = shape;
    const count = rows * cols;
    this.spots = new Float32Array(count * 3);
    this.arrays = { position: this.spots, normal: new Float32Array(count * 3), color: new Float32Array(count * 3), uv: new Float32Array(count * 2), brew: new Float32Array(count * 2) };
    const geometry = new BufferGeometry();
    for (const [name, array] of Object.entries(this.arrays)) geometry.setAttribute(name, new BufferAttribute(array, array.length / count).setUsage(DynamicDrawUsage));
    const index: number[] = [];
    for (let i = 0; i < rows - 1; i++) for (let k = 0; k < cols - 1; k++) {
      const a = i * cols + k;
      index.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols);
    }
    geometry.setIndex(index);
    this.mesh = new Mesh(geometry, material);
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
  }

  /** `from` es lo más atrás que hace falta, en metros. */
  update(from: number) {
    const first = Math.floor(from / this.step);
    if (first === this.first) return;
    const { rows, cols, arrays, spot, step } = this;
    const moved = first - this.first;
    const kept = moved > 0 && moved < rows ? rows - moved : 0;
    if (kept) for (const array of Object.values(arrays)) {
      const wide = (array.length / rows) * moved;
      array.copyWithin(0, wide);
    }
    this.first = first;
    for (let i = kept; i < rows; i++) for (let k = 0; k < cols; k++) {
      const d = (first + i) * step;
      const at = i * cols + k;
      this.shape(d, k, spot);
      arrays.position.set([spot.x, spot.y, -d], at * 3);
      arrays.color.set([spot.r, spot.g, spot.b], at * 3);
      arrays.uv.set([spot.x, d], at * 2);
      arrays.brew.set([spot.m, spot.n], at * 2);
    }
    for (let i = Math.max(0, kept - 1); i < rows; i++) for (let k = 0; k < cols; k++) this.lean(i, k);
    for (const name of Object.keys(arrays)) this.mesh.geometry.getAttribute(name).needsUpdate = true;
  }
  private lean(i: number, k: number) {
    const { rows, cols, spots: p } = this;
    const [l, r] = [(i * cols + Math.max(0, k - 1)) * 3, (i * cols + Math.min(cols - 1, k + 1)) * 3];
    const [n, f] = [(Math.max(0, i - 1) * cols + k) * 3, (Math.min(rows - 1, i + 1) * cols + k) * 3];
    const [ax, ay, az] = [p[r]! - p[l]!, p[r + 1]! - p[l + 1]!, p[r + 2]! - p[l + 2]!];
    const [bx, by, bz] = [p[f]! - p[n]!, p[f + 1]! - p[n + 1]!, p[f + 2]! - p[n + 2]!];
    const [x, y, z] = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
    const size = Math.hypot(x, y, z) || 1;
    this.arrays.normal.set([x / size, y / size, z / size], (i * cols + k) * 3);
  }
}

/** Pared de roca en capas; el color lo ponen los vértices. */
export const cliffSkin = () => surface('acantilado', {
  size: 512, depth: 10,
  height: (u, v) => fbm(u * 3, v * 14, 5, { period: 0, gain: 0.55 }) * 0.55 + ridge(u * 6, v * 9, 4) * 0.45,
  color: (u, v, h) => { const k = 0.55 + (h - 0.5) * 0.9 + (fbm(u * 0.7 + 3, v * 11, 3) - 0.5) * 0.55; return [k, k * 0.98, k * 0.95]; },
});

/** Suelo con dos texturas: la suya donde es llano y roca donde se empina. `m` dice cuánta nieve hay, que alisa y aclara; `n`, si está pisada por la máquina. */
export function terrain(ground: Surface, cliff: Surface, { scale = 0.25, steep = [0.18, 0.42], roughness = 1 }: { scale?: number; steep?: readonly [number, number]; roughness?: number } = {}) {
  const material = new MeshStandardMaterial({ map: ground.map, normalMap: ground.normalMap, roughness, vertexColors: true });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { cliffMap: { value: cliff.map }, cliffBump: { value: cliff.normalMap } });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 brew; varying vec3 landAt; varying vec3 landUp; varying vec2 snowed;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv = uv * ${scale.toFixed(3)}; vNormalMapUv = vMapUv;`)
      .replace('#include <project_vertex>', '#include <project_vertex>\nlandAt = position; landUp = normal; snowed = brew;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 landAt; varying vec3 landUp; varying vec2 snowed; uniform sampler2D cliffMap, cliffBump;')
      .replace('#include <map_fragment>', `
        vec2 wall = vec2(landAt.z + landAt.x * .5, landAt.y * 1.6) * .19;
        float sheer = smoothstep(${steep[0].toFixed(3)}, ${steep[1].toFixed(3)}, 1. - normalize(landUp).y + (texture2D(map, vMapUv * .37).r - .5) * .25);
        vec3 flat0 = texture2D(map, vMapUv).rgb * mix(vec3(1.), texture2D(map, vMapUv * .21).rgb * 1.35, .6);
        flat0 = mix(flat0, vec3(.9) + (texture2D(map, vMapUv * .5).rgb - .72) * .2, snowed.x);
        vec3 rock0 = texture2D(cliffMap, wall).rgb * mix(vec3(1.), texture2D(cliffMap, wall * vec2(3.7, 2.9) + .3).rgb * 1.7, .7);
        diffuseColor.rgb *= mix(flat0, rock0, sheer);`)
      .replace('#include <normal_fragment_maps>', `
        vec3 bump = mix(mix(texture2D(normalMap, vNormalMapUv).xyz, vec3(.5, .5, 1.), snowed.x * .72), mix(texture2D(cliffBump, wall).xyz, texture2D(cliffBump, wall * vec2(3.7, 2.9) + .3).xyz, .5), sheer) * 2. - 1.;
        float comb = landAt.x * 30.;
        bump.x += sin(comb) * .27 * snowed.y * smoothstep(1.4, .3, fwidth(comb));
        normal = normalize(tbn * bump);`);
  };
  material.customProgramCacheKey = () => `terreno--${scale}--${steep.join()}`;
  return material;
}
