import { at, BaseScene, circle, damp, ellipse, fitBoard, paint, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';

const LINE = '#2b1a2e';
const GOLD = '#f6c445';
/** Pañuelo, vestido y flor de cada muñeca, de la más pequeña a la más grande. */
const DOLLS = [
  ['#f6c445', '#e8553d', '#fff3d6'], ['#3aa389', '#f6c445', '#e8553d'], ['#e8553d', '#2c6e9e', '#f6c445'],
  ['#7b4aa0', '#ef8f3b', '#fff3d6'], ['#2c6e9e', '#d93a6a', '#f6c445'], ['#d93a6a', '#3aa389', '#fff3d6'],
  ['#ef8f3b', '#7b4aa0', '#9fe0c4'], ['#1d2f6f', '#e8553d', '#f6c445'], ['#0f6b52', '#d93a6a', '#fff3d6'],
  ['#fff3d6', '#c81e3a', '#1d2f6f'], [GOLD, '#1d2f6f', '#fff3d6'], ['#111', GOLD, '#e8553d'],
] as const;

interface Doll { id: number; level: number; x: number; y: number; px: number; py: number; pop: number; gone: boolean }

/** Desliza: dos muñecas iguales se guardan una dentro de otra y sale la siguiente. */
export class MatrioskaScene extends BaseScene {
  private readonly size = this.mode('vitrina') ? 5 : this.mode('estante') ? 3 : 4;
  private dolls: Doll[] = [];
  private ids = 0;
  private from: { x: number; y: number } | null = null;
  private biggest = 1;
  private moves = 0;

  constructor(api: SceneApi) {
    super(api);
    this.spawn();
    this.spawn();
  }

  private spawn() {
    const free: [number, number][] = [];
    for (let y = 0; y < this.size; y++) for (let x = 0; x < this.size; x++) if (!this.find(x, y)) free.push([x, y]);
    const cell = free[Math.floor(this.rng() * free.length)];
    if (!cell) return;
    const [x, y] = cell;
    this.dolls.push({ id: ++this.ids, level: this.rng() < 0.88 ? 1 : 2, x, y, px: x, py: y, pop: -1, gone: false });
  }

  private find(x: number, y: number) {
    return this.dolls.find((doll) => !doll.gone && doll.x === x && doll.y === y);
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type === 'down') this.from = { x, y };
    else if (type === 'move' && this.from) {
      const [dx, dy] = [x - this.from.x, y - this.from.y];
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 34) return;
      this.from = null;
      if (Math.abs(dx) > Math.abs(dy)) this.slide(Math.sign(dx), 0);
      else this.slide(0, Math.sign(dy));
    } else if (type !== 'move') this.from = null;
  }

  protected action(action: string, down: boolean) {
    const move = ({ left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] } as Record<string, [number, number]>)[action];
    if (down && move) this.slide(...move);
  }

  private slide(dx: number, dy: number) {
    let moved = false;
    let joined = 0;
    const merged = new Set<number>();
    const order = this.dolls.filter((doll) => !doll.gone).sort((a, b) => (b.x - a.x) * dx + (b.y - a.y) * dy);
    for (const doll of order) {
      for (;;) {
        const [x, y] = [doll.x + dx, doll.y + dy];
        if (x < 0 || y < 0 || x >= this.size || y >= this.size) break;
        const other = this.find(x, y);
        if (!other) {
          doll.x = x;
          doll.y = y;
          moved = true;
          continue;
        }
        if (other.level === doll.level && !merged.has(other.id)) {
          doll.x = x;
          doll.y = y;
          doll.gone = true;
          other.level += 1;
          other.pop = 1;
          merged.add(other.id);
          joined = Math.max(joined, other.level);
          this.score += 2 ** other.level;
          moved = true;
          const { at: center, cell } = this.board();
          const spot = center(x, y);
          this.particles.burst(spot.x, spot.y, { count: 10, color: [DOLLS[Math.min(other.level, 12) - 1]![1], GOLD], speed: 160, size: cell * 0.06 });
        }
        break;
      }
    }
    if (!moved) return;
    this.moves += 1;
    this.api.play(joined ? 'catch' : 'tap', joined ? 0.7 + joined * 0.1 : 0.8);
    if (joined > this.biggest && joined > 3) {
      const { view } = this.api;
      this.popups.add(view.width / 2, view.top + 40, '¡Muñeca nueva!', GOLD, 34);
      this.api.play('coin');
    }
    this.biggest = Math.max(this.biggest, joined);
    this.spawn();
    if (!this.canMove()) this.end('No cabe ni una más', { delay: 1.2, score: this.score, stats: [{ label: 'Muñeca mayor', value: `n.º ${this.biggest}` }, { label: 'Movimientos', value: String(this.moves) }] });
  }

  private canMove() {
    for (let y = 0; y < this.size; y++) for (let x = 0; x < this.size; x++) {
      const doll = this.find(x, y);
      if (!doll) return true;
      if (this.find(x + 1, y)?.level === doll.level || this.find(x, y + 1)?.level === doll.level) return true;
    }
    return false;
  }

  protected step() {}

  override update(dt: number) {
    super.update(dt);
    for (const doll of this.dolls) {
      doll.px = damp(doll.px, doll.x, 20, dt);
      doll.py = damp(doll.py, doll.y, 20, dt);
      doll.pop = damp(doll.pop, 0, 9, dt);
    }
    this.dolls = this.dolls.filter((doll) => !doll.gone || Math.hypot(doll.px - doll.x, doll.py - doll.y) > 0.06);
  }

  private board() {
    return fitBoard(this.api.view, this.size, this.size, { margin: 36, max: 140 });
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { width, height } = view;
    ctx.fillStyle = '#a81f33';
    ctx.fillRect(0, 0, width, height);
    // Flores pintadas alrededor
    for (let i = 0; i < 40; i++) {
      const x = ((i * 167) % 239) / 239 * width;
      const y = ((i * 101) % 227) / 227 * height;
      this.flower(ctx, x, y, 13 + (i % 3) * 7, i % 2 ? '#c23a44' : '#8e1529', '#a81f33');
    }
    const { cell, left, top, at: center } = this.board();
    const side = cell * this.size;
    roundRect(ctx, left - 26, top - 26, side + 52, side + 52, 30, LINE);
    roundRect(ctx, left - 21, top - 21, side + 42, side + 42, 26, GOLD);
    roundRect(ctx, left - 11, top - 11, side + 22, side + 22, 18, LINE);
    for (let i = 0; i < this.size * this.size; i++) roundRect(ctx, left + (i % this.size) * cell + 4, top + Math.floor(i / this.size) * cell + 4, cell - 8, cell - 8, 14, '#4a2f4d');
    for (const doll of [...this.dolls].sort((a, b) => Number(b.gone) - Number(a.gone))) {
      const { x, y } = center(doll.px, doll.py);
      const size = (cell / 100) * (0.72 + Math.min(doll.level, 10) * 0.026) * (1 + doll.pop * (doll.pop > 0 ? 0.22 : 0.9));
      at(ctx, x, y + cell * 0.02, () => this.doll(ctx, doll.level), Math.sin(this.time * 2 + doll.id) * 0.02 + (doll.px - doll.x) * 0.12, size);
    }
    this.particles.render(ctx);
    this.popups.render(ctx);
  }

  private flower(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, petal: string, core: string) {
    for (let i = 0; i < 5; i++) circle(ctx, x + Math.cos(i * 1.257) * r * 0.6, y + Math.sin(i * 1.257) * r * 0.6, r * 0.45, petal);
    circle(ctx, x, y, r * 0.3, core);
  }

  private doll(ctx: CanvasRenderingContext2D, level: number) {
    const [scarf, dress, bloom] = DOLLS[Math.min(level, DOLLS.length) - 1]!;
    const body = () => {
      ctx.beginPath();
      ctx.moveTo(-30, 50);
      ctx.bezierCurveTo(-54, 18, -36, -4, -28, -12);
      ctx.bezierCurveTo(-40, -58, 40, -58, 28, -12);
      ctx.bezierCurveTo(36, -4, 54, 18, 30, 50);
      ctx.closePath();
    };
    body();
    paint(ctx, dress, LINE, 5);
    ctx.save();
    body();
    ctx.clip();
    ctx.fillStyle = scarf;
    ctx.fillRect(-50, -60, 100, 54);
    ctx.beginPath();
    ctx.moveTo(-40, -8);
    ctx.quadraticCurveTo(0, 16, 40, -8);
    ctx.fill();
    ctx.fillStyle = scarf;
    ctx.fillRect(-50, 42, 100, 12);
    ctx.restore();
    ellipse(ctx, 0, -23, 19, 18, '#ffe0c2', LINE, 3);
    ctx.beginPath();
    ctx.arc(0, -23, 18, Math.PI * 1.05, Math.PI * 1.95);
    ctx.quadraticCurveTo(0, -30, -17, -26);
    paint(ctx, level % 2 ? '#5a3320' : '#c9822f');
    for (const x of [-7, 7]) {
      circle(ctx, x, -21, 2.4, LINE);
      circle(ctx, x * 1.6, -15, 3.4, '#f29a8e');
    }
    ctx.beginPath();
    ctx.arc(0, -17, 4.5, 0.3, Math.PI - 0.3);
    paint(ctx, null, '#c81e3a', 2.4);
    this.flower(ctx, 0, 23, 15, bloom, dress);
    // El número ayuda a reconocerlas sin mirar el color
    circle(ctx, 0, 23, 9, LINE);
    text(ctx, String(level), 0, 24, 13, '#fff');
  }
}
