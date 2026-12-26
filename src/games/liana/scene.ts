import { at, BaseScene, between, circle, clamp, damp, ellipse, line, paint, poly, rivalFace } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';

const LAYERS = ['#f7c46c', '#e98a4b', '#3f8f6a', '#1f6350', '#123f38'] as const;
const INK = '#0c2a27';
const GRAVITY = 1150;
const METER = 40;

interface Hook { x: number; y: number; rope: number; used: boolean }
interface Fruit { x: number; y: number; taken: boolean }

/** Mantén para agarrarte a la liana y suelta en el momento justo. */
export class LianaScene extends BaseScene {
  private x = 0;
  private y = -40;
  private vx = 0;
  private vy = 0;
  private hooks: Hook[] = [];
  private fruits: Fruit[] = [];
  private grip: { hook: Hook; length: number } | null = null;
  private last: Hook | null = null;
  private camera = 0;
  private fruit = 0;
  private started = false;

  constructor(api: SceneApi) {
    super(api);
    const first = { x: 120, y: -330, rope: 0, used: false };
    this.hooks.push(first);
    this.grow(3000);
    this.grab(first);
  }

  private grow(until: number) {
    while (this.hooks.at(-1)!.x < until) {
      const last = this.hooks.at(-1)!;
      const hard = this.mode('lianas-escasas') ? 0.9 : clamp(last.x / 16000, 0, 1);
      const x = last.x + between(this.rng, 230 + hard * 50, 300 + hard * 80);
      this.hooks.push({ x, y: -330 + between(this.rng, -40, 50), rope: 0, used: false });
      if (this.mode('macedonia') || this.rng() < 0.7) this.fruits.push({ x: x - 130, y: between(this.rng, -150, 40), taken: false });
    }
  }

  protected pointer({ type }: PointerInput) {
    if (type === 'down') this.hold();
    else if (type !== 'move') this.release();
  }

  protected action(_: string, down: boolean) {
    if (down) this.hold();
    else this.release();
  }

  private hold() {
    this.started = true;
    if (this.grip) return;
    // La liana más cercana por delante o justo encima
    const options = this.hooks.filter((hook) => hook !== this.last && hook.x > this.x - 60 && Math.hypot(hook.x - this.x, hook.y - this.y) < 470);
    const near = options.reduce<Hook | null>((best, hook) => (!best || Math.hypot(hook.x - this.x, hook.y - this.y) < Math.hypot(best.x - this.x, best.y - this.y) ? hook : best), null);
    if (near) this.grab(near);
  }

  private grab(hook: Hook) {
    const length = clamp(Math.hypot(hook.x - this.x, hook.y - this.y), 150, 330);
    this.grip = { hook, length };
    this.last = hook;
    if (!hook.used) {
      hook.used = true;
      if (this.started) this.api.play('catch', 0.9 + this.rng() * 0.3);
    }
  }

  private release() {
    if (!this.grip || !this.started) return;
    this.grip = null;
    this.vx *= 1.08;
    this.vy = this.vy * 1.06 - 90;
    this.api.play('jump', 0.9);
  }

  protected step(dt: number) {
    if (!this.started) {
      // Se columpia sola hasta el primer toque
      const a = Math.sin(this.time * 1.9) * 0.55;
      const hook = this.hooks[0]!;
      this.x = hook.x + Math.sin(a) * 290;
      this.y = hook.y + Math.cos(a) * 290;
      this.vx = Math.cos(this.time * 1.9) * 0.55 * 1.9 * 290;
      this.grip = { hook, length: 290 };
      return;
    }
    this.vy += GRAVITY * dt;
    if (this.grip) {
      const { hook, length } = this.grip;
      // Un empujoncito a favor del balanceo mantiene el ritmo
      this.vx += Math.sign(this.vx) * 170 * dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      const [dx, dy] = [this.x - hook.x, this.y - hook.y];
      const d = Math.hypot(dx, dy) || 1;
      this.x = hook.x + (dx / d) * length;
      this.y = hook.y + (dy / d) * length;
      const out = (this.vx * dx + this.vy * dy) / d;
      this.vx -= (dx / d) * out;
      this.vy -= (dy / d) * out;
      // Ni pasar por encima de la rama
      if (this.y < hook.y + 30) this.vy = Math.max(this.vy, 0);
    } else {
      this.x += this.vx * dt;
      this.y += this.vy * dt;
    }
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > 920) {
      this.vx *= 920 / speed;
      this.vy *= 920 / speed;
    }
    this.grow(this.x + 2200);
    for (const fruit of this.fruits) {
      if (fruit.taken || Math.hypot(fruit.x - this.x, fruit.y - this.y) > 46) continue;
      fruit.taken = true;
      this.fruit += 1;
      this.api.play('coin', 0.9 + (this.fruit % 7) * 0.07);
      this.particles.burst(fruit.x, fruit.y, { count: 10, color: ['#e2492f', '#f7c46c'], speed: 180, size: 6 });
    }
    this.score = Math.max(this.score, this.mode('macedonia') ? this.fruit : Math.max(0, Math.floor(this.x / METER)) + this.fruit * 5);
    if (this.y < 320) return;
    this.particles.burst(this.x, 260, { count: 26, color: ['#8fd3c4', '#fff'], speed: 320, size: 8 });
    this.api.play('hit', 0.7);
    this.end('¡Chapuzón!', { score: this.score, detail: this.score < 40 ? 'Suelta cuando la liana suba hacia delante, no abajo del todo.' : undefined, stats: [{ label: 'Metros', value: String(Math.max(0, Math.floor(this.x / METER))) }, { label: 'Mangos', value: String(this.fruit) }] });
  }

  override update(dt: number) {
    super.update(dt);
    this.camera = damp(this.camera, this.x - this.api.view.width * 0.34 + clamp(this.vx * 0.12, -40, 90), 5, dt);
  }

  ghost() {
    return [Math.round(this.x), Math.round(this.y)];
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height }: View) {
    ctx.fillStyle = '#fbe0a0';
    ctx.fillRect(0, 0, width, height);
    circle(ctx, width * 0.72, height * 0.3, 74, '#fdf0c8');
    // Capas de papel recortado, cada una con su sombra
    LAYERS.slice(0, 4).forEach((color, i) => {
      const [k, y] = [0.12 + i * 0.16, height * (0.52 + i * 0.1)];
      for (const [shadow, fill] of [[7, 'rgba(12,42,39,.16)'], [0, color]] as const) {
        ctx.beginPath();
        ctx.moveTo(-20, height + 20);
        for (let x = -20; x <= width + 40; x += 26) {
          const u = (x + this.camera * k) / (150 - i * 18);
          ctx.lineTo(x, y - shadow - (Math.sin(u + i * 2) + Math.sin(u * 2.3 + i)) * (26 + i * 6));
        }
        ctx.lineTo(width + 40, height + 20);
        ctx.fillStyle = fill;
        ctx.fill();
      }
      for (let n = Math.floor((this.camera * k) / 210); n * 210 - this.camera * k < width + 80; n++) if ((n + i) % 2 === 0) at(ctx, n * 210 - this.camera * k + i * 40, y - 20, () => palm(ctx, color, i + n), 0, 0.7 + i * 0.22);
    });
    const oy = height - 270;
    ctx.save();
    ctx.translate(-this.camera, oy);
    // Techo de ramas y agua
    const [from, to] = [this.camera - 60, this.camera + width + 60];
    ctx.beginPath();
    ctx.moveTo(from, -oy - 20);
    for (let x = from; x <= to; x += 24) ctx.lineTo(x, -372 + Math.sin(Math.round(x / 24) * 1.7) * 16);
    ctx.lineTo(to, -oy - 20);
    ctx.fillStyle = LAYERS[4];
    ctx.fill();
    for (const hook of this.hooks) {
      if (hook.x < from - 60 || hook.x > to + 60) continue;
      const held = this.grip?.hook === hook;
      if (!held) {
        const sway = Math.sin(this.time * 1.4 + hook.x) * 12;
        ctx.beginPath();
        ctx.moveTo(hook.x, hook.y - 50);
        ctx.quadraticCurveTo(hook.x, hook.y + 60, hook.x + sway, hook.y + 130);
        paint(ctx, null, INK, 9);
        paint(ctx, null, '#6fae4a', 5);
        leaf(ctx, hook.x + sway, hook.y + 130, sway * 0.02 + 1.4);
      }
      leaf(ctx, hook.x - 10, hook.y - 20, 2.4);
      leaf(ctx, hook.x + 10, hook.y - 20, 0.7);
    }
    for (const fruit of this.fruits) if (!fruit.taken && fruit.x > from && fruit.x < to) at(ctx, fruit.x, fruit.y + Math.sin(this.time * 3 + fruit.x) * 5, () => {
      ellipse(ctx, 0, 0, 16, 20, '#f2a02c', INK, 4, 0.5);
      ellipse(ctx, 5, -4, 7, 12, '#e2492f', undefined, 0, 0.5);
      leaf(ctx, -6, -18, 0.3);
    });
    if (this.grip) {
      const { hook } = this.grip;
      line(ctx, [[hook.x, hook.y - 50], [hook.x, hook.y], [this.x, this.y - 22]], INK, 10);
      line(ctx, [[hook.x, hook.y - 50], [hook.x, hook.y], [this.x, this.y - 22]], '#8fcf5a', 5.5);
    }
    if (this.y < 330) this.sloth(ctx);
    ctx.fillStyle = '#2f8f8a';
    ctx.fillRect(from, 250, to - from, 200);
    for (let x = Math.floor(from / 60) * 60; x < to; x += 60) {
      ctx.beginPath();
      ctx.arc(x + 30 + Math.sin(this.time + x) * 6, 252, 32, Math.PI * 1.15, Math.PI * 1.85);
      paint(ctx, '#2f8f8a', '#8fd3c4', 5);
    }
    for (const rival of this.api.rivals()) rivalFace(ctx, rival, rival.pos[0]!, rival.pos[1]!, 16);
    this.particles.render(ctx);
    ctx.restore();
  }

  /** Una perezosa muy poco perezosa. */
  private sloth(ctx: CanvasRenderingContext2D) {
    const angle = this.grip ? Math.atan2(this.x - this.grip.hook.x, this.y - this.grip.hook.y) * -1 : clamp(this.vx / 900, -0.6, 0.6);
    at(ctx, this.x, this.y, () => {
      const free = !this.grip;
      for (const s of [-1, 1]) {
        line(ctx, free ? [[s * 14, 4], [s * 34, -14 + Math.sin(this.time * 16 + s) * 8]] : [[s * 11, 2], [s * 4, -30]], INK, 15);
        line(ctx, free ? [[s * 14, 4], [s * 34, -14 + Math.sin(this.time * 16 + s) * 8]] : [[s * 11, 2], [s * 4, -30]], '#8a6a4c', 9);
        line(ctx, [[s * 9, 32], [s * 17 - this.vx * 0.012, 52]], INK, 15);
        line(ctx, [[s * 9, 32], [s * 17 - this.vx * 0.012, 52]], '#8a6a4c', 9);
      }
      ellipse(ctx, 0, 20, 21, 25, '#8a6a4c', INK, 4.5);
      ellipse(ctx, 0, 24, 12, 15, '#c9a77e');
      ellipse(ctx, 0, -8, 21, 19, '#8a6a4c', INK, 4.5);
      ellipse(ctx, 0, -5, 15, 12.5, '#efd9b6');
      for (const s of [-1, 1]) {
        ellipse(ctx, s * 8, -6, 6.5, 4, '#5a3f2c', undefined, 0, s * 0.5);
        circle(ctx, s * 7, -7, 2.4, '#fff');
      }
      ellipse(ctx, 0, -2, 4, 2.8, INK);
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0.3, Math.PI - 0.3);
      paint(ctx, null, INK, 2.5);
    }, angle);
  }
}

function leaf(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number) {
  at(ctx, x, y, () => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(20, -17, 44, 0);
    ctx.quadraticCurveTo(20, 17, 0, 0);
    paint(ctx, '#4f9a4a', INK, 3.5);
    line(ctx, [[4, 0], [34, 0]], '#8fcf5a', 3);
  }, angle);
}

function palm(ctx: CanvasRenderingContext2D, color: string, seed: number) {
  ctx.fillStyle = color;
  poly(ctx, [[-6, 30], [-3, -90], [3, -90], [7, 30]], color);
  for (let i = 0; i < 6; i++) at(ctx, 0, -90, () => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(34, -28, 72, 14);
    ctx.quadraticCurveTo(34, 2, 0, 0);
    ctx.fillStyle = color;
    ctx.fill();
  }, i * 1.05 + (seed % 3) * 0.2);
}
