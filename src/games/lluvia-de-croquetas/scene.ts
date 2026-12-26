import { at, BaseScene, between, circle, clamp, damp, ellipse, line, paint, poly, TAU, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';

const INK = '#141414';
const YELLOW = '#ffd21f';
const RED = '#ef2b2d';
const BLUE = '#1c9ad6';
const CREAM = '#fff6df';
const GOLD = '#c9822b';
/** Ancho de la escena en unidades propias; el alto depende de la pantalla. */
const WIDE = 760;
const TALL = 460;

type Kind = 'croqueta' | 'golden' | 'shoe' | 'cactus' | 'cloth';
interface Drop { x: number; y: number; vy: number; kind: Kind; spin: number; angle: number }
interface Bang { x: number; y: number; word: string; t: number; color: string }
const WORDS = ['¡ÑAM!', '¡PLOF!', '¡CRUNCH!', '¡YUM!', '¡TOMA!'] as const;

/** La abuela ha frito de más. Que no caiga ni una. */
export class LluviaDeCroquetasScene extends BaseScene {
  private readonly wide: number;
  private x: number;
  private goal: number | null = null;
  private lean = 0;
  private drops: Drop[] = [];
  private bangs: Bang[] = [];
  private next = 0.6;
  private lives = 3;
  private combo = 0;
  private caught = 0;
  private pile = 0;
  private dizzy = 0;
  private granny = 0.5;

  constructor(api: SceneApi) {
    super(api);
    this.wide = api.view.height > api.view.width ? TALL : WIDE;
    this.x = this.wide / 2;
  }

  private fit() {
    const { width, height, top, bottom } = this.api.view;
    const scale = Math.min(width / this.wide, (height - top - bottom) / 560);
    return { scale, left: (width - this.wide * scale) / 2, floor: (height - bottom) / scale - 40 };
  }

  protected pointer({ type, x }: PointerInput) {
    const { scale, left } = this.fit();
    if (type !== 'up' && type !== 'cancel') this.goal = (x - left) / scale;
  }

  protected action(_: string, down: boolean) {
    if (down) this.goal = null;
  }

  protected step(dt: number) {
    const before = this.x;
    this.dizzy = Math.max(0, this.dizzy - dt);
    const slow = this.dizzy > 0 ? 0.4 : 1;
    const move = Number(this.api.isHeld('right')) - Number(this.api.isHeld('left'));
    if (move) this.x += move * 560 * slow * dt;
    else if (this.goal !== null) this.x += clamp(this.goal - this.x, -1100 * slow * dt, 1100 * slow * dt);
    this.x = clamp(this.x, 46, this.wide - 46);
    this.lean = damp(this.lean, clamp((this.x - before) / dt / 2400, -0.22, 0.22), 9, dt);
    const hard = this.mode('dia-de-fiesta') ? clamp(0.5 + this.time / 120, 0, 1) : clamp(this.time / 90, 0, 1);
    const gold = this.mode('dia-de-fiesta') ? 0.3 : 0.05;
    const angry = this.mode('abuela-enfadada') ? 0.42 : 0.07 + hard * 0.2;
    this.granny = damp(this.granny, 0.5 + Math.sin(this.time * 0.9) * 0.38, 3, dt);
    this.next -= dt;
    if (this.next <= 0) {
      const roll = this.rng();
      const kind: Kind = roll < gold ? 'golden' : roll < gold + angry ? (this.rng() < 0.55 ? 'shoe' : 'cactus') : roll > 0.95 && this.lives < 3 ? 'cloth' : 'croqueta';
      const last = this.drops.at(-1);
      // Nunca más lejos de lo que da tiempo a correr.
      const x = clamp((last?.x ?? this.wide / 2) + between(this.rng, -1, 1) * (150 + hard * 130), 40, this.wide - 40);
      this.drops.push({ x, y: 70, vy: 60 + hard * 70, kind, spin: between(this.rng, -4, 4), angle: 0 });
      this.next = (1.02 - hard * 0.5 + this.rng() * 0.25) * (this.mode('abuela-enfadada') ? 0.75 : 1);
    }
    const { floor } = this.fit();
    const plate = floor - 96 - Math.min(this.pile, 8) * 5;
    for (const drop of this.drops) {
      drop.vy += (250 + hard * 190) * dt;
      drop.y += drop.vy * dt;
      drop.angle += drop.spin * dt;
      const bad = drop.kind === 'shoe' || drop.kind === 'cactus';
      if (drop.y > plate - 12 && drop.y < plate + 46 && Math.abs(drop.x - this.x) < (bad ? 48 : 66)) {
        this.grab(drop, plate);
        drop.y = 9999;
      } else if (drop.y > floor && drop.y < 9000) {
        drop.y = 9999;
        if (bad || drop.kind === 'cloth') continue;
        this.combo = 0;
        this.miss(drop.x, floor, '¡CHOF!');
      }
    }
    this.drops = this.drops.filter((drop) => drop.y < 9000);
  }

  private grab(drop: Drop, y: number) {
    if (drop.kind === 'shoe' || drop.kind === 'cactus') {
      this.combo = 0;
      this.pile = 0;
      this.dizzy = 0.8;
      this.miss(drop.x, y, drop.kind === 'shoe' ? '¡PAF!' : '¡AY!');
      return;
    }
    if (drop.kind === 'cloth') {
      this.lives = Math.min(3, this.lives + 1);
      this.bang(drop.x, y - 40, '¡LIMPIO!', BLUE);
      this.api.play('lap');
      return;
    }
    this.caught += 1;
    this.combo += 1;
    this.pile += 1;
    if (this.pile > 10) this.pile = 1;
    const many = 1 + Math.floor(this.combo / 10);
    this.score += (drop.kind === 'golden' ? 10 : 1) * many;
    this.api.play(drop.kind === 'golden' ? 'coin' : 'catch', 0.85 + (this.combo % 10) * 0.05);
    if (drop.kind === 'golden') this.bang(drop.x, y - 50, '¡DE ORO!', YELLOW);
    else if (this.combo % 10 === 0) this.bang(drop.x, y - 50, `×${many}`, RED);
    else if (this.rng() < 0.3) this.bang(drop.x, y - 40, WORDS[Math.floor(this.rng() * WORDS.length)]!, this.rng() < 0.5 ? YELLOW : BLUE);
  }

  private miss(x: number, y: number, word: string) {
    this.lives -= 1;
    this.bang(x, y - 36, word, RED);
    this.shake.add(12);
    this.api.play('hit');
    if (this.lives <= 0) this.end('¡Cocina cerrada!', { score: this.score, stats: [{ label: 'Croquetas', value: String(this.caught) }] });
  }

  private bang(x: number, y: number, word: string, color: string) {
    this.bangs.push({ x, y, word, t: 1, color });
  }

  override update(dt: number) {
    super.update(dt);
    for (const bang of this.bangs) bang.t -= dt * 1.5;
    this.bangs = this.bangs.filter((bang) => bang.t > 0);
  }

  override hud() {
    return [...this.scoreHud('Croquetas'), { label: 'Manteles', value: '●'.repeat(Math.max(0, this.lives)) || '–', hot: this.lives === 1 }, ...(this.combo >= 10 ? [{ label: 'Racha', value: `×${1 + Math.floor(this.combo / 10)}`, hot: true }] : [])];
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height }: View) {
    ctx.fillStyle = '#7fd0f2';
    ctx.fillRect(0, 0, width, height);
    // Trama de puntos de tebeo
    const { scale, left, floor } = this.fit();
    for (let y = 0; y * 17 < height * 0.75; y++) for (let x = 0; x * 17 < width + 17; x++) circle(ctx, x * 17 + (y % 2) * 8.5, y * 17, Math.max(0, 6.2 - (y * 17 * 7.5) / height), '#48b6e4');
    ctx.save();
    this.shake.apply(ctx);
    ctx.translate(left, 0);
    ctx.scale(scale, scale);
    const [from, to] = [-left / scale - 20, (width - left) / scale + 20];
    // Fachada con balcón
    for (let i = Math.floor(from / 230); i * 230 < to; i++) {
      const x = i * 230 + 30;
      const tall = 190 + Math.abs((i * 57) % 90);
      ctx.beginPath();
      ctx.rect(x, floor - tall, 176, tall + 40);
      paint(ctx, ['#ffb3a0', '#ffe08a', '#b8e2b0'][((i % 3) + 3) % 3]!, INK, 5);
      for (const [wx, wy] of [[24, 26], [104, 26], [24, 104], [104, 104]] as const) {
        ctx.beginPath();
        ctx.rect(x + wx, floor - tall + wy, 46, 50);
        paint(ctx, CREAM, INK, 4);
        line(ctx, [[x + wx + 23, floor - tall + wy], [x + wx + 23, floor - tall + wy + 50]], INK, 3);
      }
    }
    ctx.beginPath();
    ctx.rect(from, floor, to - from, 300);
    paint(ctx, '#8b5fbf', INK, 6);
    for (let x = Math.floor(from / 60) * 60; x < to; x += 60) line(ctx, [[x, floor + 6], [x - 24, floor + 70]], INK, 3);
    this.kitchen(ctx, from, to);
    for (const drop of this.drops) at(ctx, drop.x, drop.y, () => {
      item(ctx, drop.kind);
    }, drop.angle);
    for (const drop of this.drops) for (const dx of [-12, 0, 12]) line(ctx, [[drop.x + dx, drop.y - 34 - Math.abs(dx)], [drop.x + dx, drop.y - 56 - Math.abs(dx) - drop.vy * 0.04]], INK, 3);
    this.boy(ctx, floor);
    for (const bang of this.bangs) at(ctx, clamp(bang.x, 90, this.wide - 90), bang.y - (1 - bang.t) * 30, () => {
      const size = 34;
      const w = bang.word.length * 9 + 38;
      poly(ctx, Array.from({ length: 22 }, (_, i) => {
        const k = i % 2 ? 0.72 : 1.08;
        return [Math.cos((i / 22) * TAU) * w * k, Math.sin((i / 22) * TAU) * 40 * k] as const;
      }), bang.color, INK, 5);
      ctx.lineWidth = 8;
      ctx.strokeStyle = INK;
      ctx.lineJoin = 'round';
      text(ctx, bang.word, 0, 2, size, INK);
      ctx.strokeText(bang.word, 0, 2);
      text(ctx, bang.word, 0, 2, size, '#fff');
    }, -0.1, clamp((1 - bang.t) * 9, 0, 1) * clamp(bang.t * 4, 0, 1));
    ctx.restore();
  }

  /** La abuela, con la sartén, pasea por el balcón. */
  private kitchen(ctx: CanvasRenderingContext2D, from: number, to: number) {
    const y = 74;
    const x = this.granny * this.wide;
    at(ctx, x, y, () => {
      ctx.beginPath();
      ctx.moveTo(-36, 4);
      ctx.quadraticCurveTo(-34, -30, 0, -30);
      ctx.quadraticCurveTo(34, -30, 36, 4);
      paint(ctx, RED, INK, 5);
      circle(ctx, 0, -42, 24, INK);
      circle(ctx, 0, -42, 20, '#ffd3ae');
      ctx.beginPath();
      ctx.arc(0, -46, 22, Math.PI, 0);
      paint(ctx, '#e4e4ea', INK, 4);
      circle(ctx, 0, -70, 11, INK);
      circle(ctx, 0, -70, 7.5, '#e4e4ea');
      for (const s of [-1, 1]) {
        circle(ctx, s * 8, -42, 7, INK);
        circle(ctx, s * 8, -42, 4.5, '#fff');
        circle(ctx, s * 8, -41, 2, INK);
      }
      ctx.beginPath();
      ctx.arc(0, -34, 7, 0.2, Math.PI - 0.2);
      paint(ctx, null, INK, 3.5);
      const shake = Math.sin(this.time * 16) * 4;
      line(ctx, [[30, -12], [54, -16 + shake]], INK, 12);
      line(ctx, [[30, -12], [54, -16 + shake]], '#ffd3ae', 6);
      ellipse(ctx, 82, -16 + shake, 29, 10, '#3a3a3a', INK, 5);
      for (const dx of [-12, 2, 14]) ellipse(ctx, 82 + dx, -22 + shake, 9, 6, GOLD, INK, 3);
    });
    ctx.fillStyle = INK;
    ctx.fillRect(from, y, to - from, 14);
    ctx.fillStyle = CREAM;
    ctx.fillRect(from, y + 3, to - from, 7);
  }

  private boy(ctx: CanvasRenderingContext2D, floor: number) {
    const run = Math.abs(this.lean) > 0.02 ? Math.sin(this.time * 22) : 0;
    at(ctx, this.x, floor, () => {
      for (const s of [-1, 1]) {
        line(ctx, [[s * 10, -34], [s * 13 + run * s * 13, -5]], INK, 14);
        ellipse(ctx, s * 16 + run * s * 13, -2, 13, 7, RED, INK, 4);
      }
      ctx.beginPath();
      ctx.roundRect(-22, -74, 44, 46, 12);
      paint(ctx, BLUE, INK, 5);
      line(ctx, [[-20, -54], [20, -54]], '#fff', 7);
      circle(ctx, 0, -84, 27, INK);
      circle(ctx, 0, -84, 23, '#ffd3ae');
      poly(ctx, [[-22, -92], [-26, -108], [-10, -103], [-2, -118], [8, -104], [25, -108], [22, -90]], INK);
      const happy = this.combo > 4;
      for (const s of [-1, 1]) {
        if (this.dizzy > 0) {
          line(ctx, [[s * 9 - 4, -90], [s * 9 + 4, -82]], INK, 3.5);
          line(ctx, [[s * 9 + 4, -90], [s * 9 - 4, -82]], INK, 3.5);
        } else ellipse(ctx, s * 9, -86, 3.6, 5, INK);
      }
      ctx.beginPath();
      if (this.dizzy > 0) ctx.arc(0, -68, 7, Math.PI, 0);
      else ctx.arc(0, -77, happy ? 10 : 7, 0.1, Math.PI - 0.1);
      ctx.closePath();
      paint(ctx, happy ? RED : null, INK, 3.5);
      // Brazos en alto y fuente con las croquetas apiladas
      for (const s of [-1, 1]) {
        line(ctx, [[s * 18, -66], [s * 40, -104]], INK, 13);
        line(ctx, [[s * 18, -66], [s * 40, -104]], '#ffd3ae', 7);
      }
      for (let i = 0; i < this.pile; i++) {
        const row = i < 4 ? 0 : i < 7 ? 1 : i < 9 ? 2 : 3;
        const inRow = [4, 3, 2, 1][row]!;
        const n = i - [0, 4, 7, 9][row]!;
        at(ctx, (n - (inRow - 1) / 2) * 27, -122 - row * 14, () => item(ctx, 'croqueta'), 0.1 * (n - 1), 0.62);
      }
      ctx.beginPath();
      ctx.moveTo(-68, -116);
      ctx.lineTo(68, -116);
      ctx.quadraticCurveTo(52, -98, 34, -98);
      ctx.lineTo(-34, -98);
      ctx.quadraticCurveTo(-52, -98, -68, -116);
      ctx.closePath();
      paint(ctx, '#fff', INK, 5);
      line(ctx, [[-48, -109], [48, -109]], BLUE, 4);
    }, this.lean);
  }
}

function item(ctx: CanvasRenderingContext2D, kind: Kind) {
  if (kind === 'croqueta' || kind === 'golden') {
    ctx.beginPath();
    ctx.roundRect(-24, -13, 48, 26, 13);
    paint(ctx, kind === 'golden' ? YELLOW : GOLD, INK, 5);
    for (const [x, y] of [[-12, -4], [-2, 4], [9, -3], [15, 5], [-15, 5], [3, -6]] as const) circle(ctx, x, y, 2.3, kind === 'golden' ? '#fff' : '#7d4a12');
    if (kind === 'golden') for (const s of [-1, 1]) poly(ctx, [[s * 26, -20], [s * 30, -12], [s * 38, -9], [s * 30, -6], [s * 26, 2], [s * 22, -6], [s * 16, -9], [s * 22, -12]], '#fff', INK, 2.5);
  } else if (kind === 'shoe') {
    ctx.beginPath();
    ctx.moveTo(-28, -6);
    ctx.quadraticCurveTo(-30, 14, -14, 14);
    ctx.lineTo(20, 14);
    ctx.quadraticCurveTo(34, 12, 28, -2);
    ctx.quadraticCurveTo(20, -12, 8, -4);
    ctx.quadraticCurveTo(-8, 4, -28, -6);
    paint(ctx, '#e85aa0', INK, 5);
    circle(ctx, 18, -6, 7, INK);
    circle(ctx, 18, -6, 4.5, '#fff');
  } else if (kind === 'cactus') {
    poly(ctx, [[-16, 8], [16, 8], [11, 28], [-11, 28]], RED, INK, 4.5);
    ellipse(ctx, 0, -8, 15, 19, '#3fae49', INK, 5);
    for (const [x, y] of [[-6, -16], [5, -12], [-4, -4], [7, 0]] as const) line(ctx, [[x, y], [x + 3, y - 5]], '#fff', 3);
    circle(ctx, 0, -27, 6, '#ff8fc0');
  } else {
    poly(ctx, [[-26, -14], [26, -14], [26, 16], [13, 10], [0, 18], [-13, 10], [-26, 16]], '#fff', INK, 5);
    for (const x of [-14, 0, 14]) line(ctx, [[x, -12], [x, 8]], RED, 6);
  }
}
