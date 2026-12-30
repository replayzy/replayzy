import {
  BoxGeometry, BufferAttribute, CapsuleGeometry, Color, ConeGeometry, CylinderGeometry, Euler, ExtrudeGeometry, IcosahedronGeometry, LatheGeometry, Matrix4, Quaternion, Shape, SphereGeometry, TorusGeometry, TubeGeometry, CatmullRomCurve3, Vector2, Vector3,
} from 'three';
import type { BufferGeometry, Material, MeshStandardMaterial, Object3D } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { Batch } from '../three/batch';
import { fbm } from './noise';

export type Triple = readonly [number, number, number];
export interface Pose { at?: Triple; turn?: Triple; scale?: Triple | number; color?: string }
export type Piece = BufferGeometry;

/** Coordenadas de textura en metros, según hacia dónde mira cada cara: la textura nunca se estira. */
function wrapUv(geometry: BufferGeometry) {
  const [spots, normals] = [geometry.getAttribute('position'), geometry.getAttribute('normal')];
  const uv = new Float32Array(spots.count * 2);
  for (let i = 0; i < spots.count; i += 3) {
    const sum = [0, 0, 0];
    for (let k = 0; k < 3; k++) [normals.getX(i + k), normals.getY(i + k), normals.getZ(i + k)].forEach((n, axis) => (sum[axis]! += n));
    const [x, y, z] = sum.map(Math.abs) as [number, number, number];
    for (let k = 0; k < 3; k++) {
      const p = [spots.getX(i + k), spots.getY(i + k), spots.getZ(i + k)] as const;
      uv.set(y >= x && y >= z ? [p[0], p[2]] : x >= z ? [p[2], p[1]] : [p[0], p[1]], (i + k) * 2);
    }
  }
  geometry.setAttribute('uv', new BufferAttribute(uv, 2));
}

/** Coloca una forma y la deja lista para unirse a otras. `own` conserva sus coordenadas de textura. */
export function piece(source: BufferGeometry, { at = [0, 0, 0], turn = [0, 0, 0], scale = 1, color = '#ffffff' }: Pose = {}, own = false): Piece {
  const geometry = source.index ? source.toNonIndexed() : source;
  const size = typeof scale === 'number' ? ([scale, scale, scale] as const) : scale;
  geometry.applyMatrix4(new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn)), new Vector3(...size)));
  for (const name of Object.keys(geometry.attributes)) if (!['position', 'normal', 'uv'].includes(name)) geometry.deleteAttribute(name);
  if (!own) wrapUv(geometry);
  const { r, g, b } = new Color(color);
  const { count } = geometry.getAttribute('position');
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) colors.set([r, g, b], i * 3);
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  geometry.clearGroups();
  return geometry;
}
export const join = (pieces: readonly Piece[]): BufferGeometry => mergeGeometries([...pieces])!;

export const block = (w: number, h: number, d: number, pose?: Pose) => piece(new BoxGeometry(w, h, d), pose);
/** Caja con los cantos matados: atrapa la luz como una pieza de verdad. */
export const slab = (w: number, h: number, d: number, bevel: number, pose?: Pose) => piece(new RoundedBoxGeometry(w, h, d, 2, Math.min(bevel, w / 2.01, h / 2.01, d / 2.01)), pose);
export const rod = (top: number, bottom: number, height: number, pose?: Pose, sides = 20) => piece(new CylinderGeometry(top, bottom, height, sides), pose);
export const orb = (radius: number, pose?: Pose, detail = 24) => piece(new SphereGeometry(radius, detail, Math.ceil(detail * 0.7)), pose);
export const spike = (radius: number, height: number, pose?: Pose, sides = 16) => piece(new ConeGeometry(radius, height, sides), pose);
export const pill = (radius: number, length: number, pose?: Pose) => piece(new CapsuleGeometry(radius, length, 5, 12), pose);
export const ring = (radius: number, thick: number, pose?: Pose, arc = Math.PI * 2) => piece(new TorusGeometry(radius, thick, 8, 40, arc), pose);
/** Perfil que gira alrededor del eje: vasos, toberas, antenas. */
export const turned = (profile: readonly (readonly [number, number])[], pose?: Pose, sides = 32) => piece(new LatheGeometry(profile.map(([x, y]) => new Vector2(x, y)), sides), pose);
/** Barra entre dos puntos. */
export function strut(from: Triple, to: Triple, radius: number, color?: string): Piece {
  const [a, b] = [new Vector3(...from), new Vector3(...to)];
  const way = b.clone().sub(a);
  const turn = new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way.clone().normalize()));
  const mid = a.add(b).multiplyScalar(0.5);
  return piece(new CylinderGeometry(radius, radius, way.length(), 10), { at: [mid.x, mid.y, mid.z], turn: [turn.x, turn.y, turn.z], ...(color ? { color } : {}) });
}
export const cable = (points: readonly Triple[], radius: number, pose?: Pose) => piece(new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), points.length * 6, radius, 7), pose);
/** Silueta con grosor. `z` crece hacia quien mira. */
export function cut(points: readonly (readonly [number, number])[], depth: number, bevel: number, pose?: Pose): Piece {
  const shape = new Shape(points.map(([x, y]) => new Vector2(x, y)));
  const geometry = new ExtrudeGeometry(shape, { depth: Math.max(0.001, depth - bevel * 2), bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 8 });
  return piece(geometry.translate(0, 0, -depth / 2 + bevel), pose);
}
/** Piedra: una esfera abollada con ruido. */
export function stone(radius: number, rough: number, seed: number, detail: number, pose?: Pose): Piece {
  const source = new IcosahedronGeometry(1, detail);
  source.deleteAttribute('normal');
  source.deleteAttribute('uv');
  const geometry = mergeVertices(source, 1e-4);
  const spots = geometry.getAttribute('position');
  for (let i = 0; i < spots.count; i++) {
    const [x, y, z] = [spots.getX(i), spots.getY(i), spots.getZ(i)];
    const grow = radius * (1 + (fbm(x * 1.6 + seed * 7 + 9, y * 1.6 + 9, 4, { z: z * 1.6 + 9 }) - 0.5) * 2 * rough);
    spots.setXYZ(i, x * grow, y * grow, z * grow);
  }
  geometry.computeVertexNormals();
  return piece(geometry, pose);
}

type Put = NonNullable<Parameters<Batch['put']>[3]>;
/** Muchas copias de un objeto hecho con varios materiales. El color de `put` solo tiñe los de `tinted`. */
export class Prop {
  private readonly layers: { batch: Batch; tint: boolean }[];
  constructor(parent: Object3D, layers: readonly { pieces: readonly Piece[]; material: Material; tint?: boolean; shadow?: boolean }[], max = 1) {
    this.layers = layers.map(({ pieces, material, tint = false, shadow = true }) => ({ tint, batch: new Batch(parent, join(pieces), max, { material, shadow }) }));
  }
  /** Las mallas, por si hay que esconderlas de un reflejo. */
  get meshes() {
    return this.layers.map(({ batch }) => batch.mesh);
  }
  begin() {
    for (const { batch } of this.layers) batch.begin();
  }
  put(x: number, y: number, z: number, { color, ...pose }: Put = {}) {
    for (const { batch, tint } of this.layers) batch.put(x, y, z, tint && color ? { ...pose, color } : pose);
  }
  flush() {
    for (const { batch } of this.layers) batch.flush();
  }
}

/** Para cajas de lado 1 que `put` estira: la textura se mide después de estirar y no se deforma. */
export function fitted<T extends MeshStandardMaterial>(material: T, density = 1): T {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
      #ifdef USE_INSTANCING
      vec3 boxAt = position * vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)) * ${density.toFixed(3)};
      vec3 boxWay = abs(normal);
      vec2 boxUv = boxWay.y > .5 ? boxAt.xz : boxWay.x > .5 ? boxAt.zy : boxAt.xy;
      #ifdef USE_MAP
      vMapUv = boxUv;
      #endif
      #ifdef USE_NORMALMAP
      vNormalMapUv = boxUv;
      #endif
      #ifdef USE_ROUGHNESSMAP
      vRoughnessMapUv = boxUv;
      #endif
      #endif`);
  };
  material.customProgramCacheKey = () => `medida--${density}`;
  return material;
}
