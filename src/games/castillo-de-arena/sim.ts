import { LEVELS } from './levels';
import type { Beach, BugKind, Spot, TowerKind } from './levels';

export const COLS = 12;
export const ROWS = 7;
export const MAX_LEVEL = 3;
/** Pausa entre oleadas, en segundos. */
export const REST = 9;
const WAVE_EVERY = 38;
const ICE_EVERY = 46;
const ICE_TIME = 3.5;

interface TowerSpec { name: string; hint: string; cost: number; range: number; every: number; damage: number; splash: number; air: boolean }
export const TOWERS: Record<TowerKind, TowerSpec> = {
  pistol: { name: 'Pistola', hint: 'rápida, y da a las gaviotas', cost: 40, range: 2.3, every: 0.42, damage: 1, splash: 0, air: true },
  bucket: { name: 'Cubo', hint: 'salpica a varios', cost: 50, range: 1.9, every: 1.15, damage: 3, splash: 0.8, air: false },
  fan: { name: 'Molinillo', hint: 'frena a los que pasan', cost: 45, range: 1.75, every: 0, damage: 0, splash: 0, air: true },
  jelly: { name: 'Medusa', hint: 'calambre que salta a tres', cost: 90, range: 2.1, every: 1.05, damage: 3.4, splash: 0, air: true },
  catapult: { name: 'Catapulta', hint: 'muy lejos y muy fuerte', cost: 110, range: 3.7, every: 2.5, damage: 13, splash: 1.05, air: false },
  parasol: { name: 'Sombrilla', hint: 'anima a las torres vecinas', cost: 80, range: 1.6, every: 0, damage: 0, splash: 0, air: false },
};
export const BUGS: Record<BugKind, { hp: number; speed: number; pay: number; size: number; bite: number }> = {
  c: { hp: 7, speed: 1.05, pay: 7, size: 1, bite: 1 },
  r: { hp: 5, speed: 1.95, pay: 6, size: 0.78, bite: 1 },
  e: { hp: 25, speed: 0.66, pay: 14, size: 1.2, bite: 2 },
  g: { hp: 8, speed: 1.25, pay: 8, size: 1, bite: 1 },
  l: { hp: 16, speed: 0.85, pay: 6, size: 1, bite: 2 },
  p: { hp: 26, speed: 0.8, pay: 15, size: 1.05, bite: 2 },
  k: { hp: 210, speed: 0.46, pay: 70, size: 2, bite: 5 },
};

export interface Tower { col: number; row: number; kind: TowerKind; level: number; wait: number; aim: number; kick: number; spent: number; cheer: number }
export interface Bug { id: number; kind: BugKind; route: number; hp: number; max: number; way: number; x: number; y: number; aim: number; slow: number; hurt: number; push: number }
export interface Shot { kind: TowerKind; x: number; y: number; fromX: number; fromY: number; target: Bug; tx: number; ty: number; t: number; time: number; damage: number; splash: number }
export type SimEvent =
  | { type: 'shoot' | 'splash' | 'zap'; kind: TowerKind; x: number; y: number; links?: Spot[] }
  | { type: 'dead'; bug: Bug; pay: number }
  | { type: 'bite'; bug: Bug } | { type: 'wave'; boss: boolean } | { type: 'won' | 'lost' };
interface Extras { shells?: number; power?: number; range?: number; tide?: number; lives?: number }

interface Route { points: readonly Spot[]; length: number }

export const towerRange = (tower: { kind: TowerKind; level: number }, extra = 0) => TOWERS[tower.kind].range + (tower.level - 1) * 0.3 + (tower.kind === 'parasol' ? 0 : extra * 0.08);
const might = (level: number) => [1, 1.9, 3.5][level - 1]!;

/** Toda la partida sin dibujar nada: caminos, oleadas, torres y conchas. */
export class Siege {
  readonly beach: Beach;
  readonly number: number;
  readonly routes: readonly Route[];
  readonly road = new Set<string>();
  readonly towers: Tower[] = [];
  readonly maxLives: number;
  bugs: Bug[] = [];
  shots: Shot[] = [];
  events: SimEvent[] = [];
  shells: number;
  lives: number;
  wave = 0;
  rest = REST + 4;
  /** Espera de cada poder. */
  tide = 0;
  ice = 0;
  frozen = 0;
  kills = 0;
  built = 0;
  over: 'won' | 'lost' | null = null;
  private queue: BugKind[] = [];
  private gap = 0;
  private born = 0;
  private readonly rocks: Set<string>;
  private readonly extras: Required<Extras>;

  constructor(level: string | null, extras: Extras = {}) {
    this.beach = LEVELS.find((item) => item.id === level) ?? LEVELS[0]!;
    this.number = LEVELS.indexOf(this.beach) + 1;
    this.extras = { shells: 0, power: 0, range: 0, tide: 0, lives: 0, ...extras };
    this.shells = this.beach.shells + this.extras.shells * 15;
    this.lives = this.maxLives = 10 + this.extras.lives;
    this.rocks = new Set(this.beach.rocks.map(String));
    this.routes = this.beach.paths.map((points) => {
      let length = 0;
      points.slice(1).forEach(([x, y], i) => {
        const [px, py] = points[i]!;
        const steps = Math.abs(x - px) + Math.abs(y - py);
        length += steps;
        for (let k = 0; k <= steps; k++) this.road.add(`${px + Math.sign(x - px) * k},${py + Math.sign(y - py) * k}`);
      });
      return { points, length };
    });
  }

  get home() {
    return this.beach.paths[0]!.at(-1)!;
  }
  get rangeBonus() {
    return this.extras.range;
  }
  get tideTime() {
    return WAVE_EVERY - this.extras.tide * 3;
  }
  get iceTime() {
    return ICE_EVERY - this.extras.tide * 3;
  }
  get waiting() {
    return this.queue.length === 0 && this.bugs.length === 0 && !this.over;
  }

  towerAt(col: number, row: number) {
    return this.towers.find((tower) => tower.col === col && tower.row === row);
  }
  free(col: number, row: number) {
    const key = `${col},${row}`;
    return col >= 0 && row >= 0 && col < COLS && row < ROWS && !this.road.has(key) && !this.rocks.has(key);
  }
  upgradeCost(tower: Tower) {
    return TOWERS[tower.kind].cost * tower.level;
  }
  build(kind: TowerKind, col: number, row: number) {
    const { cost } = TOWERS[kind];
    if (this.shells < cost || !this.free(col, row) || this.towerAt(col, row)) return false;
    this.shells -= cost;
    this.built += 1;
    this.towers.push({ col, row, kind, level: 1, wait: 0.2, aim: Math.PI, kick: 1, spent: cost, cheer: 0 });
    return true;
  }
  upgrade(tower: Tower) {
    const cost = this.upgradeCost(tower);
    if (tower.level >= MAX_LEVEL || this.shells < cost) return false;
    this.shells -= cost;
    tower.spent += cost;
    tower.level += 1;
    tower.kick = 1;
    return true;
  }
  refund(tower: Tower) {
    return Math.round(tower.spent * 0.7);
  }
  sell(tower: Tower) {
    this.shells += this.refund(tower);
    this.towers.splice(this.towers.indexOf(tower), 1);
  }

  /** La ola devuelve a todos hacia el mar. */
  useTide() {
    if (this.tide > 0 || this.bugs.length === 0) return false;
    this.tide = this.tideTime;
    for (const bug of this.bugs) if (bug.kind !== 'g') bug.push = bug.kind === 'k' ? 1.2 : 3.2;
    return true;
  }
  useIce() {
    if (this.ice > 0 || this.bugs.length === 0) return false;
    this.ice = this.iceTime;
    this.frozen = ICE_TIME;
    return true;
  }
  /** Adelantar la oleada da conchas de propina. */
  call() {
    if (!this.waiting || this.rest <= 0 || this.wave >= this.beach.waves.length) return 0;
    const tip = Math.ceil(this.rest) * 2;
    this.shells += tip;
    this.rest = 0;
    return tip;
  }

  along(route: number, way: number): { x: number; y: number; aim: number } {
    const { points } = this.routes[route]!;
    let left = Math.max(0, way);
    for (let i = 1; i < points.length; i++) {
      const [[px, py], [x, y]] = [points[i - 1]!, points[i]!];
      const steps = Math.abs(x - px) + Math.abs(y - py);
      if (left <= steps) return { x: px + ((x - px) * left) / steps, y: py + ((y - py) * left) / steps, aim: Math.atan2(y - py, x - px) };
      left -= steps;
    }
    const [x, y] = points.at(-1)!;
    return { x, y, aim: 0 };
  }
  /** Las gaviotas no siguen el camino: van derechas. */
  private place(bug: Bug) {
    if (bug.kind !== 'g') return this.along(bug.route, bug.way);
    const { points, length } = this.routes[bug.route]!;
    const [[x, y], [hx, hy]] = [points[0]!, points.at(-1)!];
    const t = Math.min(1, bug.way / length);
    return { x: x + (hx - x) * t, y: y + (hy - y) * t, aim: Math.atan2(hy - y, hx - x) };
  }
  private spawn(kind: BugKind, route: number, way = 0, thin = 1) {
    const hp = BUGS[kind].hp * this.beach.tough * (0.85 + this.wave * 0.13) * thin;
    const bug: Bug = { id: this.born++, kind, route, hp, max: hp, way, x: 0, y: 0, aim: 0, slow: 0, hurt: 0, push: 0 };
    Object.assign(bug, this.place(bug));
    this.bugs.push(bug);
  }

  step(dt: number) {
    if (this.over) return;
    this.tide = Math.max(0, this.tide - dt);
    this.ice = Math.max(0, this.ice - dt);
    this.frozen = Math.max(0, this.frozen - dt);
    if (this.waiting) {
      if (this.wave >= this.beach.waves.length) {
        this.over = 'won';
        this.events.push({ type: 'won' });
        return;
      }
      if (this.wave > 0 && this.rest <= 0) this.rest = REST;
      this.rest -= dt;
      if (this.rest <= 0) this.launch();
    } else if (this.rest !== 0) this.rest = 0;
    this.gap -= dt;
    if (this.queue.length > 0 && this.gap <= 0) {
      const kind = this.queue.shift()!;
      this.spawn(kind, this.born % this.routes.length);
      this.gap = kind === 'k' ? 2.6 : kind === 'e' ? 1.2 : 0.72;
    }
    this.walk(dt);
    this.fire(dt);
    if (this.lives <= 0 && !this.over) {
      this.lives = 0;
      this.over = 'lost';
      this.events.push({ type: 'lost' });
    }
  }

  private launch() {
    const wave = this.beach.waves[this.wave]!;
    this.queue = [...wave] as BugKind[];
    this.wave += 1;
    this.rest = 0;
    this.gap = 0;
    this.events.push({ type: 'wave', boss: wave.includes('k') });
  }

  private walk(dt: number) {
    for (const bug of this.bugs) {
      bug.hurt = Math.max(0, bug.hurt - dt * 5);
      bug.slow = 0;
      for (const tower of this.towers) if (tower.kind === 'fan' && Math.hypot(tower.col - bug.x, tower.row - bug.y) <= towerRange(tower, this.extras.range)) bug.slow = Math.max(bug.slow, 0.3 + tower.level * 0.12);
      if (bug.kind === 'k') bug.slow *= 0.5;
      if (bug.kind === 'p') for (const other of this.bugs) if (other !== bug && Math.hypot(other.x - bug.x, other.y - bug.y) < 1.6) other.hp = Math.min(other.max, other.hp + 1.6 * this.beach.tough * dt);
      const speed = BUGS[bug.kind].speed * (1 - bug.slow) * (this.frozen > 0 ? (bug.kind === 'k' ? 0.5 : 0) : 1);
      if (bug.push > 0) {
        const back = Math.min(bug.push, 5 * dt);
        bug.push -= back;
        bug.way = Math.max(0, bug.way - back);
      } else bug.way += speed * dt;
      Object.assign(bug, this.place(bug));
      if (bug.way < this.routes[bug.route]!.length) continue;
      bug.hp = 0;
      this.lives -= BUGS[bug.kind].bite;
      this.events.push({ type: 'bite', bug });
    }
    this.bugs = this.bugs.filter((bug) => bug.hp > 0);
  }

  private fire(dt: number) {
    for (const tower of this.towers) {
      tower.kick = Math.max(0, tower.kick - dt * 4.5);
      tower.cheer = 0;
      const spec = TOWERS[tower.kind];
      if (spec.every === 0) continue;
      for (const other of this.towers) if (other.kind === 'parasol' && Math.hypot(other.col - tower.col, other.row - tower.row) <= towerRange(other)) tower.cheer = Math.max(tower.cheer, 0.1 + other.level * 0.15);
      tower.wait -= dt;
      const reach = towerRange(tower, this.extras.range);
      const target = this.nearest(tower.col, tower.row, reach, spec.air);
      if (!target) continue;
      tower.aim = Math.atan2(target.y - tower.row, target.x - tower.col);
      if (tower.wait > 0) continue;
      tower.wait = spec.every;
      tower.kick = 1;
      const damage = spec.damage * might(tower.level) * (1 + tower.cheer) * (1 + this.extras.power * 0.06);
      if (tower.kind === 'jelly') {
        this.zap(tower, target, damage);
        continue;
      }
      const far = Math.hypot(target.x - tower.col, target.y - tower.row);
      this.shots.push({ kind: tower.kind, x: tower.col, y: tower.row, fromX: tower.col, fromY: tower.row, target, tx: target.x, ty: target.y, t: 0, time: tower.kind === 'pistol' ? far / 13 : 0.3 + far * 0.13, damage, splash: spec.splash });
      this.events.push({ type: 'shoot', kind: tower.kind, x: tower.col, y: tower.row });
    }
    for (const shot of this.shots) {
      shot.t += dt / shot.time;
      if (shot.target.hp > 0) [shot.tx, shot.ty] = [shot.target.x, shot.target.y];
      const t = Math.min(1, shot.t);
      shot.x = shot.fromX + (shot.tx - shot.fromX) * t;
      shot.y = shot.fromY + (shot.ty - shot.fromY) * t;
      if (t < 1) continue;
      this.events.push({ type: 'splash', kind: shot.kind, x: shot.tx, y: shot.ty });
      if (shot.splash > 0) {
        for (const bug of this.bugs) if (bug.kind !== 'g' && Math.hypot(bug.x - shot.tx, bug.y - shot.ty) <= shot.splash) this.hurt(bug, shot.damage);
      } else this.hurt(shot.target, shot.damage);
    }
    this.shots = this.shots.filter((shot) => shot.t < 1);
    this.bugs = this.bugs.filter((bug) => bug.hp > 0);
  }

  /** El más adelantado de los que están a tiro. */
  private nearest(x: number, y: number, reach: number, air: boolean, skip?: ReadonlySet<Bug>) {
    let best: Bug | null = null;
    let lead = -1;
    for (const bug of this.bugs) {
      if (bug.hp <= 0 || (!air && bug.kind === 'g') || skip?.has(bug) || Math.hypot(bug.x - x, bug.y - y) > reach) continue;
      const done = bug.way / this.routes[bug.route]!.length;
      if (done > lead) [best, lead] = [bug, done];
    }
    return best;
  }

  private zap(tower: Tower, first: Bug, damage: number) {
    const hit = new Set<Bug>();
    const links: Spot[] = [[tower.col, tower.row]];
    let bug: Bug | null = first;
    while (bug && hit.size < 2 + tower.level) {
      hit.add(bug);
      links.push([bug.x, bug.y]);
      this.hurt(bug, damage);
      bug = this.nearest(bug.x, bug.y, 1.7, true, hit);
    }
    this.events.push({ type: 'zap', kind: 'jelly', x: tower.col, y: tower.row, links });
  }

  private hurt(bug: Bug, damage: number) {
    if (bug.hp <= 0) return;
    bug.hp -= damage;
    bug.hurt = 1;
    if (bug.hp > 0) return;
    const { pay } = BUGS[bug.kind];
    this.shells += pay;
    this.kills += 1;
    this.events.push({ type: 'dead', bug, pay });
    // De la lata salen los que iban dentro.
    if (bug.kind === 'l') for (let i = 0; i < 3; i++) this.spawn('r', bug.route, Math.max(0, bug.way - i * 0.35), 0.7);
  }
}
