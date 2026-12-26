import { at, BaseScene, circle, clamp, damp, ellipse, line, paint, poly, roundRect } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { LEVELS } from './levels';

const NAVY = '#0c2d4f';
const ICE = '#d9f4ff';
const RED = '#ff4b4b';
const YELLOW = '#ffc72c';
/** Campo en unidades propias. */
const FIELD = { width: 540, height: 640 } as const;
const COLS = 9;
const BRICK = { w: FIELD.width / COLS, h: 34 } as const;
const TOP = 60;
const PADDLE_Y = 585;
const R = 10;
const LIVES = 3;

interface Brick { x: number; y: number; kind: string; hp: number; hit: number }
interface Ball { x: number; y: number; vx: number; vy: number; hot: number }
type Gift = 'wide' | 'multi' | 'hot';
const GIFTS: readonly Gift[] = ['wide', 'multi', 'hot'];

/** El barco es la pala; la bola, un proyectil que rompe el hielo. */
export class RompehielosScene extends BaseScene {
  private readonly level;
  private bricks: Brick[];
  private balls: Ball[] = [];
  private gifts: { x: number; y: number; kind: Gift }[] = [];
  private x = FIELD.width / 2;
  private goal: number | null = null;
  private lives = LIVES;
  private wide = 0;
  private combo = 0;
  private tilt = 0;

  constructor(api: SceneApi) {
    super(api);
    this.level = LEVELS.find((item) => item.id === api.level) ?? LEVELS[0];
    this.bricks = this.level.map.flatMap((row, r) => [...row].flatMap((kind, c) => (kind === '.' ? [] : [{ x: c * BRICK.w, y: TOP + r * BRICK.h, kind, hp: kind === '2' ? 2 : kind === '3' ? 3 : 1, hit: 0 }])));
    this.dock();
  }

  private dock() {
    this.balls = [{ x: this.x, y: PADDLE_Y - 24, vx: 0, vy: 0, hot: 0 }];
  }

  private fit() {
    const { width, height, top, bottom } = this.api.view;
    const scale = Math.min((width - 12) / FIELD.width, (height - top - bottom - 6) / FIELD.height);
    return { scale, left: (width - FIELD.width * scale) / 2, top: top + (height - top - bottom - FIELD.height * scale) / 2 };
  }

  private half() {
    return this.wide > 0 ? 82 : 54;
  }

  protected pointer({ type, x, touch }: PointerInput) {
    const { scale, left } = this.fit();
    if (type !== 'cancel') this.goal = (x - left) / scale;
    if (touch ? type === 'up' : type === 'down') this.launch();
  }

  protected action(action: string, down: boolean) {
    if (!down) return;
    if (action === 'left' || action === 'right') this.goal = null;
    else this.launch();
  }

  private launch() {
    const ball = this.balls[0];
    if (!ball || ball.vy !== 0) return;
    const angle = (this.rng() - 0.5) * 0.7;
    ball.vx = Math.sin(angle) * this.level.speed;
    ball.vy = -Math.cos(angle) * this.level.speed;
    this.api.play('boost', 1.2);
  }

  protected step(dt: number) {
    const before = this.x;
    const move = Number(this.api.isHeld('right')) - Number(this.api.isHeld('left'));
    if (move) this.x += move * 620 * dt;
    else if (this.goal !== null) this.x += clamp(this.goal - this.x, -1500 * dt, 1500 * dt);
    const half = this.half();
    this.x = clamp(this.x, half, FIELD.width - half);
    this.tilt = damp(this.tilt, clamp((this.x - before) / dt / 2600, -0.12, 0.12), 8, dt);
    this.wide = Math.max(0, this.wide - dt);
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
    for (const gift of this.gifts) {
      gift.y += 150 * dt;
      if (Math.abs(gift.y - PADDLE_Y) < 20 && Math.abs(gift.x - this.x) < half + 14) {
        gift.y = 9999;
        this.open(gift.kind);
      }
    }
    this.gifts = this.gifts.filter((gift) => gift.y < FIELD.height + 30);
    if (!this.bricks.some((brick) => brick.kind !== '#')) this.win();
    else if (this.balls.length === 0) this.lose();
  }

  private open(kind: Gift) {
    this.api.play('coin');
    this.popups.add(this.x, PADDLE_Y - 40, { wide: '¡Barco grande!', multi: '¡Tres bolas!', hot: '¡Bola de fuego!' }[kind], '#fff', 26);
    if (kind === 'wide') this.wide = 14;
    else if (kind === 'hot') for (const ball of this.balls) ball.hot = 7;
    else {
      const source = this.balls.find((ball) => ball.vy !== 0);
      if (!source) return;
      const speed = Math.hypot(source.vx, source.vy);
      for (const a of [-0.5, 0.5]) this.balls.push({ ...source, vx: Math.sin(a) * speed, vy: -Math.cos(a) * speed });
    }
  }

  private roll(ball: Ball, dt: number) {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    if (ball.x < R || ball.x > FIELD.width - R) {
      ball.x = clamp(ball.x, R, FIELD.width - R);
      ball.vx *= -1;
      this.api.play('tap', 1.4);
    }
    if (ball.y < R) {
      ball.y = R;
      ball.vy = Math.abs(ball.vy);
      this.api.play('tap', 1.4);
    }
    const half = this.half();
    if (ball.vy > 0 && ball.y > PADDLE_Y - 20 && ball.y < PADDLE_Y + 6 && Math.abs(ball.x - this.x) < half + R) {
      // El rebote depende de dónde pega: el jugador apunta.
      const speed = Math.min(this.level.speed * 1.45, Math.hypot(ball.vx, ball.vy) * 1.012);
      const angle = clamp((ball.x - this.x) / half, -1, 1) * 1.05;
      ball.vx = Math.sin(angle) * speed;
      ball.vy = -Math.cos(angle) * speed;
      ball.y = PADDLE_Y - 21;
      this.combo = 0;
      this.api.play('bounce');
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
    brick.hit = 1;
    if (brick.kind === '#') {
      this.api.play('hit', 1.6);
      return;
    }
    if (brick.hp <= 0) return;
    brick.hp -= power;
    this.api.play('catch', 0.8 + Math.min(this.combo, 10) * 0.06);
    if (brick.hp > 0) return;
    this.combo += 1;
    const [x, y] = [brick.x + BRICK.w / 2, brick.y + BRICK.h / 2];
    this.score += 10 * Math.min(this.combo, 8);
    this.bricks = this.bricks.filter((item) => item !== brick);
    this.particles.burst(x, y, { count: 12, color: [ICE, '#8fd6f5', '#fff'], speed: 220, size: 8 });
    if (brick.kind === 'o') {
      this.gifts.push({ x, y, kind: GIFTS[Math.floor(this.rng() * GIFTS.length)]! });
    } else if (brick.kind === '*') {
      this.shake.add(12);
      this.api.play('boost', 0.6);
      this.particles.burst(x, y, { count: 24, color: [RED, YELLOW, '#fff'], speed: 320, size: 9 });
      for (const other of this.bricks) if (Math.abs(other.x - brick.x) <= BRICK.w * 1.1 && Math.abs(other.y - brick.y) <= BRICK.h * 1.1) this.strike(other, 3);
    }
  }

  private lose() {
    this.lives -= 1;
    this.combo = 0;
    this.wide = 0;
    this.api.play('hit', 0.7);
    this.shake.add(10);
    if (this.lives > 0) {
      this.dock();
      return;
    }
    const left = this.bricks.filter((brick) => brick.kind !== '#').length;
    this.end('El hielo gana… por ahora', { outcome: 'lost', stars: 0, detail: left < 8 ? `¡Solo quedaban ${left} bloques!` : 'Pégale con la punta del barco para dar más ángulo.' });
  }

  private win() {
    this.end('¡Paso abierto!', { delay: 1.2, outcome: 'won', stars: this.lives, stats: [{ label: 'Puntos', value: String(this.score) }, { label: 'Bolas de sobra', value: String(this.lives - 1) }] });
  }

  override update(dt: number) {
    super.update(dt);
    for (const brick of this.bricks) brick.hit = damp(brick.hit, 0, 10, dt);
  }

  override hud() {
    return [...this.scoreHud(), { label: 'Bolas', value: '●'.repeat(this.lives) || '–', hot: this.lives === 1 }];
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height }: View) {
    ctx.fillStyle = NAVY;
    ctx.fillRect(0, 0, width, height);
    // Aurora boreal en franjas planas
    for (const [i, color] of ['#12456b', '#17667a', '#1f8a86'].entries()) {
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      for (let x = -10; x <= width + 40; x += 40) ctx.lineTo(x, height * (0.34 - i * 0.1) + Math.sin(x / 130 + i * 1.7 + this.time * 0.3) * 30);
      ctx.lineTo(width + 40, -10);
      ctx.lineTo(-10, -10);
      ctx.fillStyle = color;
      ctx.fill();
    }
    for (let i = 0; i < 40; i++) circle(ctx, (((i * 173) % 599) / 599) * width, (((i * 97 + this.time * (14 + (i % 4) * 7)) % 700) / 700) * height, 1.6 + (i % 3), 'rgba(255,255,255,.55)');
    const { scale, left, top } = this.fit();
    ctx.save();
    ctx.translate(left, top);
    ctx.scale(scale, scale);
    this.shake.apply(ctx);
    // Icebergs que hacen de paredes
    for (const s of [0, 1]) at(ctx, s ? FIELD.width : 0, 0, () => {
      poly(ctx, [[2, -200], [-34, -160], [-22, 120], [-48, 230], [-26, 420], [-56, 700], [2, 700]], ICE);
      poly(ctx, [[-22, 120], [-48, 230], [-26, 420], [-14, 250]], '#a9dff5');
      line(ctx, [[1, -200], [1, 700]], '#8fd6f5', 4);
    }, 0, s ? -1 : 1, 1);
    for (const brick of this.bricks) this.brick(ctx, brick);
    // Mar
    for (const [y, color, k] of [[596, '#1c6fa5', 1], [612, '#155a8a', -1]] as const) {
      ctx.beginPath();
      ctx.moveTo(-60, 700);
      for (let x = -60; x <= FIELD.width + 60; x += 20) ctx.lineTo(x, y + Math.sin(x / 34 + this.time * 2 * k) * 5);
      ctx.lineTo(FIELD.width + 60, 700);
      if (k === -1) this.ship(ctx);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-60, 900);
      for (let x = -60; x <= FIELD.width + 60; x += 20) ctx.lineTo(x, y + Math.sin(x / 34 + this.time * 2 * k) * 5);
      ctx.lineTo(FIELD.width + 60, 900);
      ctx.fill();
    }
    for (const gift of this.gifts) at(ctx, gift.x, gift.y, () => {
      ctx.beginPath();
      ctx.roundRect(-17, -14, 34, 28, 6);
      paint(ctx, { wide: YELLOW, multi: '#7be08a', hot: RED }[gift.kind], NAVY, 4);
      if (gift.kind === 'wide') line(ctx, [[-9, 0], [9, 0]], NAVY, 5);
      else if (gift.kind === 'multi') for (const x of [-8, 0, 8]) circle(ctx, x, 0, 3.4, NAVY);
      else poly(ctx, [[0, -9], [7, 4], [0, 9], [-7, 4]], NAVY);
    }, Math.sin(this.time * 5) * 0.2);
    for (const ball of this.balls) {
      if (ball.hot > 0) for (let i = 1; i < 5; i++) circle(ctx, ball.x - (ball.vx / 60) * i, ball.y - (ball.vy / 60) * i, R - i * 1.6, i % 2 ? YELLOW : RED);
      circle(ctx, ball.x, ball.y, R + 2, NAVY);
      circle(ctx, ball.x, ball.y, R, ball.hot > 0 ? YELLOW : RED);
      circle(ctx, ball.x - 3, ball.y - 3, 3, '#fff');
    }
    this.particles.render(ctx);
    this.popups.render(ctx);
    ctx.restore();
  }

  private brick(ctx: CanvasRenderingContext2D, { x, y, kind, hp, hit }: Brick) {
    const [w, h] = [BRICK.w - 4, BRICK.h - 4];
    at(ctx, x + BRICK.w / 2, y + BRICK.h / 2 + hit * 3, () => {
      const rock = kind === '#';
      const fill = rock ? '#5b6b80' : kind === '*' ? RED : kind === 'o' ? '#8fe3d0' : hp === 1 ? '#fff' : hp === 2 ? '#9fdcf7' : '#4fa9e0';
      roundRect(ctx, -w / 2, -h / 2 + 4, w, h, 7, rock ? '#38465a' : kind === '*' ? '#a82633' : '#3f86b8');
      roundRect(ctx, -w / 2, -h / 2, w, h - 1, 7, hit > 0.6 ? '#fff' : fill);
      roundRect(ctx, -w / 2 + 6, -h / 2 + 5, w * 0.36, 4, 2, 'rgba(255,255,255,.75)');
      if (kind === 'o') {
        ellipse(ctx, 3, 1, 11, 6, YELLOW, NAVY, 2.5);
        poly(ctx, [[-6, 1], [-15, -5], [-15, 7]], YELLOW, NAVY, 2.5);
        circle(ctx, 8, 0, 1.8, NAVY);
      } else if (kind === '*') poly(ctx, Array.from({ length: 12 }, (_, i) => [Math.cos((i * Math.PI) / 6) * (i % 2 ? 5 : 12), Math.sin((i * Math.PI) / 6) * (i % 2 ? 5 : 12)] as const), YELLOW, NAVY, 2);
      else if (rock) for (const [dx, dy] of [[-14, 3], [6, -4], [16, 6]] as const) circle(ctx, dx, dy, 3, '#38465a');
      const full = kind === '2' ? 2 : kind === '3' ? 3 : 1;
      if (hp < full) line(ctx, [[-10, -h / 2 + 2], [-2, -2], [-8, 4], [2, h / 2 - 4]], '#2f6c98', 3);
      if (full - hp > 1) line(ctx, [[14, -h / 2 + 2], [8, 0], [16, h / 2 - 4]], '#2f6c98', 3);
    });
  }

  private ship(ctx: CanvasRenderingContext2D) {
    const half = this.half();
    at(ctx, this.x, PADDLE_Y + Math.sin(this.time * 2) * 2, () => {
      for (let i = 0; i < 3; i++) {
        const k = (this.time * 0.7 + i / 3) % 1;
        circle(ctx, 4 - this.tilt * 200 * k, -46 - k * 34, 5 + k * 9, `rgba(255,255,255,${0.5 * (1 - k)})`);
      }
      ctx.beginPath();
      ctx.rect(-3, -44, 14, 20);
      paint(ctx, YELLOW, NAVY, 3.5);
      ctx.fillStyle = NAVY;
      ctx.fillRect(-3, -44, 14, 6);
      ctx.beginPath();
      ctx.roundRect(-26, -30, 52, 20, 3);
      paint(ctx, '#fff', NAVY, 3.5);
      for (const x of [-16, -4, 8]) circle(ctx, x + 3, -20, 3.6, NAVY);
      poly(ctx, [[-half - 6, -13], [half + 6, -13], [half - 12, 26], [-half + 12, 26]], RED, NAVY, 4);
      line(ctx, [[-half + 1, -4], [half - 1, -4]], '#fff', 4);
    }, this.tilt);
  }
}
