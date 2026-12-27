import { clamp, createRng, damp } from '@/game-kit/math';
import type { Rng } from '@/game-kit/math';

export type Thing = 'puddle' | 'stone' | 'mud' | 'salt' | 'box' | 'coin' | 'ramp';
export type Item = 'chili' | 'salt' | 'bubble' | 'thunder' | 'leaf';
export interface Prop { kind: Thing; d: number; x: number; /** Segundos hasta que vuelve a aparecer. */ gone: number }
export interface Cup { id: string; name: string; length: number; /** Ancho del punto dulce, de 0 a 1. */ zone: number; /** Ritmo medio del mejor rival. */ pace: number; turns: number; seed: number }
export interface Racer {
  me: boolean; name: string; color: string;
  d: number; x: number; v: number; aim: number; pace: number;
  /** Impulso que se va gastando. */
  boost: number; stun: number; muddy: boolean;
  y: number; vy: number;
  item: Item | null; use: number; shield: number; leaf: number; slow: number;
  finished: number; think: number;
}
export type RaceEvent =
  | { type: 'boost' | 'bump' | 'coin' | 'box' | 'ramp' | 'land' | 'finish' | 'overstretch' | 'popped'; racer: Racer }
  | { type: 'pull'; racer: Racer; quality: number }
  | { type: 'item'; racer: Racer; item: Item };

export const HALF = 4.4;
export const CRUISE = 13;
/** La salida está un poco dentro del trazado para que la cámara tenga sitio detrás. */
export const START = 24;
const RIVALS = [['Rayo', '#ffb02a'], ['Babette', '#ff7ab8'], ['Don Lento', '#7a8ae8'], ['Moka', '#a8703a'], ['Lima', '#8ad03a']] as const;
/** Dónde empieza el punto dulce del estirón. */
export const SWEET = 0.62;

export class Track {
  readonly props: Prop[] = [];
  /** Trazado metro a metro: posición, rumbo y altura. */
  private readonly line: { x: number; y: number; z: number; yaw: number; curve: number }[] = [];
  constructor(cup: Cup) {
    const rng = createRng(cup.seed * 7919);
    let [x, z, yaw, curve, want, left, hill] = [0, 0, 0, 0, 0, 52, 0];
    for (let d = 0; d < cup.length + 140; d++) {
      if (left-- <= 0) {
        left = 22 + rng() * 34;
        want = rng() < 0.28 ? 0 : (rng() - 0.5) * 2 * cup.turns;
        // Que no acabe girando sobre sí misma.
        if (Math.abs(yaw) > 1.1) want = -Math.sign(yaw) * Math.abs(want);
      }
      curve += (want - curve) * 0.09;
      yaw += curve;
      hill += 0.05;
      x += Math.sin(yaw);
      z += Math.cos(yaw);
      this.line.push({ x, y: Math.sin(hill * 0.9 + cup.seed) * 0.6 * clamp((d - 40) / 40, 0, 1), z, yaw, curve });
    }
    this.fill(cup, rng);
  }
  private fill(cup: Cup, rng: Rng) {
    const lane = () => (Math.floor(rng() * 5) - 2) * 1.6;
    const put = (kind: Thing, d: number, x: number) => this.props.push({ kind, d, x, gone: 0 });
    let boxes = 84;
    for (let d = 54; d < cup.length - 14; d += 11 + rng() * 7) {
      if (d > boxes) {
        for (const x of [-2.7, 0, 2.7]) put('box', d, x);
        boxes = d + 95;
        continue;
      }
      const roll = rng();
      const x = lane();
      if (roll < 0.24) put('puddle', d, x);
      else if (roll < 0.34) {
        put('ramp', d, x);
        for (let i = 0; i < 3; i++) put('coin', d + 6 + i * 2, x);
      } else if (roll < 0.6) {
        put('stone', d, x);
        if (rng() < 0.3 + cup.turns * 8) put('stone', d, x > 0 ? x - 3.2 : x + 3.2);
      } else if (roll < 0.74) put('mud', d, x);
      else for (let i = 0; i < 5; i++) put('coin', d + i * 1.8, x);
    }
  }
  at(d: number) {
    const i = clamp(d, 0, this.line.length - 2);
    const [a, b] = [this.line[Math.floor(i)]!, this.line[Math.floor(i) + 1]!];
    const t = i - Math.floor(i);
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t, yaw: a.yaw + (b.yaw - a.yaw) * t, curve: a.curve };
  }
  /** Punto del mundo a `x` metros a la derecha del centro. */
  spot(d: number, x: number) {
    const { yaw, ...at } = this.at(d);
    return { x: at.x - Math.cos(yaw) * x, y: at.y, z: at.z + Math.sin(yaw) * x, yaw };
  }
}

export class Race {
  readonly track: Track;
  readonly racers: Racer[];
  readonly me: Racer;
  readonly events: RaceEvent[] = [];
  time = -3;
  /** Estirón de la jugadora, de 0 a 1. */
  charge = 0;
  holding = false;
  readonly cup: Cup;
  private readonly rng: Rng;
  private readonly perks: { speed: number; pull: number; luck: number };

  constructor(cup: Cup, seed: number, perks = { speed: 0, pull: 0, luck: 0 }) {
    this.cup = cup;
    this.perks = perks;
    this.rng = createRng(seed);
    this.track = new Track(cup);
    const racer = (me: boolean, name: string, color: string, i: number): Racer => ({ me, name, color, d: START - 3 - Math.floor(i / 3) * 3, x: ((i % 3) - 1) * 2.6, v: 0, aim: ((i % 3) - 1) * 2.6, pace: cup.pace * [1, 0.965, 0.925, 0.89, 0.86][i]!, boost: 0, stun: 0, muddy: false, y: 0, vy: 0, item: null, use: 0, shield: 0, leaf: 0, slow: 0, finished: 0, think: 0 });
    this.racers = RIVALS.map(([name, color], i) => racer(false, name, color, i));
    this.me = { ...racer(true, 'Tú', '', 4), d: START - 6, x: 2.6, aim: 2.6, pace: CRUISE + perks.speed * 0.35 };
    this.racers.push(this.me);
  }

  /** Puesto de la jugadora, desde 1. */
  get place() {
    const { me } = this;
    return 1 + this.racers.filter((racer) => racer !== me && (racer.finished && me.finished ? racer.finished < me.finished : racer.finished > 0 || racer.d > me.d)).length;
  }

  hold(down: boolean) {
    if (down === this.holding || this.time < 0 || this.me.finished) return;
    this.holding = down;
    if (down) {
      this.charge = 0;
      return;
    }
    this.pull();
  }

  private pull() {
    const { me, charge, cup } = this;
    this.charge = 0;
    if (charge < 0.18 || me.stun > 0) return;
    const inside = charge >= SWEET && charge <= SWEET + cup.zone;
    const quality = inside ? 1 : charge < SWEET ? (charge / SWEET) * 0.45 : 0.4;
    me.boost = Math.max(me.boost, quality * (8.4 + this.perks.pull * 0.7));
    this.events.push({ type: 'pull', racer: me, quality });
  }

  fire(racer = this.me) {
    const { item } = racer;
    if (!item || racer.finished || this.time < 0) return;
    racer.item = null;
    if (item === 'chili') racer.boost = 13;
    if (item === 'bubble') racer.shield = 7;
    if (item === 'leaf') {
      racer.leaf = 2.6;
      racer.boost = Math.max(racer.boost, 9);
    }
    if (item === 'salt') this.track.props.push({ kind: 'salt', d: racer.d - 2.4, x: racer.x, gone: 0 });
    if (item === 'thunder') for (const other of this.racers) if (other.d > racer.d && !this.block(other)) other.slow = 2.6;
    this.events.push({ type: 'item', racer, item });
  }

  private block(racer: Racer) {
    if (racer.leaf > 0) return true;
    if (racer.shield <= 0) return false;
    racer.shield = 0;
    this.events.push({ type: 'popped', racer });
    return true;
  }

  update(dt: number) {
    this.time += dt;
    if (this.time < 0) return;
    if (this.holding) {
      this.charge += dt * 1.05;
      if (this.charge >= 1) {
        this.holding = false;
        this.charge = 0;
        this.me.boost = Math.max(this.me.boost, 1.6);
        this.events.push({ type: 'overstretch', racer: this.me });
      }
    }
    for (const prop of this.track.props) prop.gone = Math.max(0, prop.gone - dt);
    for (const racer of this.racers) {
      if (!racer.me || racer.finished) this.drive(racer, dt);
      this.advance(racer, dt);
    }
    // Empujones de concha con concha.
    for (const a of this.racers) for (const b of this.racers) if (a !== b && Math.abs(a.d - b.d) < 1.7 && Math.abs(a.x - b.x) < 1.3 && a.y < 1 && b.y < 1) a.x += Math.sign(a.x - b.x || 1) * dt * 2.4;
  }

  /** Elige la calle: esquiva piedras y barro y busca charcos y cajas. */
  drive(racer: Racer, dt: number) {
    racer.think -= dt;
    if (racer.item && (racer.use -= dt) <= 0) this.fire(racer);
    if (racer.think > 0) return;
    racer.think = 0.22 + this.rng() * 0.25;
    let best = -Infinity;
    for (const lane of [-3.2, -1.6, 0, 1.6, 3.2]) {
      let value = -Math.abs(lane - racer.x) * 0.35 - Math.abs(lane) * 0.05;
      for (const { kind, d, x, gone } of this.track.props) {
        const ahead = d - racer.d;
        if (ahead < 0.5 || ahead > 17 || gone > 0 || Math.abs(x - lane) > 1.5) continue;
        value += { stone: -7, salt: -7, mud: -4, puddle: 3, box: racer.item ? 0 : 3, coin: racer.me ? 0.4 : 0, ramp: 1.5 }[kind];
      }
      if (value > best) [best, racer.aim] = [value, lane];
    }
  }

  private advance(racer: Racer, dt: number) {
    const { track, me } = this;
    racer.stun = Math.max(0, racer.stun - dt);
    racer.shield = Math.max(0, racer.shield - dt);
    racer.leaf = Math.max(0, racer.leaf - dt);
    racer.slow = Math.max(0, racer.slow - dt);
    racer.boost = Math.max(0, racer.boost - dt * 7.2);
    let want = racer.pace;
    if (!racer.me) {
      const gap = racer.d - me.d;
      want *= 1 + Math.sin(this.time * 0.8 + racer.pace * 9) * 0.05 + (gap > 28 ? -0.05 : gap < -28 ? 0.05 : 0);
    }
    if (Math.abs(racer.x) > HALF) want *= 0.62;
    if (racer.muddy) want *= 0.55;
    if (racer.slow > 0) want *= 0.5;
    if (racer.me && this.holding) want *= 0.9;
    if (racer.finished) want = 8;
    if (racer.stun > 0) want = 3;
    racer.v = damp(racer.v, want + racer.boost, racer.stun > 0 ? 12 : 4.5, dt);
    racer.d += racer.v * dt;
    const { curve } = track.at(racer.d);
    if (racer.me && racer.y <= 0) racer.x += curve * racer.v * racer.v * 0.16 * dt;
    racer.aim = clamp(racer.aim, -HALF - 1, HALF + 1);
    racer.x += clamp((racer.aim - racer.x) * 7, -9, 9) * dt;
    if (racer.y > 0 || racer.vy > 0) {
      racer.y += racer.vy * dt;
      racer.vy -= 20 * dt;
      if (racer.y <= 0) {
        racer.y = racer.vy = 0;
        this.events.push({ type: 'land', racer });
      }
    }
    this.touch(racer);
    if (!racer.finished && racer.d >= this.cup.length) {
      racer.finished = this.time;
      this.holding = false;
      this.events.push({ type: 'finish', racer });
    }
  }

  private touch(racer: Racer) {
    racer.muddy = false;
    for (const prop of this.track.props) {
      const { kind } = prop;
      if (prop.gone > 0 || Math.abs(prop.d - racer.d) > (kind === 'mud' ? 1.9 : 1.1) || Math.abs(prop.x - racer.x) > (kind === 'stone' ? 1.15 : 1.3)) continue;
      const push = (type: 'boost' | 'bump' | 'coin' | 'box' | 'ramp') => this.events.push({ type, racer });
      if (kind === 'coin') {
        if (!racer.me) continue;
        prop.gone = 999;
        push('coin');
      } else if (kind === 'box') {
        prop.gone = 3;
        push('box');
        if (racer.item) continue;
        racer.item = this.lottery(racer);
        racer.use = 0.8 + this.rng() * 2.4;
      } else if (racer.y > 0.35) continue;
      else if (kind === 'puddle') {
        if (racer.boost < 6) push('boost');
        racer.boost = Math.max(racer.boost, 7.5);
      } else if (kind === 'ramp') {
        racer.vy = 7.5;
        racer.y = 0.01;
        racer.boost = Math.max(racer.boost, 4);
        push('ramp');
      } else if (kind === 'mud') racer.muddy = racer.leaf <= 0;
      else {
        prop.gone = kind === 'salt' ? 999 : 1.2;
        if (this.block(racer)) continue;
        racer.stun = 0.6;
        racer.boost = 0;
        push('bump');
      }
    }
  }

  /** Quien va detrás recibe ayudas mejores. */
  private lottery(racer: Racer): Item {
    const behind = this.racers.filter((other) => other.d > racer.d).length + (racer.me ? this.perks.luck : 0);
    const bag: Item[] = behind <= 1 ? ['salt', 'bubble', 'bubble', 'leaf'] : behind <= 3 ? ['chili', 'salt', 'bubble', 'leaf'] : ['chili', 'chili', 'thunder', 'leaf'];
    return bag[Math.floor(this.rng() * bag.length)]!;
  }
}
