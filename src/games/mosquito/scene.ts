import { at, BaseScene, between, circle, clamp, damp, ellipse, line, paint, poly, TAU, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';

const INK = '#1f1c17';
const PAPER = '#ece2c9';
const GREY = '#b9ad90';
const RED = '#b3261e';

type Kind = 'clap' | 'swat' | 'spray';
interface Threat { kind: Kind; x: number; y: number; t: number; angle: number; done: boolean }
interface Bite { x: number; y: number; left: number }

/** Titular: un mosquito tiene en vela a toda la ciudad. */
export class MosquitoScene extends BaseScene {
  private x: number;
  private y: number;
  private goal: { x: number; y: number } | null = null;
  private vx = 0;
  private vy = 0;
  private lives = 3;
  private safe = 1;
  private threats: Threat[] = [];
  private next = 2.6;
  /** Segundos que dura cada gota. */
  private readonly fresh = this.mode('hambre') ? 3.2 : 7;
  private drop: Bite;
  private bites = 0;
  private near = 0;
  private marks: { x: number; y: number; angle: number }[] = [];
  private trail: { x: number; y: number }[] = [];

  constructor(api: SceneApi) {
    super(api);
    this.x = api.view.width / 2;
    this.y = api.view.height / 2;
    this.drop = this.place();
  }

  private box() {
    const { width, height, top, bottom } = this.api.view;
    return { left: 26, right: width - 26, top: top + 20, bottom: height - bottom - 26 };
  }

  private unit() {
    const { width, height } = this.api.view;
    return clamp(Math.min(width, height) / 560, 0.72, 1.25);
  }

  private place(): Bite {
    const { left, right, top, bottom } = this.box();
    for (let i = 0; i < 12; i++) {
      const [x, y] = [between(this.rng, left + 20, right - 20), between(this.rng, top + 20, bottom - 20)];
      if (Math.hypot(x - this.x, y - this.y) > 140) return { x, y, left: this.fresh };
    }
    return { x: left + 40, y: top + 40, left: this.fresh };
  }

  protected pointer({ type, x, y, touch }: PointerInput) {
    if (type === 'up' && touch) this.goal = null;
    else if (type === 'cancel') this.goal = null;
    // Con el dedo, el mosquito vuela un poco por encima para que se vea.
    else if (type === 'down' || type === 'move') this.goal = { x, y: touch ? y - 58 : y };
  }

  protected action(_: string, down: boolean) {
    if (down) this.goal = null;
  }

  protected step(dt: number) {
    const u = this.unit();
    const [mx, my] = [Number(this.api.isHeld('right')) - Number(this.api.isHeld('left')), Number(this.api.isHeld('down')) - Number(this.api.isHeld('up'))];
    const top = 430 * u;
    let [wx, wy] = [mx, my];
    if (this.goal && !mx && !my) [wx, wy] = [(this.goal.x - this.x) / 46, (this.goal.y - this.y) / 46];
    const m = Math.max(1, Math.hypot(wx, wy));
    this.vx = damp(this.vx, (wx / m) * top, 9, dt);
    this.vy = damp(this.vy, (wy / m) * top, 9, dt);
    const box = this.box();
    this.x = clamp(this.x + this.vx * dt, box.left, box.right);
    this.y = clamp(this.y + this.vy * dt, box.top, box.bottom);
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 34) this.trail.shift();
    this.safe = Math.max(0, this.safe - dt);
    this.near = Math.max(0, this.near - dt);
    this.score += dt * 2;
    this.drop.left -= dt;
    if (Math.hypot(this.drop.x - this.x, this.drop.y - this.y) < 32 * u) {
      this.bites += 1;
      const gain = (this.mode('hambre') ? 25 : 10) + Math.ceil(Math.max(0, this.drop.left));
      this.score += gain;
      this.popups.add(this.drop.x, this.drop.y - 24, `+${gain}`, RED, 28);
      this.particles.burst(this.drop.x, this.drop.y, { count: 10, color: RED, speed: 150, size: 6 });
      this.api.play('coin', 0.9 + (this.bites % 6) * 0.07);
      this.drop = this.place();
    } else if (this.drop.left <= 0) this.drop = this.place();
    this.next -= dt;
    if (this.next <= 0) this.threaten();
    for (const threat of this.threats) this.advance(threat, dt);
    this.threats = this.threats.filter((threat) => threat.t > -0.55);
  }

  private hard() {
    return clamp(this.time / 80, 0, 1);
  }

  private threaten() {
    const hard = this.hard();
    const roll = this.rng();
    const kind: Kind = this.mode('fumigacion') || (this.time > 24 && roll < 0.2) ? 'spray' : this.time > 9 && roll < 0.55 ? 'swat' : 'clap';
    const count = this.mode('fumigacion') ? 2 : this.time > 35 && this.rng() < hard * 0.6 ? 2 : 1;
    const { left, right, top, bottom } = this.box();
    for (let i = 0; i < count; i++) {
      // Apunta a donde irás, no a donde estás; el segundo va al azar.
      const lead = i === 0 ? 0.25 + hard * 0.25 : 0;
      const spot = i === 0 ? { x: this.x + this.vx * lead, y: this.y + this.vy * lead } : { x: between(this.rng, left, right), y: between(this.rng, top, bottom) };
      this.threats.push({ kind, x: clamp(spot.x, left, right), y: clamp(spot.y, top, bottom), t: (kind === 'spray' ? 1.15 : 1.1) - hard * 0.45, angle: kind === 'swat' ? between(this.rng, -0.5, 0.5) : 0, done: false });
    }
    this.next = Math.max(0.55, 1.65 - hard * 1.05) * between(this.rng, 0.75, 1.25);
  }

  private reach(kind: Kind) {
    return (kind === 'clap' ? 62 : kind === 'swat' ? 70 : 88) * this.unit();
  }

  private advance(threat: Threat, dt: number) {
    threat.t -= dt;
    const d = Math.hypot(threat.x - this.x, threat.y - this.y);
    const r = this.reach(threat.kind);
    // El insecticida sigue en el aire un momento; los golpes, no.
    const active = threat.kind === 'spray' ? threat.t <= 0 && threat.t > -0.35 : threat.t <= 0 && !threat.done;
    if (active && d < r * 0.86 && this.safe <= 0) this.hurt(threat);
    if (threat.t > 0 || threat.done) return;
    threat.done = true;
    this.shake.add(threat.kind === 'spray' ? 3 : 9);
    this.api.play(threat.kind === 'spray' ? 'jump' : 'hit', threat.kind === 'clap' ? 1.5 : 0.8);
    if (threat.kind !== 'spray') this.marks = [...this.marks.slice(-7), { x: threat.x, y: threat.y, angle: threat.angle }];
    if (d >= r * 0.86 && d < r * 1.5 && !this.over) {
      this.score += 5;
      this.near = 0.7;
      this.popups.add(this.x, this.y - 30, '¡Por los pelos! +5', INK, 21);
    }
  }

  private hurt(threat: Threat) {
    this.lives -= 1;
    this.safe = 1.6;
    this.api.play('hit', 0.6);
    this.particles.burst(this.x, this.y, { count: 22, color: [INK, RED, GREY], speed: 260, size: 6 });
    if (this.lives > 0) return;
    this.score = Math.floor(this.score);
    this.end('La ciudad duerme al fin', { score: this.score, detail: threat.kind === 'spray' ? 'La nube del insecticida se queda un rato: no entres enseguida.' : 'Mira la sombra: cuando se cierra del todo, golpea.', stats: [{ label: 'Picotazos', value: String(this.bites) }, { label: 'Segundos', value: String(Math.floor(this.time)) }] });
  }

  override hud() {
    return [{ label: 'Puntos', value: String(Math.floor(this.score)) }, { label: 'Vidas', value: '●'.repeat(this.lives) || '–', hot: this.lives === 1 }];
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height, top }: View) {
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, width, height);
    this.page(ctx, width, height, top);
    const u = this.unit();
    ctx.save();
    this.shake.apply(ctx);
    for (const mark of this.marks) at(ctx, mark.x, mark.y, () => {
      ctx.globalAlpha = 0.1;
      hand(ctx, INK, INK);
      ctx.globalAlpha = 1;
    }, mark.angle, u * 0.8);
    // Dónde picar: un brazo con diana
    const { drop } = this;
    const pulse = Math.sin(this.time * 6) * 2;
    ellipse(ctx, drop.x, drop.y, (24 + pulse) * u, (24 + pulse) * u, null, RED, 3.5);
    ctx.beginPath();
    ctx.arc(drop.x, drop.y, 31 * u, -Math.PI / 2, -Math.PI / 2 + (Math.max(0, drop.left) / 7) * TAU);
    paint(ctx, null, INK, 3);
    at(ctx, drop.x, drop.y, () => {
      ctx.beginPath();
      ctx.moveTo(0, -15);
      ctx.quadraticCurveTo(16, 6, 0, 13);
      ctx.quadraticCurveTo(-16, 6, 0, -15);
      paint(ctx, RED, INK, 3);
      ellipse(ctx, -4, 4, 2, 4, PAPER);
    }, 0, u);
    for (const threat of this.threats) if (threat.t > 0) this.warn(ctx, threat, u);
    this.trail.forEach((p, i) => {
      if (i % 4 === 0) circle(ctx, p.x, p.y, 1.8, `rgba(31,28,23,${i / 50})`);
    });
    if (this.safe <= 0 || Math.sin(this.time * 32) > -0.2) at(ctx, this.x, this.y, () => bug(ctx, this.time), clamp(this.vx / 1500, -0.35, 0.35), u * (this.vx < -20 ? -1 : 1), u);
    for (const threat of this.threats) if (threat.t <= 0) this.strike(ctx, threat, u);
    this.particles.render(ctx);
    this.popups.render(ctx);
    ctx.restore();
    // Punto de imprenta en las esquinas
    for (let y = 0; y < 9; y++) for (let x = 0; x < 16 - y * 1.6; x++) {
      circle(ctx, x * 13, height - y * 13, Math.max(0, 5 - (x + y * 1.6) * 0.32), 'rgba(31,28,23,.2)');
      circle(ctx, width - x * 13, height - y * 13, Math.max(0, 5 - (x + y * 1.6) * 0.32), 'rgba(31,28,23,.2)');
    }
  }

  /** La página del periódico: cabecera, columnas falsas y un grabado del durmiente. */
  private page(ctx: CanvasRenderingContext2D, width: number, height: number, top: number) {
    const pale = '#d3c8ab';
    line(ctx, [[24, top + 6], [width - 24, top + 6]], GREY, 2);
    line(ctx, [[24, top + 11], [width - 24, top + 11]], GREY, 5);
    text(ctx, 'EL ZUMBIDO', width / 2, top + 48, Math.min(56, width / 9.5), '#c6ba9b');
    line(ctx, [[24, top + 84], [width - 24, top + 84]], GREY, 2);
    const cols = width > 700 ? 5 : 3;
    const w = (width - 48) / cols;
    for (let c = 0; c < cols; c++) {
      if (c > 0) line(ctx, [[24 + c * w, top + 96], [24 + c * w, height - 24]], '#d9ceb2', 2);
      for (let y = top + 104, n = 0; y < height - 30; y += 13, n++) {
        const picture = c > 0 && c < cols - 1 && y > top + 130 && y < top + 300;
        if (picture || (n + c * 5) % 13 === 12) continue;
        const last = (n + c * 5) % 13 === 11;
        ctx.fillStyle = (n + c * 5) % 13 === 0 ? GREY : pale;
        ctx.fillRect(24 + c * w + 10, y, (w - 20) * (last ? 0.55 : 1), (n + c * 5) % 13 === 0 ? 7 : 4);
      }
    }
    at(ctx, width / 2, top + 220, () => {
      ctx.beginPath();
      ctx.rect(-115, -78, 230, 156);
      paint(ctx, '#dfd4b8', GREY, 3);
      for (let i = -7; i < 14; i++) line(ctx, [[-112, i * 12 - 10], [112, i * 12 - 30]].filter(([, y]) => y! > -76 && y! < 76) as [number, number][], '#d3c8ab', 2);
      // Durmiente con gorro
      ctx.beginPath();
      ctx.roundRect(-90, 14, 180, 46, 18);
      paint(ctx, '#cbbfa1', GREY, 3);
      circle(ctx, -48, 0, 25, '#e3d9be');
      ellipse(ctx, -48, 0, 25, 25, null, GREY, 3);
      poly(ctx, [[-72, -10], [-28, -18], [4, -48], [-46, -40]], '#cbbfa1', GREY, 3);
      for (const x of [-55, -39]) line(ctx, [[x - 5, 0], [x + 5, 0]], GREY, 3);
      const snore = Math.sin(this.time * 1.6) * 3;
      text(ctx, 'z', 22, -26 + snore, 22, GREY);
      text(ctx, 'z', 42, -44 - snore, 30, GREY);
    });
  }

  private warn(ctx: CanvasRenderingContext2D, { kind, x, y, t, angle }: Threat, u: number) {
    const r = this.reach(kind);
    const k = clamp(1 - t, 0, 1);
    circle(ctx, x, y, r, `rgba(31,28,23,${0.1 + k * 0.2})`);
    ctx.setLineDash([9, 7]);
    ellipse(ctx, x, y, r, r, null, INK, 3);
    ctx.setLineDash([]);
    ellipse(ctx, x, y, r * (1 + t * 0.9), r * (1 + t * 0.9), null, RED, 4);
    const lift = Math.max(0, t) * 210 * u;
    ctx.globalAlpha = 0.92;
    if (kind === 'clap') for (const s of [-1, 1]) at(ctx, x + s * (58 * u + lift), y, () => hand(ctx, PAPER, INK), s * 1.2, -s * u * 0.8, u * 0.8);
    else if (kind === 'swat') at(ctx, x + 50 * u, y + 46 * u + lift * 0.3, () => swatter(ctx), angle + 0.5 + t * 0.9, u);
    else at(ctx, x + 100 * u, y + 34 * u, () => can(ctx), Math.sin(this.time * 40) * 0.08, u);
    ctx.globalAlpha = 1;
  }

  private strike(ctx: CanvasRenderingContext2D, { kind, x, y, t, angle }: Threat, u: number) {
    const fade = clamp(1 + t / 0.55, 0, 1);
    ctx.globalAlpha = fade;
    if (kind === 'spray') {
      for (let i = 0; i < 9; i++) circle(ctx, x + Math.cos(i * 2.4) * 58 * u * (i % 3 === 0 ? 0.3 : 1), y + Math.sin(i * 2.4) * 52 * u, (26 + (i % 3) * 9) * u * (1.2 - fade * 0.3), i % 2 ? 'rgba(120,112,92,.62)' : 'rgba(150,142,120,.62)');
      at(ctx, x + 100 * u, y + 34 * u, () => can(ctx), 0, u);
    } else {
      if (kind === 'clap') for (const s of [-1, 1]) at(ctx, x + s * 12 * u, y, () => hand(ctx, PAPER, INK), s * 0.12, -s * u * 0.8, u * 0.8);
      else at(ctx, x, y, () => swatter(ctx), angle, u);
      // Rayos de golpe de grabado antiguo
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        line(ctx, [[x + Math.cos(a) * 84 * u, y + Math.sin(a) * 84 * u], [x + Math.cos(a) * (102 + (1 - fade) * 40) * u, y + Math.sin(a) * (102 + (1 - fade) * 40) * u]], INK, 4);
      }
    }
    ctx.globalAlpha = 1;
  }
}

function bug(ctx: CanvasRenderingContext2D, time: number) {
  const f = Math.sin(time * 70) * 0.35;
  for (const s of [-1, 1]) at(ctx, -3, -7, () => ellipse(ctx, -9, -12, 8, 19, 'rgba(255,255,255,.75)', INK, 2), s * 0.5 + f * s - 0.25);
  for (const [x, a] of [[-6, -9], [0, -2], [6, 6]] as const) line(ctx, [[x, 3], [x + a, 13], [x + a - 3, 23]], INK, 2);
  at(ctx, -14, 4, () => {
    ellipse(ctx, 0, 0, 15, 6, INK);
    for (const x of [-7, -1, 5]) line(ctx, [[x, -4], [x, 4]], PAPER, 2);
  }, -0.35);
  circle(ctx, 1, -2, 9, INK);
  circle(ctx, 12, -5, 7.5, INK);
  circle(ctx, 14, -7, 4, '#fff');
  circle(ctx, 15, -7, 1.9, RED);
  line(ctx, [[18, -2], [33, 6]], INK, 2.6);
  line(ctx, [[13, -11], [20, -20]], INK, 1.8);
}

function hand(ctx: CanvasRenderingContext2D, fill: string, stroke: string) {
  ctx.beginPath();
  ctx.moveTo(-24, 46);
  ctx.lineTo(-30, 4);
  for (const [x, y] of [[-24, -44], [-8, -58], [8, -54], [22, -38]] as const) {
    ctx.lineTo(x - 6, y);
    ctx.arc(x, y, 7, Math.PI, 0);
    ctx.lineTo(x + 7, 0);
  }
  ctx.lineTo(44, -8);
  ctx.quadraticCurveTo(54, 2, 28, 32);
  ctx.lineTo(24, 46);
  ctx.closePath();
  paint(ctx, fill, stroke, 4.5);
  if (fill === stroke) return;
  // Sombreado a rayas, como un grabado
  for (let i = 0; i < 4; i++) line(ctx, [[-22 + i * 5, 34 - i * 2], [-10 + i * 6, 16]], INK, 2);
  ctx.beginPath();
  ctx.rect(-28, 46, 56, 34);
  paint(ctx, INK);
}

function swatter(ctx: CanvasRenderingContext2D) {
  line(ctx, [[0, 40], [0, 170]], INK, 9);
  line(ctx, [[0, 44], [0, 166]], PAPER, 3);
  ctx.beginPath();
  ctx.roundRect(-46, -50, 92, 94, 16);
  paint(ctx, 'rgba(236,226,201,.75)', INK, 7);
  for (let i = -2; i <= 2; i++) {
    line(ctx, [[i * 16, -44], [i * 16, 38]], INK, 2.5);
    line(ctx, [[-40, i * 16 - 3], [40, i * 16 - 3]], INK, 2.5);
  }
}

function can(ctx: CanvasRenderingContext2D) {
  ctx.beginPath();
  ctx.roundRect(-18, -20, 40, 82, 6);
  paint(ctx, PAPER, INK, 5);
  ctx.fillStyle = RED;
  ctx.fillRect(-15, 2, 34, 30);
  line(ctx, [[-6, 10], [12, 24]], PAPER, 4);
  line(ctx, [[12, 10], [-6, 24]], PAPER, 4);
  ctx.beginPath();
  ctx.rect(-10, -36, 24, 16);
  paint(ctx, INK);
  line(ctx, [[-14, -30], [-28, -32]], INK, 6);
}
