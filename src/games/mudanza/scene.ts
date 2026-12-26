import { at, BaseScene, circle, damp, ellipse, fitBoard, line, paint, poly, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { LEVELS } from './levels';

const INK = '#1b1b1b';
const PAPER = '#f7f3ea';
const YELLOW = '#ffcc00';
const BLUE = '#0057a8';
const CARD = '#d9b382';

interface Piece { x: number; y: number; px: number; py: number }
interface Step { x: number; y: number; box: number | null }

/** Empuja cada mueble hasta su hueco. Solo se empuja: nunca se tira. */
export class MudanzaScene extends BaseScene {
  private readonly walls: boolean[][];
  private readonly goals: { x: number; y: number }[] = [];
  private readonly boxes: Piece[] = [];
  private readonly par: number;
  private readonly cols: number;
  private readonly rows: number;
  private hero: Piece = { x: 1, y: 1, px: 1, py: 1 };
  private facing = 1;
  private history: Step[] = [];
  private moves = 0;
  private push = 0;
  private from: { x: number; y: number } | null = null;
  private path: [number, number][] = [];
  private pace = 0;

  constructor(api: SceneApi) {
    super(api);
    const level = LEVELS.find((item) => item.id === api.level) ?? LEVELS[0]!;
    this.par = level.par;
    this.rows = level.rows.length;
    this.cols = level.rows[0]!.length;
    this.walls = level.rows.map((row) => [...row].map((c) => c === '#'));
    level.rows.forEach((row, y) => [...row].forEach((c, x) => {
      if (c === '.') this.goals.push({ x, y });
      if (c === '$') this.boxes.push({ x, y, px: x, py: y });
      if (c === '@') this.hero = { x, y, px: x, py: y };
    }));
  }

  private board() {
    return fitBoard(this.api.view, this.cols, this.rows, { margin: 16, bottom: 62, max: 92 });
  }

  private buttons() {
    const { width, height, bottom } = this.api.view;
    return { undo: { x: width / 2 - 62, y: height - bottom - 38 }, reset: { x: width / 2 + 62, y: height - bottom - 38 } };
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type === 'down') {
      const { undo, reset } = this.buttons();
      if (Math.hypot(x - undo.x, y - undo.y) < 44) this.undo();
      else if (Math.hypot(x - reset.x, y - reset.y) < 44) while (this.history.length > 0) this.undo(true);
      else this.from = { x, y };
      return;
    }
    if (!this.from) return;
    const [dx, dy] = [x - this.from.x, y - this.from.y];
    const { cell } = this.board();
    if (type === 'move' && Math.max(Math.abs(dx), Math.abs(dy)) > cell * 0.55) {
      this.path = [];
      if (Math.abs(dx) > Math.abs(dy)) this.walk(Math.sign(dx), 0);
      else this.walk(0, Math.sign(dy));
      this.from = { x, y };
      this.pace = -1;
    } else if (type === 'up') {
      if (this.pace >= 0) this.go(x, y);
      this.from = null;
      this.pace = 0;
    } else if (type === 'cancel') this.from = null;
  }

  /** Un toque: camina hasta ahí, o empuja si se toca el mueble de al lado. */
  private go(x: number, y: number) {
    const cell = this.board().pick(x, y);
    if (!cell) return;
    const [dx, dy] = [cell.col - this.hero.x, cell.row - this.hero.y];
    if (Math.abs(dx) + Math.abs(dy) === 1) this.walk(dx, dy);
    else this.path = this.route(cell.col, cell.row);
  }

  private route(tx: number, ty: number): [number, number][] {
    const start = `${this.hero.x},${this.hero.y}`;
    const parent = new Map([[start, '']]);
    const queue: [number, number][] = [[this.hero.x, this.hero.y]];
    for (const [x, y] of queue) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const key = `${x + dx},${y + dy}`;
      if (parent.has(key) || this.walls[y + dy]?.[x + dx] !== false || this.boxAt(x + dx, y + dy) >= 0) continue;
      parent.set(key, `${x},${y}`);
      queue.push([x + dx, y + dy]);
    }
    const steps: [number, number][] = [];
    for (let key = `${tx},${ty}`; parent.has(key) && key !== start; key = parent.get(key)!) steps.unshift(key.split(',').map(Number) as [number, number]);
    return steps;
  }

  protected action(action: string, down: boolean) {
    if (!down) return;
    const move = ({ left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] } as Record<string, [number, number]>)[action];
    this.path = [];
    if (move) this.walk(...move);
    else if (action === 'undo') this.undo();
  }

  private boxAt(x: number, y: number) {
    return this.boxes.findIndex((box) => box.x === x && box.y === y);
  }

  private walk(dx: number, dy: number) {
    if (this.over) return;
    if (dx) this.facing = dx;
    const [x, y] = [this.hero.x + dx, this.hero.y + dy];
    if (this.walls[y]?.[x] !== false) return;
    const index = this.boxAt(x, y);
    if (index >= 0) {
      if (this.walls[y + dy]?.[x + dx] !== false || this.boxAt(x + dx, y + dy) >= 0) {
        this.api.play('hit', 1.4);
        return;
      }
      const box = this.boxes[index]!;
      box.x += dx;
      box.y += dy;
      this.push = 1;
      const placed = this.goals.some((goal) => goal.x === box.x && goal.y === box.y);
      this.api.play(placed ? 'coin' : 'bounce', placed ? 1 : 0.7);
    } else this.api.play('tap', 0.7);
    this.history.push({ x: this.hero.x, y: this.hero.y, box: index >= 0 ? index : null });
    this.hero.x = x;
    this.hero.y = y;
    this.moves += 1;
    if (this.boxes.some((box) => !this.goals.some((goal) => goal.x === box.x && goal.y === box.y))) return;
    const stars = this.moves <= this.par * 1.15 + 2 ? 3 : this.moves <= this.par * 1.7 + 6 ? 2 : 1;
    this.end('¡Todo en su sitio!', { delay: 1.1, outcome: 'won', stars, stats: [{ label: 'Pasos', value: String(this.moves) }, { label: 'Ideal', value: String(this.par) }] });
  }

  private undo(silent = false) {
    const last = this.history.pop();
    if (!last) return;
    if (last.box !== null) {
      this.boxes[last.box]!.x = this.hero.x;
      this.boxes[last.box]!.y = this.hero.y;
    }
    this.hero.x = last.x;
    this.hero.y = last.y;
    this.moves -= 1;
    this.path = [];
    if (!silent) this.api.play('tap', 0.5);
  }

  protected step(dt: number) {
    if (this.path.length === 0) return;
    this.pace += dt;
    if (this.pace < 0.11) return;
    this.pace = 0;
    const [x, y] = this.path.shift()!;
    this.walk(x - this.hero.x, y - this.hero.y);
  }

  override update(dt: number) {
    super.update(dt);
    this.push = damp(this.push, 0, 7, dt);
    for (const item of [this.hero, ...this.boxes]) {
      item.px = damp(item.px, item.x, 20, dt);
      item.py = damp(item.py, item.y, 20, dt);
    }
  }

  override hud() {
    return [{ label: 'Hoja', value: this.api.level }, { label: 'Pasos', value: String(this.moves) }, { label: 'Ideal', value: String(this.par) }];
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height }: View) {
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, width, height);
    const { cell, left, top, at: center } = this.board();
    for (let y = 0; y < this.rows; y++) for (let x = 0; x < this.cols; x++) {
      const [px, py] = [left + x * cell, top + y * cell];
      if (!this.walls[y]![x]) {
        ctx.fillStyle = (x + y) % 2 ? '#fff' : '#efe9db';
        ctx.fillRect(px, py, cell, cell);
        continue;
      }
      const inner = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].some(([dx, dy]) => this.walls[y + dy!]?.[x + dx!] === false);
      if (!inner) continue;
      ctx.fillStyle = INK;
      ctx.fillRect(px, py, cell + 0.5, cell + 0.5);
      if (this.walls[y + 1]?.[x] === false) {
        // Rayado de plano en el canto que mira al suelo
        ctx.fillStyle = PAPER;
        ctx.fillRect(px, py + cell * 0.7, cell + 0.5, cell * 0.3 - 3);
        for (let i = 0; i < 4; i++) line(ctx, [[px + (i + 0.2) * cell * 0.25, py + cell * 0.94], [px + (i + 0.9) * cell * 0.25, py + cell * 0.74]], INK, 2);
      }
    }
    for (const goal of this.goals) {
      const { x, y } = center(goal.x, goal.y);
      ctx.setLineDash([cell * 0.12, cell * 0.09]);
      ctx.strokeStyle = BLUE;
      ctx.lineWidth = 3.5;
      ctx.strokeRect(x - cell * 0.38, y - cell * 0.38, cell * 0.76, cell * 0.76);
      ctx.setLineDash([]);
      line(ctx, [[x, y - cell * 0.18], [x, y + cell * 0.14]], BLUE, 4);
      line(ctx, [[x - cell * 0.12, y + cell * 0.03], [x, y + cell * 0.16], [x + cell * 0.12, y + cell * 0.03]], BLUE, 4);
    }
    for (const [i, box] of this.boxes.entries()) {
      const { x, y } = center(box.px, box.py);
      const placed = this.goals.some((goal) => goal.x === box.x && goal.y === box.y);
      at(ctx, x, y, () => this.furniture(ctx, i, placed), 0, cell / 100);
    }
    const spot = center(this.hero.px, this.hero.py);
    at(ctx, spot.x, spot.y, () => this.mover(ctx), 0, (cell / 100) * this.facing, cell / 100);
    const { undo, reset } = this.buttons();
    for (const [button, label] of [[undo, '↶'], [reset, '⟲']] as const) {
      ctx.beginPath();
      ctx.roundRect(button.x - 48, button.y - 24, 96, 48, 24);
      paint(ctx, '#fff', INK, 3.5);
      text(ctx, label, button.x, button.y + 2, 30, INK);
    }
    this.particles.render(ctx);
  }

  private furniture(ctx: CanvasRenderingContext2D, kind: number, placed: boolean) {
    ctx.beginPath();
    ctx.roundRect(-42, -42, 84, 84, 5);
    paint(ctx, placed ? YELLOW : CARD, INK, 5);
    line(ctx, [[-42, -20], [42, -20]], INK, 3);
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.fillRect(-11, -40, 22, 20);
    // Cada caja lleva el dibujo de lo que hay dentro
    if (kind % 3 === 0) {
      poly(ctx, [[-14, -8], [14, -8], [22, 12], [-22, 12]], '#fff', INK, 4);
      line(ctx, [[0, 12], [0, 30]], INK, 5);
      line(ctx, [[-14, 31], [14, 31]], INK, 5);
    } else if (kind % 3 === 1) {
      line(ctx, [[-16, -10], [-16, 32]], INK, 5);
      line(ctx, [[-16, 12], [18, 12], [18, 32]], INK, 5);
    } else {
      ctx.beginPath();
      ctx.roundRect(-20, -10, 40, 40, 4);
      paint(ctx, '#fff', INK, 4);
      line(ctx, [[-20, 10], [20, 10]], INK, 4);
      circle(ctx, 0, 1, 3, INK);
      circle(ctx, 0, 20, 3, INK);
    }
    if (placed) {
      circle(ctx, 34, -34, 15, INK);
      line(ctx, [[27, -34], [32, -28], [41, -40]], YELLOW, 5);
    }
  }

  /** El muñeco del manual: línea negra, sin cara, muy dispuesto. */
  private mover(ctx: CanvasRenderingContext2D) {
    const step = Math.sin((this.hero.px + this.hero.py) * Math.PI) * 9;
    const lean = this.push * 8;
    ellipse(ctx, 0, 42, 26, 6, 'rgba(27,27,27,.18)');
    ctx.beginPath();
    ctx.moveTo(-17, 40 + Math.min(0, step));
    ctx.lineTo(-18, -8);
    ctx.quadraticCurveTo(0, -20, 18, -8);
    ctx.lineTo(17, 40 - Math.max(0, step));
    ctx.lineTo(3, 40);
    ctx.lineTo(0, 20);
    ctx.lineTo(-3, 40);
    ctx.closePath();
    paint(ctx, '#fff', INK, 5);
    line(ctx, [[14, -2], [26 + lean, 6 - lean * 0.5]], INK, 6);
    line(ctx, [[-14, -2], [-20 + lean * 2, 14 - lean]], INK, 6);
    circle(ctx, lean * 0.4, -26, 19, INK);
    circle(ctx, lean * 0.4, -26, 14.5, '#fff');
    ctx.beginPath();
    ctx.arc(lean * 0.4, -28, 17, Math.PI, 0);
    ctx.closePath();
    paint(ctx, BLUE, INK, 4);
    line(ctx, [[lean * 0.4 + 4, -28], [lean * 0.4 + 27, -28]], INK, 5);
  }
}
