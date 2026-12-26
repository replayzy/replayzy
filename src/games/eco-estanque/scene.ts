import { at, BaseScene, circle, damp, ellipse, line, paint } from '@/game-kit';
import type { PointerInput, View } from '@/game-kit';

const NIGHT = '#12343f';
const FROGS = [
  { body: '#8bc34a', dark: '#4f7d2b', pitch: 1, spots: 'dots' },
  { body: '#f2b134', dark: '#a86d12', pitch: 1.26, spots: 'stripes' },
  { body: '#ef6f5e', dark: '#a53a2f', pitch: 1.5, spots: 'plain' },
  { body: '#5fb8d6', dark: '#2a728c', pitch: 1.88, spots: 'rings' },
  { body: '#b98bd9', dark: '#6f4596', pitch: 2.25, spots: 'belly' },
] as const;

/** Las ranas cantan una melodía y tú la repites en el mismo orden. */
export class EcoEstanqueScene extends BaseScene {
  private song: number[] = [];
  private cursor = 0;
  private listening = true;
  private clock = -0.6;
  private sung = 0;
  private puff = FROGS.map(() => 0);
  private hop = FROGS.map(() => 0);
  private ripples: { x: number; y: number; r: number }[] = [];
  private mistakes = 1;

  constructor(...args: ConstructorParameters<typeof BaseScene>) {
    super(...args);
    this.grow();
  }

  private grow() {
    const last = this.song.at(-1);
    let next = Math.floor(this.rng() * FROGS.length);
    // Nunca tres iguales seguidas: se confunden al oído.
    if (next === last && next === this.song.at(-2)) next = (next + 1) % FROGS.length;
    this.song.push(next);
    this.replay();
  }

  private replay() {
    this.listening = true;
    this.clock = -0.7;
    this.sung = 0;
    this.cursor = 0;
  }

  private get beat() {
    return Math.max(0.3, 0.62 - this.song.length * 0.018);
  }

  private pad(index: number) {
    const { width, height, top } = this.api.view;
    const wide = width > height;
    const spots = wide ? [[0.17, 0.42], [0.36, 0.72], [0.5, 0.34], [0.64, 0.72], [0.83, 0.42]] : [[0.27, 0.2], [0.73, 0.28], [0.5, 0.49], [0.25, 0.72], [0.74, 0.79]];
    const [x, y] = spots[index]!;
    return { x: x! * width, y: top + y! * (height - top), size: Math.min(1.15, wide ? width / 850 : width / 480) };
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type !== 'down') return;
    const near = FROGS.map((_, i) => ({ i, d: Math.hypot(this.pad(i).x - x, this.pad(i).y - y) / this.pad(i).size })).sort((a, b) => a.d - b.d)[0]!;
    if (near.d < 105) this.sing(near.i);
  }

  protected action(action: string, down: boolean) {
    const index = Number(action.slice(1)) - 1;
    if (down && FROGS[index]) this.sing(index);
  }

  private croak(index: number) {
    const { x, y } = this.pad(index);
    if (!(this.listening && this.mode('de-oido'))) {
      this.puff[index] = 1;
      this.hop[index] = 1;
      this.ripples.push({ x, y: y + 20, r: 60 });
    }
    this.api.play('catch', FROGS[index]!.pitch);
  }

  private sing(index: number) {
    if (this.listening) return;
    this.croak(index);
    const { x, y } = this.pad(index);
    if (index !== this.song[this.mode('al-reves') ? this.song.length - 1 - this.cursor : this.cursor]) {
      this.api.play('hit', 0.8);
      this.shake.add(7);
      if (this.mistakes > 0) {
        this.mistakes -= 1;
        this.popups.add(x, y - 90, '¡Casi! Escucha otra vez', '#fff', 26);
        this.replay();
      } else {
        this.end('Se durmió el estanque', {
          delay: 1.1, score: this.score, detail: this.score < 5 ? 'Tararear la melodía ayuda a recordarla.' : undefined,
          stats: [{ label: 'Melodía más larga', value: `${this.song.length - 1} notas` }],
        });
      }
      return;
    }
    this.cursor += 1;
    this.particles.burst(x, y - 60, { count: 5, color: '#fff3a8', speed: 90, size: 5, life: 0.9, angle: -Math.PI / 2, spread: 1.6 });
    if (this.cursor < this.song.length) return;
    this.score += 1;
    this.popups.add(this.api.view.width / 2, this.api.view.height * 0.5, ['¡Bien!', '¡Muy bien!', '¡Qué oído!', '¡Coro perfecto!'][Math.min(3, Math.floor(this.score / 4))]!, '#fff3a8', 40);
    if (this.score % 5 === 0) this.mistakes = 1;
    this.grow();
  }

  protected step(dt: number) {
    if (this.listening) {
      this.clock += dt;
      if (this.clock >= this.sung * this.beat) {
        if (this.sung < this.song.length) this.croak(this.song[this.sung]!);
        else this.listening = false;
        this.sung += 1;
      }
    }
  }

  override update(dt: number) {
    super.update(dt);
    this.puff = this.puff.map((v) => damp(v, 0, 5, dt));
    this.hop = this.hop.map((v) => damp(v, 0, 6, dt));
    for (const r of this.ripples) r.r += dt * 110;
    this.ripples = this.ripples.filter((r) => r.r < 210);
  }

  override hud() {
    return [...this.scoreHud('Rondas'), { label: 'Turno', value: this.listening ? 'Escucha' : this.mode('al-reves') ? 'Al revés' : 'Te toca', hot: !this.listening }];
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height }: View) {
    ctx.fillStyle = NIGHT;
    ctx.fillRect(0, 0, width, height);
    // Aguadas: manchas translúcidas superpuestas, como la acuarela
    for (let i = 0; i < 26; i++) {
      ctx.globalAlpha = 0.1;
      ellipse(ctx, ((i * 137) % 211) / 211 * width, ((i * 83) % 197) / 197 * height + Math.sin(this.time * 0.4 + i) * 6, 120 + (i % 5) * 46, 46 + (i % 4) * 26, i % 3 ? '#2f7d84' : '#0b2430', undefined, 0, (i % 7) * 0.2);
    }
    ctx.globalAlpha = 1;
    const moon = { x: width * 0.5, y: height * 0.56 };
    for (let i = 0; i < 7; i++) ellipse(ctx, moon.x + Math.sin(this.time * 1.3 + i) * 9, moon.y - 60 + i * 20, 74 - Math.abs(i - 3) * 16, 8, 'rgba(255,243,200,.26)');
    for (const r of this.ripples) {
      ctx.globalAlpha = 1 - r.r / 210;
      ellipse(ctx, r.x, r.y, r.r, r.r * 0.5, null, '#a9e3dc', 3);
    }
    ctx.globalAlpha = 1;
    this.shake.apply(ctx);
    // Juncos en las esquinas
    for (let i = 0; i < 14; i++) {
      const x = i < 7 ? i * 15 - 6 : width - (i - 7) * 15 + 6;
      const sway = Math.sin(this.time + i) * 7;
      line(ctx, [[x, height + 10], [x + sway * 0.4, height - 80 - (i % 4) * 26], [x + sway, height - 130 - (i % 4) * 40]], '#0b2430', 7);
      if (i % 2) ellipse(ctx, x + sway, height - 138 - (i % 4) * 40, 7, 20, '#6b4a32');
    }
    FROGS.forEach((_, i) => {
      const { x, y, size } = this.pad(i);
      at(ctx, x, y, () => this.frog(ctx, i), 0, size);
    });
    // Luciérnagas
    for (let i = 0; i < 12; i++) {
      const [x, y] = [width * (0.5 + 0.48 * Math.sin(this.time * 0.17 + i * 2.1)), height * (0.5 + 0.44 * Math.cos(this.time * 0.13 + i * 1.7))];
      ctx.globalAlpha = 0.45 + 0.45 * Math.sin(this.time * 2 + i);
      circle(ctx, x, y, 8, 'rgba(255,243,168,.3)');
      circle(ctx, x, y, 3, '#fff3a8');
    }
    ctx.globalAlpha = 1;
    this.particles.render(ctx);
    this.popups.render(ctx);
  }

  private frog(ctx: CanvasRenderingContext2D, index: number) {
    const { body, dark, spots } = FROGS[index]!;
    const puff = this.puff[index]!;
    const lift = Math.sin(this.hop[index]! * Math.PI) * 16;
    // Nenúfar con su corte
    ctx.beginPath();
    ctx.moveTo(0, 34);
    ctx.ellipse(0, 34, 100, 46, 0, -0.9, Math.PI * 2 - 1.35);
    ctx.closePath();
    paint(ctx, puff > 0.2 ? '#7fc27a' : '#3f8f6b', '#1c5a4c', 5);
    for (let i = 0; i < 5; i++) line(ctx, [[0, 34], [Math.cos(i * 0.9 + 0.4) * 78, 34 + Math.sin(i * 0.9 + 0.4) * 34]], 'rgba(28,90,76,.5)', 3);
    ctx.translate(0, -lift);
    for (const x of [-1, 1]) ellipse(ctx, x * 44, 22, 27, 18, body, dark, 4, x * 0.4);
    ellipse(ctx, 0, 4, 52, 40, body, dark, 4);
    if (spots === 'dots') for (const [x, y] of [[-26, 14], [24, 18], [30, -4], [-34, -6]] as const) circle(ctx, x, y, 5, dark);
    if (spots === 'stripes') for (const x of [-30, 30]) line(ctx, [[x, -14], [x * 1.15, 18]], dark, 6);
    if (spots === 'rings') for (const x of [-30, 30]) ellipse(ctx, x, 10, 9, 9, null, dark, 4);
    // Saco vocal
    ellipse(ctx, 0, 26, 24 + puff * 26, 15 + puff * 26, spots === 'belly' ? '#e9d7f5' : '#fff1c9', dark, 4);
    for (const x of [-25, 25]) {
      circle(ctx, x, -32, 19, dark);
      circle(ctx, x, -32, 15, body);
      if (puff > 0.45) line(ctx, [[x - 8, -31], [x, -36], [x + 8, -31]], NIGHT, 5);
      else {
        circle(ctx, x, -33, 11, '#fff8dc');
        ellipse(ctx, x, -33, 7, 4.5, NIGHT);
      }
    }
    ctx.beginPath();
    ctx.ellipse(0, 2, 24, 7 + puff * 9, 0, 0, Math.PI);
    paint(ctx, puff > 0.3 ? '#7a2436' : null, dark, 4);
  }
}
