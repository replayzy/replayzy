import { BaseScene, circle, damp, ellipse, line, pick, poly, roundRect, TAU } from '@/game-kit';
import type { PointerInput, View } from '@/game-kit';

const LAYER = 46;
const PERFECT = 7;
const COCOA = '#4a2430';
const FLAVORS = [
  { cake: '#f2c27b', cream: '#fff3e2', dot: '#d9455f' },
  { cake: '#7a4433', cream: '#f7a8bb', dot: '#fff3e2' },
  { cake: '#b9cf86', cream: '#fff3e2', dot: '#7a4433' },
  { cake: '#e8788f', cream: '#fbe08a', dot: '#fff' },
  { cake: '#f7dfae', cream: '#7a4433', dot: '#fbe08a' },
] as const;

interface Layer { x: number; w: number; flavor: number }
interface Crumb extends Layer { y: number; vx: number; vy: number; turn: number; angle: number }

/** Cada toque deja caer un piso; lo que sobresale se corta. */
export class TorrePasteleraScene extends BaseScene {
  private readonly start = this.mode('petit-fours') ? 110 : 230;
  private stack: Layer[] = [{ x: 0, w: this.start, flavor: 0 }];
  private crumbs: Crumb[] = [];
  private moving: Layer = { x: -320, w: this.start, flavor: 1 };
  private phase = 0;
  private streak = 0;
  private camera = 0;
  private squash = 0;

  protected pointer({ type }: PointerInput) {
    if (type === 'down') this.drop();
  }

  protected action(_: string, down: boolean) {
    if (down) this.drop();
  }

  private get speed() {
    return 1.5 + Math.min(this.score, 60) * 0.035;
  }

  private drop() {
    const top = this.stack.at(-1)!;
    const { moving } = this;
    const offset = moving.x - top.x;
    const y = -this.stack.length * LAYER;
    if (Math.abs(offset) >= (moving.w + top.w) / 2) {
      this.crumbs.push({ ...moving, y, vx: 0, vy: 0, turn: Math.sign(offset) * 2, angle: 0 });
      this.api.play('hit');
      this.end('¡Se cayó el piso!', {
        detail: this.score < 6 ? 'Toca justo cuando el piso esté encima del anterior.' : undefined,
        score: this.score,
        stats: [{ label: 'Pisos', value: String(this.stack.length - 1) }],
      });
      return;
    }
    let landed: Layer = { ...moving };
    if (Math.abs(offset) <= PERFECT) {
      this.streak += 1;
      landed.x = top.x;
      // Tres seguidos clavados devuelven un poco de bizcocho.
      if (this.streak >= 3) landed.w = Math.min(this.start, landed.w + 14);
      this.api.play('coin', 1 + Math.min(this.streak, 8) * 0.08);
      this.popups.add(landed.x, y - 40, this.streak > 1 ? `¡Clavado ×${this.streak}!` : '¡Clavado!', COCOA, 28);
      this.particles.burst(landed.x, y, { count: 18, color: ['#fbe08a', '#e8788f', '#fff'], speed: 240, size: 6 });
    } else {
      this.streak = 0;
      const left = Math.max(moving.x - moving.w / 2, top.x - top.w / 2);
      const right = Math.min(moving.x + moving.w / 2, top.x + top.w / 2);
      const side = Math.sign(offset);
      const cut = moving.w - (right - left);
      this.crumbs.push({ x: side > 0 ? right + cut / 2 : left - cut / 2, w: cut, flavor: moving.flavor, y, vx: side * 70, vy: -60, turn: side * 2.4, angle: 0 });
      landed = { x: (left + right) / 2, w: right - left, flavor: moving.flavor };
      this.api.play('bounce', 0.8);
    }
    this.stack.push(landed);
    this.score += 1 + Math.min(this.streak, 5);
    this.squash = 1;
    const flavor = pick(this.rng, FLAVORS.map((_, i) => i).filter((i) => i !== moving.flavor));
    this.phase = this.rng() < 0.5 ? -Math.PI / 2 : Math.PI / 2;
    this.moving = { x: 0, w: landed.w, flavor };
  }

  protected step(dt: number) {
    this.phase += dt * this.speed;
    this.moving.x = this.stack.at(-1)!.x * 0.4 + Math.sin(this.phase) * 270 + (this.mode('barco') ? Math.sin(this.time * 2.7) * 95 : 0);
  }

  override update(dt: number) {
    super.update(dt);
    this.camera = damp(this.camera, Math.max(0, this.stack.length - 4) * LAYER, 4, dt);
    this.squash = damp(this.squash, 0, 9, dt);
    for (const c of this.crumbs) {
      c.vy += 1100 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.angle += c.turn * dt;
    }
    this.crumbs = this.crumbs.filter((c) => c.y < 900);
  }

  private layer(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, flavor: number) {
    const { cake, cream, dot } = FLAVORS[flavor]!;
    const left = x - w / 2;
    roundRect(ctx, left - 3, y - 3, w + 6, LAYER + 3, 9, COCOA);
    roundRect(ctx, left, y, w, LAYER - 3, 7, cake);
    ctx.fillStyle = 'rgba(74,36,48,.14)';
    ctx.fillRect(left, y + LAYER - 13, w, 6);
    // Glaseado que chorrea: siempre igual para el mismo piso.
    ctx.fillStyle = cream;
    ctx.beginPath();
    ctx.roundRect(left, y, w, 14, 6);
    for (let i = 0; i * 18 + 10 < w; i++) ctx.roundRect(left + 4 + i * 18, y + 6, 11, 10 + ((i * 7 + flavor * 5) % 4) * 4, 6);
    ctx.fill();
    for (let i = 0; i * 26 + 16 < w; i++) circle(ctx, left + 14 + i * 26, y + 6, 2.6, dot);
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    this.shop(ctx, view);
    ctx.save();
    ctx.translate(view.width / 2, view.height - 96 + this.camera);
    this.shake.apply(ctx);
    // Bandeja
    line(ctx, [[0, 60], [0, 130]], COCOA, 26);
    ellipse(ctx, 0, 52, 190, 17, '#fff', COCOA, 4);
    ellipse(ctx, 0, 47, 168, 11, '#ffd9e0');
    for (const [i, item] of this.stack.entries()) {
      const top = i === this.stack.length - 1;
      ctx.save();
      ctx.translate(item.x, -i * LAYER + LAYER);
      if (top) ctx.scale(1 + this.squash * 0.05, 1 - this.squash * 0.18);
      this.layer(ctx, 0, -LAYER, item.w, item.flavor);
      ctx.restore();
    }
    for (const c of this.crumbs) {
      ctx.save();
      ctx.translate(c.x, c.y + LAYER / 2);
      ctx.rotate(c.angle);
      this.layer(ctx, 0, -LAYER / 2, c.w, c.flavor);
      ctx.restore();
    }
    if (!this.over) {
      const y = -this.stack.length * LAYER - 74;
      const { x, w } = this.moving;
      // Manga pastelera que sujeta el piso
      line(ctx, [[x, y - 600], [x, y - 40]], COCOA, 4);
      poly(ctx, [[x - 26, y - 56], [x + 26, y - 56], [x + 9, y - 14], [x - 9, y - 14]], '#fff', COCOA, 4);
      line(ctx, [[x - w / 2 + 12, y], [x, y - 16], [x + w / 2 - 12, y]], COCOA, 4);
      this.layer(ctx, x, y, w, this.moving.flavor);
    }
    this.particles.render(ctx);
    this.popups.render(ctx);
    ctx.restore();
  }

  private shop(ctx: CanvasRenderingContext2D, { width, height }: View) {
    ctx.fillStyle = '#ffe3e6';
    ctx.fillRect(0, 0, width, height);
    // Azulejos en rombo que bajan al subir la tarta
    ctx.fillStyle = '#ffd3da';
    const size = 60;
    const shift = (this.camera * 0.35) % size;
    for (let y = -1; y < height / size + 1; y++) for (let x = 0; x <= width / size + 1; x++) {
      const [cx, cy] = [x * size + (y % 2 ? size / 2 : 0), y * size + shift];
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, TAU);
      ctx.fill();
    }
    // Estantes con frascos
    for (let i = 0; i < 5; i++) {
      const y = height - 190 - i * 260 + this.camera * 0.6;
      for (const side of [0, 1]) {
        const x = side ? width - 150 : 0;
        roundRect(ctx, x, y, 150, 12, 2, '#c98a74');
        for (let k = 0; k < 3; k++) {
          const tone = FLAVORS[(i * 3 + k + side) % 5]!;
          roundRect(ctx, x + 14 + k * 44, y - 46, 34, 46, 8, '#fff');
          roundRect(ctx, x + 17 + k * 44, y - 30, 28, 28, 6, tone.cake);
          roundRect(ctx, x + 12 + k * 44, y - 54, 38, 11, 4, COCOA);
        }
      }
    }
    ctx.fillStyle = '#f3b9a4';
    ctx.fillRect(0, height - 60 + this.camera, width, 60);
    ctx.fillStyle = COCOA;
    ctx.fillRect(0, height - 64 + this.camera, width, 5);
  }
}
