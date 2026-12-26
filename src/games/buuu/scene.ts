import { at, BaseScene, circle, clamp, damp, ellipse, fitBoard, line, paint, poly, roundRect, TAU, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { COLS, distances, MAZE, open, ROWS, WAYS, wrap } from './maze';
import type { Cell } from './maze';

const BLACK = '#0e0d0b';
const SILVER = '#e9e3d2';
const GREY = '#8d8779';
const DARK = '#2b2823';
const RED = '#e33b2e';

interface Walker { x: number; y: number; dir: Cell; t: number }
interface Ghost extends Walker { name: number; state: 'chase' | 'scared' | 'eyes'; wait: number }
const HOME: Cell = [8, 9];

/** El cine está encantado: recoge las palomitas y alumbra a los fantasmas. */
export class BuuuScene extends BaseScene {
  private hero: Walker = this.enter();
  private want: Cell | null = null;
  private ghosts: Ghost[] = [];
  private corn = new Set<number>();
  private lamps = new Set<number>();
  private reel = 1;
  private lives = 3;
  private light = 0;
  private chain = 0;
  private pause = 1.6;
  private swipe: { x: number; y: number } | null = null;
  private face = 1;
  private eaten = 0;
  private card = { text: 'Rollo 1', t: 1.6 };

  constructor(api: SceneApi) {
    super(api);
    this.fill();
    this.reset();
  }

  private enter(): Walker {
    return { x: 8, y: 13, dir: [0, 0], t: 0 };
  }

  private fill() {
    MAZE.forEach((row, y) => [...row].forEach((tile, x) => {
      if (tile === '.') this.corn.add(y * COLS + x);
      if (tile === 'o') this.lamps.add(y * COLS + x);
    }));
  }

  private reset() {
    this.hero = this.enter();
    this.want = null;
    this.light = 0;
    const many = this.mode('golfa') ? 4 : Math.min(4, 1 + this.reel);
    this.ghosts = Array.from({ length: many }, (_, i) => ({ x: i === 0 ? 8 : 8, y: i === 0 ? 7 : 9, dir: [0, 0], t: 0, name: i, state: 'chase', wait: i * 3.2 }));
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type === 'down') this.swipe = { x, y };
    else if (type === 'move' && this.swipe) {
      const [dx, dy] = [x - this.swipe.x, y - this.swipe.y];
      if (Math.hypot(dx, dy) < 18) return;
      this.want = Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
      this.swipe = { x, y };
    } else if (type !== 'move') this.swipe = null;
  }

  protected action(action: string, down: boolean) {
    if (down && action in WAYS) this.want = WAYS[action as keyof typeof WAYS];
  }

  protected step(dt: number) {
    if (this.pause > 0) {
      this.pause -= dt;
      return;
    }
    if (this.light > 0) {
      this.light -= dt;
      if (this.light <= 0) for (const ghost of this.ghosts) if (ghost.state === 'scared') ghost.state = 'chase';
    }
    this.walk(this.hero, 5.6 * dt, () => {
      const { hero, want } = this;
      if (want && open(hero.x + want[0], hero.y + want[1])) hero.dir = want;
      else if (!open(hero.x + hero.dir[0], hero.y + hero.dir[1])) hero.dir = [0, 0];
      this.eat();
    });
    // Dar media vuelta se puede en cualquier momento.
    const { hero, want } = this;
    if (want && want[0] === -hero.dir[0] && want[1] === -hero.dir[1] && (want[0] || want[1])) {
      hero.x = wrap(hero.x + hero.dir[0]);
      hero.y += hero.dir[1];
      hero.t = 1 - hero.t;
      hero.dir = want;
    }
    if (hero.dir[0]) this.face = hero.dir[0];
    const map = distances([hero.x, hero.y]);
    for (const ghost of this.ghosts) {
      if (ghost.wait > 0) {
        ghost.wait -= dt;
        continue;
      }
      const speed = ghost.state === 'eyes' ? 11 : ghost.state === 'scared' ? 2.9 : Math.min(5.3, 3.6 + this.reel * 0.25 + ghost.name * 0.08);
      this.walk(ghost, speed * dt, () => this.think(ghost, map));
      if (this.near(ghost)) this.meet(ghost);
      if (this.over || this.pause > 0) return;
    }
    if (this.corn.size === 0) {
      this.reel += 1;
      this.score += 100;
      this.api.play('lap');
      this.fill();
      this.reset();
      this.pause = 1.8;
      this.card = { text: `Rollo ${this.reel}`, t: 1.8 };
    }
  }

  private walk(who: Walker, distance: number, arrive: () => void) {
    if (!who.dir[0] && !who.dir[1]) {
      arrive();
      if (!who.dir[0] && !who.dir[1]) return;
    }
    who.t += distance;
    while (who.t >= 1) {
      who.t -= 1;
      who.x = wrap(who.x + who.dir[0]);
      who.y += who.dir[1];
      arrive();
      if (!who.dir[0] && !who.dir[1]) who.t = 0;
    }
  }

  private eat() {
    const key = this.hero.y * COLS + this.hero.x;
    if (this.corn.delete(key)) {
      this.score += 1;
      this.eaten += 1;
      this.api.play('tap', 1.3 + (this.eaten % 2) * 0.25);
    } else if (this.lamps.delete(key)) {
      this.light = Math.max(4, 8 - this.reel * 0.5) + (this.mode('golfa') ? 3 : 0);
      this.chain = 0;
      this.api.play('boost');
      for (const ghost of this.ghosts) if (ghost.state === 'chase') {
        ghost.state = 'scared';
        if (ghost.wait <= 0 && (ghost.dir[0] || ghost.dir[1])) {
          ghost.x = wrap(ghost.x + ghost.dir[0]);
          ghost.y += ghost.dir[1];
          ghost.t = 1 - ghost.t;
          ghost.dir = [-ghost.dir[0], -ghost.dir[1]];
        }
      }
    }
  }

  /** Cada fantasma tiene su manera: uno persigue, otro se adelanta, otro duda y otro vigila esquinas. */
  private think(ghost: Ghost, map: Map<number, number>) {
    if (ghost.state === 'eyes' && ghost.x === HOME[0] && ghost.y === HOME[1]) {
      ghost.state = 'chase';
      ghost.wait = 0.8;
      ghost.dir = [0, 0];
    }
    const options = Object.values(WAYS).filter(([dx, dy]) => open(ghost.x + dx, ghost.y + dy, true) && !(dy === 1 && MAZE[ghost.y + 1]?.[ghost.x] === '=' && ghost.state !== 'eyes'));
    const ahead = options.filter(([dx, dy]) => dx !== -ghost.dir[0] || dy !== -ghost.dir[1] || (!dx && !dy));
    const list = ahead.length > 0 ? ahead : options;
    const { hero } = this;
    const value = ([dx, dy]: Cell) => {
      const [x, y] = [wrap(ghost.x + dx), ghost.y + dy];
      const far = map.get(y * COLS + x) ?? 99;
      if (ghost.state === 'eyes') return Math.hypot(x - HOME[0], y - HOME[1]) + (MAZE[y]?.[x] === '=' ? -9 : 0) + this.rng() * 2;
      if (ghost.state === 'scared') return -far + this.rng() * 6;
      const rest = Math.sin(this.time * 0.45 + ghost.name * 1.7) < -0.72;
      if (rest) return Math.hypot(x - (ghost.name % 2 ? 15 : 1), y - (ghost.name > 1 ? 17 : 1));
      if (ghost.name === 1) return Math.hypot(x - hero.x - hero.dir[0] * 4, y - hero.y - hero.dir[1] * 4);
      if (ghost.name === 2) return far + this.rng() * 9;
      return far + this.rng() * (3 - Math.min(2.5, this.reel * 0.4));
    };
    ghost.dir = list.map((way) => ({ way, v: value(way) })).toSorted((a, b) => a.v - b.v)[0]?.way ?? [0, 0];
  }

  private near(ghost: Ghost) {
    const pos = (who: Walker) => [who.x + who.dir[0] * who.t, who.y + who.dir[1] * who.t] as const;
    const [[ax, ay], [bx, by]] = [pos(ghost), pos(this.hero)];
    return Math.hypot(ax - bx, ay - by) < 0.62;
  }

  private meet(ghost: Ghost) {
    const { x, y } = this.grid().at(ghost.x, ghost.y);
    if (ghost.state === 'eyes') return;
    if (ghost.state === 'scared') {
      this.chain += 1;
      const gain = 10 * 2 ** this.chain;
      this.score += gain;
      ghost.state = 'eyes';
      this.popups.add(x, y, `+${gain}`, RED, 32);
      this.api.play('coin', 0.8 + this.chain * 0.15);
      return;
    }
    this.lives -= 1;
    this.shake.add(16);
    this.api.play('hit', 0.6);
    this.particles.burst(x, y, { count: 24, color: [SILVER, '#fff', GREY], speed: 260, size: 8 });
    this.card = { text: this.lives > 0 ? '¡Buuu!' : 'Fin', t: 1.6 };
    if (this.lives > 0) {
      this.reset();
      this.pause = 1.6;
    } else this.end('Fin de la película', { score: this.score, delay: 1.4, stats: [{ label: 'Rollos', value: String(this.reel) }, { label: 'Palomitas', value: String(this.eaten) }] });
  }

  private grid() {
    return fitBoard(this.api.view, COLS, ROWS, { margin: 8, max: 46 });
  }

  override update(dt: number) {
    super.update(dt);
    this.card.t = damp(this.card.t, 0, 0.1, dt) - dt;
  }

  override hud() {
    return [...this.scoreHud(), { label: 'Rollo', value: String(this.reel) }, { label: 'Vidas', value: '●'.repeat(this.lives) || '–', hot: this.lives === 1 }];
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height }: View) {
    ctx.fillStyle = BLACK;
    ctx.fillRect(0, 0, width, height);
    // Tira de película a los lados
    for (const x of [14, width - 34]) if (width > 700) for (let y = -((this.time * 22) % 44); y < height; y += 44) roundRect(ctx, x, y, 20, 26, 4, DARK);
    const { cell, left, top, at: spot } = this.grid();
    ctx.save();
    // Temblor de proyector viejo
    if (!this.api.reducedMotion) ctx.translate(0, Math.sin(this.time * 31) * 0.6);
    this.shake.apply(ctx);
    ctx.fillStyle = this.light > 0 ? '#3a352c' : '#191713';
    ctx.fillRect(left, top, cell * COLS, cell * ROWS);
    MAZE.forEach((row, y) => [...row].forEach((tile, x) => {
      const { x: cx, y: cy } = spot(x, y);
      if (tile === '=') line(ctx, [[cx - cell / 2, cy], [cx + cell / 2, cy]], RED, 5);
      if (tile !== '#') return;
      const near = (dx: number, dy: number) => MAZE[y + dy]?.[x + dx] === '#';
      ctx.fillStyle = '#6d675a';
      const s = cell / 2;
      const pad = cell * 0.13;
      ctx.fillRect(cx - (near(-1, 0) ? s : s - pad), cy - (near(0, -1) ? s : s - pad), (near(-1, 0) ? s : s - pad) + (near(1, 0) ? s : s - pad) + 0.5, (near(0, -1) ? s : s - pad) + (near(0, 1) ? s : s - pad) + 0.5);
    }));
    // Luz de canto y ladrillo: da volumen a las paredes
    MAZE.forEach((row, y) => [...row].forEach((tile, x) => {
      if (tile !== '#') return;
      const { x: cx, y: cy } = spot(x, y);
      if (MAZE[y - 1]?.[x] !== '#') {
        ctx.fillStyle = '#b9b19c';
        ctx.fillRect(cx - cell / 2 + (MAZE[y]?.[x - 1] === '#' ? 0 : cell * 0.13), cy - cell * 0.37, cell * (1 - (MAZE[y]?.[x - 1] === '#' ? 0 : 0.13) - (MAZE[y]?.[x + 1] === '#' ? 0 : 0.13)) + 0.5, cell * 0.1);
      }
      if ((x + y) % 2) line(ctx, [[cx - cell * 0.18, cy + cell * 0.1], [cx + cell * 0.18, cy + cell * 0.1]], '#575146', 3);
    }));
    for (const key of this.corn) {
      const { x, y } = spot(key % COLS, Math.floor(key / COLS));
      const r = cell * 0.075;
      for (const [dx, dy] of [[-1, 0.3], [1, 0.3], [0, -0.9]] as const) circle(ctx, x + dx * r, y + dy * r, r * 1.15, SILVER);
    }
    for (const key of this.lamps) {
      const { x, y } = spot(key % COLS, Math.floor(key / COLS));
      circle(ctx, x, y, cell * (0.36 + Math.sin(this.time * 5) * 0.05), 'rgba(233,227,210,.25)');
      at(ctx, x, y, () => {
        poly(ctx, [[-14, -6], [2, -6], [8, -11], [8, 11], [2, 6], [-14, 6]], SILVER, BLACK, 3);
        poly(ctx, [[10, -9], [22, -15], [22, 15], [10, 9]], '#fff');
      }, -0.5, cell / 62);
    }
    const pos = (who: Walker) => spot(who.x + who.dir[0] * who.t, who.y + who.dir[1] * who.t);
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top, cell * COLS, cell * ROWS);
    ctx.clip();
    const me = pos(this.hero);
    if (!this.over) at(ctx, me.x, me.y, () => usher(ctx, this.time, this.hero.dir[0] !== 0 || this.hero.dir[1] !== 0, this.light > 0), 0, (cell / 52) * this.face, cell / 52);
    for (const ghost of this.ghosts) {
      const { x, y } = pos(ghost);
      const blink = this.light < 2 && Math.sin(this.time * 16) > 0;
      at(ctx, x, y + Math.sin(this.time * 4 + ghost.name) * 2, () => phantom(ctx, ghost, this.time, blink), 0, cell / 50);
    }
    if (this.mode('apagon') && !this.over) {
      // Solo alumbra la linterna; las lámparas encienden la sala un rato.
      const far = cell * (this.light > 0 ? 9 : 3.6);
      const dark = ctx.createRadialGradient(me.x, me.y, far * 0.45, me.x, me.y, far);
      dark.addColorStop(0, 'rgba(0,0,0,0)');
      dark.addColorStop(1, 'rgba(0,0,0,.96)');
      ctx.fillStyle = dark;
      ctx.fillRect(left, top, cell * COLS, cell * ROWS);
    }
    ctx.restore();
    this.particles.render(ctx);
    this.popups.render(ctx);
    ctx.restore();
    if (this.card.t > 0) {
      // Cartela de cine mudo
      const w = Math.min(400, width - 40);
      ctx.fillStyle = BLACK;
      ctx.fillRect(width / 2 - w / 2, height / 2 - 70, w, 140);
      ctx.strokeStyle = SILVER;
      ctx.lineWidth = 3;
      ctx.strokeRect(width / 2 - w / 2 + 8, height / 2 - 62, w - 16, 124);
      ctx.strokeRect(width / 2 - w / 2 + 14, height / 2 - 56, w - 28, 112);
      text(ctx, this.card.text, width / 2, height / 2, 54, SILVER);
    }
    // Grano y rayas del celuloide
    if (!this.api.reducedMotion) {
      const f = Math.floor(this.time * 12);
      for (let i = 0; i < 9; i++) circle(ctx, ((f * 97 + i * 311) % 997) / 997 * width, ((f * 53 + i * 211) % 991) / 991 * height, 1 + (i % 3), 'rgba(255,255,255,.22)');
      const x = ((Math.floor(f / 5) * 137) % 997) / 997 * width;
      line(ctx, [[x, 0], [x + 2, height]], 'rgba(255,255,255,.06)', 2);
    }
    const shade = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.45, width / 2, height / 2, Math.max(width, height) * 0.72);
    shade.addColorStop(0, 'rgba(0,0,0,0)');
    shade.addColorStop(1, 'rgba(0,0,0,.6)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);
  }
}

/** El acomodador, con gorro de botones y linterna. */
function usher(ctx: CanvasRenderingContext2D, time: number, moving: boolean, bright: boolean) {
  const step = moving ? Math.sin(time * 20) * 4 : 0;
  if (bright) {
    ctx.globalAlpha = 0.35;
    poly(ctx, [[14, 2], [74, -26], [74, 32]], '#fff');
    ctx.globalAlpha = 1;
  }
  for (const s of [-1, 1]) line(ctx, [[s * 5, 12], [s * 6 + step * s, 21]], SILVER, 6);
  ctx.beginPath();
  ctx.roundRect(-11, -1, 22, 17, 5);
  paint(ctx, RED, BLACK, 3);
  for (const y of [4, 10]) circle(ctx, 0, y, 1.8, SILVER);
  circle(ctx, 0, -9, 12, BLACK);
  circle(ctx, 0, -9, 10, '#fff');
  for (const x of [1, 7]) ellipse(ctx, x, -10, 1.7, 2.6, BLACK);
  line(ctx, [[2, -4], [6, -4]], BLACK, 2);
  ctx.beginPath();
  ctx.roundRect(-9, -24, 18, 9, 3);
  paint(ctx, RED, BLACK, 3);
  line(ctx, [[-8, -16], [8, -16]], SILVER, 2.5);
  roundRect(ctx, 9, 0, 9, 6, 2, SILVER);
}

function phantom(ctx: CanvasRenderingContext2D, { name, state, dir }: Ghost, time: number, blink: boolean) {
  if (state !== 'eyes') {
    const fill = state === 'scared' ? (blink ? SILVER : DARK) : ['#fff', '#cfc8b6', '#a39c8b', '#ded7c4'][name]!;
    ctx.beginPath();
    ctx.moveTo(-17, 20);
    ctx.lineTo(-17, -4);
    ctx.arc(0, -4, 17, Math.PI, TAU);
    ctx.lineTo(17, 20);
    for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(17 - i * 8.5 - 4.2, (i % 2 ? 24 : 12) + Math.sin(time * 9 + i) * 2, 17 - (i + 1) * 8.5, 20);
    ctx.closePath();
    paint(ctx, fill, state === 'scared' ? SILVER : BLACK, 3);
    // Cada uno con su sombrero, para reconocerlos sin color
    if (state === 'chase') {
      if (name === 0) {
        ctx.fillStyle = BLACK;
        ctx.fillRect(-9, -36, 18, 16);
        ctx.fillRect(-15, -22, 30, 4);
        line(ctx, [[-9, -25], [9, -25]], RED, 4);
      } else if (name === 1) for (const s of [-1, 1]) poly(ctx, [[0, -20], [s * 13, -28], [s * 13, -13]], RED, BLACK, 2.5);
      else if (name === 2) {
        circle(ctx, 6, -8, 8, BLACK);
        circle(ctx, 6, -8, 5.5, '#fff');
        line(ctx, [[10, -2], [13, 10]], BLACK, 2);
      } else {
        ctx.beginPath();
        ctx.arc(0, -17, 10, Math.PI, 0);
        paint(ctx, BLACK);
        line(ctx, [[-16, -17], [16, -17]], BLACK, 4);
      }
    }
  }
  if (state === 'scared') {
    const c = blink ? BLACK : SILVER;
    for (const s of [-1, 1]) circle(ctx, s * 6, -5, 2.6, c);
    line(ctx, [[-9, 7], [-5, 3], [0, 7], [5, 3], [9, 7]], c, 2.6);
    return;
  }
  const [dx, dy] = dir;
  for (const s of [-1, 1]) {
    ellipse(ctx, s * 6.5, -5, 5, 6.5, state === 'eyes' ? '#fff' : BLACK);
    circle(ctx, s * 6.5 + dx * 2, -5 + dy * 3, 2.3, state === 'eyes' ? BLACK : '#fff');
  }
  if (state === 'chase') ellipse(ctx, 0, 6, clamp(4 + Math.sin(time * 3 + name) * 2, 2, 6), 4, BLACK);
}
