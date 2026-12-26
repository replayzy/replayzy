import { at, BaseScene, circle, clamp, damp, line, paint, pick, poly, roundRect, text } from '@/game-kit';
import type { PointerInput, View } from '@/game-kit';

const INK = '#23304a';
const RED = '#d8412f';
const BLUE = '#2f6db5';
const CREAM = '#fdf3dc';
const STAMPS = [
  { id: 'boat', color: BLUE }, { id: 'plane', color: RED }, { id: 'tree', color: '#3d8a56' },
  { id: 'house', color: '#e08a1e' }, { id: 'moon', color: '#6c4fa3' }, { id: 'fish', color: '#1f9aa0' },
] as const;
type Stamp = (typeof STAMPS)[number];
type Side = 'left' | 'right' | 'up';
const DIRECTION: Record<Side, [number, number]> = { left: [-1, 0], right: [1, 0], up: [0, -1] };

interface Letter { stamp: Stamp; name: string; tilt: number; tone: string }
const STREETS = ['C/ Pez, 8', 'Pza. Mayor, 1', 'Av. del Mar, 32', 'C/ Luna, 5', 'Camino Alto, 9', 'C/ Olmo, 14'] as const;

/** Manda cada carta al buzón que tiene su mismo sello. */
export class BuzonExpressScene extends BaseScene {
  private boxes: Partial<Record<Side, Stamp>>;
  private letters: Letter[] = [];
  private flying: { letter: Letter; side: Side; t: number; x: number; ok: boolean }[] = [];
  private fuel = 1;
  private streak = 0;
  private bestStreak = 0;
  private sorted = 0;
  private drag: { x: number; y: number } | null = null;
  private offset = { x: 0, y: 0 };
  private slot = 0;
  private wobble: Record<Side, number> = { left: 0, right: 0, up: 0 };

  constructor(...args: ConstructorParameters<typeof BaseScene>) {
    super(...args);
    const three = this.mode('tres-buzones');
    const [a, b, c] = this.deal(three ? 3 : 2);
    this.boxes = { left: a!, right: b!, ...(three ? { up: c! } : {}) };
    while (this.letters.length < 4) this.letters.push(this.write());
  }

  private deal(count: number) {
    const pool = [...STAMPS] as Stamp[];
    return Array.from({ length: count }, () => pool.splice(Math.floor(this.rng() * pool.length), 1)[0]!);
  }

  private write(): Letter {
    return {
      stamp: pick(this.rng, Object.values(this.boxes)), name: pick(this.rng, STREETS),
      tilt: (this.rng() - 0.5) * 0.14, tone: pick(this.rng, [CREAM, '#f6dfc0', '#e6ecf2', '#fbd9d3']),
    };
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type === 'down') this.drag = { x, y };
    else if (type === 'move' && this.drag) this.offset = { x: x - this.drag.x, y: Math.min(0, y - this.drag.y) };
    else if (type === 'up' && this.drag) {
      const { x: dx, y: dy } = this.offset;
      if (this.boxes.up && dy < -50 && Math.abs(dy) > Math.abs(dx)) this.send('up');
      else if (Math.abs(dx) > 40) this.send(dx < 0 ? 'left' : 'right');
      else {
        // Un toque sobre un buzón también vale.
        const { width, height } = this.api.view;
        if (this.boxes.up && y < height * 0.38 && Math.abs(x - width / 2) < 120) this.send('up');
        else if (Math.abs(x - width / 2) > 90) this.send(x < width / 2 ? 'left' : 'right');
      }
    }
    if (type === 'up' || type === 'cancel') {
      this.drag = null;
      this.offset = { x: 0, y: 0 };
    }
  }

  protected action(action: string, down: boolean) {
    if (down && (action === 'left' || action === 'right' || (action === 'up' && this.boxes.up))) this.send(action);
  }

  private send(side: Side) {
    const letter = this.letters.shift()!;
    const ok = this.boxes[side]?.id === letter.stamp.id;
    this.flying.push({ letter, side, t: 0, x: this.offset.x, ok });
    this.wobble[side] = 1;
    this.slot = 1;
    const { width, height } = this.api.view;
    if (ok) {
      this.sorted += 1;
      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      const bonus = Math.min(5, 1 + Math.floor(this.streak / 8));
      this.score += bonus;
      this.fuel = Math.min(1, this.fuel + (this.mode('reparto-urgente') ? 0.13 : 0.085));
      this.api.play('tap', 1 + Math.min(this.streak, 16) * 0.04);
      if (this.streak % 8 === 0) {
        this.popups.add(width / 2, height * 0.42, `¡Racha! ×${bonus}`, RED, 34);
        this.api.play('coin');
      }
    } else {
      this.streak = 0;
      this.fuel -= 0.2;
      this.shake.add(8);
      this.api.play('hit');
      this.popups.add(width / 2, height * 0.42, '¡Devuelta!', RED, 34);
    }
    // Los buzones cambian de sello cada quince cartas.
    if (this.sorted > 0 && ok && this.sorted % (this.mode('tres-buzones') ? 10 : 15) === 0) {
      const three = this.sorted >= 30 || this.mode('tres-buzones');
      const [a, b, c] = this.deal(three ? 3 : 2);
      this.boxes = { left: a!, right: b!, ...(three ? { up: c! } : {}) };
      this.letters = [];
      this.popups.add(width / 2, height * 0.3, '¡Cambio de ruta!', INK, 36);
      this.api.play('lap');
      this.wobble = { left: 1, right: 1, up: 1 };
    }
    while (this.letters.length < 4) this.letters.push(this.write());
  }

  protected step(dt: number) {
    this.fuel -= dt * (this.mode('reparto-urgente') ? 2 : 1) * (0.075 + Math.min(this.sorted, 150) * 0.0011);
    this.slot = damp(this.slot, 0, 12, dt);
    for (const side of ['left', 'right', 'up'] as const) this.wobble[side] = damp(this.wobble[side], 0, 5, dt);
    for (const item of this.flying) item.t += dt * 4.2;
    this.flying = this.flying.filter((item) => item.t < 1);
    if (this.fuel <= 0) {
      this.api.play('lose');
      this.end('¡Se fue el camión!', {
        detail: this.sorted < 20 ? 'Fíjate en el dibujo del sello, no en el color del sobre.' : undefined, score: this.score,
        stats: [{ label: 'Cartas', value: String(this.sorted) }, { label: 'Mejor racha', value: String(this.bestStreak) }],
      });
    }
  }

  private place(side: Side, { width, height }: View) {
    const reach = Math.min(width * 0.37, 330);
    return side === 'up' ? { x: width / 2, y: height * 0.27 } : { x: width / 2 + (side === 'left' ? -reach : reach), y: height * 0.6 };
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { width, height } = view;
    ctx.fillStyle = '#cfe3ea';
    ctx.fillRect(0, 0, width, height);
    // Mesa de clasificar y marco de sobre aéreo
    ctx.fillStyle = '#bcd5df';
    for (let i = 0; i < width / 46; i++) ctx.fillRect(i * 46, 0, 2, height);
    for (let i = -1; i < width / 40 + 1; i++) {
      const color = i % 3 === 0 ? RED : i % 3 === 1 ? CREAM : BLUE;
      poly(ctx, [[i * 40, height], [i * 40 + 18, height - 20], [i * 40 + 58, height - 20], [i * 40 + 40, height]], color);
    }
    this.shake.apply(ctx);
    const scale = Math.min(1, width / 660);
    for (const side of ['left', 'right', 'up'] as const) {
      const stamp = this.boxes[side];
      if (!stamp) continue;
      const { x, y } = this.place(side, view);
      at(ctx, x, y, () => this.mailbox(ctx, stamp), Math.sin(this.time * 34) * this.wobble[side] * 0.09, (side === 'up' ? 0.62 : 0.95) * scale);
    }
    for (let i = this.letters.length - 1; i >= 0; i--) {
      const depth = i + this.slot;
      const [dx, dy] = i === 0 ? [this.offset.x, this.offset.y] : [0, 0];
      at(ctx, width / 2 + dx, height * 0.64 + depth * 13 + dy, () => this.envelope(ctx, this.letters[i]!), this.letters[i]!.tilt + dx * 0.001, scale * (1 - depth * 0.05));
    }
    for (const { letter, side, t, x } of this.flying) {
      const goal = this.place(side, view);
      const [ux] = DIRECTION[side];
      at(ctx, width / 2 + x + (goal.x - width / 2 - x) * t, height * 0.64 + (goal.y - 40 * scale - height * 0.64) * t, () => this.envelope(ctx, letter), ux * t * 0.7, scale * (1 - t * 0.75));
    }
    // El camión espera: la barra es su humo
    const bar = Math.min(420, width - 60);
    roundRect(ctx, width / 2 - bar / 2 - 5, height - 60, bar + 10, 26, 13, INK);
    roundRect(ctx, width / 2 - bar / 2, height - 55, Math.max(16, bar * clamp(this.fuel, 0, 1)), 16, 8, this.fuel < 0.3 ? RED : '#ffcf4a');
    at(ctx, width / 2 - bar / 2 + bar * clamp(this.fuel, 0, 1), height - 50, () => {
      roundRect(ctx, -34, -26, 44, 34, 5, INK);
      roundRect(ctx, -30, -22, 36, 26, 3, '#ffcf4a');
      roundRect(ctx, 8, -14, 24, 22, 5, INK);
      roundRect(ctx, 12, -10, 13, 9, 2, '#cfe3ea');
      for (const x of [-20, 16]) circle(ctx, x, 9, 8, INK);
      for (const x of [-20, 16]) circle(ctx, x, 9, 3, CREAM);
    }, Math.sin(this.time * 22) * 0.02);
    this.popups.render(ctx);
  }

  private mailbox(ctx: CanvasRenderingContext2D, stamp: Stamp) {
    roundRect(ctx, -20, 60, 40, 120, 4, INK);
    ctx.beginPath();
    ctx.moveTo(-82, 80);
    ctx.lineTo(-82, -40);
    ctx.quadraticCurveTo(-82, -112, 0, -112);
    ctx.quadraticCurveTo(82, -112, 82, -40);
    ctx.lineTo(82, 80);
    ctx.closePath();
    paint(ctx, '#ffcf4a', INK, 7);
    roundRect(ctx, -56, -76, 112, 18, 9, INK);
    this.stamp(ctx, stamp, 0, 12, 50);
  }

  private envelope(ctx: CanvasRenderingContext2D, { stamp, name, tone }: Letter) {
    roundRect(ctx, -122, -74, 252, 160, 6, 'rgba(35,48,74,.25)');
    ctx.beginPath();
    ctx.roundRect(-126, -80, 252, 160, 6);
    paint(ctx, tone, INK, 5);
    for (let i = 0; i < 12; i++) poly(ctx, [[-122 + i * 21, 76], [-114 + i * 21, 66], [-102 + i * 21, 66], [-110 + i * 21, 76]], i % 2 ? RED : BLUE);
    text(ctx, name, -108, 2, 20, INK, 'left');
    line(ctx, [[-108, 24], [-10, 24]], INK, 3);
    line(ctx, [[-108, 42], [-40, 42]], INK, 3);
    this.stamp(ctx, stamp, 64, -14, 44);
    for (let i = 0; i < 3; i++) line(ctx, [[-20, -58 + i * 9], [8, -62 + i * 9], [30, -56 + i * 9]], 'rgba(35,48,74,.45)', 3);
  }

  private stamp(ctx: CanvasRenderingContext2D, { id, color }: Stamp, x: number, y: number, r: number) {
    at(ctx, x, y, () => {
      ctx.fillStyle = '#fff';
      ctx.fillRect(-46, -50, 92, 100);
      for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
        circle(ctx, -38 + i * 15.2, s * 50, 4.4, INK);
        circle(ctx, s * 46, -42 + i * 17, 4.4, INK);
      }
      ctx.fillStyle = color;
      ctx.fillRect(-37, -41, 74, 82);
      if (id === 'boat') {
        poly(ctx, [[-28, 14], [28, 14], [18, 30], [-18, 30]], '#fff');
        poly(ctx, [[-2, -30], [-2, 8], [-26, 8]], '#fff');
        poly(ctx, [[4, -22], [4, 8], [22, 8]], '#fff');
      } else if (id === 'plane') poly(ctx, [[-30, 4], [30, -28], [8, 30], [0, 8]], '#fff');
      else if (id === 'tree') {
        poly(ctx, [[0, -34], [24, 0], [-24, 0]], '#fff');
        poly(ctx, [[0, -14], [28, 22], [-28, 22]], '#fff');
        ctx.fillRect(-5, 20, 10, 14);
      } else if (id === 'house') {
        poly(ctx, [[0, -32], [30, -4], [-30, -4]], '#fff');
        ctx.fillStyle = '#fff';
        ctx.fillRect(-21, -4, 42, 34);
        ctx.fillStyle = color;
        ctx.fillRect(-7, 8, 14, 22);
      } else if (id === 'moon') {
        circle(ctx, 0, 0, 27, '#fff');
        circle(ctx, 12, -8, 23, color);
      } else {
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.ellipse(-5, 0, 23, 15, 0, 0, 7);
        ctx.fill();
        poly(ctx, [[12, 0], [32, -15], [32, 15]], '#fff');
        circle(ctx, -15, -4, 3.5, color);
      }
    }, 0, r / 50);
  }
}
