import { at, BaseScene, circle, damp, ellipse, line, paint, poly, roundRect, TAU, text } from '@/game-kit';
import type { Point, PointerInput, SceneApi, View } from '@/game-kit';
import { LEVELS } from './levels';

const HONEY = '#ffb81c';
const DARK = '#3d2205';
const COMB = '#d98a00';
const CREAM = '#fff4d2';
const NUMBERS = ['', '#2d6a86', '#2f7a3e', '#b0361f', '#6a3a94', '#8a4b00', '#111'] as const;
const AROUND = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]] as const;
const LIVES = 3;
/** Segundos con el dedo quieto para marcar una celda. */
const HOLD = 0.38;

interface Cell { q: number; r: number; wasp: boolean; open: boolean; mark: boolean; near: number; pop: number }

const hexagon = (r: number): Point[] => Array.from({ length: 6 }, (_, i) => [Math.sin((i / 6) * TAU) * r, Math.cos((i / 6) * TAU) * r] as const);

/** Cada número dice cuántas avispas hay en las seis celdas de alrededor. */
export class PanalScene extends BaseScene {
  private readonly level;
  private readonly cells: Cell[] = [];
  private readonly index = new Map<string, Cell>();
  private placed = false;
  private marking = false;
  private lives = LIVES;
  private press: { cell: Cell; t: number; done: boolean } | null = null;
  private angry: { x: number; y: number; t: number } | null = null;
  private cursor: Cell | null = null;

  constructor(api: SceneApi) {
    super(api);
    this.level = LEVELS.find((item) => item.id === api.level) ?? LEVELS[0];
    const { radius } = this.level;
    for (let q = -radius; q <= radius; q++) for (let r = Math.max(-radius, -q - radius); r <= Math.min(radius, -q + radius); r++) {
      const cell = { q, r, wasp: false, open: false, mark: false, near: 0, pop: 0 };
      this.cells.push(cell);
      this.index.set(`${q},${r}`, cell);
    }
  }

  private around({ q, r }: Cell) {
    return AROUND.map(([dq, dr]) => this.index.get(`${q + dq},${r + dr}`)).filter((cell) => cell !== undefined);
  }

  private board() {
    const { width, height, top, bottom } = this.api.view;
    const { radius } = this.level;
    const room = height - top - bottom - 96;
    const size = Math.min(46, (width - 36) / ((radius * 2 + 1) * Math.sqrt(3)), room / (radius * 3 + 2));
    return { size, x: width / 2, y: top + 14 + room / 2 };
  }

  private spot({ q, r }: Cell) {
    const { size, x, y } = this.board();
    return { x: x + size * Math.sqrt(3) * (q + r / 2), y: y + size * 1.5 * r };
  }

  private tool() {
    const { width, height, bottom } = this.api.view;
    return { x: width / 2, y: height - bottom - 40 };
  }

  private pick(x: number, y: number) {
    const { size } = this.board();
    return this.cells.find((cell) => {
      const spot = this.spot(cell);
      return Math.hypot(spot.x - x, spot.y - y) < size * 0.9;
    });
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type === 'down') {
      const tool = this.tool();
      if (Math.abs(x - tool.x) < 104 && Math.abs(y - tool.y) < 28) {
        this.marking = x > tool.x;
        this.api.play('tap');
        return;
      }
      const cell = this.pick(x, y);
      this.cursor = null;
      this.press = cell ? { cell, t: 0, done: false } : null;
    } else if (type === 'move') {
      if (this.press && this.pick(x, y) !== this.press.cell) this.press = null;
    } else {
      if (type === 'up' && this.press && !this.press.done) this.use(this.press.cell, this.marking);
      this.press = null;
    }
  }

  protected action(action: string, down: boolean) {
    if (!down) return;
    const move = ({ left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] } as Record<string, [number, number]>)[action];
    const now = this.cursor ?? this.index.get('0,0')!;
    if (move) this.cursor = this.index.get(`${now.q + move[0]},${now.r + move[1]}`) ?? now;
    else this.use(now, action === 'mark' || this.marking);
  }

  private use(cell: Cell, mark: boolean) {
    if (cell.open) return;
    if (mark) {
      cell.mark = !cell.mark;
      this.api.play('tap', cell.mark ? 1.5 : 0.8);
      return;
    }
    if (cell.mark) return;
    if (!this.placed) this.hide(cell);
    const { x, y } = this.spot(cell);
    if (cell.wasp) {
      cell.open = true;
      this.lives -= 1;
      this.angry = { x, y, t: 1 };
      this.shake.add(10);
      this.api.play('hit');
      if (this.lives > 0) {
        this.popups.add(x, y - 30, '¡Ay!', '#b0361f', 34);
        return;
      }
      for (const other of this.cells) if (other.wasp) other.open = true;
      this.end('Demasiados picotazos', { delay: 1.4, outcome: 'lost', stars: 0, detail: 'Marca con una hoja las celdas en las que sospeches.' });
      return;
    }
    const queue = [cell];
    cell.open = true;
    for (const item of queue) {
      item.pop = 1;
      if (item.near > 0) continue;
      for (const other of this.around(item)) if (!other.open && !other.mark) {
        other.open = true;
        queue.push(other);
      }
    }
    this.api.play(queue.length > 3 ? 'coin' : 'catch', 0.9 + Math.min(queue.length, 20) * 0.02);
    this.particles.burst(x, y, { count: 6 + Math.min(queue.length, 14), color: [HONEY, '#ffe08a'], speed: 150, size: 5 });
    if (this.cells.some((item) => !item.wasp && !item.open)) return;
    for (const item of this.cells) if (item.wasp) item.mark = true;
    this.end('¡Miel para todos!', { delay: 1.4, outcome: 'won', stars: this.lives, stats: [{ label: 'Picotazos', value: String(LIVES - this.lives) }] });
  }

  /** Las avispas se esconden tras el primer toque, lejos de él: nunca se empieza perdiendo. */
  private hide(first: Cell) {
    this.placed = true;
    const safe = new Set([first, ...this.around(first)]);
    const free = this.cells.filter((cell) => !safe.has(cell));
    for (let i = 0; i < this.level.wasps && free.length > 0; i++) free.splice(Math.floor(this.rng() * free.length), 1)[0]!.wasp = true;
    for (const cell of this.cells) cell.near = this.around(cell).filter((other) => other.wasp).length;
  }

  protected step(dt: number) {
    const { press } = this;
    if (!press || press.done) return;
    press.t += dt;
    if (press.t < HOLD) return;
    press.done = true;
    this.use(press.cell, true);
  }

  override update(dt: number) {
    super.update(dt);
    for (const cell of this.cells) cell.pop = damp(cell.pop, 0, 8, dt);
    if (this.angry && (this.angry.t -= dt * 0.9) <= 0) this.angry = null;
  }

  override hud() {
    const left = this.level.wasps - this.cells.filter((cell) => cell.mark || (cell.open && cell.wasp)).length;
    return [{ label: 'Tarro', value: this.api.level }, { label: 'Avispas', value: String(left) }, { label: 'Vidas', value: '●'.repeat(this.lives) || '–', hot: this.lives === 1 }];
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height }: View) {
    ctx.fillStyle = HONEY;
    ctx.fillRect(0, 0, width, height);
    // Rayos de etiqueta antigua
    const { size, x: cx, y: cy } = this.board();
    ctx.fillStyle = '#ffc53e';
    const reach = Math.hypot(width, height);
    for (let i = 0; i < 24; i += 2) {
      const a = (i / 24) * TAU;
      poly(ctx, [[cx, cy], [cx + Math.cos(a) * reach, cy + Math.sin(a) * reach], [cx + Math.cos(a + TAU / 24) * reach, cy + Math.sin(a + TAU / 24) * reach]], '#ffc53e');
    }
    // Miel que resbala desde arriba
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let x = 0, i = 0; x <= width + 60; x += 60, i++) ctx.quadraticCurveTo(x + 15, 34 + ((i * 37) % 60) + Math.sin(this.time + i) * 4, x + 30, 22);
    ctx.lineTo(width, 0);
    ctx.closePath();
    paint(ctx, COMB);
    this.shake.apply(ctx);
    const back = size * Math.sqrt(3) * (this.level.radius + 0.95);
    poly(ctx, hexagon(back).map(([x, y]) => [cx + y, cy + x] as const), DARK);
    const shape = hexagon(size * 0.95);
    for (const cell of this.cells) {
      const { x, y } = this.spot(cell);
      const held = this.press?.cell === cell ? Math.min(1, this.press.t / HOLD) : 0;
      at(ctx, x, y, () => {
        if (!cell.open) {
          poly(ctx, shape, COMB);
          poly(ctx, hexagon(size * 0.8), cell.mark ? '#e9c46a' : HONEY);
          ellipse(ctx, -size * 0.25, -size * 0.34, size * 0.22, size * 0.1, 'rgba(255,255,255,.55)', undefined, 0, -0.5);
          if (cell.mark) leaf(ctx, size / 40);
        } else if (cell.wasp) {
          poly(ctx, shape, '#e8604a');
          at(ctx, 0, 0, () => wasp(ctx, this.time), 0, size / 40);
        } else {
          poly(ctx, shape, CREAM);
          if (cell.near > 0) text(ctx, String(cell.near), 0, size * 0.06, size * 0.95, NUMBERS[cell.near]!);
        }
        if (held > 0.25 && !this.press!.done) {
          ctx.beginPath();
          ctx.arc(0, 0, size * 0.62, -Math.PI / 2, -Math.PI / 2 + held * TAU);
          paint(ctx, null, '#2f7a3e', 5);
        }
        if (this.cursor === cell) poly(ctx, hexagon(size * 0.85), null, '#b0361f', 4);
      }, 0, 1 + cell.pop * 0.12 - held * 0.08);
    }
    this.particles.render(ctx);
    this.popups.render(ctx);
    if (this.angry) at(ctx, this.angry.x + Math.sin(this.time * 14) * 60 * (1 - this.angry.t), this.angry.y - (1 - this.angry.t) * 260, () => wasp(ctx, this.time), Math.sin(this.time * 9) * 0.3, 1.5);
    if (this.over) return;
    const tool = this.tool();
    roundRect(ctx, tool.x - 104, tool.y - 28, 208, 56, 28, DARK);
    roundRect(ctx, tool.x + (this.marking ? 3 : -101), tool.y - 25, 98, 50, 25, HONEY);
    at(ctx, tool.x - 52, tool.y, () => {
      const c = this.marking ? HONEY : DARK;
      line(ctx, [[2, 4], [13, 16]], c, 6);
      ellipse(ctx, -5, -5, 11, 11, null, c, 5);
      for (const d of [-5, 0, 5]) line(ctx, [[-13, -5 + d], [3, -5 + d]], c, 2);
    });
    at(ctx, tool.x + 52, tool.y, () => leaf(ctx, 1));
  }
}

function leaf(ctx: CanvasRenderingContext2D, scale: number) {
  at(ctx, 0, 0, () => {
    ctx.beginPath();
    ctx.moveTo(-14, 14);
    ctx.quadraticCurveTo(-16, -14, 16, -16);
    ctx.quadraticCurveTo(16, 12, -14, 14);
    paint(ctx, '#4d9a4a', '#1f4d25', 3);
    line(ctx, [[-17, 18], [8, -8]], '#1f4d25', 3);
  }, 0, scale);
}

function wasp(ctx: CanvasRenderingContext2D, time: number) {
  for (const s of [-1, 1]) ellipse(ctx, s * 11, -14, 8, 14, 'rgba(255,255,255,.85)', DARK, 2, s * (0.7 + Math.sin(time * 40) * 0.2));
  ellipse(ctx, 0, 6, 12, 17, '#ffd23f', DARK, 3);
  for (const y of [0, 8, 16]) line(ctx, [[-10 + Math.abs(y - 6) * 0.3, y], [10 - Math.abs(y - 6) * 0.3, y]], DARK, 4);
  circle(ctx, 0, -14, 9, DARK);
  for (const s of [-1, 1]) {
    ellipse(ctx, s * 4, -15, 3, 3.6, '#fff');
    circle(ctx, s * 4, -14, 1.5, '#b0361f');
    line(ctx, [[s * 8, -21], [s * 1.5, -18]], '#ffd23f', 2.4);
    line(ctx, [[s * 3, -22], [s * 8, -29]], DARK, 2.4);
  }
}
