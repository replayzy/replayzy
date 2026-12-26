import { at, BaseScene, between, circle, clamp, ellipse, glow, line, paint, poly, rivalFace, roundRect } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';

const DEEP = '#031a2b';
const ROCK = '#0a3044';
const EDGE = '#2ce0c4';
const CORAL = '#ff6f9c';
const LAMP = '#fff3a8';
const METER = 34;
/** Separación entre puntos del techo y del suelo de la cueva. */
const GAP = 60;

interface Rib { top: number; bottom: number }
interface Thing { x: number; y: number; kind: 'air' | 'pearl' | 'jelly' | 'mine'; phase: number; gone: boolean }

/** Submarino en una cueva: mantén para subir, suelta para bajar. */
export class HondoScene extends BaseScene {
  private readonly ribs: Rib[] = [];
  private things: Thing[] = [];
  private x = 200;
  private y = 0;
  private vy = 0;
  private speed = 210;
  private up = false;
  private started = false;
  private air = 1;
  private hull = 3;
  private safe = 0;
  private pearls = 0;
  private walk = 0;

  constructor(api: SceneApi) {
    super(api);
    this.grow(3000);
  }

  private grow(until: number) {
    while (this.ribs.length * GAP < until) {
      const i = this.ribs.length;
      const hard = clamp((i * GAP) / 20_000, 0, 1);
      this.walk = clamp(this.walk + between(this.rng, -46, 46) * (i < 10 ? 0 : 0.7 + hard * 0.4), -150, 150);
      const half = (i < 10 ? 190 : 158 - hard * 48) + Math.sin(i * 0.9) * 12;
      this.ribs.push({ top: this.walk - half, bottom: this.walk + half });
      const bank = this.mode('medusas');
      if (i < 12 || i % (bank ? 3 : 4) !== 0) continue;
      const roll = this.rng();
      const place = (off: number) => this.walk + between(this.rng, -1, 1) * Math.max(10, half - off);
      const kind = i % (this.mode('a-pulmon') ? 12 : 24) === 0 ? 'air' : bank && roll < 0.65 ? 'jelly' : roll < 0.5 ? 'pearl' : roll < 0.72 + hard * 0.12 ? 'jelly' : roll < 0.9 ? 'mine' : 'pearl';
      this.things.push({ x: i * GAP, y: kind === 'mine' ? this.walk + (this.rng() < 0.5 ? -1 : 1) * (half - 46) : place(70), kind, phase: this.rng() * 6, gone: false });
    }
  }

  private wall(x: number): Rib {
    const i = clamp(x / GAP, 0, this.ribs.length - 2);
    const [a, b] = [this.ribs[Math.floor(i)]!, this.ribs[Math.floor(i) + 1]!];
    const t = i % 1;
    return { top: a.top + (b.top - a.top) * t, bottom: a.bottom + (b.bottom - a.bottom) * t };
  }

  protected pointer({ type }: PointerInput) {
    if (type === 'move') return;
    this.up = type === 'down';
    if (this.up) this.started = true;
  }

  protected action(_: string, down: boolean) {
    this.up = down;
    if (down) this.started = true;
  }

  protected step(dt: number) {
    if (!this.started) {
      this.y = Math.sin(this.time * 2) * 8;
      return;
    }
    this.speed = Math.min(390, 210 + this.x / 90);
    this.x += this.speed * dt;
    this.vy = clamp(this.vy + (this.up ? -760 : 620) * dt, -270, 290);
    this.y += this.vy * dt;
    this.safe = Math.max(0, this.safe - dt);
    this.air -= dt / (this.mode('a-pulmon') ? 7 : 24);
    this.grow(this.x + 2400);
    if (this.up && this.rng() < dt * 22) this.particles.burst(this.x - 36, this.y + 8, { count: 1, color: 'rgba(190,255,245,.7)', speed: 50, size: 5, life: 0.9 });
    const { top, bottom } = this.wall(this.x);
    if (this.y - 17 < top || this.y + 17 > bottom) {
      const roof = this.y - 17 < top;
      this.y = roof ? top + 18 : bottom - 18;
      this.vy = roof ? 190 : -190;
      this.hurt();
    }
    for (const thing of this.things) {
      if (thing.gone || Math.abs(thing.x - this.x) > 70) continue;
      const d = Math.hypot(thing.x - this.x, this.swim(thing) - this.y);
      if (thing.kind === 'pearl' || thing.kind === 'air') {
        if (d > 46) continue;
        thing.gone = true;
        if (thing.kind === 'air') {
          this.air = Math.min(1, this.air + 0.75);
          this.popups.add(thing.x, thing.y - 20, 'Aire', '#fff', 26);
        } else this.pearls += 1;
        this.api.play(thing.kind === 'air' ? 'boost' : 'coin', 0.9 + (this.pearls % 6) * 0.07);
        this.particles.burst(thing.x, thing.y, { count: 12, color: [EDGE, '#fff'], speed: 160, size: 6 });
      } else if (d < 40) this.hurt();
    }
    this.things = this.things.filter((thing) => thing.x > this.x - 900);
    this.score = Math.floor((this.x - 200) / METER) + this.pearls * (this.mode('medusas') ? 15 : 5);
    if (this.air <= 0) this.finish('Sin aire: a la superficie');
  }

  private swim(thing: Thing) {
    return thing.kind === 'jelly' ? thing.y + Math.sin(this.time * 1.4 + thing.phase) * 34 : thing.y;
  }

  private hurt() {
    if (this.safe > 0 || this.over) return;
    this.safe = 1.2;
    this.hull -= 1;
    this.shake.add(12);
    this.api.play('hit', 0.8);
    this.particles.burst(this.x, this.y, { count: 16, color: [LAMP, CORAL], speed: 240, size: 7 });
    if (this.hull === 0) this.finish('El submarino necesita un taller');
  }

  private finish(title: string) {
    this.api.play('lose');
    this.end(title, { score: this.score, detail: this.pearls < 3 ? 'Toques cortos y seguidos mantienen mejor la altura.' : undefined, stats: [{ label: 'Metros', value: String(Math.floor((this.x - 200) / METER)) }, { label: 'Perlas', value: String(this.pearls) }] });
  }

  override hud() {
    return [...this.scoreHud(), { label: 'Aire', value: `${Math.max(0, Math.ceil(this.air * 100))} %`, hot: this.air < 0.3 }, { label: 'Casco', value: '●'.repeat(this.hull) || '–', hot: this.hull === 1 }];
  }

  ghost() {
    return [Math.round(this.x), Math.round(this.y)];
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height, top, bottom }: View) {
    ctx.fillStyle = DEEP;
    ctx.fillRect(0, 0, width, height);
    const unit = clamp((height - top - bottom) / 660, 0.62, 1.2);
    const sx = width * 0.28;
    // Siluetas de roca al fondo
    for (const [k, color, amp] of [[0.25, '#05263a', 60], [0.5, '#072c40', 40]] as const) for (const side of [0, 1]) {
      ctx.beginPath();
      ctx.moveTo(-10, side ? height + 10 : -10);
      for (let x = -10; x <= width + 40; x += 30) {
        const u = (x + this.x * k * unit) / 110;
        ctx.lineTo(x, (side ? height * 0.8 : height * 0.2) + (Math.sin(u) + Math.sin(u * 2.2 + side)) * amp * (side ? -1 : 1));
      }
      ctx.lineTo(width + 50, side ? height + 10 : -10);
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.save();
    this.shake.apply(ctx);
    ctx.translate(sx, top + (height - top - bottom) / 2);
    ctx.scale(unit, unit);
    ctx.translate(-this.x, 0);
    const [from, to] = [Math.max(0, Math.floor((this.x - sx / unit) / GAP) - 1), Math.ceil((this.x + (width - sx) / unit) / GAP) + 1];
    // Plancton
    for (let i = from * 2; i < to * 2; i++) circle(ctx, i * 30 + 11, ((i * 97) % 420) - 210 + Math.sin(this.time + i) * 9, 1.6 + (i % 3), i % 4 ? 'rgba(44,224,196,.45)' : 'rgba(255,111,156,.5)');
    // El faro ilumina por delante
    ctx.globalAlpha = 0.16 + Math.sin(this.time * 3) * 0.02;
    poly(ctx, [[this.x + 34, this.y - 5], [this.x + 330, this.y - 105 + this.vy * 0.3], [this.x + 330, this.y + 105 + this.vy * 0.3], [this.x + 34, this.y + 7]], LAMP);
    ctx.globalAlpha = 1;
    const far = height;
    for (const side of ['top', 'bottom'] as const) {
      const out = side === 'top' ? -far : far;
      ctx.beginPath();
      ctx.moveTo((from - 1) * GAP, out);
      const edge: [number, number][] = [];
      for (let i = from; i <= to && i < this.ribs.length; i++) edge.push([i * GAP, this.ribs[i]![side]]);
      if (from === 0) edge.unshift([-600, edge[0]![1]]);
      for (const [x, y] of edge) ctx.lineTo(x, y);
      ctx.lineTo((to + 1) * GAP, out);
      ctx.fillStyle = ROCK;
      ctx.fill();
      line(ctx, edge, 'rgba(44,224,196,.22)', 13);
      line(ctx, edge, EDGE, 3.5);
      const dir = side === 'top' ? 1 : -1;
      // Anémonas y corales que se mecen
      for (let i = from; i <= to && i < this.ribs.length; i++) if (i % 3 === 1) for (let k = -1; k <= 1; k++) {
        const [bx, by] = [i * GAP + k * 9, this.ribs[i]![side] - dir * 2];
        const sway = Math.sin(this.time * 1.7 + i + k) * 6;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo(bx + k * 5, by + dir * 13, bx + k * 8 + sway, by + dir * 25);
        ctx.lineCap = 'round';
        paint(ctx, null, i % 2 ? CORAL : '#8f7bff', 5);
        circle(ctx, bx + k * 8 + sway, by + dir * 25, 4, '#fff');
      }
    }
    for (const thing of this.things) if (!thing.gone && thing.x > from * GAP && thing.x < to * GAP) at(ctx, thing.x, this.swim(thing), () => this.thing(ctx, thing));
    if (this.safe <= 0 || Math.sin(this.time * 38) > -0.2) at(ctx, this.x, this.y, () => submarine(ctx, this.time, this.up), clamp(this.vy / 900, -0.3, 0.3));
    for (const rival of this.api.rivals()) rivalFace(ctx, rival, rival.pos[0]!, rival.pos[1]!, 15);
    this.particles.render(ctx);
    this.popups.render(ctx);
    ctx.restore();
    const w = Math.min(300, width - 60);
    const by = height - bottom - 24;
    roundRect(ctx, width / 2 - w / 2 - 4, by - 4, w + 8, 18, 9, '#02101c');
    roundRect(ctx, width / 2 - w / 2, by, Math.max(10, w * clamp(this.air, 0, 1)), 10, 5, this.air < 0.3 ? CORAL : EDGE);
  }

  private thing(ctx: CanvasRenderingContext2D, { kind, phase }: Thing) {
    const beat = Math.sin(this.time * 3 + phase);
    if (kind === 'pearl') {
      glow(ctx, 0, 0, 34, '#ffffff', 0.7);
      ctx.beginPath();
      ctx.arc(0, 4, 17, 0.1, Math.PI - 0.1);
      paint(ctx, CORAL, DEEP, 3);
      circle(ctx, 0, 0, 9, '#fff');
      circle(ctx, -3, -3, 2.6, '#c9f7ff');
    } else if (kind === 'air') {
      glow(ctx, 0, 0, 60, '#2ce0c4', 0.8);
      ellipse(ctx, 0, beat * 3, 23, 23, 'rgba(190,255,245,.25)', '#fff', 3.5);
      ellipse(ctx, 24, -20 + beat * 5, 8, 8, null, '#fff', 3);
      ctx.beginPath();
      ctx.arc(0, beat * 3, 15, 3.4, 4.5);
      paint(ctx, null, '#fff', 4);
    } else if (kind === 'jelly') {
      glow(ctx, 0, 0, 62, '#ff6f9c', 0.7);
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 8, 4);
        ctx.bezierCurveTo(i * 8 + beat * 8, 16, i * 8 - beat * 8, 26, i * 8 + beat * 5, 40);
        paint(ctx, null, '#ffb3cb', 3.5);
      }
      ctx.beginPath();
      ctx.ellipse(0, 4, 25 + beat * 2, 25 - beat * 2, 0, Math.PI, 0);
      ctx.closePath();
      paint(ctx, CORAL, '#fff', 3);
      for (const s of [-1, 1]) circle(ctx, s * 8, -6, 3, DEEP);
    } else {
      for (let i = 0; i < 8; i++) at(ctx, 0, 0, () => poly(ctx, [[-5, -18], [0, -31], [5, -18]], '#ffc857', DEEP, 3), (i * Math.PI) / 4 + this.time * 0.4);
      circle(ctx, 0, 0, 21, DEEP);
      circle(ctx, 0, 0, 18, '#ffc857');
      for (const s of [-1, 1]) {
        circle(ctx, s * 7, -3, 5, '#fff');
        circle(ctx, s * 7 - 1, -3, 2.4, DEEP);
      }
      ellipse(ctx, 0, 8, 4, 3, DEEP);
    }
  }
}

function submarine(ctx: CanvasRenderingContext2D, time: number, up: boolean) {
  glow(ctx, 38, 1, 40, '#fff3a8', 0.9);
  at(ctx, -38, 1, () => {
    const s = Math.cos(time * (up ? 34 : 14));
    ellipse(ctx, 0, 0, 4, 15 * Math.abs(s) + 2, '#ffc857', DEEP, 3);
  });
  poly(ctx, [[-30, -4], [-42, -17], [-26, -14]], '#ff6f9c', DEEP, 3);
  ctx.beginPath();
  ctx.roundRect(-9, -30, 20, 16, 4);
  paint(ctx, '#ff6f9c', DEEP, 3.5);
  line(ctx, [[2, -28], [2, -40], [12, -40]], '#ffc857', 4);
  ellipse(ctx, 0, 0, 37, 19, '#ffc857', DEEP, 3.5);
  ctx.beginPath();
  ctx.ellipse(0, 0, 35, 17, 0, 0.25, Math.PI - 0.25);
  paint(ctx, '#e59a2f');
  for (const x of [-15, 5]) {
    circle(ctx, x, -2, 8.5, DEEP);
    circle(ctx, x, -2, 6, '#bff6ff');
  }
  circle(ctx, 5, 0, 3, DEEP);
  circle(ctx, 33, 1, 5.5, '#fff3a8');
}
