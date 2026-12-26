import { at, BaseScene, between, circle, clamp, damp, ellipse, line, paint, poly, roundRect, TAU, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';

const INK = '#2e2413';
const CREAM = '#f7ecca';
const GREEN = '#5f9a3a';
const RED = '#d9402b';
const EARTH = '#8a5a34';
const YELLOW = '#f2bf33';
const PLOTS = 6;

type Kind = 'snail' | 'crow' | 'mole' | 'beetle';
const PESTS: Record<Kind, { hp: number; speed: number; points: number; r: number; from: number }> = {
  snail: { hp: 4, speed: 34, points: 5, r: 26, from: 1 },
  crow: { hp: 2, speed: 78, points: 8, r: 24, from: 2 },
  mole: { hp: 7, speed: 46, points: 12, r: 28, from: 3 },
  beetle: { hp: 16, speed: 26, points: 25, r: 36, from: 5 },
};
interface Pest { kind: Kind; x: number; y: number; hp: number; hurt: number; phase: number; plot: number; hidden: number }
interface Pea { x: number; y: number; vx: number; vy: number; big: boolean }
interface Seed { x: number; y: number; kind: 'triple' | 'fast' | 'big' | 'water' }
const GIFT = { triple: 'Ráfaga', fast: 'Rapidez', big: 'Garbanzos', water: 'Riego' } as const;

/** Un espantapájaros con tirachinas defiende seis hortalizas. */
export class HuertoAsediadoScene extends BaseScene {
  private readonly wide: number;
  private readonly tall = 640;
  private plots = Array.from({ length: PLOTS }, () => ({ alive: true, bite: 0 }));
  private pests: Pest[] = [];
  private peas: Pea[] = [];
  private seeds: Seed[] = [];
  private angle = -Math.PI / 2;
  private aim: { x: number; y: number } | null = null;
  private wait = 0;
  private wave = this.mode('semillas') ? 3 : 0;
  private queue: Kind[] = [];
  private gap = 1.4;
  private power = { triple: 0, fast: 0, big: 0 };
  private kick = 0;
  private card = 0;
  private downed = 0;

  constructor(api: SceneApi) {
    super(api);
    const { width, height, top, bottom } = api.view;
    this.wide = clamp((width / (height - top - bottom)) * this.tall, 400, 1000);
  }

  private fit() {
    const { width, height, top, bottom } = this.api.view;
    const scale = Math.min(width / this.wide, (height - top - bottom) / this.tall);
    return { scale, left: (width - this.wide * scale) / 2, top: top + (height - top - bottom - this.tall * scale) };
  }

  private plot(i: number) {
    return ((i + 0.5) / PLOTS) * this.wide;
  }

  private get gun() {
    return { x: this.wide / 2, y: this.tall - 66 };
  }

  protected pointer({ type, x, y }: PointerInput) {
    const { scale, left, top } = this.fit();
    this.aim = type === 'cancel' ? null : { x: (x - left) / scale, y: (y - top) / scale };
  }

  private target() {
    if (this.aim) return this.aim;
    return null;
  }

  protected step(dt: number) {
    const turn = Number(this.api.isHeld('right')) - Number(this.api.isHeld('left'));
    if (turn) {
      this.aim = null;
      this.angle += turn * 2.3 * dt;
    }
    const target = this.target();
    if (target) this.angle = Math.atan2(Math.min(target.y, this.gun.y - 20) - this.gun.y, target.x - this.gun.x);
    this.angle = clamp(this.angle, -Math.PI + 0.12, -0.12);
    for (const key of ['triple', 'fast', 'big'] as const) this.power[key] = Math.max(0, this.power[key] - dt);
    this.wait -= dt;
    if (this.wait <= 0) this.shoot();
    this.spawn(dt);
    for (const pea of this.peas) {
      pea.x += pea.vx * dt;
      pea.y += pea.vy * dt;
      const hit = this.pests.find((pest) => pest.hidden <= 0 && pest.hp > 0 && Math.hypot(pest.x - pea.x, pest.y - pea.y) < PESTS[pest.kind].r + (pea.big ? 9 : 5));
      if (hit) {
        this.hurt(hit, pea.big ? 3 : 1, pea);
        pea.y = -999;
      }
      const seed = this.seeds.find((item) => Math.hypot(item.x - pea.x, item.y - pea.y) < 30);
      if (seed) {
        this.plant(seed);
        pea.y = -999;
      }
    }
    this.peas = this.peas.filter((pea) => pea.y > -30 && pea.x > -30 && pea.x < this.wide + 30);
    for (const seed of this.seeds) seed.y += 62 * dt;
    this.seeds = this.seeds.filter((seed) => seed.y < this.tall - 130);
    for (const pest of this.pests) this.crawl(pest, dt);
    this.pests = this.pests.filter((pest) => pest.hp > 0);
  }

  private shoot() {
    const { x, y } = this.gun;
    const big = this.power.big > 0;
    for (const a of this.power.triple > 0 ? [-0.16, 0, 0.16] : [0]) {
      const angle = this.angle + a;
      this.peas.push({ x: x + Math.cos(angle) * 44, y: y - 20 + Math.sin(angle) * 44, vx: Math.cos(angle) * 700, vy: Math.sin(angle) * 700, big });
    }
    this.wait = this.power.fast > 0 ? 0.1 : 0.21;
    this.kick = 1;
    this.api.play('tap', big ? 0.7 : 1.5);
  }

  private spawn(dt: number) {
    this.card = Math.max(0, this.card - dt);
    this.gap -= dt;
    if (this.gap > 0) return;
    if (this.queue.length > 0) {
      const kind = this.queue.shift()!;
      const alive = this.plots.flatMap((plot, i) => (plot.alive ? [i] : []));
      const plot = alive[Math.floor(this.rng() * alive.length)] ?? 0;
      this.pests.push({ kind, x: clamp(this.plot(plot) + between(this.rng, -140, 140), 30, this.wide - 30), y: -30, hp: PESTS[kind].hp * (1 + this.wave * 0.05), hurt: 0, phase: this.rng() * 6, plot, hidden: 0 });
      this.gap = Math.max(0.32, 1.25 - this.wave * 0.07) * between(this.rng, 0.7, 1.3);
    } else if (this.pests.length === 0) {
      this.wave += 1;
      const kinds = (Object.keys(PESTS) as Kind[]).filter((kind) => (this.mode('topos') ? kind === 'mole' : PESTS[kind].from <= this.wave));
      this.queue = Array.from({ length: 4 + this.wave * 2 }, () => kinds[Math.floor(this.rng() ** 1.3 * kinds.length)]!);
      if (this.wave % 4 === 0) this.queue.push('beetle');
      this.card = 1.6;
      this.gap = 1.7;
      if (this.wave > 1) {
        this.score += 20;
        this.api.play('lap');
      }
    }
  }

  private crawl(pest: Pest, dt: number) {
    const { speed } = PESTS[pest.kind];
    pest.hurt = Math.max(0, pest.hurt - dt * 6);
    const fast = 1 + this.wave * 0.025;
    const goal = this.plot(pest.plot);
    if (pest.kind === 'mole') {
      // Se esconde bajo tierra a ratos: ahí no le dan los guisantes.
      const dig = Math.sin(this.time * 1.5 + pest.phase) > 0.35;
      pest.hidden = dig ? 1 : 0;
    }
    const weave = pest.kind === 'crow' ? Math.sin(this.time * 3 + pest.phase) * 120 : 0;
    pest.x += clamp(goal - pest.x, -speed, speed) * 0.6 * dt + weave * dt;
    pest.y += speed * fast * dt * (pest.hurt > 0 ? 0.5 : 1);
    if (pest.y < this.tall - 138) return;
    const plot = this.plots[pest.plot]!;
    pest.hp = 0;
    if (!plot.alive) {
      const next = this.plots.findIndex((item) => item.alive);
      if (next < 0) return;
      Object.assign(pest, { hp: 1, plot: next, y: this.tall - 190 });
      return;
    }
    plot.alive = false;
    plot.bite = 1;
    this.shake.add(11);
    this.api.play('hit');
    this.particles.burst(goal, this.tall - 120, { count: 20, color: [GREEN, '#a6cf5a', EARTH], speed: 240, size: 8 });
    if (this.plots.some((item) => item.alive)) return;
    this.end('Se comieron el huerto', { score: this.score, detail: this.wave < 4 ? 'Dispara a los sobres de semillas que caen: traen mejoras.' : undefined, stats: [{ label: 'Oleadas', value: String(this.wave) }, { label: 'Bichos espantados', value: String(this.downed) }] });
  }

  private hurt(pest: Pest, damage: number, pea: Pea) {
    pest.hp -= damage;
    pest.hurt = 1;
    this.particles.burst(pea.x, pea.y, { count: 4, color: ['#a6cf5a', GREEN], speed: 130, size: 4, life: 0.3 });
    if (pest.hp > 0) {
      this.api.play('bounce', 1.6);
      return;
    }
    const { points } = PESTS[pest.kind];
    this.score += points;
    this.downed += 1;
    this.popups.add(pest.x, pest.y - 20, `+${points}`, INK, 24);
    this.particles.burst(pest.x, pest.y, { count: 14, color: [CREAM, YELLOW, '#fff'], speed: 220, size: 7 });
    this.api.play('catch', 0.8 + this.rng() * 0.4);
    if (this.rng() < (this.mode('semillas') ? 0.4 : 0.13) + (pest.kind === 'beetle' ? 0.9 : 0)) {
      const hole = this.plots.some((plot) => !plot.alive);
      this.seeds.push({ x: clamp(pest.x, 40, this.wide - 40), y: pest.y, kind: hole && this.rng() < 0.4 ? 'water' : (['triple', 'fast', 'big'] as const)[Math.floor(this.rng() * 3)]! });
    }
  }

  private plant(seed: Seed) {
    if (seed.kind === 'water') {
      const empty = this.plots.find((plot) => !plot.alive);
      if (empty) empty.alive = true;
    } else this.power[seed.kind] = 9;
    this.popups.add(clamp(seed.x, 80, this.wide - 80), seed.y, `¡${GIFT[seed.kind]}!`, RED, 30);
    this.particles.burst(seed.x, seed.y, { count: 18, color: [YELLOW, RED, GREEN], speed: 240, size: 6 });
    this.api.play('boost');
    seed.y = 9999;
  }

  override update(dt: number) {
    super.update(dt);
    this.kick = damp(this.kick, 0, 16, dt);
  }

  override hud() {
    return [...this.scoreHud(), { label: 'Oleada', value: String(Math.max(1, this.wave)) }, { label: 'Huerto', value: `${this.plots.filter((plot) => plot.alive).length}/${PLOTS}`, hot: this.plots.filter((plot) => plot.alive).length < 3 }];
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height }: View) {
    ctx.fillStyle = CREAM;
    ctx.fillRect(0, 0, width, height);
    const { scale, left, top } = this.fit();
    ctx.save();
    ctx.translate(left, top);
    ctx.scale(scale, scale);
    this.shake.apply(ctx);
    const [from, to] = [-left / scale - 20, this.wide + left / scale + 20];
    // Surcos en perspectiva, como la ilustración de un sobre
    ctx.fillStyle = '#e8d49a';
    ctx.fillRect(from, -200, to - from, 1000);
    for (let i = -12; i <= 12; i++) {
      const [a, b] = [this.wide / 2 + i * 34, this.wide / 2 + i * 120];
      poly(ctx, [[a, -120], [a + 15, -120], [b + 52, this.tall], [b, this.tall]], '#dcc27c');
    }
    for (let i = 0; i < 26; i++) {
      const [x, y] = [from + ((i * 211) % 997) / 997 * (to - from), 10 + ((i * 131) % 460)];
      for (const k of [-1, 0, 1]) line(ctx, [[x, y], [x + k * 6, y - 10]], '#9fae4e', 3);
    }
    ctx.fillStyle = EARTH;
    ctx.beginPath();
    ctx.moveTo(from, this.tall + 200);
    for (let x = from; x <= to + 30; x += 30) ctx.lineTo(x, this.tall - 104 + Math.sin(x / 26) * 6);
    ctx.lineTo(to + 30, this.tall + 200);
    ctx.fill();
    for (let y = this.tall - 74; y < this.tall + 20; y += 28) line(ctx, [[from, y], [to, y]], '#744825', 6);
    this.plots.forEach((plot, i) => {
      const x = this.plot(i);
      ellipse(ctx, x, this.tall - 98, 36, 12, '#5f3b1f');
      if (plot.alive) at(ctx, x, this.tall - 100, () => crop(ctx, i), Math.sin(this.time * 2 + i) * 0.04);
      else line(ctx, [[x - 6, this.tall - 104], [x + 2, this.tall - 112]], GREEN, 6);
    });
    for (const seed of this.seeds) at(ctx, seed.x, seed.y, () => {
      ctx.beginPath();
      ctx.rect(-20, -27, 40, 54);
      paint(ctx, '#fff', INK, 4);
      ctx.fillStyle = { triple: RED, fast: YELLOW, big: GREEN, water: '#3f9fd0' }[seed.kind];
      ctx.fillRect(-17, -24, 34, 13);
      if (seed.kind === 'triple') for (const x of [-9, 0, 9]) circle(ctx, x, 7, 5, GREEN);
      else if (seed.kind === 'fast') poly(ctx, [[3, -8], [-9, 9], [0, 9], [-3, 22], [10, 4], [1, 4]], YELLOW, INK, 2.5);
      else if (seed.kind === 'big') {
        circle(ctx, 0, 7, 12, INK);
        circle(ctx, 0, 7, 9.5, YELLOW);
      } else {
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.quadraticCurveTo(14, 10, 0, 20);
        ctx.quadraticCurveTo(-14, 10, 0, -8);
        paint(ctx, '#3f9fd0', INK, 2.5);
      }
    }, Math.sin(this.time * 3 + seed.x) * 0.15);
    for (const pest of this.pests.toSorted((a, b) => a.y - b.y)) at(ctx, pest.x, pest.y, () => this.pest(ctx, pest), 0, pest.x > this.plot(pest.plot) ? -1 : 1, 1);
    for (const pea of this.peas) {
      circle(ctx, pea.x, pea.y, pea.big ? 11 : 7, INK);
      circle(ctx, pea.x, pea.y, pea.big ? 8 : 4.6, pea.big ? YELLOW : '#8fd14a');
    }
    this.scarecrow(ctx);
    this.particles.render(ctx);
    this.popups.render(ctx);
    if (this.card > 0 && !this.over) at(ctx, this.wide / 2, 210, () => {
      ctx.beginPath();
      ctx.rect(-120, -44, 240, 88);
      paint(ctx, '#fff', INK, 5);
      ctx.fillStyle = GREEN;
      ctx.fillRect(-114, -38, 228, 20);
      text(ctx, `Oleada ${this.wave}`, 0, 12, 40, RED);
    }, -0.04, clamp(this.card * 5, 0, 1));
    ctx.restore();
  }

  private scarecrow(ctx: CanvasRenderingContext2D) {
    const { x, y } = this.gun;
    at(ctx, x, y, () => {
      line(ctx, [[0, 90], [0, 0]], INK, 14);
      line(ctx, [[0, 90], [0, 0]], '#a87a45', 7);
      poly(ctx, [[-28, -4], [28, -4], [36, 48], [16, 40], [0, 52], [-16, 40], [-36, 48]], RED, INK, 5);
      for (const [px, py] of [[-14, 14], [12, 26]] as const) {
        ctx.beginPath();
        ctx.rect(px - 7, py - 7, 14, 14);
        paint(ctx, YELLOW, INK, 2.5);
      }
      at(ctx, 0, -20, () => {
        // Tirachinas de rama con goma
        const back = -10 + this.kick * 18;
        line(ctx, [[-6, 0], [18, 0]], INK, 15);
        line(ctx, [[-6, 0], [18, 0]], '#a87a45', 8);
        for (const s of [-1, 1]) {
          line(ctx, [[18, 0], [40, s * 16]], INK, 13);
          line(ctx, [[18, 0], [40, s * 16]], '#a87a45', 7);
          line(ctx, [[40, s * 16], [back + 12, 0]], RED, 4);
        }
      }, this.angle);
      circle(ctx, 0, -34, 23, INK);
      circle(ctx, 0, -34, 19, '#e9c98a');
      for (const s of [-1, 1]) {
        line(ctx, [[s * 8 - 3, -40], [s * 8 + 3, -34]], INK, 3);
        line(ctx, [[s * 8 + 3, -40], [s * 8 - 3, -34]], INK, 3);
      }
      line(ctx, [[-9, -26], [-3, -23], [3, -23], [9, -26]], INK, 3);
      ellipse(ctx, 0, -50, 33, 8, YELLOW, INK, 4.5);
      poly(ctx, [[-16, -52], [-9, -78], [9, -76], [16, -52]], YELLOW, INK, 4.5);
      line(ctx, [[-14, -58], [14, -58]], RED, 6);
    });
  }

  private pest(ctx: CanvasRenderingContext2D, { kind, hurt, hidden, phase }: Pest) {
    const t = this.time * 6 + phase;
    const c = (color: string) => (hurt > 0.5 ? '#fff' : color);
    if (kind === 'mole' && hidden > 0) {
      ellipse(ctx, 0, 8, 30, 12, EARTH, INK, 4);
      for (const x of [-14, 0, 13]) circle(ctx, x, 2 + Math.sin(t * 2 + x) * 3, 7, '#744825');
      return;
    }
    if (kind === 'snail') {
      ctx.beginPath();
      ctx.moveTo(-28, 18);
      ctx.quadraticCurveTo(0, 8 + Math.sin(t) * 3, 24, 14);
      ctx.quadraticCurveTo(34, 0, 28, -14);
      ctx.quadraticCurveTo(40, -4, 34, 20);
      ctx.closePath();
      paint(ctx, c('#c5cf6a'), INK, 4);
      for (const x of [27, 35]) {
        line(ctx, [[x, -8], [x + 2, -24]], INK, 3.5);
        circle(ctx, x + 2, -26, 4.5, INK);
      }
      circle(ctx, -3, -3, 22, INK);
      circle(ctx, -3, -3, 18, c('#d98a3a'));
      ctx.beginPath();
      for (let i = 0; i < 26; i++) ctx.lineTo(-3 + Math.cos(i * 0.5) * (15 - i * 0.55), -3 + Math.sin(i * 0.5) * (15 - i * 0.55));
      paint(ctx, null, INK, 3);
    } else if (kind === 'crow') {
      const flap = Math.sin(t * 2.4) * 16;
      for (const s of [-1, 1]) poly(ctx, [[s * 8, -4], [s * 44, -10 - flap], [s * 34, 6 - flap * 0.4], [s * 12, 10]], c('#3a4560'), INK, 4);
      ellipse(ctx, 0, 4, 17, 20, c('#3a4560'), INK, 4);
      circle(ctx, 4, -14, 13, INK);
      circle(ctx, 4, -14, 10, c('#3a4560'));
      poly(ctx, [[12, -16], [30, -9], [12, -6]], YELLOW, INK, 3);
      circle(ctx, 7, -17, 4, '#fff');
      circle(ctx, 8, -17, 2, INK);
    } else if (kind === 'mole') {
      ellipse(ctx, 0, 16, 32, 11, EARTH, INK, 4);
      ctx.beginPath();
      ctx.moveTo(-22, 16);
      ctx.quadraticCurveTo(-24, -26, 0, -28);
      ctx.quadraticCurveTo(24, -26, 22, 16);
      ctx.closePath();
      paint(ctx, c('#6d5a6b'), INK, 4);
      for (const s of [-1, 1]) {
        circle(ctx, s * 9, -12, 7.5, INK);
        circle(ctx, s * 9, -12, 5, '#bfe6f0');
        ellipse(ctx, s * 21, 12, 9, 6, '#f0b7a8', INK, 3);
      }
      ellipse(ctx, 0, -2, 7, 5, '#f08a8a', INK, 3);
      ctx.fillStyle = '#fff';
      ctx.fillRect(-4, 4, 8, 7);
    } else {
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) line(ctx, [[s * 20, -8 + i * 13], [s * (39 + Math.sin(t + i * 2) * 4), -12 + i * 17]], INK, 6);
      ellipse(ctx, 0, 0, 30, 34, c(RED), INK, 5);
      line(ctx, [[0, -28], [0, 32]], INK, 4);
      for (const [x, y] of [[-14, -10], [14, -10], [-13, 12], [13, 12]] as const) circle(ctx, x, y, 6, INK);
      ctx.beginPath();
      ctx.arc(0, 26, 17, 0, Math.PI);
      ctx.closePath();
      paint(ctx, INK);
      for (const s of [-1, 1]) circle(ctx, s * 7, 32, 4, '#fff');
    }
  }
}

/** Seis hortalizas distintas, una por bancal. */
function crop(ctx: CanvasRenderingContext2D, i: number) {
  const leaf = (r: number, len = 30) => at(ctx, 0, -20, () => ellipse(ctx, 0, -len / 2, 7, len / 2, GREEN, INK, 3), r);
  if (i === 0 || i === 4) {
    for (const r of [-0.5, 0, 0.5]) leaf(r, 34);
    poly(ctx, [[-13, -22], [13, -22], [5, 6], [-5, 6]], i ? '#a13a78' : '#f0852d', INK, 4);
  } else if (i === 1 || i === 5) {
    circle(ctx, 0, -18, 25, INK);
    circle(ctx, 0, -18, 21, i === 1 ? '#8cc552' : RED);
    if (i === 1) for (const r of [-0.7, 0, 0.7]) at(ctx, 0, 0, () => line(ctx, [[0, 0], [0, -34]], GREEN, 4), r);
    else for (let k = 0; k < 5; k++) at(ctx, 0, -36, () => poly(ctx, [[0, 0], [5, -8], [0, -17], [-5, -8]], GREEN, INK, 2), (k / 5) * TAU);
  } else if (i === 2) {
    ellipse(ctx, 0, -22, 14, 26, YELLOW, INK, 4);
    for (const y of [-34, -24, -14]) line(ctx, [[-8, y], [8, y]], '#c98f17', 3);
    for (const s of [-1, 1]) at(ctx, s * 9, 0, () => ellipse(ctx, 0, -14, 6, 19, GREEN, INK, 3), s * 0.35);
  } else {
    ellipse(ctx, 0, -18, 28, 21, '#f0852d', INK, 4);
    ellipse(ctx, 0, -18, 12, 21, null, INK, 3);
    roundRect(ctx, -4, -48, 8, 13, 2, GREEN);
  }
}
