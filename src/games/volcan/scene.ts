import { at, BaseScene, circle, clamp, damp, ellipse, line, paint, poly, roundRect, text } from '@/game-kit';
import type { Point, PointerInput, View } from '@/game-kit';

const INK = '#2a1410';
const CREAM = '#fdeccb';
const LAVA = '#ff5a2a';
const TEAL = '#0f8f86';
const GOLD = '#ffc145';
/** Mesa en unidades propias; el lienzo la escala entera. */
const TABLE = { width: 380, height: 640 } as const;
const R = 9.5;
const GRAVITY = 620;
const BALLS = 3;

interface Bumper { x: number; y: number; r: number; glow: number; points: number }
interface Flipper { x: number; y: number; side: 1 | -1; angle: number; spin: number }
interface Wall { a: Point; b: Point; bounce: number; kick?: boolean }

const REST = 0.52;
const UP = -0.5;
const LENGTH = 74;

const WALLS: readonly Wall[] = [
  { a: [12, 620], b: [12, 150], bounce: 0.5 }, { a: [368, 620], b: [368, 150], bounce: 0.5 },
  { a: [12, 150], b: [40, 70], bounce: 0.5 }, { a: [40, 70], b: [110, 22], bounce: 0.5 },
  { a: [110, 22], b: [270, 22], bounce: 0.5 }, { a: [270, 22], b: [340, 70], bounce: 0.5 }, { a: [340, 70], b: [368, 150], bounce: 0.5 },
  // Carriles de vuelta
  { a: [46, 420], b: [46, 498], bounce: 0.4 }, { a: [46, 498], b: [112, 540], bounce: 0.3 },
  { a: [334, 420], b: [334, 498], bounce: 0.4 }, { a: [334, 498], b: [268, 540], bounce: 0.3 },
  // Rebotadores en triángulo
  { a: [84, 410], b: [122, 484], bounce: 1, kick: true }, { a: [84, 410], b: [84, 462], bounce: 0.5 }, { a: [84, 462], b: [122, 484], bounce: 0.4 },
  { a: [296, 410], b: [258, 484], bounce: 1, kick: true }, { a: [296, 410], b: [296, 462], bounce: 0.5 }, { a: [296, 462], b: [258, 484], bounce: 0.4 },
];

/** Pinball: enciende las tres antorchas para que el volcán entre en erupción. */
export class VolcanScene extends BaseScene {
  private ball: { x: number; y: number; vx: number; vy: number } | null = null;
  private readonly flippers: Flipper[] = [{ x: 113, y: 556, side: 1, angle: REST, spin: 0 }, { x: 267, y: 556, side: -1, angle: REST, spin: 0 }];
  private readonly bumpers: Bumper[] = [
    { x: 120, y: 232, r: 27, glow: 0, points: 10 }, { x: 260, y: 232, r: 27, glow: 0, points: 10 }, { x: 190, y: 306, r: 27, glow: 0, points: 10 },
  ];
  private readonly torches = [{ x: 60, y: 300, lit: false }, { x: 190, y: 392, lit: false }, { x: 320, y: 300, lit: false }];
  private balls = this.mode('erupcion-eterna') ? 1 : BALLS;
  private combo = 1;
  private erupt = 0;
  private hole = 0;
  private lanes = [0, 0];
  private sides = { left: false, right: false };
  private saved = 0;
  private stuck = 0;
  private times = 0;

  protected pointer({ type, x }: PointerInput) {
    const side = x < this.api.view.width / 2 ? 'left' : 'right';
    if (type === 'down') {
      if (!this.ball) this.launch();
      this.press(side, true);
    } else if (type !== 'move') {
      this.sides.left = false;
      this.sides.right = false;
    }
  }

  protected action(action: string, down: boolean) {
    if (down && !this.ball) this.launch();
    if (action === 'left' || action === 'right') this.press(action, down);
  }

  private press(side: 'left' | 'right', down: boolean) {
    if (down && !this.sides[side]) this.api.play('tap', 0.7);
    this.sides[side] = down;
  }

  private launch() {
    this.ball = { x: 190 + (this.rng() - 0.5) * 70, y: 60, vx: (this.rng() < 0.5 ? -1 : 1) * (120 + this.rng() * 160), vy: 30 };
    this.saved = this.mode('erupcion-eterna') ? 25 : 6;
    this.api.play('boost', 1.2);
  }

  protected step(dt: number) {
    this.erupt = this.mode('erupcion-eterna') ? 1 : Math.max(0, this.erupt - dt);
    this.saved = Math.max(0, this.saved - dt);
    for (const flipper of this.flippers) {
      const up = flipper.side === 1 ? this.sides.left : this.sides.right;
      const before = flipper.angle;
      flipper.angle = clamp(flipper.angle + (up ? -17 : 11) * dt, UP, REST);
      flipper.spin = (flipper.angle - before) / dt;
    }
    if (this.hole > 0) {
      this.hole -= dt;
      if (this.hole <= 0) this.spit();
      return;
    }
    if (!this.ball) return;
    // Dos pasos por fotograma de simulación: la bola nunca atraviesa una pared.
    for (let i = 0; i < 2 && this.ball && this.hole <= 0; i++) this.roll(dt / 2);
  }

  private roll(dt: number) {
    const ball = this.ball!;
    ball.vy += GRAVITY * (this.mode('lluvia-de-ceniza') ? 0.55 : 1) * dt;
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > 980) {
      ball.vx *= 980 / speed;
      ball.vy *= 980 / speed;
    }
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    this.stuck = speed < 12 ? this.stuck + dt : 0;
    if (this.stuck > 1.2) {
      ball.vx += (this.rng() - 0.5) * 300;
      ball.vy -= 260;
    }
    for (const wall of WALLS) {
      const hit = this.collide(wall.a, wall.b, 0, wall.bounce);
      if (hit && wall.kick && hit.speed > 40) {
        ball.vx += hit.nx * 260;
        ball.vy += hit.ny * 260;
        this.gain(5, ball.x, ball.y);
        this.api.play('bounce', 1.3);
      }
    }
    for (const bumper of this.bumpers) {
      const [dx, dy] = [ball.x - bumper.x, ball.y - bumper.y];
      const d = Math.hypot(dx, dy);
      if (d > bumper.r + R || d === 0) continue;
      const [nx, ny] = [dx / d, dy / d];
      ball.x = bumper.x + nx * (bumper.r + R);
      ball.y = bumper.y + ny * (bumper.r + R);
      const along = ball.vx * nx + ball.vy * ny;
      ball.vx += nx * (Math.max(0, -along) * 1.6 + 210);
      ball.vy += ny * (Math.max(0, -along) * 1.6 + 210);
      bumper.glow = 1;
      this.shake.add(4);
      this.gain(bumper.points, bumper.x, bumper.y - 20);
      this.api.play('bounce', 0.9 + this.rng() * 0.5);
    }
    for (const torch of this.torches) {
      if (torch.lit || Math.hypot(ball.x - torch.x, ball.y - torch.y) > 24) continue;
      torch.lit = true;
      this.gain(25, torch.x, torch.y);
      this.api.play('coin', 0.9 + this.torches.filter((item) => item.lit).length * 0.15);
      if (this.torches.every((item) => item.lit)) {
        this.popups.add(190, 180, '¡Al cráter!', GOLD, 30);
        this.api.play('lap');
      }
    }
    for (const flipper of this.flippers) this.flip(flipper);
    // Cráter arriba en el centro
    if (Math.hypot(ball.x - 190, ball.y - 128) < 19) {
      this.hole = 0.8;
      const ready = this.torches.every((torch) => torch.lit);
      if (ready) {
        this.times += 1;
        this.erupt = 14;
        this.combo = Math.min(5, this.combo + 1);
        for (const torch of this.torches) torch.lit = false;
        this.shake.add(20);
        this.api.play('boost', 0.5);
        this.particles.burst(190, 128, { count: 50, color: [LAVA, GOLD, '#fff'], speed: 420, size: 10 });
        this.popups.add(190, 200, `¡Erupción! ×${this.combo}`, CREAM, 34);
      }
      this.gain(ready ? 300 : 50, 190, 110);
      return;
    }
    if (ball.y > TABLE.height + 20) this.drain();
  }

  private spit() {
    if (!this.ball) return;
    Object.assign(this.ball, { x: 190, y: 156, vx: (this.rng() - 0.5) * 420, vy: 170 });
    this.api.play('jump');
  }

  private drain() {
    this.ball = null;
    if (this.saved > 0) {
      this.popups.add(190, 500, '¡Otra vez!', CREAM, 28);
      this.saved = 0;
      this.launch();
      this.saved = 0;
      return;
    }
    this.balls -= 1;
    this.combo = 1;
    this.api.play('hit', 0.6);
    if (this.balls === 0) this.end('El volcán se duerme', { score: this.score, detail: this.times === 0 ? 'Enciende las tres antorchas y mete la bola en el cráter.' : undefined, stats: [{ label: 'Erupciones', value: String(this.times) }] });
  }

  private gain(points: number, x: number, y: number) {
    const total = points * (this.erupt > 0 ? 2 : 1) * this.combo;
    this.score += total;
    if (points >= 10) this.popups.add(x, y, String(total), CREAM, points > 40 ? 26 : 18);
  }

  /** Choque de la bola con un segmento de grosor `thick`. */
  private collide(a: Point, b: Point, thick: number, bounce: number, push = 0) {
    const ball = this.ball!;
    const [ex, ey] = [b[0] - a[0], b[1] - a[1]];
    const t = clamp(((ball.x - a[0]) * ex + (ball.y - a[1]) * ey) / (ex * ex + ey * ey), 0, 1);
    const [px, py] = [a[0] + ex * t, a[1] + ey * t];
    const [dx, dy] = [ball.x - px, ball.y - py];
    const d = Math.hypot(dx, dy);
    if (d >= R + thick || d === 0) return null;
    const [nx, ny] = [dx / d, dy / d];
    ball.x = px + nx * (R + thick);
    ball.y = py + ny * (R + thick);
    // Velocidad del punto de contacto, cuando la pala gira
    const reach = Math.hypot(px - a[0], py - a[1]);
    const wall = push * reach;
    const along = ball.vx * nx + ball.vy * ny - wall;
    if (along < 0) {
      ball.vx -= (1 + bounce) * along * nx;
      ball.vy -= (1 + bounce) * along * ny;
    }
    return { nx, ny, speed: -along };
  }

  private tip({ x, y, side, angle }: Flipper): Point {
    return [x + Math.cos(angle) * LENGTH * side, y + Math.sin(angle) * LENGTH];
  }

  private flip(flipper: Flipper) {
    const above = this.ball!.y < flipper.y + 20;
    this.collide([flipper.x, flipper.y], this.tip(flipper), 7, 0.25, above ? Math.max(0, -flipper.spin) : 0);
  }

  override update(dt: number) {
    super.update(dt);
    for (const bumper of this.bumpers) bumper.glow = damp(bumper.glow, 0, 7, dt);
    this.lanes = this.lanes.map((lane) => damp(lane, 0, 5, dt));
    if (this.erupt > 0 && this.rng() < dt * 26) this.particles.burst(190 + (this.rng() - 0.5) * 30, 118, { count: 1, color: [LAVA, GOLD], speed: 260, size: 9, angle: -Math.PI / 2, spread: 0.6 });
  }

  override hud() {
    return [...this.scoreHud(), { label: 'Bolas', value: '●'.repeat(this.balls) || '–' }, ...(this.combo > 1 || this.erupt > 0 ? [{ label: 'Multi', value: `×${this.combo * (this.erupt > 0 ? 2 : 1)}`, hot: true }] : [])];
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height, top, bottom }: View) {
    ctx.fillStyle = '#0b6a66';
    ctx.fillRect(0, 0, width, height);
    // Pared de bambú y hojas a los lados
    for (let x = 0; x < width; x += 26) {
      ctx.fillStyle = x % 52 ? '#0d7771' : '#0a5f5b';
      ctx.fillRect(x, 0, 24, height);
      for (let y = (x * 7) % 90; y < height; y += 110) roundRect(ctx, x, y, 24, 5, 2, '#084e4b');
    }
    const scale = Math.min((height - top - bottom - 8) / TABLE.height, (width - 12) / TABLE.width);
    ctx.save();
    ctx.translate((width - TABLE.width * scale) / 2, top + 4 + (height - top - bottom - 8 - TABLE.height * scale) / 2);
    ctx.scale(scale, scale);
    if (width > TABLE.width * scale + 240) for (const s of [-1, 1]) at(ctx, s < 0 ? -110 : TABLE.width + 110, 400, () => tiki(ctx, this.time + s, this.erupt > 0), 0, 1.4);
    this.shake.apply(ctx);
    this.table(ctx);
    this.particles.render(ctx);
    this.popups.render(ctx);
    ctx.restore();
  }

  private table(ctx: CanvasRenderingContext2D) {
    roundRect(ctx, -8, -4, TABLE.width + 16, TABLE.height + 8, 26, INK);
    const frame = () => {
      ctx.beginPath();
      ctx.moveTo(12, 640);
      for (const [x, y] of [[12, 150], [40, 70], [110, 22], [270, 22], [340, 70], [368, 150], [368, 640]] as const) ctx.lineTo(x, y);
      ctx.closePath();
    };
    frame();
    paint(ctx, '#7a2f4a', '#c98a3e', 12);
    ctx.save();
    frame();
    ctx.clip();
    circle(ctx, 190, 150, 190, '#a5404a');
    circle(ctx, 190, 150, 130, '#cf5a44');
    // El volcán, con la lava que baja hasta las antorchas
    poly(ctx, [[-20, 420], [130, 142], [250, 142], [400, 420]], '#4a2136');
    poly(ctx, [[190, 142], [250, 142], [400, 420], [220, 420]], '#3a182c');
    for (const [x, len, i] of [[158, 130, 0], [190, 220, 1], [224, 150, 2]] as const) {
      const lit = this.erupt > 0 || this.torches[i]!.lit;
      ctx.beginPath();
      ctx.moveTo(x - 8, 142);
      ctx.quadraticCurveTo(x - 20 + i * 12, 142 + len * 0.6, x + (i - 1) * 40, 142 + len);
      ctx.quadraticCurveTo(x + 12 + i * 6, 142 + len * 0.5, x + 10, 142);
      ctx.fillStyle = lit ? LAVA : '#69304a';
      ctx.fill();
    }
    ctx.fillStyle = '#1f5f5a';
    ctx.fillRect(0, 420, 380, 240);
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(i * 64 + 6, 428, 40, Math.PI * 1.12, Math.PI * 1.88);
      paint(ctx, '#1f5f5a', '#58b8a5', 4);
    }
    ctx.restore();
    ellipse(ctx, 190, 128, 34, 21, INK);
    ellipse(ctx, 190, 128, 27, 15, this.erupt > 0 || this.torches.every((torch) => torch.lit) ? (Math.sin(this.time * 12) > 0 ? GOLD : LAVA) : '#8f2d1c');
    for (const [i, torch] of this.torches.entries()) at(ctx, torch.x, torch.y, () => {
      circle(ctx, 0, 0, 19, INK);
      circle(ctx, 0, 0, 15, torch.lit ? GOLD : '#5a3448');
      const f = torch.lit ? Math.sin(this.time * 14 + i) * 3 : 0;
      ctx.beginPath();
      ctx.moveTo(0, -14 - f);
      ctx.quadraticCurveTo(12, 0, 6, 9);
      ctx.quadraticCurveTo(0, 14, -6, 9);
      ctx.quadraticCurveTo(-12, 0, 0, -14 - f);
      paint(ctx, torch.lit ? LAVA : '#7d5068');
    });
    for (const wall of WALLS.slice(7, 11)) line(ctx, [wall.a, wall.b], '#c98a3e', 8);
    for (const s of [0, 1]) {
      const m = (x: number) => (s ? 380 - x : x);
      poly(ctx, [[m(84), 410], [m(122), 484], [m(84), 462]], TEAL, CREAM, 5);
      line(ctx, [[m(84), 410], [m(122), 484]], LAVA, 6);
    }
    for (const bumper of this.bumpers) mask(ctx, bumper, this.time);
    for (const flipper of this.flippers) {
      const tip = this.tip(flipper);
      line(ctx, [[flipper.x, flipper.y], tip], INK, 22);
      line(ctx, [[flipper.x, flipper.y], tip], GOLD, 14);
      circle(ctx, flipper.x, flipper.y, 11, INK);
      circle(ctx, flipper.x, flipper.y, 6, LAVA);
    }
    if (this.ball && this.hole <= 0) {
      circle(ctx, this.ball.x, this.ball.y, R + 2, INK);
      circle(ctx, this.ball.x, this.ball.y, R, '#e9eef0');
      circle(ctx, this.ball.x - 3, this.ball.y - 3, 3, '#fff');
    }
    if (!this.ball && !this.over) text(ctx, 'Toca para lanzar', 190, 352 + Math.sin(this.time * 4) * 4, 24, CREAM);
  }
}

function mask(ctx: CanvasRenderingContext2D, { x, y, r, glow }: Bumper, time: number) {
  at(ctx, x, y, () => {
    circle(ctx, 0, 0, r + 4, INK);
    circle(ctx, 0, 0, r, glow > 0.3 ? '#fff' : GOLD);
    circle(ctx, 0, 0, r * 0.76, glow > 0.3 ? GOLD : LAVA);
    for (const s of [-1, 1]) {
      ellipse(ctx, s * 8, -5, 5.5, 4, CREAM);
      circle(ctx, s * 8 + Math.sin(time + x), -5, 2, INK);
      line(ctx, [[s * 14, -12], [s * 4, -10]], INK, 3.5);
    }
    roundRect(ctx, -10, 5, 20, 8, 3, CREAM);
    for (const dx of [-4, 2]) line(ctx, [[dx + 1, 5], [dx + 1, 13]], INK, 2);
  }, 0, 1 + glow * 0.16);
}

function tiki(ctx: CanvasRenderingContext2D, time: number, wild: boolean) {
  const hop = wild ? Math.abs(Math.sin(time * 8)) * 10 : 0;
  at(ctx, 0, -hop, () => {
    ctx.beginPath();
    ctx.roundRect(-44, -110, 88, 220, 16);
    paint(ctx, '#8a4b2a', INK, 6);
    for (let i = 0; i < 5; i++) poly(ctx, [[-40 + i * 16, -108], [-32 + i * 16, -146 - (i === 2 ? 14 : 0)], [-24 + i * 16, -108]], i % 2 ? GOLD : LAVA, INK, 4);
    for (const s of [-1, 1]) {
      ellipse(ctx, s * 19, -52, 16, 19, CREAM, INK, 5);
      circle(ctx, s * 19, -50 + Math.sin(time * 2) * 3, 7, INK);
      line(ctx, [[s * 36, -84], [s * 6, -76]], INK, 7);
    }
    poly(ctx, [[-9, -34], [9, -34], [15, -6], [-15, -6]], '#6d3419', INK, 5);
    ctx.beginPath();
    ctx.roundRect(-32, 8, 64, 34, 8);
    paint(ctx, INK);
    for (let i = 0; i < 4; i++) roundRect(ctx, -28 + i * 15, 12, 11, 26, 3, CREAM);
    for (const y of [60, 80]) line(ctx, [[-34, y], [-12, y + 12], [12, y], [34, y + 12]], GOLD, 6);
  });
}
