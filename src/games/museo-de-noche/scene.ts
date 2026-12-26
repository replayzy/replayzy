import { at, BaseScene, circle, damp, ellipse, fitBoard, line, poly, roundRect } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { LEVELS } from './levels';

const DARK = '#10131f';
const GOLD = '#c9a04e';
const WALL = '#3c2a3f';
const ARTS = 15;

interface Frame { art: number; open: number; up: boolean; found: boolean }

/** Parejas a oscuras: la linterna sigue al dedo y los cuadros se destapan de dos en dos. */
export class MuseoDeNocheScene extends BaseScene {
  private readonly cols: number;
  private readonly rows: number;
  private readonly frames: Frame[];
  private chosen: number[] = [];
  private wait = 0;
  private tries = 0;
  private torch: { x: number; y: number };
  private aim: { x: number; y: number };
  private light = 0;
  private cursor: number | null = null;

  constructor(api: SceneApi) {
    super(api);
    const level = LEVELS.find((item) => item.id === api.level) ?? LEVELS[0];
    const { width, height } = api.view;
    // En vertical, la sala se gira para que los cuadros no queden diminutos.
    const tall = height > width;
    this.cols = tall ? level.rows : level.cols;
    this.rows = tall ? level.cols : level.rows;
    const pairs = (this.cols * this.rows) / 2;
    const arts = this.shuffle(Array.from({ length: ARTS }, (_, i) => i)).slice(0, pairs);
    this.frames = this.shuffle([...arts, ...arts]).map((art) => ({ art, open: 0, up: false, found: false }));
    this.torch = { x: width / 2, y: height * 0.9 };
    this.aim = { x: width / 2, y: height / 2 };
  }

  private shuffle<T>(items: T[]) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [items[i], items[j]] = [items[j]!, items[i]!];
    }
    return items;
  }

  private board() {
    return fitBoard(this.api.view, this.cols, this.rows, { margin: 20, max: 170 });
  }

  protected pointer({ type, x, y }: PointerInput) {
    this.aim = { x, y };
    if (type !== 'down') return;
    this.cursor = null;
    const cell = this.board().pick(x, y);
    if (cell) this.reveal(cell.row * this.cols + cell.col);
  }

  protected action(action: string, down: boolean) {
    if (!down) return;
    const step = ({ left: -1, right: 1, up: -this.cols, down: this.cols } as Record<string, number>)[action];
    if (step === undefined) this.reveal(this.cursor ?? 0);
    else {
      const next = this.cursor === null ? 0 : this.cursor + step;
      if (next >= 0 && next < this.frames.length) this.cursor = next;
    }
    const spot = this.board().at((this.cursor ?? 0) % this.cols, Math.floor((this.cursor ?? 0) / this.cols));
    this.aim = spot;
  }

  private reveal(index: number) {
    const frame = this.frames[index]!;
    if (frame.up || frame.found) return;
    if (this.chosen.length === 2) this.cover();
    frame.up = true;
    this.chosen.push(index);
    this.api.play('tap', 0.8 + frame.art * 0.05);
    if (this.chosen.length < 2) return;
    this.tries += 1;
    const [a, b] = this.chosen.map((i) => this.frames[i]!) as [Frame, Frame];
    if (a.art !== b.art) {
      this.wait = 1;
      return;
    }
    a.found = b.found = true;
    this.api.play('coin');
    this.light = 1;
    for (const i of this.chosen) {
      const spot = this.board().at(i % this.cols, Math.floor(i / this.cols));
      this.particles.burst(spot.x, spot.y, { count: 14, color: [GOLD, '#fff0c0'], speed: 170 });
    }
    this.chosen = [];
    if (this.frames.some((item) => !item.found)) return;
    const pairs = this.frames.length / 2;
    const stars = this.tries <= Math.ceil(pairs * 1.6) + 1 ? 3 : this.tries <= Math.ceil(pairs * 2.3) + 1 ? 2 : 1;
    this.end('¡La sala, completa!', { delay: 1.4, outcome: 'won', stars, stats: [{ label: 'Intentos', value: String(this.tries) }, { label: 'Parejas', value: String(pairs) }] });
  }

  private cover() {
    for (const i of this.chosen) this.frames[i]!.up = false;
    this.chosen = [];
    this.wait = 0;
  }

  protected step(dt: number) {
    if (this.wait > 0) {
      this.wait -= dt;
      if (this.wait <= 0) this.cover();
    }
  }

  override update(dt: number) {
    super.update(dt);
    this.torch.x = damp(this.torch.x, this.aim.x, 12, dt);
    this.torch.y = damp(this.torch.y, this.aim.y, 12, dt);
    this.light = damp(this.light, this.over ? 1 : 0, 2, dt);
    for (const frame of this.frames) frame.open = damp(frame.open, frame.up || frame.found ? 1 : 0, 11, dt);
  }

  override hud() {
    const found = this.frames.filter((frame) => frame.found).length / 2;
    return [{ label: 'Sala', value: this.api.level }, { label: 'Parejas', value: `${found}/${this.frames.length / 2}` }, { label: 'Intentos', value: String(this.tries) }];
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { width, height } = view;
    ctx.fillStyle = WALL;
    ctx.fillRect(0, 0, width, height);
    // Papel pintado
    for (let x = 30; x < width + 60; x += 60) for (let y = 24; y < height; y += 70) at(ctx, x + (Math.round(y / 70) % 2) * 30, y, () => {
      for (const s of [-1, 1]) ellipse(ctx, s * 7, 0, 5, 15, '#4a3550', undefined, 0, s * 0.5);
      circle(ctx, 0, -16, 5, '#4a3550');
    });
    ctx.fillStyle = '#241a28';
    ctx.fillRect(0, height - 34, width, 34);
    ctx.fillStyle = GOLD;
    ctx.fillRect(0, height - 36, width, 3);
    const { cell, at: center } = this.board();
    this.frames.forEach((frame, i) => {
      const { x, y } = center(i % this.cols, Math.floor(i / this.cols));
      at(ctx, x, y, () => this.frame(ctx, frame, i), 0, cell / 120);
    });
    // Oscuridad con el agujero de la linterna: se ve algo del resto para no perderse.
    const radius = Math.min(width, height) * 0.3 + this.light * Math.max(width, height);
    const shade = ctx.createRadialGradient(this.torch.x, this.torch.y, radius * 0.35, this.torch.x, this.torch.y, radius);
    shade.addColorStop(0, 'rgba(255,226,150,.10)');
    shade.addColorStop(0.6, 'rgba(16,19,31,.25)');
    shade.addColorStop(1, 'rgba(16,19,31,.74)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);
    this.particles.render(ctx);
  }

  private frame(ctx: CanvasRenderingContext2D, frame: Frame, index: number) {
    line(ctx, [[-22, -50], [0, -60], [22, -50]], GOLD, 2);
    roundRect(ctx, -50, -50, 100, 100, 5, '#6f5220');
    roundRect(ctx, -47, -47, 94, 94, 4, frame.found ? '#ffd97a' : GOLD);
    ctx.fillStyle = '#6f5220';
    ctx.fillRect(-39, -39, 78, 78);
    ctx.save();
    ctx.beginPath();
    ctx.rect(-36, -36, 72, 72);
    ctx.clip();
    art(ctx, frame.art);
    // Sábana que se levanta
    const drop = frame.open * -92;
    ctx.fillStyle = '#d9d3c6';
    ctx.fillRect(-36, -36 + drop, 72, 78);
    for (let i = 0; i < 5; i++) line(ctx, [[-28 + i * 14, -36 + drop], [-30 + i * 14 + ((index + i) % 3) * 3, 40 + drop]], '#b5ad9e', 3);
    ctx.restore();
    if (this.cursor === index) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 4;
      ctx.strokeRect(-54, -54, 108, 108);
    }
  }
}

/** Los cuadros de la colección, en un lienzo de 72×72. */
function art(ctx: CanvasRenderingContext2D, id: number) {
  const back = (color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(-36, -36, 72, 72);
  };
  switch (id) {
    case 0: // Retrato con gorguera
      back('#3f5d4a');
      ellipse(ctx, 0, 36, 30, 20, DARK);
      ellipse(ctx, 0, 17, 25, 9, '#fff');
      ellipse(ctx, 0, -5, 14, 18, '#eabf98');
      ellipse(ctx, 0, -22, 17, 9, '#7a3b1e');
      for (const x of [-5, 5]) circle(ctx, x, -6, 2, DARK);
      break;
    case 1: // Noche de remolinos
      back('#1f3f86');
      for (const [x, y, r] of [[-14, -14, 14], [16, -4, 11], [20, -26, 7]] as const) for (let k = r; k > 2; k -= 4) ellipse(ctx, x, y, k, k, null, k % 8 ? '#ffd65c' : '#9cc4ff', 2);
      poly(ctx, [[-30, 36], [-22, -8], [-12, 36]], '#13301f');
      poly(ctx, [[-36, 36], [0, 18], [36, 30], [36, 36]], '#2d5a8c');
      break;
    case 2: // Fruta
      back('#c77b46');
      ellipse(ctx, 0, 30, 40, 12, '#7a4a2a');
      circle(ctx, -14, 14, 12, '#d8392f');
      circle(ctx, 10, 15, 12, '#8fae3b');
      circle(ctx, -1, 0, 11, '#f0b429');
      break;
    case 3: // Abstracto de rectángulos
      back('#f4efe4');
      ctx.fillStyle = '#d8392f';
      ctx.fillRect(-36, -36, 34, 40);
      ctx.fillStyle = '#2456a6';
      ctx.fillRect(14, 16, 22, 20);
      ctx.fillStyle = '#f0c22d';
      ctx.fillRect(14, -36, 22, 20);
      for (const [a, b] of [[[0, -36], [0, 36]], [[14, -36], [14, 36]], [[-36, 6], [36, 6]]] as const) line(ctx, [a, b], DARK, 5);
      break;
    case 4: // Barco en tormenta
      back('#6f8fa0');
      poly(ctx, [[-20, 8], [22, 2], [12, 18], [-12, 20]], '#5a2f1d');
      poly(ctx, [[-2, 6], [-4, -28], [18, 0]], '#fff');
      for (let i = 0; i < 4; i++) ellipse(ctx, -30 + i * 20, 30, 18, 12, i % 2 ? '#25506b' : '#1c3e55');
      break;
    case 5: // Gato
      back('#e3b7a0');
      ellipse(ctx, 0, 26, 22, 24, DARK);
      circle(ctx, 0, -6, 16, DARK);
      for (const s of [-1, 1]) {
        poly(ctx, [[s * 4, -18], [s * 15, -32], [s * 16, -8]], DARK);
        circle(ctx, s * 6, -7, 3.5, '#f0c22d');
      }
      break;
    case 6: // Pirámides
      back('#f0c98a');
      circle(ctx, 20, -20, 9, '#e5673a');
      poly(ctx, [[-32, 26], [-8, -12], [16, 26]], '#c98f45');
      poly(ctx, [[-8, -12], [16, 26], [0, 26]], '#9c6a2d');
      poly(ctx, [[8, 26], [22, 4], [36, 26]], '#c98f45');
      break;
    case 7: // Girasoles
      back('#4d8a8c');
      for (const [x, y] of [[-14, -8], [12, -14], [2, 10]] as const) {
        for (let i = 0; i < 9; i++) ellipse(ctx, x + Math.cos(i * 0.7) * 10, y + Math.sin(i * 0.7) * 10, 6, 3.5, '#f5bd2e', undefined, 0, i * 0.7);
        circle(ctx, x, y, 7, '#5b3216');
      }
      poly(ctx, [[-14, 22], [18, 22], [12, 38], [-8, 38]], '#d8763a');
      break;
    case 8: // Bailarina
      back('#8a4b67');
      ellipse(ctx, 0, 8, 24, 8, '#ffd5df');
      line(ctx, [[0, -14], [0, 6]], '#ffd5df', 9);
      line(ctx, [[-3, 12], [-3, 34]], '#eabf98', 4);
      line(ctx, [[3, 12], [18, 24]], '#eabf98', 4);
      line(ctx, [[-16, -30], [0, -12], [16, -30]], '#eabf98', 4);
      circle(ctx, 0, -23, 6, '#5a2f1d');
      break;
    case 9: // Pez dorado
      back('#1f7f8a');
      ellipse(ctx, -4, 0, 20, 12, '#ff9a2e');
      poly(ctx, [[12, 0], [30, -14], [30, 14]], '#ff9a2e');
      circle(ctx, -13, -3, 3, DARK);
      for (const y of [-20, -28]) circle(ctx, -22, y, 3, '#bff0f2');
      break;
    case 10: // Castillo
      back('#b7d3e8');
      poly(ctx, [[-36, 36], [-36, 24], [0, 14], [36, 24], [36, 36]], '#5e8f3f');
      ctx.fillStyle = '#8d8798';
      ctx.fillRect(-20, -10, 40, 32);
      ctx.fillRect(-26, -20, 13, 42);
      ctx.fillRect(13, -20, 13, 42);
      poly(ctx, [[-29, -20], [-19.5, -36], [-10, -20]], '#c23b3b');
      poly(ctx, [[10, -20], [19.5, -36], [29, -20]], '#c23b3b');
      roundRect(ctx, -6, 6, 12, 16, 6, DARK);
      break;
    case 11: // Luna y lobo
      back('#28305c');
      circle(ctx, 6, -10, 19, '#ffeab0');
      poly(ctx, [[-36, 36], [-10, 20], [36, 36]], DARK);
      poly(ctx, [[-10, 26], [-6, 2], [6, -16], [8, -4], [14, 2], [6, 8], [8, 28]], DARK);
      break;
    case 12: // Círculos concéntricos
      back('#f7d6c1');
      for (const [r, c] of [[32, '#d8392f'], [24, '#f0c22d'], [16, '#2456a6'], [8, '#fff']] as const) circle(ctx, 0, 0, r, c);
      break;
    case 13: // Taza de café
      back('#efe0c0');
      roundRect(ctx, -20, -6, 32, 28, 8, '#2f7f74');
      ellipse(ctx, 14, 6, 9, 9, null, '#2f7f74', 5);
      ellipse(ctx, -4, 27, 28, 5, '#c98f45');
      for (const x of [-12, -2, 8]) line(ctx, [[x, -14], [x + 4, -20], [x, -28]], '#a5907a', 3);
      break;
    default: // Pavo real
      back('#efc7d0');
      for (let i = 0; i < 9; i++) {
        const a = Math.PI + (i / 8) * Math.PI;
        ellipse(ctx, Math.cos(a) * 24, 14 + Math.sin(a) * 30, 8, 8, '#1f8f7a');
        circle(ctx, Math.cos(a) * 24, 14 + Math.sin(a) * 30, 4, '#f0c22d');
      }
      ellipse(ctx, 0, 20, 9, 17, '#1f4fa6');
      circle(ctx, 0, 0, 6, '#1f4fa6');
      poly(ctx, [[-2, 2], [2, 2], [0, 8]], '#f0c22d');
  }
}
