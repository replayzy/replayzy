import { at, BaseScene, circle, ellipse, fitBoard, line, paint, poly, roundRect, TAU, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { LEVELS } from './levels';
import type { Beach } from './levels';

const COLS = 12;
const ROWS = 7;
const INK = '#4a2b1a';
const SAND = '#f5d28e';
const SEA = '#1fb5c4';
const RED = '#e8452f';
const YELLOW = '#ffcf33';
const LIVES = 10;
/** Pausa entre oleadas, en segundos. */
const REST = 7;

const TOWERS = {
  bucket: { name: 'Cubo', cost: 50, range: 1.9, every: 1.15, damage: 3, splash: 0.75 },
  pistol: { name: 'Pistola', cost: 40, range: 2.3, every: 0.4, damage: 1, splash: 0 },
  fan: { name: 'Molinillo', cost: 45, range: 1.7, every: 0, damage: 0, splash: 0 },
} as const;
type Kind = keyof typeof TOWERS;
const KINDS = Object.keys(TOWERS) as Kind[];
const BUGS = {
  c: { hp: 7, speed: 1.05, pay: 7, size: 1 },
  r: { hp: 5, speed: 1.95, pay: 7, size: 0.8 },
  e: { hp: 24, speed: 0.66, pay: 14, size: 1.25 },
} as const;

interface Tower { col: number; row: number; kind: Kind; level: number; wait: number; aim: number; kick: number }
interface Bug { kind: keyof typeof BUGS; hp: number; max: number; way: number; x: number; y: number; slow: boolean; hurt: number }
interface Drop { x: number; y: number; target: Bug; damage: number; splash: number }

/** Defiende la bandera: cubos, pistolas de agua y molinillos contra los cangrejos. */
export class CastilloDeArenaScene extends BaseScene {
  private readonly beach: Beach;
  private readonly road = new Set<string>();
  private readonly length: number;
  private readonly towers: Tower[] = [];
  private bugs: Bug[] = [];
  private drops: Drop[] = [];
  private queue: string[] = [];
  private wave = 0;
  private rest = REST;
  private gap = 0;
  private shells: number;
  private lives = LIVES;
  private menu: { col: number; row: number } | null = null;

  constructor(api: SceneApi) {
    super(api);
    this.beach = LEVELS.find((item) => item.id === api.level) ?? LEVELS[0]!;
    this.shells = this.beach.shells;
    let length = 0;
    this.beach.path.slice(1).forEach(([x, y], i) => {
      const [px, py] = this.beach.path[i]!;
      const steps = Math.abs(x - px) + Math.abs(y - py);
      length += steps;
      for (let k = 0; k <= steps; k++) this.road.add(`${px + (Math.sign(x - px) * k)},${py + (Math.sign(y - py) * k)}`);
    });
    this.length = length;
  }

  /** En vertical la playa se gira: columnas por filas. */
  private grid() {
    const { view } = this.api;
    const tall = view.height > view.width;
    const board = fitBoard(view, tall ? ROWS : COLS, tall ? COLS : ROWS, { margin: 12, max: 84 });
    return {
      cell: board.cell, left: board.left, top: board.top, tall,
      at: (col: number, row: number) => (tall ? board.at(row, col) : board.at(col, row)),
      pick: (x: number, y: number) => {
        const cell = board.pick(x, y);
        return cell && (tall ? { col: cell.row, row: cell.col } : cell);
      },
    };
  }

  private along(way: number) {
    let left = way;
    const { path } = this.beach;
    for (let i = 1; i < path.length; i++) {
      const [[px, py], [x, y]] = [path[i - 1]!, path[i]!];
      const steps = Math.abs(x - px) + Math.abs(y - py);
      if (left <= steps) return { x: px + ((x - px) * left) / steps, y: py + ((y - py) * left) / steps };
      left -= steps;
    }
    const [x, y] = path.at(-1)!;
    return { x, y };
  }

  private options() {
    if (!this.menu) return [];
    const { menu } = this;
    const { view } = this.api;
    const { cell, at: center } = this.grid();
    const spot = center(menu.col, menu.row);
    const r = Math.max(30, cell * 0.44);
    const gap = r * 2 + 12;
    const x = Math.min(view.width - gap - r - 6, Math.max(gap + r + 6, spot.x));
    const y = spot.y - cell - r * 0.6 < view.top + r ? spot.y + cell + r * 0.4 : spot.y - cell - r * 0.4;
    const tower = this.towers.find((item) => item.col === menu.col && item.row === menu.row);
    if (tower) return tower.level < 3 ? [{ x, y, r, cost: TOWERS[tower.kind].cost * (tower.level + 1), kind: tower.kind, tower }] : [];
    return KINDS.map((kind, i) => ({ x: x + (i - 1) * gap, y, r, cost: TOWERS[kind].cost as number, kind, tower: null }));
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type !== 'down') return;
    const option = this.options().find((item) => Math.hypot(item.x - x, item.y - y) < item.r + 6);
    if (option) {
      this.buy(option);
      return;
    }
    if (this.canCall()) {
      const call = this.callSpot();
      if (Math.hypot(call.x - x, call.y - y) < 36) {
        this.shells += Math.ceil(this.rest) * 2;
        this.rest = 0;
        this.api.play('lap');
        return;
      }
    }
    const cell = this.grid().pick(x, y);
    const same = cell && this.menu && cell.col === this.menu.col && cell.row === this.menu.row;
    this.menu = cell && !same && !this.road.has(`${cell.col},${cell.row}`) ? cell : null;
    if (this.menu) this.api.play('tap');
  }

  private buy({ cost, kind, tower }: { cost: number; kind: Kind; tower: Tower | null }) {
    if (this.shells < cost || !this.menu) {
      this.api.play('hit', 1.5);
      return;
    }
    this.shells -= cost;
    if (tower) tower.level += 1;
    else this.towers.push({ ...this.menu, kind, level: 1, wait: 0, aim: 0, kick: 1 });
    const { x, y } = this.grid().at(this.menu.col, this.menu.row);
    this.particles.burst(x, y, { count: 14, color: [SAND, '#fff3cf'], speed: 170, size: 7 });
    this.api.play('coin', tower ? 1.3 : 1);
    this.menu = null;
  }

  private canCall() {
    return this.rest > 0 && this.wave < this.beach.waves.length && !this.over;
  }

  private callSpot() {
    const [x, y] = this.beach.path[0]!;
    return this.grid().at(x, y);
  }

  protected step(dt: number) {
    if (this.queue.length === 0 && this.bugs.length === 0) {
      if (this.wave >= this.beach.waves.length) {
        this.win();
        return;
      }
      if (this.rest <= 0) this.rest = REST;
    }
    if (this.rest > 0 && this.queue.length === 0 && this.bugs.length === 0) this.rest -= dt;
    if (this.rest <= 0 && this.queue.length === 0 && this.bugs.length === 0) {
      this.queue = [...this.beach.waves[this.wave]!];
      this.wave += 1;
      this.rest = 0;
      this.gap = 0;
    }
    this.gap -= dt;
    if (this.queue.length > 0 && this.gap <= 0) {
      const kind = this.queue.shift()! as Bug['kind'];
      const hp = BUGS[kind].hp * (1 + this.wave * 0.16);
      const start = this.along(0);
      this.bugs.push({ kind, hp, max: hp, way: 0, ...start, slow: false, hurt: 0 });
      this.gap = kind === 'e' ? 1.3 : 0.75;
    }
    this.walk(dt);
    this.shoot(dt);
  }

  private walk(dt: number) {
    for (const bug of this.bugs) {
      const fan = this.towers.filter((tower) => tower.kind === 'fan' && Math.hypot(tower.col - bug.x, tower.row - bug.y) <= TOWERS.fan.range + (tower.level - 1) * 0.35);
      bug.slow = fan.length > 0;
      const drag = fan.reduce((max, tower) => Math.max(max, 0.35 + tower.level * 0.1), 0);
      bug.way += BUGS[bug.kind].speed * (1 - drag) * dt;
      bug.hurt = Math.max(0, bug.hurt - dt * 4);
      Object.assign(bug, this.along(bug.way));
      if (bug.way < this.length) continue;
      bug.hp = 0;
      this.lives -= bug.kind === 'e' ? 2 : 1;
      this.shake.add(9);
      this.api.play('hit');
      if (this.lives <= 0) {
        this.lives = 0;
        this.end('Se llevaron la bandera', { delay: 1.2, outcome: 'lost', stars: 0, detail: 'Pon el molinillo donde el camino pase dos veces: frena a todos.' });
      }
    }
    this.bugs = this.bugs.filter((bug) => bug.hp > 0);
  }

  private shoot(dt: number) {
    for (const tower of this.towers) {
      tower.kick = Math.max(0, tower.kick - dt * 5);
      if (tower.kind === 'fan') continue;
      const { range, every, damage, splash } = TOWERS[tower.kind];
      tower.wait -= dt;
      const reach = range + (tower.level - 1) * 0.25;
      const target = this.bugs.filter((bug) => Math.hypot(bug.x - tower.col, bug.y - tower.row) <= reach).reduce<Bug | null>((best, bug) => (!best || bug.way > best.way ? bug : best), null);
      if (!target) continue;
      const [from, to] = [this.grid().at(tower.col, tower.row), this.grid().at(target.x, target.y)];
      tower.aim = Math.atan2(to.y - from.y, to.x - from.x);
      if (tower.wait > 0) continue;
      tower.wait = every;
      tower.kick = 1;
      this.drops.push({ x: tower.col, y: tower.row, target, damage: damage * (1 + (tower.level - 1) * 0.75), splash });
      this.api.play('tap', tower.kind === 'bucket' ? 0.55 : 1.7);
    }
    for (const drop of this.drops) {
      const [dx, dy] = [drop.target.x - drop.x, drop.target.y - drop.y];
      const d = Math.hypot(dx, dy);
      const go = 9 * dt;
      if (d > go) {
        drop.x += (dx / d) * go;
        drop.y += (dy / d) * go;
        continue;
      }
      const { x, y } = this.grid().at(drop.target.x, drop.target.y);
      this.particles.burst(x, y, { count: drop.splash ? 10 : 3, color: ['#7fe3ee', '#fff'], speed: drop.splash ? 170 : 90, size: 5, life: 0.35 });
      for (const bug of drop.splash ? this.bugs.filter((item) => Math.hypot(item.x - drop.target.x, item.y - drop.target.y) <= drop.splash) : [drop.target]) this.hurt(bug, drop.damage);
      drop.damage = 0;
    }
    this.drops = this.drops.filter((drop) => drop.damage > 0);
    this.bugs = this.bugs.filter((bug) => bug.hp > 0);
  }

  private hurt(bug: Bug, damage: number) {
    if (bug.hp <= 0) return;
    bug.hp -= damage;
    bug.hurt = 1;
    if (bug.hp > 0) return;
    const { pay } = BUGS[bug.kind];
    this.shells += pay;
    const { x, y } = this.grid().at(bug.x, bug.y);
    this.popups.add(x, y - 16, `+${pay}`, '#fff', 22);
    this.api.play('catch', 0.8 + this.rng() * 0.4);
  }

  private win() {
    this.end('¡Castillo a salvo!', { delay: 1.2, outcome: 'won', stars: this.lives === LIVES ? 3 : this.lives >= 6 ? 2 : 1, stats: [{ label: 'Banderas', value: `${this.lives}/${LIVES}` }, { label: 'Torres', value: String(this.towers.length) }] });
  }

  override hud() {
    return [{ label: 'Conchas', value: String(this.shells) }, { label: 'Oleada', value: `${this.wave}/${this.beach.waves.length}` }, { label: 'Banderas', value: String(this.lives), hot: this.lives <= 3 }];
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height }: View) {
    const { cell, at: center } = this.grid();
    ctx.fillStyle = SAND;
    ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < 130; i++) circle(ctx, ((i * 211) % 709) / 709 * width, ((i * 137) % 509) / 509 * height, 1.5 + (i % 3), i % 2 ? '#e8bd70' : '#fbe3ae');
    // La orilla respira
    const start = this.beach.path[0]!;
    const sea = center(-1.1, start[1]);
    const tide = Math.sin(this.time * 0.9) * 7;
    const { tall } = this.grid();
    for (const [offset, color] of [[14, '#fff6dc'], [4, '#8fe6e6'], [-8, SEA]] as const) {
      ctx.beginPath();
      if (tall) {
        ctx.moveTo(0, -10);
        for (let x = 0; x <= width; x += 20) ctx.lineTo(x, sea.y + offset + tide + Math.sin(x / 38 + this.time) * 6);
        ctx.lineTo(width, -10);
      } else {
        ctx.moveTo(-10, 0);
        for (let y = 0; y <= height; y += 20) ctx.lineTo(sea.x + offset + tide + Math.sin(y / 38 + this.time) * 6, y);
        ctx.lineTo(-10, height);
      }
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }
    this.shake.apply(ctx);
    const points = this.beach.path.map(([x, y]) => {
      const spot = center(x, y);
      return [spot.x, spot.y] as const;
    });
    ctx.lineJoin = 'round';
    line(ctx, points, '#d9a556', cell * 0.86);
    line(ctx, points, '#e9bd74', cell * 0.72);
    for (let way = 0.5; way < this.length; way += 0.5) {
      const p = this.along(way);
      const { x, y } = center(p.x, p.y);
      const s = Math.round(way * 2) % 2 ? 1 : -1;
      circle(ctx, x + s * cell * 0.1, y + s * cell * 0.13, cell * 0.035, '#d09a4a');
    }
    if (this.menu) {
      const { x, y } = center(this.menu.col, this.menu.row);
      const tower = this.towers.find((item) => item.col === this.menu!.col && item.row === this.menu!.row);
      if (tower) circle(ctx, x, y, (TOWERS[tower.kind].range + (tower.level - 1) * 0.25) * cell, 'rgba(255,255,255,.35)');
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 4;
      ctx.strokeRect(x - cell * 0.44, y - cell * 0.44, cell * 0.88, cell * 0.88);
      ctx.setLineDash([]);
    }
    for (const tower of this.towers) {
      const { x, y } = center(tower.col, tower.row);
      at(ctx, x, y, () => this.tower(ctx, tower.kind, tower.level, tower.aim, tower.kick), 0, cell / 80);
    }
    for (const bug of this.bugs) {
      const { x, y } = center(bug.x, bug.y);
      at(ctx, x, y, () => crab(ctx, bug, this.time), 0, (cell / 80) * BUGS[bug.kind].size);
      if (bug.hp < bug.max) {
        roundRect(ctx, x - 19, y - cell * 0.48, 38, 8, 4, INK);
        roundRect(ctx, x - 17, y - cell * 0.48 + 2, 34 * (bug.hp / bug.max), 4, 2, '#7bd64f');
      }
    }
    const [ex, ey] = this.beach.path.at(-1)!;
    const home = center(ex, ey);
    at(ctx, home.x, home.y, () => castle(ctx, this.time, this.lives / LIVES), 0, cell / 62);
    for (const drop of this.drops) {
      const { x, y } = center(drop.x, drop.y);
      circle(ctx, x, y, drop.splash ? 9 : 5, INK);
      circle(ctx, x, y, drop.splash ? 6.5 : 3, '#7fe3ee');
    }
    if (this.canCall() && this.bugs.length === 0 && this.queue.length === 0) {
      const { x, y } = this.callSpot();
      circle(ctx, x, y, 31 + Math.sin(this.time * 5) * 2, INK);
      circle(ctx, x, y, 27, RED);
      ctx.beginPath();
      ctx.arc(x, y, 27, -Math.PI / 2, -Math.PI / 2 + (1 - this.rest / REST) * TAU);
      paint(ctx, null, YELLOW, 6);
      poly(ctx, [[x - 7, y - 11], [x + 12, y], [x - 7, y + 11]], '#fff');
    }
    for (const option of this.options()) {
      const poor = this.shells < option.cost;
      ctx.globalAlpha = poor ? 0.6 : 1;
      circle(ctx, option.x, option.y, option.r + 4, INK);
      circle(ctx, option.x, option.y, option.r, poor ? '#d8cdb8' : '#fff6dc');
      at(ctx, option.x, option.y - 7, () => this.tower(ctx, option.kind, option.tower ? option.tower.level + 1 : 1, 0, 0), 0, option.r / 52);
      roundRect(ctx, option.x - 24, option.y + option.r - 15, 48, 24, 12, poor ? '#8a7a68' : RED);
      text(ctx, String(option.cost), option.x, option.y + option.r - 2, 18, '#fff');
      ctx.globalAlpha = 1;
    }
    this.particles.render(ctx);
    this.popups.render(ctx);
    if (this.towers.length === 0 && !this.menu && !this.over) {
      const [w, y] = [Math.min(width - 30, 430), height - 34];
      roundRect(ctx, width / 2 - w / 2, y - 21, w, 42, 21, INK);
      text(ctx, 'Toca la arena para poner una torre', width / 2, y + 1, Math.min(19, w / 24), '#fff6dc');
    }
  }

  private tower(ctx: CanvasRenderingContext2D, kind: Kind, level: number, aim: number, kick: number) {
    ellipse(ctx, 0, 26, 33, 11, 'rgba(74,43,26,.22)');
    if (kind === 'bucket') {
      const lean = kick * 0.35;
      at(ctx, 0, 6, () => {
        poly(ctx, [[-25, -26], [25, -26], [18, 22], [-18, 22]], [RED, '#ff7a2f', '#c7318f'][level - 1]!, INK, 4);
        ellipse(ctx, 0, -26, 25, 8, '#7fe3ee', INK, 4);
        poly(ctx, [[-21, -8], [21, -8], [19, 4], [-19, 4]], YELLOW);
        ctx.beginPath();
        ctx.arc(0, -24, 25, Math.PI * 1.08, Math.PI * 1.92);
        paint(ctx, null, INK, 4);
      }, Math.cos(aim) * lean);
    } else if (kind === 'pistol') {
      ellipse(ctx, 0, 20, 27, 12, '#e8bd70', INK, 4);
      at(ctx, 0, 0, () => {
        const flip = Math.cos(aim) < 0 ? -1 : 1;
        at(ctx, -kick * 5, 0, () => {
          ctx.beginPath();
          ctx.roundRect(-22, -14, 38, 19, 6);
          paint(ctx, ['#3ac15a', '#2f8fe0', '#a24ad0'][level - 1]!, INK, 4);
          poly(ctx, [[-20, 3], [-6, 3], [-10, 22], [-22, 22]], YELLOW, INK, 4);
          ctx.beginPath();
          ctx.roundRect(14, -11, 18, 10, 2);
          paint(ctx, YELLOW, INK, 4);
          ctx.beginPath();
          ctx.roundRect(-16, -28, 21, 15, 5);
          paint(ctx, '#7fe3ee', INK, 4);
        }, 0, 1, flip);
      }, aim);
    } else {
      line(ctx, [[0, 26], [0, -10]], INK, 9);
      line(ctx, [[0, 26], [0, -10]], '#fff', 4);
      at(ctx, 0, -10, () => {
        for (let i = 0; i < 4; i++) at(ctx, 0, 0, () => poly(ctx, [[0, 0], [0, -29], [20, -20]], [RED, YELLOW, SEA, '#fff'][(i + level) % 4]!, INK, 3.5), (i * Math.PI) / 2);
        circle(ctx, 0, 0, 6, INK);
      }, this.time * (3 + level * 2));
    }
    for (let i = 1; i < level; i++) star(ctx, -9 + (i - 1) * 18, 33, 9);
  }
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  poly(ctx, Array.from({ length: 10 }, (_, i) => {
    const k = i % 2 ? r * 0.45 : r;
    return [x + Math.sin((i / 10) * TAU) * k, y - Math.cos((i / 10) * TAU) * k] as const;
  }), YELLOW, INK, 2.5);
}

function crab(ctx: CanvasRenderingContext2D, bug: Bug, time: number) {
  const walk = Math.sin(time * 18 * (bug.slow ? 0.4 : 1) + bug.way * 3);
  const shell = bug.hurt > 0.4 ? '#fff' : bug.kind === 'c' ? RED : bug.kind === 'r' ? '#ff9d2e' : '#c9824f';
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) line(ctx, [[s * 14, 4 + i * 4], [s * (25 + i), 2 + i * 7 + walk * s * (i % 2 ? 3 : -3)], [s * (27 + i), 12 + i * 5]], INK, 4);
  for (const s of [-1, 1]) {
    line(ctx, [[s * 16, -4], [s * 25, -14 + walk * 2]], INK, 6);
    ctx.beginPath();
    ctx.arc(s * 27, -20 + walk * 2, 9, -Math.PI / 2 + s * 0.5, -Math.PI / 2 + s * 0.5 + Math.PI * 1.7);
    ctx.lineTo(s * 27, -20 + walk * 2);
    ctx.closePath();
    paint(ctx, shell, INK, 3.5);
  }
  if (bug.kind === 'e') {
    ctx.beginPath();
    ctx.moveTo(-24, 10);
    ctx.quadraticCurveTo(-26, -34, 4, -40);
    ctx.quadraticCurveTo(28, -28, 24, 10);
    ctx.closePath();
    paint(ctx, bug.hurt > 0.4 ? '#fff' : '#a98bd0', INK, 4);
    for (let i = 0; i < 3; i++) line(ctx, [[-20 + i * 5, -4 - i * 12], [21 - i * 5, -8 - i * 10]], '#6b4a9a', 4);
  }
  ellipse(ctx, 0, 6, 21, 14, shell, INK, 4);
  for (const s of [-1, 1]) {
    line(ctx, [[s * 6, -4], [s * 7, -13]], INK, 3.5);
    circle(ctx, s * 7, -15, 6, INK);
    circle(ctx, s * 7, -15, 4, '#fff');
    circle(ctx, s * 6, -14, 2, INK);
  }
  line(ctx, [[-5, 12], [0, 10], [5, 12]], INK, 2.5);
}

function castle(ctx: CanvasRenderingContext2D, time: number, health: number) {
  const wall = '#e9b565';
  const dark = '#c98c3e';
  ellipse(ctx, 0, 24, 40, 12, 'rgba(74,43,26,.25)');
  for (const [x, w, h] of [[-24, 18, 40], [24, 18, 40], [0, 34, 30]] as const) {
    ctx.beginPath();
    ctx.rect(x - w / 2, 24 - h, w, h);
    for (let i = 0; i < 3; i++) ctx.rect(x - w / 2 + (i * w) / 2.5, 18 - h, w / 5, 8);
    paint(ctx, wall, INK, 3.5);
    ctx.fillStyle = dark;
    ctx.fillRect(x + w / 2 - 5, 27 - h, 3.5, h - 5);
  }
  ctx.beginPath();
  ctx.arc(0, 14, 7, Math.PI, 0);
  ctx.lineTo(7, 24);
  ctx.lineTo(-7, 24);
  ctx.closePath();
  paint(ctx, INK);
  line(ctx, [[0, -8], [0, -44]], INK, 4);
  const wave = Math.sin(time * 5) * 3;
  poly(ctx, [[1, -44], [26, -38 + wave], [1, -28]], health > 0 ? RED : '#999', INK, 3);
}
