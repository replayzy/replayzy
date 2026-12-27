import { between, clamp, createRng, damp } from '@/game-kit/math';
import type { Rng } from '@/game-kit/math';

/** 1 unidad = 1 metro de altura; el marcador cuenta cada dos. */
const GRAVITY = 21;
export const PLACE = 220;
export type PropKind = 'net' | 'cracker' | 'hay' | 'cow' | 'balloon' | 'ring' | 'star' | 'ufo' | 'storm';
export interface Prop { x: number; y: number; kind: PropKind; used: boolean }
export type FlightEvent = { type: PropKind | 'angle' | 'fire' | 'perfect' | 'flap' | 'bounce' | 'stop'; x: number; y: number; force?: number };

/** Ángulo, potencia y aleteos: llegar lo más lejos posible. */
export class Flight {
  phase: 'angle' | 'power' | 'fly' | 'ufo' = 'angle';
  angle = 0.7;
  power = 0;
  x = 0;
  y = 1.2;
  vx = 0;
  vy = 0;
  spin = 0;
  flaps: number;
  readonly most: number;
  top = 0;
  clock = 0;
  over = false;
  props: Prop[] = [];
  readonly events: FlightEvent[] = [];
  readonly counts = { balloons: 0, nets: 0, stars: 0, ufos: 0, perfect: 0 };
  private next = 24;
  private rest = 0;
  private ride = 0;
  private readonly rng: Rng;
  private readonly up: { cannon: number; belly: number; air: number; luck: number };

  constructor(seed: number, { cannon = 0, wings = 0, belly = 0, air = 0, luck = 0 } = {}) {
    this.rng = createRng(seed);
    this.up = { cannon, belly, air, luck };
    this.most = this.flaps = 5 + wings;
    this.grow(100);
  }

  get metres() {
    return Math.max(0, Math.floor(this.x * 0.9));
  }

  private emit(type: FlightEvent['type'], extra: Partial<FlightEvent> = {}) {
    this.events.push({ type, x: this.x, y: this.y, ...extra });
  }

  private grow(until: number) {
    const { rng } = this;
    while (this.next < until) {
      const roll = rng();
      const luck = this.up.luck * 0.025;
      const ground: PropKind | null = roll < 0.24 + luck ? 'net' : roll < 0.4 + luck * 2 ? 'cracker' : roll < 0.52 + luck * 2 ? 'cow' : roll < 0.66 + luck ? 'hay' : null;
      if (ground) this.props.push({ x: this.next, y: 0, kind: ground, used: false });
      const sky = rng();
      const y = between(rng, 4, 17);
      const x = this.next + between(rng, 1.5, 6.5);
      this.props.push({ x, y, kind: sky < 0.52 ? 'balloon' : sky < 0.8 ? 'ring' : 'star', used: false });
      if (rng() < 0.5) {
        const [bx, by] = [this.next, between(rng, 6, 34)];
        for (let i = 0; i < 5; i++) this.props.push({ x: bx + i * 1.5, y: by + Math.sin(i * 0.8) * 1.4, kind: 'star', used: false });
      }
      // Muy arriba también pasan cosas.
      if (rng() < 0.4) this.props.push({ x: this.next + 3, y: between(rng, 20, 60), kind: rng() < 0.5 ? 'balloon' : 'ring', used: false });
      if (rng() < 0.07 + luck && this.next > 60) this.props.push({ x: this.next + 5, y: between(rng, 14, 30), kind: 'ufo', used: false });
      if (rng() < 0.12 && this.next > 90) this.props.push({ x: this.next + 4, y: between(rng, 9, 24), kind: 'storm', used: false });
      this.next += between(rng, 5, 9);
    }
  }

  tap() {
    if (this.phase === 'angle') {
      this.phase = 'power';
      this.clock = 0;
      this.emit('angle');
    } else if (this.phase === 'power') this.fire();
    else if (this.phase === 'fly' && this.flaps > 0 && this.y > 0.2 && !this.over) {
      this.flaps -= 1;
      this.vy = Math.max(this.vy, 0) + 8;
      this.vx += 1.8;
      this.emit('flap');
    }
  }

  private fire() {
    const perfect = this.power > 0.93;
    const force = (14 + this.power * 19) * (1 + this.up.cannon * 0.09) * (perfect ? 1.12 : 1);
    this.phase = 'fly';
    this.vx = Math.cos(this.angle) * force;
    this.vy = Math.sin(this.angle) * force;
    this.x = Math.cos(this.angle) * 2.6;
    this.y = 1.2 + Math.sin(this.angle) * 2.6;
    this.emit('fire');
    if (!perfect) return;
    this.counts.perfect += 1;
    this.emit('perfect');
  }

  step(dt: number) {
    if (this.over) return;
    this.clock += dt;
    if (this.phase === 'angle') {
      this.angle = 0.72 + Math.sin(this.clock * 2.3) * 0.56;
      return;
    }
    if (this.phase === 'power') {
      this.power = 0.5 - Math.cos(this.clock * 4.2) * 0.5;
      return;
    }
    this.grow(this.x + 80);
    if (this.phase === 'ufo') {
      // El platillo te lleva un rato y te suelta con impulso.
      this.ride -= dt;
      this.x += 27 * dt;
      this.y += 3 * dt;
      this.spin += dt * 2;
      if (this.ride <= 0) {
        this.phase = 'fly';
        this.vx = 23;
        this.vy = 9;
      }
      return;
    }
    this.vy -= GRAVITY * dt;
    this.vx *= 1 - (0.06 - this.up.air * 0.009) * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.top = Math.max(this.top, this.y);
    this.spin -= (this.vx / 4.4) * dt;
    for (const prop of this.props) if (!prop.used && Math.abs(prop.x - this.x) < 3) this.touch(prop);
    this.props = this.props.filter((prop) => prop.x > this.x - 40);
    if (this.y <= 0) {
      this.y = 0;
      if (Math.abs(this.vy) > 2.2) {
        this.emit('bounce', { force: Math.abs(this.vy) });
        this.vy *= -(0.5 + this.up.belly * 0.045);
        this.vx *= 0.76 + this.up.belly * 0.022;
      } else {
        this.vy = 0;
        this.vx = damp(this.vx, 0, 2.6, dt);
      }
    }
    this.rest = this.y === 0 && this.vx < 0.5 ? this.rest + dt : 0;
    if (this.rest < 0.4) return;
    this.over = true;
    this.emit('stop');
  }

  private touch(prop: Prop) {
    const [dx, dy] = [Math.abs(prop.x - this.x), Math.abs(prop.y - this.y)];
    const { kind } = prop;
    if (kind === 'balloon' || kind === 'ring' || kind === 'star' || kind === 'ufo' || kind === 'storm') {
      const reach = kind === 'star' ? 1.25 : kind === 'ufo' ? 2 : 1.35;
      if (dx > reach || dy > reach) return;
      prop.used = true;
      if (kind === 'balloon') {
        this.vy = Math.max(this.vy, 0) + 10;
        this.counts.balloons += 1;
      } else if (kind === 'ring') {
        this.vx += 5.6;
        this.flaps = Math.min(this.most, this.flaps + 1);
      } else if (kind === 'star') this.counts.stars += 1;
      else if (kind === 'storm') {
        this.vx *= 0.7;
        this.vy = -6;
      } else {
        this.phase = 'ufo';
        this.ride = 1.5;
        this.counts.ufos += 1;
      }
    } else {
      if (dx > 1.35 || this.y > 1.3 || this.vy > 0) return;
      prop.used = true;
      if (kind === 'net') {
        this.vy = Math.max(13, -this.vy * 0.96);
        this.vx += 1.6;
        this.counts.nets += 1;
      } else if (kind === 'cracker') {
        this.vy = 16;
        this.vx += 7;
      } else if (kind === 'cow') {
        this.vy = clamp(-this.vy * 0.8, 9, 16);
        this.vx += 3;
      } else {
        this.vx *= 0.45;
        this.vy *= -0.25;
      }
    }
    this.emit(kind, { x: prop.x, y: prop.y });
  }
}
