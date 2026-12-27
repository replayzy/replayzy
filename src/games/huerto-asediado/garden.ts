import { between, clamp, createRng } from '@/game-kit/math';
import type { Rng } from '@/game-kit/math';

export const HALF = 5.2;
export const FAR = -25;
export const PLOTS = 6;
export const plotX = (i: number) => ((i + 0.5) / PLOTS - 0.5) * HALF * 2;
export const GUN = { x: 0, z: 3.4 };
export type Kind = 'snail' | 'rabbit' | 'crow' | 'mole' | 'beetle' | 'boss';
export const PESTS: Record<Kind, { hp: number; speed: number; points: number; r: number; from: number }> = {
  snail: { hp: 4, speed: 1.75, points: 5, r: 0.64, from: 1 },
  rabbit: { hp: 3, speed: 2.9, points: 7, r: 0.62, from: 2 },
  crow: { hp: 3, speed: 3.2, points: 8, r: 0.66, from: 3 },
  mole: { hp: 7, speed: 2, points: 12, r: 0.66, from: 4 },
  beetle: { hp: 16, speed: 1.15, points: 25, r: 1.15, from: 5 },
  boss: { hp: 90, speed: 0.75, points: 120, r: 2, from: 99 },
};
export const CARDS = {
  triple: { name: 'Vaina doble', hint: 'Un guisante más por tiro' },
  fast: { name: 'Café de bellota', hint: 'Disparas más rápido' },
  big: { name: 'Garbanzos', hint: 'Pegan más y son más gordos' },
  pierce: { name: 'Guindillas', hint: 'Atraviesan a los bichos' },
  ice: { name: 'Guisantes helados', hint: 'Frenan a quien tocan' },
  hedgehog: { name: 'Erizo Pinchos', hint: 'Rueda por el huerto cada poco' },
  fence: { name: 'Valla de madera', hint: 'Aguanta un mordisco por planta' },
  water: { name: 'Regadera', hint: 'Hasta tres plantas vuelven a brotar' },
} as const;
export type Card = keyof typeof CARDS;
export interface Pest { id: number; kind: Kind; x: number; z: number; hp: number; max: number; hurt: number; slow: number; phase: number; plot: number; hidden: boolean; bite: number }
export interface Pea { x: number; z: number; vx: number; vz: number; hits: number[] }
export type GardenEvent = { type: 'shot' | 'hit' | 'down' | 'bite' | 'fence' | 'wave' | 'cards' | 'card' | 'boss' | 'roll' | 'over'; x: number; z: number; kind?: Kind; value?: number; card?: Card };

/** Un espantapájaros con tirachinas y seis hortalizas que defender. */
export class Garden {
  angle = 0;
  wave = 0;
  score = 0;
  time = 0;
  over = false;
  kick = 0;
  choices: Card[] | null = null;
  patience = 0;
  plots = Array.from({ length: PLOTS }, () => ({ alive: true, fence: false }));
  pests: Pest[] = [];
  peas: Pea[] = [];
  hog: { x: number; z: number; dir: number } | null = null;
  readonly level: Record<Card, number> = { triple: 0, fast: 0, big: 0, pierce: 0, ice: 0, hedgehog: 0, fence: 0, water: 0 };
  readonly events: GardenEvent[] = [];
  readonly counts = { pests: 0, waves: 0, crows: 0, bosses: 0, perfect: 0, seeds: 0 };
  private queue: Kind[] = [];
  private gap = 1;
  private wait = 0;
  private hogWait = 4;
  private bitten = false;
  private id = 0;
  private readonly rng: Rng;
  private readonly up: { power: number; rate: number; cards: number; seeds: number };

  constructor(seed: number, { power = 0, rate = 0, fence = 0, cards = 0, seeds = 0 } = {}) {
    this.rng = createRng(seed);
    this.up = { power, rate, cards, seeds };
    for (let i = 0; i < fence * 2; i++) this.plots[(i * 5 + 2) % 6]!.fence = true;
    this.begin();
  }

  get damage() { return 1 + this.level.big * 0.7 + this.up.power * 0.15; }
  get alive() { return this.plots.filter((plot) => plot.alive).length; }
  get left() { return this.queue.length + this.pests.length; }

  private emit(type: GardenEvent['type'], x: number, z: number, extra: Partial<GardenEvent> = {}) {
    this.events.push({ type, x, z, ...extra });
  }

  private begin() {
    this.wave += 1;
    this.bitten = false;
    const kinds = (Object.keys(PESTS) as Kind[]).filter((kind) => PESTS[kind].from <= this.wave);
    this.queue = Array.from({ length: 5 + this.wave * 2 }, () => kinds[Math.floor(this.rng() ** 1.25 * kinds.length)]!);
    // El bicho recién llegado se presenta siempre.
    const fresh = kinds.find((kind) => PESTS[kind].from === this.wave);
    if (fresh) this.queue[2] = fresh;
    if (this.wave % 4 === 0) this.queue.push('boss');
    this.gap = 1.6;
    this.emit('wave', 0, -8, { value: this.wave });
  }

  aimAt(x: number, z: number) {
    this.angle = clamp(Math.atan2(x - GUN.x, GUN.z - Math.min(z, GUN.z - 1)), -1.25, 1.25);
  }

  turn(by: number) {
    this.angle = clamp(this.angle + by, -1.25, 1.25);
  }

  choose(i: number) {
    const card = this.choices?.[i];
    if (!card) return;
    this.choices = null;
    this.level[card] += 1;
    if (card === 'fence') for (const plot of this.plots) plot.fence = true;
    if (card === 'water') for (const plot of this.plots.filter((one) => !one.alive).slice(0, 3)) plot.alive = true;
    this.emit('card', 0, 0, { card });
    this.begin();
  }

  step(dt: number) {
    if (this.over) return;
    this.time += dt;
    this.kick = Math.max(0, this.kick - dt * 7);
    this.fly(dt);
    if (this.choices) {
      this.patience -= dt;
      if (this.patience <= 0) this.choose(0);
      return;
    }
    this.wait -= dt;
    if (this.wait <= 0) this.shoot();
    this.spawn(dt);
    this.roll(dt);
    for (const pest of this.pests) if (pest.hp > 0) this.crawl(pest, dt);
    this.pests = this.pests.filter((pest) => pest.hp > 0);
    if (this.over || this.queue.length > 0 || this.pests.length > 0) return;
    this.counts.waves += 1;
    if (!this.bitten) this.counts.perfect += 1;
    this.score += 15 + this.wave * 5 + (this.bitten ? 0 : 15);
    const gone = this.alive < PLOTS;
    const pool = (Object.keys(CARDS) as Card[]).filter((card) => (card === 'water' ? gone : card === 'fence' ? this.plots.some((plot) => plot.alive && !plot.fence) : this.level[card] < 4));
    // Con el huerto medio pelado, la regadera siempre está entre las opciones.
    const picks: Card[] = [];
    while (picks.length < 3 + this.up.cards && picks.length < pool.length) {
      const card = pool[Math.floor(this.rng() * pool.length)]!;
      if (!picks.includes(card)) picks.push(card);
    }
    if (this.alive < 4 && !picks.includes('water')) picks[picks.length - 1] = 'water';
    this.choices = picks;
    this.patience = 12;
    this.peas = [];
    this.emit('cards', 0, -8, { value: this.bitten ? 0 : 15 });
  }

  private shoot() {
    const many = 1 + this.level.triple;
    for (let i = 0; i < many; i++) {
      const a = this.angle + (i - (many - 1) / 2) * 0.1;
      this.peas.push({ x: GUN.x + Math.sin(a) * 1.2, z: GUN.z - Math.cos(a) * 1.2, vx: Math.sin(a) * 27, vz: -Math.cos(a) * 27, hits: [] });
    }
    this.wait = 0.25 / (1 + this.level.fast * 0.25 + this.up.rate * 0.06);
    this.kick = 1;
    this.emit('shot', GUN.x, GUN.z);
  }

  private fly(dt: number) {
    const fat = 0.18 + this.level.big * 0.1;
    for (const pea of this.peas) {
      pea.x += pea.vx * dt;
      pea.z += pea.vz * dt;
      for (const pest of this.pests) {
        if (pest.hidden || pest.hp <= 0 || pea.hits.includes(pest.id)) continue;
        if (Math.hypot(pest.x - pea.x, pest.z - pea.z) > PESTS[pest.kind].r + fat) continue;
        pea.hits.push(pest.id);
        if (this.level.ice > 0) pest.slow = 0.7 + this.level.ice * 0.4;
        this.hurt(pest, this.damage, pea.x, pea.z);
        if (pea.hits.length > this.level.pierce) {
          pea.z = -999;
          break;
        }
      }
    }
    this.peas = this.peas.filter((pea) => pea.z > FAR - 3 && Math.abs(pea.x) < 16);
  }

  private hurt(pest: Pest, damage: number, x: number, z: number) {
    pest.hp -= damage;
    pest.hurt = 1;
    if (pest.hp > 0) {
      this.emit('hit', x, z, { kind: pest.kind });
      return;
    }
    const { points } = PESTS[pest.kind];
    this.score += points;
    this.counts.pests += 1;
    this.counts.seeds += (pest.kind === 'boss' ? 15 : pest.kind === 'beetle' ? 3 : 1) + (this.rng() < this.up.seeds * 0.2 ? 1 : 0);
    if (pest.kind === 'crow') this.counts.crows += 1;
    if (pest.kind === 'boss') this.counts.bosses += 1;
    this.emit('down', pest.x, pest.z, { kind: pest.kind, value: points });
  }

  private target() {
    const alive = this.plots.flatMap((plot, i) => (plot.alive ? [i] : []));
    return alive[Math.floor(this.rng() * alive.length)] ?? 0;
  }

  private spawn(dt: number) {
    this.gap -= dt;
    if (this.gap > 0 || this.queue.length === 0) return;
    const kind = this.queue.shift()!;
    const plot = this.target();
    const hp = PESTS[kind].hp * (1 + (this.wave - 1) * 0.11) * (kind === 'boss' ? 0.6 + this.wave * 0.12 : 1);
    this.pests.push({ id: ++this.id, kind, x: kind === 'boss' ? 0 : between(this.rng, -HALF, HALF), z: FAR, hp, max: hp, hurt: 0, slow: 0, phase: this.rng() * 6, plot, hidden: false, bite: 0 });
    if (kind === 'boss') this.emit('boss', 0, FAR);
    this.gap = Math.max(0.3, 1.35 - this.wave * 0.08) * between(this.rng, 0.7, 1.3);
  }

  private roll(dt: number) {
    if (this.level.hedgehog === 0) return;
    if (!this.hog) {
      this.hogWait -= dt;
      if (this.hogWait > 0) return;
      const dir = this.rng() < 0.5 ? 1 : -1;
      const near = this.pests.reduce((z, pest) => Math.max(z, pest.z), -12);
      this.hog = { x: -dir * 9, z: clamp(near - 0.6, -14, -2.5), dir };
      this.hogWait = 7 - this.level.hedgehog;
      this.emit('roll', this.hog.x, this.hog.z);
      return;
    }
    const { hog } = this;
    hog.x += hog.dir * 9 * dt;
    for (const pest of this.pests) if (pest.hp > 0 && !pest.hidden && Math.hypot(pest.x - hog.x, pest.z - hog.z) < PESTS[pest.kind].r + 1.1) this.hurt(pest, (6 + this.level.hedgehog * 5) * dt * 6, pest.x, pest.z);
    if (Math.abs(hog.x) > 9.5) this.hog = null;
  }

  private crawl(pest: Pest, dt: number) {
    const { speed } = PESTS[pest.kind];
    pest.hurt = Math.max(0, pest.hurt - dt * 6);
    pest.slow = Math.max(0, pest.slow - dt);
    const goal = plotX(pest.plot);
    if (!this.plots[pest.plot]!.alive) pest.plot = this.target();
    if (pest.kind === 'mole') pest.hidden = pest.z < -4 && Math.sin(this.time * 1.5 + pest.phase) > 0.3;
    const hop = pest.kind === 'rabbit' ? 1 + Math.sin(this.time * 7 + pest.phase) * 0.9 : 1;
    const pace = speed * (1 + this.wave * 0.02) * (pest.slow > 0 ? 0.5 : 1) * (pest.hurt > 0.4 && pest.kind !== 'boss' ? 0.65 : 1) * hop;
    const weave = pest.kind === 'crow' ? Math.sin(this.time * 2.6 + pest.phase) * 3.4 : 0;
    pest.x = clamp(pest.x + (clamp(goal - pest.x, -1, 1) * pace * clamp((pest.z + 24) / 16, 0.15, 1) + weave * clamp(-pest.z / 8, 0, 1)) * dt, -HALF - 0.6, HALF + 0.6);
    pest.z += pace * dt;
    if (pest.z < -1.1) return;
    if (Math.abs(goal - pest.x) > 0.5) {
      pest.z = -1.1;
      return;
    }
    const plot = this.plots[pest.plot]!;
    if (!plot.alive) return;
    this.bitten = true;
    if (plot.fence) {
      plot.fence = false;
      this.emit('fence', goal, 0);
    } else {
      plot.alive = false;
      this.emit('bite', goal, 0, { kind: pest.kind });
    }
    if (pest.kind === 'boss') {
      pest.z -= 7;
      pest.plot = this.target();
    } else pest.hp = 0;
    if (this.alive > 0) return;
    this.over = true;
    this.emit('over', 0, 0);
  }
}
