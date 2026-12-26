import type { Object3D } from 'three';
import { Batch, bright } from './batch';
import { box } from './parts';

interface Spark { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; time: number; size: number; color: string }
interface Burst { count: number; color: string | readonly string[]; speed?: number; size?: number; life?: number; up?: number }

/** Partículas en 3D: cubitos que saltan, caen y encogen. Solo adornan, así que usan azar normal. */
export class Sparks {
  private list: Spark[] = [];
  private readonly batch: Batch;
  private readonly max: number;
  private readonly gravity: number;

  constructor(parent: Object3D, { max = 220, gravity = 14 } = {}) {
    this.max = max;
    this.gravity = gravity;
    this.batch = new Batch(parent, box([1, 1, 1], '#ffffff'), max, { material: bright(), shadow: false });
  }

  burst(x: number, y: number, z: number, { count, color, speed = 5, size = 0.2, life = 0.6, up = 3 }: Burst) {
    for (let i = 0; i < count && this.list.length < this.max; i++) {
      const angle = Math.random() * Math.PI * 2;
      const push = speed * (0.3 + Math.random() * 0.7);
      this.list.push({
        x, y, z, vx: Math.cos(angle) * push, vz: Math.sin(angle) * push, vy: up * (0.4 + Math.random()),
        life: life * (0.6 + Math.random() * 0.6), time: 0, size: size * (0.6 + Math.random() * 0.8),
        color: typeof color === 'string' ? color : color[i % color.length]!,
      });
    }
  }

  update(dt: number) {
    for (const spark of this.list) {
      spark.time += dt;
      spark.vy -= this.gravity * dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      spark.z += spark.vz * dt;
    }
    this.list = this.list.filter((spark) => spark.time < spark.life);
  }

  render() {
    this.batch.begin();
    for (const { x, y, z, time, life, size, color } of this.list) {
      this.batch.put(x, y, z, { s: size * (1 - time / life), rx: time * 7, ry: time * 9, color });
    }
    this.batch.flush();
  }
}
