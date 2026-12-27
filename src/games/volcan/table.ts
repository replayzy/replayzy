import { clamp, createRng } from '@/game-kit/math';
import type { Rng } from '@/game-kit/math';

type Point = readonly [number, number];
export interface Ball { x: number; y: number; vx: number; vy: number; stuck: number; spin: number; hole: number }
export interface Flipper { x: number; y: number; side: 1 | -1; angle: number; spin: number }
export interface Wall { a: Point; b: Point; bounce: number; kick?: boolean; post?: boolean }
export type TableEvent =
  | { type: 'mask'; i: number; points: number }
  | { type: 'kick' | 'shell' | 'torch' | 'totem' | 'spin'; x: number; y: number; points: number }
  | { type: 'bank' | 'ready' | 'saved' | 'launch' | 'spit' | 'lost' | 'over' | 'eruption' | 'jackpot' | 'crater' | 'calm'; points: number };

/** Mesa en unidades propias: 380 × 640. */
export const R = 9.5;
const GRAVITY = 620;
const REST = 0.52;
const UP = -0.5;
export const LENGTH = 74;
export const CRATER = { x: 190, y: 128 } as const;

export const WALLS: readonly Wall[] = [
  { a: [12, 640], b: [12, 150], bounce: 0.5 }, { a: [368, 640], b: [368, 150], bounce: 0.5 },
  { a: [12, 150], b: [40, 70], bounce: 0.5 }, { a: [40, 70], b: [110, 22], bounce: 0.5 },
  { a: [110, 22], b: [270, 22], bounce: 0.5 }, { a: [270, 22], b: [340, 70], bounce: 0.5 }, { a: [340, 70], b: [368, 150], bounce: 0.5 },
  { a: [46, 424], b: [46, 498], bounce: 0.4, post: true }, { a: [46, 498], b: [112, 542], bounce: 0.3, post: true },
  { a: [334, 424], b: [334, 498], bounce: 0.4, post: true }, { a: [334, 498], b: [268, 542], bounce: 0.3, post: true },
  { a: [84, 410], b: [122, 484], bounce: 1, kick: true }, { a: [84, 410], b: [84, 462], bounce: 0.5 }, { a: [84, 462], b: [122, 484], bounce: 0.4 },
  { a: [296, 410], b: [258, 484], bounce: 1, kick: true }, { a: [296, 410], b: [296, 462], bounce: 0.5 }, { a: [296, 462], b: [258, 484], bounce: 0.4 },
];
/** Sitios donde puede aparecer una concha. */
const SHELLS: readonly Point[] = [[90, 100], [290, 100], [70, 190], [310, 190], [190, 215], [120, 330], [260, 330], [190, 440], [100, 380], [280, 380], [190, 60]];

/** Reglas y física del pinball, sin dibujar nada. */
export class Table {
  readonly balls: Ball[] = [];
  readonly flippers: Flipper[] = [{ x: 113, y: 558, side: 1, angle: REST, spin: 0 }, { x: 267, y: 558, side: -1, angle: REST, spin: 0 }];
  readonly masks = [{ x: 122, y: 236, r: 27 }, { x: 258, y: 236, r: 27 }, { x: 190, y: 306, r: 27 }];
  readonly torches = [{ x: 60, y: 300, lit: false }, { x: 190, y: 388, lit: false }, { x: 320, y: 300, lit: false }];
  /** Dianas que se tumban, dos a cada lado. */
  readonly totems = [{ x: 24, y: 214, up: true }, { x: 24, y: 252, up: true }, { x: 356, y: 214, up: true }, { x: 356, y: 252, up: true }];
  readonly shells: { x: number; y: number }[] = [];
  readonly events: TableEvent[] = [];
  readonly counts = { masks: 0, torches: 0, eruptions: 0, shells: 0, banks: 0, jackpots: 0 };
  score = 0;
  left: number;
  combo = 1;
  erupt = 0;
  saved = 0;
  press = { left: false, right: false };
  over = false;
  private readonly rng: Rng;
  private readonly boost: { save: number; lava: number; shell: number };
  private wait = 2;
  private respawn = 0;
  private queue = 0;

  constructor(seed: number, { save = 0, torch = 0, lava = 0, ball = 0, shell = 0 } = {}) {
    this.rng = createRng(seed);
    this.boost = { save, lava, shell };
    this.left = 3 + ball;
    for (let i = 0; i < torch; i++) this.torches[i * 2]!.lit = true;
  }

  get ready() {
    return this.torches.every((torch) => torch.lit);
  }

  launch() {
    if (this.over || this.balls.length > 0) return;
    this.throwIn();
    this.saved = 7 + this.boost.save * 2;
    this.emit('launch');
  }

  private throwIn() {
    this.balls.push({ x: 190 + (this.rng() - 0.5) * 70, y: 50, vx: (this.rng() < 0.5 ? -1 : 1) * (120 + this.rng() * 160), vy: 30, stuck: 0, spin: 0, hole: 0 });
  }

  private emit(type: 'bank' | 'ready' | 'saved' | 'launch' | 'spit' | 'lost' | 'over' | 'eruption' | 'jackpot' | 'crater' | 'calm', points = 0) {
    this.events.push({ type, points: points ? this.gain(points) : 0 });
  }

  private gain(points: number) {
    const total = points * (this.erupt > 0 ? 2 : 1) * this.combo;
    this.score += total;
    return total;
  }

  step(dt: number) {
    if (this.over) return;
    const erupting = this.erupt > 0;
    this.erupt = Math.max(0, this.erupt - dt);
    if (erupting && this.erupt === 0) this.emit('calm');
    this.saved = Math.max(0, this.saved - dt);
    for (const flipper of this.flippers) {
      const before = flipper.angle;
      flipper.angle = clamp(flipper.angle + ((flipper.side === 1 ? this.press.left : this.press.right) ? -17 : 11) * dt, UP, REST);
      flipper.spin = (flipper.angle - before) / dt;
    }
    this.wait -= dt;
    if (this.wait <= 0) {
      this.wait = 3.4 - this.boost.shell * 0.4;
      const spot = SHELLS[Math.floor(this.rng() * SHELLS.length)]!;
      if (this.shells.length < 4 + this.boost.shell && !this.shells.some((s) => s.x === spot[0] && s.y === spot[1])) this.shells.push({ x: spot[0], y: spot[1] });
    }
    // La multibola sale de una en una, para que se vea venir.
    if (this.queue > 0 && (this.respawn -= dt) <= 0) {
      this.queue -= 1;
      this.respawn = 0.7;
      this.balls.push({ ...CRATER, vx: (this.rng() - 0.5) * 460, vy: 190, stuck: 0, spin: 0, hole: 0 });
      this.balls.at(-1)!.y += 30;
      this.emit('spit');
    }
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const ball = this.balls[i]!;
      if (ball.hole > 0) {
        ball.hole -= dt;
        if (ball.hole <= 0) {
          Object.assign(ball, { x: 190, y: 157, vx: (this.rng() - 0.5) * 420, vy: 170, hole: 0 });
          this.emit('spit');
        }
        continue;
      }
      // Dos pasos por fotograma de simulación: la bola nunca atraviesa una pared.
      for (let k = 0; k < 2 && ball.hole <= 0; k++) this.roll(ball, dt / 2);
      if (ball.y > 668) this.drain(i);
    }
    this.bump();
  }

  private bump() {
    for (let i = 0; i < this.balls.length; i++) for (let k = i + 1; k < this.balls.length; k++) {
      const [a, b] = [this.balls[i]!, this.balls[k]!];
      if (a.hole > 0 || b.hole > 0) continue;
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      const d = Math.hypot(dx, dy);
      if (d >= R * 2 || d === 0) continue;
      const [nx, ny] = [dx / d, dy / d];
      const push = (R * 2 - d) / 2;
      a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
      const along = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (along < 0) { a.vx += nx * along; a.vy += ny * along; b.vx -= nx * along; b.vy -= ny * along; }
    }
  }

  private roll(ball: Ball, dt: number) {
    ball.vy += GRAVITY * dt;
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > 980) {
      ball.vx *= 980 / speed;
      ball.vy *= 980 / speed;
    }
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.spin += speed * dt;
    ball.stuck = speed < 14 ? ball.stuck + dt : 0;
    if (ball.stuck > 1.2) {
      ball.vx += (this.rng() - 0.5) * 300;
      ball.vy -= 260;
    }
    for (const wall of WALLS) {
      const hit = this.collide(ball, wall.a, wall.b, 0, wall.bounce);
      if (hit && wall.kick && hit.speed > 40) {
        ball.vx += hit.nx * 260;
        ball.vy += hit.ny * 260;
        this.events.push({ type: 'kick', x: ball.x, y: ball.y, points: this.gain(5) });
      }
    }
    for (const [i, mask] of this.masks.entries()) {
      const [dx, dy] = [ball.x - mask.x, ball.y - mask.y];
      const d = Math.hypot(dx, dy);
      if (d > mask.r + R || d === 0) continue;
      const [nx, ny] = [dx / d, dy / d];
      ball.x = mask.x + nx * (mask.r + R);
      ball.y = mask.y + ny * (mask.r + R);
      const along = Math.max(0, -(ball.vx * nx + ball.vy * ny)) * 1.6 + 210;
      ball.vx += nx * along;
      ball.vy += ny * along;
      this.counts.masks += 1;
      this.events.push({ type: 'mask', i, points: this.gain(10) });
    }
    for (const torch of this.torches) {
      if (torch.lit || Math.hypot(ball.x - torch.x, ball.y - torch.y) > 24) continue;
      torch.lit = true;
      this.counts.torches += 1;
      this.events.push({ type: 'torch', x: torch.x, y: torch.y, points: this.gain(25) });
      if (this.ready) this.emit('ready');
    }
    for (const totem of this.totems) {
      if (!totem.up || Math.abs(ball.x - totem.x) > 12 + R || Math.abs(ball.y - totem.y) > 15 + R) continue;
      totem.up = false;
      ball.vx = (totem.x < 190 ? 1 : -1) * Math.max(140, Math.abs(ball.vx) * 0.8);
      this.events.push({ type: 'totem', x: totem.x, y: totem.y, points: this.gain(40) });
      if (this.totems.some((item) => item.up)) continue;
      // Los cuatro abajo: sube el multiplicador y se levantan otra vez.
      this.counts.banks += 1;
      this.combo = Math.min(6, this.combo + 1);
      for (const item of this.totems) item.up = true;
      this.emit('bank', 150);
    }
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const shell = this.shells[i]!;
      if (Math.hypot(ball.x - shell.x, ball.y - shell.y) > 23) continue;
      this.shells.splice(i, 1);
      this.counts.shells += 1;
      this.events.push({ type: 'shell', ...shell, points: this.gain(15) });
    }
    for (const flipper of this.flippers) this.collide(ball, [flipper.x, flipper.y], tip(flipper), 7, 0.25, ball.y < flipper.y + 20 ? Math.max(0, -flipper.spin) : 0);
    if (Math.hypot(ball.x - CRATER.x, ball.y - CRATER.y) < 19) this.swallow(ball);
  }

  /** Cráter: con las tres antorchas, erupción y multibola; en plena erupción, premio gordo. */
  private swallow(ball: Ball) {
    ball.hole = 0.8;
    if (this.erupt > 0) {
      this.counts.jackpots += 1;
      this.emit('jackpot', 250);
    } else if (this.ready) {
      this.counts.eruptions += 1;
      this.erupt = 16 + this.boost.lava * 2;
      this.saved = Math.max(this.saved, 9);
      for (const torch of this.torches) torch.lit = false;
      this.queue = Math.min(3, this.counts.eruptions + 1) - this.balls.length + 1;
      this.respawn = 1.3;
      this.emit('eruption', 300);
    } else this.emit('crater', 50);
  }

  private drain(i: number) {
    this.balls.splice(i, 1);
    if (this.saved > 0) {
      this.throwIn();
      this.emit('saved');
      if (this.erupt <= 0) this.saved = 0;
      return;
    }
    if (this.balls.length > 0 || this.queue > 0) return;
    this.left -= 1;
    this.combo = 1;
    this.erupt = 0;
    if (this.left > 0) {
      this.emit('lost');
      return;
    }
    this.over = true;
    this.emit('over');
  }

  /** Choque de la bola con un segmento de grosor `thick`. */
  private collide(ball: Ball, a: Point, b: Point, thick: number, bounce: number, push = 0) {
    const [ex, ey] = [b[0] - a[0], b[1] - a[1]];
    const t = clamp(((ball.x - a[0]) * ex + (ball.y - a[1]) * ey) / (ex * ex + ey * ey), 0, 1);
    const [px, py] = [a[0] + ex * t, a[1] + ey * t];
    const [dx, dy] = [ball.x - px, ball.y - py];
    const d = Math.hypot(dx, dy);
    if (d >= R + thick || d === 0) return null;
    const [nx, ny] = [dx / d, dy / d];
    ball.x = px + nx * (R + thick);
    ball.y = py + ny * (R + thick);
    // Velocidad del punto de contacto, cuando la pala gira.
    const along = ball.vx * nx + ball.vy * ny - push * Math.hypot(px - a[0], py - a[1]);
    if (along < 0) {
      ball.vx -= (1 + bounce) * along * nx;
      ball.vy -= (1 + bounce) * along * ny;
    }
    return { nx, ny, speed: -along };
  }
}

export const tip = ({ x, y, side, angle }: Flipper): Point => [x + Math.cos(angle) * LENGTH * side, y + Math.sin(angle) * LENGTH];
