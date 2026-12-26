import { at, BaseScene, between, circle, clamp, damp, ellipse, glow, line, paint, poly, rivalFace } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';

const INK = '#160c22';
const WALL = '#3b2358';
const BONE = '#f3e6c8';
const LIME = '#b6e34a';
const PLUM = '#7a3f9d';
const METER = 36;
/** Alto del pasillo: del suelo al techo. */
const HALL = 330;

type Kind = 'spikes' | 'lamp' | 'table' | 'pit' | 'clock';
interface Trap { x: number; w: number; h: number; roof: boolean; kind: Kind }
interface Candy { x: number; roof: boolean; taken: boolean }

/** Un murciélago que no sabe volar: toca para cambiar el suelo por el techo. */
export class CabezaAbajoScene extends BaseScene {
  private x = 0;
  /** 0 en el suelo, `HALL` en el techo. */
  private y = 0;
  private vy = 0;
  private roof = false;
  private speed = 300;
  private traps: Trap[] = [];
  private candies: Candy[] = [];
  private sweets = 0;
  private next = 760;
  private side = false;
  private turn = 0;
  private blink = 0;
  private lives = this.mode('funambulo') ? 1 : 3;
  private flips = 0;

  constructor(api: SceneApi) {
    super(api);
    this.grow(2600);
  }

  private grow(until: number) {
    while (this.next < until) {
      const hard = clamp(this.next / 20_000, 0, 1);
      // Casi siempre alterna de lado: el pasillo contrario queda libre.
      this.side = this.rng() < (this.mode('funambulo') ? 0.95 : 0.72) ? !this.side : this.side;
      const kinds: Kind[] = this.side ? ['spikes', 'lamp', 'pit'] : ['spikes', 'table', 'pit', 'clock'];
      const kind = kinds[Math.floor(this.rng() * kinds.length)]!;
      const w = kind === 'pit' ? between(this.rng, 120, 190 + hard * 90) : kind === 'spikes' ? 40 * (1 + Math.floor(this.rng() * (2 + hard * 2))) : kind === 'table' ? 110 : 54;
      const h = kind === 'pit' ? 0 : kind === 'spikes' ? 36 : kind === 'table' ? 58 : kind === 'clock' ? 128 : 104;
      this.traps.push({ x: this.next, w, h, roof: this.side, kind });
      for (let i = 0; i < 3; i++) if (this.mode('golosinas') || this.rng() < 0.75) this.candies.push({ x: this.next + w / 2 + (i - 1) * 46, roof: !this.side, taken: false });
      this.next += w + between(this.rng, 250 - hard * 20, 420 - hard * 110) + this.next * 0.004;
    }
  }

  protected pointer({ type }: PointerInput) {
    if (type === 'down') this.flip();
  }

  protected action(_: string, down: boolean) {
    if (down) this.flip();
  }

  private flip() {
    this.roof = !this.roof;
    this.flips += 1;
    this.vy = this.roof ? Math.max(this.vy, 260) : Math.min(this.vy, -260);
    this.api.play('jump', this.roof ? 1.3 : 0.85);
    this.particles.burst(this.x, -this.y, { count: 7, color: [LIME, BONE], speed: 130, size: 5 });
  }

  protected step(dt: number) {
    this.speed = Math.min(560, 300 + this.x / 95);
    this.x += this.speed * dt;
    this.blink = Math.max(0, this.blink - dt);
    this.vy += (this.roof ? 3400 : -3400) * dt;
    this.y += this.vy * dt;
    const pit = this.traps.find((trap) => trap.kind === 'pit' && this.x > trap.x + 8 && this.x < trap.x + trap.w - 8 && trap.roof === this.roof);
    if (this.roof && this.y >= HALL && !(pit && this.blink <= 0)) this.stand(HALL);
    else if (!this.roof && this.y <= 0 && !(pit && this.blink <= 0)) this.stand(0);
    if (this.y > HALL + 50 || this.y < -50) {
      this.hurt();
      this.roof = !this.roof;
      this.y = clamp(this.y, 0, HALL);
      this.vy = this.roof ? 700 : -700;
    }
    if (this.over) return;
    for (const trap of this.traps) {
      if (trap.kind === 'pit' || this.blink > 0 || this.x + 13 < trap.x || this.x - 13 > trap.x + trap.w) continue;
      const near = trap.roof ? HALL - this.y : this.y;
      if (near < trap.h - 10) this.hurt();
    }
    for (const candy of this.candies) if (!candy.taken && Math.abs(candy.x - this.x) < 30 && Math.abs((candy.roof ? HALL - 30 : 30) - this.y - (this.roof ? -20 : 20)) < 52) {
      candy.taken = true;
      this.sweets += 1;
      this.api.play('coin', 0.9 + (this.sweets % 6) * 0.08);
      this.particles.burst(candy.x, candy.roof ? -HALL + 30 : -30, { count: 8, color: [LIME, '#ff8a3c'], speed: 150, size: 5 });
    }
    this.score = this.mode('golosinas') ? this.sweets : Math.floor(this.x / METER) + this.sweets * 2;
    this.grow(this.x + 2200);
    this.traps = this.traps.filter((trap) => trap.x + trap.w > this.x - 700);
    this.candies = this.candies.filter((candy) => candy.x > this.x - 700);
  }

  private stand(y: number) {
    this.y = y;
    this.vy = 0;
  }

  private hurt() {
    if (this.blink > 0 || this.over) return;
    this.lives -= 1;
    this.blink = 1.3;
    this.shake.add(14);
    this.api.play('hit');
    this.particles.burst(this.x, -this.y, { count: 20, color: [PLUM, BONE, LIME], speed: 280, size: 7 });
    if (this.lives > 0) return;
    this.api.play('lose');
    this.end('Buenas noches, murciélago', { score: this.score, stats: [{ label: 'Metros', value: String(Math.floor(this.x / METER)) }, { label: 'Volteretas', value: String(this.flips) }] });
  }

  override update(dt: number) {
    super.update(dt);
    this.turn = damp(this.turn, this.roof ? 1 : 0, 14, dt);
  }

  override hud() {
    return [...this.scoreHud(), { label: 'Vidas', value: '●'.repeat(this.lives) || '–', hot: this.lives === 1 }];
  }

  ghost() {
    return [Math.round(this.x), Math.round(this.y)];
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height, top, bottom }: View) {
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, width, height);
    const unit = clamp((height - top - bottom) / 500, 0.7, 1.3);
    ctx.save();
    this.shake.apply(ctx);
    ctx.translate(width * 0.26, top + (height - top - bottom) / 2 + (HALL / 2) * unit);
    ctx.scale(unit, unit);
    ctx.translate(-this.x, 0);
    const [from, to] = [this.x - (width * 0.28) / unit, this.x + (width * 0.78) / unit];
    ctx.fillStyle = WALL;
    ctx.fillRect(from, -HALL, to - from, HALL);
    // Papel pintado: damasco de murciélagos
    const slide = this.x * 0.35;
    for (let i = Math.floor((from - slide) / 62); i * 62 + slide < to; i++) for (let j = 0; j < 6; j++) at(ctx, i * 62 + slide, -HALL + 28 + j * 56 + (i % 2 ? 28 : 0), () => bat(ctx, '#46295f'), 0, 0.62);
    // Ventanas con luna y retratos torcidos
    for (let i = Math.floor((from - this.x * 0.2) / 430) - 1; i * 430 + this.x * 0.2 < to + 100; i++) at(ctx, i * 430 + this.x * 0.2, -HALL / 2, () => (i % 2 ? portrait(ctx, i, this.time) : win(ctx, this.time)), i % 2 ? 0.06 : 0);
    for (const roof of [false, true]) at(ctx, 0, roof ? -HALL : 0, () => {
      const holes = this.traps.filter((trap) => trap.kind === 'pit' && trap.roof === roof);
      let start = from;
      for (const hole of [...holes, { x: to + 60, w: 0 }]) {
        if (hole.x > start) {
          ctx.fillStyle = '#241336';
          ctx.fillRect(start, 0, hole.x - start, height);
          ctx.fillStyle = PLUM;
          ctx.fillRect(start, 0, hole.x - start, 9);
          for (let x = Math.ceil(start / 48) * 48; x < hole.x - 6; x += 48) {
            ctx.fillStyle = '#331c4a';
            ctx.fillRect(x, 16, 3, height);
          }
        }
        start = Math.max(start, hole.x + hole.w);
      }
      for (const hole of holes) for (let i = 0; i < 3; i++) glow(ctx, hole.x + (hole.w * (i + 0.5)) / 3, 54, 48 + Math.sin(this.time * 4 + i) * 6, '#b6e34a', 0.55);
    }, 0, 1, roof ? -1 : 1);
    for (const trap of this.traps) if (trap.kind !== 'pit' && trap.x < to && trap.x + trap.w > from) at(ctx, trap.x, trap.roof ? -HALL : 0, () => this.trap(ctx, trap), 0, 1, trap.roof ? -1 : 1);
    for (const candy of this.candies) if (!candy.taken && candy.x < to) at(ctx, candy.x, (candy.roof ? -HALL + 30 : -30) + Math.sin(this.time * 4 + candy.x) * 4, () => {
      for (const s of [-1, 1]) poly(ctx, [[s * 7, 0], [s * 18, -8], [s * 18, 8]], '#ff8a3c', INK, 3);
      circle(ctx, 0, 0, 11, INK);
      circle(ctx, 0, 0, 8.5, LIME);
      line(ctx, [[-4, -5], [3, 6]], '#fff', 2.5);
    }, 0.4);
    if (this.blink <= 0 || Math.sin(this.time * 38) > -0.2) this.hero(ctx);
    for (const rival of this.api.rivals()) rivalFace(ctx, rival, rival.pos[0]!, rival.pos[1]!, 15);
    this.particles.render(ctx);
    ctx.restore();
  }

  private hero(ctx: CanvasRenderingContext2D) {
    const run = this.x / 15;
    const flying = this.y > 3 && this.y < HALL - 3;
    at(ctx, this.x, -this.y, () => {
      for (const s of [0, 1]) line(ctx, [[-6 + s * 12, -12], [-6 + s * 12 + Math.sin(run + s * 3) * 9, -2]], INK, 6);
      const flap = flying ? Math.sin(this.time * 30) * 0.5 : Math.sin(run) * 0.12;
      for (const s of [-1, 1]) at(ctx, s * 12, -30, () => {
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.quadraticCurveTo(s * 20, -26, s * 34, -10);
        ctx.quadraticCurveTo(s * 26, -6, s * 24, 6);
        ctx.quadraticCurveTo(s * 15, 0, s * 10, 11);
        ctx.quadraticCurveTo(s * 4, 5, 0, 10);
        paint(ctx, PLUM, INK, 4);
      }, s * flap);
      circle(ctx, 0, -28, 22, INK);
      circle(ctx, 0, -28, 18.5, '#a765cf');
      for (const s of [-1, 1]) {
        poly(ctx, [[s * 4, -44], [s * 15, -61], [s * 17, -38]], '#a765cf', INK, 3.5);
        circle(ctx, 4 + s * 7, -31, 6.5, '#fff');
        circle(ctx, 6 + s * 7, -30, 3, INK);
        poly(ctx, [[4 + s * 5 - 2.5, -20], [4 + s * 5 + 2.5, -20], [4 + s * 5, -14]], '#fff');
      }
      line(ctx, [[-4, -20], [13, -20]], INK, 3);
    }, this.turn * Math.PI, 1, 1);
  }

  private trap(ctx: CanvasRenderingContext2D, { kind, w, h }: Trap) {
    if (kind === 'spikes') for (let x = 0; x < w; x += 20) poly(ctx, [[x, 2], [x + 10, -h], [x + 20, 2]], BONE, INK, 4);
    else if (kind === 'table') {
      for (const x of [14, w - 14]) line(ctx, [[x, 0], [x, -h + 10]], INK, 11);
      ctx.beginPath();
      ctx.roundRect(0, -h, w, 15, 4);
      paint(ctx, '#c8643c', INK, 4);
      ctx.beginPath();
      ctx.moveTo(20, -h);
      ctx.lineTo(90, -h);
      ctx.lineTo(82, -h + 34);
      ctx.lineTo(55, -h + 24);
      ctx.lineTo(28, -h + 34);
      ctx.closePath();
      paint(ctx, BONE, INK, 3.5);
      candle(ctx, w / 2, -h, this.time);
    } else if (kind === 'clock') {
      ctx.beginPath();
      ctx.roundRect(0, -h, w, h, [24, 24, 0, 0]);
      paint(ctx, '#c8643c', INK, 5);
      circle(ctx, w / 2, -h + 28, 19, INK);
      circle(ctx, w / 2, -h + 28, 15, BONE);
      line(ctx, [[w / 2, -h + 28], [w / 2 + Math.cos(this.time) * 10, -h + 28 + Math.sin(this.time) * 10]], INK, 3.5);
      ctx.fillStyle = INK;
      ctx.fillRect(12, -h + 56, w - 24, h - 66);
      const s = Math.sin(this.time * 3) * 7;
      line(ctx, [[w / 2, -h + 58], [w / 2 + s, -28]], LIME, 3);
      circle(ctx, w / 2 + s, -26, 7, LIME);
    } else {
      // Lámpara de araña: cuelga del techo (el dibujo ya viene invertido)
      line(ctx, [[w / 2, 0], [w / 2, -h + 34]], INK, 6);
      ctx.beginPath();
      ctx.moveTo(0, -h + 36);
      ctx.quadraticCurveTo(w / 2, -h - 18, w, -h + 36);
      paint(ctx, null, INK, 9);
      paint(ctx, null, '#ffc34d', 4);
      circle(ctx, w / 2, -h + 14, 9, '#ffc34d');
      for (const x of [2, w / 2, w - 2]) {
        glow(ctx, x, -h + 50, 26, '#ffc34d', 0.8);
        ellipse(ctx, x, -h + 48, 5, 9, '#fff2b8', INK, 3);
      }
    }
  }
}

function bat(ctx: CanvasRenderingContext2D, fill: string) {
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(6, -16);
  ctx.quadraticCurveTo(18, -22, 32, -14);
  ctx.quadraticCurveTo(20, -8, 20, 4);
  ctx.quadraticCurveTo(9, -2, 0, 14);
  ctx.quadraticCurveTo(-9, -2, -20, 4);
  ctx.quadraticCurveTo(-20, -8, -32, -14);
  ctx.quadraticCurveTo(-18, -22, -6, -16);
  ctx.closePath();
  paint(ctx, fill);
}

function candle(ctx: CanvasRenderingContext2D, x: number, y: number, time: number) {
  ctx.fillStyle = BONE;
  ctx.fillRect(x - 5, y - 18, 10, 18);
  glow(ctx, x, y - 26, 28, '#ffc34d', 0.8);
  ellipse(ctx, x + Math.sin(time * 9), y - 25, 4, 8, '#ffc34d');
}

function win(ctx: CanvasRenderingContext2D, time: number) {
  ctx.beginPath();
  ctx.roundRect(-52, -95, 104, 180, [52, 52, 0, 0]);
  paint(ctx, '#2c4a86', INK, 9);
  circle(ctx, 14, -40, 23, BONE);
  circle(ctx, 24, -46, 19, '#2c4a86');
  at(ctx, -20 + Math.sin(time) * 14, 6, () => bat(ctx, INK), 0, 0.5);
  line(ctx, [[0, -92], [0, 82]], INK, 6);
  line(ctx, [[-50, 0], [50, 0]], INK, 6);
}

function portrait(ctx: CanvasRenderingContext2D, seed: number, time: number) {
  ellipse(ctx, 0, 0, 52, 66, '#5b7a4a', '#ffc34d', 9);
  ellipse(ctx, 0, 0, 58, 72, null, INK, 4);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, 47, 61, 0, 0, Math.PI * 2);
  ctx.clip();
  ellipse(ctx, 0, 62, 40, 36, INK);
  ellipse(ctx, 0, 0, 23, 29, Math.abs(seed) % 4 === 1 ? '#c9dba0' : '#e8c9d8');
  ctx.beginPath();
  ctx.arc(0, -12, 25, Math.PI, 0);
  paint(ctx, INK);
  // Los ojos siguen a quien pasa
  for (const s of [-1, 1]) {
    ellipse(ctx, s * 9, -2, 6, 5, '#fff');
    circle(ctx, s * 9 + Math.sin(time * 0.8) * 3, -2, 2.5, INK);
  }
  line(ctx, [[-8, 14], [0, 11], [8, 14]], INK, 3.5);
  ctx.restore();
}
