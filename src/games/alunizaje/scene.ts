import { at, BaseScene, clamp, createRng, line, rivalFace, TAU, text } from '@/game-kit';
import type { Point, PointerInput, SceneApi, View } from '@/game-kit';
import { LEVELS } from './levels';

const BLACK = '#04140a';
const GREEN = '#5dff8f';
const DIM = '#1f7a42';
const WORLD = 1100;
/** Lo más rápido que se puede tocar suelo, en unidades por segundo. */
export const SOFT = { vy: 46, vx: 30, tilt: 0.28 };

/** Módulo lunar en un monitor de fósforo: poco combustible y mucha inercia. */
export class AlunizajeScene extends BaseScene {
  private readonly level;
  private readonly ground: Point[] = [];
  private readonly pad: { x: number; y: number; w: number };
  private x = 200;
  private y = -470;
  private vx = 34;
  private vy = 12;
  private tilt = 0;
  private fuel: number;
  private thrust = 0;
  private aim: { x: number; on: boolean } = { x: 0, on: false };
  private debris: { x: number; y: number; vx: number; vy: number; a: number; spin: number; len: number }[] = [];
  private landed = false;
  private hum = 0;

  constructor(api: SceneApi) {
    super(api);
    this.level = LEVELS.find((item) => item.id === api.level) ?? LEVELS[0];
    this.fuel = this.level.fuel;
    const rng = createRng(this.level.seed);
    const padX = 520 + rng() * 360;
    this.pad = { x: padX, y: -40 - rng() * 60, w: this.level.pad };
    for (let x = -600; x <= WORLD + 600; x += 38) {
      const u = x / 130 + this.level.seed;
      const base = -70 - (Math.sin(u) + Math.sin(u * 2.7) * 0.5 + Math.sin(u * 0.6) * 0.9) * 74 * this.level.rough - rng() * 22;
      const near = Math.abs(x - padX) - this.pad.w / 2 - 10;
      if (near < 0) continue;
      this.ground.push([x, near < 60 ? base + (this.pad.y - base) * (1 - near / 60) : base]);
    }
    const left = this.ground.findIndex(([x]) => x > padX);
    this.ground.splice(left, 0, [padX - this.pad.w / 2, this.pad.y], [padX + this.pad.w / 2, this.pad.y]);
  }

  /** Mantener pulsado enciende el motor y la nave se inclina hacia el dedo. */
  protected pointer({ type, x }: PointerInput) {
    if (type === 'down') this.aim = { x, on: true };
    else if (type === 'move') this.aim.x = x;
    else this.aim.on = false;
  }

  protected action() {}

  private height(x: number) {
    const i = this.ground.findIndex(([gx]) => gx >= x);
    if (i <= 0) return this.ground[0]![1];
    const [[ax, ay], [bx, by]] = [this.ground[i - 1]!, this.ground[i]!];
    return ay + ((by - ay) * (x - ax)) / (bx - ax || 1);
  }

  protected step(dt: number) {
    const { gravity, wind } = this.level;
    let turn = Number(this.api.isHeld('right')) - Number(this.api.isHeld('left'));
    let burn = this.api.isHeld('up');
    if (this.aim.on) {
      burn = true;
      const goal = clamp((this.aim.x / this.api.view.width - 0.5) * 1.7, -0.6, 0.6);
      turn = clamp((goal - this.tilt) * 8, -1, 1);
    }
    this.tilt = clamp(this.tilt + turn * 1.9 * dt, -1.2, 1.2);
    // Sin tocar los mandos, la nave se endereza despacio.
    if (turn === 0) this.tilt -= Math.sign(this.tilt) * Math.min(Math.abs(this.tilt), 0.5 * dt);
    const on = burn && this.fuel > 0;
    this.thrust = on ? Math.min(1, this.thrust + dt * 8) : Math.max(0, this.thrust - dt * 10);
    if (on) {
      this.fuel = Math.max(0, this.fuel - 9.5 * dt);
      this.vx += Math.sin(this.tilt) * 132 * dt;
      this.vy -= Math.cos(this.tilt) * 132 * dt;
      this.hum -= dt;
      if (this.hum <= 0) {
        this.api.play('tap', 0.35);
        this.hum = 0.09;
      }
    }
    this.vy += gravity * dt;
    this.vx += wind * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.x < 0 || this.x > WORLD) {
      this.x = clamp(this.x, 0, WORLD);
      this.vx *= -0.3;
    }
    if (this.y < -640) {
      this.y = -640;
      this.vy = Math.max(0, this.vy);
    }
    const foot = Math.max(this.y + 16 - this.height(this.x - 14), this.y + 16 - this.height(this.x + 14));
    if (foot >= 0) this.touch();
  }

  private touch() {
    const onPad = Math.abs(this.x - this.pad.x) < this.pad.w / 2 - 6;
    const soft = this.vy <= SOFT.vy && Math.abs(this.vx) <= SOFT.vx && Math.abs(this.tilt) <= SOFT.tilt;
    const left = Math.round(this.fuel);
    if (onPad && soft) {
      this.landed = true;
      this.y = this.pad.y - 16;
      this.tilt = 0;
      this.thrust = 0;
      this.api.play('lap');
      const share = this.fuel / this.level.fuel;
      this.end('El Águila ha aterrizado', { delay: 1.6, outcome: 'won', stars: share > 0.38 ? 3 : share > 0.18 ? 2 : 1, stats: [{ label: 'Combustible', value: `${left} %` }, { label: 'Velocidad', value: (this.vy / 10).toFixed(1).replace('.', ',') }] });
      this.vx = this.vy = 0;
      return;
    }
    this.api.play('hit');
    this.shake.add(16);
    this.debris = Array.from({ length: 12 }, () => ({ x: this.x, y: this.y, vx: this.vx * 0.4 + (this.rng() - 0.5) * 200, vy: -40 - this.rng() * 130, a: this.rng() * TAU, spin: (this.rng() - 0.5) * 9, len: 6 + this.rng() * 14 }));
    this.thrust = 0;
    this.end('Contacto… demasiado contacto', { delay: 1.5, outcome: 'lost', stars: 0, detail: !onPad ? 'Hay que posarse en la plataforma que parpadea.' : this.vy > SOFT.vy ? 'Frena antes: enciende el motor a media altura.' : 'Endereza la nave antes de tocar el suelo.' });
  }

  override update(dt: number) {
    super.update(dt);
    for (const bit of this.debris) {
      bit.vy += 90 * dt;
      bit.x += bit.vx * dt;
      bit.y += bit.vy * dt;
      bit.a += bit.spin * dt;
      const floor = this.height(bit.x);
      if (bit.y > floor) {
        bit.y = floor;
        bit.vy *= -0.4;
        bit.vx *= 0.7;
      }
    }
  }

  override hud() {
    const high = Math.max(0, Math.round((this.height(this.x) - this.y - 16) / 4));
    return [{ label: 'Combustible', value: `${Math.round(this.fuel)} %`, hot: this.fuel < 25 }, { label: 'Altura', value: String(high) }, { label: 'Caída', value: (Math.max(0, this.vy) / 10).toFixed(1).replace('.', ','), hot: this.vy > SOFT.vy }];
  }

  ghost() {
    return [Math.round(this.x), Math.round(this.y)];
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height, top, bottom }: View) {
    ctx.fillStyle = BLACK;
    ctx.fillRect(0, 0, width, height);
    const room = height - top - bottom;
    // Se acerca al bajar, como la cámara del juego original de los salones
    const near = clamp(1 - (this.height(this.x) - this.y) / 420, 0, 1);
    const base = Math.min(room / 640, 1.1);
    const zoom = base * (1 + near * 0.7);
    const cx = clamp(this.x, width / 2 / zoom - 250, WORLD + 250 - width / 2 / zoom);
    const cy = clamp(this.y + 60 / zoom, -640 + room / 2 / zoom, 60 - room / 2 / zoom);
    ctx.save();
    this.shake.apply(ctx);
    ctx.translate(width / 2, top + room / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-cx, -cy);
    const w = 2.2 / zoom ** 0.6;
    ctx.fillStyle = DIM;
    for (let i = 0; i < 110; i++) ctx.fillRect(((i * 397) % 2100) - 500, -900 + ((i * 211) % 760), 2.4, 2.4);
    // La Tierra al fondo
    ctx.beginPath();
    ctx.arc(860, -560, 46, 0, TAU);
    for (const k of [-0.5, 0, 0.5]) {
      ctx.moveTo(860 + Math.cos(Math.asin(k)) * 46, -560 + k * 46);
      ctx.ellipse(860, -560 + k * 46, Math.cos(Math.asin(k)) * 46, 7, 0, 0, Math.PI);
    }
    ctx.strokeStyle = DIM;
    ctx.lineWidth = w;
    ctx.stroke();
    // Dos pasadas dan el brillo del fósforo
    const glowing = (draw: (color: string, size: number) => void) => {
      ctx.globalAlpha = 0.22;
      draw(GREEN, w * 4);
      ctx.globalAlpha = 1;
      draw(GREEN, w);
    };
    ctx.beginPath();
    for (const [x, y] of this.ground) ctx.lineTo(x, y);
    ctx.lineTo(WORLD + 600, 500);
    ctx.lineTo(-600, 500);
    ctx.fillStyle = '#062412';
    ctx.fill();
    glowing((color, size) => line(ctx, this.ground, color, size));
    const { pad } = this;
    if (Math.sin(this.time * 7) > -0.3 || this.over) glowing((color, size) => line(ctx, [[pad.x - pad.w / 2, pad.y], [pad.x + pad.w / 2, pad.y]], color, size * 2.6));
    for (const s of [-1, 1]) glowing((color, size) => line(ctx, [[pad.x + (s * pad.w) / 2, pad.y], [pad.x + (s * pad.w) / 2, pad.y - 20], [pad.x + s * (pad.w / 2 - 12), pad.y - 15], [pad.x + (s * pad.w) / 2, pad.y - 10]], color, size));
    if (this.level.wind !== 0) for (let i = 0; i < 9; i++) {
      const x = ((i * 190 + this.time * this.level.wind * 26) % 1500 + 1500) % 1500 - 200;
      line(ctx, [[x, -600 + ((i * 97) % 380)], [x + 46, -600 + ((i * 97) % 380)]], DIM, w);
    }
    for (const bit of this.debris) line(ctx, [[bit.x - Math.cos(bit.a) * bit.len, bit.y - Math.sin(bit.a) * bit.len], [bit.x + Math.cos(bit.a) * bit.len, bit.y + Math.sin(bit.a) * bit.len]], GREEN, w * 1.4);
    for (const rival of this.api.rivals()) rivalFace(ctx, rival, rival.pos[0]!, rival.pos[1]!, 15);
    if (this.debris.length === 0) at(ctx, this.x, this.y, () => glowing((color, size) => this.ship(ctx, color, size)), this.tilt);
    ctx.restore();
    // Si la plataforma queda fuera de la pantalla, una flecha dice hacia dónde
    const px = width / 2 + (pad.x - cx) * zoom;
    if ((px < 20 || px > width - 20) && !this.over) {
      const s = px < 0 ? -1 : 1;
      const x = s < 0 ? 26 : width - 26;
      const y = top + room * 0.62;
      const push = Math.sin(this.time * 6) * 5 * s;
      line(ctx, [[x - 12 * s + push, y - 16], [x + 6 * s + push, y], [x - 12 * s + push, y + 16]], GREEN, 4);
      text(ctx, 'BASE', x - 34 * s, y + 38, 24, GREEN);
    }
    if (this.landed) text(ctx, '> CONTACTO OK_', width / 2, top + 40, 40, GREEN);
    // Barrido y curvatura del tubo
    ctx.fillStyle = 'rgba(0,0,0,.2)';
    for (let y = 0; y < height; y += 4) ctx.fillRect(0, y, width, 1.6);
    const shade = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.42, width / 2, height / 2, Math.max(width, height) * 0.7);
    shade.addColorStop(0, 'rgba(0,0,0,0)');
    shade.addColorStop(1, 'rgba(0,0,0,.55)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);
  }

  private ship(ctx: CanvasRenderingContext2D, color: string, size: number) {
    line(ctx, [[-10, -6], [-13, -14], [-7, -23], [7, -23], [13, -14], [10, -6], [-10, -6]], color, size);
    line(ctx, [[-14, -6], [14, -6], [14, 4], [-14, 4], [-14, -6]], color, size);
    line(ctx, [[-5, -19], [5, -19], [3, -12], [-3, -12], [-5, -19]], color, size);
    for (const s of [-1, 1]) {
      line(ctx, [[s * 12, 4], [s * 19, 16]], color, size);
      line(ctx, [[s * 14, 16], [s * 24, 16]], color, size);
    }
    line(ctx, [[-5, 4], [-7, 10], [7, 10], [5, 4]], color, size);
    if (this.thrust > 0.05) line(ctx, [[-5, 11], [0, 11 + this.thrust * (18 + Math.sin(this.time * 70) * 8)], [5, 11]], color, size);
  }
}
