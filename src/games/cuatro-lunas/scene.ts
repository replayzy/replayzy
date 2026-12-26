import { at, BaseScene, circle, ellipse, fitBoard, line, paint, poly, TAU } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { LEVELS } from './levels';
import { choose, COLS, emptyBoard, landing, ROWS, winner } from './sim';
import type { Board, Side } from './sim';

const NIGHT = '#241a52';
const DEEP = '#170f3a';
const GOLD = '#e9b949';
const SILVER = '#dfe6f5';

interface Falling { col: number; row: number; side: Side; y: number; v: number }

/** Cuatro en línea: tus soles contra las lunas del oráculo. */
export class CuatroLunasScene extends BaseScene {
  private readonly level;
  private readonly board: Board = emptyBoard();
  private falling: Falling | null = null;
  private turn: Side;
  private wait = 0;
  private hover = 3;
  private line: number[] | null = null;
  private moves = 0;

  constructor(api: SceneApi) {
    super(api);
    this.level = LEVELS.find((item) => item.id === api.level) ?? LEVELS[0];
    this.turn = 1;
  }

  private grid() {
    return fitBoard(this.api.view, COLS, ROWS + 1, { margin: 14, max: 92 });
  }

  protected pointer({ type, x }: PointerInput) {
    const { left, cell } = this.grid();
    this.hover = Math.min(COLS - 1, Math.max(0, Math.floor((x - left) / cell)));
    if (type === 'up') this.play(this.hover);
  }

  protected action(action: string, down: boolean) {
    if (!down) return;
    if (action === 'left') this.hover = Math.max(0, this.hover - 1);
    else if (action === 'right') this.hover = Math.min(COLS - 1, this.hover + 1);
    else this.play(this.hover);
  }

  private play(col: number) {
    if (this.falling || !this.mine(this.turn) || landing(this.board, col) < 0) {
      if (!this.falling && this.mine(this.turn)) this.api.play('hit', 1.4);
      return;
    }
    if (!this.sendMove(col)) this.drop(col, 1);
  }

  private drop(col: number, side: Side) {
    const row = landing(this.board, col);
    if (row < 0) return;
    this.falling = { col, row, side, y: -1, v: 0 };
    if (side === 1) this.moves += 1;
  }

  protected step(dt: number) {
    const { falling } = this;
    if (falling) {
      falling.v += 52 * dt;
      falling.y += falling.v * dt;
      if (falling.y < falling.row) return;
      this.falling = null;
      this.board[falling.row * COLS + falling.col] = falling.side;
      this.api.play('bounce', falling.side === 1 ? 1.2 : 0.8);
      this.settle(falling.side);
    } else if (this.api.versus) {
      const col = this.nextMove();
      if (typeof col === 'number' && Number.isInteger(col) && col >= 0 && col < COLS) this.drop(col, this.turn);
    } else if (this.turn === 2) {
      this.wait -= dt;
      if (this.wait <= 0) this.drop(choose(this.board, this.level.depth, this.level.slip, this.rng), 2);
    }
  }

  private settle(side: Side) {
    this.line = winner(this.board);
    const { name } = this.level;
    if (this.line) {
      if (this.api.versus) {
        this.sparkle(this.line);
        this.end(`Gana ${this.api.versus.names[side]}`, { delay: 1.8, winner: side });
        return;
      }
      const stats = [{ label: 'Tus jugadas', value: String(this.moves) }];
      if (side === 1) {
        this.sparkle(this.line);
        this.end(`Has vencido a ${name}`, { delay: 1.8, outcome: 'won', stars: this.moves <= 11 ? 3 : this.moves <= 15 ? 2 : 1, stats });
      } else this.end(`Gana ${name}`, { delay: 1.8, outcome: 'lost', stars: 0, detail: 'Antes de soltar la tuya, mira dónde quiere caer la suya.', stats });
      return;
    }
    if (!this.board.includes(0)) {
      this.end('Eclipse: empate', { delay: 1.4, outcome: 'won', stars: 1, winner: 0 });
      return;
    }
    this.turn = side === 1 ? 2 : 1;
    this.wait = 0.45;
  }

  private sparkle(cells: number[]) {
    for (const cell of cells) {
      const { x, y } = this.spot(cell % COLS, Math.floor(cell / COLS));
      this.particles.burst(x, y, { count: 12, color: [GOLD, '#fff'], speed: 200, size: 5 });
    }
  }

  override hud() {
    if (this.api.versus) return this.versusHud(this.turn, (side) => (side === 1 ? 'Soles' : 'Lunas'));
    return [{ label: 'Rival', value: this.level.name }, { label: 'Turno', value: this.turn === 1 ? 'Tú' : 'Oráculo', hot: this.turn === 1 }];
  }

  private spot(col: number, row: number) {
    return this.grid().at(col, row + 1);
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height }: View) {
    ctx.fillStyle = NIGHT;
    ctx.fillRect(0, 0, width, height);
    const { cell, left, top } = this.grid();
    const [cx, cy] = [width / 2, top + cell * 4];
    // Rueda astral
    ctx.strokeStyle = 'rgba(233,185,73,.22)';
    ctx.lineWidth = 2;
    for (const r of [0.62, 0.66, 0.85]) {
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(width, height) * r, 0, TAU);
      ctx.stroke();
    }
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * TAU + this.time * 0.02;
      const r = Math.max(width, height);
      line(ctx, [[cx + Math.cos(a) * r * 0.5, cy + Math.sin(a) * r * 0.5], [cx + Math.cos(a) * r * (i % 3 ? 0.62 : 0.85), cy + Math.sin(a) * r * (i % 3 ? 0.62 : 0.85)]], 'rgba(233,185,73,.2)', 2);
    }
    for (let i = 0; i < 60; i++) star(ctx, ((i * 173) % 587) / 587 * width, ((i * 109) % 397) / 397 * height, 2 + (i % 4) * 1.4 + Math.sin(this.time * 2 + i), i % 5 ? SILVER : GOLD);
    if (this.mine(this.turn) && !this.falling && !this.over) {
      const { x, y } = this.spot(this.hover, -1);
      token(ctx, x, y + Math.sin(this.time * 4) * 4, cell * 0.4, this.turn, this.time);
      const row = landing(this.board, this.hover);
      if (row >= 0) {
        ctx.globalAlpha = 0.3;
        const ghost = this.spot(this.hover, row);
        circle(ctx, ghost.x, ghost.y, cell * 0.36, this.turn === 1 ? GOLD : SILVER);
        ctx.globalAlpha = 1;
      }
    }
    // Las fichas pasan por detrás del tablero
    this.board.forEach((side, i) => {
      const { x, y } = this.spot(i % COLS, Math.floor(i / COLS));
      circle(ctx, x, y, cell * 0.44, DEEP);
      if (side) token(ctx, x, y, cell * 0.42, side, this.time);
    });
    if (this.falling) {
      const { x, y } = this.spot(this.falling.col, Math.min(this.falling.y, this.falling.row));
      token(ctx, x, y, cell * 0.42, this.falling.side, this.time);
    }
    const y0 = top + cell;
    ctx.beginPath();
    ctx.roundRect(left - 12, y0 - 10, cell * COLS + 24, cell * ROWS + 22, 18);
    for (let i = 0; i < COLS * ROWS; i++) {
      const { x, y } = this.spot(i % COLS, Math.floor(i / COLS));
      ctx.moveTo(x + cell * 0.4, y);
      ctx.arc(x, y, cell * 0.4, 0, TAU, true);
    }
    ctx.fillStyle = '#4b3a9b';
    ctx.fill('evenodd');
    paint(ctx, null, GOLD, 3);
    for (let i = 0; i < (COLS - 1) * (ROWS - 1); i++) {
      const { x, y } = this.spot(i % (COLS - 1), Math.floor(i / (COLS - 1)));
      star(ctx, x + cell / 2, y + cell / 2, cell * 0.09, GOLD);
    }
    if (this.line) {
      const pulse = 4 + Math.sin(this.time * 8) * 2;
      for (const i of this.line) {
        const { x, y } = this.spot(i % COLS, Math.floor(i / COLS));
        ellipse(ctx, x, y, cell * 0.42, cell * 0.42, null, '#fff', pulse);
      }
    }
    for (const s of [0, 1]) poly(ctx, [[s ? left + cell * COLS + 6 : left - 6, y0 + cell * ROWS + 10], [s ? left + cell * COLS + 26 : left - 26, height + 4], [s ? left + cell * COLS - 18 : left + 18, height + 4], [s ? left + cell * COLS - 22 : left + 22, y0 + cell * ROWS + 10]], '#3a2c80', GOLD, 3);
    this.particles.render(ctx);
  }
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  poly(ctx, Array.from({ length: 8 }, (_, i) => {
    const k = i % 2 ? r * 0.35 : r;
    return [x + Math.cos((i / 8) * TAU) * k, y + Math.sin((i / 8) * TAU) * k] as const;
  }), color);
}

function token(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, side: Side, time: number) {
  at(ctx, x, y, () => {
    if (side === 1) {
      circle(ctx, 0, 0, r, '#b8482e');
      at(ctx, 0, 0, () => poly(ctx, Array.from({ length: 24 }, (_, i) => {
        const k = i % 2 ? r * 0.62 : r * 0.94;
        return [Math.cos((i / 24) * TAU) * k, Math.sin((i / 24) * TAU) * k] as const;
      }), GOLD), time * 0.3);
      circle(ctx, 0, 0, r * 0.58, '#f8d780');
    } else {
      circle(ctx, 0, 0, r, '#6b7fb5');
      circle(ctx, 0, 0, r * 0.88, SILVER);
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, 0, TAU);
      ctx.clip();
      circle(ctx, r * 0.62, -r * 0.1, r * 0.72, '#8fa0cf');
      ctx.restore();
    }
    const dx = side === 1 ? 0 : -r * 0.3;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(dx + s * r * 0.2, -r * 0.08, r * 0.1, side === 1 ? Math.PI : 0, side === 1 ? 0 : Math.PI);
      paint(ctx, null, '#4a2a3a', r * 0.07);
    }
    ctx.beginPath();
    ctx.arc(dx, r * 0.1, r * 0.2, 0.3, Math.PI - 0.3);
    paint(ctx, null, '#4a2a3a', r * 0.07);
  });
}
