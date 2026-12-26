import { at, BaseScene, between, circle, ellipse, line, paint, pick, poly, roundRect, TAU } from '@/game-kit';
import type { PointerInput, View } from '@/game-kit';

const INDIGO = '#1d3557';
const RED = '#cf3f2e';
const RICE = '#fffaf0';
const PAPER = '#f1dfba';
const KINDS = ['salmon', 'cucumber', 'egg', 'shrimp', 'roll', 'avocado'] as const;
type Kind = (typeof KINDS)[number] | 'puffer';

interface Item { kind: Kind; x: number; y: number; vx: number; vy: number; r: number; angle: number; spin: number; half: 0 | -1 | 1 }

const JUICE: Record<Kind, string> = {
  salmon: '#f2845c', cucumber: '#79a84b', egg: '#f3c04b', shrimp: '#ef9a7a', roll: INDIGO, avocado: '#a9bf5a', puffer: RED,
};

/** Corta los ingredientes en el aire. El pez globo, ni tocarlo. */
export class CortaRolloScene extends BaseScene {
  private items: Item[] = [];
  private blade: { x: number; y: number; life: number }[] = [];
  private cutting = false;
  private stroke = 0;
  private lives = 3;
  private wait = 0.6;
  private wave = 0;
  private sliced = 0;
  private bestStroke = 0;

  protected pointer({ type, x, y }: PointerInput) {
    if (type === 'down') {
      this.cutting = true;
      this.stroke = 0;
      this.blade = [{ x, y, life: 1 }];
    } else if (type === 'move' && this.cutting) {
      const last = this.blade.at(-1);
      this.blade.push({ x, y, life: 1 });
      if (last && Math.hypot(x - last.x, y - last.y) > 2) this.slice(last.x, last.y, x, y);
    } else if (type !== 'move') this.closeStroke();
  }

  private closeStroke() {
    this.cutting = false;
    const last = this.blade.at(-1);
    if (this.stroke >= 3 && last) {
      this.score += this.stroke;
      this.popups.add(last.x, last.y - 30, `¡Corte ×${this.stroke}!`, RED, 34);
      this.api.play('lap', 1.2);
    }
    this.bestStroke = Math.max(this.bestStroke, this.stroke);
    this.stroke = 0;
  }

  private slice(ax: number, ay: number, bx: number, by: number) {
    const length = Math.hypot(bx - ax, by - ay);
    for (const item of this.items) {
      if (item.half) continue;
      const t = Math.min(1, Math.max(0, ((item.x - ax) * (bx - ax) + (item.y - ay) * (by - ay)) / length ** 2));
      if (Math.hypot(item.x - ax - (bx - ax) * t, item.y - ay - (by - ay) * t) > item.r) continue;
      if (item.kind === 'puffer') {
        this.items = this.items.filter((other) => other !== item);
        this.api.play('hit', 0.7);
        this.shake.add(16);
        this.particles.burst(item.x, item.y, { count: 34, color: [RED, INDIGO, RICE], speed: 330, size: 8 });
        this.popups.add(item.x, item.y, '¡Pez globo!', RED, 34);
        this.hurt();
        this.closeStroke();
        return;
      }
      const angle = Math.atan2(by - ay, bx - ax);
      this.items = this.items.filter((other) => other !== item);
      for (const half of [-1, 1] as const) {
        this.items.push({ ...item, half, angle, spin: half * 2.6, vx: item.vx + Math.cos(angle + (Math.PI / 2) * half) * 130, vy: Math.min(item.vy, -60) });
      }
      this.stroke += 1;
      this.sliced += 1;
      this.score += 1;
      this.api.play('tap', 1.1 + this.stroke * 0.12);
      this.particles.burst(item.x, item.y, { count: 12, color: [JUICE[item.kind], RICE], speed: 200, size: 5 });
    }
  }

  private hurt() {
    this.lives -= 1;
    if (this.lives > 0) return;
    this.end('¡Cocina cerrada!', {
      detail: this.sliced < 15 ? 'Un solo trazo puede cortar varios a la vez.' : undefined,
      score: this.score,
      stats: [{ label: 'Cortados', value: String(this.sliced) }, { label: 'Mejor trazo', value: `×${this.bestStroke}` }],
    });
  }

  private launch() {
    const { view } = this.api;
    this.wave += 1;
    const feast = this.mode('banquete');
    const count = feast ? 3 + Math.floor(this.rng() * 4) : Math.min(6, 1 + Math.floor(this.rng() * (1.4 + this.wave * 0.13)));
    for (let i = 0; i < count; i++) {
      const puffer = !feast && (this.mode('globos') ? i > 0 || this.rng() < 0.45 : this.wave > 4 && this.rng() < Math.min(0.24, 0.08 + this.wave * 0.004));
      const x = between(this.rng, view.width * 0.18, view.width * 0.82);
      this.items.push({
        kind: puffer ? 'puffer' : pick(this.rng, KINDS), x, y: view.height + 60 + i * 34, r: 42, half: 0,
        vx: (view.width / 2 - x) * between(this.rng, 0.1, 0.7), vy: -Math.sqrt(2 * 620 * view.height * between(this.rng, 0.62, 0.84)),
        angle: this.rng() * TAU, spin: between(this.rng, -2.4, 2.4),
      });
    }
    this.wait = Math.max(0.75, 1.9 - this.wave * 0.028);
  }

  protected step(dt: number) {
    this.wait -= dt;
    if (this.wait <= 0) this.launch();
    for (const item of this.items) {
      item.vy += 620 * dt;
      item.x += item.vx * dt;
      item.y += item.vy * dt;
      item.angle += item.spin * dt;
    }
    const floor = this.api.view.height + 110;
    for (const item of this.items) {
      if (item.y <= floor || item.vy < 0 || item.half || item.kind === 'puffer' || this.over || this.mode('banquete')) continue;
      this.api.play('bounce', 0.6);
      this.popups.add(item.x, floor - 160, '¡Al suelo!', INDIGO, 26);
      this.hurt();
    }
    this.items = this.items.filter((item) => item.y <= floor || item.vy < 0);
    for (const p of this.blade) p.life -= dt * 5;
    this.blade = this.blade.filter((p) => p.life > 0);
  }

  override hud() {
    return [...this.scoreHud(), { label: 'Vidas', value: '●'.repeat(this.lives) + '○'.repeat(3 - this.lives), hot: this.lives === 1 }];
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    this.print(ctx, view);
    this.shake.apply(ctx);
    for (const item of this.items) {
      at(ctx, item.x, item.y, () => {
        if (item.half) {
          ctx.beginPath();
          ctx.rect(-80, item.half < 0 ? -80 : 0, 160, 80);
          ctx.clip();
        }
        this.food(ctx, item.kind, item.r);
      }, item.angle);
    }
    this.particles.render(ctx);
    if (this.blade.length > 1) {
      for (const [width, color] of [[13, INDIGO], [6, RICE]] as const) {
        for (let i = 1; i < this.blade.length; i++) {
          const [a, b] = [this.blade[i - 1]!, this.blade[i]!];
          line(ctx, [[a.x, a.y], [b.x, b.y]], color, width * b.life);
        }
      }
    }
    this.popups.render(ctx);
  }

  private food(ctx: CanvasRenderingContext2D, kind: Kind, r: number) {
    ctx.lineWidth = 4;
    if (kind === 'salmon' || kind === 'egg' || kind === 'shrimp') {
      roundRect(ctx, -r, -8, r * 2, 30, 14, INDIGO);
      roundRect(ctx, -r + 4, -5, r * 2 - 8, 23, 11, RICE);
      ctx.beginPath();
      ctx.roundRect(-r - 4, -26, r * 2 + 8, 28, 12);
      paint(ctx, JUICE[kind], INDIGO, 4);
      if (kind === 'egg') {
        ctx.fillStyle = INDIGO;
        ctx.fillRect(-8, -27, 16, 46);
      } else for (let i = -2; i <= 2; i++) line(ctx, [[i * 16 - 5, -20], [i * 16 + 5, -4]], RICE, 4);
      if (kind === 'shrimp') poly(ctx, [[r, -14], [r + 20, -28], [r + 20, 0]], RED, INDIGO, 4);
    } else if (kind === 'puffer') {
      for (let i = 0; i < 14; i++) line(ctx, [[Math.cos((i / 14) * TAU) * r * 0.8, Math.sin((i / 14) * TAU) * r * 0.8], [Math.cos((i / 14) * TAU) * r * 1.25, Math.sin((i / 14) * TAU) * r * 1.25]], INDIGO, 5);
      poly(ctx, [[r * 0.8, 0], [r * 1.45, -18], [r * 1.45, 18]], RED, INDIGO, 4);
      ellipse(ctx, 0, 0, r, r * 0.92, '#e2654a', INDIGO, 4);
      ellipse(ctx, -4, 14, r * 0.7, r * 0.45, RICE);
      for (const x of [-20, 6]) {
        circle(ctx, x, -8, 10, RICE);
        circle(ctx, x - 2, -8, 5, INDIGO);
      }
      ellipse(ctx, -10, 13, 6, 5, null, INDIGO, 4);
    } else {
      const [skin, inside, core] = ({ cucumber: ['#3f6b35', '#cfe0a0', '#eef2cf'], roll: [INDIGO, RICE, '#f2845c'], avocado: ['#4a5a2a', '#cdd67c', '#7a4a2a'] } as const)[kind];
      circle(ctx, 0, 0, r, INDIGO);
      circle(ctx, 0, 0, r - 4, skin);
      circle(ctx, 0, 0, r - 11, inside);
      if (kind === 'cucumber') for (let i = 0; i < 6; i++) ellipse(ctx, Math.cos((i / 6) * TAU) * 14, Math.sin((i / 6) * TAU) * 14, 6, 3, '#8fb060', undefined, 0, (i / 6) * TAU);
      else circle(ctx, 0, 0, kind === 'roll' ? 13 : 16, core);
    }
  }

  /** Olas de estampa: arcos concéntricos en filas, con el sol detrás. */
  private print(ctx: CanvasRenderingContext2D, { width, height }: View) {
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, width, height);
    circle(ctx, width * 0.5, height * 0.42, Math.min(width, height) * 0.3, RED);
    ctx.fillStyle = 'rgba(29,53,87,.12)';
    for (let i = 0; i < 5; i++) roundRect(ctx, ((i * 290 + this.time * 9) % (width + 300)) - 280, height * (0.14 + (i % 3) * 0.15), 230, 12, 6, 'rgba(255,250,240,.75)');
    const size = 78;
    for (let row = 0; row < 3; row++) {
      const y = height - 74 + row * 32;
      const drift = Math.sin(this.time * 0.8 + row) * 14;
      for (let x = (row % 2) * (size / 2) - size + drift; x < width + size; x += size) {
        for (const [i, r] of [44, 34, 24, 14].entries()) circle(ctx, x, y, r, i % 2 ? RICE : INDIGO);
      }
    }
  }
}
