import { between, clamp, createRng, damp, distance, TAU } from '@/game-kit/math';
import type { Rng } from '@/game-kit/math';

export const HALF_WIDTH = 240;
const PALETTE = ['#1fa59a', '#f0693c', '#fbd28b', '#c9506b', '#5fa8c9', '#f79a3e'];

export interface Planet {
  baseX: number;
  x: number;
  y: number;
  body: number;
  /** Radio de captura; se orbita un poco más adentro. */
  ring: number;
  color: string;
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

export type OrbitEvent =
  | { type: 'launch' }
  | { type: 'capture'; planet: Planet; points: number; quick: boolean; skipped: number }
  | { type: 'dust'; x: number; y: number }
  | { type: 'lost'; reason: 'void' | 'collapse' };

export interface OrbitState {
  planets: Planet[];
  dust: Dust[];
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
/** Salir antes de este tiempo mantiene la racha. */
export const quickTime = (state: OrbitState) => ((TAU * state.radius) / orbitSpeed(state.jumps)) * 0.95;

export class OrbitSim {
  readonly state: OrbitState;
  readonly events: OrbitEvent[] = [];
  private readonly rng: Rng;

  /** `restless`: ningún planeta se está quieto. */
  constructor(seed: number, private readonly restless = false) {
    this.rng = createRng(seed);
    const first: Planet = {
      baseX: 0, x: 0, y: 0, body: 34, ring: 92, color: '#1fa59a', sway: 0, swaySpeed: 0, phase: 0, visited: true, life: 1,
    };
    this.state = {
      planets: [first], dust: [], current: 0, flying: false, lost: false,
      x: 0, y: 72, vx: 0, vy: 0, angle: Math.PI / 2, radius: 72, spin: 1,
      orbitTime: 0, flightTime: 0, jumps: 0, streak: 0, score: 0, time: 0,
    };
    this.extend();
  }

  /** Mantiene siempre varios planetas por delante. */
  private extend() {
    const { planets, dust, current } = this.state;
    while (planets.length < current + 7) {
      const n = planets.length;
      const last = planets[n - 1] as Planet;
      const hard = clamp(n / 45, 0, 1);
      const ring = between(this.rng, 88 - hard * 28, 100 - hard * 32);
      const sway = this.restless || (n > 9 && this.rng() < 0.2 + hard * 0.35) ? between(this.rng, 30, 80) : 0;
      const limit = HALF_WIDTH - ring - sway;
      let x = between(this.rng, -limit, limit);
      if (Math.abs(x - last.baseX) < 60) x = clamp(last.baseX + (last.baseX > 0 ? -1 : 1) * between(this.rng, 90, 190), -limit, limit);
      const y = last.y - (last.ring + ring + between(this.rng, 24, 50 + hard * 40));
      planets.push({
        baseX: x, x, y, ring, sway,
        body: ring * between(this.rng, 0.3, 0.42),
        color: PALETTE[n % PALETTE.length] as string,
        swaySpeed: between(this.rng, 0.7, 1.3), phase: this.rng() * TAU,
        visited: false, life: 1,
      });
      if (n > 1 && this.rng() < 0.6) dust.push({ x: (x + last.baseX) / 2, y: (y + last.y) / 2, taken: false });
    }
  }

  launch() {
    const s = this.state;
    if (s.flying || s.lost) return;
    const speed = orbitSpeed(s.jumps);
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
    if (s.jumps > 0) planet.life -= dt / orbitLife(s.jumps);
    if (planet.life <= 0) this.lose('collapse');
  }

  private fly(dt: number) {
    const s = this.state;
    s.flightTime += dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    for (const grain of s.dust) {
      if (!grain.taken && distance(s.x, s.y, grain.x, grain.y) < 30) {
        grain.taken = true;
        s.score += 1;
        this.events.push({ type: 'dust', x: grain.x, y: grain.y });
      }
    }
    for (let i = s.current + 1; i < s.planets.length; i++) {
      const planet = s.planets[i] as Planet;
      if (distance(s.x, s.y, planet.x, planet.y) < planet.ring) {
        this.capture(i, planet);
        return;
      }
    }
    const origin = s.planets[s.current] as Planet;
    if (Math.abs(s.x) > HALF_WIDTH + 130 || s.y > origin.y + 380 || s.flightTime > 2.6) this.lose('void');
  }

  private capture(index: number, planet: Planet) {
    const s = this.state;
    const quick = s.jumps > 0 && s.orbitTime < quickTime(s);
    const skipped = index - s.current - 1;
    s.streak = quick ? s.streak + 1 : 0;
    const points = 1 + Math.min(s.streak, 4) + skipped * 2;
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

  private lose(reason: 'void' | 'collapse') {
    this.state.lost = true;
    this.events.push({ type: 'lost', reason });
  }
}
