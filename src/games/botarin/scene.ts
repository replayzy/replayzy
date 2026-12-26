import { circle, clamp, damp, glow, Particles, Popups, roundRect, Shake, TAU } from '@/game-kit';
import type { PointerInput, Scene, SceneApi, View } from '@/game-kit';
import { BotarinSim, linePower, MAX_LINE, metersOf, MIN_LINE, RADIUS, STARS_FOR_BUBBLE, WORLD_WIDTH } from './sim';

const PINK = '#ff7ac6';
const INK = '#3b1466';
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
    this.sim = new BotarinSim(api.seed);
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
          this.particles.burst(event.x, event.y, { count: 14, color: ['#1ad4f5', '#fff'], speed: 220 });
          break;
        case 'wall':
          this.api.play('tap', 0.7);
          break;
        case 'star':
          this.api.play('coin', 1 + (s.starCount % STARS_FOR_BUBBLE) * 0.06);
          this.particles.burst(event.x, event.y, { count: 8, color: '#ffe08a', speed: 140 });
          break;
        case 'bubble':
          this.api.play('boost');
          this.popups.add(s.x, s.y - 40, '¡Burbuja!', '#8fe9ff', 28);
          break;
        case 'pop':
          this.api.play('hit', 1.6);
          this.shake.add(5);
          this.particles.burst(event.x, event.y, { count: 20, color: '#a06bff', speed: 240 });
          break;
        case 'dead':
          this.api.play('hit');
          this.shake.add(12);
          this.particles.burst(s.x, s.y, { count: 40, color: event.by === 'ink' ? ['#7b3fd1', PINK] : [PINK, '#fff'], speed: 320, size: 7, life: 0.9, angle: -Math.PI / 2, spread: Math.PI });
          break;
      }
    }
  }

  private finish() {
    const s = this.sim.state;
    const meters = metersOf(s);
    this.api.finish({
      outcome: 'finished',
      headline: s.y + RADIUS > s.ink ? 'Al fondo de la tinta' : '¡Pinchazo!',
      detail: meters < 60 ? 'Dibuja líneas cortas: rebotan mucho más fuerte que las largas.' : undefined,
      score: meters,
      stats: [
        { label: 'Rebotes', value: String(s.bounces) },
        { label: 'Estrellas', value: String(s.starCount) },
      ],
    });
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

  render(ctx: CanvasRenderingContext2D, view: View) {
    const s = this.sim.state;
    const height = clamp(metersOf(s) / 700, 0, 1);
    const sky = ctx.createLinearGradient(0, 0, 0, view.height);
    sky.addColorStop(0, `hsl(${250 - height * 60} 60% ${16 - height * 6}%)`);
    sky.addColorStop(1, `hsl(${300 - height * 60} 50% ${26 - height * 10}%)`);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, view.width, view.height);
    this.renderBackdrop(ctx, view);

    ctx.translate(this.offsetX, view.height * 0.5 - this.cameraY);
    this.shake.apply(ctx);
    const top = this.cameraY - view.height * 0.5 - 60;
    const span = view.height + 120;
    ctx.fillStyle = 'rgba(255,255,255,.07)';
    ctx.fillRect(-8, top, 8, span);
    ctx.fillRect(WORLD_WIDTH, top, 8, span);

    for (const cloud of s.clouds) this.renderCloud(ctx, cloud.x, cloud.y, cloud.width, cloud.squash);
    for (const star of s.stars) if (!star.taken) this.renderStar(ctx, star.x, star.y);
    for (const urchin of s.urchins) this.renderUrchin(ctx, urchin.x, urchin.y, urchin.r);
    for (const line of s.lines) this.renderLine(ctx, line.x1, line.y1, line.x2, line.y2, clamp(line.life, 0, 1));
    if (this.drawing) {
      const end = this.lineEnd(this.drawing);
      this.renderLine(ctx, this.drawing.x, this.drawing.y, end.x, end.y, end.length >= MIN_LINE ? 0.75 : 0.25);
    }
    this.particles.render(ctx);
    if (!s.dead) this.renderHero(ctx);
    this.renderInk(ctx, view);
    this.popups.render(ctx);
  }

  private renderBackdrop(ctx: CanvasRenderingContext2D, view: View) {
    // Burbujas lejanas con paralaje: dan sensación de altura.
    for (let i = 0; i < 16; i++) {
      const x = ((i * 137) % 100) / 100 * view.width;
      const y = ((i * 211 - this.cameraY * (0.15 + (i % 4) * 0.06)) % (view.height + 160) + view.height + 160) % (view.height + 160) - 80;
      ctx.globalAlpha = 0.07;
      circle(ctx, x, y, 22 + (i % 5) * 14, '#fff');
    }
    ctx.globalAlpha = 1;
  }

  private renderCloud(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, squash: number) {
    const drop = squash * 8;
    roundRect(ctx, x, y + drop, width, 22 - drop * 0.5, 11, '#f3ecff');
    circle(ctx, x + width * 0.32, y + 4 + drop, 17, '#f3ecff');
    circle(ctx, x + width * 0.62, y + 2 + drop, 21, '#f3ecff');
    roundRect(ctx, x + 6, y + 14 + drop, width - 12, 7, 4, '#cdbdf0');
  }

  private renderStar(ctx: CanvasRenderingContext2D, x: number, y: number) {
    const size = 11 + Math.sin(this.time * 4 + x) * 1.2;
    glow(ctx, x, y, 24, '#ffe08a', 0.6);
    ctx.fillStyle = '#ffd35c';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const radius = i % 2 === 0 ? size : size * 0.5;
      const angle = (i / 10) * TAU - Math.PI / 2;
      ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
    }
    ctx.fill();
  }

  private renderUrchin(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
    ctx.fillStyle = '#1f1030';
    ctx.strokeStyle = '#a06bff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i < 24; i++) {
      const radius = i % 2 === 0 ? r + 5 : r - 5;
      const angle = (i / 24) * TAU + this.time * 0.6;
      ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    circle(ctx, x - r * 0.3, y - 2, 4, '#ff3b5c');
    circle(ctx, x + r * 0.3, y - 2, 4, '#ff3b5c');
  }

  private renderLine(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, alpha: number) {
    const power = (linePower(Math.hypot(x2 - x1, y2 - y1)) - 690) / 330;
    ctx.lineCap = 'round';
    for (const [width, color, opacity] of [[18, '#1ad4f5', 0.22], [9, power > 0.55 ? '#ffe08a' : '#1ad4f5', 1], [3, '#fff', 0.9]] as const) {
      ctx.globalAlpha = alpha * opacity;
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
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
    circle(ctx, 0, 0, RADIUS + 2, PINK);
    circle(ctx, -6, -8, 6, 'rgba(255,255,255,.45)');
    const look = clamp(s.vy / 300, -1, 1) * 3;
    for (const side of [-1, 1]) {
      circle(ctx, side * 7.5, -1, 6, '#fff');
      circle(ctx, side * 7.5 + clamp(s.vx / 300, -2, 2), -1 + look, 3, '#2a0f33');
    }
    ctx.fillStyle = '#2a0f33';
    ctx.beginPath();
    ctx.ellipse(0, 10, 4.5, s.vy > 250 ? 5 : 2.5, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    if (s.bubble > 0) {
      ctx.strokeStyle = '#8fe9ff';
      ctx.lineWidth = 3;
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
    for (const [lift, color, speed] of [[10, '#7b3fd1', 2.2], [0, INK, 3]] as const) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(left, bottom);
      for (let x = left; x <= right + 20; x += 20) ctx.lineTo(x, ink - lift + Math.sin(x * 0.03 + this.time * speed) * 7);
      ctx.lineTo(right + 20, bottom);
      ctx.fill();
    }
  }
}
