import { at, BaseScene, circle, clamp, damp, ellipse, line, paint, poly, rivalFace, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';

const YELLOW = '#ffcd00';
const BLACK = '#17181a';
const ROAD = '#3c4046';
const BLUE = '#1f6fd0';
const GREEN = '#58b54a';
const RED = '#e02b20';
const COLS = 9;
/** Largo de la vuelta que da el tráfico, en casillas. */
const LOOP = 14;

type Kind = 'grass' | 'road' | 'river' | 'rail';
interface Lane { kind: Kind; speed: number; items: { x: number; w: number; look: number }[]; trees: number[]; phase: number; crumb: number | null }

/** Calles, vías y ríos sin fin. Un toque, un paso. */
export class CruzaPatoScene extends BaseScene {
  private readonly lanes: Lane[] = [];
  private row = 0;
  private col = 4;
  private hop = { x: 4, y: 0, t: 1 };
  private face = 0;
  private camera = -2;
  private best = 0;
  private crumbs = 0;
  private start: { x: number; y: number } | null = null;
  private clock = 0;
  private fate: 'splat' | 'splash' | null = null;

  constructor(api: SceneApi) {
    super(api);
    this.grow(24);
  }

  private grow(until: number) {
    while (this.lanes.length < until) {
      const i = this.lanes.length;
      if (i < 3) {
        this.lanes.push({ kind: 'grass', speed: 0, items: [], trees: i === 0 ? [0, 1, 7, 8] : [], phase: 0, crumb: null });
        continue;
      }
      const hard = clamp(i / 130, 0, 1);
      const kind = this.mode('asfalto') ? 'road' : this.rng() < (this.mode('rio') ? 0.12 : 0.55) ? 'road' : this.rng() < (this.mode('rio') ? 0.9 : 0.62) ? 'river' : 'rail';
      const size = kind === 'rail' ? 1 : (this.mode('asfalto') ? 2 : 1) + Math.floor(this.rng() * (2 + hard * 2));
      let way = this.rng() < 0.5 ? 1 : -1;
      for (let n = 0; n < size; n++) {
        way = this.rng() < 0.7 ? -way : way;
        const speed = way * (kind === 'river' ? 0.9 + this.rng() * (0.8 + hard * 0.7) : 1.4 + this.rng() * (1.5 + hard * 2));
        const items: Lane['items'] = [];
        if (kind !== 'rail') for (let x = 0; x < LOOP - 3;) {
          const w = kind === 'river' ? 2.4 + Math.floor(this.rng() * 2) : this.rng() < 0.25 ? 2.1 : 1.3;
          items.push({ x, w, look: Math.floor(this.rng() * 5) });
          x += w + (kind === 'river' ? 1.3 + this.rng() * (1 + hard * 0.6) : 2.4 + this.rng() * (2.6 - hard * 1.2));
        }
        this.lanes.push({ kind, speed: kind === 'rail' ? way * 26 : speed, items, trees: [], phase: this.rng() * 6, crumb: kind === 'road' && this.rng() < 0.35 ? Math.floor(this.rng() * COLS) : null });
      }
      for (let n = 0; n < 1 + Math.floor(this.rng() * 2); n++) {
        const trees = [...Array(COLS).keys()].filter(() => this.rng() < 0.24).slice(0, 4);
        this.lanes.push({ kind: 'grass', speed: 0, items: [], trees, phase: 0, crumb: this.rng() < 0.3 ? 4 : null });
      }
    }
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type === 'down') this.start = { x, y };
    else if (type === 'up' && this.start) {
      const [dx, dy] = [x - this.start.x, y - this.start.y];
      this.start = null;
      if (Math.hypot(dx, dy) < 26) this.go('up');
      else this.go(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
    }
  }

  protected action(action: string, down: boolean) {
    if (down) this.go(action);
  }

  private go(action: string) {
    const [dx, dy] = ({ left: [-1, 0], right: [1, 0], up: [0, 1], down: [0, -1], tap: [0, 1] } as Record<string, [number, number]>)[action] ?? [0, 0];
    if (dx === 0 && dy === 0) return;
    const row = this.row + dy;
    // Sobre un tronco la posición no es entera: al dejarlo se cuadra.
    const lane = this.lanes[row];
    const col = lane?.kind === 'river' ? this.col + dx : Math.round(this.col + dx);
    this.face = { left: -Math.PI / 2, right: Math.PI / 2, up: 0, down: Math.PI, tap: 0 }[action as 'up'] ?? 0;
    if (!lane || row < 0 || row < this.best - 4 || col < -0.4 || col > COLS - 0.6 || lane.trees.includes(col)) {
      this.api.play('tap', 0.5);
      return;
    }
    this.hop = { x: this.col, y: this.row, t: 0 };
    this.row = row;
    this.col = col;
    this.api.play('jump', 1.2 + this.rng() * 0.2);
    if (row > this.best) {
      this.best = row;
      this.score = this.best + this.crumbs * 5;
      this.grow(row + 24);
    }
    if (lane.crumb !== null && Math.abs(lane.crumb - col) < 0.6) {
      lane.crumb = null;
      this.crumbs += 1;
      this.score = this.best + this.crumbs * 5;
      this.api.play('coin');
    }
  }

  private place(lane: Lane, x: number) {
    return ((((x + lane.speed * this.clock) % LOOP) + LOOP) % LOOP) - 3;
  }

  /** El tren pasa cada pocos segundos; antes suena y parpadea. */
  private train(lane: Lane) {
    const t = (this.clock + lane.phase) % 6;
    return { warn: t > 3.4 && t < 5.6, x: t > 4.8 ? (t - 4.8) * 26 : null };
  }

  protected step(dt: number) {
    this.clock += dt;
    this.hop.t = Math.min(1, this.hop.t + dt * 7.5);
    const lane = this.lanes[this.row]!;
    const landed = this.hop.t > 0.6;
    if (lane.kind === 'river' && landed) {
      const log = lane.items.find((item) => {
        const x = this.place(lane, item.x);
        return this.col + 0.5 > x - 0.1 && this.col + 0.5 < x + item.w + 0.1;
      });
      if (!log) {
        this.lose('splash');
        return;
      }
      this.col += lane.speed * dt;
      if (this.col < -0.7 || this.col > COLS - 0.3) this.lose('splash');
    } else if (lane.kind === 'road') {
      if (lane.items.some((item) => {
        const x = this.place(lane, item.x);
        return this.col + 0.76 > x && this.col + 0.24 < x + item.w;
      })) this.lose('splat');
    } else if (lane.kind === 'rail') {
      const { x } = this.train(lane);
      if (x !== null && x > this.col - 1 && x < this.col + 12) this.lose('splat');
    }
  }

  private lose(how: 'splat' | 'splash') {
    this.fate = how;
    this.shake.add(how === 'splat' ? 14 : 6);
    this.api.play('hit', how === 'splat' ? 1.2 : 0.7);
    this.end(how === 'splash' ? '¡Al agua, pato!' : '¡Ceda el paso!', { score: this.score, detail: how === 'splash' ? 'Los patos nadan, pero este lleva los zapatos nuevos.' : undefined, stats: [{ label: 'Pasos', value: String(this.best) }, { label: 'Migas de pan', value: String(this.crumbs) }] });
  }

  override update(dt: number) {
    super.update(dt);
    if (this.over) this.clock += dt * 0.4;
    this.camera = damp(this.camera, this.row - 2.6, 5, dt);
  }

  ghost() {
    return [this.row, this.col];
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height, bottom }: View) {
    const cell = clamp(Math.min(width / COLS, (height - bottom) / 8.6), 34, 78);
    const left = (width - cell * COLS) / 2;
    ctx.fillStyle = GREEN;
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    this.shake.apply(ctx);
    const y0 = height - bottom - cell;
    const rowY = (row: number) => y0 - (row - this.camera) * cell;
    const first = Math.max(0, Math.floor(this.camera) - 2);
    const last = Math.min(this.lanes.length - 1, Math.ceil(this.camera + height / cell) + 1);
    for (let row = last; row >= first; row--) this.ground(ctx, this.lanes[row]!, row, rowY(row), left, cell, width);
    if (first === 0) {
      ctx.fillStyle = '#4aa33e';
      ctx.fillRect(0, rowY(-1) , width, height);
    }
    for (let row = last; row >= first; row--) {
      const lane = this.lanes[row]!;
      const y = rowY(row);
      if (lane.kind === 'river') this.traffic(ctx, lane, y, left, cell);
      if (row === this.row && this.fate !== 'splash') this.duck(ctx, left, cell, rowY);
      if (lane.kind === 'road') this.traffic(ctx, lane, y, left, cell);
      for (const tree of lane.trees) at(ctx, left + (tree + 0.5) * cell, y + cell * 0.82, () => sign(ctx, (tree + row) % 4), 0, cell / 70);
      if (lane.crumb !== null) at(ctx, left + (lane.crumb + 0.5) * cell, y + cell * 0.55 + Math.sin(this.time * 4) * 3, () => {
        ctx.beginPath();
        ctx.moveTo(-15, 12);
        ctx.lineTo(-15, -4);
        ctx.quadraticCurveTo(-20, -16, 0, -15);
        ctx.quadraticCurveTo(20, -16, 15, -4);
        ctx.lineTo(15, 12);
        ctx.closePath();
        paint(ctx, '#ffe2a6', '#a8642a', 4);
      }, 0, cell / 70);
      if (lane.kind === 'rail') {
        const { x } = this.train(lane);
        if (x !== null) for (let i = 0; i < 6; i++) {
          const tx = lane.speed > 0 ? left + (x - 2 - i * 2) * cell : left + (COLS - x + 1 + i * 2) * cell;
          at(ctx, tx, y + cell * 0.5, () => wagon(ctx, i === 0), 0, (cell / 70) * Math.sign(lane.speed), cell / 70);
        }
      }
    }
    if (this.fate === 'splash') {
      const [x, y] = [left + (this.col + 0.5) * cell, rowY(this.row) + cell * 0.55];
      for (let i = 0; i < 3; i++) ellipse(ctx, x, y, cell * (0.3 + i * 0.22 + (this.time % 1) * 0.2), cell * (0.16 + i * 0.1), null, 'rgba(255,255,255,.7)', 4);
      line(ctx, [[x - 9, y - 6], [x - 4, y - 16]], YELLOW, 6);
    }
    for (const rival of this.api.rivals()) rivalFace(ctx, rival, left + (rival.pos[1]! + 0.5) * cell, rowY(rival.pos[0]!) + cell / 2, 17);
    this.particles.render(ctx);
    ctx.restore();
    // Fuera de la calzada: arcenes con bandas de obra
    if (left > 30) for (const s of [0, 1]) {
      const x = s ? left + cell * COLS : left - 16;
      for (let y = -40 - ((this.camera * cell) % 48) * -1; y < height + 40; y += 24) {
        ctx.fillStyle = Math.round((y - ((this.camera * cell) % 48)) / 24) % 2 ? YELLOW : BLACK;
        ctx.fillRect(x, y, 16, 24);
      }
    }
  }

  private ground(ctx: CanvasRenderingContext2D, lane: Lane, row: number, y: number, left: number, cell: number, width: number) {
    const h = cell + 1;
    if (lane.kind === 'grass') {
      ctx.fillStyle = row % 2 ? GREEN : '#62c053';
      ctx.fillRect(0, y, width, h);
      for (let i = 0; i < 6; i++) line(ctx, [[((i * 197 + row * 71) % 1000) / 1000 * width, y + cell * 0.6], [((i * 197 + row * 71) % 1000) / 1000 * width + 3, y + cell * 0.45]], '#459a39', 4);
    } else if (lane.kind === 'road') {
      ctx.fillStyle = ROAD;
      ctx.fillRect(0, y, width, h);
      if (this.lanes[row + 1]?.kind === 'road') for (let x = left % (cell * 1.2); x < width; x += cell * 1.2) {
        ctx.fillStyle = '#fff';
        ctx.fillRect(x, y - 2, cell * 0.6, 5);
      } else {
        ctx.fillStyle = '#c9ccd0';
        ctx.fillRect(0, y, width, 6);
      }
    } else if (lane.kind === 'river') {
      ctx.fillStyle = '#2f9fe0';
      ctx.fillRect(0, y, width, h);
      for (let i = 0; i < 7; i++) {
        const x = ((((i * 170 + row * 60 + lane.speed * this.clock * cell) % (width + 80)) + width + 80) % (width + 80)) - 40;
        line(ctx, [[x, y + cell * (0.3 + (i % 3) * 0.2)], [x + 24, y + cell * (0.3 + (i % 3) * 0.2)]], '#8fd2f5', 4);
      }
    } else {
      const { warn } = this.train(lane);
      ctx.fillStyle = '#8c7f73';
      ctx.fillRect(0, y, width, h);
      for (let x = left % (cell * 0.4); x < width; x += cell * 0.4) roundRect(ctx, x, y + cell * 0.18, cell * 0.17, cell * 0.64, 2, '#5a4636');
      for (const k of [0.3, 0.7]) line(ctx, [[0, y + cell * k], [width, y + cell * k]], '#d7dbe0', 5);
      const on = warn && Math.sin(this.time * 18) > 0;
      const x = left + cell * COLS - cell * 0.4;
      line(ctx, [[x, y + cell * 0.9], [x, y - cell * 0.1]], '#fff', 6);
      for (const s of [-1, 1]) {
        circle(ctx, x + s * 11, y - cell * 0.12, 10, BLACK);
        circle(ctx, x + s * 11, y - cell * 0.12, 7, warn && on === s > 0 ? RED : '#6b1c18');
      }
    }
  }

  private traffic(ctx: CanvasRenderingContext2D, lane: Lane, y: number, left: number, cell: number) {
    for (const item of lane.items) {
      const x = left + this.place(lane, item.x) * cell;
      const w = item.w * cell;
      if (lane.kind === 'river') {
        ctx.beginPath();
        ctx.roundRect(x, y + cell * 0.2, w, cell * 0.62, cell * 0.3);
        paint(ctx, '#a8693a', '#5b3417', 4);
        for (let i = 0; i < item.w; i++) line(ctx, [[x + cell * (0.4 + i * 0.9), y + cell * 0.4], [x + cell * (0.75 + i * 0.9), y + cell * 0.4]], '#7d4a24', 4);
        ellipse(ctx, x + w - cell * 0.18, y + cell * 0.51, cell * 0.14, cell * 0.27, '#e5b27c', '#5b3417', 3);
      } else at(ctx, x + w / 2, y + cell * 0.52, () => vehicle(ctx, item.w * 70, item.look), 0, (cell / 70) * Math.sign(lane.speed), cell / 70);
    }
  }

  private duck(ctx: CanvasRenderingContext2D, left: number, cell: number, rowY: (row: number) => number) {
    const t = this.hop.t;
    const x = this.hop.x + (this.col - this.hop.x) * t;
    const row = this.hop.y + (this.row - this.hop.y) * t;
    const lift = Math.sin(t * Math.PI) * cell * 0.4;
    const flat = this.fate === 'splat';
    at(ctx, left + (x + 0.5) * cell, rowY(row) + cell * 0.62, () => {
      ellipse(ctx, 0, 14, 23, 9, 'rgba(23,24,26,.28)');
      at(ctx, 0, -lift * (70 / cell), () => {
        const side = Math.sin(this.face);
        const back = Math.cos(this.face) > 0.5;
        for (const s of [-1, 1]) ellipse(ctx, s * 9, 15, 8, 4.5, '#ff8a1f', BLACK, 3);
        ellipse(ctx, 0, 0, 22, 18, '#fff', BLACK, 4);
        for (const s of [-1, 1]) ellipse(ctx, s * 18, 0, 7, 11, '#e9edf2', BLACK, 3.5, s * -0.35 - (t < 1 ? s * 0.7 : 0));
        circle(ctx, side * 5, -21, 17, BLACK);
        circle(ctx, side * 5, -21, 13.5, '#fff');
        if (!back) {
          for (const s of side === 0 ? [-1, 1] : [side]) circle(ctx, side * 7 + s * 5, -24, 2.8, BLACK);
          ellipse(ctx, side * 18, -17, side === 0 ? 9 : 10, 5, '#ff8a1f', BLACK, 3);
        }
        // Casco de peatón responsable
        ctx.beginPath();
        ctx.arc(side * 5, -25, 15, Math.PI, 0);
        ctx.closePath();
        paint(ctx, YELLOW, BLACK, 3.5);
        line(ctx, [[side * 5, -39], [side * 5, -27]], BLACK, 3);
      });
    }, 0, cell / 66, (cell / 66) * (flat ? 0.35 : 1));
  }
}

function vehicle(ctx: CanvasRenderingContext2D, w: number, look: number) {
  const color = [RED, BLUE, '#ffffff', '#ff8a1f', '#7a3fb0'][look]!;
  const half = w / 2 - 4;
  for (const x of [-half * 0.6, half * 0.6]) for (const y of [-23, 23]) roundRect(ctx, x - 9, y - 4, 18, 8, 3, BLACK);
  ctx.beginPath();
  ctx.roundRect(-half, -22, half * 2, 44, 11);
  paint(ctx, color, BLACK, 4);
  if (w > 120) {
    ctx.beginPath();
    ctx.roundRect(-half + 4, -19, half * 1.4, 38, 4);
    paint(ctx, '#f2f3f5', BLACK, 3);
    line(ctx, [[-half + 20, 8], [-half + 34, -8], [-half + 48, 8], [-half + 62, -8]], color === '#ffffff' ? BLUE : color, 6);
  } else {
    ctx.beginPath();
    ctx.roundRect(-half + 13, -16, half * 1.15, 32, 7);
    paint(ctx, '#26303c');
    ctx.beginPath();
    ctx.roundRect(-half + 22, -14, half * 0.7, 28, 4);
    paint(ctx, color);
  }
  ctx.beginPath();
  ctx.roundRect(half - 24, -16, 9, 32, 3);
  paint(ctx, '#9fdcf7', BLACK, 2.5);
  for (const y of [-14, 14]) ellipse(ctx, half - 3, y, 3.5, 5, '#fff6a8');
}

function wagon(ctx: CanvasRenderingContext2D, engine: boolean) {
  ctx.beginPath();
  ctx.roundRect(-70, -28, 138, 56, engine ? [6, 26, 26, 6] : 6);
  paint(ctx, engine ? YELLOW : '#e9edf2', BLACK, 5);
  ctx.fillStyle = engine ? BLACK : RED;
  ctx.fillRect(-66, -4, 130, 9);
  if (engine) {
    ctx.beginPath();
    ctx.roundRect(28, -20, 18, 40, 6);
    paint(ctx, '#9fdcf7', BLACK, 4);
  } else for (const x of [-48, -16, 16, 46]) roundRect(ctx, x - 9, -21, 18, 12, 3, '#26303c');
}

/** Las señales hacen de árboles: no se pueden cruzar. */
function sign(ctx: CanvasRenderingContext2D, kind: number) {
  ellipse(ctx, 0, 2, 17, 6, 'rgba(23,24,26,.25)');
  line(ctx, [[0, 0], [0, -34]], '#8b929b', 7);
  if (kind === 0) {
    poly(ctx, [[0, -74], [27, -29], [-27, -29]], RED, BLACK, 3.5);
    poly(ctx, [[0, -60], [16, -35], [-16, -35]], '#fff');
    ellipse(ctx, -1, -41, 6, 4, BLACK);
    circle(ctx, 4, -47, 3, BLACK);
  } else if (kind === 1) {
    circle(ctx, 0, -50, 25, BLACK);
    circle(ctx, 0, -50, 22, RED);
    roundRect(ctx, -14, -55, 28, 10, 2, '#fff');
  } else if (kind === 2) {
    ctx.beginPath();
    ctx.roundRect(-22, -72, 44, 44, 6);
    paint(ctx, BLUE, BLACK, 3.5);
    text(ctx, 'P', 0, -49, 34, '#fff');
  } else {
    poly(ctx, [[0, -78], [27, -51], [0, -24], [-27, -51]], YELLOW, BLACK, 4);
    line(ctx, [[-8, -42], [0, -60], [8, -42]], BLACK, 5);
  }
}
