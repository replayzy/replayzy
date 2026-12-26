import { at, BaseScene, clamp, damp, ellipse, line, poly, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';

const BLACK = '#17131c';
const STRIPES = ['#e8413c', '#f58a2c', '#f9c632', '#3fa66b', '#2c7fb8'] as const;
const CREAM = '#f7ead2';
/** Largo de un tramo de carretera, en metros, y cuántos se ven. */
const SEGMENT = 5;
const VISIBLE = 78;
const ROAD = 7.2;
const STAGE = 1150;

interface Segment { curve: number; y: number }
interface Car { z: number; x: number; speed: number; color: string; kind: number; passed: boolean }

/** Carretera en perspectiva: adelanta, no te salgas y llega a cada peaje a tiempo. */
export class Autopista84Scene extends BaseScene {
  private readonly road: Segment[] = [];
  private build = { left: 0, curve: 0, hill: 0, y: 0 };
  private z = 0;
  private x = 0;
  private speed = 0;
  private turn = 0;
  private clock = 34;
  private stage = 1;
  private overtakes = 0;
  private cars: Car[] = [];
  private nextCar = 120;
  private sky = 0;
  private aim: number | null = null;
  private bump = 0;

  constructor(api: SceneApi) {
    super(api);
    this.extend(200);
  }

  private extend(until: number) {
    while (this.road.length < until) {
      if (this.build.left <= 0) {
        const wild = Math.min(1, this.road.length / 1200);
        const calm = this.road.length < 40;
        this.build.left = 24 + Math.floor(this.rng() * 40);
        this.build.curve = calm || this.rng() < 0.28 ? 0 : (this.rng() < 0.5 ? -1 : 1) * (0.5 + this.rng() * (0.8 + wild * 0.9));
        this.build.hill = calm ? 0 : (this.rng() - 0.5) * 0.5;
      }
      this.build.left -= 1;
      const last = this.road.at(-1)?.curve ?? 0;
      this.build.y += this.build.hill;
      this.build.y *= 0.985;
      this.road.push({ curve: last + (this.build.curve - last) * 0.08, y: this.build.y });
    }
  }

  private segment(z: number) {
    const i = Math.max(0, Math.floor(z / SEGMENT));
    this.extend(i + 2);
    return this.road[i]!;
  }

  protected pointer({ type, x }: PointerInput) {
    if (type === 'down' || (type === 'move' && this.aim !== null)) this.aim = x / this.api.view.width - 0.5;
    else if (type !== 'move') this.aim = null;
  }

  protected step(dt: number) {
    const top = (this.mode('libre') ? 76 : 62) + Math.min(this.stage, 8) * 2.5;
    const held = Number(this.api.isHeld('right')) - Number(this.api.isHeld('left'));
    const turn = held || (this.aim === null ? 0 : clamp(this.aim * 3.2, -1, 1));
    this.turn = damp(this.turn, turn, 9, dt);
    const off = Math.abs(this.x) > 1.02;
    const goal = this.api.isHeld('brake') ? 22 : off ? 24 : top;
    this.speed = damp(this.speed, goal, goal < this.speed ? 2.2 : 0.75, dt);
    const { curve } = this.segment(this.z);
    this.x += this.turn * dt * (0.55 + this.speed / 58);
    this.x -= curve * dt * (this.speed / 62) ** 2 * 0.74;
    this.x = clamp(this.x, -1.7, 1.7);
    this.sky += curve * this.speed * dt * 0.28;
    this.z += this.speed * dt;
    this.bump = Math.max(0, this.bump - dt);
    if (off && Math.floor(this.time * 14) % 2 === 0) this.shake.add(1.2);
    this.traffic(dt);
    this.clock -= dt;
    this.score = Math.floor(this.z) + this.overtakes * (this.mode('hora-punta') ? 100 : 50);
    if (this.z > this.stage * STAGE) {
      this.stage += 1;
      const extra = Math.max(17.5, 24 - this.stage * 0.8);
      this.clock += extra;
      this.api.play('lap');
      this.popups.add(this.api.view.width / 2, this.api.view.height * 0.36, `¡Peaje! +${extra.toFixed(0)} s`, STRIPES[2], 46);
    }
    if (this.clock <= 0) {
      this.clock = 0;
      this.end('Se acabó la cinta', {
        score: this.score, detail: this.stage === 1 ? 'Levanta el dedo en las rectas y métete en las curvas por dentro.' : undefined,
        stats: [{ label: 'Peajes', value: String(this.stage - 1) }, { label: 'Adelantamientos', value: String(this.overtakes) }],
      });
    }
  }

  private traffic(dt: number) {
    if (!this.mode('libre') && this.z + 360 > this.nextCar) {
      const lane = Math.floor(this.rng() * 3) - 1;
      this.cars.push({ z: this.nextCar + 40, x: lane * 0.62, speed: 24 + this.rng() * 16, color: STRIPES[Math.floor(this.rng() * 5)]!, kind: Math.floor(this.rng() * 3), passed: false });
      this.nextCar += (70 + this.rng() * 90 - Math.min(this.stage * 5, 35)) * (this.mode('hora-punta') ? 0.5 : 1);
    }
    for (const car of this.cars) {
      car.z += car.speed * dt;
      const ahead = car.z - this.z;
      if (Math.abs(ahead - 4) < 4 && Math.abs(car.x - this.x) < 0.36 && this.bump <= 0) {
        this.bump = 0.9;
        this.speed = Math.min(this.speed, car.speed * 0.55);
        this.x += Math.sign(this.x - car.x || 1) * 0.16;
        this.shake.add(16);
        this.api.play('hit');
      } else if (!car.passed && ahead < 0) {
        car.passed = true;
        this.overtakes += 1;
        const close = Math.abs(car.x - this.x) < 0.62;
        if (close) {
          this.overtakes += 1;
          this.popups.add(this.api.view.width / 2, this.api.view.height * 0.5, '¡Por los pelos!', CREAM, 30);
        }
        this.api.play('catch', close ? 1.3 : 0.9);
      }
    }
    this.cars = this.cars.filter((car) => car.z > this.z - 30);
  }

  override hud() {
    const goal = this.api.target ?? this.api.best;
    return [
      { label: 'Tiempo', value: this.clock.toFixed(1).replace('.', ','), hot: this.clock < 6 },
      { label: 'Puntos', value: String(this.score), hot: goal !== null && this.score > goal },
      { label: 'km/h', value: String(Math.round(this.speed * 3.1)) },
    ];
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { width, height } = view;
    const horizon = height * 0.42;
    this.backdrop(ctx, view, horizon);
    ctx.save();
    this.shake.apply(ctx);
    const base = Math.floor(this.z / SEGMENT);
    const part = (this.z / SEGMENT) % 1;
    this.extend(base + VISIBLE + 2);
    const depth = Math.max(width, height * 0.9) * 0.62;
    const eye = this.road[base]!.y + (this.road[base + 1]!.y - this.road[base]!.y) * part + 2.6;
    // Proyección de cada tramo, acumulando la curva
    const points: { x: number; y: number; w: number; s: number }[] = [];
    let [bend, dx] = [0, -this.road[base]!.curve * part];
    for (let i = 0; i <= VISIBLE; i++) {
      const segment = this.road[base + i]!;
      const s = depth / Math.max(1.2, (i - part) * SEGMENT + 4.5);
      points.push({ x: width / 2 + (bend * 0.2 - this.x * ROAD) * s, y: horizon + (eye - segment.y) * s, w: ROAD * s, s });
      bend += dx;
      dx += segment.curve;
    }
    let clip = height + 60;
    const strips: { i: number; clip: number }[] = [];
    for (let i = 0; i < VISIBLE; i++) {
      const [a, b] = [points[i]!, points[i + 1]!];
      strips.push({ i, clip });
      if (b.y >= clip) continue;
      const alt = Math.floor((base + i) / 3) % 2 === 0;
      ctx.fillStyle = alt ? '#d98a4c' : '#cf7d42';
      ctx.fillRect(-40, b.y, width + 80, Math.min(clip, a.y) - b.y + 1);
      const band = (from: number, to: number, color: string) => poly(ctx, [[a.x + a.w * from, a.y], [a.x + a.w * to, a.y], [b.x + b.w * to, b.y], [b.x + b.w * from, b.y]], color);
      band(-1.12, 1.12, alt ? CREAM : STRIPES[0]);
      band(-1, 1, alt ? '#4a4152' : '#443c4c');
      if (alt) for (const l of [-0.33, 0.33]) band(l - 0.012, l + 0.012, CREAM);
      if ((base + i) % Math.round(STAGE / SEGMENT) < 2 && base + i > 20) band(-1, 1, STRIPES[2]);
      clip = b.y;
    }
    for (let i = VISIBLE - 1; i > 0; i--) {
      const p = points[i]!;
      ctx.save();
      ctx.beginPath();
      ctx.rect(-40, -200, width + 80, strips[i]!.clip + 200);
      ctx.clip();
      const n = base + i;
      if (n % 7 === 0) for (const side of [-1, 1]) this.roadside(ctx, p.x + side * p.w * (1.45 + ((n * 13) % 5) * 0.16), p.y, p.s, n + side, side);
      if (n % Math.round(STAGE / SEGMENT) === 0 && n > 20) this.toll(ctx, p.x, p.y, p.w);
      for (const car of this.cars) if (Math.floor(car.z / SEGMENT) === n) drawCar(ctx, p.x + car.x * p.w, p.y, p.s * 0.036, car.color, car.kind, 0);
      ctx.restore();
    }
    const y = height - Math.max(26, view.bottom * 0.75);
    const shiver = Math.sin(this.time * 50) * (Math.abs(this.x) > 1 ? 2.5 : 0.6) * Math.min(1, this.speed / 30);
    drawCar(ctx, width / 2 + this.turn * 24, y + shiver, Math.min(1.5, width / 520), '#f7ead2', 3, this.turn);
    ctx.restore();
    this.popups.render(ctx);
    this.tape(ctx, width, height);
  }

  private backdrop(ctx: CanvasRenderingContext2D, { width, height }: View, horizon: number) {
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#2b2140');
    sky.addColorStop(0.55, '#a3425a');
    sky.addColorStop(1, '#f8a45a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    const sun = (((width / 2 - this.sky * 0.6) % (width * 2)) + width * 2) % (width * 2);
    const r = Math.min(width, height) * 0.2;
    // Sol a rayas, con las cinco bandas de la caja
    ['#f9c632', '#f9b233', '#f58a2c', '#ef6a34', '#e8413c'].forEach((color, i) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(sun, horizon - r * 0.3, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = color;
      ctx.fillRect(0, horizon - r * 1.3 + i * r * 0.28, width, r * 0.25);
      ctx.restore();
    });
    for (const [k, tone, amp] of [[0.35, '#7a3350', 70], [0.7, '#5a2843', 44]] as const) {
      ctx.beginPath();
      ctx.moveTo(-10, horizon + 40);
      for (let x = -10; x <= width + 20; x += 20) {
        const u = (x + this.sky * k * 3) / 130;
        ctx.lineTo(x, horizon + 4 - Math.max(0, Math.round((Math.sin(u) + Math.sin(u * 0.47 + 2)) * 2.2) / 2.2) * amp * 0.5);
      }
      ctx.lineTo(width + 20, horizon + 40);
      ctx.fillStyle = tone;
      ctx.fill();
    }
    ctx.fillStyle = '#d98a4c';
    ctx.fillRect(0, horizon + 2, width, height);
  }

  private roadside(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, seed: number, side: number) {
    at(ctx, x, y, () => {
      const kind = Math.abs(seed * 7) % 5;
      if (kind < 2) {
        // Palmera
        line(ctx, [[0, 0], [side * -4, -60], [side * -14, -120]], '#5a2f2a', 9);
        for (let i = 0; i < 6; i++) {
          const a = -2.9 + i * 0.52;
          line(ctx, [[side * -14, -120], [side * -14 + Math.cos(a) * 34, -122 + Math.sin(a) * 22], [side * -14 + Math.cos(a) * 58, -106 + Math.sin(a) * 20]], '#1f5a4a', 9);
        }
      } else if (kind < 4) {
        line(ctx, [[0, 0], [0, -70]], '#2f6b4a', 19);
        line(ctx, [[0, -26], [-24, -26], [-24, -50]], '#2f6b4a', 13);
        line(ctx, [[0, -38], [24, -38], [24, -60]], '#2f6b4a', 13);
      } else {
        for (const dx of [-38, 38]) line(ctx, [[dx, 0], [dx, -50]], BLACK, 7);
        roundRect(ctx, -70, -118, 140, 72, 4, BLACK);
        STRIPES.forEach((color, i) => {
          ctx.fillStyle = color;
          ctx.fillRect(-64, -112 + i * 12, 128, 12);
        });
        poly(ctx, side < 0 ? [[-24, -100], [26, -82], [-24, -64]] : [[24, -100], [-26, -82], [24, -64]], CREAM);
      }
    }, 0, s * 0.055);
  }

  private toll(ctx: CanvasRenderingContext2D, x: number, y: number, w: number) {
    const h = w * 0.95;
    for (const s of [-1, 1]) {
      ctx.fillStyle = BLACK;
      ctx.fillRect(x + s * w * 1.15 - w * 0.05, y - h, w * 0.1, h);
    }
    STRIPES.forEach((color, i) => {
      ctx.fillStyle = color;
      ctx.fillRect(x - w * 1.2, y - h + i * w * 0.055, w * 2.4, w * 0.058);
    });
    text(ctx, 'PEAJE', x, y - h + w * 0.14, w * 0.2, BLACK);
  }

  /** Líneas de cinta gastada. */
  private tape(ctx: CanvasRenderingContext2D, width: number, height: number) {
    ctx.fillStyle = 'rgba(23,19,28,.07)';
    for (let y = 0; y < height; y += 5) ctx.fillRect(0, y, width, 2);
    if (this.api.reducedMotion) return;
    const y = (this.time * 90) % (height * 2.4);
    ctx.fillStyle = 'rgba(247,234,210,.09)';
    ctx.fillRect(0, y, width, 22);
    if (this.bump > 0.5) for (let i = 0; i < 5; i++) {
      ctx.fillStyle = `${STRIPES[i]!}88`;
      ctx.fillRect(0, (this.time * 900 + i * 97) % height, width, 7);
    }
  }
}

function drawCar(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string, kind: number, turn: number) {
  at(ctx, x, y, () => {
    ellipse(ctx, 0, 0, 62, 9, 'rgba(23,19,28,.4)');
    for (const side of [-1, 1]) roundRect(ctx, side * 42 - 13, -24, 26, 26, 5, BLACK);
    const tall = kind === 1 ? 40 : kind === 2 ? 16 : 24;
    const lean = turn * 7;
    poly(ctx, [[-44, -40], [-34 + lean, -44 - tall], [34 + lean, -44 - tall], [44, -40]], BLACK);
    poly(ctx, [[-36, -42], [-29 + lean, -40 - tall], [29 + lean, -40 - tall], [36, -42]], '#8fc3cf');
    roundRect(ctx, -57, -44, 114, 32, 7, BLACK);
    roundRect(ctx, -54, -41, 108, 26, 5, color);
    if (kind === 3) STRIPES.forEach((stripe, i) => {
      ctx.fillStyle = stripe;
      ctx.fillRect(-22 + i * 9, -41, 9, 11);
    });
    for (const side of [-1, 1]) roundRect(ctx, side * 40 - 11, -33, 22, 9, 2, '#e8413c');
    roundRect(ctx, -15, -29, 30, 11, 2, CREAM);
    ctx.fillStyle = BLACK;
    ctx.fillRect(-56, -15, 112, 5);
    if (kind === 3) roundRect(ctx, -50, -56, 100, 7, 3, BLACK);
  }, 0, s);
}
