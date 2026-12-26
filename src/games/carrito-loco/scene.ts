import { at, BaseScene, circle, damp, ellipse, line, paint, pick, poly, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';

const INK = '#201a3d';
const YELLOW = '#ffe100';
const RED = '#e4002b';
const BLUE = '#0072ce';
const GOODS = ['tomate', 'leche', 'pan', 'queso', 'plátano', 'huevos', 'pescado', 'piña'] as const;
type Good = (typeof GOODS)[number];
const BLOCKS = ['boxes', 'spill', 'cans'] as const;

interface Item { lane: number; y: number; good: Good | null; block: (typeof BLOCKS)[number] | null; done: boolean }

/** Tres pasillos, una lista de la compra y ningún freno. */
export class CarritoLocoScene extends BaseScene {
  private lane = 1;
  private x = 1;
  private items: Item[] = [];
  private travelled = 0;
  private nextRow = 300;
  private list: { good: Good; got: boolean }[] = [];
  private lists = 0;
  private lives = 3;
  private safe = 0;
  private spin = 0;
  private swipe: { x: number; used: boolean } | null = null;
  private load: Good[] = [];

  constructor(api: SceneApi) {
    super(api);
    this.newList();
  }

  private newList() {
    const goods = [...GOODS];
    this.list = Array.from({ length: this.mode('compra-del-mes') ? 6 : Math.min(5, 3 + Math.floor(this.lists / 2)) }, () => ({ good: goods.splice(Math.floor(this.rng() * goods.length), 1)[0]!, got: false }));
  }

  private get speed() {
    return 270 + Math.min(this.travelled / 75, 330);
  }

  protected pointer({ type, x }: PointerInput) {
    if (type === 'down') this.swipe = { x, used: false };
    else if (type === 'move' && this.swipe && !this.swipe.used && Math.abs(x - this.swipe.x) > 32) {
      this.move(Math.sign(x - this.swipe.x));
      this.swipe.used = true;
    } else if (type === 'up' && this.swipe) {
      // Un toque sin deslizar: hacia el lado que se toca.
      const { left, lane } = this.aisle();
      const target = Math.floor((x - left) / lane);
      if (!this.swipe.used && target !== this.lane) this.move(Math.sign(target - this.lane));
      this.swipe = null;
    } else if (type === 'cancel') this.swipe = null;
  }

  protected action(action: string, down: boolean) {
    if (down && (action === 'left' || action === 'right')) this.move(action === 'left' ? -1 : 1);
  }

  private move(dir: number) {
    const lane = Math.min(2, Math.max(0, this.lane + dir));
    if (lane === this.lane) return;
    this.lane = lane;
    this.api.play('tap', 1.2);
  }

  private aisle() {
    const { width, height, bottom } = this.api.view;
    const lane = Math.min(130, (width - 40) / 3);
    return { lane, left: (width - lane * 3) / 2, cart: height - bottom - 120 };
  }

  private row() {
    const free = Math.floor(this.rng() * 3);
    const wanted = this.list.filter((item) => !item.got).map((item) => item.good);
    for (let lane = 0; lane < 3; lane++) {
      const roll = this.rng();
      const item: Item = { lane, y: -80, good: null, block: null, done: false };
      if (lane === free) {
        if (roll > 0.62) continue;
        item.good = roll < 0.4 ? pick(this.rng, wanted) : pick(this.rng, GOODS);
      } else if (roll < (this.mode('rebajas') ? 0.82 : 0.62)) item.block = pick(this.rng, BLOCKS);
      else if (roll < 0.86) item.good = roll < 0.72 || this.mode('rebajas') ? pick(this.rng, wanted) : pick(this.rng, GOODS);
      if (item.good || item.block) this.items.push(item);
    }
  }

  protected step(dt: number) {
    const go = this.speed * dt;
    this.travelled += go;
    this.nextRow -= go;
    if (this.nextRow <= 0) {
      this.row();
      this.nextRow = 215 + this.speed * 0.22;
    }
    this.safe = Math.max(0, this.safe - dt);
    this.x = damp(this.x, this.lane, 15, dt);
    const { cart } = this.aisle();
    for (const item of this.items) {
      item.y += go;
      if (item.done || Math.abs(item.y - cart) > 40 || Math.abs(item.lane - this.x) > 0.5) continue;
      item.done = true;
      if (item.good) this.grab(item.good, item.lane);
      else if (this.safe <= 0) this.crash(item);
    }
    this.items = this.items.filter((item) => item.y < cart + 260 && !(item.done && item.good));
  }

  private grab(good: Good, lane: number) {
    const { left, lane: w, cart } = this.aisle();
    const x = left + (lane + 0.5) * w;
    const wanted = this.list.find((item) => item.good === good && !item.got);
    if (!wanted) {
      this.score += 1;
      this.api.play('tap', 0.6);
      this.popups.add(x, cart - 80, 'No está en la lista', INK, 22);
      return;
    }
    wanted.got = true;
    this.score += this.mode('rebajas') ? 20 : 10;
    this.load.push(good);
    this.api.play('coin', 0.9 + this.load.length * 0.08);
    this.particles.burst(x, cart - 30, { count: 10, color: [YELLOW, RED, '#fff'], speed: 190, size: 7 });
    if (this.list.some((item) => !item.got)) {
      this.popups.add(x, cart - 80, this.mode('rebajas') ? '+20' : '+10', RED, 32);
      return;
    }
    const bonus = (40 + this.lists * 10) * (this.mode('compra-del-mes') ? 3 : 1);
    this.lists += 1;
    this.score += bonus;
    this.load = [];
    this.api.play('lap');
    this.popups.add(this.api.view.width / 2, cart - 190, `¡Compra hecha! +${bonus}`, RED, 40);
    this.newList();
  }

  private crash(item: Item) {
    this.lives -= 1;
    this.safe = 1.5;
    this.spin = 1;
    this.shake.add(12);
    this.api.play('hit');
    const { left, lane, cart } = this.aisle();
    this.particles.burst(left + (item.lane + 0.5) * lane, cart - 20, { count: 20, color: item.block === 'spill' ? ['#7fd0f0', '#fff'] : ['#c98f52', YELLOW, RED], speed: 260, size: 9 });
    if (this.lives > 0) return;
    this.end('¡Limpieza en el pasillo tres!', { score: this.score, detail: this.lists === 0 ? 'Mira la lista de arriba: solo cuentan esos productos.' : undefined, stats: [{ label: 'Listas completas', value: String(this.lists) }] });
  }

  override update(dt: number) {
    super.update(dt);
    this.spin = damp(this.spin, 0, 3, dt);
  }

  override hud() {
    return [...this.scoreHud(), { label: 'Paciencia', value: '●'.repeat(this.lives) || '–', hot: this.lives === 1 }];
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height, top }: View) {
    const { lane, left, cart } = this.aisle();
    ctx.fillStyle = '#f2f4f7';
    ctx.fillRect(0, 0, width, height);
    this.shake.apply(ctx);
    const roll = this.travelled % 120;
    // Baldosas
    for (let y = -120; y < height + 120; y += 60) for (let x = 0; x < 6; x++) if ((x + Math.round(y / 60)) % 2 === 0) {
      ctx.fillStyle = '#dfe5ec';
      ctx.fillRect(left + x * lane * 0.5, y + roll, lane * 0.5, 60);
    }
    // Estanterías a los lados
    for (const side of [0, 1]) {
      const edge = side ? left + lane * 3 : 0;
      const w = side ? width - edge : left;
      ctx.fillStyle = side ? BLUE : RED;
      ctx.fillRect(edge, 0, w, height);
      for (let i = Math.floor(-this.travelled / 96) - 1, y = -96 + (this.travelled % 96); y < height + 96; y += 96, i++) {
        ctx.fillStyle = 'rgba(32,26,61,.28)';
        ctx.fillRect(edge, y + 70, w, 10);
        for (let k = 0; k < Math.ceil(w / 62); k++) {
          const gx = side ? edge + 34 + k * 62 : left - 34 - k * 62;
          if ((i + k) % 5) at(ctx, gx, y + 40, () => product(ctx, GOODS[(((i * 3 + k * 5) % 8) + 8) % 8]!), 0, 0.72);
          else price(ctx, gx, y + 36, String(1 + (((i * 7) % 4) + 4) % 4), 0.7);
        }
      }
      ctx.fillStyle = INK;
      ctx.fillRect(side ? edge : edge + w - 6, 0, 6, height);
    }
    for (const item of [...this.items].sort((a, b) => a.y - b.y)) {
      const x = left + (item.lane + 0.5) * lane;
      if (item.good) {
        const wanted = this.list.some((entry) => entry.good === item.good && !entry.got);
        if (wanted) star(ctx, x, item.y, 45, this.time);
        at(ctx, x, item.y + Math.sin(this.time * 5 + item.y * 0.01) * 3, () => product(ctx, item.good!), 0, wanted ? 1.12 : 0.9);
      } else obstacle(ctx, x, item.y, item.block!, item.done);
    }
    if (this.safe <= 0 || Math.sin(this.time * 30) > -0.3 || this.over) this.cart(ctx, left + (this.x + 0.5) * lane, cart);
    this.particles.render(ctx);
    this.shopping(ctx, width, top);
    this.popups.render(ctx);
  }

  private shopping(ctx: CanvasRenderingContext2D, width: number, top: number) {
    const w = this.list.length * 58 + 22;
    const [x, y] = [width / 2 - w / 2, top + 6];
    at(ctx, width / 2, y + 34, () => {
      ctx.beginPath();
      ctx.roundRect(-w / 2, -34, w, 70, 6);
      paint(ctx, '#fff', INK, 4);
      ctx.fillStyle = RED;
      ctx.fillRect(-w / 2 + 2, -32, w - 4, 9);
    }, -0.015);
    this.list.forEach(({ good, got }, i) => at(ctx, x + 40 + i * 58, y + 40, () => {
      ctx.globalAlpha = got ? 0.3 : 1;
      product(ctx, good);
      ctx.globalAlpha = 1;
      if (got) line(ctx, [[-22, 2], [-6, 18], [26, -20]], '#1a9a4b', 9);
    }, 0, 0.78));
  }

  private cart(ctx: CanvasRenderingContext2D, x: number, y: number) {
    ellipse(ctx, x, y + 48, 44, 12, 'rgba(32,26,61,.2)');
    at(ctx, x, y, () => {
      // Quien empuja
      line(ctx, [[-22, 24], [-14, 54]], INK, 10);
      line(ctx, [[22, 24], [14, 54]], INK, 10);
      ellipse(ctx, 0, 66, 25, 17, YELLOW, INK, 5);
      circle(ctx, 0, 60, 17, INK);
      circle(ctx, 0, 62, 12, '#8a4b2a');
      for (const s of [-1, 1]) line(ctx, [[s * 18, 60], [s * 25, 28]], '#e8b08a', 8);
      for (const [dx, dy] of [[-30, -32], [30, -32], [-24, 22], [24, 22]] as const) roundRect(ctx, dx - 5, dy - 9, 10, 18, 4, INK);
      poly(ctx, [[-34, -42], [34, -42], [27, 26], [-27, 26]], '#dce6ef', INK, 5);
      for (let i = -2; i <= 2; i++) line(ctx, [[i * 12, -40], [i * 10, 24]], '#9db0c2', 2.5);
      for (let i = 0; i < 4; i++) line(ctx, [[-32 + i * 2, -28 + i * 15], [32 - i * 2, -28 + i * 15]], '#9db0c2', 2.5);
      this.load.forEach((good, i) => at(ctx, (i % 2 ? 11 : -11), -22 + Math.floor(i / 2) * 22, () => product(ctx, good), i * 0.6, 0.62));
      line(ctx, [[-29, 28], [29, 28]], RED, 9);
    }, (this.lane - this.x) * 0.45 + Math.sin(this.time * 26) * this.spin * 0.5);
  }
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, time: number) {
  poly(ctx, Array.from({ length: 24 }, (_, i) => {
    const [a, k] = [(i / 24) * Math.PI * 2 + time * 0.6, i % 2 ? r * 0.8 : r];
    return [x + Math.cos(a) * k, y + Math.sin(a) * k] as const;
  }), YELLOW, INK, 3);
}

function price(ctx: CanvasRenderingContext2D, x: number, y: number, value: string, s: number) {
  at(ctx, x, y, () => {
    star(ctx, 0, 0, 38, 0);
    text(ctx, `${value}€`, 0, 3, 34, RED);
  }, -0.15, s);
}

function obstacle(ctx: CanvasRenderingContext2D, x: number, y: number, kind: (typeof BLOCKS)[number], hit: boolean) {
  at(ctx, x, y, () => {
    if (kind === 'spill') {
      for (const [dx, dy, r] of [[0, 0, 34], [-26, 10, 20], [27, 6, 22], [6, -18, 22]] as const) ellipse(ctx, dx, dy, r, r * 0.66, '#7fd0f0');
      ellipse(ctx, -10, -8, 12, 5, '#d9f3ff');
      poly(ctx, [[-16, 12], [0, -44], [16, 12]], YELLOW, INK, 4);
      line(ctx, [[0, -22], [0, -8]], INK, 5);
      circle(ctx, 0, 2, 3, INK);
    } else if (kind === 'boxes') {
      for (const [dx, dy, s] of [[-20, 12, 40], [20, 14, 38], [0, -22, 40]] as const) {
        ctx.beginPath();
        ctx.rect(dx - s / 2, dy - s / 2, s, s);
        paint(ctx, hit ? '#e0b482' : '#c98f52', INK, 4);
        ctx.fillStyle = '#f0d2a4';
        ctx.fillRect(dx - 5, dy - s / 2 + 2, 10, s - 4);
      }
    } else for (let row = 0; row < 3; row++) for (let i = 0; i < 3 - row; i++) {
      const [cx, cy] = [(i - (2 - row) / 2) * 27, 22 - row * 27];
      roundRect(ctx, cx - 13, cy - 14, 26, 28, 5, INK);
      roundRect(ctx, cx - 10, cy - 11, 20, 22, 3, row % 2 ? BLUE : RED);
      ctx.fillStyle = '#fff';
      ctx.fillRect(cx - 10, cy - 3, 20, 7);
    }
  });
}

/** Productos con contorno gordo, en una caja de 50×50. */
function product(ctx: CanvasRenderingContext2D, good: Good) {
  switch (good) {
    case 'tomate':
      ellipse(ctx, 0, 3, 21, 18, RED, INK, 4);
      for (let i = 0; i < 5; i++) ellipse(ctx, Math.cos(i * 1.26 - 1.57) * 7, -12 + Math.sin(i * 1.26 - 1.57) * 4, 7, 3.4, '#1a9a4b', undefined, 0, i * 1.26 - 1.57);
      ellipse(ctx, -9, -1, 4, 3, 'rgba(255,255,255,.7)');
      break;
    case 'leche':
      poly(ctx, [[-13, -10], [-13, 23], [13, 23], [13, -10], [6, -22], [-6, -22]], '#fff', INK, 4);
      ctx.fillStyle = BLUE;
      ctx.fillRect(-11, 2, 22, 11);
      line(ctx, [[-13, -10], [13, -10]], INK, 3);
      break;
    case 'pan':
      ellipse(ctx, 0, 0, 25, 11, '#e2a04a', INK, 4, -0.6);
      for (const d of [-10, 0, 10]) line(ctx, [[d * 0.8 - 4, -d * 0.56 - 5], [d * 0.8 + 3, -d * 0.56 + 5]], '#fff1cf', 3.5);
      break;
    case 'queso':
      poly(ctx, [[-23, 8], [16, -16], [23, 2], [23, 18], [-23, 18]], '#ffc21a', INK, 4);
      circle(ctx, -4, 10, 4.5, '#d98f00');
      circle(ctx, 12, 4, 5.5, '#d98f00');
      break;
    case 'plátano':
      ctx.beginPath();
      ctx.moveTo(-18, -14);
      ctx.quadraticCurveTo(-12, 22, 22, 12);
      ctx.quadraticCurveTo(24, 6, 18, 3);
      ctx.quadraticCurveTo(-2, 6, -8, -18);
      ctx.closePath();
      paint(ctx, '#ffd91f', INK, 4);
      line(ctx, [[-13, -17], [-13, -23]], INK, 6);
      break;
    case 'huevos':
      for (const d of [-13, 0, 13]) ellipse(ctx, d, -4, 7.5, 11, '#fff3e0', INK, 3);
      poly(ctx, [[-24, 0], [24, 0], [20, 17], [-20, 17]], '#9aa4b5', INK, 4);
      break;
    case 'pescado':
      poly(ctx, [[8, 0], [25, -14], [25, 14]], '#5fb7d4', INK, 4);
      ellipse(ctx, -5, 0, 19, 12, '#5fb7d4', INK, 4);
      circle(ctx, -14, -3, 3, INK);
      line(ctx, [[-4, -7], [0, 0], [-4, 7]], INK, 2.5);
      break;
    default:
      for (const a of [-0.6, 0, 0.6]) ellipse(ctx, Math.sin(a) * 12, -19, 5, 12, '#1a9a4b', INK, 3, a);
      ellipse(ctx, 0, 6, 14, 18, '#f7a823', INK, 4);
      for (const d of [-7, 1, 9]) line(ctx, [[-9, d + 6], [9, d]], INK, 2);
  }
}
