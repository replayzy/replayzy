import { circle, damp, glow, Particles, roundRect, TAU } from '@/game-kit';
import type { PointerInput, Scene, SceneApi, View } from '@/game-kit';
import { getPuzzle, LEVEL_COUNT, starsFor } from './generator';
import type { Puzzle } from './generator';
import { BLUE, DX, DY, flipMirror, GREEN, isSolved, RED, trace } from './optics';
import type { Beam, Board, Cell, Light, Trace } from './optics';

const LIGHTS: Record<Light, string> = {
  1: '#ff3b5c', 2: '#3ddc84', 3: '#ffd93b', 4: '#4d8dff', 5: '#ff6bf0', 6: '#1ad4f5', 7: '#ffffff',
};
const colorOf = (light: Light) => LIGHTS[light] ?? '#6b7290';

export class PrismaliaScene implements Scene {
  private readonly api: SceneApi;
  private readonly level: number;
  private readonly puzzle: Puzzle;
  private readonly particles = new Particles();
  private board: Board;
  private light: Trace;
  /** Ángulo dibujado de cada espejo: persigue al real para animar el giro. */
  private angles: number[];
  private moves = 0;
  private cursor: number | null = null;
  private keyboard = false;
  private solvedFor = 0;
  private clock = 0;

  constructor(api: SceneApi) {
    this.api = api;
    this.level = Number(api.level) || 1;
    this.puzzle = getPuzzle(this.level);
    this.board = this.puzzle.board;
    this.light = trace(this.board);
    this.angles = this.board.cells.map((cell) => (cell.kind === 'mirror' && cell.flip ? Math.PI / 4 : -Math.PI / 4));
  }

  private layout() {
    const { view } = this.api;
    const side = Math.min(view.width - 28, view.height - view.top - 36);
    const cell = side / this.board.size;
    return { cell, left: (view.width - side) / 2, top: view.top + (view.height - view.top - side) / 2 };
  }

  private center(index: number) {
    const { cell, left, top } = this.layout();
    return { x: left + ((index % this.board.size) + 0.5) * cell, y: top + (Math.floor(index / this.board.size) + 0.5) * cell };
  }

  onPointer({ type, x, y }: PointerInput) {
    const { cell, left, top } = this.layout();
    const col = Math.floor((x - left) / cell);
    const row = Math.floor((y - top) / cell);
    const { size } = this.board;
    const inside = col >= 0 && row >= 0 && col < size && row < size;
    this.keyboard = false;
    this.cursor = inside ? row * size + col : null;
    if (type === 'down' && this.cursor !== null) this.flip(this.cursor);
  }

  onAction(action: string, down: boolean) {
    if (!down) return;
    const { size } = this.board;
    this.keyboard = true;
    const at = this.cursor ?? this.board.cells.findIndex((cell) => cell.kind === 'mirror');
    if (action === 'flip') {
      this.cursor = at;
      this.flip(at);
      return;
    }
    const step = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[action];
    if (!step) return;
    const col = (at % size + step[0]! + size) % size;
    const row = (Math.floor(at / size) + step[1]! + size) % size;
    this.cursor = this.cursor === null ? at : row * size + col;
  }

  private flip(index: number) {
    if (this.solvedFor > 0 || this.board.cells[index]?.kind !== 'mirror') return;
    const litBefore = this.litTargets();
    this.board = flipMirror(this.board, index);
    this.light = trace(this.board);
    this.moves += 1;
    const lit = this.litTargets();
    this.api.play(lit > litBefore ? 'catch' : 'tap', 1 + lit * 0.12);
    if (!isSolved(this.board, this.light)) return;
    this.solvedFor = 0.001;
    this.board.cells.forEach((cell, i) => {
      if (cell.kind === 'target') this.particles.burst(this.center(i).x, this.center(i).y, { count: 26, color: [colorOf(cell.need), '#fff'], speed: 220, size: 5, life: 0.9 });
    });
  }

  private litTargets() {
    return this.board.cells.filter((cell, i) => cell.kind === 'target' && this.light.received.get(i) === cell.need).length;
  }

  update(dt: number) {
    this.clock += dt;
    this.particles.update(dt);
    this.board.cells.forEach((cell, i) => {
      if (cell.kind === 'mirror') this.angles[i] = damp(this.angles[i]!, cell.flip ? Math.PI / 4 : -Math.PI / 4, 18, dt);
    });
    if (this.solvedFor > 0) {
      this.solvedFor += dt;
      if (this.solvedFor > 1.1) this.finish();
    }
  }

  private finish() {
    const { par } = this.puzzle;
    const stars = starsFor(this.moves, par);
    this.api.finish({
      outcome: 'won',
      headline: this.level === LEVEL_COUNT ? '¡Dominas la luz!' : '¡Todo iluminado!',
      detail: stars < 3 ? `Se puede resolver en ${par} giros.` : 'Solución perfecta: no se puede hacer en menos.',
      stars,
      stats: [{ label: 'Giros', value: String(this.moves) }, { label: 'Mínimo', value: String(par) }],
    });
  }

  hud() {
    const targets = this.board.cells.filter((cell) => cell.kind === 'target').length;
    return [
      { label: 'Nivel', value: String(this.level) },
      { label: 'Giros', value: `${this.moves}/${this.puzzle.par}`, hot: this.moves <= this.puzzle.par },
      { label: 'Cristales', value: `${this.litTargets()}/${targets}` },
    ];
  }

  render(ctx: CanvasRenderingContext2D, view: View) {
    const backdrop = ctx.createRadialGradient(view.width / 2, view.height * 0.55, 40, view.width / 2, view.height * 0.55, view.height * 0.8);
    backdrop.addColorStop(0, '#251d4d');
    backdrop.addColorStop(1, '#0e0b22');
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, view.width, view.height);

    const { cell, left, top } = this.layout();
    const { cells, size } = this.board;
    cells.forEach((item, i) => {
      const x = left + (i % size) * cell;
      const y = top + Math.floor(i / size) * cell;
      const mirror = item.kind === 'mirror';
      const active = i === this.cursor && (mirror || this.keyboard);
      roundRect(ctx, x + 3, y + 3, cell - 6, cell - 6, cell * 0.16, active ? 'rgba(255,255,255,.2)' : mirror ? 'rgba(255,255,255,.1)' : 'rgba(255,255,255,.035)');
      if (active && this.keyboard) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 5, y + 5, cell - 10, cell - 10);
      }
    });
    this.renderBeams(ctx, cell);
    cells.forEach((item, i) => this.renderCell(ctx, item, i, cell));
    this.particles.render(ctx);
  }

  private renderBeams(ctx: CanvasRenderingContext2D, cell: number) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    const pulse = 1 + Math.sin(this.clock * 6) * 0.08;
    const draw = (beam: Beam, width: number, alpha: number, color: string) => {
      const from = this.center(beam.y * this.board.size + beam.x);
      const reach = beam.exits ? cell * 0.48 : cell;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(from.x + DX[beam.dir] * reach, from.y + DY[beam.dir] * reach);
      ctx.stroke();
    };
    for (const beam of this.light.beams) {
      draw(beam, cell * 0.24 * pulse, 0.16, colorOf(beam.light));
      draw(beam, cell * 0.09, 0.85, colorOf(beam.light));
      draw(beam, cell * 0.025, 0.6, '#ffffff');
    }
    ctx.restore();
  }

  private renderCell(ctx: CanvasRenderingContext2D, item: Cell, index: number, cell: number) {
    const { x, y } = this.center(index);
    if (item.kind === 'source') {
      const angle = Math.atan2(DY[item.dir], DX[item.dir]);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      roundRect(ctx, -cell * 0.3, -cell * 0.27, cell * 0.54, cell * 0.54, cell * 0.12, '#e9ecfa');
      roundRect(ctx, cell * 0.14, -cell * 0.15, cell * 0.2, cell * 0.3, cell * 0.05, '#aeb6d6');
      circle(ctx, -cell * 0.03, 0, cell * 0.16, colorOf(item.light));
      ctx.restore();
    } else if (item.kind === 'target') {
      this.renderTarget(ctx, x, y, cell, item.need, this.light.received.get(index) ?? 0);
    } else if (item.kind === 'mirror') {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(this.angles[index]!);
      const length = cell * 0.76;
      const thick = cell * 0.13;
      roundRect(ctx, -length / 2, -thick / 2, length, thick, thick / 2, item.split ? 'rgba(200,170,255,.55)' : '#e9ecfa');
      if (item.split) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.strokeRect(-length / 2, -thick / 2, length, thick);
        ctx.setLineDash([]);
      } else {
        roundRect(ctx, -length / 2 + 3, -thick / 2 + 2, length - 6, thick * 0.3, 2, '#fff');
      }
      circle(ctx, 0, 0, cell * 0.07, '#6b5bd6');
      ctx.restore();
    }
  }

  /** Cristal con un punto por cada color que necesita: se entiende también sin distinguir colores. */
  private renderTarget(ctx: CanvasRenderingContext2D, x: number, y: number, cell: number, need: Light, got: Light) {
    const lit = need === got;
    const r = cell * 0.33;
    if (lit) glow(ctx, x, y, cell * (0.8 + Math.sin(this.clock * 4) * 0.05), colorOf(need));
    ctx.beginPath();
    for (let i = 0; i < 6; i++) ctx.lineTo(x + Math.cos((i / 6) * TAU + Math.PI / 6) * r, y + Math.sin((i / 6) * TAU + Math.PI / 6) * r);
    ctx.closePath();
    ctx.fillStyle = lit ? colorOf(need) : '#17122f';
    ctx.fill();
    ctx.lineWidth = cell * 0.055;
    ctx.strokeStyle = colorOf(need);
    ctx.stroke();
    const parts = [RED, GREEN, BLUE].filter((part) => need & part);
    parts.forEach((part, i) => {
      const px = x + (i - (parts.length - 1) / 2) * cell * 0.17;
      circle(ctx, px, y, cell * 0.075, '#0e0b22');
      circle(ctx, px, y, cell * 0.055, got & part ? '#fff' : colorOf(part));
    });
    if (got & ~need) {
      // Sobra un color: aspa roja encima.
      ctx.strokeStyle = '#ff3b5c';
      ctx.lineWidth = cell * 0.05;
      ctx.beginPath();
      ctx.moveTo(x - r * 0.75, y - r * 0.75);
      ctx.lineTo(x + r * 0.75, y + r * 0.75);
      ctx.stroke();
    }
  }
}
