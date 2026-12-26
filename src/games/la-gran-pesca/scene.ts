import { at, BaseScene, between, circle, clamp, damp, ellipse, line, paint, poly, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';

const INK = '#17303c';
const PAPER = '#f1e3c2';
const RED = '#c93a2b';
const TEAL = '#3e8f8c';
const GOLD = '#e0a336';
const WIDE = 420;
const CASTS = 3;
const FATHOM = 32;

const FISH = {
  sardina: { value: 5, size: 0.8, speed: 70, from: 0, color: TEAL },
  dorada: { value: 12, size: 1, speed: 90, from: 500, color: GOLD },
  globo: { value: 20, size: 1.1, speed: 45, from: 1200, color: RED },
  espada: { value: 35, size: 1.4, speed: 175, from: 2200, color: '#5b7f97' },
  abisal: { value: 60, size: 1.2, speed: 60, from: 3400, color: '#7a4a7d' },
} as const;
type Species = keyof typeof FISH;
const SPECIES = Object.keys(FISH) as Species[];
interface Fish { x: number; y: number; dir: 1 | -1; kind: Species; hooked: boolean; phase: number }

/** Baja esquivando peces; en cuanto toques uno, sube y píllalos todos. */
export class LaGranPescaScene extends BaseScene {
  private phase: 'ready' | 'down' | 'up' | 'count' = 'ready';
  private casts = this.mode('un-lance') ? 1 : CASTS;
  private x = WIDE / 2;
  private goal = WIDE / 2;
  private depth = 0;
  private speed = 0;
  private deepest = 0;
  private record = 0;
  private fish: Fish[] = [];
  private filled = 300;
  private bag: Fish[] = [];
  private wait = 0;
  private haul = 0;
  private camera = -170;
  private safe = 0;

  constructor(api: SceneApi) {
    super(api);
    this.stock();
  }

  private stock() {
    this.fish = [];
    this.filled = 320;
    this.fill(2000);
  }

  private fill(until: number) {
    while (this.filled < until) {
      const options = SPECIES.filter((kind) => FISH[kind].from <= this.filled);
      // Lo hondo trae lo raro, sin quitar del todo lo corriente.
      const kind = options[Math.max(0, options.length - 1 - Math.floor(this.rng() ** 1.6 * options.length))]!;
      this.fish.push({ x: between(this.rng, 20, WIDE - 20), y: this.filled, dir: this.rng() < 0.5 ? 1 : -1, kind, hooked: false, phase: this.rng() * 6 });
      this.filled += between(this.rng, 62, 132) - clamp(this.filled / 90, 0, 40);
    }
  }

  private fit() {
    const { width, height } = this.api.view;
    const scale = Math.min(width / WIDE, height / 620);
    return { scale, left: (width - WIDE * scale) / 2 };
  }

  protected pointer({ type, x }: PointerInput) {
    if (type === 'down' && this.phase === 'ready') this.cast();
    const { scale, left } = this.fit();
    if (type === 'down' || type === 'move') this.goal = clamp((x - left) / scale, 14, WIDE - 14);
  }

  protected action(action: string, down: boolean) {
    if (down && this.phase === 'ready' && action !== 'left' && action !== 'right') this.cast();
  }

  private cast() {
    this.phase = 'down';
    this.depth = 0;
    this.deepest = 0;
    this.bag = [];
    this.safe = 0.6;
    this.api.play('jump', 0.7);
    this.splash();
  }

  private splash() {
    this.particles.burst(this.x, 0, { count: 16, color: ['#fff', TEAL], speed: 220, size: 7, angle: -Math.PI / 2, spread: 1.4 });
  }

  protected step(dt: number) {
    const move = Number(this.api.isHeld('right')) - Number(this.api.isHeld('left'));
    if (move) this.goal = clamp(this.x + move * 60, 14, WIDE - 14);
    this.x = damp(this.x, this.goal, 9, dt);
    for (const fish of this.fish) {
      if (fish.hooked) continue;
      fish.x += fish.dir * FISH[fish.kind].speed * (this.mode('aguas-bravas') ? 2.4 : 1) * dt;
      if (fish.x < 8 || fish.x > WIDE - 8) fish.dir = fish.x < 8 ? 1 : -1;
    }
    this.safe = Math.max(0, this.safe - dt);
    if (this.phase === 'down') {
      this.speed = Math.min(520, 250 + this.depth * 0.07);
      this.depth += this.speed * dt;
      this.fill(this.depth + 1500);
      this.deepest = this.depth;
      this.record = Math.max(this.record, this.depth);
      if (this.safe <= 0) {
        const first = this.fish.find((fish) => this.touches(fish, 0.82));
        if (first) this.turn(first);
      }
    } else if (this.phase === 'up') {
      // Con la bolsa llena pesa más: sube algo más despacio y da tiempo a apuntar.
      this.speed = Math.min(430, 250 + this.depth * 0.05);
      this.depth -= this.speed * dt;
      for (const fish of this.fish) if (this.touches(fish, 1.3)) this.hook(fish);
      if (this.depth <= 0) this.land();
    } else if (this.phase === 'count') {
      this.wait -= dt;
      if (this.wait > 0) return;
      const next = this.bag.shift();
      if (next) {
        const value = FISH[next.kind].value * (this.mode('un-lance') ? 3 : this.mode('aguas-bravas') ? 2 : 1);
        this.score += value;
        this.haul += value;
        this.wait = Math.max(0.07, 0.2 - this.bag.length * 0.006);
        this.api.play('coin', 0.8 + Math.min(this.haul / 200, 0.9));
        this.popups.add(WIDE / 2 + between(this.rng, -70, 70), -60, `+${value}`, RED, 26);
        return;
      }
      this.casts -= 1;
      if (this.casts === 0) this.end('Buena marea', { score: this.score, detail: this.record < 1200 ? 'Cuanto más bajes sin tocar nada, más pesca hay para la vuelta.' : undefined, stats: [{ label: 'Profundidad', value: `${Math.floor(this.record / FATHOM)} brazas` }] });
      else {
        this.phase = 'ready';
        this.stock();
      }
    }
  }

  private touches(fish: Fish, reach: number) {
    const { size } = FISH[fish.kind];
    return !fish.hooked && Math.abs(fish.x - this.x) < 25 * size * reach && Math.abs(fish.y - this.depth) < 16 * size * reach;
  }

  private turn(fish: Fish) {
    this.phase = 'up';
    this.shake.add(9);
    this.api.play('lap');
    this.popups.add(this.x, this.depth - 50, '¡Arriba!', '#fff', 34);
    this.hook(fish);
  }

  private hook(fish: Fish) {
    fish.hooked = true;
    this.bag.push(fish);
    this.api.play('catch', 0.8 + Math.min(this.bag.length, 16) * 0.05);
    this.particles.burst(fish.x, fish.y, { count: 6, color: ['#fff', FISH[fish.kind].color], speed: 130, size: 5 });
  }

  private land() {
    this.depth = 0;
    this.phase = 'count';
    this.wait = 0.5;
    this.haul = 0;
    this.splash();
    this.api.play('boost', 0.8);
  }

  override update(dt: number) {
    super.update(dt);
    const { height } = this.api.view;
    const view = height / this.fit().scale;
    const goal = this.phase === 'down' ? this.depth - view * 0.36 : this.phase === 'up' ? this.depth - view * 0.6 : -view * 0.52;
    this.camera = damp(this.camera, Math.max(-view * 0.52, goal), 6, dt);
  }

  override hud() {
    return [...this.scoreHud('Botín'), { label: 'Brazas', value: String(Math.floor((this.phase === 'down' ? this.depth : this.deepest) / FATHOM)) }, { label: 'Lances', value: '●'.repeat(this.casts) || '–', hot: this.casts === 1 }];
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height }: View) {
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, width, height);
    const { scale, left } = this.fit();
    ctx.save();
    this.shake.apply(ctx);
    ctx.translate(left, 0);
    ctx.scale(scale, scale);
    ctx.translate(0, -this.camera);
    const [from, to] = [-left / scale - 20, (width - left) / scale + 20];
    const bottom = this.camera + height / scale;
    // Sol de tatuaje
    at(ctx, WIDE * 0.8, -230, () => {
      for (let i = 0; i < 16; i++) at(ctx, 0, 0, () => poly(ctx, [[-6, -46], [6, -46], [0, i % 2 ? -64 : -76]], i % 2 ? GOLD : RED, INK, 3), (i * Math.PI) / 8);
      circle(ctx, 0, 0, 41, INK);
      circle(ctx, 0, 0, 37, GOLD);
    });
    for (const [x, y] of [[60, -250], [130, -290], [250, -270]] as const) {
      ctx.beginPath();
      ctx.moveTo(x - 20, y - 8);
      ctx.quadraticCurveTo(x - 8, y - 14, x, y);
      ctx.quadraticCurveTo(x + 8, y - 14, x + 20, y - 8);
      paint(ctx, null, INK, 4);
    }
    // El mar se oscurece por capas
    for (const [y, color] of [[0, '#8fc4bb'], [700, '#5fa5a3'], [1600, '#3f8088'], [2800, '#2c5d6d'], [4200, '#1f4354'], [6000, '#142c3a']] as const) if (y < bottom) {
      ctx.beginPath();
      ctx.moveTo(from, bottom + 40);
      for (let x = from; x <= to + 24; x += 24) ctx.lineTo(x, y + (y ? Math.sin(x / 40) * 16 : 0));
      ctx.lineTo(to + 24, bottom + 40);
      ctx.fillStyle = color;
      ctx.fill();
    }
    for (let x = Math.floor(from / 48) * 48; x < to; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 6);
      ctx.quadraticCurveTo(x + 10, -16 + Math.sin(this.time * 2 + x) * 3, 30 + x, -6);
      ctx.quadraticCurveTo(x + 22, 2, x + 48, 6);
      paint(ctx, '#fff', INK, 3.5);
    }
    for (let i = Math.floor(this.camera / 90); i * 90 < bottom; i++) if (i > 0) {
      const x = from + ((Math.abs(i * 7919) % 100) / 100) * (to - from);
      ellipse(ctx, x, i * 90 - ((this.time * 26 + i * 31) % 90), 5 + (i % 3) * 2, 5 + (i % 3) * 2, null, 'rgba(255,255,255,.4)', 2.5);
    }
    // Marca de cada 25 brazas
    for (let m = 25; m * FATHOM < bottom; m += 25) if (m * FATHOM > this.camera) {
      line(ctx, [[from, m * FATHOM], [to, m * FATHOM]], 'rgba(241,227,194,.25)', 2);
      text(ctx, `${m}`, WIDE - 24, m * FATHOM - 16, 24, 'rgba(241,227,194,.75)');
    }
    this.boat(ctx);
    if (this.phase !== 'ready' && this.phase !== 'count') {
      ctx.beginPath();
      ctx.moveTo(WIDE / 2 + 66, -112);
      ctx.quadraticCurveTo(WIDE / 2 + 60, this.depth * 0.5, this.x, this.depth - 22);
      paint(ctx, null, INK, 3);
    }
    for (const fish of this.fish) if (!fish.hooked && fish.y > this.camera - 60 && fish.y < bottom + 60) at(ctx, fish.x, fish.y + Math.sin(this.time * 2 + fish.phase) * 4, () => drawFish(ctx, fish.kind, this.time + fish.phase), 0, FISH[fish.kind].size * fish.dir, FISH[fish.kind].size);
    if (this.phase === 'down' || this.phase === 'up') {
      this.bag.slice(-14).forEach((fish, i) => at(ctx, this.x + Math.sin(i * 2.1) * 17, this.depth + 14 + (i % 7) * 9, () => drawFish(ctx, fish.kind, this.time), Math.PI / 2 + Math.sin(this.time * 7 + i) * 0.5, 0.7));
      at(ctx, this.x, this.depth, () => anchorHook(ctx));
    }
    this.particles.render(ctx);
    this.popups.render(ctx);
    if (this.phase === 'ready') {
      roundRect(ctx, WIDE / 2 - 128, 70, 256, 46, 6, INK);
      text(ctx, 'Toca para echar el anzuelo', WIDE / 2, 94, 21, PAPER);
    } else if (this.phase === 'count') text(ctx, `Lance: ${this.haul}`, WIDE / 2, 94, 34, '#fff');
    ctx.restore();
  }

  private boat(ctx: CanvasRenderingContext2D) {
    if (this.camera > 60) return;
    at(ctx, WIDE / 2, 0, () => {
      // Pescador con jersey de rayas
      ctx.beginPath();
      ctx.roundRect(-24, -78, 48, 54, 14);
      paint(ctx, '#fff', INK, 5);
      for (const y of [-66, -52, -38]) line(ctx, [[-21, y], [21, y]], RED, 6);
      line(ctx, [[16, -58], [40, -72]], INK, 13);
      line(ctx, [[34, -68], [66, -112]], INK, 6);
      circle(ctx, 0, -94, 24, INK);
      circle(ctx, 0, -94, 20, '#eab98c');
      ctx.beginPath();
      ctx.moveTo(-20, -92);
      ctx.quadraticCurveTo(-18, -66, 0, -66);
      ctx.quadraticCurveTo(18, -66, 20, -92);
      ctx.quadraticCurveTo(0, -84, -20, -92);
      paint(ctx, '#d9d2c4', INK, 4);
      for (const s of [-1, 1]) circle(ctx, s * 7, -98, 2.6, INK);
      ctx.beginPath();
      ctx.arc(0, -104, 21, Math.PI, 0);
      ctx.closePath();
      paint(ctx, RED, INK, 4.5);
      ctx.beginPath();
      ctx.moveTo(-96, -34);
      ctx.lineTo(100, -34);
      ctx.quadraticCurveTo(84, 14, 50, 16);
      ctx.lineTo(-54, 16);
      ctx.quadraticCurveTo(-86, 10, -96, -34);
      ctx.closePath();
      paint(ctx, TEAL, INK, 6);
      line(ctx, [[-90, -22], [92, -22]], PAPER, 6);
      text(ctx, 'PACA', -34, 0, 21, PAPER);
    }, Math.sin(this.time * 1.4) * 0.04);
  }
}

function anchorHook(ctx: CanvasRenderingContext2D) {
  circle(ctx, 0, -18, 7, INK);
  circle(ctx, 0, -18, 3.4, PAPER);
  for (const [color, w] of [[INK, 10], [PAPER, 4.5]] as const) {
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(0, 8);
    ctx.arc(-9, 8, 9, 0, Math.PI);
    ctx.lineTo(-14, 2);
    ctx.lineCap = 'round';
    paint(ctx, null, color, w);
  }
}

function drawFish(ctx: CanvasRenderingContext2D, kind: Species, time: number) {
  const { color } = FISH[kind];
  const tail = Math.sin(time * 9) * 5;
  if (kind === 'globo') {
    for (let i = 0; i < 12; i++) at(ctx, 0, 0, () => poly(ctx, [[-4, -17], [0, -27], [4, -17]], PAPER, INK, 2.5), (i * Math.PI) / 6);
    poly(ctx, [[-16, 0], [-30, -9 + tail], [-30, 9 + tail]], color, INK, 3.5);
    circle(ctx, 0, 0, 20, INK);
    circle(ctx, 0, 0, 17, color);
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0.2, Math.PI - 0.2);
    paint(ctx, PAPER);
  } else {
    poly(ctx, [[-16, 0], [-32, -12 + tail], [-26, tail * 0.5], [-32, 12 + tail]], color, INK, 3.5);
    poly(ctx, [[-8, -9], [4, -20], [10, -8]], kind === 'dorada' ? RED : color, INK, 3.5);
    if (kind === 'espada') poly(ctx, [[20, -3], [50, 0], [20, 4]], PAPER, INK, 3);
    if (kind === 'abisal') {
      ctx.beginPath();
      ctx.moveTo(6, -11);
      ctx.quadraticCurveTo(18, -34, 30, -20);
      paint(ctx, null, INK, 3.5);
      circle(ctx, 30, -18, 7 + Math.sin(time * 5), GOLD);
    }
    ellipse(ctx, 0, 0, 23, kind === 'abisal' ? 15 : 12, color, INK, 3.5);
    ctx.beginPath();
    ctx.ellipse(0, 1, 21, kind === 'abisal' ? 12 : 9.5, 0, 0.25, Math.PI - 0.25);
    paint(ctx, PAPER);
    for (const x of [-7, 0]) {
      ctx.beginPath();
      ctx.arc(x, 0, 6, -1, 1);
      paint(ctx, null, INK, 2.2);
    }
  }
  const x = kind === 'globo' ? 8 : 13;
  circle(ctx, x, -4, 4.6, INK);
  circle(ctx, x, -4, 3.2, '#fff');
  circle(ctx, x + 1, -4, 1.7, INK);
}
