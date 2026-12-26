import { circle, clamp, damp, Particles, Popups, rivalFace, Shake, TAU } from '@/game-kit';
import type { PointerInput, Scene, SceneApi, View } from '@/game-kit';
import { BotarinSim, linePower, MAX_LINE, metersOf, MIN_LINE, RADIUS, STARS_FOR_BUBBLE, WORLD_WIDTH } from './sim';

const PINK = '#ff9cc8';
const INK = '#27336b';
const PAPER = '#fdf9ec';
const BLUE = '#2f7de1';
const SUN = '#ffd23e';
const GRID = 28;
const SLOW_MOTION = 0.28;
const MAX_DRAW_TIME = 1.6;

interface Drawing {
  /** Inicio en el mundo; el final sigue al puntero en pantalla. */
  x: number;
  y: number;
  screenX: number;
  screenY: number;
  time: number;
}

export class BotarinScene implements Scene {
  private readonly api: SceneApi;
  private readonly sim: BotarinSim;
  private readonly particles = new Particles(500);
  private readonly popups = new Popups();
  private readonly shake: Shake;
  private drawing: Drawing | null = null;
  private cameraY = -120;
  private squash = 0;
  private endTimer = 0;
  private time = 0;

  constructor(api: SceneApi) {
    this.api = api;
    this.sim = new BotarinSim(api.seed, api.variant === 'erizos');
    this.shake = new Shake(!api.reducedMotion);
  }

  private get offsetX() {
    return (this.api.view.width - WORLD_WIDTH) / 2;
  }

  private toWorld(x: number, y: number) {
    return { x: x - this.offsetX, y: y - this.api.view.height * 0.5 + this.cameraY };
  }

  onPointer({ type, x, y }: PointerInput) {
    if (type === 'down') {
      const start = this.toWorld(x, y);
      this.drawing = { ...start, screenX: x, screenY: y, time: 0 };
    } else if (this.drawing) {
      this.drawing.screenX = x;
      this.drawing.screenY = y;
      if (type === 'up') this.release();
      if (type === 'cancel') this.drawing = null;
    }
  }

  private lineEnd(drawing: Drawing) {
    const end = this.toWorld(drawing.screenX, drawing.screenY);
    const length = Math.hypot(end.x - drawing.x, end.y - drawing.y);
    const k = Math.min(1, MAX_LINE / (length || 1));
    return { x: drawing.x + (end.x - drawing.x) * k, y: drawing.y + (end.y - drawing.y) * k, length: Math.min(length, MAX_LINE) };
  }

  private release() {
    if (!this.drawing) return;
    const end = this.lineEnd(this.drawing);
    if (this.sim.addLine(this.drawing.x, this.drawing.y, end.x, end.y)) this.api.play('tap');
    this.drawing = null;
  }

  update(dt: number) {
    this.time += dt;
    if (this.drawing) {
      this.drawing.time += dt;
      if (this.drawing.time > MAX_DRAW_TIME) this.release();
    }
    const scale = this.drawing && this.lineEnd(this.drawing).length >= MIN_LINE / 2 ? SLOW_MOTION : 1;
    this.sim.update(dt * scale);
    this.readEvents();
    this.particles.update(dt);
    this.popups.update(dt);
    this.shake.update(dt);
    this.squash = Math.max(0, this.squash - dt * 4);
    const s = this.sim.state;
    this.cameraY = damp(this.cameraY, Math.min(s.y, s.peak + 230) - 60, 5, dt);
    if (s.dead) {
      this.endTimer += dt;
      if (this.endTimer > 0.9) this.finish();
    }
  }

  private readEvents() {
    const s = this.sim.state;
    for (const event of this.sim.events.splice(0)) {
      switch (event.type) {
        case 'bounce':
          this.squash = 1;
          this.api.play('bounce', event.power / 800);
          this.particles.burst(event.x, event.y, { count: 14, color: [BLUE, INK], speed: 220 });
          break;
        case 'wall':
          this.api.play('tap', 0.7);
          break;
        case 'star':
          this.api.play('coin', 1 + (s.starCount % STARS_FOR_BUBBLE) * 0.06);
          this.particles.burst(event.x, event.y, { count: 8, color: SUN, speed: 140 });
          break;
        case 'bubble':
          this.api.play('boost');
          this.popups.add(s.x, s.y - 40, '¡Burbuja!', BLUE, 34);
          break;
        case 'pop':
          this.api.play('hit', 1.6);
          this.shake.add(5);
          this.particles.burst(event.x, event.y, { count: 20, color: INK, speed: 240 });
          break;
        case 'dead':
          this.api.play('hit');
          this.shake.add(12);
          this.particles.burst(s.x, s.y, { count: 40, color: event.by === 'ink' ? [INK, PINK] : [PINK, INK], speed: 320, size: 7, life: 0.9, angle: -Math.PI / 2, spread: Math.PI });
          break;
      }
    }
  }

  private finish() {
    const s = this.sim.state;
    const meters = metersOf(s);
    this.api.finish({
      outcome: 'finished',
      headline: s.y + RADIUS > s.ink ? '¡Chof! A la tinta' : '¡Pinchazo!',
      detail: meters < 60 ? 'Dibuja líneas cortas: rebotan mucho más fuerte que las largas.' : undefined,
      score: meters,
      stats: [
        { label: 'Rebotes', value: String(s.bounces) },
        { label: 'Estrellas', value: String(s.starCount) },
      ],
    });
  }

  live() {
    return metersOf(this.sim.state);
  }

  hud() {
    const s = this.sim.state;
    const meters = metersOf(s);
    const goal = this.api.target ?? this.api.best;
    return [
      { label: 'Altura', value: `${meters} m`, hot: goal !== null && meters > goal },
      { label: 'Burbuja', value: `${s.starCount % STARS_FOR_BUBBLE}/${STARS_FOR_BUBBLE}`, hot: s.bubble > 0 },
      ...(goal === null ? [] : [{ label: this.api.target === null ? 'Récord' : 'Reto', value: `${goal} m` }]),
    ];
  }

  ghost() {
    return [Math.round(this.sim.state.x), Math.round(this.sim.state.y)];
  }

  render(ctx: CanvasRenderingContext2D, view: View) {
    const s = this.sim.state;
    this.renderBackdrop(ctx, view);

    ctx.translate(this.offsetX, view.height * 0.5 - this.cameraY);
    this.shake.apply(ctx);
    const top = this.cameraY - view.height * 0.5 - 60;
    const span = view.height + 120;
    // Los márgenes rojos son las paredes.
    ctx.fillStyle = '#f0798b';
    for (const x of [-9, -4, WORLD_WIDTH + 1, WORLD_WIDTH + 6]) ctx.fillRect(x, top, 3, span);

    for (const cloud of s.clouds) this.renderCloud(ctx, cloud.x, cloud.y, cloud.width, cloud.squash);
    for (const star of s.stars) if (!star.taken) this.renderStar(ctx, star.x, star.y);
    for (const urchin of s.urchins) this.renderUrchin(ctx, urchin.x, urchin.y, urchin.r);
    for (const line of s.lines) this.renderLine(ctx, line.x1, line.y1, line.x2, line.y2, clamp(line.life, 0, 1));
    if (this.drawing) {
      const end = this.lineEnd(this.drawing);
      this.renderLine(ctx, this.drawing.x, this.drawing.y, end.x, end.y, end.length >= MIN_LINE ? 0.75 : 0.25);
    }
    for (const rival of this.api.rivals()) rivalFace(ctx, rival, rival.pos[0]!, rival.pos[1]!, 16);
    this.particles.render(ctx);
    if (!s.dead) this.renderHero(ctx);
    this.renderInk(ctx, view);
    this.popups.render(ctx);
  }

  private renderBackdrop(ctx: CanvasRenderingContext2D, view: View) {
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, view.width, view.height);
    ctx.strokeStyle = '#c9dff0';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    for (let x = this.offsetX % GRID; x < view.width; x += GRID) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, view.height);
    }
    for (let y = -(((this.cameraY % GRID) + GRID) % GRID); y < view.height; y += GRID) {
      ctx.moveTo(0, y);
      ctx.lineTo(view.width, y);
    }
    ctx.stroke();
    this.renderDoodles(ctx, view);
  }

  /** Garabatos en los márgenes: cambian según la altura, como si se pasaran páginas. */
  private renderDoodles(ctx: CanvasRenderingContext2D, view: View) {
    ctx.strokeStyle = '#a9b6d8';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const shift = this.cameraY * 0.6;
    const first = Math.floor(shift / 210) - 1;
    for (let i = first; i < first + view.height / 210 + 3; i++) {
      const kind = ((i % 5) + 5) % 5;
      const x = (((i * 73) % 100) + 100) % 100 / 100 * view.width;
      const y = i * 210 - shift;
      ctx.beginPath();
      if (kind === 0) for (let t = 0; t < 19; t += 0.4) ctx.lineTo(x + Math.cos(t) * t * 1.7, y + Math.sin(t) * t * 1.7);
      else if (kind === 1) for (let t = 0; t < 7; t++) ctx.lineTo(x + t * 13, y + (t % 2) * 18);
      else if (kind === 2) {
        ctx.moveTo(x, y);
        ctx.lineTo(x + 62, y - 26);
        ctx.lineTo(x + 28, y + 22);
        ctx.closePath();
        ctx.moveTo(x + 62, y - 26);
        ctx.lineTo(x + 18, y + 9);
      } else if (kind === 3) {
        ctx.arc(x, y, 18, 0, TAU);
        for (let t = 0; t < 8; t++) {
          ctx.moveTo(x + Math.cos((t / 8) * TAU) * 26, y + Math.sin((t / 8) * TAU) * 26);
          ctx.lineTo(x + Math.cos((t / 8) * TAU) * 36, y + Math.sin((t / 8) * TAU) * 36);
        }
      } else {
        for (const [dx, dy] of [[0, 0], [22, 0], [11, -19]] as const) ctx.rect(x + dx, y + dy, 20, 17);
      }
      ctx.stroke();
    }
  }

  private renderCloud(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, squash: number) {
    const drop = squash * 8;
    const base = y + 22 + drop;
    ctx.beginPath();
    ctx.moveTo(x + 10, base);
    ctx.bezierCurveTo(x - 10, base, x - 6, y + drop, x + width * 0.16, y + 2 + drop);
    ctx.bezierCurveTo(x + width * 0.2, y - 20 + drop, x + width * 0.46, y - 20 + drop, x + width * 0.48, y - 5 + drop);
    ctx.bezierCurveTo(x + width * 0.56, y - 26 + drop, x + width * 0.84, y - 20 + drop, x + width * 0.83, y + 1 + drop);
    ctx.bezierCurveTo(x + width + 8, y - 2 + drop, x + width + 9, base, x + width - 10, base);
    ctx.closePath();
    ctx.fillStyle = '#d8ecfb';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  private renderStar(ctx: CanvasRenderingContext2D, x: number, y: number) {
    const tilt = Math.sin(this.time * 3 + x) * 0.18;
    ctx.fillStyle = SUN;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const radius = i % 2 === 0 ? 14 : 6.5;
      const angle = (i / 10) * TAU - Math.PI / 2 + tilt;
      ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  private renderUrchin(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * TAU + this.time * 0.6;
      const tip = r + 5 + (i % 2) * 4;
      ctx.moveTo(x + Math.cos(angle) * r * 0.6, y + Math.sin(angle) * r * 0.6);
      ctx.lineTo(x + Math.cos(angle + 0.12) * tip, y + Math.sin(angle + 0.12) * tip);
    }
    ctx.stroke();
    circle(ctx, x, y, r - 3, INK);
    for (const side of [-1, 1]) {
      circle(ctx, x + side * r * 0.32, y - 2, 5.5, '#fff');
      circle(ctx, x + side * r * 0.24, y - 1, 2.6, INK);
    }
    // Cejas de pocos amigos.
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.6, y - r * 0.5);
    ctx.lineTo(x - r * 0.12, y - r * 0.28);
    ctx.moveTo(x + r * 0.6, y - r * 0.5);
    ctx.lineTo(x + r * 0.12, y - r * 0.28);
    ctx.stroke();
  }

  private renderLine(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, alpha: number) {
    const length = Math.hypot(x2 - x1, y2 - y1) || 1;
    const strong = (linePower(length) - 690) / 330 > 0.55;
    const [nx, ny] = [-(y2 - y1) / length, (x2 - x1) / length];
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Varias pasadas desiguales, como una cera.
    for (const [width, color, wobble] of [[13, strong ? '#f2a900' : BLUE, 1.5], [6, strong ? SUN : '#7fb5f5', 2.5]] as const) {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      const steps = Math.max(2, Math.round(length / 14));
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const off = Math.sin(i * 2.3 + x1) * wobble;
        ctx.lineTo(x1 + (x2 - x1) * t + nx * off, y1 + (y2 - y1) * t + ny * off);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  private renderHero(ctx: CanvasRenderingContext2D) {
    const s = this.sim.state;
    const stretch = clamp(Math.abs(s.vy) / 2600, 0, 0.3) - this.squash * 0.35;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(clamp(s.vx / 1400, -0.35, 0.35));
    ctx.scale(1 - stretch * 0.6, 1 + stretch);
    circle(ctx, 0, 0, RADIUS + 4, INK);
    circle(ctx, 0, 0, RADIUS + 1, PINK);
    ctx.strokeStyle = '#ff7fb8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (const x of [-11, -4, 3, 10]) {
      ctx.moveTo(x - 2, -Math.sqrt(RADIUS ** 2 - x ** 2) + 5);
      ctx.lineTo(x + 2, Math.sqrt(RADIUS ** 2 - x ** 2) - 5);
    }
    ctx.stroke();
    const look = clamp(s.vy / 300, -1, 1) * 3;
    for (const side of [-1, 1]) {
      circle(ctx, side * 8, -2, 8, INK);
      circle(ctx, side * 8, -2, 6, '#fff');
      circle(ctx, side * 8 + clamp(s.vx / 300, -2, 2), -2 + look, 3, INK);
    }
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(0, 11, 5, s.vy > 250 ? 5 : 2.5, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    if (s.bubble > 0) {
      ctx.strokeStyle = BLUE;
      ctx.lineWidth = 4;
      ctx.globalAlpha = s.bubble < 0.35 ? 0.4 : 0.9;
      ctx.beginPath();
      ctx.arc(s.x, s.y, RADIUS + 15 + Math.sin(this.time * 14) * 2, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  private renderInk(ctx: CanvasRenderingContext2D, view: View) {
    const { ink } = this.sim.state;
    const bottom = this.cameraY + view.height * 0.5 + 40;
    if (ink > bottom) return;
    const left = -this.offsetX - 20;
    const right = WORLD_WIDTH + this.offsetX + 20;
    for (const [lift, color, speed] of [[12, '#7f8fd0', 2.2], [0, INK, 3]] as const) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(left, bottom);
      for (let x = left; x <= right + 20; x += 20) ctx.lineTo(x, ink - lift + Math.sin(x * 0.03 + this.time * speed) * 7);
      ctx.lineTo(right + 20, bottom);
      ctx.fill();
    }
  }
}
