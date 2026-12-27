import { build } from './rooms';

export const RUN = 6.4;
export const HEIGHT = 10;
const [HALF_W, HALF_H] = [0.3, 0.44];
const GRAVITY = 74;
const FALL = 17;

export type Shape = { kind: 'ghost' | 'gear'; x: number; y: number; reach: number; phase: number };
export type Prize = { kind: 'candy' | 'giant' | 'key'; x: number; y: number; got: boolean };
export type RunEvent = { type: 'flip' | 'land' | 'candy' | 'giant' | 'key' | 'gate' | 'lamp' | 'mirror' | 'shield' | 'home' | 'crack' } | { type: 'die'; x: number; y: number };
export interface Hero { x: number; y: number; vx: number; vy: number; /** 1 pies en el suelo, -1 en el techo. */ down: 1 | -1; ground: boolean; spare: number }

/** Una noche en la mansión: correr y cambiar de suelo. No dibuja nada. */
export class Mansion {
  readonly rows: string[];
  readonly width: number;
  readonly shapes: Shape[] = [];
  readonly prizes: Prize[] = [];
  readonly lamps: { x: number; y: number; lit: boolean }[] = [];
  readonly door: number;
  readonly chase: number;
  /** Estantes tocados: cuánto llevan rotos. */
  readonly cracks = new Map<number, number>();
  hero: Hero;
  time = 0;
  clock = 0;
  started = false;
  dead = 0;
  safe = 0;
  keys = 0;
  open = false;
  falls = 0;
  shields: number;
  candy = 0;
  giants = 0;
  /** Por dónde va quien persigue. */
  hunter = -99;
  over: 'home' | null = null;
  events: RunEvent[] = [];
  private home = { x: 2, y: 1.44, down: 1 as 1 | -1 };
  private coyote = 0;
  private want = 0;
  private readonly up: { magnet: number; air: number };

  constructor(rooms: string, { chase = 0, shields = 0, magnet = 0, air = 0 } = {}) {
    this.rows = build(rooms);
    this.width = this.rows[0]!.length;
    this.door = this.width - 4;
    this.chase = chase;
    this.shields = shields;
    this.up = { magnet, air };
    this.rows.forEach((row, r) => {
      for (let x = 0; x < row.length; x++) {
        const char = row[x]!;
        const spot = { x: x + 0.5, y: HEIGHT - r - 0.5 };
        if (char === 'g') this.shapes.push({ kind: 'ghost', ...spot, reach: 2.6, phase: (x * 1.7) % 6 });
        else if (char === 'o') {
          let [top, low] = [r, r];
          while (this.rows[top - 1]?.[x] !== '#') top -= 1;
          while (this.rows[low + 1]?.[x] !== '#') low += 1;
          this.shapes.push({ kind: 'gear', x: spot.x, y: HEIGHT - (top + low + 1) / 2, reach: (low - top + 1) / 2 - 0.7, phase: (x * 2.1) % 6 });
        } else if (char === 'c' || char === '*' || char === 'k') this.prizes.push({ kind: char === 'c' ? 'candy' : char === 'k' ? 'key' : 'giant', ...spot, got: false });
        else if (char === 'K') this.lamps.push({ ...spot, lit: false });
      }
    });
    this.hero = this.spawn();
  }

  private spawn(): Hero {
    return { ...this.home, vx: 0, vy: 0, ground: true, spare: this.up.air };
  }
  tile(x: number, y: number) {
    return this.rows[HEIGHT - 1 - Math.floor(y)]?.[Math.floor(x)] ?? (x < 0 || x >= this.width ? '#' : '.');
  }
  private solid(x: number, y: number) {
    const char = this.tile(x, y);
    if (char === '=') return (this.cracks.get(Math.floor(x)) ?? 0) < 0.42;
    return char === '#' || char === '>' || char === '<' || (char === 'X' && !this.open);
  }
  /** Dónde está ahora un fantasma o un engranaje. */
  where({ kind, x, y, reach, phase }: Shape) {
    const swing = Math.sin(this.time * (kind === 'ghost' ? 1.3 : 1.7) + phase) * reach;
    return kind === 'ghost' ? { x: x + swing, y } : { x, y: y + swing };
  }

  flip() {
    this.started = true;
    this.want = 0.13;
  }
  private turn() {
    const { hero } = this;
    if (this.want <= 0) return;
    const free = hero.ground || this.coyote > 0;
    if (!free && hero.spare <= 0) return;
    if (!free) hero.spare -= 1;
    this.want = 0;
    this.coyote = 0;
    hero.down = hero.down === 1 ? -1 : 1;
    hero.vy = -hero.down * 5;
    hero.ground = false;
    this.events.push({ type: 'flip' });
  }

  step(dt: number, move: number) {
    if (this.over) return;
    this.time += dt;
    if (move !== 0) this.started = true;
    if (!this.started) return;
    this.clock += dt;
    if (this.dead > 0) {
      this.dead -= dt;
      if (this.dead <= 0) this.wake();
      return;
    }
    const { hero } = this;
    this.safe = Math.max(0, this.safe - dt);
    this.want -= dt;
    this.coyote -= dt;
    this.turn();
    const under = hero.ground ? this.tile(hero.x, hero.y - hero.down * (HALF_H + 0.2)) : '.';
    const push = under === '>' ? 3.4 : under === '<' ? -3 : 0;
    const goal = move * RUN + push;
    const grip = (hero.ground ? 60 : 42) * dt;
    hero.vx += Math.max(-grip, Math.min(grip, goal - hero.vx));
    hero.vy = hero.down === 1 ? Math.max(-FALL, hero.vy - GRAVITY * dt) : Math.min(FALL, hero.vy + GRAVITY * dt);
    this.slide(hero.vx * dt);
    this.fall(hero.vy * dt);
    this.touch();
    for (const [x, t] of this.cracks) this.cracks.set(x, t + dt);
    if (this.chase > 0) {
      this.hunter = Math.max(this.hunter + this.chase * dt, hero.x - 13);
      if (hero.x < this.hunter + 0.8) this.die();
    }
  }

  private slide(dx: number) {
    const { hero } = this;
    hero.x += dx;
    const side = Math.sign(dx);
    if (side === 0) return;
    const edge = hero.x + side * HALF_W;
    for (const h of [-HALF_H + 0.05, 0, HALF_H - 0.05]) {
      if (!this.solid(edge, hero.y + h)) continue;
      hero.x = side > 0 ? Math.floor(edge) - HALF_W - 0.001 : Math.floor(edge) + 1 + HALF_W + 0.001;
      hero.vx = 0;
      return;
    }
  }

  private fall(dy: number) {
    const { hero } = this;
    const was = hero.ground;
    hero.y += dy;
    const side = Math.sign(dy);
    const edge = hero.y + side * HALF_H;
    hero.ground = false;
    const hits = [-HALF_W + 0.04, HALF_W - 0.04].filter((w) => this.solid(hero.x + w, edge));
    if (hits.length > 0) {
      hero.y = side > 0 ? Math.floor(edge) - HALF_H - 0.001 : Math.floor(edge) + 1 + HALF_H + 0.001;
      if (side === -hero.down) {
        hero.ground = true;
        hero.spare = this.up.air;
        if (!was) this.events.push({ type: 'land' });
        for (const w of hits) {
          const x = Math.floor(hero.x + w);
          if (this.tile(x + 0.5, edge) !== '=' || this.cracks.has(x)) continue;
          this.cracks.set(x, 0);
          this.events.push({ type: 'crack' });
        }
      }
      hero.vy = 0;
      return;
    }
    if (was) this.coyote = 0.07;
    // El espejo te devuelve hacia el otro lado.
    if (this.tile(hero.x, edge) === '~' && side === -hero.down) {
      hero.down = hero.down === 1 ? -1 : 1;
      hero.vy = -hero.down * 11;
      hero.spare = this.up.air;
      this.events.push({ type: 'mirror' });
    }
  }

  private touch() {
    const { hero } = this;
    for (const prize of this.prizes) {
      if (prize.got) continue;
      const d = Math.hypot(prize.x - hero.x, prize.y - hero.y);
      if (d > (prize.kind === 'candy' ? 0.72 + this.up.magnet * 0.35 : 0.95)) continue;
      prize.got = true;
      if (prize.kind === 'candy') this.candy += 1;
      else if (prize.kind === 'giant') this.giants += 1;
      else {
        this.keys += 1;
        this.open = true;
        this.events.push({ type: 'gate' });
      }
      this.events.push({ type: prize.kind });
    }
    for (const lamp of this.lamps) {
      if (lamp.lit || Math.abs(lamp.x - hero.x) > 0.8) continue;
      lamp.lit = true;
      this.home = { x: lamp.x, y: hero.down === 1 ? 1.45 : HEIGHT - 1.45, down: hero.down };
      this.events.push({ type: 'lamp' });
    }
    if (hero.x > this.door) {
      this.over = 'home';
      this.events.push({ type: 'home' });
      return;
    }
    if (hero.y < -1.5 || hero.y > HEIGHT + 1.5) {
      this.die(true);
      return;
    }
    // Las velas pinchan solo por el centro: se perdona el borde.
    const [cx, cy] = [Math.floor(hero.x), Math.floor(hero.y)];
    for (let x = cx - 1; x <= cx + 1; x++) for (let y = cy - 1; y <= cy + 1; y++) {
      const char = this.tile(x + 0.5, y + 0.5);
      if (char !== '^' && char !== 'v') continue;
      const tip = char === '^' ? y + 0.28 : y + 0.72;
      if (Math.abs(x + 0.5 - hero.x) < 0.52 && Math.abs(tip - hero.y) < HALF_H + 0.22) this.die();
    }
    for (const shape of this.shapes) {
      const at = this.where(shape);
      if (Math.hypot(at.x - hero.x, at.y - hero.y) < (shape.kind === 'gear' ? 0.98 : 0.8)) this.die();
    }
  }

  private die(pit = false) {
    if (this.dead > 0 || this.over) return;
    if (!pit && this.safe > 0) return;
    if (!pit && this.shields > 0 && this.hero.x > this.hunter + 1) {
      this.shields -= 1;
      this.safe = 1.6;
      this.events.push({ type: 'shield' });
      return;
    }
    this.falls += 1;
    this.dead = 0.75;
    this.events.push({ type: 'die', x: this.hero.x, y: this.hero.y });
  }
  private wake() {
    this.dead = 0;
    this.hero = this.spawn();
    this.safe = 0.8;
    this.cracks.clear();
    this.hunter = this.hero.x - 11;
  }

  /** Copia para que las pruebas exploren caminos. */
  clone(): Mansion {
    const copy = Object.create(Mansion.prototype) as Mansion;
    Object.assign(copy, this, { hero: { ...this.hero }, prizes: this.prizes.map((prize) => ({ ...prize })), lamps: this.lamps.map((lamp) => ({ ...lamp })), cracks: new Map(this.cracks), events: [] });
    return copy;
  }
}
