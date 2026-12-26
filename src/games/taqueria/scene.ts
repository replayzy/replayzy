import { at, BaseScene, circle, damp, ellipse, line, paint, poly, roundRect, TAU, text } from '@/game-kit';
import type { PointerInput, View } from '@/game-kit';

const INK = '#3a1330';
const PINK = '#c4176a';
const YELLOW = '#ffc72c';
const TEAL = '#00a19a';
const CREAM = '#fff5e1';
const FILLINGS = ['carne', 'queso', 'tomate', 'aguacate', 'cebolla', 'chile'] as const;
type Filling = (typeof FILLINGS)[number];
const SHIFT = 100;
const SKINS = ['#e9b48c', '#b97648', '#8a5230', '#f2cba6'] as const;

interface Guest { order: Filling[]; patience: number; full: number; look: number; enter: number; mood: 'wait' | 'happy' | 'angry'; leave: number }

/** Turno de cien segundos: monta el taco que pide cada cliente y pónselo delante. */
export class TaqueriaScene extends BaseScene {
  private readonly guests: (Guest | null)[] = [null, null, null];
  private taco: Filling[] = [];
  private clock = SHIFT;
  private nextGuest = 0.4;
  private served = 0;
  private streak = 0;
  private drop = 0;
  private wrong = 0;

  private layout() {
    const { width, height, top, bottom } = this.api.view;
    const tall = height > width;
    const counter = top + (height - top - bottom) * (tall ? 0.42 : 0.46);
    const columns = tall ? 3 : 6;
    const size = Math.min(104, (width - 36) / columns, (height - bottom - counter - (tall ? 130 : 92)) / (6 / columns));
    const y0 = height - bottom - 12 - (6 / columns) * size;
    return {
      counter, size, tall,
      guest: (i: number) => ({ x: width / 2 + (i - 1) * Math.min(190, width / 3.1), y: counter }),
      bin: (i: number) => ({ x: width / 2 + ((i % columns) - (columns - 1) / 2) * size, y: y0 + (Math.floor(i / columns) + 0.5) * size }),
      taco: { x: width / 2, y: (counter + y0) / 2 + 6 },
      trash: { x: width / 2 + Math.min(165, width / 2 - 44), y: (counter + y0) / 2 + 6 },
    };
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type !== 'down') return;
    const { guest, bin, size, trash, counter } = this.layout();
    const picked = FILLINGS.findIndex((_, i) => Math.abs(bin(i).x - x) < size / 2 && Math.abs(bin(i).y - y) < size / 2);
    if (picked >= 0) this.add(picked);
    else if (Math.hypot(trash.x - x, trash.y - y) < 38) this.toss();
    else if (y < counter + 14) {
      const seat = [0, 1, 2].findIndex((i) => Math.abs(guest(i).x - x) < Math.min(95, this.api.view.width / 6.2));
      if (seat >= 0) this.serve(seat);
    }
  }

  protected action(action: string, down: boolean) {
    if (!down) return;
    if (action === 'toss') this.toss();
    else if (/^f\d$/.test(action)) this.add(Number(action[1]) - 1);
    else if (/^g\d$/.test(action)) this.serve(Number(action[1]) - 1);
  }

  private add(index: number) {
    if (this.taco.length >= 4) {
      this.api.play('hit', 1.6);
      return;
    }
    this.taco.push(FILLINGS[index]!);
    this.drop = 1;
    this.api.play('tap', 0.8 + index * 0.1);
  }

  private toss() {
    if (this.taco.length === 0) return;
    this.taco = [];
    this.api.play('jump', 0.7);
  }

  private serve(seat: number) {
    const guest = this.guests[seat];
    if (!guest || guest.mood !== 'wait' || this.taco.length === 0) return;
    const { x, y } = this.layout().guest(seat);
    // Da igual el orden en que se pongan.
    if (guest.order.toSorted().join() !== this.taco.toSorted().join()) {
      guest.patience -= 3;
      this.wrong = 1;
      this.streak = 0;
      this.api.play('hit', 1.2);
      this.popups.add(x, y - 170, '¡Así no!', PINK, 28);
      return;
    }
    this.streak += 1;
    this.served += 1;
    const tip = Math.ceil((guest.patience / guest.full) * 5);
    const pay = guest.order.length * 5 + tip + Math.min(this.streak - 1, 5) * 2;
    this.score += pay;
    guest.mood = 'happy';
    guest.leave = 0.9;
    this.taco = [];
    this.api.play('coin', 0.9 + Math.min(this.streak, 8) * 0.06);
    this.popups.add(x, y - 170, `+${pay}`, TEAL, 36);
    this.particles.burst(x, y - 110, { count: 16, color: [PINK, YELLOW, TEAL, '#ff6a2b'], speed: 220, size: 7 });
  }

  protected step(dt: number) {
    this.clock -= dt;
    const pace = 1 - this.clock / SHIFT;
    this.nextGuest -= dt;
    const seat = this.guests.indexOf(null);
    if (this.nextGuest <= 0 && seat >= 0 && this.clock > 4) {
      const size = 1 + Math.floor(this.rng() * Math.min(3, 1.6 + pace * 2.4)) + (pace > 0.6 && this.rng() < 0.4 ? 1 : 0);
      const pool = [...FILLINGS];
      const order = Array.from({ length: Math.min(4, size) }, () => pool.splice(Math.floor(this.rng() * pool.length), 1)[0]!);
      const full = 17 - pace * 6 + order.length * 1.5 + (this.mode('de-memoria') ? 4 : 0);
      this.guests[seat] = { order, patience: full, full, look: Math.floor(this.rng() * 1000), enter: 0, mood: 'wait', leave: 0 };
      this.nextGuest = (3.4 - pace * 1.7) * (this.mode('dia-de-feria') ? 0.4 : 1);
    }
    this.guests.forEach((guest, i) => {
      if (!guest) return;
      if (guest.mood === 'wait') {
        guest.patience -= dt;
        if (guest.patience <= 0) {
          guest.mood = 'angry';
          guest.leave = 0.8;
          this.streak = 0;
          this.api.play('hit', 0.7);
        }
      } else {
        guest.leave -= dt;
        if (guest.leave <= 0) this.guests[i] = null;
      }
    });
    if (this.clock > 0) return;
    this.clock = 0;
    this.api.play('lap');
    this.end('¡Cerramos por hoy!', { score: this.score, stats: [{ label: 'Clientes contentos', value: String(this.served) }] });
  }

  override update(dt: number) {
    super.update(dt);
    this.drop = damp(this.drop, 0, 9, dt);
    this.wrong = damp(this.wrong, 0, 6, dt);
    for (const guest of this.guests) if (guest) guest.enter = damp(guest.enter, guest.mood === 'wait' || guest.leave > 0.35 ? 1 : 0, 9, dt);
  }

  override hud() {
    return [{ label: 'Turno', value: String(Math.ceil(this.clock)), hot: this.clock < 12 }, ...this.scoreHud('Pesos'), ...(this.streak > 1 ? [{ label: 'Racha', value: `×${this.streak}`, hot: true }] : [])];
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height, top }: View) {
    const { counter, guest, bin, size, taco, trash } = this.layout();
    ctx.fillStyle = PINK;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#b01260';
    for (let i = 0; i < width / 40 + 2; i += 2) ctx.fillRect(i * 40, 0, 40, counter);
    // Papel picado
    const colors = [YELLOW, TEAL, '#ff6a2b', CREAM, '#7a3bd1'];
    for (let i = 0; i < width / 92 + 1; i++) {
      const sway = Math.sin(this.time * 1.6 + i) * 0.05;
      at(ctx, i * 92 + 10, top - 4 + Math.sin(i * 1.3) * 5, () => picado(ctx, colors[i % 5]!), sway);
    }
    line(ctx, [[0, top - 4], [width, top - 4]], INK, 3);
    this.guests.forEach((item, i) => {
      if (item) this.guest(ctx, item, guest(i).x, guest(i).y);
    });
    // Mostrador de azulejos
    ctx.fillStyle = INK;
    ctx.fillRect(0, counter - 4, width, 8);
    ctx.fillStyle = '#ff6a2b';
    ctx.fillRect(0, counter + 4, width, 20);
    ctx.fillStyle = TEAL;
    ctx.fillRect(0, counter + 24, width, height);
    for (let x = 0; x < width; x += 44) for (let y = counter + 24; y < height; y += 44) {
      poly(ctx, [[x + 22, y + 6], [x + 38, y + 22], [x + 22, y + 38], [x + 6, y + 22]], '#00b3aa');
      circle(ctx, x + 22, y + 22, 4, YELLOW);
    }
    ellipse(ctx, taco.x, taco.y + 26, 92, 18, INK);
    ellipse(ctx, taco.x, taco.y + 22, 90, 18, CREAM);
    ellipse(ctx, taco.x, taco.y + 21, 70, 12, '#f0dcc0');
    at(ctx, taco.x + Math.sin(this.time * 45) * this.wrong * 9, taco.y, () => this.taco_(ctx, this.taco), 0, 1.15);
    circle(ctx, trash.x, trash.y, 32, INK);
    circle(ctx, trash.x, trash.y, 28, this.taco.length > 0 ? '#ff6a2b' : '#7fb8b4');
    line(ctx, [[trash.x - 10, trash.y - 10], [trash.x + 10, trash.y + 10]], CREAM, 6);
    line(ctx, [[trash.x + 10, trash.y - 10], [trash.x - 10, trash.y + 10]], CREAM, 6);
    FILLINGS.forEach((filling, i) => {
      const { x, y } = bin(i);
      const s = size / 2 - 5;
      roundRect(ctx, x - s, y - s, s * 2, s * 2, 14, INK);
      roundRect(ctx, x - s + 4, y - s + 4, s * 2 - 8, s * 2 - 8, 11, [YELLOW, CREAM][(i + Math.floor(i / 3)) % 2]!);
      for (const [dx, dy, r] of [[-0.42, 0.02, -0.4], [0.4, 0.06, 0.5], [0, -0.22, 0]] as const) at(ctx, x + dx * s, y + dy * s, () => food(ctx, filling), r, size / 96);
      text(ctx, filling, x, y + s * 0.7, Math.min(18, size * 0.19), INK);
    });
    this.particles.render(ctx);
    this.popups.render(ctx);
  }

  private guest(ctx: CanvasRenderingContext2D, guest: Guest, x: number, y: number) {
    const { look, order, mood } = guest;
    const lift = (1 - guest.enter) * 190;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, this.api.view.width, y - 2);
    ctx.clip();
    at(ctx, x, y + lift, () => {
      const shirt = [YELLOW, '#7a3bd1', '#ff6a2b', CREAM][look % 4]!;
      ctx.beginPath();
      ctx.moveTo(-46, 10);
      ctx.quadraticCurveTo(-46, -40, 0, -42);
      ctx.quadraticCurveTo(46, -40, 46, 10);
      paint(ctx, shirt, INK, 5);
      circle(ctx, 0, -66, 34, INK);
      circle(ctx, 0, -66, 30, SKINS[(look >> 2) % 4]!);
      const hair = (look >> 4) % 4;
      if (hair === 0) {
        ellipse(ctx, 0, -88, 62, 12, INK);
        ellipse(ctx, 0, -91, 58, 9, '#f1d08a');
        poly(ctx, [[-22, -92], [-13, -124], [13, -124], [22, -92]], '#f1d08a', INK, 4);
        line(ctx, [[-20, -98], [20, -98]], PINK, 6);
      } else {
        ctx.beginPath();
        ctx.arc(0, -68, 33, Math.PI * 1.02, -0.06);
        ctx.quadraticCurveTo(12, -84, -33, -72);
        paint(ctx, ['#2a1720', '#7a3b1e', '#d98a2b'][hair - 1]!, INK, 3);
        if (hair === 2) for (const s of [-1, 1]) circle(ctx, s * 32, -88, 13, '#7a3b1e');
        if (hair === 3) circle(ctx, 24, -92, 10, PINK);
      }
      const worry = guest.patience / guest.full < 0.35;
      for (const s of [-1, 1]) {
        if (mood === 'happy') {
          ctx.beginPath();
          ctx.arc(s * 11, -64, 5, Math.PI, 0);
          paint(ctx, null, INK, 3.5);
        } else circle(ctx, s * 11, -66, 3.8, INK);
        if (mood === 'angry' || worry) line(ctx, [[s * 18, -78], [s * 6, -74]], INK, 3.5);
      }
      ctx.beginPath();
      if (mood === 'happy') ctx.arc(0, -56, 10, 0.1, Math.PI - 0.1);
      else if (mood === 'angry' || worry) ctx.arc(0, -44, 8, Math.PI + 0.4, -0.4);
      else ctx.arc(0, -58, 8, 0.4, Math.PI - 0.4);
      paint(ctx, mood === 'happy' ? '#a3203a' : null, INK, 3.5);
    });
    ctx.restore();
    if (mood !== 'wait' || guest.enter < 0.8) return;
    // Bocadillo con el pedido y la paciencia
    const w = Math.max(86, order.length * 34 + 22);
    const by = y - 178;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, by - 28, w, 54, 16);
    paint(ctx, '#fff', INK, 4);
    poly(ctx, [[x - 8, by + 24], [x + 10, by + 24], [x + 2, by + 38]], '#fff');
    // De memoria: la comanda se lee unos segundos y luego solo queda cuántos ingredientes eran.
    const hidden = this.mode('de-memoria') && guest.full - guest.patience > 2.2 + order.length * 0.5;
    order.forEach((filling, i) => at(ctx, x + (i - (order.length - 1) / 2) * 34, by - 5, () => (hidden ? text(ctx, '?', 0, 2, 32, PINK) : food(ctx, filling)), 0, 0.82));
    const left = guest.patience / guest.full;
    roundRect(ctx, x - w / 2 + 10, by + 13, w - 20, 7, 3.5, '#e6dccb');
    roundRect(ctx, x - w / 2 + 10, by + 13, Math.max(0, (w - 20) * left), 7, 3.5, left < 0.35 ? '#e5262b' : TEAL);
  }

  private taco_(ctx: CanvasRenderingContext2D, fillings: Filling[]) {
    ctx.beginPath();
    ctx.arc(0, 22, 62, Math.PI, 0);
    ctx.closePath();
    paint(ctx, '#e8b04a', INK, 5);
    fillings.forEach((filling, i) => {
      const fall = i === fillings.length - 1 ? this.drop * 46 : 0;
      for (const k of [0, 1]) at(ctx, -36 + i * 20 + k * 14, -24 - Math.sin(((i + k * 0.6) / 4) * Math.PI) * 14 - fall, () => food(ctx, filling), k * 0.7 - 0.3, 0.86);
    });
    ctx.beginPath();
    ctx.arc(4, 25, 58, Math.PI, 0);
    ctx.closePath();
    paint(ctx, '#f7cd6b', INK, 5);
    for (const [dx, dy] of [[-28, 4], [-4, -12], [24, 2], [6, 12], [-14, 14]] as const) ellipse(ctx, dx, dy, 5, 3, '#dfa23c');
  }
}

function picado(ctx: CanvasRenderingContext2D, color: string) {
  ctx.beginPath();
  ctx.moveTo(-38, 0);
  ctx.lineTo(38, 0);
  ctx.lineTo(38, 40);
  for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(38 - i * 19 - 9.5, 58, 38 - (i + 1) * 19, 40);
  ctx.closePath();
  for (const [x, y, r] of [[0, 20, 9], [-24, 14, 5], [24, 14, 5], [-24, 32, 4], [24, 32, 4], [0, 40, 3.5]] as const) {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, TAU, true);
  }
  ctx.fillStyle = color;
  ctx.fill('evenodd');
}

/** Ingredientes en una caja de 34×34. */
function food(ctx: CanvasRenderingContext2D, filling: Filling) {
  switch (filling) {
    case 'carne':
      for (const [x, y] of [[-7, 3], [7, 4], [0, -6]] as const) ellipse(ctx, x, y, 9, 7, '#8a4526', INK, 3);
      break;
    case 'queso':
      poly(ctx, [[-14, 6], [10, -11], [14, 8], [-12, 12]], '#ffc21a', INK, 3);
      circle(ctx, 2, 4, 3, '#dd9400');
      break;
    case 'tomate':
      circle(ctx, 0, 0, 13, INK);
      circle(ctx, 0, 0, 10.5, '#e5262b');
      for (let i = 0; i < 3; i++) ellipse(ctx, Math.cos(i * 2.1) * 5, Math.sin(i * 2.1) * 5, 3.4, 2.4, '#ffb0a0', undefined, 0, i * 2.1);
      break;
    case 'aguacate':
      ellipse(ctx, 0, 1, 11, 14, '#2f7d3b', INK, 3);
      ellipse(ctx, 0, 2, 7.5, 10, '#d6e27a');
      circle(ctx, 0, 5, 4.5, '#8a5230');
      break;
    case 'cebolla':
      for (const r of [13, 8.5, 4]) ellipse(ctx, 0, 0, r, r * 0.8, r === 13 ? '#f3dcf2' : null, '#a03a92', 3);
      break;
    default:
      ctx.beginPath();
      ctx.moveTo(-8, -11);
      ctx.quadraticCurveTo(12, -8, 14, 13);
      ctx.quadraticCurveTo(-6, 12, -8, -11);
      paint(ctx, '#38a83c', INK, 3);
      line(ctx, [[-8, -11], [-12, -15]], INK, 4);
  }
}
