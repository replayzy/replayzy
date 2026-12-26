import { at, BaseScene, between, circle, ellipse, line, paint, pick, poly, roundRect, text } from '@/game-kit';
import type { PointerInput, View } from '@/game-kit';

const INK = '#3a2114';
const SAND = '#e9b872';
const RUST = '#b5472a';
const CREAM = '#fbe9c6';
const NAMES = ['Paco Polvorón', 'La Zurda', 'Don Bigotes', 'Rita Rápida', 'Tío Cactus', 'Bruno Bostezo', 'La Coyota', 'Pepe Siesta', 'Marga Trueno', 'El Merengue'] as const;
const DECOYS = ['cactus', 'cow', 'boot'] as const;
type Sign = 'pie' | (typeof DECOYS)[number];
type Phase = 'enter' | 'wait' | 'draw' | 'done';

interface Rival { name: string; hat: number; face: string; shirt: string; beard: number; time: number }

/** Duelo de tartazos: lanza la tarta en cuanto el cartel la enseñe, y ni un segundo antes. */
export class DueloAlSolScene extends BaseScene {
  private phase: Phase = 'enter';
  private clock = 0;
  private limit = 1;
  private sign: Sign | null = null;
  private signs: { at: number; sign: Sign }[] = [];
  private lives = this.mode('un-tiro') ? 1 : 3;
  private round = 0;
  private rival!: Rival;
  private outcome: 'won' | 'lost' | 'early' | null = null;
  private fastest = Infinity;
  private pie = { t: -1, mine: true };

  constructor(...args: ConstructorParameters<typeof BaseScene>) {
    super(...args);
    this.nextRival();
  }

  private nextRival() {
    const { rng } = this;
    this.rival = {
      name: NAMES[this.round % NAMES.length]!, hat: Math.floor(rng() * 4), face: pick(rng, ['#e8b088', '#c98658', '#f1c7a0', '#9c623f']),
      shirt: pick(rng, ['#2f6f73', '#b5472a', '#6b4a7c', '#4f6b2e']), beard: Math.floor(rng() * 4),
      time: Math.max(0.3, 0.95 * 0.93 ** (this.round + (this.mode('un-tiro') ? 3 : 0))),
    };
    this.phase = 'enter';
    this.clock = 0;
    this.sign = null;
    this.outcome = null;
    this.pie.t = -1;
  }

  private arm() {
    this.phase = 'wait';
    this.clock = 0;
    this.signs = [];
    let when = between(this.rng, 1.1, 2.6);
    // Carteles de despiste: no son la tarta.
    const liars = this.mode('farsantes');
    for (let i = 0; i < (liars ? 4 : 2) && (liars || this.round > 1) && this.rng() < (liars ? 0.8 : 0.55); i++) {
      this.signs.push({ at: when, sign: pick(this.rng, DECOYS) });
      when += between(this.rng, 0.9, 1.9);
    }
    this.signs.push({ at: when, sign: 'pie' });
  }

  protected pointer({ type }: PointerInput) {
    if (type === 'down') this.throwPie();
  }

  protected action(_: string, down: boolean) {
    if (down) this.throwPie();
  }

  private throwPie() {
    if (this.phase === 'wait') this.resolve('early');
    else if (this.phase === 'draw') {
      this.fastest = Math.min(this.fastest, this.clock);
      const points = Math.max(10, Math.round((1 - this.clock) * 100));
      this.score += points;
      this.popups.add(this.api.view.width / 2, this.api.view.height * 0.3, `+${points}`, CREAM, 40);
      this.resolve('won');
    }
  }

  private resolve(outcome: 'won' | 'lost' | 'early') {
    this.phase = 'done';
    this.limit = this.clock;
    this.clock = 0;
    this.outcome = outcome;
    this.pie = { t: 0, mine: outcome === 'won' };
    this.api.play(outcome === 'won' ? 'boost' : outcome === 'early' ? 'hit' : 'tap', outcome === 'won' ? 1.6 : 1);
    if (outcome !== 'won') this.lives -= 1;
  }

  protected step(dt: number) {
    this.clock += dt;
    if (this.phase === 'enter' && this.clock > 0.9) this.arm();
    else if (this.phase === 'wait') {
      const next = this.signs[0];
      if (next && this.clock >= next.at) {
        this.signs.shift();
        this.sign = next.sign;
        this.api.play(next.sign === 'pie' ? 'lap' : 'tap', next.sign === 'pie' ? 1.3 : 0.5);
        if (next.sign === 'pie') {
          this.phase = 'draw';
          this.clock = 0;
        }
      } else if (this.sign && next && next.at - this.clock < 0.35) this.sign = null;
    } else if (this.phase === 'draw' && this.clock > this.rival.time) this.resolve('lost');
    else if (this.phase === 'done') {
      const before = this.pie.t;
      this.pie.t += dt * 3.4;
      if (before < 1 && this.pie.t >= 1) {
        this.api.play('hit', 1.3);
        this.shake.add(9);
        const { width, height } = this.api.view;
        this.particles.burst(width / 2, this.pie.mine ? height * 0.5 : height * 0.85, { count: 40, color: [CREAM, '#fff', '#f0a35a'], speed: 380, size: 12, life: 0.8 });
      }
      if (this.clock > 1.7) {
        if (this.lives <= 0) {
          this.end('¡Tartazo en toda la cara!', {
            delay: 0.1, detail: this.round < 3 ? 'Espera a ver la tarta en el cartel. Si te adelantas, pierdes el duelo.' : undefined, score: this.score,
            stats: [{ label: 'Duelos ganados', value: String(this.round) }, ...(this.fastest < 9 ? [{ label: 'Tu mejor reflejo', value: `${Math.round(this.fastest * 1000)} ms` }] : [])],
          });
          return;
        }
        if (this.outcome === 'won') this.round += 1;
        this.nextRival();
      }
    }
  }

  override hud() {
    return [...this.scoreHud(), { label: 'Tartas', value: '●'.repeat(Math.max(0, this.lives)) + '○'.repeat(3 - Math.max(0, this.lives)), hot: this.lives === 1 }];
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { width, height } = view;
    this.shake.apply(ctx);
    this.town(ctx, view);
    const walk = this.phase === 'enter' ? Math.max(0, 1 - this.clock / 0.7) : 0;
    const scale = Math.min(1.25, height / 600);
    at(ctx, width / 2 + walk * width * 0.7, height * 0.84, () => this.cowboy(ctx), walk ? Math.sin(this.clock * 20) * 0.05 : 0, scale);
    this.board(ctx, view);
    if (this.phase === 'done' && this.pie.t < 1) {
      const t = this.pie.mine ? this.pie.t : 1 - this.pie.t;
      const size = (this.pie.mine ? 1.6 - t : 1.9 - t * 1.2) * scale;
      at(ctx, width / 2, height * (1.02 - t * 0.5) - Math.sin(t * Math.PI) * 90, () => this.drawPie(ctx), this.clock * 9, size);
    }
    this.particles.render(ctx);
    if (this.phase === 'done' && !this.pie.mine && this.pie.t >= 1) {
      // Merengue resbalando por la pantalla
      ctx.fillStyle = CREAM;
      for (let i = 0; i < 7; i++) {
        const y = height * 0.45 + ((i * 53) % 90) + this.clock * 60;
        ctx.beginPath();
        ctx.ellipse(width * (0.2 + i * 0.1), y, 48, 62 + (i % 3) * 26, 0, 0, 7);
        ctx.fill();
      }
    }
    const caption = this.phase === 'enter' ? this.rival.name : this.outcome === 'won' ? '¡En toda la cara!' : this.outcome === 'early' ? '¡Demasiado pronto!' : this.outcome === 'lost' ? '¡Te ganó por la mano!' : '';
    if (caption) {
      const size = Math.min(44, width / 13);
      ctx.lineWidth = 10;
      ctx.strokeStyle = INK;
      ctx.lineJoin = 'round';
      text(ctx, caption, width / 2, height * 0.93, size, CREAM);
      ctx.strokeText(caption, width / 2, height * 0.93);
      ctx.fillText(caption, width / 2, height * 0.93);
    }
    if (this.outcome === 'won' && this.limit < 9) text(ctx, `${Math.round(this.limit * 1000)} ms`, width / 2, height * 0.985, 20, INK);
    this.popups.render(ctx);
  }

  private drawPie(ctx: CanvasRenderingContext2D) {
    ellipse(ctx, 0, 14, 48, 15, '#b9773a', INK, 5);
    ctx.beginPath();
    ctx.moveTo(-42, 8);
    ctx.bezierCurveTo(-52, -20, -26, -22, -22, -20);
    ctx.bezierCurveTo(-18, -46, 18, -46, 22, -20);
    ctx.bezierCurveTo(30, -24, 52, -18, 42, 8);
    ctx.closePath();
    paint(ctx, CREAM, INK, 5);
    circle(ctx, 0, -40, 8, INK);
    circle(ctx, 0, -40, 5, RUST);
  }

  private board(ctx: CanvasRenderingContext2D, { width, height, top }: View) {
    const scale = Math.min(1, height / 640);
    at(ctx, width / 2, top + 14, () => {
      const up = this.sign !== null;
      line(ctx, [[-70, -80], [-70, 10]], INK, 5);
      line(ctx, [[70, -80], [70, 10]], INK, 5);
      ctx.beginPath();
      ctx.roundRect(-105, 8, 210, 128, 8);
      paint(ctx, this.sign === 'pie' ? '#ffd166' : '#a3673a', INK, 7);
      if (!up) {
        text(ctx, '· · ·', 0, 70, 54, CREAM);
        return;
      }
      ctx.translate(0, 82);
      if (this.sign === 'pie') this.drawPie(ctx);
      else if (this.sign === 'cactus') {
        for (const [w, c] of [[30, INK], [20, '#5d8a45']] as const) {
          line(ctx, [[0, 40], [0, -40]], c, w);
          line(ctx, [[0, 14], [-36, 14], [-36, -14]], c, w * 0.7);
          line(ctx, [[0, 0], [36, 0], [36, -26]], c, w * 0.7);
        }
      } else if (this.sign === 'cow') {
        ellipse(ctx, 0, 0, 34, 40, CREAM, INK, 5);
        for (const x of [-1, 1]) {
          poly(ctx, [[x * 26, -28], [x * 62, -44], [x * 40, -14]], '#d9c39a', INK, 5);
          circle(ctx, x * 13, -8, 6, INK);
          circle(ctx, x * 8, 26, 3, INK);
        }
      } else {
        poly(ctx, [[-22, -44], [12, -44], [12, 8], [50, 22], [50, 40], [-22, 40]], RUST, INK, 5);
        line(ctx, [[-22, -26], [12, -26]], CREAM, 5);
      }
    }, 0, scale);
  }

  private cowboy(ctx: CanvasRenderingContext2D) {
    const { face, shirt, hat, beard } = this.rival;
    const hit = this.outcome === 'won' && this.pie.t >= 1;
    ellipse(ctx, 0, 8, 110, 14, 'rgba(58,33,20,.35)');
    for (const x of [-1, 1]) {
      poly(ctx, [[x * 12, -100], [x * 46, -100], [x * 62, 0], [x * 26, 0]], '#4b5f7a', INK, 6);
      ellipse(ctx, x * 50, 0, 28, 12, INK);
    }
    poly(ctx, [[-52, -200], [52, -200], [46, -92], [-46, -92]], shirt, INK, 6);
    roundRect(ctx, -48, -108, 96, 16, 4, INK);
    roundRect(ctx, -11, -110, 22, 20, 4, '#ffd166');
    // Brazos: la mano tiembla junto a la tarta
    const twitch = this.phase === 'wait' ? Math.sin(this.time * 26) * 3 : 0;
    line(ctx, [[-50, -186], [-82, -140], [-76 + twitch, -96]], INK, 28);
    line(ctx, [[-50, -186], [-82, -140], [-76 + twitch, -96]], shirt, 18);
    line(ctx, [[50, -186], [82, -140], [76 - twitch, -96]], INK, 28);
    line(ctx, [[50, -186], [82, -140], [76 - twitch, -96]], shirt, 18);
    circle(ctx, -76 + twitch, -90, 13, face);
    circle(ctx, 76 - twitch, -90, 13, face);
    if (!(this.phase === 'done' && !this.pie.mine)) at(ctx, 84 - twitch, -72, () => this.drawPie(ctx), 0, 0.62);
    poly(ctx, [[-30, -200], [30, -200], [0, -172]], RUST, INK, 5);
    ellipse(ctx, 0, -236, 42, 46, face, INK, 6);
    if (hit) {
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const r = i % 2 ? 34 : 58;
        ctx.lineTo(Math.cos((i / 12) * 6.283) * r, -232 + Math.sin((i / 12) * 6.283) * r);
      }
      ctx.closePath();
      paint(ctx, CREAM, INK, 5);
      for (const x of [-14, 14]) circle(ctx, x, -240, 5, INK);
    } else {
      for (const x of [-15, 15]) {
        ellipse(ctx, x, -240, 8, this.phase === 'draw' ? 9 : 5, '#fff', INK, 3);
        circle(ctx, x, -240, 3.5, INK);
        line(ctx, [[x - 10, -254 + Math.sign(x) * -3], [x + 10, -254 + Math.sign(x) * 3]], INK, 5);
      }
      if (beard === 0) for (const x of [-1, 1]) poly(ctx, [[0, -222], [x * 34, -214], [x * 42, -228], [x * 16, -228]], INK);
      else if (beard === 1) ellipse(ctx, 0, -206, 24, 16, INK);
      else if (beard === 2) line(ctx, [[-14, -212], [12, -216]], INK, 5);
      line(ctx, [[-8, -209], [10, -209]], beard === 1 ? CREAM : INK, 4);
    }
    const color = [INK, '#8a5230', CREAM, RUST][hat]!;
    ellipse(ctx, 0, -270, 84, 15, color, INK, 6);
    ctx.beginPath();
    ctx.moveTo(-42, -272);
    ctx.bezierCurveTo(-46, -330, -20, -326, 0, -312);
    ctx.bezierCurveTo(20, -326, 46, -330, 42, -272);
    ctx.closePath();
    paint(ctx, color, INK, 6);
    line(ctx, [[-40, -282], [40, -282]], '#ffd166', 7);
  }

  private town(ctx: CanvasRenderingContext2D, { width, height }: View) {
    ctx.fillStyle = '#f4a259';
    ctx.fillRect(0, 0, width, height);
    circle(ctx, width / 2, height * 0.5, Math.min(width, height) * 0.36, '#ffd98a');
    circle(ctx, width / 2, height * 0.5, Math.min(width, height) * 0.27, '#fff0c4');
    poly(ctx, [[0, height * 0.62], [width * 0.1, height * 0.42], [width * 0.24, height * 0.42], [width * 0.3, height * 0.6], [width * 0.7, height * 0.62], [width * 0.78, height * 0.36], [width * 0.93, height * 0.36], [width, height * 0.62]], '#d97b45');
    for (const side of [0, 1]) {
      for (let i = 0; i < 2; i++) {
        const w = 190;
        const x = side ? width - w * (i + 1) + 60 - i * 10 : i * (w + 10) - 60;
        const h = 210 + ((i + side) % 2) * 60;
        const y = height * 0.72 - h;
        ctx.fillStyle = INK;
        ctx.fillRect(x - 5, y - 5, w + 10, h + 10);
        ctx.fillStyle = ['#a3573a', '#7d6a4a', '#8c4d4d', '#5f6f5b'][i + side * 2]!;
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = 'rgba(58,33,20,.25)';
        for (let k = 1; k < 9; k++) ctx.fillRect(x, y + k * 28, w, 3);
        ctx.fillStyle = INK;
        ctx.fillRect(x + 70, y + h - 84, 50, 84);
        roundRect(ctx, x + 26, y + 20, w - 52, 38, 4, CREAM);
        text(ctx, ['BANCO', 'SALOON', 'TARTAS', 'BOTICA'][i + side * 2]!, x + w / 2, y + 40, 24, INK);
      }
    }
    ctx.fillStyle = SAND;
    ctx.fillRect(0, height * 0.72, width, height * 0.28);
    ctx.fillStyle = '#d8a45c';
    for (let i = 0; i < 9; i++) ctx.fillRect(((i * 211) % 997) / 997 * width, height * (0.75 + (i % 5) * 0.05), 90, 4);
    // Planta rodadora mientras dura la espera
    if (this.phase === 'wait') at(ctx, ((this.clock * 210) % (width + 200)) - 100, height * 0.79 - Math.abs(Math.sin(this.clock * 5)) * 24, () => {
      for (let i = 0; i < 5; i++) ellipse(ctx, 0, 0, 24, 10 + i * 3, null, '#8a5a2c', 3, i * 0.7);
    }, this.clock * 6);
  }
}
