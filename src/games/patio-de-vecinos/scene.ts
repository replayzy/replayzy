import { at, BaseScene, circle, createRng, damp, ellipse, fitBoard, line, poly, roundRect } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { LEVELS } from './levels';

const NIGHT = '#1e2348';
const BRICK = '#b5523b';
const LIT = '#ffd76a';
const OFF = '#2b3260';
const INK = '#141733';

/** Llamar a una ventana cambia su luz y la de sus vecinas. Hay que dejar el patio a oscuras. */
export class PatioDeVecinosScene extends BaseScene {
  private readonly cols: number;
  private readonly rows: number;
  private readonly par: number;
  private readonly lights: boolean[];
  private readonly glow: number[];
  private readonly knock: number[];
  private moves = 0;
  private cursor: number | null = null;

  constructor(api: SceneApi) {
    super(api);
    const level = LEVELS.find((item) => item.id === api.level) ?? LEVELS[0]!;
    this.cols = level.cols;
    this.rows = level.rows;
    this.par = level.par;
    this.lights = Array.from({ length: this.cols * this.rows }, () => false);
    const rng = createRng(level.seed);
    const pressed = new Set<number>();
    while (pressed.size < level.par) pressed.add(Math.floor(rng() * this.lights.length));
    for (const index of pressed) this.toggle(index);
    if (!this.lights.includes(true)) this.toggle(0);
    this.glow = this.lights.map(Number);
    this.knock = this.lights.map(() => 0);
  }

  private toggle(index: number) {
    const [x, y] = [index % this.cols, Math.floor(index / this.cols)];
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const [cx, cy] = [x + dx, y + dy];
      if (cx >= 0 && cy >= 0 && cx < this.cols && cy < this.rows) this.lights[cy * this.cols + cx] = !this.lights[cy * this.cols + cx];
    }
  }

  private board() {
    return fitBoard(this.api.view, this.cols, this.rows, { margin: 40, bottom: 26, max: 128 });
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type !== 'down') return;
    this.cursor = null;
    const cell = this.board().pick(x, y);
    if (cell) this.ring(cell.row * this.cols + cell.col);
  }

  protected action(action: string, down: boolean) {
    if (!down) return;
    const move = ({ left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] } as Record<string, [number, number]>)[action];
    const now = this.cursor ?? 0;
    if (!move) this.ring(now);
    else {
      const x = Math.min(this.cols - 1, Math.max(0, (now % this.cols) + move[0]));
      const y = Math.min(this.rows - 1, Math.max(0, Math.floor(now / this.cols) + move[1]));
      this.cursor = this.cursor === null ? 0 : y * this.cols + x;
    }
  }

  private ring(index: number) {
    this.toggle(index);
    this.moves += 1;
    this.knock[index] = 1;
    const lit = this.lights.filter(Boolean).length;
    this.api.play('tap', 1.4 - (lit / this.lights.length) * 0.8);
    if (lit > 0) return;
    const stars = this.moves <= this.par ? 3 : this.moves <= this.par * 2 + 2 ? 2 : 1;
    this.end('Buenas noches, vecinos', { delay: 1.8, outcome: 'won', stars, stats: [{ label: 'Timbrazos', value: String(this.moves) }, { label: 'Se puede en', value: String(this.par) }] });
  }

  protected step() {}

  override update(dt: number) {
    super.update(dt);
    this.lights.forEach((on, i) => {
      this.glow[i] = damp(this.glow[i]!, on ? 1 : 0, 13, dt);
      this.knock[i] = damp(this.knock[i]!, 0, 6, dt);
    });
  }

  override hud() {
    const lit = this.lights.filter(Boolean).length;
    return [{ label: 'Portal', value: this.api.level }, { label: 'Encendidas', value: String(lit), hot: lit <= 3 }, { label: 'Timbrazos', value: String(this.moves) }];
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height }: View) {
    ctx.fillStyle = NIGHT;
    ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < 50; i++) circle(ctx, ((i * 137) % 499) / 499 * width, ((i * 71) % 307) / 307 * height * 0.6, 1 + (i % 3) * 0.6, 'rgba(255,255,255,.55)');
    circle(ctx, width * 0.88, height * 0.2, 34, '#fbeec2');
    circle(ctx, width * 0.88 + 14, height * 0.2 - 8, 28, NIGHT);
    // Tejados del barrio
    for (let i = 0; i < 9; i++) {
      const [w, h] = [width / 7, 110 + ((i * 47) % 90)];
      const x = i * w * 0.82 - 20;
      ctx.fillStyle = i % 2 ? '#2a3060' : '#262b57';
      ctx.fillRect(x, height - h, w, h);
      for (let k = 0; k < 3; k++) if ((i + k) % 2) roundRect(ctx, x + 16 + k * 26, height - h + 22, 12, 16, 2, '#59609a');
    }
    const { cell, left, top, at: center } = this.board();
    const [w, h] = [this.cols * cell, this.rows * cell];
    // Fachada
    ctx.fillStyle = INK;
    ctx.fillRect(left - 24, top - 34, w + 48, height - top + 40);
    ctx.fillStyle = BRICK;
    ctx.fillRect(left - 18, top - 28, w + 36, height - top + 40);
    ctx.fillStyle = '#a04632';
    for (let y = 0; y < h + 80; y += 16) for (let x = 0; x < w + 30; x += 38) ctx.fillRect(left - 16 + x + ((y / 16) % 2) * 19, top - 24 + y, 34, 2);
    roundRect(ctx, left - 34, top - 44, w + 68, 18, 3, INK);
    roundRect(ctx, left - 31, top - 41, w + 62, 12, 2, '#e4b58c');
    // Antena y gato en la azotea
    line(ctx, [[left + w - 20, top - 44], [left + w - 20, top - 92]], INK, 4);
    for (let i = 0; i < 3; i++) line(ctx, [[left + w - 38 + i * 4, top - 88 + i * 10], [left + w - 2 - i * 4, top - 88 + i * 10]], INK, 3);
    ellipse(ctx, left + 26, top - 52, 13, 10, INK);
    circle(ctx, left + 38, top - 62, 8, INK);
    poly(ctx, [[left + 32, top - 66], [left + 33, top - 76], [left + 39, top - 69]], INK);
    poly(ctx, [[left + 39, top - 69], [left + 45, top - 75], [left + 45, top - 64]], INK);
    line(ctx, [[left + 14, top - 50], [left + 2, top - 58 + Math.sin(this.time * 2) * 5]], INK, 4);
    this.lights.forEach((_, i) => {
      const { x, y } = center(i % this.cols, Math.floor(i / this.cols));
      at(ctx, x, y, () => this.window(ctx, i), Math.sin(this.time * 40) * this.knock[i]! * 0.05, cell / 100);
    });
  }

  private window(ctx: CanvasRenderingContext2D, index: number) {
    const on = this.glow[index]!;
    if (on > 0.05) {
      ctx.globalAlpha = on * 0.22;
      circle(ctx, 0, 0, 62, LIT);
      ctx.globalAlpha = 1;
    }
    roundRect(ctx, -35, -43, 70, 82, 6, INK);
    roundRect(ctx, -31, -39, 62, 74, 4, OFF);
    ctx.globalAlpha = on;
    roundRect(ctx, -31, -39, 62, 74, 4, LIT);
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.beginPath();
    ctx.rect(-31, -39, 62, 74);
    ctx.clip();
    const dark = on > 0.5 ? '#7a3b2e' : '#1c2147';
    // Quién vive en cada casa
    const who = (index * 5 + this.cols) % 7;
    const sway = Math.sin(this.time * 3 + index) * 4 * on;
    if (who === 0) {
      ellipse(ctx, sway, 34, 18, 22, dark);
      circle(ctx, sway, 4, 12, dark);
      circle(ctx, sway + 8, -8, 7, dark);
    } else if (who === 1) {
      roundRect(ctx, -14, 16, 28, 20, 3, '#c8644a');
      for (let i = -2; i <= 2; i++) ellipse(ctx, i * 7 + sway * 0.4, 4 - Math.abs(i) * -4, 5, 14, '#4f8a55', undefined, 0, i * 0.35);
    } else if (who === 2) {
      ellipse(ctx, 0, 30, 15, 14, dark);
      circle(ctx, 0, 12, 10, dark);
      for (const s of [-1, 1]) poly(ctx, [[s * 3, 5], [s * 10, -7], [s * 10, 10]], dark);
    } else if (who === 3) {
      line(ctx, [[0, -40], [0, -18]], dark, 3);
      poly(ctx, [[-14, -4], [14, -4], [7, -20], [-7, -20]], '#e8553d');
    } else if (who === 4) {
      ellipse(ctx, 6, 34, 20, 26, dark);
      circle(ctx, 4, 0, 12, dark);
      line(ctx, [[-6, 20], [-22, -8 + sway]], dark, 7);
    } else if (who === 5) for (let i = 0; i < 4; i++) roundRect(ctx, -26 + i * 13, 4 + (i % 2) * 5, 10, 32, 1, ['#2d6a86', '#c8644a', '#5c7f3c', '#8a5aa0'][i]!);
    ctx.fillStyle = on > 0.5 ? 'rgba(255,255,255,.35)' : 'rgba(90,100,170,.3)';
    ctx.beginPath();
    ctx.moveTo(-31, -39);
    ctx.quadraticCurveTo(-14, -10, -31, 14);
    ctx.moveTo(31, -39);
    ctx.quadraticCurveTo(14, -10, 31, 14);
    ctx.fill();
    ctx.restore();
    line(ctx, [[0, -39], [0, 35]], INK, 3);
    // Barandilla
    roundRect(ctx, -41, 35, 82, 7, 2, INK);
    for (let i = 0; i < 7; i++) line(ctx, [[-36 + i * 12, 20], [-36 + i * 12, 36]], INK, 2.5);
    line(ctx, [[-38, 20], [38, 20]], INK, 3);
    if (this.cursor === index) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 4;
      ctx.strokeRect(-44, -48, 88, 94);
    }
  }
}
