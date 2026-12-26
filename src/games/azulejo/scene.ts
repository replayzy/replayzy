import { at, BaseScene, circle, damp, line, paint, poly, roundRect } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';

const SIZE = 8;
const COBALT = '#1a4a9c';
const LIGHT = '#f4f8ff';
const SKY = '#8fb6e8';
const YELLOW = '#f0b52b';
/** Piezas posibles; las más grandes salen menos. */
const SHAPES = [
  ['#'], ['##'], ['#', '#'], ['###'], ['#', '#', '#'], ['####'], ['#', '#', '#', '#'],
  ['##', '##'], ['##', '##'], ['#.', '##'], ['.#', '##'], ['##', '#.'], ['##', '.#'],
  ['#.', '#.', '##'], ['.#', '.#', '##'], ['###', '#..'], ['###', '..#'], ['.#.', '###'], ['###', '.#.'],
  ['##.', '.##'], ['.##', '##.'], ['###', '###'], ['###', '###', '###'], ['#####'],
] as const;

interface Piece { cells: readonly (readonly [number, number])[]; cols: number; rows: number; tone: number; grow: number }

/** Arrastra las piezas al paño: las filas y columnas completas se cobran y dejan sitio. */
export class AzulejoScene extends BaseScene {
  private readonly grid: number[] = Array.from({ length: SIZE * SIZE }, () => 0);
  private readonly clearing: number[] = this.grid.map(() => 0);
  private tray: (Piece | null)[];
  private held: { slot: number; x: number; y: number; touch: boolean } | null = null;
  private streak = 0;
  private lines = 0;

  constructor(api: SceneApi) {
    super(api, 500);
    if (this.mode('obra-a-medias')) for (let i = 0; i < 26; i++) this.grid[Math.floor(this.rng() * this.grid.length)] = 1 + Math.floor(this.rng() * 4);
    this.tray = this.deal();
  }

  private deal() {
    const shapes = this.mode('piezas-grandes') ? SHAPES.filter((shape) => shape.join('').replaceAll('.', '').length >= 4) : SHAPES;
    const pieces: (Piece | null)[] = [];
    for (let i = 0; i < 3; i++) pieces.push(this.make(shapes[Math.floor(this.rng() * shapes.length)]!));
    // Al menos una tiene que caber: si no, se cambia por la más pequeña que quepa.
    if (!pieces.some((piece) => this.fitsAnywhere(piece!))) {
      const small = SHAPES.slice(0, 7).map((shape) => this.make(shape)).filter((piece) => this.fitsAnywhere(piece));
      const chosen = small[Math.floor(this.rng() * small.length)];
      if (chosen) pieces[1] = chosen;
    }
    return pieces;
  }

  private make(shape: readonly string[]): Piece {
    const cells = shape.flatMap((row, y) => [...row].flatMap((c, x) => (c === '#' ? [[x, y] as const] : [])));
    return { cells, cols: shape[0]!.length, rows: shape.length, tone: 1 + Math.floor(this.rng() * 4), grow: 0 };
  }

  private fits(piece: Piece, col: number, row: number) {
    return piece.cells.every(([x, y]) => col + x >= 0 && row + y >= 0 && col + x < SIZE && row + y < SIZE && this.grid[(row + y) * SIZE + col + x] === 0);
  }

  private fitsAnywhere(piece: Piece) {
    return this.grid.some((_, i) => this.fits(piece, i % SIZE, Math.floor(i / SIZE)));
  }

  /** En apaisado las piezas esperan a la derecha; en vertical, debajo. */
  private layout() {
    const { width, height, top, bottom } = this.api.view;
    const room = height - top - bottom - 36;
    const wide = width > height;
    const cell = wide ? Math.min(room / SIZE, (width - 90) / (SIZE + 4.6)) : Math.min((width - 44) / SIZE, room / (SIZE + 3.4));
    const side = cell * SIZE;
    const left = wide ? (width - side - cell * 4.6) / 2 : (width - side) / 2;
    const y0 = wide ? top + 18 + (room - side) / 2 : top + 18 + (room - side - cell * 3.4) / 2;
    const slots = [0, 1, 2].map((i) => (wide ? { x: left + side + cell * 2.7, y: y0 + side * ((i + 0.5) / 3) } : { x: left + side * ((i + 0.5) / 3), y: y0 + side + cell * 2 }));
    return { cell, left, top: y0, side, slots };
  }

  private target() {
    const { held } = this;
    const piece = held && this.tray[held.slot];
    if (!held || !piece) return null;
    const { cell, left, top } = this.layout();
    // Con el dedo, la pieza flota por encima para que se vea.
    const [x, y] = [held.x, held.y - (held.touch ? cell * (piece.rows / 2 + 1.1) : 0)];
    const [col, row] = [Math.round((x - left) / cell - piece.cols / 2), Math.round((y - top) / cell - piece.rows / 2)];
    return { piece, x, y, col, row, ok: this.fits(piece, col, row) };
  }

  protected pointer({ type, x, y, touch }: PointerInput) {
    if (type === 'down') {
      const { slots, cell } = this.layout();
      const slot = slots.findIndex((spot) => Math.abs(spot.x - x) < cell * 1.5 && Math.abs(spot.y - y) < cell * 1.45);
      if (slot >= 0 && this.tray[slot]) {
        this.held = { slot, x, y, touch };
        this.api.play('tap');
      }
    } else if (this.held && type !== 'cancel') {
      this.held.x = x;
      this.held.y = y;
      if (type === 'up') this.drop();
    } else this.held = null;
  }

  private drop() {
    const target = this.target();
    const slot = this.held!.slot;
    this.held = null;
    if (!target) return;
    if (!target.ok) {
      this.api.play('hit', 1.5);
      return;
    }
    const { piece, col, row } = target;
    for (const [x, y] of piece.cells) this.grid[(row + y) * SIZE + col + x] = piece.tone;
    this.score += piece.cells.length;
    this.tray[slot] = null;
    this.api.play('tap', 0.7);
    this.collect(col + piece.cols / 2, row + piece.rows / 2);
    if (this.tray.every((item) => item === null)) this.tray = this.deal();
    if (this.tray.some((item) => item && this.fitsAnywhere(item))) return;
    this.end('No cabe ninguna más', { delay: 1.5, score: this.score, stats: [{ label: 'Líneas', value: String(this.lines) }] });
  }

  private collect(col: number, row: number) {
    const full = new Set<number>();
    let count = 0;
    for (let i = 0; i < SIZE; i++) for (const cells of [Array.from({ length: SIZE }, (_, x) => i * SIZE + x), Array.from({ length: SIZE }, (_, y) => y * SIZE + i)]) {
      if (cells.some((c) => this.grid[c] === 0)) continue;
      count += 1;
      for (const c of cells) full.add(c);
    }
    if (count === 0) {
      this.streak = 0;
      return;
    }
    this.streak += 1;
    this.lines += count;
    const points = count * count * 10 * this.streak;
    this.score += points;
    const { left, top, cell } = this.layout();
    for (const c of full) {
      this.grid[c] = 0;
      this.clearing[c] = 1;
      this.particles.burst(left + ((c % SIZE) + 0.5) * cell, top + (Math.floor(c / SIZE) + 0.5) * cell, { count: 3, color: [COBALT, LIGHT, YELLOW], speed: 170, size: 6 });
    }
    this.popups.add(left + col * cell, top + row * cell, this.streak > 1 ? `+${points} ¡×${this.streak}!` : `+${points}`, COBALT, 40);
    this.api.play('coin', 0.9 + this.streak * 0.1);
  }

  protected step() {}

  override update(dt: number) {
    super.update(dt);
    for (const piece of this.tray) if (piece) piece.grow = damp(piece.grow, 1, 9, dt);
    this.clearing.forEach((value, i) => {
      this.clearing[i] = damp(value, 0, 6, dt);
    });
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height }: View) {
    // Fachada encalada con zócalo
    ctx.fillStyle = '#f7efdf';
    ctx.fillRect(0, 0, width, height);
    const band = 44;
    for (let x = 0; x < width; x += band) for (const y of [height - band]) at(ctx, x + band / 2, y + band / 2, () => tile(ctx, band, 1 + (Math.round(x / band) % 2) * 2));
    ctx.fillStyle = YELLOW;
    ctx.fillRect(0, height - band - 8, width, 8);
    const { cell, left, top, side, slots } = this.layout();
    roundRect(ctx, left - 14, top - 14, side + 28, side + 28, 4, COBALT);
    roundRect(ctx, left - 9, top - 9, side + 18, side + 18, 2, YELLOW);
    ctx.fillStyle = COBALT;
    ctx.fillRect(left - 3, top - 3, side + 6, side + 6);
    this.grid.forEach((tone, i) => {
      const [x, y] = [left + ((i % SIZE) + 0.5) * cell, top + (Math.floor(i / SIZE) + 0.5) * cell];
      ctx.fillStyle = (i + Math.floor(i / SIZE)) % 2 ? '#e3dccb' : '#ebe5d6';
      ctx.fillRect(x - cell / 2 + 1, y - cell / 2 + 1, cell - 2, cell - 2);
      if (tone > 0) at(ctx, x, y, () => tile(ctx, cell - 2, tone));
      const gone = this.clearing[i]!;
      if (gone > 0.03) {
        ctx.globalAlpha = gone;
        ctx.fillStyle = '#fff';
        ctx.fillRect(x - cell / 2, y - cell / 2, cell, cell);
        ctx.globalAlpha = 1;
      }
    });
    const target = this.target();
    if (target?.ok) {
      ctx.globalAlpha = 0.45;
      for (const [x, y] of target.piece.cells) at(ctx, left + (target.col + x + 0.5) * cell, top + (target.row + y + 0.5) * cell, () => tile(ctx, cell - 2, target.piece.tone));
      ctx.globalAlpha = 1;
    }
    slots.forEach((spot, i) => {
      const piece = this.tray[i];
      if (!piece || this.held?.slot === i) return;
      const small = Math.min(0.66, 2.5 / Math.max(piece.cols, piece.rows)) * cell * piece.grow;
      ctx.globalAlpha = this.fitsAnywhere(piece) ? 1 : 0.4;
      this.piece(ctx, piece, spot.x, spot.y, small);
      ctx.globalAlpha = 1;
    });
    if (target) this.piece(ctx, target.piece, target.x, target.y, cell);
    this.particles.render(ctx);
    this.popups.render(ctx);
  }

  private piece(ctx: CanvasRenderingContext2D, piece: Piece, x: number, y: number, cell: number) {
    const spot = ([cx, cy]: readonly [number, number]) => [x + (cx - piece.cols / 2 + 0.5) * cell, y + (cy - piece.rows / 2 + 0.5) * cell] as const;
    for (const item of piece.cells) {
      const [px, py] = spot(item);
      ctx.fillStyle = 'rgba(26,74,156,.25)';
      ctx.fillRect(px - cell / 2 + 3, py - cell / 2 + 5, cell, cell);
    }
    for (const item of piece.cells) at(ctx, ...spot(item), () => tile(ctx, cell - 1.5, piece.tone));
  }
}

/** Los cuatro dibujos del taller. */
function tile(ctx: CanvasRenderingContext2D, size: number, tone: number) {
  const h = size / 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(-h, -h, size, size);
  ctx.clip();
  ctx.fillStyle = tone === 3 ? COBALT : tone === 4 ? YELLOW : LIGHT;
  ctx.fillRect(-h, -h, size, size);
  const corners = [[-h, -h], [h, -h], [h, h], [-h, h]] as const;
  if (tone === 1) {
    for (const [x, y] of corners) {
      circle(ctx, x, y, size * 0.36, COBALT);
      circle(ctx, x, y, size * 0.2, YELLOW);
    }
    poly(ctx, [[0, -h * 0.62], [h * 0.3, 0], [0, h * 0.62], [-h * 0.3, 0]], COBALT);
    poly(ctx, [[-h * 0.62, 0], [0, h * 0.3], [h * 0.62, 0], [0, -h * 0.3]], COBALT);
  } else if (tone === 2) {
    for (let i = 0; i < 4; i++) at(ctx, 0, 0, () => {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(h * 0.8, -h * 0.35, h * 0.85, -h * 0.85);
      ctx.quadraticCurveTo(h * 0.1, -h * 0.8, 0, 0);
      paint(ctx, i % 2 ? COBALT : SKY);
    }, (i * Math.PI) / 2);
    circle(ctx, 0, 0, size * 0.1, YELLOW);
  } else if (tone === 3) {
    for (const [x, y] of corners) circle(ctx, x, y, size * 0.27, SKY);
    circle(ctx, 0, 0, size * 0.27, LIGHT);
    circle(ctx, 0, 0, size * 0.15, COBALT);
  } else {
    poly(ctx, [[0, -h], [h, 0], [0, h], [-h, 0]], LIGHT);
    poly(ctx, [[0, -h * 0.55], [h * 0.55, 0], [0, h * 0.55], [-h * 0.55, 0]], COBALT);
    line(ctx, [[-h, -h], [h, h]], 'rgba(26,74,156,.35)', 1.5);
  }
  ctx.strokeStyle = 'rgba(20,40,90,.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(-h, -h, size, size);
  ctx.restore();
}
