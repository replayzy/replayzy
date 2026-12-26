import { BaseScene, damp, line, pick, poly, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { LEVELS } from './levels';

const STONE = '#e9dcc3';
const MORTAR = '#b9a686';
const INK = '#4b2e1e';
const TILE = '#b8562f';
const COLORS: Record<string, string> = { r: '#b03a2e', o: '#d08a3e', y: '#e3b341', g: '#5c7f3c', b: '#2d6a86', k: '#3a2c2a' };

export const clues = (cells: readonly boolean[]) => {
  const groups: number[] = [];
  let run = 0;
  for (const cell of [...cells, false]) {
    if (cell) run += 1;
    else if (run > 0) {
      groups.push(run);
      run = 0;
    }
  }
  return groups.length > 0 ? groups : [0];
};

/** Los números dicen cuántas teselas seguidas lleva cada fila y cada columna. */
export class TeselaScene extends BaseScene {
  private readonly rows: readonly string[];
  private readonly size: { cols: number; rows: number };
  private readonly across: number[][];
  private readonly down: number[][];
  private readonly state: ('' | 'tile' | 'gap')[];
  private readonly set: number[];
  private readonly tones: number[];
  private chisel = false;
  private brush: 'tile' | 'gap' | null = null;
  private mistakes = 0;
  private reveal = 0;
  private crack: { index: number; t: number } | null = null;

  constructor(api: SceneApi) {
    super(api);
    this.rows = (LEVELS.find((item) => item.id === api.level) ?? LEVELS[0]!).rows;
    this.size = { cols: this.rows[0]!.length, rows: this.rows.length };
    this.across = this.rows.map((row) => clues([...row].map((c) => c !== '.')));
    this.down = Array.from({ length: this.size.cols }, (_, x) => clues(this.rows.map((row) => row[x] !== '.')));
    const total = this.size.cols * this.size.rows;
    this.state = Array.from({ length: total }, () => '');
    this.set = this.state.map(() => 0);
    this.tones = this.state.map(() => pick(this.rng, [-10, -4, 0, 5, 10]));
  }

  private isTile(index: number) {
    return this.rows[Math.floor(index / this.size.cols)]![index % this.size.cols] !== '.';
  }

  private board() {
    const { width, height, top, bottom } = this.api.view;
    const deepX = Math.max(...this.across.map((c) => c.length)) * 0.52 + 0.3;
    const deepY = Math.max(...this.down.map((c) => c.length)) * 0.56 + 0.3;
    const room = height - top - bottom - 88;
    const cell = Math.min(72, (width - 40) / (this.size.cols + deepX), room / (this.size.rows + deepY));
    return {
      cell, left: (width - cell * (this.size.cols + deepX)) / 2 + cell * deepX,
      top: top + 10 + (room - cell * (this.size.rows + deepY)) / 2 + cell * deepY,
    };
  }

  private tool() {
    const { width, height, bottom } = this.api.view;
    return { x: width / 2, y: height - bottom - 38 };
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type === 'up' || type === 'cancel') {
      this.brush = null;
      return;
    }
    const tool = this.tool();
    if (type === 'down' && Math.abs(y - tool.y) < 30 && Math.abs(x - tool.x) < 110) {
      this.chisel = x > tool.x;
      this.api.play('tap');
      return;
    }
    if (type === 'move' && !this.brush) return;
    const { cell, left, top } = this.board();
    const [col, row] = [Math.floor((x - left) / cell), Math.floor((y - top) / cell)];
    if (col < 0 || row < 0 || col >= this.size.cols || row >= this.size.rows) return;
    this.brush ??= this.chisel ? 'gap' : 'tile';
    this.place(row * this.size.cols + col, this.brush);
  }

  protected action(_: string, down: boolean) {
    if (down) this.chisel = !this.chisel;
  }

  private place(index: number, kind: 'tile' | 'gap') {
    if (this.state[index] !== '') return;
    const right = this.isTile(index) === (kind === 'tile');
    this.state[index] = this.isTile(index) ? 'tile' : 'gap';
    if (right) this.api.play('tap', kind === 'tile' ? 0.9 + (index % this.size.cols) * 0.05 : 0.6);
    else {
      this.mistakes += 1;
      this.crack = { index, t: 1 };
      this.brush = null;
      this.shake.add(7);
      this.api.play('hit', 1.2);
    }
    // Una línea con todas sus teselas se rellena sola de huecos.
    const { cols, rows } = this.size;
    const [col, row] = [index % cols, Math.floor(index / cols)];
    for (const cells of [Array.from({ length: cols }, (_, x) => row * cols + x), Array.from({ length: rows }, (_, y) => y * cols + col)]) {
      if (cells.every((i) => !this.isTile(i) || this.state[i] === 'tile')) for (const i of cells) this.state[i] ||= 'gap';
    }
    if (this.state.every((value, i) => !this.isTile(i) || value === 'tile')) {
      this.api.play('lap');
      this.end('¡Mosaico terminado!', {
        delay: 2, outcome: 'won', stars: this.mistakes === 0 ? 3 : this.mistakes <= 2 ? 2 : 1,
        stats: [{ label: 'Mosaico', value: LEVELS.find((item) => item.id === this.api.level)?.name ?? '' }, { label: 'Fallos', value: String(this.mistakes) }],
      });
    }
  }

  protected step() {}

  override update(dt: number) {
    super.update(dt);
    this.reveal = damp(this.reveal, this.over ? 1 : 0, 2.6, dt);
    this.state.forEach((value, i) => {
      this.set[i] = damp(this.set[i]!, value === 'tile' ? 1 : 0, 14, dt);
    });
    if (this.crack && (this.crack.t -= dt * 1.6) <= 0) this.crack = null;
  }

  override hud() {
    const total = this.state.filter((_, i) => this.isTile(i)).length;
    const done = this.state.filter((value) => value === 'tile').length;
    return [{ label: 'Mosaico', value: this.api.level }, { label: 'Teselas', value: `${done}/${total}` }, { label: 'Fallos', value: String(this.mistakes), hot: this.mistakes > 0 }];
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height }: View) {
    ctx.fillStyle = STONE;
    ctx.fillRect(0, 0, width, height);
    // Suelo de piedrecitas y greca
    for (let i = 0; i < 220; i++) {
      ctx.fillStyle = i % 3 ? '#e0d1b4' : '#f1e7d2';
      ctx.fillRect(((i * 197) % 997) / 997 * width, ((i * 331) % 991) / 991 * height, 12, 9);
    }
    const key = 26;
    for (let x = 0; x < width; x += key * 2) for (const [y, flip] of [[height - 12, -1]] as const) {
      line(ctx, [[x, y], [x, y + flip * key], [x + key * 1.4, y + flip * key], [x + key * 1.4, y + flip * key * 0.4], [x + key * 0.7, y + flip * key * 0.4]], '#cdb98f', 5);
    }
    this.shake.apply(ctx);
    const { cell, left, top } = this.board();
    const { cols, rows } = this.size;
    ctx.globalAlpha = 1 - this.reveal;
    const done = (cells: number[]) => cells.every((i) => !this.isTile(i) || this.state[i] === 'tile');
    this.across.forEach((groups, y) => {
      const ready = done(Array.from({ length: cols }, (_, x) => y * cols + x));
      groups.forEach((n, i) => text(ctx, String(n), left - cell * (0.36 + (groups.length - 1 - i) * 0.52), top + (y + 0.53) * cell, cell * 0.5, ready ? MORTAR : INK));
    });
    this.down.forEach((groups, x) => {
      const ready = done(Array.from({ length: rows }, (_, y) => y * cols + x));
      groups.forEach((n, i) => text(ctx, String(n), left + (x + 0.5) * cell, top - cell * (0.36 + (groups.length - 1 - i) * 0.56), cell * 0.5, ready ? MORTAR : INK));
    });
    ctx.globalAlpha = 1;
    roundRect(ctx, left - 9, top - 9, cols * cell + 18, rows * cell + 18, 4, INK);
    roundRect(ctx, left - 5, top - 5, cols * cell + 10, rows * cell + 10, 2, MORTAR);
    for (let i = 0; i < this.state.length; i++) {
      const [x, y] = [left + (i % cols) * cell, top + Math.floor(i / cols) * cell];
      const gap = 1.6;
      const letter = this.rows[Math.floor(i / cols)]![i % cols]!;
      ctx.fillStyle = (Math.floor((i % cols) / 5) + Math.floor(i / cols / 5)) % 2 ? '#e6d8bb' : '#f3e9d4';
      ctx.fillRect(x + gap, y + gap, cell - gap * 2, cell - gap * 2);
      if (this.state[i] === 'gap' && this.reveal < 0.5) {
        const m = cell * 0.36;
        line(ctx, [[x + m, y + m], [x + cell - m, y + cell - m]], MORTAR, 3);
        line(ctx, [[x + cell - m, y + m], [x + m, y + cell - m]], MORTAR, 3);
      }
      const size = this.set[i]!;
      if (size < 0.02) continue;
      // Cuatro teselas irregulares por casilla
      ctx.save();
      ctx.translate(x + cell / 2, y + cell / 2);
      ctx.scale(size, size);
      const half = cell / 2 - gap;
      for (const [k, [sx, sy]] of ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).entries()) {
        const j = ((i * 7 + k * 3) % 5) * 0.4;
        const color = this.reveal > 0.25 ? COLORS[letter]! : TILE;
        poly(ctx, [[sx * (1 + j * 0.4), sy], [sx * half, sy * (1 + j * 0.5)], [sx * (half - j), sy * half], [sx, sy * (half - j * 0.6)]], color);
        ctx.fillStyle = (this.tones[i]! + k * 5) % 3 ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.1)';
        ctx.fillRect(sx > 0 ? 1 : -half, sy > 0 ? 1 : -half, half - 1, half - 1);
      }
      ctx.restore();
    }
    if (this.crack) {
      const [x, y] = [left + ((this.crack.index % cols) + 0.5) * cell, top + (Math.floor(this.crack.index / cols) + 0.5) * cell];
      ctx.globalAlpha = this.crack.t;
      for (let i = 0; i < 6; i++) line(ctx, [[x, y], [x + Math.cos(i * 1.1) * cell * 0.4, y + Math.sin(i * 1.1) * cell * 0.4], [x + Math.cos(i * 1.1 + 0.3) * cell * 0.75, y + Math.sin(i * 1.1 + 0.3) * cell * 0.75]], INK, 3);
      ctx.globalAlpha = 1;
    }
    if (this.over) return;
    const tool = this.tool();
    roundRect(ctx, tool.x - 110, tool.y - 26, 220, 52, 6, INK);
    roundRect(ctx, tool.x + (this.chisel ? 3 : -107), tool.y - 23, 104, 46, 4, '#fff6e2');
    roundRect(ctx, tool.x - 70, tool.y - 14, 28, 28, 3, TILE);
    const tone = this.chisel ? INK : '#fff6e2';
    line(ctx, [[tool.x + 44, tool.y - 11], [tool.x + 66, tool.y + 11]], tone, 5);
    line(ctx, [[tool.x + 66, tool.y - 11], [tool.x + 44, tool.y + 11]], tone, 5);
  }
}
