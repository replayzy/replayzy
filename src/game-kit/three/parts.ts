import { BoxGeometry, BufferAttribute, Color, ConeGeometry, CylinderGeometry, Euler, IcosahedronGeometry, Matrix4, Quaternion, SphereGeometry, Vector3 } from 'three';
import type { BufferGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type Triple = readonly [number, number, number];
export type Part = BufferGeometry;

const ZERO: Triple = [0, 0, 0];

/** Pinta una pieza y la coloca. El color va en los vértices: así un modelo entero es una sola malla. */
function place(source: BufferGeometry, color: string, at: Triple, turn: Triple, scale: Triple): Part {
  const geometry = source.index ? source.toNonIndexed() : source;
  geometry.deleteAttribute('uv');
  geometry.applyMatrix4(new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn)), new Vector3(...scale)));
  const { r, g, b } = new Color(color);
  const { count } = geometry.getAttribute('position');
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) colors.set([r, g, b], i * 3);
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  return geometry;
}

const ONE: Triple = [1, 1, 1];
export const box = (size: Triple, color: string, at = ZERO, turn = ZERO): Part => place(new BoxGeometry(...size), color, at, turn, ONE);
/** Esfera, u ovoide si se dan tres radios. */
export const ball = (radius: number | Triple, color: string, at = ZERO, turn = ZERO, detail = 12): Part =>
  place(new SphereGeometry(1, detail, Math.ceil(detail * 0.7)), color, at, turn, typeof radius === 'number' ? [radius, radius, radius] : radius);
/** Roca o copa de árbol: caras planas. */
export const rock = (radius: number | Triple, color: string, at = ZERO, turn = ZERO): Part => {
  const part = place(new IcosahedronGeometry(1, 0), color, at, turn, typeof radius === 'number' ? [radius, radius, radius] : radius);
  part.computeVertexNormals();
  return part;
};
export const tube = (top: number, bottom: number, height: number, color: string, at = ZERO, turn = ZERO, sides = 12): Part =>
  place(new CylinderGeometry(top, bottom, height, sides), color, at, turn, ONE);
export const cone = (radius: number, height: number, color: string, at = ZERO, turn = ZERO, sides = 8): Part =>
  place(new ConeGeometry(radius, height, sides), color, at, turn, ONE);

/** Une las piezas en una sola geometría. */
export const fuse = (parts: Part[]): BufferGeometry => mergeGeometries(parts)!;
