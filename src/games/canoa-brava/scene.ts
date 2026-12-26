import { at, BaseScene, between, circle, clamp, damp, ellipse, line, paint, poly, rivalFace } from '@/game-kit';
import type { Point, PointerInput, SceneApi, View } from '@/game-kit';

const INK = '#1d1a16';
const PAPER = '#ead9b5';
const WATER = '#3f7480';
const RED = '#b8402a';
/** Píxeles de río por metro de marcador. */
const METER = 24;

interface Thing { d: number; x: number; r: number; kind: 'rock' | 'log' | 'fish' | 'swirl'; vx: number; gone: boolean }

/** El río baja solo; tú remas a los lados para no comerte una roca. */
export class CanoaBravaScene extends BaseScene {
  private distance = 0;
  private x = 0;
  private vx = 0;
  private things: Thing[] = [];
  private next = 620;
  private lives = 3;
  private safe = 0;
  private fish = 0;
  private aim: number | null = null;
  private paddle = 0;

  constructor(api: SceneApi) {
    super(api);
    this.x = this.center(0);
  }

  private get speed() {
    return (this.mode('rapidos') ? 340 : 210) + Math.min(this.distance / 90, 230);
  }

  /** El cauce se retuerce más cuanto más abajo. */
  private center(d: number) {
    const wild = Math.min(1, d / 5000);
    return Math.sin(d / 460) * (40 + wild * 34) + Math.sin(d / 190 + 2) * 22 * wild;
  }

  private half(d: number) {
    return 168 - Math.min(46, d / 260) + Math.sin(d / 330) * 14;
  }

  protected pointer({ type, x }: PointerInput) {
    if (type === 'down') this.aim = x;
    else if (type === 'move' && this.aim !== null) this.aim = x;
    else if (type !== 'move') this.aim = null;
  }

  protected action() {}

  private spawn() {
    const d = this.next;
    const half = this.half(d) - 24;
    const roll = this.rng();
    const thing = (kind: Thing['kind'], x: number, r: number, vx = 0) => this.things.push({ d, x: this.center(d) + x, r, kind, vx, gone: false });
    if (roll < 0.2 && d > 2200) thing('log', between(this.rng, -half, half) * 0.6, 40, (this.rng() < 0.5 ? -1 : 1) * between(this.rng, 30, 70));
    else if (roll < 0.34 && d > 3800) thing('swirl', between(this.rng, -half, half) * 0.7, 44);
    else {
      // Siempre queda un paso de al menos dos canoas.
      const gap = between(this.rng, -half + 40, half - 40);
      for (const side of [-1, 1]) {
        const room = side < 0 ? gap - 56 + half : half - gap - 56;
        if (room > 26 && (this.rng() < 0.75 || d < 2000)) {
          const r = between(this.rng, 20, Math.min(36, room * 0.6 + 8));
          thing('rock', gap + side * (56 + r + this.rng() * Math.max(0, room - r * 2)), r);
        }
      }
      if (this.rng() < (this.mode('truchas') ? 0.95 : 0.45)) thing('fish', gap, 16);
    }
    this.next += between(this.rng, 150, 215) + this.speed * 0.12;
  }

  protected step(dt: number) {
    this.distance += this.speed * dt;
    this.safe = Math.max(0, this.safe - dt);
    while (this.next < this.distance + 1500) this.spawn();
    let turn = Number(this.api.isHeld('right')) - Number(this.api.isHeld('left'));
    if (this.aim !== null) turn = clamp((this.aim - this.api.view.width / 2 - this.x) / 34, -1, 1);
    this.vx = damp(this.vx, turn * (270 + this.speed * 0.25), 6, dt);
    this.paddle += dt * (2 + Math.abs(turn) * 9);
    this.x += this.vx * dt;
    const [c, h] = [this.center(this.distance), this.half(this.distance) - 15];
    if (Math.abs(this.x - c) > h) {
      this.x = c + Math.sign(this.x - c) * h;
      this.vx *= -0.5;
      this.hit('La orilla está más cerca de lo que parece.');
    }
    for (const thing of this.things) {
      thing.x += thing.vx * dt;
      if (Math.abs(thing.x - this.center(thing.d)) > this.half(thing.d) - thing.r) thing.vx = -Math.sign(thing.x - this.center(thing.d)) * Math.abs(thing.vx);
      const dy = thing.d - this.distance;
      const dx = thing.x - this.x;
      if (thing.kind === 'swirl') {
        const pull = 1 - Math.hypot(dx, dy) / 120;
        if (pull > 0) this.vx += Math.sign(dx) * pull * 900 * dt;
      }
      if (thing.gone || Math.abs(dy) > 60) continue;
      const near = thing.kind === 'log' ? Math.abs(dx) < 50 && Math.abs(dy) < 32 : Math.hypot(dx, Math.max(0, Math.abs(dy) - 20)) < thing.r * (thing.kind === 'swirl' ? 0.35 : 0.9) + 12;
      if (!near) continue;
      thing.gone = true;
      if (thing.kind === 'fish') {
        this.fish += 1;
        this.api.play('coin', 0.9 + (this.fish % 6) * 0.08);
        const spot = this.spot(thing.d, thing.x);
        this.popups.add(spot.x, spot.y - 20, '+10', PAPER, 28);
      } else this.hit(thing.kind === 'rock' ? 'Mira lejos: las rocas se ven venir.' : 'Los troncos rebotan de orilla a orilla.');
    }
    this.things = this.things.filter((thing) => thing.d > this.distance - 300);
    this.score = (this.mode('truchas') ? 0 : Math.floor(this.distance / METER)) + this.fish * 10;
  }

  private hit(detail: string) {
    if (this.safe > 0) return;
    this.safe = 1.5;
    this.lives -= 1;
    this.shake.add(12);
    this.api.play('hit');
    const spot = this.spot(this.distance, this.x);
    this.particles.burst(spot.x, spot.y, { count: 22, color: [PAPER, '#fff', WATER], speed: 260, size: 7 });
    if (this.lives > 0) return;
    this.end('¡Al agua!', { detail, score: this.score, stats: [{ label: 'Metros', value: String(Math.floor(this.distance / METER)) }, { label: 'Truchas', value: String(this.fish) }] });
  }

  override hud() {
    return [...this.scoreHud(), { label: 'Canoa', value: '●'.repeat(this.lives) || '–', hot: this.lives === 1 }];
  }

  private spot(d: number, x: number) {
    const { width, height, bottom } = this.api.view;
    return { x: width / 2 + x, y: height - bottom - 150 - (d - this.distance) };
  }

  ghost() {
    return [Math.round(this.distance), Math.round(this.x)];
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height }: View) {
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, width, height);
    this.shake.apply(ctx);
    const base = this.spot(this.distance, 0).y;
    const from = Math.floor((this.distance - (height - base) - 40) / 30) * 30;
    const to = this.distance + base + 60;
    const shore = (side: number, grow = 0): Point[] => {
      const points: Point[] = [];
      for (let d = from; d <= to; d += 30) {
        const { x, y } = this.spot(d, this.center(d) + side * (this.half(d) + grow + (((d / 30) * 7) % 5) * 1.6));
        points.push([x, y]);
      }
      return points;
    };
    const [left, right] = [shore(-1), shore(1)];
    poly(ctx, [...shore(-1, 13), ...shore(1, 13).toReversed()], INK);
    poly(ctx, [...left, ...right.toReversed()], WATER);
    // Gubiazos en el agua: siguen la corriente
    for (let i = Math.floor(from / 52); i * 52 < to; i++) for (let k = 0; k < 3; k++) {
      const d = i * 52 + ((i * 31 + k * 17) % 40) + ((this.time * 60) % 52);
      const off = (((i * 53 + k * 97) % 200) / 100 - 1) * (this.half(d) - 26);
      const a = this.spot(d, this.center(d) + off);
      const b = this.spot(d + 34, this.center(d + 34) + off);
      line(ctx, [[a.x, a.y], [b.x, b.y]], k ? 'rgba(234,217,181,.55)' : PAPER, k ? 2.5 : 4);
    }
    // Bosque
    for (let i = Math.ceil(to / 74); i * 74 > from - 80; i--) for (const side of [-1, 1]) for (let k = 0; k < Math.ceil((width / 2 - 120) / 92); k++) {
      const d = i * 74 + k * 23;
      const jitter = (i * 37 + k * 61 + side * 13) % 30;
      const { x, y } = this.spot(d, this.center(d) + side * (this.half(d) + 52 + k * 88 + jitter));
      if (x > -60 && x < width + 60) pine(ctx, x, y, 0.85 + ((i * 7 + k * 5) % 4) * 0.12, (i * 5 + k * 3) % 11 === 0);
    }
    for (const thing of this.things) if (!thing.gone || thing.kind !== 'fish') this.thing(ctx, thing);
    const me = this.spot(this.distance, this.x);
    if (this.lives > 0 && (this.safe <= 0 || Math.sin(this.time * 30) > -0.3)) this.canoe(ctx, me.x, me.y);
    for (const rival of this.api.rivals()) {
      const { x, y } = this.spot(rival.pos[0]!, rival.pos[1]!);
      rivalFace(ctx, rival, x, y, 15);
    }
    this.particles.render(ctx);
    this.popups.render(ctx);
  }

  private thing(ctx: CanvasRenderingContext2D, { d, x: wx, r, kind, vx }: Thing) {
    const { x, y } = this.spot(d, wx);
    if (y < -80) return;
    at(ctx, x, y, () => {
      if (kind === 'rock') {
        ellipse(ctx, 0, r * 0.35, r * 1.35, r * 0.95, null, PAPER, 3);
        poly(ctx, [[-r, r * 0.5], [-r * 0.8, -r * 0.5], [-r * 0.2, -r], [r * 0.6, -r * 0.75], [r, r * 0.1], [r * 0.7, r * 0.8], [-r * 0.5, r * 0.9]], INK);
        poly(ctx, [[-r * 0.7, -r * 0.35], [-r * 0.2, -r * 0.8], [r * 0.45, -r * 0.6], [r * 0.1, -r * 0.1]], '#8c8069');
        for (let i = 0; i < 3; i++) line(ctx, [[r * (0.2 + i * 0.22), -r * 0.2], [r * (0.02 + i * 0.22), r * 0.5]], PAPER, 2);
      } else if (kind === 'log') at(ctx, 0, 0, () => {
        ctx.beginPath();
        ctx.roundRect(-50, -14, 100, 28, 14);
        paint(ctx, '#8a5a30', INK, 5);
        for (const dy of [-5, 3]) line(ctx, [[-34, dy], [28, dy]], INK, 2.5);
        ellipse(ctx, 38, 0, 8, 11, PAPER, INK, 4);
      }, Math.sin(this.time * 2 + d) * 0.12, vx < 0 ? -1 : 1, 1);
      else if (kind === 'swirl') for (let i = 0; i < 3; i++) {
        const a = -this.time * 4 + i * 2.1;
        ctx.beginPath();
        ctx.arc(0, 0, r - i * 13, a, a + 4.4);
        paint(ctx, null, i % 2 ? INK : PAPER, 5);
      } else {
        const hop = Math.abs(Math.sin(this.time * 3 + d)) * 12;
        at(ctx, 0, -hop, () => {
          poly(ctx, [[10, 0], [24, -10], [24, 10]], RED, INK, 3);
          ellipse(ctx, -2, 0, 16, 9, RED, INK, 3);
          circle(ctx, -10, -2, 2.4, PAPER);
          line(ctx, [[-1, -5], [2, 0], [-1, 5]], PAPER, 2);
        }, -0.5);
      }
    });
  }

  private canoe(ctx: CanvasRenderingContext2D, x: number, y: number) {
    for (const s of [-1, 1]) line(ctx, [[x + s * 7, y - 44], [x + s * 26, y - 6], [x + s * 34, y + 40]], PAPER, 3);
    at(ctx, x, y, () => {
      const hull = (w: number, h: number) => {
        ctx.beginPath();
        ctx.moveTo(0, -h);
        ctx.quadraticCurveTo(w, -h * 0.3, w * 0.9, h * 0.35);
        ctx.quadraticCurveTo(w * 0.5, h * 0.9, 0, h);
        ctx.quadraticCurveTo(-w * 0.5, h * 0.9, -w * 0.9, h * 0.35);
        ctx.quadraticCurveTo(-w, -h * 0.3, 0, -h);
      };
      hull(22, 52);
      paint(ctx, RED, INK, 5);
      hull(13, 38);
      paint(ctx, PAPER, INK, 3);
      for (const dy of [-18, 20]) line(ctx, [[-11, dy], [11, dy]], INK, 4);
      const swing = Math.sin(this.paddle) * 0.9;
      line(ctx, [[-30, -8 + swing * 20], [30, -8 - swing * 20]], INK, 5);
      for (const s of [-1, 1]) ellipse(ctx, s * 33, -8 - s * swing * 22, 11, 6, PAPER, INK, 3, -s * swing * 0.6);
      ellipse(ctx, 0, 2, 13, 9, '#2f4a3a', INK, 3);
      circle(ctx, 0, -2, 10, INK);
      ellipse(ctx, 0, -3, 7.5, 7, RED);
      circle(ctx, 0, -5, 3, PAPER);
    }, clamp(this.vx / 700, -0.5, 0.5));
  }
}

function pine(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, red: boolean) {
  at(ctx, x, y, () => {
    line(ctx, [[0, 0], [0, 12]], INK, 7);
    for (let i = 0; i < 3; i++) {
      const [w, top] = [32 - i * 8, -26 - i * 22];
      poly(ctx, [[-w, top + 28], [0, top - 6], [w, top + 28]], red ? RED : INK);
      for (let k = 1; k < 4; k++) line(ctx, [[w * 0.2 * k, top + 6 + k * 5], [w * 0.2 * k - 4, top + 23]], PAPER, 1.8);
    }
  }, 0, s);
}
