import { Color, DynamicDrawUsage, Euler, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, Quaternion, Vector3 } from 'three';
import type { BufferGeometry, Material, Object3D } from 'three';

/** Material común: usa los colores de los vértices. */
export const solid = () => new MeshLambertMaterial({ vertexColors: true });
/** Sin sombras: luces, monedas y efectos. */
export const bright = (opacity = 1) => new MeshBasicMaterial({ vertexColors: true, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });

const position = new Vector3();
const rotation = new Quaternion();
const euler = new Euler();
const scale = new Vector3();
const matrix = new Matrix4();
const tint = new Color();

interface Put { rx?: number; ry?: number; rz?: number; s?: number; sx?: number; sy?: number; sz?: number; color?: string }

/**
 * Muchas copias de un modelo en una sola llamada a la gráfica. Se usa como un
 * lienzo: `begin()`, un `put()` por copia y `flush()` en cada fotograma.
 */
export class Batch {
  readonly mesh: InstancedMesh;
  private readonly max: number;
  private count = 0;

  constructor(parent: Object3D, geometry: BufferGeometry, max: number, { material = solid(), shadow = true }: { material?: Material; shadow?: boolean } = {}) {
    this.mesh = new InstancedMesh(geometry, material, max);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = this.mesh.receiveShadow = shadow;
    this.max = max;
    // Reserva los colores desde el principio: el material los necesita ya al compilarse.
    this.mesh.setColorAt(0, tint.set('#fff'));
    parent.add(this.mesh);
  }

  begin() {
    this.count = 0;
  }

  put(x: number, y: number, z: number, { rx = 0, ry = 0, rz = 0, s = 1, sx = 1, sy = 1, sz = 1, color = '#ffffff' }: Put = {}) {
    if (this.count >= this.max) return;
    matrix.compose(position.set(x, y, z), rotation.setFromEuler(euler.set(rx, ry, rz, 'YXZ')), scale.set(s * sx, s * sy, s * sz));
    this.mesh.setMatrixAt(this.count, matrix);
    this.mesh.setColorAt(this.count, tint.set(color));
    this.count += 1;
  }

  flush() {
    this.mesh.count = this.count;
    this.mesh.visible = this.count > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor!.needsUpdate = true;
  }
}

/** Una malla suelta con sombra. */
export function model(geometry: BufferGeometry, material: Material = solid()): Mesh {
  const mesh = new Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
