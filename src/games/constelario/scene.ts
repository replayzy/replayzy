import { BaseScene, circle, damp, line, text, TAU } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { LEVELS } from './levels';

const SKY = '#0f2438';
const GOLD = '#e6c67a';
const PALE = '#f4ead2';

/** Une todas las estrellas sin levantar el dedo ni pasar dos veces por la misma línea. */
export class ConstelarioScene extends BaseScene {
  private readonly level;
  private route: number[] = [];
  private used = new Set<number>();
  private dragging = false;
  private tip = { x: 0, y: 0 };
  private restarts = 0;
  private stuck = 0;
  private shine = 0;
  private cursor = 0;

  constructor(api: SceneApi) {
    super(api);
    this.level = LEVELS.find((item) => item.id === api.level) ?? LEVELS[0]!;
  }

  private place(star: number) {
    const { width, height, top, bottom } = this.api.view;
    const size = Math.min(width - 90, height - top - bottom - 100, 560);
    const [x, y] = this.level.stars[star]!;
    return { x: width / 2 + (x / 100 - 0.5) * size, y: top + 28 + (height - top - bottom - 60) / 2 + (y / 100 - 0.5) * size };
  }

  private near(x: number, y: number, reach: number) {
    let found: number | null = null;
    this.level.stars.forEach((_, i) => {
      const spot = this.place(i);
      const d = Math.hypot(spot.x - x, spot.y - y);
      if (d < reach) {
        reach = d;
        found = i;
      }
    });
    return found as number | null;
  }

  protected pointer({ type, x, y, touch }: PointerInput) {
    this.tip = { x, y };
    if (type === 'down') {
      const star = this.near(x, y, touch ? 52 : 40);
      if (star === null) return;
      this.dragging = true;
      this.visit(star);
    } else if (type === 'move' && this.dragging) {
      const star = this.near(x, y, touch ? 36 : 28);
      if (star !== null && star !== this.route.at(-1)) this.visit(star, true);
    } else if (type !== 'move') this.dragging = false;
  }

  protected action(action: string, down: boolean) {
    if (!down) return;
    if (action === 'left') this.cursor = (this.cursor + this.level.stars.length - 1) % this.level.stars.length;
    else if (action === 'right') this.cursor = (this.cursor + 1) % this.level.stars.length;
    else if (action === 'undo') this.restart();
    else this.visit(this.cursor);
  }

  private restart() {
    if (this.route.length > 1) this.restarts += 1;
    this.route = [];
    this.used.clear();
    this.stuck = 0;
  }

  private link(a: number, b: number) {
    return this.level.links.findIndex(([p, q]) => (p === a && q === b) || (p === b && q === a));
  }

  private visit(star: number, sliding = false) {
    const last = this.route.at(-1);
    if (last === undefined) {
      this.route = [star];
      this.api.play('tap');
      return;
    }
    if (last === star) return;
    const link = this.link(last, star);
    if (link < 0 || this.used.has(link)) {
      // Tocar una estrella que no toca seguir empieza un trazo nuevo.
      if (!sliding && link < 0) {
        this.restart();
        this.route = [star];
        this.api.play('tap', 0.7);
      }
      return;
    }
    this.used.add(link);
    this.route.push(star);
    const { x, y } = this.place(star);
    this.particles.burst(x, y, { count: 7, color: [GOLD, PALE], speed: 90, size: 3 });
    this.api.play('catch', 0.8 + (this.used.size / this.level.links.length) * 0.8);
    if (this.used.size === this.level.links.length) {
      this.end(this.level.name, { delay: 2.2, outcome: 'won', stars: this.restarts === 0 ? 3 : this.restarts <= 3 ? 2 : 1, stats: [{ label: 'Líneas', value: String(this.level.links.length) }, { label: 'Veces que empezaste', value: String(this.restarts + 1) }] });
    } else if (!this.level.links.some((pair, i) => !this.used.has(i) && pair.includes(star))) this.stuck = 1.1;
  }

  protected step(dt: number) {
    if (this.stuck > 0) {
      this.stuck -= dt;
      if (this.stuck <= 0) {
        this.api.play('hit', 0.8);
        this.restart();
        this.dragging = false;
      }
    }
  }

  override update(dt: number) {
    super.update(dt);
    this.shine = damp(this.shine, this.over ? 1 : 0, 2.4, dt);
  }

  override hud() {
    return [{ label: 'Lámina', value: this.api.level }, { label: 'Líneas', value: `${this.used.size}/${this.level.links.length}` }, { label: 'Intento', value: String(this.restarts + 1) }];
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height, top }: View) {
    ctx.fillStyle = SKY;
    ctx.fillRect(0, 0, width, height);
    const [cx, cy] = [width / 2, top + (height - top) / 2];
    const radius = Math.min(width, height - top) * 0.49;
    // Grabado celeste: coronas, meridianos y marcas de grado
    ctx.strokeStyle = 'rgba(230,198,122,.24)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (const k of [1, 0.965, 0.7, 0.4]) {
      ctx.moveTo(cx + radius * k, cy);
      ctx.arc(cx, cy, radius * k, 0, TAU);
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + this.time * 0.01;
      ctx.moveTo(cx + Math.cos(a) * radius * 0.4, cy + Math.sin(a) * radius * 0.4);
      ctx.lineTo(cx + Math.cos(a) * radius * 0.965, cy + Math.sin(a) * radius * 0.965);
    }
    for (let i = 0; i < 120; i++) {
      const a = (i / 120) * TAU;
      ctx.moveTo(cx + Math.cos(a) * radius * 0.965, cy + Math.sin(a) * radius * 0.965);
      ctx.lineTo(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
    }
    ctx.stroke();
    for (let i = 0; i < 90; i++) {
      ctx.globalAlpha = 0.25 + 0.3 * Math.abs(Math.sin(this.time * 0.8 + i));
      circle(ctx, ((i * 181) % 599) / 599 * width, ((i * 113) % 401) / 401 * height, 0.8 + (i % 4) * 0.4, PALE);
    }
    ctx.globalAlpha = 1;
    this.level.links.forEach(([a, b], i) => {
      const [p, q] = [this.place(a), this.place(b)];
      if (this.used.has(i)) {
        line(ctx, [[p.x, p.y], [q.x, q.y]], 'rgba(230,198,122,.28)', 14 + this.shine * 10);
        line(ctx, [[p.x, p.y], [q.x, q.y]], this.stuck > 0 ? '#e58a6a' : GOLD, 5);
      } else {
        ctx.setLineDash([3, 9]);
        line(ctx, [[p.x, p.y], [q.x, q.y]], 'rgba(244,234,210,.75)', 3);
        ctx.setLineDash([]);
      }
    });
    const last = this.route.at(-1);
    if (this.dragging && last !== undefined && !this.over) {
      const p = this.place(last);
      line(ctx, [[p.x, p.y], [this.tip.x, this.tip.y]], 'rgba(230,198,122,.6)', 4);
    }
    this.level.stars.forEach((_, i) => {
      const { x, y } = this.place(i);
      const active = i === last;
      const r = (active ? 21 : 15) + Math.sin(this.time * 2.4 + i) * 1.6 + this.shine * 6;
      ctx.beginPath();
      for (let k = 0; k < 16; k++) {
        const len = k % 4 === 0 ? r : k % 2 === 0 ? r * 0.6 : r * 0.3;
        const a = (k / 16) * TAU - Math.PI / 2;
        ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      }
      ctx.closePath();
      ctx.fillStyle = active ? '#fff' : this.route.includes(i) ? GOLD : PALE;
      ctx.fill();
      // Líneas que aún le quedan por gastar
      const left = this.level.links.filter((pair, n) => !this.used.has(n) && pair.includes(i)).length;
      if (left % 2 === 1 && this.route.length === 0) {
        ctx.strokeStyle = GOLD;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(x, y, 26 + Math.sin(this.time * 3) * 3, 0, TAU);
        ctx.stroke();
      }
    });
    if (this.shine > 0.02) {
      ctx.globalAlpha = this.shine;
      text(ctx, this.level.name, cx, height - 34, 34, GOLD);
      ctx.globalAlpha = 1;
    }
    this.particles.render(ctx);
  }
}
