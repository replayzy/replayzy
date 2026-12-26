import { at, BaseScene, circle, clamp, damp, ellipse, line, paint, poly, roundRect, TAU, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { around, cellAt, COLS, emptyRow, pop, wide } from './sim';
import type { Hive } from './sim';

const INK = '#3b1431';
const RED = '#e6213a';
const CREAM = '#fff4e4';
const GUM = ['#ff4f8b', '#2bb3e6', '#ffc928', '#57c74a', '#9a5be0', '#ff8a2a'] as const;
/** Radio de cada chicle en unidades propias. */
const R = 22;
const STEP_Y = R * 1.74;
const WIDE = COLS * R * 2;
const TALL = 640;
const CANNON = TALL - 56;
/** Fila que, al llenarse, acaba la partida. */
const LIMIT = 12;
const SPEED = 900;

interface Fall { x: number; y: number; vx: number; vy: number; color: number }

/** Junta tres del mismo sabor. El techo baja si fallas demasiado. */
export class FabricaDeChiclesScene extends BaseScene {
  private readonly hive: Hive = [];
  /** Cambia de 0 a 1 cada vez que baja una fila, para no descuadrar el panal. */
  private shift = 0;
  private angle = -Math.PI / 2;
  private shot: { x: number; y: number; vx: number; vy: number; color: number } | null = null;
  private now = 0;
  private next = 0;
  private misses = 0;
  private falls: Fall[] = [];
  private popped = 0;
  private streak = 0;
  private slide = 0;
  private load = 1;
  private colors = this.mode('seis-sabores') ? 6 : 4;
  private press = 9;

  constructor(api: SceneApi) {
    super(api);
    for (let row = 0; row < 5; row++) this.hive.push(this.fresh(row));
    this.now = this.pick();
    this.next = this.pick();
  }

  private fresh(row: number) {
    const line = emptyRow();
    for (let col = 0; col < wide(row, this.shift); col++) line[col] = col > 0 && this.rng() < 0.42 ? line[col - 1]! : Math.floor(this.rng() * this.colors);
    return line;
  }

  /** Solo sabores que queden en la máquina. */
  private pick() {
    const left = [...new Set(this.hive.flat().filter((color) => color >= 0))];
    return left[Math.floor(this.rng() * left.length)] ?? Math.floor(this.rng() * this.colors);
  }

  private fit() {
    const { width, height, top, bottom } = this.api.view;
    const scale = Math.min((width - 24) / (WIDE + 20), (height - top - bottom - 8) / TALL);
    return { scale, left: (width - WIDE * scale) / 2, top: top + 4 + (height - top - bottom - 8 - TALL * scale) / 2 };
  }

  private spot(row: number, col: number) {
    return { x: R + col * R * 2 + ((row + this.shift) % 2) * R, y: R + 6 + row * STEP_Y };
  }

  protected pointer({ type, x, y }: PointerInput) {
    const { scale, left, top } = this.fit();
    const [px, py] = [(x - left) / scale, (y - top) / scale];
    if (type === 'down' && Math.hypot(px - WIDE / 2 - 84, py - CANNON - 14) < 40) {
      this.swap();
      return;
    }
    if (type === 'down' || type === 'move') {
      if (py < CANNON - 8) this.angle = clamp(Math.atan2(py - CANNON, px - WIDE / 2), -Math.PI + 0.16, -0.16);
    } else if (type === 'up' && py < CANNON - 8) this.fire();
  }

  protected action(action: string, down: boolean) {
    if (!down) return;
    if (action === 'fire') this.fire();
    else if (action === 'down') this.swap();
  }

  private swap() {
    if (this.shot) return;
    [this.now, this.next] = [this.next, this.now];
    this.load = 0;
    this.api.play('tap');
  }

  private fire() {
    if (this.shot || this.load < 0.5) return;
    this.shot = { x: WIDE / 2, y: CANNON, vx: Math.cos(this.angle) * SPEED, vy: Math.sin(this.angle) * SPEED, color: this.now };
    this.now = this.next;
    this.next = this.pick();
    this.load = 0;
    this.api.play('jump', 1.3);
  }

  protected step(dt: number) {
    this.angle = clamp(this.angle + (Number(this.api.isHeld('right')) - Number(this.api.isHeld('left'))) * 1.5 * dt, -Math.PI + 0.16, -0.16);
    const { shot } = this;
    if (this.mode('prensa')) this.press -= dt;
    if (!shot) {
      if (this.press <= 0) {
        this.press = Math.max(4.5, 9 - this.popped / 60);
        this.lower();
        this.check();
      }
      return;
    }
    for (let i = 0; i < 3 && this.shot; i++) {
      shot.x += (shot.vx * dt) / 3;
      shot.y += (shot.vy * dt) / 3;
      if (shot.x < R || shot.x > WIDE - R) {
        shot.x = clamp(shot.x, R, WIDE - R);
        shot.vx *= -1;
        this.api.play('tap', 1.5);
      }
      if (shot.y < R + 6 || this.touches(shot.x, shot.y)) this.stick();
    }
  }

  private touches(x: number, y: number) {
    return this.hive.some((line, row) => line.some((color, col) => {
      if (color < 0) return false;
      const p = this.spot(row, col);
      return Math.hypot(p.x - x, p.y - y) < R * 1.76;
    }));
  }

  private stick() {
    const { x, y, color } = this.shot!;
    this.shot = null;
    while (this.hive.length < LIMIT + 2) this.hive.push(emptyRow());
    let best = { row: 0, col: 0, d: Infinity };
    for (let row = 0; row < this.hive.length; row++) for (let col = 0; col < wide(row, this.shift); col++) {
      if (cellAt(this.hive, row, col) >= 0) continue;
      if (row > 0 && !around(row, col, this.shift).some(([r, c]) => cellAt(this.hive, r, c) >= 0)) continue;
      const p = this.spot(row, col);
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < best.d) best = { row, col, d };
    }
    this.hive[best.row]![best.col] = color;
    const { group, loose } = pop(this.hive, best.row, best.col, this.shift);
    if (group.length === 0) {
      this.streak = 0;
      this.misses += 1;
      this.api.play('bounce', 0.8);
      if (this.misses >= 5 && !this.mode('prensa')) this.lower();
    } else {
      this.streak += 1;
      this.popped += group.length + loose.length;
      const gain = (group.length * 10 + loose.length * 20) * Math.min(this.streak, 5);
      this.score += gain;
      this.api.play('coin', 0.8 + Math.min(this.streak, 6) * 0.1);
      for (const item of group) {
        const p = this.spot(item.row, item.col);
        this.particles.burst(p.x, p.y, { count: 7, color: [GUM[item.color]!, '#fff'], speed: 190, size: 7 });
      }
      for (const item of loose) {
        const p = this.spot(item.row, item.col);
        this.falls.push({ ...p, vx: (this.rng() - 0.5) * 160, vy: -90 - this.rng() * 90, color: item.color });
      }
      const p = this.spot(best.row, best.col);
      this.popups.add(clamp(p.x, 60, WIDE - 60), p.y, `+${gain}`, INK, 26 + Math.min(20, group.length + loose.length * 2));
      if (loose.length > 5) this.shake.add(10);
      this.colors = this.popped > 160 || this.mode('seis-sabores') ? 6 : this.popped > 60 ? 5 : 4;
      // Vaciar la máquina tiene premio y trae más chicles.
      if (this.hive.flat().filter((cell) => cell >= 0).length < 8) {
        this.score += 200;
        this.popups.add(WIDE / 2, 260, '¡Máquina limpia! +200', RED, 30);
        this.api.play('lap');
        for (let i = 0; i < 4; i++) this.lower();
      }
    }
    this.check();
  }

  private lower() {
    this.misses = 0;
    this.shift = 1 - this.shift;
    this.hive.unshift(emptyRow());
    this.hive[0] = this.fresh(0);
    this.slide = 1;
    this.api.play('hit', 0.6);
  }

  private check() {
    if (!this.hive.slice(LIMIT).some((line) => line.some((color) => color >= 0))) return;
    this.end('Máquina llena', { score: this.score, detail: 'Apunta a los que sujetan a otros: si caen, valen el doble.', stats: [{ label: 'Chicles', value: String(this.popped) }] });
  }

  override update(dt: number) {
    super.update(dt);
    this.slide = damp(this.slide, 0, 8, dt);
    this.load = damp(this.load, 1, 14, dt);
    for (const item of this.falls) {
      item.vy += 1300 * dt;
      item.x += item.vx * dt;
      item.y += item.vy * dt;
    }
    this.falls = this.falls.filter((item) => item.y < TALL + 60);
  }

  override hud() {
    return [...this.scoreHud(), this.mode('prensa') ? { label: 'Prensa', value: `${Math.max(0, Math.ceil(this.press))} s`, hot: this.press < 3 } : { label: 'Fallos', value: `${this.misses}/5`, hot: this.misses === 4 }, ...(this.streak > 1 ? [{ label: 'Racha', value: `×${Math.min(5, this.streak)}`, hot: true }] : [])];
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height }: View) {
    // Suelo de tienda de caramelos
    ctx.fillStyle = '#ffd3e2';
    ctx.fillRect(0, 0, width, height);
    for (let x = 0; x < width; x += 64) {
      ctx.fillStyle = '#ffc0d5';
      ctx.fillRect(x, 0, 32, height);
    }
    const { scale, left, top } = this.fit();
    ctx.save();
    ctx.translate(left, top);
    ctx.scale(scale, scale);
    this.shake.apply(ctx);
    // Máquina: cristal, marco rojo y base
    if (width > (WIDE + 200) * scale) for (const s of [0, 1]) at(ctx, s ? WIDE + 130 : -130, TALL, () => jar(ctx, s), 0, 1.1);
    roundRect(ctx, -18, -14, WIDE + 36, TALL + 30, 40, INK);
    roundRect(ctx, -12, -8, WIDE + 24, TALL + 18, 35, RED);
    roundRect(ctx, -4, 0, WIDE + 8, CANNON - 30, 26, INK);
    roundRect(ctx, 0, 4, WIDE, CANNON - 38, 23, '#e9f8ff');
    const limit = this.spot(LIMIT, 0).y - R;
    ctx.setLineDash([10, 8]);
    line(ctx, [[6, limit], [WIDE - 6, limit]], RED, 3);
    ctx.setLineDash([]);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(0, 4, WIDE, CANNON - 38, 23);
    ctx.clip();
    // Guía de puntos con un rebote
    if (!this.shot && !this.over) {
      let [x, y, vx] = [WIDE / 2, CANNON, Math.cos(this.angle)];
      const vy = Math.sin(this.angle);
      for (let i = 0; i < 150; i++) {
        x += vx * 6;
        y += vy * 6;
        if (x < R || x > WIDE - R) vx *= -1;
        if (y < R || this.touches(x, y)) break;
        if ((i + Math.floor(this.time * 14)) % 4 === 0) circle(ctx, x, y, 3.6, GUM[this.now]!);
      }
    }
    this.hive.forEach((row, r) => row.forEach((color, c) => {
      if (color < 0) return;
      const { x, y } = this.spot(r, c);
      gum(ctx, x, y - this.slide * STEP_Y, color);
    }));
    ctx.restore();
    for (const item of this.falls) gum(ctx, item.x, item.y, item.color);
    if (this.shot) gum(ctx, this.shot.x, this.shot.y, this.shot.color);
    // Lanzador y siguiente
    roundRect(ctx, 14, CANNON - 22, WIDE - 28, 80, 20, INK);
    roundRect(ctx, 20, CANNON - 16, WIDE - 40, 68, 15, CREAM);
    text(ctx, 'CHICLES', WIDE * 0.2, CANNON + 18, 26, RED);
    at(ctx, WIDE / 2, CANNON, () => {
      ctx.beginPath();
      ctx.roundRect(6, -20, 44, 40, 8);
      paint(ctx, '#c9cfda', INK, 4);
      line(ctx, [[42, -18], [42, 18]], INK, 5);
    }, this.angle);
    circle(ctx, WIDE / 2, CANNON, 31, INK);
    circle(ctx, WIDE / 2, CANNON, 27, '#c9cfda');
    gum(ctx, WIDE / 2, CANNON, this.now, this.load);
    gum(ctx, WIDE / 2 + 84, CANNON + 14, this.next, 0.78);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(WIDE / 2 + 84, CANNON + 14, 25, s > 0 ? -0.7 : Math.PI - 0.7, s > 0 ? 0.9 : Math.PI + 0.9);
      paint(ctx, null, INK, 3.5);
    }
    this.particles.render(ctx);
    this.popups.render(ctx);
    ctx.restore();
  }
}

/** Cada sabor lleva su dibujo: no hace falta distinguir los colores. */
function gum(ctx: CanvasRenderingContext2D, x: number, y: number, color: number, scale = 1) {
  at(ctx, x, y, () => {
    circle(ctx, 0, 0, R, INK);
    circle(ctx, 0, 0, R - 2.5, GUM[color]!);
    const w = 'rgba(255,255,255,.92)';
    if (color === 0) {
      ctx.beginPath();
      ctx.moveTo(0, 9);
      ctx.bezierCurveTo(-15, -1, -8, -12, 0, -4);
      ctx.bezierCurveTo(8, -12, 15, -1, 0, 9);
      paint(ctx, w);
    } else if (color === 1) ellipse(ctx, 0, 0, 7, 7, null, w, 5);
    else if (color === 2) poly(ctx, Array.from({ length: 10 }, (_, i) => [Math.sin((i / 10) * TAU) * (i % 2 ? 5 : 11), -Math.cos((i / 10) * TAU) * (i % 2 ? 5 : 11)] as const), w);
    else if (color === 3) for (const s of [-1, 1]) line(ctx, [[-7, s * -7], [7, s * 7]], w, 5);
    else if (color === 4) poly(ctx, [[0, -10], [9, 7], [-9, 7]], w);
    else ctx.fillRect(-7, -7, 14, 14);
    ellipse(ctx, -8, -11, 5.5, 3, 'rgba(255,255,255,.75)', undefined, 0, -0.6);
  }, 0, scale);
}

function jar(ctx: CanvasRenderingContext2D, side: number) {
  ctx.beginPath();
  ctx.roundRect(-52, -190, 104, 200, 22);
  paint(ctx, '#e9f8ff', INK, 6);
  for (let i = 0; i < 21; i++) {
    const row = Math.floor(i / 4);
    circle(ctx, -33 + (i % 4) * 22 + (row % 2) * 4, -8 - row * 24, 12, INK);
    circle(ctx, -33 + (i % 4) * 22 + (row % 2) * 4, -8 - row * 24, 9.5, GUM[(i * 5 + side) % 6]!);
  }
  ctx.beginPath();
  ctx.roundRect(-46, -218, 92, 32, 8);
  paint(ctx, RED, INK, 6);
}
