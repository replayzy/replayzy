import { between, clamp, createRng, damp, distance, TAU } from '@/game-kit/math';
import type { Rng } from '@/game-kit/math';

export const HALF_WIDTH = 240;
/** Planetas por zona del viaje. */
export const ZONE = 15;
/** rock: normal · lava: se apaga antes, da más · gas: gigante y fácil · star: te lanza más deprisa · moon: con una luna que estorba. */
export type PlanetKind = 'rock' | 'lava' | 'gas' | 'star' | 'moon';

export interface Planet {
  baseX: number;
  x: number;
  y: number;
  body: number;
  /** Radio de captura; se orbita un poco más adentro. */
  ring: number;
  kind: PlanetKind;
  /** Para que cada uno tenga su color y su cara. */
  look: number;
  sway: number;
  swaySpeed: number;
  phase: number;
  visited: boolean;
  /** 1 = recién llegado, 0 = colapsa. */
  life: number;
}

export interface Dust {
  x: number;
  y: number;
  taken: boolean;
}

export interface Gift { x: number; y: number; kind: 'shield' | 'clock'; taken: boolean }
export interface Rock { x: number; y: number; size: number; gone: boolean }

export type OrbitEvent =
  | { type: 'launch' }
  | { type: 'gift'; gift: Gift }
  | { type: 'saved'; reason: 'void' | 'rock' }
  | { type: 'capture'; planet: Planet; points: number; quick: boolean; skipped: number }
  | { type: 'dust'; x: number; y: number }
  | { type: 'lost'; reason: 'void' | 'collapse' | 'rock' };

export interface OrbitState {
  planets: Planet[];
  dust: Dust[];
  gifts: Gift[];
  rocks: Rock[];
  shield: number;
  /** Segundos que quedan de reloj parado. */
  clock: number;
  dusts: number;
  current: number;
  flying: boolean;
  lost: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  spin: 1 | -1;
  orbitTime: number;
  flightTime: number;
  jumps: number;
  streak: number;
  score: number;
  time: number;
}

export const orbitSpeed = (jumps: number) => Math.min(300 + jumps * 5, 480);
export const orbitLife = (jumps: number) => Math.max(2.4, 7 - jumps * 0.12);
/** Luna de un planeta, girando justo por fuera de su anillo. */
export const moonAt = (planet: Planet, time: number) => ({ x: planet.x + Math.cos(time * 1.5 + planet.phase) * (planet.ring + 16), y: planet.y + Math.sin(time * 1.5 + planet.phase) * (planet.ring + 16) });
/** Salir antes de este tiempo mantiene la racha. */
export const quickTime = (state: OrbitState) => ((TAU * state.radius) / orbitSpeed(state.jumps)) * 0.95;

export class OrbitSim {
  readonly state: OrbitState;
  readonly events: OrbitEvent[] = [];
  private readonly rng: Rng;
  private readonly perks: { shield: number; life: number; magnet: number };

  constructor(seed: number, perks = { shield: 0, life: 0, magnet: 0 }) {
    this.perks = perks;
    this.rng = createRng(seed);
    const first: Planet = {
      baseX: 0, x: 0, y: 0, body: 34, ring: 92, kind: 'rock', look: 0, sway: 0, swaySpeed: 0, phase: 0, visited: true, life: 1,
    };
    this.state = {
      planets: [first], dust: [], gifts: [], rocks: [], shield: perks.shield, clock: 0, dusts: 0, current: 0, flying: false, lost: false,
      x: 0, y: 72, vx: 0, vy: 0, angle: Math.PI / 2, radius: 72, spin: 1,
      orbitTime: 0, flightTime: 0, jumps: 0, streak: 0, score: 0, time: 0,
    };
    this.extend();
  }

  /** Mantiene siempre varios planetas por delante. */
  private extend() {
    const { planets, dust, gifts, rocks, current } = this.state;
    while (planets.length < current + 7) {
      const n = planets.length;
      const last = planets[n - 1] as Planet;
      const hard = clamp(n / 45, 0, 1);
      const roll = this.rng();
      const kind: PlanetKind = n < 4 ? 'rock' : roll < 0.16 ? 'gas' : n < 8 ? 'rock' : roll < 0.3 ? 'star' : n < 14 ? 'rock' : roll < 0.46 ? 'lava' : n > 22 && roll < 0.62 ? 'moon' : 'rock';
      const ring = between(this.rng, 88 - hard * 28, 100 - hard * 32) * (kind === 'gas' ? 1.14 : 1);
      const sway = n > 9 && this.rng() < 0.2 + hard * 0.35 ? between(this.rng, 30, 80) : 0;
      const limit = HALF_WIDTH - ring - sway;
      let x = between(this.rng, -limit, limit);
      if (Math.abs(x - last.baseX) < 60) x = clamp(last.baseX + (last.baseX > 0 ? -1 : 1) * between(this.rng, 90, 190), -limit, limit);
      const y = last.y - (last.ring + ring + between(this.rng, 24, 50 + hard * 40));
      planets.push({
        baseX: x, x, y, ring, sway,
        body: ring * between(this.rng, 0.3, 0.42),
        kind, look: Math.floor(this.rng() * 1000),
        swaySpeed: between(this.rng, 0.7, 1.3), phase: this.rng() * TAU,
        visited: false, life: 1,
      });
      const [mx, my] = [(x + last.baseX) / 2, (y + last.y) / 2];
      if (n % 9 === 7) gifts.push({ x: mx, y: my, kind: this.rng() < 0.55 ? 'shield' : 'clock', taken: false });
      else if (n > 1 && this.rng() < 0.7) for (const t of [-1, 0, 1]) dust.push({ x: mx + (x - last.baseX) * t * 0.12, y: my + (y - last.y) * t * 0.12, taken: false });
      // Asteroides a un lado del camino: estorban, pero nunca lo tapan.
      if (n > 11 && this.rng() < 0.18 + hard * 0.3) {
        const side = this.rng() < 0.5 ? -1 : 1;
        const long = Math.hypot(x - last.baseX, y - last.y);
        const off = between(this.rng, 86, 116);
        rocks.push({ x: mx - ((y - last.y) / long) * side * off, y: my + ((x - last.baseX) / long) * side * off, size: between(this.rng, 14, 21), gone: false });
      }
    }
  }

  launch() {
    const s = this.state;
    if (s.flying || s.lost) return;
    const speed = orbitSpeed(s.jumps) * (s.planets[s.current]!.kind === 'star' ? 1.3 : 1);
    s.vx = -Math.sin(s.angle) * s.spin * speed;
    s.vy = Math.cos(s.angle) * s.spin * speed;
    s.flying = true;
    s.flightTime = 0;
    this.events.push({ type: 'launch' });
  }

  update(dt: number) {
    const s = this.state;
    s.time += dt;
    for (const p of s.planets) if (p.sway) p.x = p.baseX + Math.sin(s.time * p.swaySpeed + p.phase) * p.sway;
    if (s.lost) return;
    if (s.flying) this.fly(dt);
    else this.orbit(dt);
  }

  private orbit(dt: number) {
    const s = this.state;
    const planet = s.planets[s.current] as Planet;
    s.orbitTime += dt;
    s.radius = damp(s.radius, planet.ring * 0.78, 8, dt);
    s.angle += (s.spin * orbitSpeed(s.jumps) * dt) / s.radius;
    s.x = planet.x + Math.cos(s.angle) * s.radius;
    s.y = planet.y + Math.sin(s.angle) * s.radius;
    // Sin prisa hasta el primer salto.
    s.clock = Math.max(0, s.clock - dt);
    if (s.jumps > 0 && s.clock <= 0) planet.life -= dt / (orbitLife(s.jumps) * (1 + this.perks.life * 0.1) * (planet.kind === 'lava' ? 0.6 : 1));
    if (planet.life <= 0) this.lose('collapse');
  }

  private fly(dt: number) {
    const s = this.state;
    s.flightTime += dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    for (const grain of s.dust) {
      if (!grain.taken && distance(s.x, s.y, grain.x, grain.y) < 30 + this.perks.magnet * 14) {
        grain.taken = true;
        s.score += 1;
        s.dusts += 1;
        this.events.push({ type: 'dust', x: grain.x, y: grain.y });
      }
    }
    for (const gift of s.gifts) {
      if (gift.taken || distance(s.x, s.y, gift.x, gift.y) > 42) continue;
      gift.taken = true;
      if (gift.kind === 'shield') s.shield = Math.min(3, s.shield + 1);
      else s.clock = 6;
      this.events.push({ type: 'gift', gift });
    }
    const crash = s.rocks.find((rock) => !rock.gone && distance(s.x, s.y, rock.x, rock.y) < rock.size + 9);
    if (crash) {
      crash.gone = true;
      this.fail('rock');
      return;
    }
    // Las lunas dan vueltas por fuera del anillo.
    for (const planet of s.planets) {
      if (planet.kind !== 'moon' || planet.visited) continue;
      const moon = moonAt(planet, s.time);
      if (distance(s.x, s.y, moon.x, moon.y) > 21) continue;
      this.fail('rock');
      return;
    }
    for (let i = s.current + 1; i < s.planets.length; i++) {
      const planet = s.planets[i] as Planet;
      if (distance(s.x, s.y, planet.x, planet.y) < planet.ring) {
        this.capture(i, planet);
        return;
      }
    }
    const origin = s.planets[s.current] as Planet;
    if (Math.abs(s.x) > HALF_WIDTH + 130 || s.y > origin.y + 380 || s.flightTime > 2.6) this.fail('void');
  }

  /** Con escudo, la estela te devuelve al planeta del que saliste. */
  private fail(reason: 'void' | 'rock') {
    const s = this.state;
    if (s.shield <= 0) {
      this.lose(reason);
      return;
    }
    s.shield -= 1;
    s.flying = false;
    s.orbitTime = 9;
    s.streak = 0;
    const planet = s.planets[s.current]!;
    planet.life = Math.max(planet.life, 0.8);
    this.events.push({ type: 'saved', reason });
  }

  private capture(index: number, planet: Planet) {
    const s = this.state;
    const quick = s.jumps > 0 && s.orbitTime < quickTime(s);
    const skipped = index - s.current - 1;
    s.streak = quick ? s.streak + 1 : 0;
    const points = 1 + Math.min(s.streak, 4) + skipped * 2 + (planet.kind === 'lava' ? 2 : 0);
    const dx = s.x - planet.x;
    const dy = s.y - planet.y;
    s.score += points;
    s.jumps += 1;
    s.spin = dx * s.vy - dy * s.vx >= 0 ? 1 : -1;
    s.angle = Math.atan2(dy, dx);
    s.radius = Math.hypot(dx, dy);
    s.current = index;
    s.flying = false;
    s.orbitTime = 0;
    planet.visited = true;
    this.extend();
    this.events.push({ type: 'capture', planet, points, quick, skipped });
  }

  private lose(reason: 'void' | 'collapse' | 'rock') {
    this.state.lost = true;
    this.events.push({ type: 'lost', reason });
  }
}
