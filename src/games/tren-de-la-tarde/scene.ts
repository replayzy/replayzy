import { at, BaseScene, circle, damp, ellipse, fitBoard, line, paint, poly, roundRect } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';

const INK = '#13233a';
const CREAM = '#f6e7c6';
const RED = '#c8402e';
const GREEN = '#6f8f55';
const GOLD = '#e5a93b';
const COLS = 15;
const ROWS = 11;
type Cell = readonly [number, number];
const DIRS: Record<string, Cell> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

/** Cada pasajero añade un vagón: no te cruces con tu propia cola. */
export class TrenDeLaTardeScene extends BaseScene {
  private readonly cols: number;
  private readonly rows: number;
  /** De la locomotora al último vagón; el extra final sirve para interpolar. */
  private cars: Cell[];
  private dir: Cell = [1, 0];
  private queue: Cell[] = [];
  private t = 0;
  private stop: Cell = [0, 0];
  private express: { cell: Cell; left: number } | null = null;
  private people = 0;
  /** Vagones que faltan por enganchar. */
  private hitch = 0;
  private start: { x: number; y: number } | null = null;
  private started = false;
  private puff = 0;

  constructor(api: SceneApi) {
    super(api);
    const tall = api.view.height > api.view.width;
    this.cols = tall ? ROWS : COLS;
    this.rows = tall ? COLS : ROWS;
    const y = Math.floor(this.rows / 2);
    this.cars = [[4, y], [3, y], [2, y], [1, y]];
    this.stop = this.free();
  }

  private free(): Cell {
    const open: Cell[] = [];
    for (let x = 0; x < this.cols; x++) for (let y = 0; y < this.rows; y++) {
      const used = this.cars.some(([cx, cy]) => cx === x && cy === y) || (this.stop[0] === x && this.stop[1] === y);
      const head = this.cars[0]!;
      if (!used && Math.abs(head[0] - x) + Math.abs(head[1] - y) > 2) open.push([x, y]);
    }
    return open[Math.floor(this.rng() * open.length)] ?? [0, 0];
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type === 'down') this.start = { x, y };
    else if (type === 'move' && this.start) {
      const [dx, dy] = [x - this.start.x, y - this.start.y];
      if (Math.hypot(dx, dy) < 22) return;
      this.steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
      this.start = { x, y };
    } else if (type !== 'move') this.start = null;
  }

  protected action(action: string, down: boolean) {
    if (down) this.steer(action);
  }

  private steer(name: string) {
    const next = DIRS[name];
    if (!next) return;
    this.started = true;
    const last = this.queue.at(-1) ?? this.dir;
    if (this.queue.length < 2 && next[0] !== -last[0] && next[1] !== -last[1]) {
      this.queue.push(next);
      this.api.play('tap', 0.7);
    }
  }

  protected step(dt: number) {
    if (!this.started) return;
    if (this.express) {
      this.express.left -= dt;
      if (this.express.left <= 0) this.express = null;
    }
    this.t += dt * Math.min(9.5, 4.6 + this.people * 0.13);
    while (this.t >= 1 && !this.over) {
      this.t -= 1;
      this.advance();
    }
  }

  private advance() {
    this.dir = this.queue.shift() ?? this.dir;
    const [hx, hy] = this.cars[0]!;
    const next: Cell = [hx + this.dir[0], hy + this.dir[1]];
    const out = next[0] < 0 || next[1] < 0 || next[0] >= this.cols || next[1] >= this.rows;
    const bump = this.cars.slice(0, -2).some(([x, y]) => x === next[0] && y === next[1]);
    if (out || bump) {
      this.t = 0;
      this.api.play('hit', 0.7);
      this.shake.add(14);
      const { x, y } = this.grid().at(hx, hy);
      this.particles.burst(x, y, { count: 26, color: [CREAM, '#fff', INK], speed: 260, size: 11 });
      this.end('Fin de trayecto', { score: this.score, detail: out ? 'Se acabaron las vías: gira antes del borde.' : 'Deja siempre una salida libre a la cola.', stats: [{ label: 'Pasajeros', value: String(this.people) }, { label: 'Vagones', value: String(this.cars.length - 2) }] });
      return;
    }
    this.cars.unshift(next);
    const here = (cell: Cell) => cell[0] === next[0] && cell[1] === next[1];
    const { x, y } = this.grid().at(...next);
    if (here(this.stop)) {
      this.people += 1;
      this.score += this.mode('mercancias') ? 20 : 10;
      this.stop = this.free();
      this.api.play('coin', 0.9 + (this.people % 8) * 0.06);
      this.popups.add(x, y - 24, this.mode('mercancias') ? '+20' : '+10', CREAM, 26);
      if (this.mode('mercancias')) this.hitch += 2;
      if (this.people % (this.mode('expreso') ? 1 : 5) === 0) this.express = { cell: this.free(), left: 7 };
      return;
    }
    if (this.express && here(this.express.cell)) {
      const bonus = 20 + Math.ceil(this.express.left) * 5;
      this.score += bonus;
      this.express = null;
      this.api.play('lap');
      this.popups.add(x, y - 24, `+${bonus}`, GOLD, 32);
    }
    if (this.hitch > 0) this.hitch -= 1;
    else this.cars.pop();
  }

  private grid() {
    return fitBoard(this.api.view, this.cols, this.rows, { margin: 18, max: 62 });
  }

  override update(dt: number) {
    super.update(dt);
    this.puff = damp(this.puff, 0, 2, dt);
  }

  override hud() {
    return [...this.scoreHud(), { label: 'Pasajeros', value: String(this.people) }];
  }

  /** Posición suavizada de un vagón: los giros salen redondos. */
  private place(i: number) {
    const [a, b, c] = [this.cars[i + 1] ?? this.cars[i]!, this.cars[i]!, this.cars[i - 1] ?? (this.over ? this.cars[i]! : ([this.cars[i]![0] + this.dir[0], this.cars[i]![1] + this.dir[1]] as Cell))];
    const t = this.t;
    const from = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as const;
    const to = i === 0 && this.over ? b : ([(b[0] + c[0]) / 2, (b[1] + c[1]) / 2] as const);
    const mix = (p: number, q: number, r: number) => (1 - t) ** 2 * p + 2 * t * (1 - t) * q + t * t * r;
    const slope = (p: number, q: number, r: number) => (1 - t) * (q - p) + t * (r - q);
    const { x, y } = this.grid().at(mix(from[0], b[0], to[0]), mix(from[1], b[1], to[1]));
    return { x, y, angle: Math.atan2(slope(from[1], b[1], to[1]), slope(from[0], b[0], to[0])) };
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height }: View) {
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, width, height);
    // Franjas de velocidad del cartel
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = [RED, GOLD, '#1d3454'][i % 3]!;
      ctx.fillRect(0, height * 0.12 + i * height * 0.1, width, i % 3 === 2 ? 26 : 6);
    }
    const { cell, left, top, at: spot } = this.grid();
    const [w, h] = [cell * this.cols, cell * this.rows];
    roundRect(ctx, left - 12, top - 12, w + 24, h + 24, 8, CREAM);
    ctx.fillStyle = GREEN;
    ctx.fillRect(left, top, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top, w, h);
    ctx.clip();
    // Campos de labor vistos desde el aire
    for (let y = 0; y < this.rows; y++) for (let x = 0; x < this.cols; x++) {
      const field = (Math.floor(x / 3) * 5 + Math.floor(y / 3) * 3) % 4;
      const shade = [['#7a9a5d', '#74945a'], ['#8aa663', '#849f5f'], ['#6b8a53', '#66844f'], ['#9aa85c', '#93a158']][field]![(x + y) % 2]!;
      ctx.fillStyle = shade;
      ctx.fillRect(left + x * cell, top + y * cell, cell + 1, cell + 1);
    }
    for (let i = 0; i < 16; i++) {
      const { x, y } = spot(((i * 37) % (this.cols * 10)) / 10, ((i * 53) % (this.rows * 10)) / 10);
      ellipse(ctx, x + 3, y + 4, 9, 7, 'rgba(19,35,58,.18)');
      circle(ctx, x, y, 7 + (i % 3) * 2, '#4c6d41');
    }
    this.station(ctx, this.stop, cell, false);
    if (this.express) this.station(ctx, this.express.cell, cell, true);
    // Vía recién tendida bajo el tren
    const count = this.cars.length - 1;
    const track = Array.from({ length: count }, (_, i) => this.place(i));
    const rail = track.map(({ x, y }) => [x, y] as const);
    line(ctx, rail, 'rgba(19,35,58,.28)', cell * 0.62);
    for (let i = count - 1; i >= 0; i--) {
      const { x, y, angle } = track[i]!;
      at(ctx, x, y, () => (i === 0 ? engine(ctx) : wagon(ctx, i)), angle, cell / 50);
    }
    const head = track[0]!;
    for (let i = 0; i < 5; i++) {
      const k = (this.time * 1.4 + i / 5) % 1;
      const back = k * cell * 1.5;
      ctx.globalAlpha = (1 - k) * 0.85;
      circle(ctx, head.x + Math.cos(head.angle) * (cell * 0.22 - back), head.y + Math.sin(head.angle) * (cell * 0.22 - back) - k * 12, 4 + k * cell * 0.24, '#fff');
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    this.particles.render(ctx);
    this.popups.render(ctx);
    if (!this.started) {
      const { x, y } = spot(4, Math.floor(this.rows / 2));
      for (const [dx, dy] of Object.values(DIRS)) if (dx !== -1) at(ctx, x + dx * cell * 1.5 + Math.sin(this.time * 5) * dx * 5, y + dy * cell * 1.5 + Math.sin(this.time * 5) * dy * 5, () => poly(ctx, [[-9, -13], [13, 0], [-9, 13]], CREAM, INK, 4), Math.atan2(dy, dx));
    }
  }

  private station(ctx: CanvasRenderingContext2D, cell: Cell, size: number, gold: boolean) {
    const { x, y } = this.grid().at(...cell);
    const hop = Math.abs(Math.sin(this.time * 5)) * 5;
    at(ctx, x, y, () => {
      circle(ctx, 0, 0, 24 + Math.sin(this.time * 5) * 2, gold ? GOLD : CREAM);
      ellipse(ctx, 0, 15, 12, 4, 'rgba(19,35,58,.3)');
      if (gold) {
        // La saca del correo
        at(ctx, 0, -hop, () => {
          ctx.beginPath();
          ctx.moveTo(-6, -13);
          ctx.quadraticCurveTo(-20, 14, 0, 15);
          ctx.quadraticCurveTo(20, 14, 6, -13);
          ctx.closePath();
          paint(ctx, '#8a5a34', INK, 3);
          line(ctx, [[-7, -10], [7, -10]], RED, 4);
          ctx.beginPath();
          ctx.roundRect(-8, -1, 16, 10, 1);
          paint(ctx, CREAM, INK, 2);
        });
        return;
      }
      at(ctx, 0, -hop, () => {
        ctx.beginPath();
        ctx.roundRect(-8, -4, 16, 18, 5);
        paint(ctx, [RED, '#2f6f8f', '#7a4a80'][this.people % 3]!, INK, 3);
        circle(ctx, 0, -10, 8.5, INK);
        circle(ctx, 0, -10, 6, '#f0c8a0');
        line(ctx, [[-10, -14], [10, -14]], INK, 4);
        ctx.fillStyle = INK;
        ctx.fillRect(-6, -21, 12, 8);
        ctx.beginPath();
        ctx.roundRect(8, 4, 9, 9, 2);
        paint(ctx, GOLD, INK, 2.5);
      });
    }, 0, size / 54);
  }
}

function engine(ctx: CanvasRenderingContext2D) {
  ctx.beginPath();
  ctx.roundRect(-25, -14, 50, 28, [5, 14, 14, 5]);
  paint(ctx, RED, INK, 3.5);
  ctx.fillStyle = GOLD;
  ctx.fillRect(-4, -12, 4, 24);
  ctx.beginPath();
  ctx.roundRect(-24, -16, 18, 32, 3);
  paint(ctx, INK);
  ctx.beginPath();
  ctx.roundRect(-20, -11, 10, 22, 2);
  paint(ctx, CREAM);
  circle(ctx, 11, 0, 6.5, INK);
  circle(ctx, 11, 0, 3, GOLD);
  for (const s of [-1, 1]) circle(ctx, 22, s * 8, 3, '#fff3c0');
}

function wagon(ctx: CanvasRenderingContext2D, i: number) {
  const color = ['#2f6f8f', GOLD, '#7a4a80', '#3f7d5a'][i % 4]!;
  line(ctx, [[20, 0], [28, 0]], INK, 5);
  ctx.beginPath();
  ctx.roundRect(-21, -13, 42, 26, 5);
  paint(ctx, color, INK, 3.5);
  ctx.beginPath();
  ctx.roundRect(-15, -8, 30, 16, 3);
  paint(ctx, CREAM);
  for (const x of [-9, 0, 9]) circle(ctx, x, 0, 3, INK);
}
