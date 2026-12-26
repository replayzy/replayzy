import { text } from './draw';
import { TAU } from './math';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

interface Burst {
  count: number;
  color: string | readonly string[];
  speed?: number;
  size?: number;
  life?: number;
  /** Dirección central y apertura, en radianes. Por defecto, en todas direcciones. */
  angle?: number;
  spread?: number;
}

/** Partículas decorativas. Usan `Math.random` porque no afectan a la partida. */
export class Particles {
  private items: Particle[] = [];
  gravity: number;
  private readonly limit: number;

  constructor(gravity = 0, limit = 260) {
    this.gravity = gravity;
    this.limit = limit;
  }

  burst(x: number, y: number, { count, color, speed = 160, size = 4, life = 0.6, angle = 0, spread = TAU }: Burst) {
    for (let i = 0; i < count && this.items.length < this.limit; i++) {
      const direction = angle + (Math.random() - 0.5) * spread;
      const velocity = speed * (0.3 + Math.random() * 0.7);
      const maxLife = life * (0.6 + Math.random() * 0.4);
      this.items.push({
        x, y,
        vx: Math.cos(direction) * velocity,
        vy: Math.sin(direction) * velocity,
        size: size * (0.5 + Math.random() * 0.5),
        life: maxLife, maxLife,
        color: typeof color === 'string' ? color : (color[Math.floor(Math.random() * color.length)] ?? '#fff'),
      });
    }
  }

  update(dt: number) {
    for (const p of this.items) {
      p.vy += this.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    this.items = this.items.filter((p) => p.life > 0);
  }

  render(ctx: CanvasRenderingContext2D) {
    for (const p of this.items) {
      const t = p.life / p.maxLife;
      ctx.globalAlpha = t;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * t, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

/** Sacudida de cámara que se apaga sola. */
export class Shake {
  private power = 0;
  private readonly enabled: boolean;

  constructor(enabled: boolean) {
    this.enabled = enabled;
  }

  add(power: number) {
    if (this.enabled) this.power = Math.max(this.power, power);
  }

  update(dt: number) {
    this.power = Math.max(0, this.power - this.power * 7 * dt - dt);
  }

  /** Sacudida de este instante, para las cámaras en 3D. */
  offset() {
    return { x: (Math.random() - 0.5) * 2 * this.power, y: (Math.random() - 0.5) * 2 * this.power };
  }

  apply(ctx: CanvasRenderingContext2D) {
    if (this.power > 0.2) ctx.translate((Math.random() - 0.5) * 2 * this.power, (Math.random() - 0.5) * 2 * this.power);
  }
}

/** Textos que suben y se desvanecen ("+3", "¡Racha!"). */
export class Popups {
  private items: { x: number; y: number; label: string; color: string; size: number; life: number }[] = [];

  add(x: number, y: number, label: string, color = '#fff', size = 22) {
    this.items.push({ x, y, label, color, size, life: 1 });
  }

  update(dt: number) {
    for (const item of this.items) {
      item.life -= dt * 1.1;
      item.y -= 50 * dt;
    }
    this.items = this.items.filter((item) => item.life > 0);
  }

  render(ctx: CanvasRenderingContext2D) {
    for (const item of this.items) {
      ctx.globalAlpha = Math.min(1, item.life * 2);
      text(ctx, item.label, item.x, item.y, item.size, item.color);
    }
    ctx.globalAlpha = 1;
  }
}
