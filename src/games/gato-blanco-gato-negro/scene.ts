import { at, BaseScene, circle, clamp, ellipse, fitBoard, line, paint, poly, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { LEVELS } from './levels';
import { choose, count, flips, moves, other, startBoard } from './sim';
import type { Board, Side } from './sim';

const BLACK = '#0c0c0c';
const WHITE = '#fafafa';

interface Flip { from: 0 | Side; t: number }

/** Encierra a los gatos blancos entre los tuyos y cambiarán de bando. */
export class GatoBlancoGatoNegroScene extends BaseScene {
  private readonly level;
  private readonly size: number;
  private readonly board: Board;
  private readonly flipping = new Map<number, Flip>();
  private turn: Side = 1;
  private wait = 0;
  private options: number[];
  private cursor: number | null = null;
  private last = -1;
  private note = { text: '', t: 0 };

  constructor(api: SceneApi) {
    super(api);
    this.level = LEVELS.find((item) => item.id === api.level) ?? LEVELS[0];
    this.size = this.level.size;
    this.board = startBoard(this.size);
    this.options = moves(this.board, this.size, 1);
  }

  private grid() {
    return fitBoard(this.api.view, this.size, this.size, { margin: 22, max: 88 });
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type !== 'down') return;
    this.cursor = null;
    const cell = this.grid().pick(x, y);
    if (cell) this.tryPlay(cell.row * this.size + cell.col);
  }

  protected action(action: string, down: boolean) {
    if (!down) return;
    const move = ({ left: -1, right: 1, up: -this.size, down: this.size } as Record<string, number>)[action];
    if (move === undefined) this.tryPlay(this.cursor ?? this.options[0] ?? 0);
    else this.cursor = this.cursor === null ? (this.options[0] ?? 0) : clamp(this.cursor + move, 0, this.board.length - 1);
  }

  private tryPlay(cell: number) {
    if (!this.mine(this.turn) || this.flipping.size > 0) return;
    if (this.options.includes(cell)) {
      if (!this.sendMove(cell)) this.place(cell);
    }
    else if (this.board[cell] === 0) this.api.play('hit', 1.5);
  }

  private place(cell: number) {
    const side = this.turn;
    const turned = flips(this.board, this.size, cell, side);
    this.flipping.set(cell, { from: 0, t: 1 });
    this.board[cell] = side;
    this.last = cell;
    turned.forEach((i) => {
      const far = Math.max(Math.abs((i % this.size) - (cell % this.size)), Math.abs(Math.floor(i / this.size) - Math.floor(cell / this.size)));
      this.flipping.set(i, { from: other(side), t: 1 + far * 0.35 });
      this.board[i] = side;
    });
    this.api.play(turned.length > 3 ? 'coin' : 'catch', side === 1 ? 0.8 : 1.2);
    this.turn = other(side);
    this.options = moves(this.board, this.size, this.turn);
    this.wait = 0.55;
    if (this.options.length > 0) return;
    this.turn = side;
    this.options = moves(this.board, this.size, side);
    if (this.options.length > 0) this.note = { text: this.api.versus ? `${this.api.versus.names[other(side)]} no puede mover: pasa` : side === 1 ? 'El blanco pasa' : 'No puedes mover: pasas', t: 1.6 };
    else this.finish();
  }

  private finish() {
    const [mine, yours] = [count(this.board, 1), count(this.board, 2)];
    const lead = mine - yours;
    const stats = [{ label: 'Negros', value: String(mine) }, { label: 'Blancos', value: String(yours) }];
    if (this.api.versus) this.end(lead ? 'Fin' : 'Empate', { delay: 1.8, winner: lead > 0 ? 1 : lead < 0 ? 2 : 0 });
    else if (lead > 0) this.end('La noche es tuya', { delay: 1.6, outcome: 'won', stars: lead >= this.board.length * 0.3 ? 3 : lead >= this.board.length * 0.12 ? 2 : 1, stats });
    else if (lead === 0) this.end('Todos los gatos son pardos', { delay: 1.6, outcome: 'won', stars: 1, detail: 'Empate exacto.', stats });
    else this.end('Mañana será otro día', { delay: 1.6, outcome: 'lost', stars: 0, detail: 'Una esquina no se puede voltear nunca. Ve a por ellas.', stats });
  }

  protected step(dt: number) {
    if (this.flipping.size > 0) return;
    if (this.api.versus) {
      const cell = this.nextMove();
      if (typeof cell === 'number' && this.options.includes(cell)) this.place(cell);
      return;
    }
    if (this.turn !== 2) return;
    this.wait -= dt;
    if (this.wait <= 0) this.place(choose(this.board, this.size, this.level.depth, this.level.slip, this.rng));
  }

  override update(dt: number) {
    super.update(dt);
    this.note.t -= dt;
    for (const [cell, flip] of this.flipping) {
      flip.t -= dt * 3.4;
      if (flip.t <= 0) this.flipping.delete(cell);
    }
  }

  override hud() {
    if (this.api.versus) return this.versusHud(this.turn, (side) => String(count(this.board, side)));
    return [{ label: 'Negros', value: String(count(this.board, 1)), hot: this.turn === 1 && !this.over }, { label: 'Blancos', value: String(count(this.board, 2)), hot: this.turn === 2 && !this.over }];
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height }: View) {
    // Medio mundo blanco, medio mundo negro
    ctx.fillStyle = WHITE;
    ctx.fillRect(0, 0, width, height);
    const share = count(this.board, 1) / Math.max(1, count(this.board, 1) + count(this.board, 2));
    const edge = width * share;
    poly(ctx, [[0, 0], [edge + 50, 0], [edge - 50, height], [0, height]], BLACK);
    const { cell, left, top, at: center } = this.grid();
    const side = cell * this.size;
    ctx.fillStyle = WHITE;
    ctx.fillRect(left - 14, top - 14, side + 28, side + 28);
    ctx.fillStyle = BLACK;
    ctx.fillRect(left - 10, top - 10, side + 20, side + 20);
    for (let i = 0; i < this.board.length; i++) {
      const [x, y] = [left + (i % this.size) * cell, top + Math.floor(i / this.size) * cell];
      ctx.fillStyle = (i + Math.floor(i / this.size)) % 2 ? '#bdbdbd' : '#d4d4d4';
      ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
      if (i === this.last) {
        ctx.strokeStyle = BLACK;
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 5, y + 5, cell - 10, cell - 10);
      }
    }
    if (this.mine(this.turn) && this.flipping.size === 0 && !this.over) for (const i of this.options) {
      const { x, y } = center(i % this.size, Math.floor(i / this.size));
      const r = cell * (0.13 + Math.sin(this.time * 4) * 0.015);
      paw(ctx, x, y, r);
    }
    this.board.forEach((now, i) => {
      if (!now) return;
      const { x, y } = center(i % this.size, Math.floor(i / this.size));
      const flip = this.flipping.get(i);
      const t = flip ? Math.min(1, flip.t) : 0;
      const shown = flip && t > 0.5 ? flip.from : now;
      if (!shown) return;
      const squash = flip ? Math.abs(Math.cos(t * Math.PI)) : 1;
      at(ctx, x, y - (flip ? Math.sin(t * Math.PI) * cell * 0.2 : 0), () => cat(ctx, shown, i, this.time), 0, (cell / 100) * Math.max(0.05, squash), cell / 100);
    });
    if (this.cursor !== null) {
      const { x, y } = center(this.cursor % this.size, Math.floor(this.cursor / this.size));
      ctx.strokeStyle = BLACK;
      ctx.lineWidth = 6;
      ctx.strokeRect(x - cell / 2 + 3, y - cell / 2 + 3, cell - 6, cell - 6);
    }
    if (this.note.t > 0) {
      ctx.fillStyle = BLACK;
      ctx.fillRect(0, height / 2 - 34, width, 68);
      text(ctx, this.note.text, width / 2, height / 2 + 2, 30, WHITE);
    }
  }
}

function paw(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ellipse(ctx, x, y + r * 0.4, r * 0.8, r * 0.62, BLACK);
  for (const [dx, dy] of [[-0.95, -0.2], [-0.35, -0.75], [0.35, -0.75], [0.95, -0.2]] as const) circle(ctx, x + dx * r, y + dy * r, r * 0.3, BLACK);
}

function cat(ctx: CanvasRenderingContext2D, side: Side, seed: number, time: number) {
  const [fur, mark] = side === 1 ? [BLACK, WHITE] : [WHITE, BLACK];
  ctx.beginPath();
  ctx.moveTo(-34, -38);
  ctx.quadraticCurveTo(-26, -34, -16, -26);
  ctx.quadraticCurveTo(0, -31, 16, -26);
  ctx.quadraticCurveTo(26, -34, 34, -38);
  ctx.quadraticCurveTo(42, -8, 38, 10);
  ctx.quadraticCurveTo(28, 38, 0, 38);
  ctx.quadraticCurveTo(-28, 38, -38, 10);
  ctx.quadraticCurveTo(-42, -8, -34, -38);
  paint(ctx, fur, BLACK, 5);
  const blink = Math.sin(time * 1.3 + seed * 1.7) > 0.97;
  for (const s of [-1, 1]) {
    if (blink) line(ctx, [[s * 22, 0], [s * 9, 0]], mark, 4);
    else {
      ellipse(ctx, s * 15, 0, 9, 8, mark);
      ellipse(ctx, s * 15 + (side === 1 ? 1 : -1), 0, 2.6, 6.5, fur);
    }
    line(ctx, [[s * 14, 17], [s * 32, 13]], mark, 2.2);
    line(ctx, [[s * 14, 21], [s * 31, 23]], mark, 2.2);
  }
  poly(ctx, [[-4, 11], [4, 11], [0, 16]], mark);
}
