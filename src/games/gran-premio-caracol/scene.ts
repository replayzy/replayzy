import { at, BaseScene, circle, damp, ellipse, line, paint, rivalFace, roundRect, TAU, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { LEVELS } from './levels';

const INK = '#40230f';
const CREAM = '#fff3d4';
const RED = '#d23b2a';
const SOIL = '#a86b3a';
/** Dónde está el centro del punto dulce, de 0 a 1. */
const SWEET = 0.8;
const NAMES = ['Tú', 'Baboso', 'Conchita', 'Rayo'] as const;
const SHELLS = [['#d23b2a', '#ffd35c'], ['#4f7fb0', '#dceaf5'], ['#8a5aa8', '#f2c9dc'], ['#4d9a57', '#fff3d4']] as const;

interface Snail { x: number; slide: number; stretch: number; phase: number; speed: number; place: number }

/** Mantén para estirarte, suelta en la zona verde para dar el tirón. */
export class GranPremioCaracolScene extends BaseScene {
  private readonly level;
  private readonly snails: Snail[];
  private readonly puddles: number[] = [];
  private charge = 0;
  private holding = false;
  private stunned = 0;
  private countdown = 2.4;
  private camera = 0;
  private placed = 0;
  private perfect = 0;
  private verdict = { text: '', t: 0, good: false };

  constructor(api: SceneApi) {
    super(api);
    this.level = LEVELS.find((item) => item.id === api.level) ?? LEVELS[0];
    const order = [2, 0, 1];
    this.snails = [0, ...order.map((i) => this.level.rivals[i]!)].map((speed, i) => ({ x: 0, slide: 0, stretch: 0, phase: i * 1.7, speed, place: 0 }));
    for (let x = 260; x < this.level.length - 120; x += 210 + this.rng() * 160) this.puddles.push(x);
  }

  protected pointer({ type }: PointerInput) {
    if (type === 'down') this.press();
    else if (type !== 'move') this.release();
  }

  protected action(_: string, down: boolean) {
    if (down) this.press();
    else this.release();
  }

  private press() {
    if (this.countdown > 0 || this.stunned > 0 || this.holding) return;
    this.holding = true;
    this.charge = 0;
  }

  private release() {
    if (!this.holding) return;
    this.holding = false;
    const me = this.snails[0]!;
    const miss = Math.abs(this.charge - SWEET);
    const { zone } = this.level;
    const wet = this.puddles.some((x) => Math.abs(x - me.x) < 46);
    if (miss <= zone / 2) {
      const great = miss <= zone / 5;
      this.perfect += Number(great);
      me.slide += (great ? 74 : 60) * (wet ? 1.45 : 1);
      this.say(wet ? '¡Resbalón!' : great ? '¡Perfecto!' : '¡Bien!', true);
      this.api.play(great ? 'boost' : 'catch', great ? 1.2 : 1);
    } else {
      me.slide += 12 + this.charge * 26;
      this.say(this.charge < SWEET ? 'Corto' : 'Largo', false);
      this.api.play('tap', 0.6);
    }
    this.charge = 0;
  }

  private say(value: string, good: boolean) {
    this.verdict = { text: value, t: 0.8, good };
  }

  protected step(dt: number) {
    if (this.countdown > 0) {
      const before = Math.ceil(this.countdown / 0.8);
      this.countdown -= dt;
      if (Math.ceil(this.countdown / 0.8) !== before) this.api.play(this.countdown <= 0 ? 'lap' : 'tap');
      return;
    }
    this.stunned = Math.max(0, this.stunned - dt);
    const me = this.snails[0]!;
    if (this.holding) {
      this.charge += dt / 0.72;
      if (this.charge > 1.12) {
        // Se ha estirado demasiado
        this.holding = false;
        this.charge = 0;
        this.stunned = 0.55;
        this.say('¡Boing!', false);
        this.api.play('bounce');
      }
    }
    me.stretch = damp(me.stretch, this.holding ? this.charge : 0, 18, dt);
    this.snails.forEach((snail, i) => {
      if (i > 0) {
        snail.phase += dt * (3 + i * 0.35);
        const pace = 1 + Math.sin(this.time * 0.6 + i * 2.2) * 0.12;
        snail.stretch = 0.5 + Math.sin(snail.phase) * 0.5;
        snail.x += snail.speed * pace * dt * (0.45 + 1.1 * (Math.cos(snail.phase) < 0 ? 1 : 0));
      } else {
        const go = Math.min(snail.slide, snail.slide * dt * 7 + 6 * dt);
        snail.x += go;
        snail.slide -= go;
      }
      if (snail.place === 0 && snail.x >= this.level.length) {
        this.placed += 1;
        snail.place = this.placed;
        if (i === 0) this.finish(snail.place);
      }
    });
    if (this.placed >= 3 && me.place === 0) this.finish(4);
  }

  private finish(place: number) {
    this.api.play(place === 1 ? 'win' : 'lap');
    const won = place < 4;
    if (place === 1) for (const dx of [-160, 0, 160]) this.particles.burst(this.api.view.width / 2 + dx, this.api.view.top + 80, { count: 22, color: [RED, '#ffd35c', '#4d9a57', '#fff'], speed: 240, size: 8 });
    this.end(['', '¡Campeón de la huerta!', '¡Segundo!', '¡Tercero!', 'Has llegado el último'][place]!, {
      delay: 1.5, outcome: won ? 'won' : 'lost', stars: Math.max(0, 4 - place),
      detail: won ? undefined : 'Suelta justo cuando la aguja pise lo verde.',
      stats: [{ label: 'Tirones perfectos', value: String(this.perfect) }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.verdict.t -= dt;
    this.camera = damp(this.camera, this.snails[0]!.x, 5, dt);
  }

  override hud() {
    const me = this.snails[0]!;
    const place = me.place || 1 + this.snails.filter((other) => other !== me && other.x > me.x).length;
    return [{ label: 'Puesto', value: `${place}.º`, hot: place === 1 }, { label: 'Quedan', value: `${Math.max(0, Math.ceil((this.level.length - me.x) / 10))} cm` }];
  }

  ghost() {
    return [Math.round(this.snails[0]!.x)];
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height, top }: View) {
    ctx.fillStyle = '#bfe3e6';
    ctx.fillRect(0, 0, width, height);
    const track = { top: top + (height - top) * 0.27, height: (height - top) * 0.46 };
    const lane = track.height / 4;
    const scale = Math.min(1.35, lane / 62);
    const ox = width * 0.3 - this.camera * scale;
    // Hortalizas gigantes al fondo
    for (let i = Math.floor(-ox * 0.5 / 170) - 1; i * 170 + ox * 0.5 < width + 170; i++) veg(ctx, i * 170 + ox * 0.5, track.top + 4, ((i % 3) + 3) % 3, scale * 1.2);
    // Banderines
    for (let i = -1; i < width / 44 + 1; i++) {
      const x = i * 44 + ((ox * 0.7) % 44);
      ctx.beginPath();
      ctx.moveTo(x, top + 8 + Math.sin(i) * 3);
      ctx.lineTo(x + 34, top + 8 + Math.sin(i) * 3);
      ctx.lineTo(x + 17, top + 36);
      ctx.closePath();
      paint(ctx, [RED, '#ffd35c', '#4d9a57', CREAM][((i - Math.floor(ox * 0.7 / 44)) % 4 + 4) % 4]!, INK, 3);
    }
    ctx.fillStyle = INK;
    ctx.fillRect(0, track.top - 6, width, track.height + 12);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? '#b97a45' : SOIL;
      ctx.fillRect(0, track.top + i * lane, width, lane - 2);
    }
    ctx.fillStyle = '#6fa84a';
    ctx.fillRect(0, track.top + track.height + 6, width, height);
    for (let i = 0; i < 26; i++) {
      const x = (((i * 97 + ox) % (width + 60)) + width + 60) % (width + 60) - 30;
      line(ctx, [[x - 6, track.top + track.height + 26 + (i % 4) * 14], [x, track.top + track.height + 12 + (i % 4) * 14], [x + 6, track.top + track.height + 26 + (i % 4) * 14]], '#4f8a35', 4);
    }
    const goal = ox + this.level.length * scale;
    for (let y = 0; y < 16; y++) for (let k = 0; k < 2; k++) {
      ctx.fillStyle = (y + k) % 2 ? INK : '#fff';
      ctx.fillRect(goal + k * 14, track.top + (y * track.height) / 16, 14, track.height / 16);
    }
    for (const x of this.puddles) ellipse(ctx, ox + x * scale, track.top + lane * 3.62, 46 * scale, lane * 0.24, '#8fd0e0', CREAM, 3);
    this.snails.forEach((_, i) => {
      // El jugador corre por la calle de abajo, la más cercana.
      const row = 3 - i;
      const snail = this.snails[i]!;
      const [x, y] = [ox + snail.x * scale, track.top + (row + 0.86) * lane];
      line(ctx, [[Math.max(-10, x - 150), y], [x - 10, y]], 'rgba(255,255,255,.35)', 7);
      at(ctx, x, y, () => this.snail(ctx, snail, i), 0, scale);
    });
    if (this.verdict.t > 0) text(ctx, this.verdict.text, width * 0.3, track.top + lane * 3 - 30 - (0.8 - this.verdict.t) * 30, 34, this.verdict.good ? CREAM : '#ffd0b8');
    if (!this.over) this.meter(ctx, width / 2, track.top + track.height + (height - track.top - track.height) * 0.56, Math.min(420, width - 60));
    if (this.countdown > 0) {
      const n = Math.ceil(this.countdown / 0.8);
      circle(ctx, width / 2, track.top + track.height / 2, 62, RED);
      circle(ctx, width / 2, track.top + track.height / 2, 54, CREAM);
      text(ctx, String(n), width / 2, track.top + track.height / 2 + 4, 72, INK);
    }
    for (const rival of this.api.rivals()) rivalFace(ctx, rival, ox + rival.pos[0]! * scale, track.top + lane * 3.9, 14);
    this.particles.render(ctx);
  }

  private meter(ctx: CanvasRenderingContext2D, x: number, y: number, w: number) {
    roundRect(ctx, x - w / 2 - 7, y - 27, w + 14, 54, 27, INK);
    roundRect(ctx, x - w / 2, y - 20, w, 40, 20, CREAM);
    const from = x - w / 2;
    const { zone } = this.level;
    const px = (v: number) => from + (v / 1.12) * w;
    roundRect(ctx, px(SWEET - zone / 2), y - 20, (zone / 1.12) * w, 40, 6, '#4d9a57');
    roundRect(ctx, px(SWEET - zone / 5), y - 20, (zone * 0.4 / 1.12) * w, 40, 4, '#ffd35c');
    const now = px(this.stunned > 0 ? 1.12 : this.charge);
    roundRect(ctx, now - 6, y - 34, 12, 68, 6, RED);
    circle(ctx, now, y - 34, 11, RED);
    if (!this.holding && this.countdown <= 0) text(ctx, 'Mantén y suelta', x - w * 0.12, y + 2, 23, 'rgba(64,35,15,.65)');
  }

  private snail(ctx: CanvasRenderingContext2D, snail: Snail, index: number) {
    const stretch = Math.min(1.1, snail.stretch);
    const long = 34 + stretch * 34;
    const dizzy = index === 0 && this.stunned > 0;
    ctx.beginPath();
    ctx.moveTo(-36, 0);
    ctx.quadraticCurveTo(-14, -16, 0, -14);
    ctx.lineTo(long - 20, -14);
    ctx.quadraticCurveTo(long - 10, -38 + stretch * 10, long + 2, -34 + stretch * 10);
    ctx.quadraticCurveTo(long + 18, -26, long + 8, 0);
    ctx.closePath();
    paint(ctx, '#f0c58c', INK, 4);
    for (const dx of [0, 9]) {
      const sway = Math.sin(this.time * 4 + index + dx) * 2;
      line(ctx, [[long - 1 + dx, -32 + stretch * 10], [long + 1 + dx + sway, -48 + stretch * 10]], INK, 4);
      circle(ctx, long + 1 + dx + sway, -50 + stretch * 10, 5.5, '#fff');
      circle(ctx, long + 2.5 + dx + sway, -50 + stretch * 10, 2.6, INK);
    }
    ctx.beginPath();
    ctx.arc(long + 6, -16 + stretch * 4, 5, 0.2, 2);
    paint(ctx, null, INK, 2.5);
    const [shell, swirl] = SHELLS[index]!;
    at(ctx, -4 + stretch * 7, -28, () => {
      circle(ctx, 0, 0, 27, INK);
      circle(ctx, 0, 0, 23, shell);
      ctx.beginPath();
      for (let a = 0; a < TAU * 2; a += 0.3) ctx.lineTo(Math.cos(a) * (2 + a * 1.35), Math.sin(a) * (2 + a * 1.35));
      paint(ctx, null, swirl, 4);
    }, dizzy ? this.time * 12 : -stretch * 0.25);
    if (index > 0) text(ctx, NAMES[index]!, -8, -66, 17, CREAM);
  }
}

function veg(ctx: CanvasRenderingContext2D, x: number, y: number, kind: number, s: number) {
  at(ctx, x, y, () => {
    if (kind === 0) {
      for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) ellipse(ctx, Math.sin(a) * 44, -34 - Math.cos(a) * 26, 20, 46, a ? '#7fbb52' : '#a4d56c', INK, 4, a);
    } else if (kind === 1) {
      circle(ctx, 0, -44, 46, INK);
      circle(ctx, 0, -44, 42, RED);
      ellipse(ctx, -16, -62, 11, 7, 'rgba(255,255,255,.5)', undefined, 0, -0.5);
      for (let i = 0; i < 5; i++) ellipse(ctx, Math.cos(i * 1.25) * 15, -84 + Math.sin(i * 1.25) * 7, 13, 6, '#4d9a57', INK, 2.5, i * 1.25);
    } else {
      for (const a of [-0.5, 0, 0.5]) line(ctx, [[0, -84], [Math.sin(a) * 60, -84 - Math.cos(a) * 46]], '#4d9a57', 11);
      ctx.beginPath();
      ctx.moveTo(-28, -88);
      ctx.quadraticCurveTo(0, -102, 28, -88);
      ctx.quadraticCurveTo(22, -30, 0, 14);
      ctx.quadraticCurveTo(-22, -30, -28, -88);
      paint(ctx, '#ef8a2f', INK, 4);
      for (const [dx, dy] of [[-18, -66], [6, -50], [-8, -30]] as const) line(ctx, [[dx, dy], [dx + 15, dy]], INK, 3);
    }
  }, 0, s);
}
