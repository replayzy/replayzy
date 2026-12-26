import { at, BaseScene, circle, damp, fitBoard, line, poly, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { createRng } from '@/game-kit';
import { LEVELS } from './levels';

const PAPER = '#1b4f9c';
const CHALK = '#e8f1ff';
const WATER = '#59e0ff';
const LEAK = '#ffd84a';
/** Lados en orden: arriba, derecha, abajo, izquierda. */
const SIDES = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;

interface Pipe { open: boolean[]; angle: number; turns: number; wet: boolean; flow: number }

const rotate = (open: boolean[]) => [open[3]!, open[0]!, open[1]!, open[2]!];

/** Gira los tubos hasta que el agua llegue a todos los grifos. */
export class GoteraScene extends BaseScene {
  private readonly cols: number;
  private readonly rows: number;
  private readonly pipes: Pipe[] = [];
  private readonly source: number;
  private readonly par: number;
  private moves = 0;
  private cursor: number | null = null;

  constructor(api: SceneApi) {
    super(api);
    const level = LEVELS.find((item) => item.id === api.level) ?? LEVELS[0]!;
    this.cols = level.cols;
    this.rows = level.rows;
    const rng = createRng(level.seed);
    const total = this.cols * this.rows;
    this.pipes = Array.from({ length: total }, () => ({ open: [false, false, false, false], angle: 0, turns: 0, wet: false, flow: 0 }));
    this.source = Math.floor(this.rows / 2) * this.cols + Math.floor(this.cols / 2);
    // Un árbol al azar desde la llave de paso: así todo queda conectado y sin bucles.
    const inside = [this.source];
    const seen = new Set(inside);
    while (seen.size < total) {
      const from = inside[Math.floor(rng() ** 0.6 * inside.length)]!;
      const side = Math.floor(rng() * 4);
      const to = this.neighbour(from, side);
      if (to === null || seen.has(to) || this.pipes[from]!.open.filter(Boolean).length > 2) continue;
      this.pipes[from]!.open[side] = true;
      this.pipes[to]!.open[(side + 2) % 4] = true;
      seen.add(to);
      inside.push(to);
    }
    let par = 0;
    for (const pipe of this.pipes) {
      const goal = pipe.open.join();
      for (let k = Math.floor(rng() * 4); k > 0; k--) pipe.open = rotate(pipe.open);
      let test = pipe.open;
      while (test.join() !== goal) {
        test = rotate(test);
        par += 1;
      }
    }
    this.par = par;
    this.pour();
  }

  private neighbour(index: number, side: number) {
    const [dx, dy] = SIDES[side]!;
    const [x, y] = [(index % this.cols) + dx, Math.floor(index / this.cols) + dy];
    return x < 0 || y < 0 || x >= this.cols || y >= this.rows ? null : y * this.cols + x;
  }

  private pour() {
    for (const pipe of this.pipes) pipe.wet = false;
    const queue = [this.source];
    this.pipes[this.source]!.wet = true;
    for (const index of queue) {
      this.pipes[index]!.open.forEach((open, side) => {
        const next = this.neighbour(index, side);
        if (!open || next === null || this.pipes[next]!.wet || !this.pipes[next]!.open[(side + 2) % 4]) return;
        this.pipes[next]!.wet = true;
        queue.push(next);
      });
    }
  }

  private board() {
    return fitBoard(this.api.view, this.cols, this.rows, { margin: 34, max: 128 });
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type !== 'down') return;
    const cell = this.board().pick(x, y);
    this.cursor = null;
    if (cell) this.turn(cell.row * this.cols + cell.col);
  }

  protected action(action: string, down: boolean) {
    if (!down) return;
    const side = ['up', 'right', 'down', 'left'].indexOf(action);
    if (side >= 0) this.cursor = this.neighbour(this.cursor ?? this.source, side) ?? this.cursor;
    else this.turn(this.cursor ?? this.source);
  }

  private turn(index: number) {
    const pipe = this.pipes[index]!;
    const before = this.pipes.filter((item) => item.wet).length;
    pipe.open = rotate(pipe.open);
    pipe.turns += 1;
    this.moves += 1;
    this.pour();
    const wet = this.pipes.filter((item) => item.wet).length;
    this.api.play(wet > before ? 'catch' : 'tap', wet > before ? 0.8 + (wet / this.pipes.length) * 0.8 : 1);
    if (wet < this.pipes.length) return;
    const stars = this.moves <= this.par + 3 ? 3 : this.moves <= this.par * 1.6 + 4 ? 2 : 1;
    this.end('¡Ni una gota!', { delay: 1.6, outcome: 'won', stars, stats: [{ label: 'Giros', value: String(this.moves) }, { label: 'Ideal', value: String(this.par) }] });
  }

  protected step() {}

  override update(dt: number) {
    super.update(dt);
    for (const pipe of this.pipes) {
      pipe.angle = damp(pipe.angle, pipe.turns, 16, dt);
      pipe.flow = damp(pipe.flow, pipe.wet ? 1 : 0, 9, dt);
    }
  }

  override hud() {
    const wet = this.pipes.filter((item) => item.wet).length;
    return [{ label: 'Plano', value: this.api.level }, { label: 'Con agua', value: `${wet}/${this.pipes.length}`, hot: wet === this.pipes.length }, { label: 'Giros', value: String(this.moves) }];
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    this.sheet(ctx, view);
    const { cell, left, top, at: center } = this.board();
    ctx.strokeStyle = 'rgba(232,241,255,.35)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    for (let i = 0; i <= this.cols; i++) {
      ctx.moveTo(left + i * cell, top);
      ctx.lineTo(left + i * cell, top + this.rows * cell);
    }
    for (let i = 0; i <= this.rows; i++) {
      ctx.moveTo(left, top + i * cell);
      ctx.lineTo(left + this.cols * cell, top + i * cell);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    this.pipes.forEach((pipe, index) => {
      const { x, y } = center(index % this.cols, Math.floor(index / this.cols));
      if (this.cursor === index) roundRect(ctx, x - cell / 2 + 2, y - cell / 2 + 2, cell - 4, cell - 4, 6, 'rgba(255,216,74,.3)');
      at(ctx, x, y, () => this.pipe(ctx, pipe, cell, index === this.source), (pipe.angle - pipe.turns) * (Math.PI / 2));
      const ends = pipe.open.filter(Boolean).length === 1 && index !== this.source;
      if (ends) this.tap(ctx, x, y, cell, pipe);
    });
    this.particles.render(ctx);
  }

  private pipe(ctx: CanvasRenderingContext2D, pipe: Pipe, cell: number, source: boolean) {
    const arms = SIDES.filter((_, side) => pipe.open[side]);
    ctx.lineCap = 'butt';
    for (const [width, color, alpha] of [[0.36, CHALK, 1], [0.28, PAPER, 1], [0.2, WATER, pipe.flow]] as const) {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = cell * width;
      ctx.lineJoin = 'round';
      for (const [dx, dy] of arms) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo((dx * cell) / 2, (dy * cell) / 2);
        ctx.stroke();
      }
      circle(ctx, 0, 0, (cell * width) / 2, color);
    }
    ctx.globalAlpha = 1;
    // Bridas en las bocas
    for (const [dx, dy] of arms) at(ctx, dx * cell * 0.44, dy * cell * 0.44, () => {
      ctx.fillStyle = CHALK;
      ctx.fillRect(-cell * 0.24, -cell * 0.05, cell * 0.48, cell * 0.1);
    }, dx ? Math.PI / 2 : 0);
    if (!source) return;
    circle(ctx, 0, 0, cell * 0.3, CHALK);
    circle(ctx, 0, 0, cell * 0.25, '#e5484d');
    for (let i = 0; i < 3; i++) at(ctx, 0, 0, () => {
      ctx.fillStyle = CHALK;
      ctx.fillRect(-cell * 0.25, -cell * 0.03, cell * 0.5, cell * 0.06);
    }, (i * Math.PI) / 3 + this.time * 0.8);
  }

  private tap(ctx: CanvasRenderingContext2D, x: number, y: number, cell: number, pipe: Pipe) {
    circle(ctx, x, y, cell * 0.25, CHALK);
    circle(ctx, x, y, cell * 0.2, pipe.flow > 0.5 ? WATER : PAPER);
    const s = cell * 0.012;
    poly(ctx, [[x, y - 11 * s], [x + 8 * s, y + 3 * s], [x, y + 10 * s], [x - 8 * s, y + 3 * s]], pipe.flow > 0.5 ? PAPER : LEAK);
  }

  /** Papel de copia con cotas y cajetín. */
  private sheet(ctx: CanvasRenderingContext2D, { width, height, top }: View) {
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = 'rgba(232,241,255,.13)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x < width; x += 22) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = 0; y < height; y += 22) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
    ctx.strokeStyle = CHALK;
    ctx.lineWidth = 2;
    ctx.strokeRect(12, top + 6, width - 24, height - top - 18);
    const { cell, left, top: y0 } = this.board();
    const bottom = y0 + this.rows * cell + 16;
    line(ctx, [[left, bottom], [left + this.cols * cell, bottom]], CHALK, 1.5);
    for (const x of [left, left + this.cols * cell]) line(ctx, [[x - 5, bottom + 5], [x + 5, bottom - 5]], CHALK, 1.5);
    if (width > 700) {
      ctx.strokeRect(width - 172, height - 74, 160, 62);
      text(ctx, 'PLANO N.º ' + this.api.level, width - 92, height - 54, 17, CHALK);
      text(ctx, 'ESCALA 1:1', width - 92, height - 30, 14, CHALK);
    }
  }
}
