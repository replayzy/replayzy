import { between, clamp, damp, pick } from '@/game-kit';
import type { Rng } from '@/game-kit';

/** Largo de un tramo de carretera, en metros. */
export const SEG = 5;
export const STAGE = 2100;
export const STAGES = 5;
export const HALF = 5.6;
/** Media anchura en la plaza del peaje, donde se elige camino. */
const WIDE = 10.6;
const PLAZA = 190;
export const LANES = [-3.7, 0, 3.7] as const;
const CLOCK = 44;

export const PLACES = [
  { name: 'La Costa', end: 'el mar' },
  { name: 'El Desierto', end: 'el gran cañón' },
  { name: 'Los Pinos', end: 'la cabaña del lago' },
  { name: 'La Ciudad', end: 'el centro' },
  { name: 'Puerto Nevado', end: 'la cima' },
  { name: 'Neón', end: 'la fiesta' },
] as const;
/** Desde cada sitio, adónde llevan la izquierda y la derecha. La derecha es más difícil y puntúa más. */
const FORKS: readonly (readonly [number, number])[] = [[1, 2], [2, 3], [1, 4], [0, 5], [2, 5], [1, 4]];

export type CarKind = 'sedan' | 'van' | 'taxi' | 'truck' | 'ramp' | 'police';
const LENGTH: Record<CarKind, number> = { sedan: 4.4, van: 4.8, taxi: 4.4, truck: 11, ramp: 9, police: 4.5 };
export interface Car { kind: CarKind; z: number; x: number; to: number; speed: number; color: number; passed: boolean; hit: number }
export interface Loot { kind: 'tape' | 'nitro'; z: number; x: number; y: number; gone: boolean }
export type DriveEvent =
  | { type: 'pass'; close: boolean; points: number } | { type: 'bump'; hard: boolean } | { type: 'tape' | 'can' | 'nitro' | 'jump' | 'police' | 'late' }
  | { type: 'land'; points: number } | { type: 'toll'; place: number; extra: number; hard: boolean } | { type: 'goal'; bonus: number };

const smooth = (t: number) => {
  const k = clamp(t, 0, 1);
  return k * k * (3 - 2 * k);
};

/** Cinco etapas de carretera, tráfico y reloj. No dibuja nada. */
export class Drive {
  z = 0;
  x = 0;
  y = 0;
  vy = 0;
  speed = 20;
  steer = 0;
  brake = false;
  slide = 0;
  clock: number;
  stage = 1;
  readonly route: number[] = [0];
  points = 0;
  tapes = 0;
  nitro = 0.35;
  boost = 0;
  combo = 0;
  bump = 0;
  over: 'goal' | 'late' | null = null;
  cars: Car[] = [];
  loot: Loot[] = [];
  events: DriveEvent[] = [];
  readonly counts = { passes: 0, close: 0, nitros: 0, jumps: 0, bumps: 0, tolls: 0, police: 0 };
  private readonly road: { curve: number; y: number }[] = [];
  private shape = { left: 0, curve: 0, hill: 0, slope: 0, y: 0 };
  private nextCar = 90;
  private nextLoot = 130;
  private hard = 0;
  private policeAt = 0;
  private readonly rng: Rng;
  private readonly up: Record<'engine' | 'grip' | 'nitro' | 'time' | 'tapes', number>;

  constructor(rng: Rng, up: Partial<Drive['up']> = {}) {
    this.rng = rng;
    this.up = { engine: 0, grip: 0, nitro: 0, time: 0, tapes: 0, ...up };
    this.clock = CLOCK + this.up.time * 1.5;
    this.grow();
  }

  get place() {
    return this.route.at(-1)!;
  }
  get choices() {
    return FORKS[this.place]!;
  }
  get score() {
    return Math.floor(this.z) + this.points;
  }
  get top() {
    return 60 + this.stage * 2 + this.up.engine * 1.1;
  }

  segment(i: number) {
    while (this.road.length <= i) {
      const { shape, rng } = this;
      const n = this.road.length;
      const at = (n * SEG) % STAGE;
      if (shape.left <= 0) {
        const wild = Math.min(1, (n * SEG) / (STAGE * 4)) * 0.6 + this.hard * 0.14;
        // Recta al salir y al llegar al peaje.
        const calm = n < 34 || at > STAGE - PLAZA - 130 || at < 40;
        shape.left = calm ? 16 : 18 + Math.floor(rng() * 34);
        shape.curve = calm || rng() < 0.22 ? 0 : (rng() < 0.5 ? -1 : 1) * between(rng, 0.0016, 0.0036 + wild * 0.0034);
        shape.hill = calm ? 0 : between(rng, -0.06, 0.06);
      }
      shape.left -= 1;
      shape.slope += (shape.hill - shape.slope) * 0.07;
      shape.y += shape.slope * SEG;
      const last = this.road.at(-1)?.curve ?? 0;
      this.road.push({ curve: last + (shape.curve - last) * 0.09, y: shape.y });
    }
    return this.road[i]!;
  }
  height(z: number) {
    const i = Math.max(0, Math.floor(z / SEG));
    const t = clamp(z / SEG - i, 0, 1);
    return this.segment(i).y * (1 - t) + this.segment(i + 1).y * t;
  }
  /** La carretera se abre antes de cada peaje y se cierra después. */
  width(z: number) {
    if (z < 0) return HALF;
    const at = z % STAGE;
    const [before, after] = [smooth((at - (STAGE - PLAZA)) / 90), z > STAGE ? smooth(1 - (at - 25) / 130) : 0];
    return HALF + (WIDE - HALF) * (z > STAGE * STAGES - PLAZA - 5 ? 0 : Math.max(before, after));
  }

  private grow() {
    const { rng } = this;
    while (this.nextCar < this.z + 420) {
      const at = this.nextCar % STAGE;
      const progress = Math.min(1, this.nextCar / (STAGE * STAGES));
      if (at > 120 && at < STAGE - PLAZA - 60) {
        const lane = Math.floor(rng() * 3);
        const roll = rng();
        const kind: CarKind = this.nextCar > 700 && roll < 0.1 ? 'ramp' : roll < 0.28 ? 'truck' : roll < 0.42 ? 'taxi' : roll < 0.6 ? 'van' : 'sedan';
        this.car(kind, this.nextCar, LANES[lane]!);
        // A veces, dos a la par: siempre queda un carril.
        if (kind !== 'ramp' && rng() < 0.12 + progress * 0.4 + this.hard * 0.06) this.car(rng() < 0.7 ? 'sedan' : 'van', this.nextCar + between(rng, -6, 8), LANES[(lane + 1 + Math.floor(rng() * 2)) % 3]!);
      }
      this.nextCar += between(rng, 58, 105) - progress * 20 - this.hard * 4;
    }
    while (this.nextLoot < this.z + 420) {
      const x = pick(rng, LANES);
      if (rng() < 0.16) this.loot.push({ kind: 'nitro', z: this.nextLoot, x, y: 0, gone: false });
      else {
        const to = pick(rng, LANES);
        const n = 5 + this.up.tapes;
        for (let i = 0; i < n; i++) this.loot.push({ kind: 'tape', z: this.nextLoot + i * 9, x: x + (to - x) * smooth(i / (n - 1)), y: 0, gone: false });
      }
      this.nextLoot += between(rng, 95, 190);
    }
  }
  private car(kind: CarKind, z: number, x: number) {
    this.cars.push({ kind, z, x, to: x, speed: (kind === 'truck' || kind === 'ramp' ? 22 : 26) + this.rng() * 11, color: Math.floor(this.rng() * 6), passed: false, hit: 0 });
  }

  /** Suelta el nitro cuando hay al menos media bombona. */
  fire() {
    if (this.nitro < 0.33 || this.boost > 0 || this.over) return false;
    this.boost = this.nitro * (3.4 + this.up.nitro * 0.35);
    this.nitro = 0;
    this.counts.nitros += 1;
    this.events.push({ type: 'nitro' });
    return true;
  }

  step(dt: number) {
    if (this.over) return;
    const width = this.width(this.z);
    const off = Math.abs(this.x) > width + 0.4 && this.y === 0;
    this.boost = Math.max(0, this.boost - dt);
    this.bump = Math.max(0, this.bump - dt);
    const goal = this.boost > 0 ? this.top + 27 : this.brake ? 24 : off ? 27 : this.top;
    this.speed = damp(this.speed, goal, goal < this.speed ? (off || this.brake ? 2.1 : 1.1) : this.boost > 0 ? 2.4 : 0.8 + this.up.engine * 0.03, dt);
    this.slide = damp(this.slide, clamp(this.steer, -1, 1), this.y > 0 ? 2 : 8, dt);
    const { curve } = this.segment(Math.floor(this.z / SEG));
    this.x += this.slide * (5.4 + this.speed * 0.085) * dt;
    if (this.y === 0) this.x -= curve * this.speed ** 2 * dt * (0.42 - this.up.grip * 0.025);
    this.x = clamp(this.x, -width - 3.4, width + 3.4);
    const before = this.z;
    this.z += this.speed * dt;
    if (this.y > 0 || this.vy > 0) this.fly(dt);
    this.traffic(dt, before);
    for (const item of this.loot) {
      if (item.gone || Math.abs(item.z - this.z) > 2.6 || Math.abs(item.x - this.x) > 1.75 || this.y > 1.6) continue;
      item.gone = true;
      if (item.kind === 'tape') {
        this.tapes += 1;
        this.points += 10;
        this.fill(0.012);
        this.events.push({ type: 'tape' });
      } else {
        this.fill(0.5);
        this.events.push({ type: 'can' });
      }
    }
    this.loot = this.loot.filter((item) => !item.gone && item.z > this.z - 12);
    this.clock -= dt;
    if (this.z >= this.stage * STAGE) this.toll();
    this.grow();
    if (this.clock > 0 || this.over) return;
    this.clock = 0;
    this.over = 'late';
    this.events.push({ type: 'late' });
  }

  private fill(amount: number) {
    this.nitro = Math.min(1, this.nitro + amount * (1 + this.up.nitro * 0.06));
  }

  private fly(dt: number) {
    this.vy -= 13 * dt;
    this.y += this.vy * dt;
    if (this.y > 0) return;
    this.y = 0;
    this.vy = 0;
    this.points += 300;
    this.fill(0.25);
    this.events.push({ type: 'land', points: 300 });
  }

  private toll() {
    this.counts.tolls += 1;
    if (this.stage === STAGES) {
      const bonus = Math.round(this.clock * 60) + 1000;
      this.points += bonus;
      this.over = 'goal';
      this.events.push({ type: 'goal', bonus });
      return;
    }
    const right = this.x > 0;
    const place = this.choices[right ? 1 : 0];
    this.hard += Number(right);
    this.route.push(place);
    this.stage += 1;
    const extra = 37 - this.stage * 1.1 + this.up.time * 0.4;
    this.clock += extra;
    this.points += right ? 600 : 300;
    this.events.push({ type: 'toll', place, extra, hard: right });
  }

  private traffic(dt: number, before: number) {
    // Correr mucho rato seguido llama a la policía.
    if (this.stage >= 2 && this.z > this.policeAt && this.z % STAGE > 500 && this.z % STAGE < 1300) {
      this.policeAt = this.z + STAGE * 0.9;
      if (this.rng() < 0.45 + this.hard * 0.12) {
        this.car('police', this.z - 34, this.x > 0 ? LANES[0] : LANES[2]);
        this.counts.police += 1;
        this.events.push({ type: 'police' });
      }
    }
    for (const car of this.cars) {
      const chase = car.kind === 'police';
      if (chase) {
        // Se pone delante, frena y molesta un rato.
        car.speed = car.z < this.z + 26 ? this.speed + 9 : this.speed * 0.93;
        if (car.z > this.z + 8) car.to = clamp(this.x, -HALF + 1, HALF - 1);
        car.hit += dt;
        if (car.hit > 11) car.speed = this.speed * 0.6;
      }
      car.z += car.speed * dt;
      car.x = damp(car.x, car.to, chase ? 0.9 : 1.2, dt);
      const ahead = car.z - this.z;
      const long = (LENGTH[car.kind] + 4.4) / 2;
      const side = Math.abs(car.x - this.x);
      if (car.kind === 'ramp' && this.y === 0 && side < 1.35 && ahead - long < 0.6 && before - (car.z - car.speed * dt) < 0 && ahead > 0) {
        this.y = 1.6;
        this.vy = 7.4;
        this.counts.jumps += 1;
        car.passed = true;
        this.events.push({ type: 'jump' });
        continue;
      }
      if (Math.abs(ahead) < long && side < 1.95 && this.y < 1.5) {
        if (this.bump > 0) continue;
        const hard = side < 1.45 && ahead > 0;
        this.bump = 0.8;
        this.combo = 0;
        this.counts.bumps += 1;
        this.boost = 0;
        if (hard) {
          this.speed = Math.min(this.speed, car.speed * 0.5);
          this.z = Math.min(this.z, car.z - long);
        } else this.speed *= 0.82;
        const push = Math.sign(this.x - car.x) || 1;
        this.x += push * 0.9;
        if (!chase) car.to = clamp(car.x - push * 0.8, -HALF + 1, HALF - 1);
        this.events.push({ type: 'bump', hard });
      } else if (!car.passed && ahead < -long * 0.4 && !chase) {
        car.passed = true;
        this.counts.passes += 1;
        const close = side < 3.1 && this.y === 0;
        if (close) {
          this.combo += 1;
          this.counts.close += 1;
          this.fill(0.13);
        }
        const points = close ? 50 * Math.min(6, 1 + this.combo) : 25;
        this.points += points;
        this.events.push({ type: 'pass', close, points });
      }
    }
    this.cars = this.cars.filter((car) => car.z > this.z - 45 && car.z < this.z + 480);
  }
}
