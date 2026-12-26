import { at, BaseScene, circle, clamp, damp, ellipse, line, paint, poly, roundRect, TAU } from '@/game-kit';
import type { PointerInput, SceneApi, Side, View } from '@/game-kit';
import { LEVELS } from './levels';
import type { Hole } from './levels';
import { BALL, CUP, FIELD, MAX_SPEED, moveBall } from './sim';
import type { Ball } from './sim';

const INK = '#1c2b33';
const TEAL = '#4fb3a5';
const PINK = '#ee6a5b';
const CREAM = '#f8ecd0';
const MUSTARD = '#e8b13c';

/** Arrastra hacia atrás y suelta, como un tirachinas. */
export class MinigolfMarcianoScene extends BaseScene {
  private readonly hole: Hole;
  /** En un duelo hay dos bolas y se tira por turnos. A solas solo se usa la primera. */
  private readonly balls: Record<Side, Ball & { strokes: number; done: boolean }>;
  private turn: Side = 1;
  private moving = false;
  private slow = 0;
  private pull: { x: number; y: number; dx: number; dy: number } | null = null;
  private sink = 0;
  private trail: { x: number; y: number }[] = [];

  constructor(api: SceneApi) {
    super(api);
    this.hole = LEVELS.find((item) => item.id === api.level) ?? LEVELS[0]!;
    const [x, y] = this.hole.start;
    const ball = () => ({ x, y, vx: 0, vy: 0, strokes: 0, done: false });
    this.balls = { 1: ball(), 2: ball() };
  }

  private get ball() {
    return this.balls[this.turn];
  }

  private field() {
    const { width, height, top, bottom } = this.api.view;
    const tall = height > width;
    const [w, h] = tall ? [FIELD.height, FIELD.width] : [FIELD.width, FIELD.height];
    const scale = Math.min((width - 40) / w, (height - top - bottom - 46) / h);
    const [left, y0] = [(width - w * scale) / 2, top + 16 + (height - top - bottom - 46 - h * scale) / 2];
    return { scale, tall, left, top: y0, at: (x: number, y: number) => (tall ? { x: left + y * scale, y: y0 + (FIELD.width - x) * scale } : { x: left + x * scale, y: y0 + y * scale }) };
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type === 'down' && !this.moving && this.mine(this.turn)) this.pull = { x, y, dx: 0, dy: 0 };
    else if (type === 'move' && this.pull) {
      this.pull.dx = this.pull.x - x;
      this.pull.dy = this.pull.y - y;
    } else if (type === 'up' && this.pull) {
      const { dx, dy } = this.pull;
      this.pull = null;
      const force = this.force(dx, dy);
      if (force > 0.05) this.hit(Math.atan2(dy, dx), force);
    } else if (type === 'cancel') this.pull = null;
  }

  private force(dx: number, dy: number) {
    return clamp(Math.hypot(dx, dy) / 170, 0, 1);
  }

  private hit(angle: number, force: number) {
    const [vx, vy] = [Math.cos(angle) * force * MAX_SPEED, Math.sin(angle) * force * MAX_SPEED];
    // Del lienzo al campo, que en vertical está girado.
    const { tall } = this.field();
    const move: [number, number] = tall ? [-vy, vx] : [vx, vy];
    if (!this.sendMove(move)) this.launch(...move);
  }

  private launch(vx: number, vy: number) {
    Object.assign(this.ball, { vx, vy });
    this.moving = true;
    this.slow = 0;
    this.ball.strokes += 1;
    this.trail = [];
    this.api.play('bounce', 0.8 + (Math.hypot(vx, vy) / MAX_SPEED) * 0.6);
  }

  protected step(dt: number) {
    if (!this.moving) {
      const move = this.api.versus && this.nextMove();
      if (!Array.isArray(move)) return;
      const [vx, vy] = move.map(Number) as [number, number];
      if (Math.sqrt(vx * vx + vy * vy) <= MAX_SPEED * 1.01) this.launch(vx, vy);
      return;
    }
    const event = moveBall(this.ball, this.hole, dt);
    this.slow += dt;
    if (this.trail.length === 0 || Math.hypot(this.trail.at(-1)!.x - this.ball.x, this.trail.at(-1)!.y - this.ball.y) > 1.2) this.trail.push({ x: this.ball.x, y: this.ball.y });
    if (this.trail.length > 26) this.trail.shift();
    if (event === 'wall') this.api.play('tap', 1.5);
    if (event === 'stop' || this.slow > 12) {
      this.ball.vx = this.ball.vy = 0;
      this.moving = false;
      const spent = this.ball.strokes >= this.hole.par + 5;
      if (this.api.versus) {
        if (spent) Object.assign(this.ball, { done: true, strokes: this.ball.strokes + 1 });
        this.pass();
      } else if (spent) this.end('Se acabaron los golpes', { outcome: 'lost', stars: 0, detail: 'Prueba a rebotar en las paredes: a veces es el camino más corto.' });
      return;
    }
    if (event !== 'cup') return;
    this.moving = false;
    this.sink = 1;
    const { x, y } = this.field().at(...this.hole.cup);
    this.particles.burst(x, y, { count: 26, color: [TEAL, PINK, MUSTARD, CREAM], speed: 260, size: 7 });
    this.api.play('coin');
    if (this.api.versus) {
      this.ball.done = true;
      this.pass();
      return;
    }
    const { strokes } = this.ball;
    const over = strokes - this.hole.par;
    const name = strokes === 1 ? '¡Hoyo en uno!' : over < 0 ? '¡Bajo par!' : over === 0 ? '¡Par!' : 'Dentro';
    this.end(name, { delay: 1.3, outcome: 'won', stars: over <= 0 ? 3 : over === 1 ? 2 : 1, stats: [{ label: 'Golpes', value: String(strokes) }, { label: 'Par', value: String(this.hole.par) }] });
  }

  /** Turno del otro, si aún no ha metido la suya. */
  private pass() {
    const { 1: a, 2: b } = this.balls;
    if (a.done && b.done) {
      this.end('Hoyo terminado', { delay: 1.5, winner: a.strokes === b.strokes ? 0 : a.strokes < b.strokes ? 1 : 2 });
      return;
    }
    const other = this.turn === 1 ? 2 : 1;
    if (!this.balls[other].done) this.turn = other;
  }

  override update(dt: number) {
    super.update(dt);
    this.sink = damp(this.sink, 0, 1.4, dt);
  }

  override hud() {
    if (this.api.versus) return this.versusHud(this.turn, (side) => `${this.balls[side].strokes}${this.balls[side].done ? ' ✓' : ''}`);
    return [{ label: 'Hoyo', value: this.api.level }, { label: 'Par', value: String(this.hole.par) }, { label: 'Golpes', value: String(this.ball.strokes), hot: this.ball.strokes > this.hole.par }];
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height }: View) {
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < 70; i++) circle(ctx, ((i * 197) % 613) / 613 * width, ((i * 131) % 419) / 419 * height, 1 + (i % 3) * 0.8, i % 4 ? CREAM : MUSTARD);
    // Saturno de portada
    at(ctx, width * 0.9, height * 0.16, () => {
      circle(ctx, 0, 0, 34, PINK);
      ellipse(ctx, 0, 0, 60, 13, null, MUSTARD, 7, -0.3);
      ctx.beginPath();
      ctx.arc(0, 0, 34, Math.PI - 0.3, TAU - 0.3);
      ctx.fillStyle = PINK;
      ctx.fill();
    });
    const { scale, left, top, tall, at: spot } = this.field();
    const [w, h] = tall ? [FIELD.height * scale, FIELD.width * scale] : [FIELD.width * scale, FIELD.height * scale];
    const box = (x: number, y: number, bw: number, bh: number) => {
      const [a, b] = [spot(x, y), spot(x + bw, y + bh)];
      return [Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(a.x - b.x), Math.abs(a.y - b.y)] as const;
    };
    roundRect(ctx, left - 14, top - 14, w + 28, h + 28, 26, CREAM);
    roundRect(ctx, left - 8, top - 8, w + 16, h + 16, 20, TEAL);
    roundRect(ctx, left, top, w, h, 12, '#d9604a');
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(left, top, w, h, 12);
    ctx.clip();
    for (let i = 0; i < 10; i++) {
      const { x, y } = spot(((i * 37) % 100), ((i * 23) % 60));
      ellipse(ctx, x, y, scale * (4 + (i % 4) * 2), scale * (2 + (i % 3)), i % 2 ? '#cf5340' : '#e2705a');
    }
    for (const [x, y, r] of this.hole.dust ?? []) {
      const c = spot(x, y);
      circle(ctx, c.x, c.y, r * scale, '#eba985');
      for (let i = 0; i < 14; i++) circle(ctx, c.x + Math.cos(i * 2.4) * r * scale * ((i % 5) / 5.5), c.y + Math.sin(i * 2.4) * r * scale * ((i % 5) / 5.5), scale * 0.45, '#d98a63');
    }
    for (const [x, y, r] of this.hole.craters ?? []) {
      const c = spot(x, y);
      for (const [k, color] of [[1, '#b5432f'], [0.74, '#96341f'], [0.46, '#6f2416'], [0.2, '#4d170e']] as const) circle(ctx, c.x, c.y, r * scale * k, color);
      const pulse = 1.9 - ((this.time * 0.5) % 1) * 0.9;
      ellipse(ctx, c.x, c.y, r * scale * pulse, r * scale * pulse, null, 'rgba(28,43,51,.25)', 3);
    }
    for (const [x, y, r] of this.hole.geysers ?? []) {
      const c = spot(x, y);
      circle(ctx, c.x, c.y, r * scale, '#4fb3a5');
      circle(ctx, c.x, c.y, r * scale * 0.7, '#8fdcc9');
      for (let i = 0; i < 3; i++) {
        const k = (this.time * 0.8 + i / 3) % 1;
        ellipse(ctx, c.x, c.y, r * scale * k * 1.9, r * scale * k * 1.9, null, `rgba(248,236,208,${(1 - k) * 0.8})`, 4);
      }
    }
    // Hoyo con bandera
    const cup = spot(...this.hole.cup);
    circle(ctx, cup.x, cup.y, CUP * scale + 4, CREAM);
    circle(ctx, cup.x, cup.y, CUP * scale, INK);
    ctx.restore();
    for (const [x, y, bw, bh] of this.hole.walls ?? []) {
      const [bx, by, sw, sh] = box(x, y, bw, bh);
      roundRect(ctx, bx, by + 6, sw, sh, 7, INK);
      roundRect(ctx, bx, by, sw, sh, 7, TEAL);
      roundRect(ctx, bx + 4, by + 4, sw - 8, sh - 8, 4, '#6ccbbd');
    }
    for (const [i, p] of this.trail.entries()) {
      const s = spot(p.x, p.y);
      circle(ctx, s.x, s.y, (i / this.trail.length) * scale * 0.9, 'rgba(248,236,208,.4)');
    }
    line(ctx, [[cup.x, cup.y], [cup.x, cup.y - 62]], INK, 5);
    const wave = Math.sin(this.time * 4) * 4;
    poly(ctx, [[cup.x, cup.y - 62], [cup.x + 36, cup.y - 52 + wave], [cup.x, cup.y - 36]], MUSTARD, INK, 3);
    const b = spot(this.ball.x, this.ball.y);
    if (this.pull) {
      const force = this.force(this.pull.dx, this.pull.dy);
      const angle = Math.atan2(this.pull.dy, this.pull.dx);
      if (force > 0.05) for (let i = 1; i <= 9; i++) circle(ctx, b.x + Math.cos(angle) * i * force * 17, b.y + Math.sin(angle) * i * force * 17, 5.5 - i * 0.35, force > 0.8 ? MUSTARD : CREAM);
      line(ctx, [[b.x, b.y], [b.x - Math.cos(angle) * force * 60, b.y - Math.sin(angle) * force * 60]], INK, 6);
      circle(ctx, b.x - Math.cos(angle) * force * 60, b.y - Math.sin(angle) * force * 60, 10, INK);
    } else if (!this.moving && !this.over && this.mine(this.turn)) ellipse(ctx, b.x, b.y, 20 + Math.sin(this.time * 4) * 3, 20 + Math.sin(this.time * 4) * 3, null, CREAM, 3);
    if (this.api.versus) {
      for (const side of [1, 2] as const) {
        const ball = this.balls[side];
        if (ball.done) continue;
        const p = spot(ball.x, ball.y);
        const r = Math.max(8, BALL * scale);
        circle(ctx, p.x, p.y, r + 2, INK);
        circle(ctx, p.x, p.y, r, side === 1 ? '#fff' : MUSTARD);
      }
    } else if (!this.over || this.sink > 0.75) {
      const r = Math.max(8, BALL * scale) * (this.over ? this.sink : 1);
      ellipse(ctx, b.x + 2, b.y + 4, r, r, 'rgba(28,43,51,.4)');
      circle(ctx, b.x, b.y, r + 2, INK);
      circle(ctx, b.x, b.y, r, '#fff');
      ctx.beginPath();
      ctx.arc(b.x, b.y, r * 0.6, 3.4, 4.6);
      paint(ctx, null, '#c9d6d2', 2);
    }
    // El marciano mira
    const m = tall ? { x: left + w - 26, y: top - 14 } : { x: left + w * 0.82, y: top - 14 };
    at(ctx, m.x, m.y, () => martian(ctx, this.over, this.time), 0, 0.8);
    this.particles.render(ctx);
  }
}

function martian(ctx: CanvasRenderingContext2D, happy: boolean, time: number) {
  const hop = happy ? Math.abs(Math.sin(time * 9)) * 12 : 0;
  at(ctx, 0, -hop, () => {
    for (const s of [-1, 1]) {
      line(ctx, [[s * 8, -44], [s * 15, -58 + Math.sin(time * 3 + s) * 2]], INK, 4);
      circle(ctx, s * 15, -60 + Math.sin(time * 3 + s) * 2, 5, PINK);
    }
    ctx.beginPath();
    ctx.moveTo(-24, 0);
    ctx.quadraticCurveTo(-30, -48, 0, -48);
    ctx.quadraticCurveTo(30, -48, 24, 0);
    paint(ctx, '#9ad06b', INK, 5);
    circle(ctx, 0, -27, 14, INK);
    circle(ctx, 0, -27, 11, '#fff');
    circle(ctx, Math.sin(time) * 3, -25, 5.5, INK);
    ctx.beginPath();
    ctx.arc(0, -11, 6, 0.2, Math.PI - 0.2);
    paint(ctx, happy ? PINK : null, INK, 3.5);
  });
}
