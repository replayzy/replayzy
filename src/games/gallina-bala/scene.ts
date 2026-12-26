import { at, BaseScene, between, circle, clamp, damp, ellipse, line, paint, poly, roundRect, TAU, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';

const INK = '#2b1512';
const RED = '#c62b2b';
const CREAM = '#fbe8c4';
const BLUE = '#2f6f8f';
const GOLD = '#f2b83a';
const GRAVITY = 900;
const METER = 40;
const FLAPS = 5;

interface Prop { x: number; y: number; kind: 'net' | 'balloon' | 'cracker' | 'hay' | 'ring'; used: boolean }

/** Ángulo, potencia y aleteos: la gallina tiene que llegar lo más lejos posible. */
export class GallinaBalaScene extends BaseScene {
  private phase: 'angle' | 'power' | 'fly' = 'angle';
  private angle = 0.7;
  private power = 0;
  private x = 0;
  private y = 0;
  private vx = 0;
  private vy = 0;
  private spin = 0;
  private flaps = this.mode('sin-alas') ? 0 : FLAPS;
  private flap = 0;
  private rest = 0;
  private props: Prop[] = [];
  private next = 900;
  private camera = { x: 0, y: 0 };
  private smoke = 0;
  private height = 0;
  private clock = 0;

  constructor(api: SceneApi) {
    super(api);
    this.grow(4000);
  }

  protected pointer({ type }: PointerInput) {
    if (type === 'down') this.tap();
  }

  protected action(_: string, down: boolean) {
    if (down) this.tap();
  }

  private tap() {
    if (this.phase === 'angle') {
      this.phase = 'power';
      this.clock = 0;
      this.api.play('tap');
    } else if (this.phase === 'power') this.fire();
    else if (this.flaps > 0 && this.y > 6) {
      this.flaps -= 1;
      this.flap = 1;
      this.vy = Math.max(this.vy, 0) + 330;
      this.vx += 70;
      this.api.play('jump', 1 + (FLAPS - this.flaps) * 0.08);
      this.feathers(6);
    }
  }

  private fire() {
    this.phase = 'fly';
    const force = 560 + this.power * 780;
    this.vx = Math.cos(this.angle) * force;
    this.vy = Math.sin(this.angle) * force;
    this.x = Math.cos(this.angle) * 90;
    this.y = 40 + Math.sin(this.angle) * 90;
    this.smoke = 1;
    this.shake.add(16);
    this.api.play('boost', 0.6);
    this.api.play('hit', 0.7);
    this.feathers(14);
  }

  private feathers(count: number) {
    this.particles.burst(this.x, -this.y, { count, color: ['#fff', CREAM], speed: 200, size: 6, life: 0.8 });
  }

  private grow(until: number) {
    while (this.next < until) {
      const roll = this.rng();
      if (roll < 0.3) this.props.push({ x: this.next, y: 0, kind: 'net', used: false });
      else if (roll < 0.52) this.props.push({ x: this.next, y: 0, kind: 'cracker', used: false });
      else if (roll < 0.66) this.props.push({ x: this.next, y: 0, kind: 'hay', used: false });
      this.props.push({ x: this.next + between(this.rng, 60, 260), y: between(this.rng, 180, 620), kind: this.rng() < 0.6 ? 'balloon' : 'ring', used: false });
      this.next += between(this.rng, 200, 360) * (this.mode('sin-alas') ? 0.55 : 1);
    }
  }

  protected step(dt: number) {
    this.clock += dt;
    if (this.phase === 'angle') {
      this.angle = 0.72 + Math.sin(this.clock * 2.3) * 0.56;
      return;
    }
    if (this.phase === 'power') {
      this.power = 0.5 - Math.cos(this.clock * 4.2) * 0.5;
      return;
    }
    this.vy -= GRAVITY * (this.mode('luna') ? 0.45 : 1) * dt;
    this.vx *= 1 - 0.05 * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.height = Math.max(this.height, this.y);
    this.spin += (this.vx / 110) * dt * (this.flap > 0.2 ? 0.2 : 1);
    this.grow(this.x + 2500);
    for (const prop of this.props) if (!prop.used) this.touch(prop);
    if (this.y <= 0) {
      this.y = 0;
      if (Math.abs(this.vy) > 90) {
        this.api.play('bounce', clamp(Math.abs(this.vy) / 700, 0.6, 1.4));
        this.feathers(4);
        this.vy = -this.vy * 0.52;
        this.vx *= 0.76;
      } else {
        this.vy = 0;
        this.vx = damp(this.vx, 0, 2.6, dt);
      }
    }
    this.score = Math.max(0, Math.floor(this.x / METER));
    this.rest = this.y === 0 && this.vx < 18 ? this.rest + dt : 0;
    if (this.rest > 0.5) this.end(this.score > 150 ? '¡Vuelo histórico!' : this.score > 70 ? '¡Bravo por la gallina!' : 'Aterrizaje con estilo', { score: this.score, detail: this.flaps > 0 ? `Te sobraban ${this.flaps} aleteos.` : undefined, stats: [{ label: 'Altura', value: `${Math.floor(this.height / METER)} m` }] });
  }

  private touch(prop: Prop) {
    const [dx, dy] = [Math.abs(prop.x - this.x), Math.abs(prop.y - this.y)];
    if (prop.kind === 'balloon' || prop.kind === 'ring') {
      if (dx > 40 || dy > 46) return;
      prop.used = true;
      if (prop.kind === 'balloon') this.vy = Math.max(this.vy, 0) + 420;
      else {
        this.vx += 230;
        if (!this.mode('sin-alas')) this.flaps = Math.min(FLAPS, this.flaps + 1);
      }
      this.api.play(prop.kind === 'balloon' ? 'catch' : 'coin');
      this.particles.burst(prop.x, -prop.y, { count: 14, color: prop.kind === 'balloon' ? [RED, GOLD] : [GOLD, '#fff'], speed: 220, size: 6 });
      return;
    }
    if (dx > 46 || this.y > 30 || this.vy > 0) return;
    prop.used = true;
    if (prop.kind === 'net') {
      this.vy = Math.max(520, -this.vy * 0.95);
      this.vx += 60;
      this.api.play('bounce', 1.3);
    } else if (prop.kind === 'cracker') {
      this.vy = 640;
      this.vx += 260;
      this.shake.add(12);
      this.api.play('boost');
      this.particles.burst(prop.x, -20, { count: 30, color: [RED, GOLD, CREAM, BLUE], speed: 380, size: 8 });
    } else {
      this.vx *= 0.45;
      this.vy = -this.vy * 0.25;
      this.api.play('hit');
      this.particles.burst(prop.x, -20, { count: 20, color: [GOLD, '#d99a2b'], speed: 200, size: 7 });
    }
  }

  override update(dt: number) {
    super.update(dt);
    this.flap = damp(this.flap, 0, 5, dt);
    this.smoke = damp(this.smoke, 0, 2, dt);
    const { height, width } = this.api.view;
    this.camera.x = damp(this.camera.x, Math.max(0, this.x - width * 0.32), 9, dt);
    this.camera.y = damp(this.camera.y, Math.max(0, this.y - height * 0.45), 7, dt);
  }

  override hud() {
    return [...this.scoreHud('Metros'), { label: 'Aleteos', value: '●'.repeat(this.flaps) || '–' }];
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height }: View) {
    ctx.fillStyle = CREAM;
    ctx.fillRect(0, 0, width, height);
    // Rayos del cartel
    const ground = height - 78 + this.camera.y;
    const far = Math.hypot(width, height) * 1.3;
    for (let i = 0; i < 16; i++) {
      const a = Math.PI + ((i + ((this.camera.x * 0.0006) % 1)) / 16) * Math.PI;
      poly(ctx, [[width / 2, height + 60], [width / 2 + Math.cos(a) * far, height + 60 + Math.sin(a) * far], [width / 2 + Math.cos(a + Math.PI / 32) * far, height + 60 + Math.sin(a + Math.PI / 32) * far]], '#f3d79b');
    }
    this.shake.apply(ctx);
    // Nubes de cartón: dan sensación de velocidad cuando el suelo queda lejos
    for (let i = Math.floor((this.camera.x * 0.55) / 340) - 1; i * 340 - this.camera.x * 0.55 < width + 200; i++) for (let j = 0; j < 4; j++) {
      const n = Math.abs((i * 73 + j * 151) % 97);
      if (n % 3 === 0) continue;
      const [x, y] = [i * 340 - this.camera.x * 0.55 + n * 2, ground - 330 - j * 270 - n * 1.4];
      if (y < -60 || y > height) continue;
      for (const [dx, dy, r] of [[-34, 6, 20], [0, -6, 30], [34, 6, 22]] as const) circle(ctx, x + dx, y + dy, r + 4, '#d9b878');
      for (const [dx, dy, r] of [[-34, 6, 20], [0, -6, 30], [34, 6, 22]] as const) circle(ctx, x + dx, y + dy, r, '#fffaf0');
    }
    // Carpas y noria al fondo
    for (let i = Math.floor((this.camera.x * 0.4) / 420) - 1; i * 420 - this.camera.x * 0.4 < width + 300; i++) {
      const x = i * 420 - this.camera.x * 0.4;
      at(ctx, x, ground, () => tent(ctx, i % 2 ? RED : BLUE), 0, 1 + ((i % 3) + 3) % 3 * 0.18);
    }
    ctx.fillStyle = INK;
    ctx.fillRect(-20, ground, width + 40, 5);
    ctx.fillStyle = '#d9a35a';
    ctx.fillRect(-20, ground + 5, width + 40, height);
    for (let m = Math.floor(this.camera.x / 400); m * 400 < this.camera.x + width; m++) {
      if (m < 1) continue;
      const x = m * 400 - this.camera.x;
      line(ctx, [[x, ground + 6], [x, ground + 24]], INK, 4);
      text(ctx, `${m * 10}`, x, ground + 44, 24, INK);
    }
    ctx.save();
    ctx.translate(-this.camera.x, ground);
    for (const prop of this.props) if (prop.x > this.camera.x - 100 && prop.x < this.camera.x + width + 100) this.prop(ctx, prop);
    if (this.phase !== 'fly' || this.x < width) this.cannon(ctx);
    if (this.phase === 'fly') this.chicken(ctx);
    this.particles.render(ctx);
    ctx.restore();
    if (this.phase === 'power' || this.phase === 'angle') {
      const [w, x, y] = [250, width / 2 - 125, this.api.view.top + 26];
      roundRect(ctx, x - 6, y - 6, w + 12, 44, 6, INK);
      roundRect(ctx, x, y, w, 32, 3, CREAM);
      const v = this.phase === 'power' ? this.power : (this.angle - 0.16) / 1.12;
      for (let i = 0; i < 12; i++) if (i / 12 < v) {
        ctx.fillStyle = i > 9 ? RED : i > 5 ? GOLD : BLUE;
        ctx.fillRect(x + 4 + i * 20.4, y + 4, 16, 24);
      }
      text(ctx, this.phase === 'power' ? 'POTENCIA' : 'ÁNGULO', width / 2, y + 60, 26, INK);
    }
    // En vuelo muy alto, una flecha marca dónde está
    this.popups.render(ctx);
  }

  private cannon(ctx: CanvasRenderingContext2D) {
    at(ctx, 0, -46, () => {
      const kick = this.smoke * 18;
      poly(ctx, [[-40 - kick, -30], [86 - kick, -24], [86 - kick, 24], [-40 - kick, 30]], RED, INK, 6);
      for (const x of [-22, 60]) line(ctx, [[x - kick, -28], [x - kick, 28]], GOLD, 10);
      circle(ctx, -42 - kick, 0, 17, INK);
      ellipse(ctx, 86 - kick, 0, 8, 26, GOLD, INK, 5);
      if (this.phase !== 'fly') at(ctx, 92, 0, () => head(ctx), 0.3);
    }, -this.angle);
    circle(ctx, 0, -28, 32, INK);
    circle(ctx, 0, -28, 26, GOLD);
    for (let i = 0; i < 4; i++) line(ctx, [[Math.cos((i * Math.PI) / 4) * 24, -28 + Math.sin((i * Math.PI) / 4) * 24], [-Math.cos((i * Math.PI) / 4) * 24, -28 - Math.sin((i * Math.PI) / 4) * 24]], INK, 5);
    if (this.smoke > 0.02) for (let i = 0; i < 7; i++) {
      ctx.globalAlpha = this.smoke;
      circle(ctx, Math.cos(this.angle) * 105 + Math.cos(i * 2.4) * 40 * (1.6 - this.smoke), -46 - Math.sin(this.angle) * 105 + Math.sin(i * 2.4) * 30, 22 + i * 3, '#fff');
      ctx.globalAlpha = 1;
    }
  }

  private chicken(ctx: CanvasRenderingContext2D) {
    ellipse(ctx, this.x, 4, clamp(28 - this.y * 0.02, 8, 28), 5, 'rgba(43,21,18,.25)');
    at(ctx, this.x, -this.y - 18, () => {
      poly(ctx, [[-20, -4], [-38, -20], [-34, -4], [-42, 6], [-22, 8]], '#fff', INK, 4);
      ellipse(ctx, 0, 0, 25, 19, '#fff', INK, 4.5);
      at(ctx, 18, -13, () => head(ctx));
      const beat = this.flap > 0.1 ? Math.sin(this.time * 46) * 1.1 : 0.25;
      at(ctx, -3, -3, () => ellipse(ctx, -5, 0, 15, 9, CREAM, INK, 3.5), -beat);
      line(ctx, [[-4, 17], [-12, 26]], GOLD, 5);
      line(ctx, [[5, 17], [0, 27]], GOLD, 5);
      // Capa de artista
      poly(ctx, [[8, -16], [-26, -26 - this.flap * 10], [-34, -10], [-10, -9]], RED, INK, 3.5);
    }, this.y > 0 ? this.spin : 0, 1.35);
  }

  private prop(ctx: CanvasRenderingContext2D, { x, y, kind, used }: Prop) {
    const bob = Math.sin(this.time * 2 + x) * 6;
    if (kind === 'balloon' && !used) {
      line(ctx, [[x, -y + 26], [x + 4, -y + 56 + bob]], INK, 2.5);
      ellipse(ctx, x, -y + bob, 23, 28, x % 2 > 1 ? RED : GOLD, INK, 4.5);
      ellipse(ctx, x - 8, -y - 9 + bob, 4, 8, 'rgba(255,255,255,.7)', undefined, 0, 0.4);
    } else if (kind === 'ring' && !used) {
      ellipse(ctx, x, -y + bob, 17, 33, null, INK, 14);
      ellipse(ctx, x, -y + bob, 17, 33, null, GOLD, 7);
      star(ctx, x, -y - 40 + bob, 13);
    } else if (kind === 'net') {
      const sag = used ? 4 : 10;
      line(ctx, [[x - 46, 0], [x - 40, -30]], INK, 7);
      line(ctx, [[x + 46, 0], [x + 40, -30]], INK, 7);
      ctx.beginPath();
      ctx.moveTo(x - 44, -30);
      ctx.quadraticCurveTo(x, -30 + sag * 2, x + 44, -30);
      paint(ctx, null, INK, 10);
      paint(ctx, null, BLUE, 5);
    } else if (kind === 'hay') {
      ctx.beginPath();
      ctx.roundRect(x - 34, -44, 68, 44, 8);
      paint(ctx, GOLD, INK, 5);
      for (const dx of [-14, 14]) line(ctx, [[x + dx, -42], [x + dx, -2]], '#b5762a', 5);
    } else if (kind === 'cracker' && !used) {
      ctx.beginPath();
      ctx.roundRect(x - 13, -50, 26, 50, 5);
      paint(ctx, RED, INK, 5);
      line(ctx, [[x - 12, -34], [x + 12, -34]], CREAM, 6);
      line(ctx, [[x - 12, -16], [x + 12, -16]], CREAM, 6);
      line(ctx, [[x, -50], [x + 9, -62]], INK, 4);
      star(ctx, x + 11, -66, 9 + Math.sin(this.time * 20) * 3);
    }
  }
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  poly(ctx, Array.from({ length: 10 }, (_, i) => {
    const k = i % 2 ? r * 0.45 : r;
    return [x + Math.sin((i / 10) * TAU) * k, y - Math.cos((i / 10) * TAU) * k] as const;
  }), GOLD, INK, 3);
}

function head(ctx: CanvasRenderingContext2D) {
  for (const [dx, dy] of [[-7, -14], [0, -18], [7, -14]] as const) circle(ctx, dx, dy, 6, RED);
  poly(ctx, [[11, -3], [26, 2], [11, 8]], GOLD, INK, 3);
  circle(ctx, 0, 0, 16, INK);
  circle(ctx, 0, 0, 12.5, '#fff');
  // Gafas de aviador
  line(ctx, [[-13, -4], [12, -4]], INK, 5);
  circle(ctx, 5, -3, 7.5, INK);
  circle(ctx, 5, -3, 5, '#8fd0e0');
  circle(ctx, 6, -2, 2, INK);
}

function tent(ctx: CanvasRenderingContext2D, color: string) {
  for (let i = 0; i < 6; i++) poly(ctx, [[-90 + i * 30, 0], [-60 + i * 30, 0], [-60 + i * 30 + (2 - i) * 4 + 4, -76], [-90 + i * 30 + (3 - i) * 4, -76]], i % 2 ? '#f6e3bd' : `${color}99`);
  for (let i = 0; i < 6; i++) poly(ctx, [[0, -150], [-96 + i * 32, -74], [-64 + i * 32, -74]], i % 2 ? '#f6e3bd' : `${color}bb`);
  line(ctx, [[0, -150], [0, -176]], '#a58a6a', 4);
  poly(ctx, [[2, -176], [26, -168], [2, -160]], `${color}bb`);
}
