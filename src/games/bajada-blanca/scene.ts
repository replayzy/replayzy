import { at, BaseScene, between, circle, clamp, damp, ellipse, line, poly, rivalFace, roundRect } from '@/game-kit';
import type { Point, PointerInput, View } from '@/game-kit';

const NAVY = '#17375e';
const SNOW = '#fbf6ea';
const SHADE = '#cfe0ea';
const RED = '#d5372c';
const YELLOW = '#f3b63a';

interface Gate { d: number; x: number; half: number; state: 'ahead' | 'done' | 'missed' }
interface Tree { d: number; x: number; s: number; hit: boolean }

/** Un toque cambia de canto. Hay que pasar entre las dos banderas de cada puerta. */
export class BajadaBlancaScene extends BaseScene {
  private distance = 0;
  private x = 0;
  private side = 1;
  private angle = 0.4;
  private gates: Gate[] = [];
  private trees: Tree[] = [];
  private trail: { d: number; x: number }[] = [];
  private made = { d: 260, x: 0 };
  private camera = 0;
  private lives = this.mode('final') ? 1 : 3;
  private safe = 0;
  private streak = 0;
  private passed = 0;

  protected pointer({ type }: PointerInput) {
    if (type === 'down') this.turn(-this.side);
  }

  protected action(action: string, down: boolean) {
    if (!down) return;
    this.turn(action === 'left' ? -1 : action === 'right' ? 1 : -this.side);
  }

  private turn(side: number) {
    if (side === this.side) return;
    this.side = side;
    this.api.play('tap', 0.7);
    const { x, y } = this.spot(this.distance, this.x);
    this.particles.burst(x, y + 8, { count: 9, color: ['#fff', SHADE], speed: 170, size: 6, angle: side > 0 ? Math.PI : 0, spread: 0.7 });
  }

  private get speed() {
    return 235 + Math.min(this.passed * 5, 230);
  }

  private build() {
    const gap = between(this.rng, 230, 300) + this.speed * 0.12;
    const d = this.made.d + gap;
    // Nunca más lejos de lo que da un giro completo.
    const shift = between(this.rng, 40, gap * 0.62) * (this.rng() < 0.5 ? -1 : 1);
    const x = clamp(this.made.x + shift, -340, 340);
    this.gates.push({ d, x, half: Math.max(46, 76 - this.passed * 0.7), state: 'ahead' });
    const wild = this.mode('bosque');
    for (let i = 0; i < (wild ? 26 : 9); i++) {
      const td = d - this.rng() * gap;
      const on = this.made.x + (x - this.made.x) * ((td - this.made.d) / gap);
      const away = between(this.rng, wild ? 125 : 165, wild ? 460 : 620) * (this.rng() < 0.5 ? -1 : 1);
      this.trees.push({ d: td, x: on + away, s: between(this.rng, 0.8, 1.3), hit: false });
    }
    this.trees.sort((a, b) => a.d - b.d);
    this.made = { d, x };
  }

  protected step(dt: number) {
    while (this.made.d < this.distance + 1300) this.build();
    this.safe = Math.max(0, this.safe - dt);
    this.angle = damp(this.angle, this.side * 0.86, 5.2, dt);
    this.x += Math.sin(this.angle) * this.speed * dt * 1.12;
    this.distance += Math.cos(this.angle) * this.speed * dt * 1.2;
    this.camera = damp(this.camera, this.x * 0.86, 4, dt);
    if (this.distance - (this.trail.at(-1)?.d ?? -9) > 7) this.trail.push({ d: this.distance, x: this.x });
    if (this.trail.length > 90) this.trail.shift();
    for (const gate of this.gates) {
      if (gate.state !== 'ahead' || gate.d > this.distance) continue;
      const off = Math.abs(this.x - gate.x);
      const { x, y } = this.spot(gate.d, gate.x);
      if (off <= gate.half) {
        gate.state = 'done';
        this.passed += 1;
        this.streak += 1;
        const clean = off < gate.half * 0.35;
        const points = (clean ? 2 : 1) * (this.mode('final') ? 2 : 1) * (1 + Math.floor(this.streak / 5));
        this.score += points;
        this.api.play('coin', 0.85 + (this.streak % 8) * 0.06);
        this.popups.add(x, y - 50, clean ? `¡Por el centro! +${points}` : `+${points}`, clean ? RED : NAVY, clean ? 30 : 26);
      } else {
        gate.state = 'missed';
        this.lose('Mira la puerta siguiente, no la que tienes delante.');
      }
    }
    for (const tree of this.trees) {
      if (tree.hit || Math.abs(tree.d - this.distance) > 14 || Math.abs(tree.x - this.x) > 17 * tree.s) continue;
      tree.hit = true;
      this.lose('Los abetos no se apartan.');
    }
    this.gates = this.gates.filter((gate) => gate.d > this.distance - 400);
    this.trees = this.trees.filter((tree) => tree.d > this.distance - 400);
  }

  private lose(detail: string) {
    this.streak = 0;
    if (this.safe > 0) return;
    this.safe = 1.2;
    this.lives -= 1;
    this.shake.add(9);
    this.api.play('hit');
    const { x, y } = this.spot(this.distance, this.x);
    this.particles.burst(x, y, { count: 26, color: ['#fff', SHADE, '#a9c6d8'], speed: 240, size: 9 });
    if (this.lives === 0) this.end('¡Bola de nieve!', { detail, score: this.score, stats: [{ label: 'Puertas', value: String(this.passed) }] });
  }

  override hud() {
    return [...this.scoreHud(), { label: 'Fallos', value: '●'.repeat(this.lives) || '–', hot: this.lives === 1 }];
  }

  private spot(d: number, x: number) {
    const { width, height, top } = this.api.view;
    return { x: width / 2 + x - this.camera, y: top + (height - top) * 0.3 + (d - this.distance) };
  }

  ghost() {
    return [Math.round(this.distance), Math.round(this.x)];
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height }: View) {
    ctx.fillStyle = SNOW;
    ctx.fillRect(0, 0, width, height);
    this.shake.apply(ctx);
    // Lomas de sombra plana, como en los carteles
    const base = this.distance;
    for (let i = Math.floor((base - 300) / 230); i * 230 < base + height; i++) {
      const { x, y } = this.spot(i * 230, ((i * 173) % 700) - 350);
      ctx.beginPath();
      ctx.moveTo(x - 420, y + 50);
      ctx.quadraticCurveTo(x - 120, y - 66, x + 80, y);
      ctx.quadraticCurveTo(x + 260, y + 46, x + 460, y - 20);
      ctx.quadraticCurveTo(x + 180, y + 110, x - 420, y + 50);
      ctx.fillStyle = i % 2 ? '#e6eef0' : SHADE;
      ctx.fill();
    }
    if (this.trail.length > 1) for (const s of [-5, 5]) line(ctx, this.trail.map(({ d, x }): Point => {
      const spot = this.spot(d, x);
      return [spot.x + s, spot.y];
    }), '#9dbccd', 3.5);
    const next = this.gates.find((gate) => gate.state === 'ahead');
    for (const gate of this.gates) this.gate(ctx, gate, gate === next);
    let drawn = false;
    for (const tree of this.trees) {
      if (!drawn && tree.d > this.distance) {
        this.skier(ctx);
        drawn = true;
      }
      const { x, y } = this.spot(tree.d, tree.x);
      if (x > -70 && x < width + 70 && y < height + 130) fir(ctx, x, y, tree.s);
    }
    if (!drawn) this.skier(ctx);
    for (const rival of this.api.rivals()) {
      const { x, y } = this.spot(rival.pos[0]!, rival.pos[1]!);
      rivalFace(ctx, rival, x, y, 15);
    }
    this.particles.render(ctx);
    this.popups.render(ctx);
  }

  private gate(ctx: CanvasRenderingContext2D, gate: Gate, next: boolean) {
    const { x, y } = this.spot(gate.d, gate.x);
    const color = gate.state === 'missed' ? '#9aa7b0' : gate.state === 'done' ? YELLOW : RED;
    ctx.setLineDash([9, 9]);
    line(ctx, [[x - gate.half, y], [x + gate.half, y]], next ? RED : '#c3d3dc', next ? 4 : 2.5);
    ctx.setLineDash([]);
    for (const s of [-1, 1]) {
      const px = x + s * gate.half;
      ellipse(ctx, px, y + 2, 11, 4, 'rgba(23,55,94,.18)');
      line(ctx, [[px, y], [px, y - 58]], NAVY, 5);
      const wave = Math.sin(this.time * 6 + gate.d) * 4;
      poly(ctx, [[px, y - 58], [px + s * 38, y - 52 + wave], [px + s * 30, y - 42 + wave], [px + s * 38, y - 30 + wave], [px, y - 28]], color, NAVY, 3);
    }
  }

  private skier(ctx: CanvasRenderingContext2D) {
    const { x, y } = this.spot(this.distance, this.x);
    if (this.safe > 0 && Math.sin(this.time * 32) < -0.2 && !this.over) return;
    ellipse(ctx, x, y + 6, 24, 7, 'rgba(23,55,94,.2)');
    at(ctx, x, y, () => {
      const a = -this.angle * 0.9;
      for (const s of [-6, 6]) at(ctx, s, 2, () => roundRect(ctx, -3, -24, 6, 48, 3, RED), a);
      const lean = this.angle * 9;
      line(ctx, [[-5, 0], [-4 + lean * 0.4, -12], [lean, -22]], NAVY, 9);
      line(ctx, [[5, 0], [6 + lean * 0.4, -12], [lean, -22]], NAVY, 9);
      line(ctx, [[lean, -22], [lean * 1.6, -40]], YELLOW, 17);
      // Bastones
      line(ctx, [[lean * 1.5, -36], [lean * 1.5 - 21, -27], [lean - 27, 4]], NAVY, 3);
      line(ctx, [[lean * 1.5, -36], [lean * 1.5 + 21, -27], [lean + 27, 4]], NAVY, 3);
      circle(ctx, lean * 1.8, -52, 9.5, '#e8b28c');
      circle(ctx, lean * 1.8, -55, 9.5, RED);
      circle(ctx, lean * 1.8, -66, 4.5, SNOW);
      line(ctx, [[lean * 1.6 - 5, -43], [lean * 1.6 - 16 - this.angle * 12, -47 + Math.sin(this.time * 12) * 3]], RED, 6);
    });
  }
}

function fir(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  at(ctx, x, y, () => {
    poly(ctx, [[0, 4], [78, 22], [58, 32]], 'rgba(120,160,185,.35)');
    ctx.fillStyle = '#5b3a29';
    ctx.fillRect(-5, -10, 10, 14);
    for (let i = 0; i < 3; i++) {
      const [w, t] = [34 - i * 8, -36 - i * 24];
      poly(ctx, [[-w, t + 28], [0, t - 8], [w, t + 28]], '#1f5a52');
      poly(ctx, [[0, t - 8], [w, t + 28], [w * 0.15, t + 28]], NAVY);
      poly(ctx, [[0, t - 8], [-w * 0.55, t + 12], [-w * 0.2, t + 8], [0, t + 14], [w * 0.2, t + 7], [w * 0.5, t + 11]], SNOW);
    }
  }, 0, s);
}
