import { createRng } from '@/game-kit/math';
import type { Rng } from '@/game-kit/math';
import { distances, key, MAZES, open, WAYS, wrap } from './maze';
import type { Cell } from './maze';

export interface Walker { x: number; y: number; dir: Cell; t: number }
export interface Ghost extends Walker { name: number; state: 'chase' | 'scared' | 'eyes'; wait: number }
export type CinemaEvent = { type: 'corn' | 'light' | 'dark' | 'scare' | 'snack' | 'caught' | 'reel' | 'over' | 'serve'; x: number; y: number; value?: number; name?: number };
const HOME: Cell = [8, 9];
export const SNACKS = ['hotdog', 'soda', 'glasses', 'candy'] as const;

/** Un laberinto por rollo, cuatro fantasmas con manías y una linterna. */
export class Cinema {
  hero: Walker = { x: 8, y: 13, dir: [0, 0], t: 0 };
  want: Cell | null = null;
  ghosts: Ghost[] = [];
  corn = new Set<number>();
  lamps = new Set<number>();
  snack: { x: number; y: number; kind: number; left: number } | null = null;
  reel = 1;
  lives: number;
  light = 0;
  chain = 0;
  pause = 1.8;
  score = 0;
  time = 0;
  over = false;
  readonly events: CinemaEvent[] = [];
  readonly counts = { corn: 0, scared: 0, reels: 0, snacks: 0, chain: 0, clean: 0, tickets: 0 };
  private total = 0;
  private served = 0;
  private caught = false;
  private readonly rng: Rng;
  private readonly up: { speed: number; light: number; snack: number; tip: number };

  constructor(seed: number, { speed = 0, light = 0, lives = 0, snack = 0, tip = 0 } = {}) {
    this.rng = createRng(seed);
    this.up = { speed, light, snack, tip };
    this.lives = 3 + lives;
    this.fill();
    this.reset();
  }

  get maze() { return MAZES[(this.reel - 1) % MAZES.length]!; }
  get shine() { return Math.max(4, 8 - this.reel * 0.5) + this.up.light * 0.6; }

  private emit(type: CinemaEvent['type'], x: number, y: number, more: Partial<CinemaEvent> = {}) {
    this.events.push({ type, x, y, ...more });
  }

  private fill() {
    this.corn.clear();
    this.lamps.clear();
    this.maze.forEach((row, y) => [...row].forEach((tile, x) => {
      if (tile === '.') this.corn.add(key(x, y));
      if (tile === 'o') this.lamps.add(key(x, y));
    }));
    this.total = this.corn.size;
    this.served = 0;
    this.snack = null;
  }

  private reset() {
    this.hero = { x: 8, y: 13, dir: [0, 0], t: 0 };
    this.want = null;
    this.light = 0;
    this.ghosts = Array.from({ length: Math.min(4, 1 + this.reel) }, (_, i) => ({ x: 8, y: i === 0 ? 7 : 9, dir: [0, 0] as Cell, t: 0, name: i, state: 'chase' as const, wait: i * 3.2 }));
  }

  step(dt: number) {
    if (this.over) return;
    this.time += dt;
    if (this.pause > 0) {
      this.pause -= dt;
      return;
    }
    if (this.light > 0) {
      this.light -= dt;
      if (this.light <= 0) {
        for (const ghost of this.ghosts) if (ghost.state === 'scared') ghost.state = 'chase';
        this.emit('dark', this.hero.x, this.hero.y);
      }
    }
    this.serve(dt);
    const { maze } = this;
    this.walk(this.hero, (5.6 + this.up.speed * 0.14) * dt, () => {
      const { hero, want } = this;
      if (want && open(maze, hero.x + want[0], hero.y + want[1])) hero.dir = want;
      else if (!open(maze, hero.x + hero.dir[0], hero.y + hero.dir[1])) hero.dir = [0, 0];
      this.eat();
    });
    // Dar media vuelta se puede en cualquier momento.
    const { hero, want } = this;
    if (want && want[0] === -hero.dir[0] && want[1] === -hero.dir[1] && (want[0] || want[1])) {
      this.flip(hero);
      hero.dir = want;
    }
    const map = distances(maze, [hero.x, hero.y]);
    for (const ghost of this.ghosts) {
      if (ghost.wait > 0) {
        ghost.wait -= dt;
        continue;
      }
      const speed = ghost.state === 'eyes' ? 11 : ghost.state === 'scared' ? 2.9 : Math.min(5.4, 3.5 + this.reel * 0.25 + ghost.name * 0.08);
      this.walk(ghost, speed * dt, () => this.think(ghost, map));
      if (this.near(ghost)) this.meet(ghost);
      if (this.over || this.pause > 0) return;
    }
    if (this.corn.size > 0) return;
    const value = 100 + this.reel * 25;
    this.score += value;
    this.counts.reels += 1;
    this.counts.tickets += 10 + this.reel * 3 + this.up.tip * 3;
    if (!this.caught) this.counts.clean += 1;
    this.caught = false;
    this.reel += 1;
    this.fill();
    this.reset();
    this.pause = 2.4;
    this.emit('reel', 8, 9, { value });
  }

  /** Dos aperitivos por rollo, al tercio y a los dos tercios de las palomitas. */
  private serve(dt: number) {
    if (this.snack) {
      this.snack.left -= dt;
      if (this.snack.left <= 0) this.snack = null;
      return;
    }
    if (this.served > 1 || this.corn.size > this.total * (this.served ? 0.33 : 0.66)) return;
    const map = distances(this.maze, [this.hero.x, this.hero.y]);
    const free = [...map].filter(([cell, far]) => far > 5 && !this.corn.has(cell) && !this.lamps.has(cell) && !['-', '='].includes(this.maze[Math.floor(cell / 17)]![cell % 17]!)).map(([cell]) => cell);
    const cell = free[Math.floor(this.rng() * free.length)];
    this.served += 1;
    if (cell === undefined) return;
    this.snack = { x: cell % 17, y: Math.floor(cell / 17), kind: (this.reel + this.served) % 4, left: 10 };
    this.emit('serve', this.snack.x, this.snack.y);
  }

  private flip(who: Walker) {
    who.x = wrap(who.x + who.dir[0]);
    who.y += who.dir[1];
    who.t = 1 - who.t;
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
    const { x, y } = this.hero;
    if (this.snack && this.snack.x === x && this.snack.y === y) {
      const value = 30 + this.reel * 10 + this.up.snack * 10;
      this.score += value;
      this.counts.snacks += 1;
      this.counts.tickets += 3;
      this.emit('snack', x, y, { value });
      this.snack = null;
    }
    if (this.corn.delete(key(x, y))) {
      this.score += 1;
      this.counts.corn += 1;
      if (this.counts.corn % 12 === 0) this.counts.tickets += 1;
      this.emit('corn', x, y);
    } else if (this.lamps.delete(key(x, y))) {
      this.light = this.shine;
      this.chain = 0;
      this.emit('light', x, y);
      for (const ghost of this.ghosts) if (ghost.state === 'chase') {
        ghost.state = 'scared';
        if (ghost.wait > 0 || (!ghost.dir[0] && !ghost.dir[1])) continue;
        this.flip(ghost);
        ghost.dir = [-ghost.dir[0], -ghost.dir[1]];
      }
    }
  }

  /** Cada fantasma tiene su manera: uno persigue, otro se adelanta, otro duda y otro vigila esquinas. */
  private think(ghost: Ghost, map: Map<number, number>) {
    const { maze, hero } = this;
    if (ghost.state === 'eyes' && ghost.x === HOME[0] && ghost.y === HOME[1]) {
      ghost.state = 'chase';
      ghost.wait = 0.8;
      ghost.dir = [0, 0];
    }
    const options = Object.values(WAYS).filter(([dx, dy]) => open(maze, ghost.x + dx, ghost.y + dy, true) && !(dy === 1 && maze[ghost.y + 1]?.[ghost.x] === '=' && ghost.state !== 'eyes'));
    const ahead = options.filter(([dx, dy]) => dx !== -ghost.dir[0] || dy !== -ghost.dir[1] || (!dx && !dy));
    const list = ahead.length > 0 ? ahead : options;
    const value = ([dx, dy]: Cell) => {
      const [x, y] = [wrap(ghost.x + dx), ghost.y + dy];
      const far = map.get(key(x, y)) ?? 99;
      if (ghost.state === 'eyes') return Math.hypot(x - HOME[0], y - HOME[1]) + (maze[y]?.[x] === '=' ? -9 : 0) + this.rng() * 2;
      if (ghost.state === 'scared') return -far + this.rng() * 6;
      if (Math.sin(this.time * 0.45 + ghost.name * 1.7) < -0.72) return Math.hypot(x - (ghost.name % 2 ? 15 : 1), y - (ghost.name > 1 ? 17 : 1));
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
    if (ghost.state === 'eyes') return;
    if (ghost.state === 'scared') {
      this.chain += 1;
      const value = 10 * 2 ** this.chain;
      this.score += value;
      this.counts.scared += 1;
      this.counts.chain = Math.max(this.counts.chain, this.chain);
      this.counts.tickets += 1;
      ghost.state = 'eyes';
      this.emit('scare', ghost.x, ghost.y, { value, name: ghost.name });
      return;
    }
    this.lives -= 1;
    this.caught = true;
    this.emit('caught', this.hero.x, this.hero.y, { name: ghost.name });
    if (this.lives > 0) {
      this.reset();
      this.pause = 1.7;
      return;
    }
    this.over = true;
    this.emit('over', this.hero.x, this.hero.y);
  }
}
