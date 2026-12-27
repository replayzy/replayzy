import { clamp, createRng } from '@/game-kit/math';
import type { Rng } from '@/game-kit/math';
import { LEVELS } from './levels';

/** Campo en unidades propias; `y` crece hacia quien juega. */
export const FIELD = { width: 540, height: 640 } as const;
export const COLS = 9;
export const BRICK = { w: FIELD.width / COLS, h: 40 } as const;
export const TOP = 40;
export const PADDLE_Y = 585;
export const R = 11;
export const BOSS_R = 62;

export interface Brick { x: number; y: number; kind: string; hp: number; hit: number }
export interface Ball { x: number; y: number; vx: number; vy: number; hot: number }
export type Gift = 'wide' | 'multi' | 'hot' | 'cannon' | 'net' | 'fish';
const GIFTS: readonly Gift[] = ['wide', 'multi', 'hot', 'cannon', 'net'];
export type IceEvent = { type: 'wall' | 'paddle' | 'rock' | 'crack' | 'break' | 'blast' | 'gift' | 'fish' | 'shot' | 'net' | 'throw' | 'frozen' | 'boss' | 'fall' | 'launch' | 'won' | 'lost'; x: number; y: number; gift?: Gift; combo?: number };

/** El mar helado: barco, bolas, bloques, regalos y jefes. Sin dibujo. */
export class Ice {
  readonly level;
  bricks: Brick[];
  balls: Ball[] = [];
  gifts: { x: number; y: number; kind: Gift }[] = [];
  shots: { x: number; y: number }[] = [];
  snow: { x: number; y: number; vx: number }[] = [];
  boss: { x: number; y: number; hp: number; full: number; hit: number; t: number } | null = null;
  x = FIELD.width / 2;
  goal: number | null = null;
  lives: number;
  readonly start: number;
  wide = 0;
  cannon = 0;
  net = 0;
  frozen = 0;
  combo = 0;
  score = 0;
  over = false;
  time = 0;
  readonly events: IceEvent[] = [];
  readonly counts = { bricks: 0, gifts: 0, blasts: 0, combo: 0, fish: 0, boss: 0 };
  private wait = 0;
  private reload = 0;
  private readonly rng: Rng;
  private readonly up: { hull: number; gifts: number; power: number; magnet: number };

  constructor(id: string, seed: number, { hull = 0, spare = 0, gifts = 0, power = 0, magnet = 0 } = {}) {
    this.level = LEVELS.find((item) => item.id === id) ?? LEVELS[0]!;
    this.rng = createRng(seed);
    this.up = { hull, gifts, power, magnet };
    this.lives = this.start = 3 + spare;
    this.bricks = this.level.map.flatMap((row, r) => [...row].flatMap((kind, c) => (kind === '.' ? [] : [{ x: c * BRICK.w, y: TOP + r * BRICK.h, kind, hp: kind === '2' || kind === 's' ? 2 : kind === '3' ? 3 : 1, hit: 0 }])));
    if (this.level.boss) this.boss = { x: FIELD.width / 2, y: 105, hp: this.level.boss, full: this.level.boss, hit: 0, t: 0 };
    this.dock();
  }

  private emit(type: IceEvent['type'], x: number, y: number, extra: Partial<IceEvent> = {}) {
    this.events.push({ type, x, y, ...extra });
  }

  private dock() {
    this.balls = [{ x: this.x, y: PADDLE_Y - 24, vx: 0, vy: 0, hot: 0 }];
  }

  get half() {
    return (54 + this.up.hull * 5) * (this.wide > 0 ? 1.5 : 1);
  }

  get docked() {
    return this.balls.some((ball) => ball.vy === 0);
  }

  launch() {
    const ball = this.balls.find((item) => item.vy === 0);
    if (!ball || this.over) return;
    const angle = (this.rng() - 0.5) * 0.7;
    ball.vx = Math.sin(angle) * this.level.speed;
    ball.vy = -Math.cos(angle) * this.level.speed;
    this.emit('launch', ball.x, ball.y);
  }

  step(dt: number, move = 0) {
    if (this.over) return;
    this.time += dt;
    for (const key of ['wide', 'cannon', 'net', 'frozen'] as const) this[key] = Math.max(0, this[key] - dt);
    for (const brick of this.bricks) brick.hit = Math.max(0, brick.hit - dt * 6);
    const slow = this.frozen > 0 ? 0.35 : 1;
    if (move) this.x += move * 640 * slow * dt;
    else if (this.goal !== null) this.x += clamp(this.goal - this.x, -1600 * slow * dt, 1600 * slow * dt);
    this.x = clamp(this.x, this.half, FIELD.width - this.half);
    for (const ball of this.balls) {
      if (ball.vy === 0) {
        ball.x = this.x;
        continue;
      }
      ball.hot = Math.max(0, ball.hot - dt);
      // A trocitos: así nunca atraviesa un bloque.
      for (let i = 0; i < 3; i++) this.roll(ball, dt / 3);
    }
    this.balls = this.balls.filter((ball) => ball.y < FIELD.height + 30);
    this.fall(dt);
    this.fire(dt);
    this.menace(dt);
    if (!this.boss && !this.bricks.some((brick) => brick.kind !== '#')) {
      this.over = true;
      this.emit('won', this.x, PADDLE_Y);
    } else if (this.balls.length === 0) this.miss();
  }

  private miss() {
    this.lives -= 1;
    this.combo = 0;
    this.wide = this.cannon = 0;
    this.emit('fall', this.x, FIELD.height);
    if (this.lives > 0) this.dock();
    else {
      this.over = true;
      this.emit('lost', this.x, PADDLE_Y);
    }
  }

  private fall(dt: number) {
    const reach = this.half + 16;
    this.gifts = this.gifts.filter((gift) => {
      gift.y += 150 * dt;
      if (this.up.magnet && gift.y > 330) gift.x += clamp(this.x - gift.x, -1, 1) * 55 * this.up.magnet * dt;
      if (Math.abs(gift.y - PADDLE_Y) < 20 && Math.abs(gift.x - this.x) < reach) {
        this.open(gift.kind);
        return false;
      }
      return gift.y < FIELD.height + 30;
    });
    this.snow = this.snow.filter((flake) => {
      flake.y += 210 * dt;
      flake.x += flake.vx * dt;
      if (Math.abs(flake.y - PADDLE_Y) < 18 && Math.abs(flake.x - this.x) < reach - 6) {
        this.frozen = 1.6;
        this.emit('frozen', this.x, PADDLE_Y);
        return false;
      }
      return flake.y < FIELD.height + 30;
    });
  }

  private open(kind: Gift) {
    if (kind === 'fish') {
      this.counts.fish += 1;
      this.score += 20;
      this.emit('fish', this.x, PADDLE_Y);
      return;
    }
    this.counts.gifts += 1;
    this.emit('gift', this.x, PADDLE_Y, { gift: kind });
    const long = 1 + this.up.power * 0.2;
    if (kind === 'wide') this.wide = 14 * long;
    else if (kind === 'cannon') this.cannon = 7 * long;
    else if (kind === 'net') this.net = 11 * long;
    else if (kind === 'hot') for (const ball of this.balls) ball.hot = 6 * long;
    else {
      const source = this.balls.find((ball) => ball.vy !== 0);
      if (!source || this.balls.length > 9) return;
      const speed = Math.hypot(source.vx, source.vy);
      for (const a of [-0.5, 0.5]) this.balls.push({ ...source, vx: Math.sin(a) * speed, vy: -Math.cos(a) * speed });
    }
  }

  private fire(dt: number) {
    this.reload -= dt;
    if (this.cannon > 0 && this.reload <= 0) {
      this.reload = 0.32;
      for (const k of [-1, 1]) this.shots.push({ x: this.x + k * this.half * 0.7, y: PADDLE_Y - 24 });
      this.emit('shot', this.x, PADDLE_Y);
    }
    this.shots = this.shots.filter((shot) => {
      shot.y -= 640 * dt;
      const brick = this.bricks.find((item) => shot.x > item.x && shot.x < item.x + BRICK.w && shot.y > item.y && shot.y < item.y + BRICK.h);
      if (brick) this.strike(brick, 1);
      else if (this.boss && Math.hypot(shot.x - this.boss.x, shot.y - this.boss.y) < BOSS_R) this.wound(0.34);
      else return shot.y > -10;
      return false;
    });
  }

  /** Muñecos y yetis tiran bolas de nieve que entumecen el barco. */
  private menace(dt: number) {
    if (this.docked) return;
    this.wait -= dt;
    const men = this.bricks.filter((brick) => brick.kind === 's');
    const { boss } = this;
    if (boss) {
      boss.t += dt;
      boss.hit = Math.max(0, boss.hit - dt * 5);
      const angry = 1 + (1 - boss.hp / boss.full) * 0.8;
      boss.x = FIELD.width / 2 + Math.sin(boss.t * 0.7 * angry) * 185;
      boss.y = 105 + Math.sin(boss.t * 1.7) * 18;
    }
    if (this.wait > 0 || (!men.length && !boss)) return;
    this.wait = boss ? 1.9 - (1 - boss.hp / boss.full) * 0.8 : 3.4 / Math.sqrt(men.length);
    const from = boss ? { x: boss.x, y: boss.y + 40 } : { x: men[Math.floor(this.rng() * men.length)]!.x + BRICK.w / 2, y: men[0]!.y + BRICK.h };
    this.snow.push({ ...from, vx: clamp((this.x - from.x) / 2.6, -90, 90) });
    this.emit('throw', from.x, from.y);
  }

  private wound(power: number) {
    const { boss } = this;
    if (!boss) return;
    boss.hp -= power;
    boss.hit = 1;
    this.score += Math.round(25 * power);
    this.emit('boss', boss.x, boss.y);
    if (this.rng() < 0.12 * power) this.gifts.push({ x: boss.x, y: boss.y + 40, kind: GIFTS[Math.floor(this.rng() * GIFTS.length)]! });
    if (boss.hp > 0) return;
    this.counts.boss += 1;
    this.score += 500;
    this.emit('blast', boss.x, boss.y);
    this.boss = null;
    for (const brick of this.bricks) if (brick.kind === '#') brick.kind = '1';
    for (let i = 0; i < 8; i++) this.gifts.push({ x: 60 + i * 60, y: 60 + (i % 3) * 30, kind: 'fish' });
    for (const brick of this.bricks.slice()) this.strike(brick, 9);
  }

  private roll(ball: Ball, dt: number) {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    if (ball.x < R || ball.x > FIELD.width - R) {
      ball.x = clamp(ball.x, R, FIELD.width - R);
      ball.vx *= -1;
      this.emit('wall', ball.x, ball.y);
    }
    if (ball.y < R) {
      ball.y = R;
      ball.vy = Math.abs(ball.vy);
      this.emit('wall', ball.x, ball.y);
    }
    const { half, boss } = this;
    if (ball.vy > 0 && ball.y > PADDLE_Y - 20 && ball.y < PADDLE_Y + 6 && Math.abs(ball.x - this.x) < half + R) {
      // El rebote depende de dónde pega: quien juega apunta.
      const speed = Math.min(this.level.speed * 1.45, Math.hypot(ball.vx, ball.vy) * 1.012);
      const angle = clamp((ball.x - this.x) / half, -1, 1) * 1.05;
      ball.vx = Math.sin(angle) * speed;
      ball.vy = -Math.cos(angle) * speed;
      ball.y = PADDLE_Y - 21;
      this.combo = 0;
      this.emit('paddle', ball.x, ball.y);
    } else if (this.net > 0 && ball.vy > 0 && ball.y > PADDLE_Y + 28) {
      ball.vy = -Math.abs(ball.vy);
      ball.y = PADDLE_Y + 27;
      this.emit('net', ball.x, ball.y);
    }
    if (boss) {
      const [dx, dy] = [ball.x - boss.x, ball.y - boss.y];
      const d = Math.hypot(dx, dy) || 1;
      if (d < BOSS_R + R) {
        const speed = Math.hypot(ball.vx, ball.vy);
        const dot = (ball.vx * dx + ball.vy * dy) / d;
        if (dot < 0) {
          ball.vx -= (2 * dot * dx) / d;
          ball.vy -= (2 * dot * dy) / d;
          const now = Math.hypot(ball.vx, ball.vy) || 1;
          ball.vx *= speed / now;
          ball.vy *= speed / now;
          this.wound(ball.hot > 0 ? 2 : 1);
        }
        ball.x = boss.x + (dx / d) * (BOSS_R + R + 0.5);
        ball.y = boss.y + (dy / d) * (BOSS_R + R + 0.5);
      }
    }
    for (const brick of this.bricks) {
      const [px, py] = [clamp(ball.x, brick.x + 2, brick.x + BRICK.w - 2), clamp(ball.y, brick.y + 2, brick.y + BRICK.h - 2)];
      const [dx, dy] = [ball.x - px, ball.y - py];
      if (dx * dx + dy * dy > R * R) continue;
      const solid = brick.kind === '#' || ball.hot <= 0;
      if (solid) {
        if (Math.abs(dx) > Math.abs(dy)) {
          ball.vx = Math.abs(ball.vx) * Math.sign(dx);
          ball.x = px + Math.sign(dx) * R;
        } else {
          ball.vy = Math.abs(ball.vy) * (Math.sign(dy) || -Math.sign(ball.vy));
          ball.y = py + (Math.sign(dy) || 1) * R;
        }
        // Nunca horizontal del todo: evitaría que volviera a bajar.
        if (Math.abs(ball.vy) < 70) ball.vy = 70 * (Math.sign(ball.vy) || 1);
      }
      this.strike(brick, ball.hot > 0 ? 3 : 1);
      if (solid) break;
    }
  }

  private strike(brick: Brick, power: number) {
    const [x, y] = [brick.x + BRICK.w / 2, brick.y + BRICK.h / 2];
    if (brick.hit < 0.8) brick.hit = 1;
    if (brick.kind === '#') {
      this.emit('rock', x, y);
      return;
    }
    if (brick.hp <= 0) return;
    brick.hp -= power;
    if (brick.hp > 0) {
      this.emit('crack', x, y);
      return;
    }
    this.combo += 1;
    this.counts.bricks += 1;
    this.counts.combo = Math.max(this.counts.combo, this.combo);
    this.score += 10 * Math.min(this.combo, 8);
    this.bricks = this.bricks.filter((item) => item !== brick);
    this.emit('break', x, y, { combo: this.combo });
    if (brick.kind === 'o') this.gifts.push({ x, y, kind: GIFTS[Math.floor(this.rng() * GIFTS.length)]! });
    else if (brick.kind === '*') {
      this.counts.blasts += 1;
      this.emit('blast', x, y);
      for (const other of this.bricks.slice()) if (Math.abs(other.x - brick.x) <= BRICK.w * 1.1 && Math.abs(other.y - brick.y) <= BRICK.h * 1.1) this.strike(other, 3);
    } else if (this.rng() < 0.03 + this.up.gifts * 0.012) this.gifts.push({ x, y, kind: GIFTS[Math.floor(this.rng() * GIFTS.length)]! });
    else if (this.rng() < 0.3) this.gifts.push({ x, y, kind: 'fish' });
  }
}
