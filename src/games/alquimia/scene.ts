import { at, BaseScene, circle, createRng, damp, line, paint, poly, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { LEVELS } from './levels';

const INK = '#3b1f14';
const VELLUM = '#efe0bb';
const RED = '#a3271f';
const LIQUIDS = ['#c0392b', '#2f6db0', '#e0a526', '#3f8f4f', '#7d4a9e', '#e27aa0', '#e8f0ee', '#4a3a36'] as const;
const ROOM = 4;

interface Pour { from: number; to: number; color: number; count: number; t: number }

/** Reparte los colores entre los matraces. Deben quedar dos vacíos. */
export function deal(colors: number, seed: number) {
  const rng = createRng(seed);
  const drops = Array.from({ length: colors * ROOM }, (_, i) => Math.floor(i / ROOM));
  for (let i = drops.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [drops[i], drops[j]] = [drops[j]!, drops[i]!];
  }
  return [...Array.from({ length: colors }, (_, i) => drops.slice(i * ROOM, (i + 1) * ROOM)), [], []] as number[][];
}

/** Cuántas gotas iguales hay arriba del todo. */
const topRun = (flask: readonly number[]) => {
  let run = 0;
  while (run < flask.length && flask.at(-1 - run) === flask.at(-1)) run += 1;
  return run;
};

/** Vierte de un matraz a otro hasta que cada uno tenga un solo color. */
export class AlquimiaScene extends BaseScene {
  private readonly level;
  private flasks: number[][];
  private readonly lift: number[];
  private readonly wobble: number[];
  private chosen: number | null = null;
  private pour: Pour | null = null;
  private history: number[][][] = [];
  private moves = 0;
  private cursor: number | null = null;

  constructor(api: SceneApi) {
    super(api, -60);
    this.level = LEVELS.find((item) => item.id === api.level) ?? LEVELS[0]!;
    this.flasks = deal(this.level.colors, this.level.seed);
    this.lift = this.flasks.map(() => 0);
    this.wobble = this.flasks.map(() => 0);
  }

  private place(index: number) {
    const { width, height, top, bottom } = this.api.view;
    const total = this.flasks.length;
    const tall = height > width;
    const perRow = tall ? Math.min(5, Math.ceil(total / Math.ceil(total / 4))) : total > 8 ? Math.ceil(total / 2) : total;
    const rows = Math.ceil(total / perRow);
    const room = height - top - bottom - 96;
    const scale = Math.min(1.45, (width - 60) / (perRow * 92), room / (rows * 232));
    const row = Math.floor(index / perRow);
    const inRow = row === rows - 1 ? total - row * perRow : perRow;
    return {
      x: width / 2 + ((index % perRow) - (inRow - 1) / 2) * 92 * scale,
      y: top + 24 + room / 2 + (row - (rows - 1) / 2) * 232 * scale,
      scale,
    };
  }

  private undoSpot() {
    const { width, height, bottom } = this.api.view;
    return { x: width / 2, y: height - bottom - 40 };
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type !== 'down') return;
    this.cursor = null;
    const undo = this.undoSpot();
    if (Math.abs(x - undo.x) < 78 && Math.abs(y - undo.y) < 28) {
      this.undo();
      return;
    }
    const index = this.flasks.findIndex((_, i) => {
      const spot = this.place(i);
      return Math.abs(x - spot.x) < 44 * spot.scale && Math.abs(y - spot.y) < 112 * spot.scale;
    });
    if (index >= 0) this.choose(index);
    else this.chosen = null;
  }

  protected action(action: string, down: boolean) {
    if (!down) return;
    if (action === 'undo') this.undo();
    else if (action === 'left' || action === 'right') this.cursor = ((this.cursor ?? 0) + (action === 'left' ? -1 : 1) + this.flasks.length) % this.flasks.length;
    else this.choose(this.cursor ?? 0);
  }

  private undo() {
    const last = this.history.pop();
    if (!last || this.pour) return;
    this.flasks = last;
    this.moves -= 1;
    this.chosen = null;
    this.api.play('tap', 0.6);
  }

  private choose(index: number) {
    if (this.pour) return;
    if (this.chosen === null) {
      if (this.flasks[index]!.length === 0) return;
      this.chosen = index;
      this.api.play('tap');
      return;
    }
    const from = this.chosen;
    this.chosen = null;
    if (from === index) return;
    const [a, b] = [this.flasks[from]!, this.flasks[index]!];
    const fits = b.length < ROOM && (b.length === 0 || b.at(-1) === a.at(-1));
    if (!fits) {
      this.wobble[index] = 1;
      this.api.play('hit', 1.4);
      return;
    }
    const count = Math.min(topRun(a), ROOM - b.length);
    this.history.push(this.flasks.map((flask) => [...flask]));
    this.moves += 1;
    this.pour = { from, to: index, color: a.at(-1)!, count, t: 0 };
    this.flasks[from] = a.slice(0, -count);
    this.api.play('jump', 1.1);
  }

  protected step(dt: number) {
    const { pour } = this;
    if (!pour) return;
    pour.t += dt * 2.6;
    if (pour.t < 1) return;
    const flask = this.flasks[pour.to]!;
    flask.push(...Array.from({ length: pour.count }, () => pour.color));
    this.pour = null;
    const spot = this.place(pour.to);
    if (flask.length === ROOM && topRun(flask) === ROOM) {
      this.api.play('coin');
      this.particles.burst(spot.x, spot.y - 90 * spot.scale, { count: 18, color: [LIQUIDS[pour.color]!, '#ffe9a8'], speed: 130, size: 6 });
    } else this.api.play('tap', 0.8 + flask.length * 0.12);
    if (this.flasks.some((item) => item.length > 0 && topRun(item) < ROOM)) return;
    const { par } = this.level;
    this.end('¡Transmutado!', {
      delay: 1.3, outcome: 'won', stars: this.moves <= par + 2 ? 3 : this.moves <= par * 1.6 + 3 ? 2 : 1,
      stats: [{ label: 'Trasvases', value: String(this.moves) }, { label: 'Un maestro usa', value: String(par) }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.lift.forEach((value, i) => {
      this.lift[i] = damp(value, this.chosen === i ? 1 : 0, 16, dt);
      this.wobble[i] = damp(this.wobble[i]!, 0, 5, dt);
    });
  }

  override hud() {
    const ready = this.flasks.filter((flask) => flask.length === ROOM && topRun(flask) === ROOM).length;
    return [{ label: 'Receta', value: this.api.level }, { label: 'Puros', value: `${ready}/${this.level.colors}` }, { label: 'Trasvases', value: String(this.moves) }];
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    this.page(ctx, view);
    const { pour } = this;
    this.flasks.forEach((_, i) => {
      if (i !== pour?.from) this.flask(ctx, i);
    });
    if (pour) this.flask(ctx, pour.from);
    this.particles.render(ctx);
    if (this.over) return;
    const undo = this.undoSpot();
    poly(ctx, [[undo.x - 78, undo.y], [undo.x - 64, undo.y - 25], [undo.x + 64, undo.y - 25], [undo.x + 78, undo.y], [undo.x + 64, undo.y + 25], [undo.x - 64, undo.y + 25]], this.history.length > 0 ? RED : '#b9a57c', INK, 3);
    text(ctx, 'Deshacer', undo.x, undo.y + 2, 23, '#fff6dd');
  }

  private flask(ctx: CanvasRenderingContext2D, index: number) {
    const { pour } = this;
    let { x, y } = this.place(index);
    const { scale } = this.place(index);
    let tilt = Math.sin(this.time * 38) * this.wobble[index]! * 0.08;
    y -= this.lift[index]! * 22 * scale;
    const target = pour && pour.from === index ? this.place(pour.to) : null;
    if (pour && target) {
      // Va hasta el otro matraz, se inclina y vuelve
      const go = Math.sin(Math.min(1, pour.t) * Math.PI) ** 0.6;
      const side = target.x >= x ? 1 : -1;
      x += (target.x - side * 74 * scale - x) * go;
      y += (target.y - 128 * scale - y) * go;
      tilt = side * go * 1.15;
      if (go > 0.75) {
        const drop = ROOM - this.flasks[pour.to]!.length;
        line(ctx, [[target.x, target.y - 100 * scale], [target.x, target.y + (80 - (ROOM - drop) * 40) * scale]], LIQUIDS[pour.color]!, 9 * scale);
      }
    }
    at(ctx, x, y, () => {
      const body = () => {
        ctx.beginPath();
        ctx.moveTo(-17, -98);
        ctx.lineTo(-17, -76);
        ctx.quadraticCurveTo(-34, -68, -34, -48);
        ctx.lineTo(-34, 66);
        ctx.quadraticCurveTo(-34, 98, 0, 98);
        ctx.quadraticCurveTo(34, 98, 34, 66);
        ctx.lineTo(34, -48);
        ctx.quadraticCurveTo(34, -68, 17, -76);
        ctx.lineTo(17, -98);
        ctx.closePath();
      };
      body();
      paint(ctx, 'rgba(255,253,240,.75)');
      ctx.save();
      body();
      ctx.clip();
      const shown = [...this.flasks[index]!];
      if (pour && target) for (let k = 0; k < Math.round(pour.count * Math.max(0, 1 - pour.t * 1.4)); k++) shown.push(pour.color);
      shown.forEach((color, k) => {
        const top = 98 - (k + 1) * 39;
        ctx.fillStyle = LIQUIDS[color]!;
        ctx.fillRect(-40, top, 80, 41);
        if (color !== shown[k + 1]) {
          ctx.fillStyle = 'rgba(255,255,255,.35)';
          ctx.fillRect(-40, top, 80, 4);
        }
        glyph(ctx, color, 0, top + 20);
      });
      ctx.fillStyle = 'rgba(255,255,255,.4)';
      ctx.fillRect(-27, -44, 6, 108);
      ctx.restore();
      body();
      paint(ctx, null, INK, 4.5);
      line(ctx, [[-23, -98], [23, -98]], INK, 8);
      const flask = this.flasks[index]!;
      if (flask.length === ROOM && topRun(flask) === ROOM) {
        poly(ctx, [[-16, -100], [16, -100], [12, -118], [-12, -118]], '#b5793f', INK, 4);
        circle(ctx, 0, -86, 9, RED);
      }
      if (this.cursor === index) {
        ctx.strokeStyle = RED;
        ctx.lineWidth = 3;
        ctx.setLineDash([7, 6]);
        ctx.strokeRect(-42, -112, 84, 218);
        ctx.setLineDash([]);
      }
    }, tilt, scale);
  }

  /** Pergamino con orla y capitular. */
  private page(ctx: CanvasRenderingContext2D, { width, height, top }: View) {
    ctx.fillStyle = VELLUM;
    ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < 26; i++) circle(ctx, ((i * 173) % 401) / 401 * width, ((i * 97) % 307) / 307 * height, 20 + (i % 5) * 14, 'rgba(190,150,85,.08)');
    ctx.strokeStyle = 'rgba(163,39,31,.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let y = top + 30; y < height - 20; y += 26) {
      ctx.moveTo(30, y);
      ctx.lineTo(width - 30, y);
    }
    ctx.globalAlpha = 0.5;
    ctx.stroke();
    ctx.globalAlpha = 1;
    // Enredadera miniada en los márgenes
    for (const side of [0, 1]) {
      const x = side ? width - 15 : 15;
      const points: [number, number][] = [];
      for (let y = top; y <= height + 10; y += 10) points.push([x + Math.sin(y / 26) * 7, y]);
      line(ctx, points, '#3f6f45', 3);
      for (let y = top + 14, i = 0; y < height; y += 41, i++) {
        const lean = Math.sign(Math.cos(y / 26)) || 1;
        at(ctx, x + Math.sin(y / 26) * 7, y, () => {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(4, -13, 15, -9);
          ctx.quadraticCurveTo(13, 4, 0, 0);
          paint(ctx, '#5b8f57', '#2f5636', 1.5);
          circle(ctx, -7, 4, 4.5, i % 3 ? RED : '#2f6db0');
          circle(ctx, -7, 4, 1.8, '#f3d27a');
        }, 0, lean, 1);
      }
    }
  }
}

/** Cada líquido lleva su símbolo, para no depender del color. */
function glyph(ctx: CanvasRenderingContext2D, id: number, x: number, y: number) {
  const c = id === 6 ? 'rgba(59,31,20,.6)' : 'rgba(255,255,255,.72)';
  at(ctx, x, y, () => {
    const ring = (cy: number, r: number) => {
      ctx.beginPath();
      ctx.arc(0, cy, r, 0, Math.PI * 2);
      paint(ctx, null, c, 2.6);
    };
    if (id === 0) poly(ctx, [[0, -10], [10, 8], [-10, 8]], null, c, 2.6);
    else if (id === 1) poly(ctx, [[0, 10], [10, -8], [-10, -8]], null, c, 2.6);
    else if (id === 2) {
      ring(0, 9);
      circle(ctx, 0, 0, 2.4, c);
    } else if (id === 3) {
      ring(-4, 6);
      line(ctx, [[0, 2], [0, 12]], c, 2.6);
      line(ctx, [[-5, 7], [5, 7]], c, 2.6);
    } else if (id === 4) {
      ctx.beginPath();
      ctx.arc(2, 0, 10, 0.9, Math.PI * 2 - 0.9);
      ctx.quadraticCurveTo(-3, 0, 8, 8);
      paint(ctx, null, c, 2.6);
    } else if (id === 5) poly(ctx, [[-8, -8], [8, -8], [8, 8], [-8, 8]], null, c, 2.6);
    else if (id === 6) {
      line(ctx, [[-9, -9], [9, 9]], c, 2.6);
      line(ctx, [[9, -9], [-9, 9]], c, 2.6);
    } else for (const dy of [-6, 0, 6]) line(ctx, [[-9, dy], [9, dy]], c, 2.6);
  });
}
