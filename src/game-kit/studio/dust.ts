import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, NormalBlending, AdditiveBlending, Points, ShaderMaterial } from 'three';
import type { Object3D } from 'three';

interface Grain { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; time: number; size: number; grow: number; alpha: number; r: number; g: number; b: number }
interface Puff { count: number; color: string | readonly string[]; speed?: number; size?: number; grow?: number; life?: number; up?: number; alpha?: number; spread?: number; drift?: Triple }
type Triple = readonly [number, number, number];
const paint = new Color();

/** Humo, polvo y chispas: manchas suaves que siempre miran a la cámara. Solo adornan. */
export class Dust {
  readonly points: Points;
  private list: Grain[] = [];
  private readonly spots;
  private readonly tints;
  private readonly sizes;

  constructor(parent: Object3D, private readonly max = 400, private readonly gravity = 0, private readonly drag = 0, light = false) {
    const geometry = new BufferGeometry();
    this.spots = new BufferAttribute(new Float32Array(max * 3), 3).setUsage(DynamicDrawUsage);
    this.tints = new BufferAttribute(new Float32Array(max * 4), 4).setUsage(DynamicDrawUsage);
    this.sizes = new BufferAttribute(new Float32Array(max), 1).setUsage(DynamicDrawUsage);
    geometry.setAttribute('position', this.spots).setAttribute('tint', this.tints).setAttribute('size', this.sizes);
    this.points = new Points(geometry, new ShaderMaterial({
      transparent: true, depthWrite: false, blending: light ? AdditiveBlending : NormalBlending, uniforms: { tall: { value: 800 } },
      vertexShader: 'attribute vec4 tint; attribute float size; uniform float tall; varying vec4 ink; void main() { ink = tint; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = size * tall * projectionMatrix[1][1] * .5 / -p.z; }',
      fragmentShader: 'varying vec4 ink; void main() { float d = length(gl_PointCoord - .5) * 2.; float a = ink.a * smoothstep(1., 0., d); if (a < .004) discard; gl_FragColor = vec4(ink.rgb, a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }',
    }));
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
    parent.add(this.points);
  }

  burst(x: number, y: number, z: number, { count, color, speed = 3, size = 0.6, grow = 1, life = 0.8, up = 1, alpha = 0.5, spread = 0, drift = [0, 0, 0] }: Puff) {
    for (let i = 0; i < count && this.list.length < this.max; i++) {
      const a = Math.random() * Math.PI * 2;
      const push = speed * (0.25 + Math.random() * 0.75);
      paint.set(typeof color === 'string' ? color : color[i % color.length]!);
      this.list.push({
        x: x + (Math.random() - 0.5) * spread, y: y + (Math.random() - 0.5) * spread * 0.4, z: z + (Math.random() - 0.5) * spread,
        vx: Math.cos(a) * push + drift[0], vz: Math.sin(a) * push + drift[2], vy: up * (0.3 + Math.random() * 0.9) + drift[1],
        life: life * (0.6 + Math.random() * 0.7), time: 0, size: size * (0.6 + Math.random() * 0.8), grow, alpha, r: paint.r, g: paint.g, b: paint.b,
      });
    }
  }

  update(dt: number) {
    const slow = Math.exp(-this.drag * dt);
    for (const p of this.list) {
      p.time += dt;
      p.vy -= this.gravity * dt;
      p.vx *= slow;
      p.vy *= slow;
      p.vz *= slow;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.size += p.grow * dt;
    }
    this.list = this.list.filter((p) => p.time < p.life);
  }

  render() {
    this.list.forEach((p, i) => {
      const t = p.time / p.life;
      this.spots.setXYZ(i, p.x, p.y, p.z);
      this.tints.setXYZW(i, p.r, p.g, p.b, p.alpha * Math.min(1, t * 8) * (1 - t));
      this.sizes.setX(i, p.size);
    });
    this.points.geometry.setDrawRange(0, this.list.length);
    for (const attribute of [this.spots, this.tints, this.sizes]) attribute.needsUpdate = true;
  }
}
