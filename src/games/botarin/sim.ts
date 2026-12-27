import { between, clamp, createRng, lerp } from '@/game-kit/math';
import type { Rng } from '@/game-kit/math';

export const WORLD_WIDTH = 480;
export const RADIUS = 20;
export const MIN_LINE = 40;
export const MAX_LINE = 180;
const GRAVITY = 1000;
const LINE_LIFE = 6;
const MAX_LINES = 2;
const INK_GAP = 460;
export const STARS_FOR_BUBBLE = 8;

export interface Line {
  x1: number; y1: number; x2: number; y2: number;
  life: number;
}
export interface Star { x: number; y: number; taken: boolean }
export interface Urchin { x: number; y: number; baseX: number; r: number; sway: number; speed: number; phase: number }
export type GiftKind = 'rocket' | 'magnet' | 'eraser';
export interface Gift { x: number; y: number; kind: GiftKind }
export interface Cloud { x: number; y: number; width: number; squash: number }

export type BotarinEvent =
  | { type: 'bounce'; x: number; y: number; power: number }
  | { type: 'wall'; x: number; y: number }
  | { type: 'star'; x: number; y: number }
  | { type: 'bubble' }
  | { type: 'gift'; x: number; y: number; kind: GiftKind }
  | { type: 'patch'; x: number; y: number }
  | { type: 'page'; page: number }
  | { type: 'pop'; x: number; y: number }
  | { type: 'dead'; by: 'ink' | 'urchin' };

export interface BotarinState {
  x: number; y: number; vx: number; vy: number;
  lines: Line[];
  stars: Star[];
  urchins: Urchin[];
  clouds: Cloud[];
  gifts: Gift[];
  /** Segundos de cohete, de imán y de tirita recién puesta. */
  rocket: number;
  magnet: number;
  safe: number;
  patches: number;
  page: number;
  /** Altura máxima (la y crece hacia abajo). */
  peak: number;
  ink: number;
  starCount: number;
  bubble: number;
  bounces: number;
  dead: boolean;
  time: number;
}

/** Alturas, en metros, donde empieza cada cuaderno; después se repiten cada 500. */
export const PAGES = [0, 250, 600, 1000] as const;
export const pageAt = (meters: number) => (meters >= 1500 ? 4 + Math.floor((meters - 1500) / 500) : PAGES.findLastIndex((from) => meters >= from));
export const metersOf = (state: BotarinState) => Math.max(0, Math.floor(-state.peak / 10));

/** Cuanto más corta la línea, más fuerte el rebote: arriesgar tiene premio. */
export const linePower = (length: number) =>
  lerp(1020, 690, clamp((length - MIN_LINE) / (MAX_LINE - MIN_LINE), 0, 1));

export class BotarinSim {
  readonly state: BotarinState;
  readonly events: BotarinEvent[] = [];
  private readonly rng: Rng;
  private generated = -260;

  readonly counts = { bubbles: 0, gifts: 0, pops: 0 };
  private readonly up: { pen: number; bubble: number; gift: number };

  constructor(seed: number, { pen = 0, bubble = 0, gift = 0, patch = 0, start = 0 } = {}) {
    this.up = { pen, bubble, gift };
    this.rng = createRng(seed);
    this.state = {
      x: WORLD_WIDTH / 2, y: -40, vx: 60, vy: -820, lines: [], stars: [], urchins: [], clouds: [], gifts: [], rocket: start * 0.9, magnet: 0, safe: 0, patches: patch, page: 0,
      peak: 0, ink: 320, starCount: 0, bubble: 0, bounces: 0, dead: false, time: 0,
    };
    this.generate();
  }

  private generate() {
    const s = this.state;
    const { rng } = this;
    while (this.generated > s.peak - 1500) {
      const y = this.generated;
      const hard = clamp(-y / 9000, 0, 1);
      const count = 1 + Math.floor(rng() * 3);
      const x = between(rng, 70, WORLD_WIDTH - 70);
      for (let i = 0; i < count; i++) {
        s.stars.push({ x: clamp(x + (i - 1) * 42, 30, WORLD_WIDTH - 30), y: y - Math.abs(i - 1) * -18, taken: false });
      }
      if (y < -700 && rng() < 0.3 + hard * 0.5) {
        const urchinX = between(rng, 50, WORLD_WIDTH - 50);
        s.urchins.push({
          x: urchinX, baseX: urchinX, y: y - 110, r: between(rng, 20, 28),
          sway: rng() < hard ? between(rng, 40, 110) : 0, speed: between(rng, 0.8, 1.6), phase: rng() * 6,
        });
      }
      if (rng() < 0.45 - hard * 0.25) {
        s.clouds.push({ x: between(rng, 40, WORLD_WIDTH - 140), y: y - 50, width: between(rng, 80, 110), squash: 0 });
      }
      // Un objeto cada pocas filas, siempre lejos de los erizos.
      if (y < -500 && rng() < 0.1 + this.up.gift * 0.025) {
        s.gifts.push({ x: between(rng, 60, WORLD_WIDTH - 60), y: y - 65, kind: (['rocket', 'magnet', 'eraser'] as const)[Math.floor(rng() * 3)]! });
      }
      this.generated -= between(rng, 170, 230);
    }
    const floor = s.ink + 200;
    s.stars = s.stars.filter((item) => !item.taken && item.y < floor);
    s.urchins = s.urchins.filter((item) => item.y < floor);
    s.clouds = s.clouds.filter((item) => item.y < floor);
    s.gifts = s.gifts.filter((item) => item.y < floor);
  }

  /** Coloca una línea; la recorta al máximo e ignora las demasiado cortas. */
  addLine(x1: number, y1: number, x2: number, y2: number): boolean {
    const length = Math.hypot(x2 - x1, y2 - y1);
    if (length < MIN_LINE || this.state.dead) return false;
    const k = Math.min(1, MAX_LINE / length);
    this.state.lines.push({ x1, y1, x2: x1 + (x2 - x1) * k, y2: y1 + (y2 - y1) * k, life: LINE_LIFE });
    if (this.state.lines.length > MAX_LINES) this.state.lines.shift();
    return true;
  }

  update(dt: number) {
    const s = this.state;
    s.time += dt;
    for (const urchin of s.urchins) urchin.x = clamp(urchin.baseX + Math.sin(s.time * urchin.speed + urchin.phase) * urchin.sway, 30, WORLD_WIDTH - 30);
    for (const cloud of s.clouds) cloud.squash = Math.max(0, cloud.squash - dt * 4);
    if (s.dead) return;

    s.magnet = Math.max(0, s.magnet - dt);
    s.safe = Math.max(0, s.safe - dt);
    if (s.rocket > 0) {
      s.rocket -= dt;
      s.vy = -1350;
      s.vx = (WORLD_WIDTH / 2 + Math.sin(s.time * 3) * 130 - s.x) * 3;
    } else if (s.bubble > 0) {
      s.bubble -= dt;
      s.vy = -780;
      s.vx *= 1 - 2 * dt;
    } else {
      s.vy = Math.min(s.vy + GRAVITY * dt, 900);
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    this.hitWalls();
    if (s.bubble <= 0 && s.rocket <= 0) {
      this.hitLines();
      this.hitClouds();
    }
    for (const line of s.lines) line.life -= dt;
    s.lines = s.lines.filter((line) => line.life > 0);
    this.collect();

    s.peak = Math.min(s.peak, s.y);
    const page = pageAt(metersOf(s));
    if (page > s.page) {
      s.page = page;
      this.events.push({ type: 'page', page });
    }
    const speed = clamp(24 + metersOf(s) * 0.075, 24, 105);
    s.ink = Math.min(s.ink - speed * dt, s.peak + INK_GAP);
    this.hitDangers();
    this.generate();
  }

  private hitWalls() {
    const s = this.state;
    if (s.x < RADIUS || s.x > WORLD_WIDTH - RADIUS) {
      s.vx = Math.abs(s.vx) * (s.x < RADIUS ? 0.9 : -0.9);
      s.x = clamp(s.x, RADIUS, WORLD_WIDTH - RADIUS);
      this.events.push({ type: 'wall', x: s.x, y: s.y });
    }
  }

  private hitLines() {
    const s = this.state;
    for (const line of s.lines) {
      const dx = line.x2 - line.x1;
      const dy = line.y2 - line.y1;
      const length = Math.hypot(dx, dy);
      // Normal hacia arriba: desde abajo se atraviesa.
      let nx = dy / length;
      let ny = -dx / length;
      if (ny > 0 || (ny === 0 && nx * s.vx > 0)) {
        nx = -nx;
        ny = -ny;
      }
      const approach = s.vx * nx + s.vy * ny;
      if (approach >= 0) continue;
      const t = clamp(((s.x - line.x1) * dx + (s.y - line.y1) * dy) / (length * length), 0, 1);
      const px = line.x1 + dx * t;
      const py = line.y1 + dy * t;
      if (Math.hypot(s.x - px, s.y - py) > RADIUS + 4) continue;
      const power = linePower(length) * (1 + this.up.pen * 0.03);
      const tangent = ((s.vx * dx + s.vy * dy) / length) * 0.7;
      s.vx = clamp((dx / length) * tangent + nx * power, -620, 620);
      s.vy = (dy / length) * tangent + ny * power;
      line.life = 0;
      s.bounces += 1;
      this.events.push({ type: 'bounce', x: px, y: py, power });
      return;
    }
  }

  private hitClouds() {
    const s = this.state;
    if (s.vy <= 0) return;
    for (const cloud of s.clouds) {
      const inside = s.x > cloud.x - 8 && s.x < cloud.x + cloud.width + 8;
      if (inside && Math.abs(s.y + RADIUS - cloud.y) < 14) {
        s.vy = -720;
        cloud.squash = 1;
        this.events.push({ type: 'bounce', x: s.x, y: cloud.y, power: 720 });
        return;
      }
    }
  }

  private collect() {
    const s = this.state;
    for (const gift of s.gifts) {
      if (Math.hypot(gift.x - s.x, gift.y - s.y) > RADIUS + 26) continue;
      this.counts.gifts += 1;
      this.events.push({ type: 'gift', ...gift });
      if (gift.kind === 'rocket') s.rocket = 1.3;
      else if (gift.kind === 'magnet') s.magnet = 9;
      else for (const urchin of s.urchins) if (urchin.y > s.y - 900) this.pop(urchin);
      s.gifts = s.gifts.filter((item) => item !== gift);
    }
    for (const star of s.stars) {
      if (s.magnet > 0 && Math.hypot(star.x - s.x, star.y - s.y) < 210) {
        star.x += (s.x - star.x) * 0.09;
        star.y += (s.y - star.y) * 0.09;
      }
      if (star.taken || Math.hypot(star.x - s.x, star.y - s.y) > RADIUS + 20) continue;
      star.taken = true;
      s.starCount += 1;
      this.events.push({ type: 'star', x: star.x, y: star.y });
      if (s.starCount % STARS_FOR_BUBBLE === 0) {
        s.bubble = 1.3 + this.up.bubble * 0.15;
        this.counts.bubbles += 1;
        this.events.push({ type: 'bubble' });
      }
    }
  }

  private pop(urchin: Urchin) {
    const s = this.state;
    s.urchins = s.urchins.filter((item) => item !== urchin);
    this.counts.pops += 1;
    this.events.push({ type: 'pop', x: urchin.x, y: urchin.y });
  }

  private hitDangers() {
    const s = this.state;
    if (s.y + RADIUS * 0.6 > s.ink) {
      s.dead = true;
      this.events.push({ type: 'dead', by: 'ink' });
      return;
    }
    const hit = s.urchins.find((item) => Math.hypot(item.x - s.x, item.y - s.y) < item.r + RADIUS - 5);
    if (!hit || s.safe > 0) return;
    if (s.bubble > 0 || s.rocket > 0) this.pop(hit);
    else if (s.patches > 0) {
      s.patches -= 1;
      s.safe = 1.5;
      s.vy = -700;
      this.events.push({ type: 'patch', x: s.x, y: s.y });
    } else {
      s.dead = true;
      this.events.push({ type: 'dead', by: 'urchin' });
    }
  }
}
