import { angleDelta, between, clamp, damp } from '@/game-kit';
import type { Rng } from '@/game-kit';
import { BLOCK, blocked, buildingAt, canyonAt, floorAt, groundAt, landOf } from './land';
import type { Land } from './land';
import type { FoeKind, Line, Mission } from './levels';

export interface Flyer { x: number; y: number; z: number; yaw: number; pitch: number; roll: number; speed: number }
export interface Foe extends Flyer {
  id: string; kind: FoeKind; hp: number; full: number; air: boolean; size: number;
  mode: 'hunt' | 'break'; clock: number; way: Dir; gun: number; lock: number; reload: number; turn: number; lane: readonly [number, number]; hit: number; boss: boolean; phase: number;
}
export interface Bullet { x: number; y: number; z: number; dx: number; dy: number; dz: number; life: number; mine: boolean; hurt: number; friend: boolean }
export interface Rocket extends Dir { px: number; py: number; pz: number; speed: number; life: number; mine: boolean; target: Foe | null; lost: boolean; id: number }
export interface Dir { x: number; y: number; z: number }
export type BattleEvent =
  | { type: 'say'; line: Line } | { type: 'wave'; n: number }
  | { type: 'down'; foe: Foe; by: 'gun' | 'missile' | 'friend' } | { type: 'hit'; foe: Foe; at: Dir; big: boolean }
  | { type: 'hurt'; at: Dir; big: boolean } | { type: 'splash'; at: Dir; water: boolean }
  | { type: 'fire' } | { type: 'launch'; mine: boolean } | { type: 'empty' } | { type: 'flare' } | { type: 'dodged' } | { type: 'locked' }
  | { type: 'scrape' } | { type: 'end'; how: 'won' | 'shot' | 'crash' | 'leak' };

export const ZONE_RADIUS = 8800;
const CRUISE = 175;
const FOES: Record<FoeKind, { hp: number; size: number; air: boolean; speed: number; turn: number }> = {
  dron: { hp: 34, size: 11, air: true, speed: 92, turn: 0.5 },
  grajo: { hp: 72, size: 11, air: true, speed: 168, turn: 0.5 },
  as: { hp: 150, size: 11, air: true, speed: 184, turn: 0.64 },
  buitre: { hp: 240, size: 20, air: true, speed: 94, turn: 0.2 },
  radar: { hp: 120, size: 17, air: false, speed: 0, turn: 0 },
  aa: { hp: 56, size: 12, air: false, speed: 0, turn: 0 },
  sam: { hp: 84, size: 13, air: false, speed: 0, turn: 0 },
  barco: { hp: 245, size: 34, air: false, speed: 0, turn: 0 },
};
export const forward = ({ yaw, pitch }: { yaw: number; pitch: number }): Dir => ({ x: -Math.sin(yaw) * Math.cos(pitch), y: Math.sin(pitch), z: -Math.cos(yaw) * Math.cos(pitch) });
const gap = (a: Dir, b: Dir) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const toward = (from: Dir, to: Dir): Dir => {
  const d = gap(from, to) || 1;
  return { x: (to.x - from.x) / d, y: (to.y - from.y) / d, z: (to.z - from.z) / d };
};
const between3 = (a: Dir, b: Dir) => Math.acos(clamp(a.x * b.x + a.y * b.y + a.z * b.z, -1, 1));

export interface Kit { engine: number; wings: number; gun: number; missiles: number; armor: number }

/** La batalla sin dibujo: vuelo, armas, enemigos y misión. */
export class Battle {
  readonly land: Land;
  readonly me: Flyer & { hull: number; boost: number; missiles: number; reload: number; flares: number; cool: number; evade: number; side: number; heat: number };
  readonly input = { x: 0, y: 0, fire: false, boost: false, brake: false };
  foes: Foe[] = [];
  bullets: Bullet[] = [];
  rockets: Rocket[] = [];
  friend: (Flyer & { clock: number; gun: number; target: Foe | null }) | null = null;
  events: BattleEvent[] = [];
  target: Foe | null = null;
  lock = 0;
  time = 0;
  wave = -1;
  over: 'won' | 'shot' | 'crash' | 'leak' | null = null;
  /** Avisos de cabina. */
  readonly alarm = { ground: false, locked: false, missile: false, outside: false, seen: 0 };
  readonly counts = { kills: 0, gunKills: 0, aces: 0, sites: 0, dodged: 0, low: 0, streets: 0 };
  readonly missileMax = 4;
  private vx = 0;
  private vy = 0;
  private serial = 0;
  private rest = 1.4;

  constructor(private readonly rng: Rng, readonly mission: Mission, private readonly kit: Kit = { engine: 0, wings: 0, gun: 0, missiles: 0, armor: 0 }) {
    this.land = landOf(mission.zone);
    const [x, z, up, bearing] = mission.start;
    const sx = mission.zone === 'canon' && mission.ceiling ? canyonAt(z) : x;
    // En el cañón se sale mirando a lo largo de la garganta, no a la pared.
    const yaw = sx === x ? (-bearing * Math.PI) / 180 : Math.atan2(canyonAt(z + 200) - canyonAt(z - 200), 400);
    this.me = { x: sx, y: floorAt(this.land, sx, z) + up, z, yaw, pitch: 0, roll: 0, speed: CRUISE, hull: 100, boost: 1, missiles: 4, reload: 0, flares: 3, cool: 0, evade: 0, side: 1, heat: 0 };
    if (mission.wingman) this.friend = { ...this.me, x: sx + 46, y: this.me.y + 8, z: z + 34, clock: 0, gun: 0, target: null };
    this.events.push({ type: 'say', line: mission.open });
  }

  get altitude() {
    return this.me.y - floorAt(this.land, this.me.x, this.me.z);
  }
  get left() {
    return this.foes.length;
  }

  private spawn(n: number) {
    const { rng, me, land, mission } = this;
    const wave = mission.waves[n]!;
    this.wave = n;
    if (n) {
      this.events.push({ type: 'wave', n });
      // Un respiro entre oleadas.
      me.hull = Math.min(100, me.hull + 20);
    }
    if (wave.line) this.events.push({ type: 'say', line: wave.line });
    for (const { kind, count, at } of wave.foes) for (let i = 0; i < count; i++) {
      const recipe = FOES[kind];
      let [x, z] = [0, 0];
      if (at) {
        [x, z] = at[i % at.length]!;
        if (mission.ceiling && !recipe.air) x = canyonAt(z) + (kind === 'aa' ? (i % 2 ? 46 : -46) : 0);
        if (kind === 'sam') [x, z] = this.flat(x, z);
      } else if (kind === 'barco') [x, z] = this.harbor(i);
      else {
        const spread = (i - (count - 1) / 2) * 230;
        // Entran por delante, pero siempre dentro de la zona.
        const away = Math.hypot(me.x, me.z) > 3500 ? Math.atan2(me.x, me.z) : me.yaw;
        const reach = 2700 + between(rng, 0, 500);
        x = me.x - Math.sin(away) * reach + Math.cos(away) * spread;
        z = me.z - Math.cos(away) * reach - Math.sin(away) * spread;
      }
      const low = kind === 'dron' && mission.zone === 'ciudad';
      if (low) [x, z] = [Math.round(x / BLOCK) * BLOCK, Math.round(z / BLOCK) * BLOCK];
      const floor = floorAt(land, x, z);
      const y = !recipe.air ? groundAt(land, x, z) : low ? floor + between(rng, 60, 130) : Math.max(floor + (kind === 'buitre' ? 620 : 330), Math.min(me.y + between(rng, -60, 160), floor + 1500));
      const hp = recipe.hp * (kind === 'as' ? 0.8 + mission.skill * 0.55 : 1);
      this.foes.push({
        id: `${kind}${this.serial++}`, kind, hp, full: hp, air: recipe.air, size: recipe.size, x, y: kind === 'barco' ? 0 : y, z, yaw: Math.atan2(-(me.x - x), -(me.z - z)), pitch: 0, roll: 0,
        speed: recipe.speed, mode: 'hunt', clock: between(rng, 2, 6), way: { x: 0, y: 0, z: -1 }, gun: 0, lock: 0, reload: between(rng, 9, 17), turn: recipe.turn * (1 + mission.skill * 0.35), lane: rng() < 0.5 ? [1, 0] : [0, 1], hit: 0,
        boss: kind === 'as', phase: rng() * 9,
      });
      const foe = this.foes.at(-1)!;
      if (kind === 'buitre' && mission.guard) foe.yaw = Math.atan2(-(mission.guard[0] - x), -(mission.guard[1] - z));
      if (kind === 'barco') foe.yaw = rng() * 6;
    }
  }
  /** Sitio llano cerca de un punto. */
  private flat(x: number, z: number): [number, number] {
    let best: [number, number, number] = [x, z, 1e9];
    for (let i = 0; i < 160; i++) {
      const [a, r] = [i * 2.4, Math.sqrt(i) * 45];
      const [px, pz] = [x + Math.cos(a) * r, z + Math.sin(a) * r];
      const h = groundAt(this.land, px, pz);
      const rough = Math.max(...[[14, 0], [-14, 0], [0, 14], [0, -14]].map(([dx, dz]) => Math.abs(groundAt(this.land, px + dx!, pz + dz!) - h))) + i * 0.02 - h * 0.012;
      if (rough < best[2]) best = [px, pz, rough];
    }
    return [best[0], best[1]];
  }
  /** Agua abierta para fondear, lejos de los demás barcos. */
  private harbor(n: number): [number, number] {
    const ships = this.foes.filter(({ kind }) => kind === 'barco');
    for (let i = 0; i < 900; i++) {
      const [a, r] = [i * 2.39996 + n * 1.7, 700 + Math.sqrt(i) * 190];
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
      const open = Array.from({ length: 12 }, (_, k) => groundAt(this.land, x + Math.cos(k * 0.524) * (k % 2 ? 110 : 60), z + Math.sin(k * 0.524) * (k % 2 ? 110 : 60))).every((h) => h < -9);
      if (open && ships.every((ship) => Math.hypot(ship.x - x, ship.z - z) > 900)) return [x, z];
    }
    return [n * 900, 0];
  }

  /** Misil al objetivo fijado. */
  launch() {
    const { me } = this;
    if (this.over) return;
    if (me.missiles < 1 || !this.target || this.lock < 1 || me.cool > 0) {
      this.events.push({ type: 'empty' });
      return;
    }
    me.missiles -= 1;
    me.cool = 0.35;
    me.side *= -1;
    const f = forward(me);
    this.rockets.push({ px: me.x + Math.cos(me.yaw) * 3 * me.side, py: me.y - 1.2, pz: me.z - Math.sin(me.yaw) * 3 * me.side, x: f.x, y: f.y, z: f.z, speed: me.speed + 60, life: 7.5, mine: true, target: this.target, lost: false, id: this.serial++ });
    this.events.push({ type: 'launch', mine: true });
  }
  /** Tonel con bengalas: los misiles que vienen pierden el rastro. */
  dodge() {
    const { me } = this;
    if (this.over || me.evade > 0 || me.flares < 1) return;
    me.flares -= 1;
    me.evade = 1;
    me.side = this.input.x < 0 ? -1 : 1;
    this.events.push({ type: 'flare' });
    for (const rocket of this.rockets) {
      if (rocket.mine || rocket.lost || gap({ x: rocket.px, y: rocket.py, z: rocket.pz }, me) > 1500) continue;
      rocket.lost = true;
      rocket.life = Math.min(rocket.life, 2.2);
      this.counts.dodged += 1;
      this.events.push({ type: 'dodged' });
    }
  }

  step(dt: number) {
    this.time += dt;
    this.fly(dt);
    if (!this.over) {
      this.rest -= dt;
      if (this.foes.length === 0 && this.rest <= 0) {
        if (this.wave + 1 < this.mission.waves.length) {
          this.spawn(this.wave + 1);
          this.rest = 2;
        } else this.end('won');
      } else if (this.foes.length) this.rest = 2;
    }
    for (const foe of this.foes) this.think(foe, dt);
    if (this.friend) this.escort(dt);
    this.aim(dt);
    this.shoot(dt);
    this.chase(dt);
  }
  private end(how: NonNullable<Battle['over']>) {
    if (this.over) return;
    this.over = how;
    if (how === 'won') this.events.push({ type: 'say', line: this.mission.close });
    this.events.push({ type: 'end', how });
  }

  private fly(dt: number) {
    const { me, input, land, kit, alarm } = this;
    const crashed = this.over === 'shot' || this.over === 'crash';
    if (crashed) return;
    const [ix, iy] = this.over ? [0, 0.12] : [clamp(input.x, -1, 1), clamp(input.y, -1, 1)];
    const boosting = input.boost && me.boost > 0.02 && !this.over;
    me.boost = clamp(me.boost + (boosting ? -dt / (5 + kit.engine * 0.6) : dt / 8), 0, 1);
    me.heat = damp(me.heat, boosting ? 1 : 0, 5, dt);
    const pace = boosting ? 292 + kit.engine * 9 : input.brake ? 108 : CRUISE + kit.engine * 4;
    me.speed = damp(me.speed, pace - me.pitch * 24, boosting ? 1.6 : 1.1, dt);
    const agile = (0.92 + kit.wings * 0.055) * (input.brake ? 1.28 : boosting ? 0.84 : 1);
    this.vx = damp(this.vx, ix * agile, 5, dt);
    this.vy = damp(this.vy, iy * agile * 0.86, 5, dt);
    me.yaw -= this.vx * dt;
    me.pitch += this.vy * dt;
    // Sin tocar nada, el morro vuelve despacio al horizonte.
    if (Math.abs(iy) < 0.06) me.pitch = damp(me.pitch, 0, 0.45, dt);
    const f0 = forward(me);

    // El ordenador de a bordo tira del morro si vas a dar contra el suelo y no estás picando a propósito.
    const soon = (t: number) => me.y + f0.y * me.speed * t - floorAt(land, me.x + f0.x * me.speed * t, me.z + f0.z * me.speed * t);
    alarm.ground = soon(1.9) < 16 || soon(1.1) < 14 || buildingAt(land, me.x + f0.x * me.speed * 1.3, me.y + f0.y * me.speed * 1.3, me.z + f0.z * me.speed * 1.3, 4) !== null;
    if (iy > -0.25 && Math.min(soon(0.7), soon(1.2), boosting ? soon(1.8) : Infinity) < 24) me.pitch += 1.15 * dt;
    me.pitch = clamp(me.pitch, -1.15, 1.15);
    // Fuera de la zona, el avión da la vuelta solo.
    const out = Math.hypot(me.x, me.z);
    alarm.outside = out > ZONE_RADIUS;
    if (out > ZONE_RADIUS + 700) me.yaw += clamp(angleDelta(me.yaw, Math.atan2(me.x, me.z)), -1.4 * dt, 1.4 * dt);
    if (me.y > 4200) me.pitch = damp(me.pitch, -0.3, 1.5, dt);

    me.evade = Math.max(0, me.evade - dt / 0.95);
    const slip = Math.sin(me.evade * Math.PI) * 62 * me.side * (me.evade > 0 ? 1 : 0);
    me.roll = damp(me.roll, clamp(-this.vx * 1.45, -1.35, 1.35), 5.5, dt);
    const f = forward(me);
    me.x += (f.x * me.speed + Math.cos(me.yaw) * slip) * dt;
    me.y += f.y * me.speed * dt;
    me.z += (f.z * me.speed - Math.sin(me.yaw) * slip) * dt;
    me.cool -= dt;
    if (me.missiles < this.missileMax) {
      me.reload += dt / (6.5 - kit.missiles * 0.65);
      if (me.reload >= 1) {
        me.missiles += 1;
        me.reload = 0;
      }
    }
    me.flares = Math.min(3, me.flares + dt / 11);
    if (this.over) return;

    const high = me.y - floorAt(land, me.x, me.z);
    if (high < 70) this.counts.low += dt;
    if (land.zone === 'ciudad' && me.y < 230 && buildingAt(land, me.x, 12, me.z, 70)) this.counts.streets += dt;
    const wall = buildingAt(land, me.x, me.y, me.z, 2.4, 6);
    if (high < 2.5 || wall) {
      // Un roce se aguanta; un golpe de frente, no.
      const steep = wall ? 1 : me.pitch < -0.3 ? 1 : 0;
      if (steep || me.hull <= 30) {
        me.hull = 0;
        this.end('crash');
        return;
      }
      me.y += 6;
      me.pitch = Math.max(me.pitch, 0.32);
      this.vy = 0.3;
      this.events.push({ type: 'scrape' });
      this.harm(28, me, true);
    }
    const { ceiling } = this.mission;
    if (ceiling && this.foes.some(({ kind }) => kind === 'radar')) {
      alarm.seen = high > ceiling ? alarm.seen + dt : Math.max(0, alarm.seen - dt * 2);
      if (alarm.seen > 3.2) {
        alarm.seen = 0;
        const from = this.foes.reduce((a, b) => (gap(b, me) < gap(a, me) ? b : a));
        this.fireAt(from);
      }
    } else alarm.seen = 0;
  }

  private harm(amount: number, at: Dir, big: boolean) {
    const { me } = this;
    if (this.over) return;
    me.hull -= amount / (1 + this.kit.armor * 0.12);
    this.events.push({ type: 'hurt', at: { x: at.x, y: at.y, z: at.z }, big });
    if (me.hull > 0) return;
    me.hull = 0;
    this.end('shot');
  }

  /** Gira hacia una dirección sin pasar de lo que da el avión. */
  private steer(who: Flyer, way: Dir, rate: number, dt: number) {
    const turn = angleDelta(who.yaw, Math.atan2(-way.x, -way.z));
    const climb = Math.asin(clamp(way.y, -0.95, 0.95)) - who.pitch;
    const yaw = clamp(turn * 1.8, -rate, rate);
    who.yaw += yaw * dt;
    who.pitch += clamp(climb * 1.8, -rate * 0.9, rate * 0.9) * dt;
    who.roll = damp(who.roll, clamp(yaw * 2.1, -1.35, 1.35), 3.5, dt);
  }
  private advance(who: Flyer, dt: number) {
    const f = forward(who);
    who.x += f.x * who.speed * dt;
    who.y += f.y * who.speed * dt;
    who.z += f.z * who.speed * dt;
  }
  /** Corrige el rumbo para no dar contra el suelo ni salir de la zona. */
  private safe(who: Flyer, way: Dir, margin: number): Dir {
    const f = forward(who);
    let low = who.y - floorAt(this.land, who.x, who.z);
    for (const t of [1.2, 2.6, 4.2]) low = Math.min(low, who.y + f.y * who.speed * t * 0.6 - floorAt(this.land, who.x + f.x * who.speed * t, who.z + f.z * who.speed * t));
    if (this.land.zone === 'ciudad' && who.y < 420) for (const t of [0.8, 1.8]) if (buildingAt(this.land, who.x + f.x * who.speed * t, who.y + f.y * who.speed * t, who.z + f.z * who.speed * t, 22)) low = Math.min(low, 0);
    if (low < margin) return { x: way.x * 0.6, y: clamp(0.45 + (margin - low) / 260, 0.45, 0.92), z: way.z * 0.6 };
    if (Math.hypot(who.x, who.z) > ZONE_RADIUS) return { ...toward(who, { x: 0, y: who.y, z: 0 }), y: 0 };
    if (who.y > 3300) return { ...way, y: -0.25 };
    return way;
  }

  private think(foe: Foe, dt: number) {
    const { me, rng, mission, land } = this;
    foe.clock -= dt;
    foe.hit = Math.max(0, foe.hit - dt * 5);
    foe.reload -= dt;
    foe.gun -= dt;
    const dist = gap(foe, me);
    const see = toward(foe, me);
    if (foe.air) {
      if (foe.kind === 'dron') this.patrol(foe, dt);
      else if (foe.kind === 'buitre') {
        const goal = mission.guard ? { x: mission.guard[0], y: floorAt(land, mission.guard[0], mission.guard[1]) + 560, z: mission.guard[1] } : { x: Math.cos(this.time * 0.02) * 3000, y: foe.y, z: Math.sin(this.time * 0.02) * 3000 };
        this.steer(foe, this.safe(foe, toward(foe, goal), 260), foe.turn, dt);
        this.advance(foe, dt);
        if (mission.guard && Math.hypot(foe.x - goal.x, foe.z - goal.z) < 420) this.end('leak');
      } else {
        const f = forward(foe);
        const tailed = dist < 1300 && between3(forward(me), toward(me, foe)) < 0.35;
        if (foe.clock <= 0) {
          const away = foe.mode === 'hunt' && (tailed || dist < 420 || rng() < 0.3);
          foe.mode = away ? 'break' : 'hunt';
          foe.clock = away ? between(rng, 1.6, 3.4) : between(rng, 5, 10);
          const a = foe.yaw + between(rng, 0.7, 2) * (rng() < 0.5 ? -1 : 1);
          foe.way = { x: -Math.sin(a), y: between(rng, -0.35, 0.5), z: -Math.cos(a) };
        }
        if (dist < 230 && foe.mode === 'hunt') foe.clock = 0;
        const lead = { x: me.x + forward(me).x * me.speed * dist * 0.0008, y: me.y, z: me.z + forward(me).z * me.speed * dist * 0.0008 };
        const way = foe.mode === 'break' ? foe.way : toward(foe, lead);
        this.steer(foe, this.safe(foe, way, 130), foe.turn * (foe.mode === 'break' ? 1.15 : 1), dt);
        const pace = FOES[foe.kind].speed;
        foe.speed = damp(foe.speed, dist > 1800 && foe.mode === 'hunt' ? pace * 1.35 : foe.mode === 'break' ? pace * 1.1 : pace, 0.8, dt);
        this.advance(foe, dt);
        foe.y = Math.max(foe.y, floorAt(land, foe.x, foe.z) + 25);
        const off = between3(f, see);
        if (this.over) return;
        if (off < 0.09 && dist < 760 && foe.gun <= 0 && this.burst(foe) && this.turns(foe, dist)) {
          this.tracer(foe, 0.02 - mission.skill * 0.006, 1.7 + mission.skill * 0.8);
          foe.gun = 0.13;
        }
        this.seek(foe, off < 0.5 && dist > 500 && dist < 2600, dt);
      }
      if (foe.kind === 'buitre' && dist < 620 && foe.gun <= 0 && this.burst(foe) && !this.over) {
        this.tracer(foe, 0.03, 1.6);
        foe.gun = 0.28;
      }
      return;
    }
    if (this.over || foe.kind === 'radar') return;
    if (dist > 3000 || me.y - foe.y < 5) {
      foe.lock = 0;
      return;
    }
    if ((foe.kind === 'aa' || foe.kind === 'barco') && dist < 1250 && foe.gun <= 0) {
      const burst = Math.sin(this.time * 1.7 + foe.phase) > -0.1;
      foe.gun = foe.kind === 'aa' ? 0.17 : 0.22;
      if (burst && !blocked(land, foe.x, foe.y + 12, foe.z, me.x, me.y, me.z, 8)) this.tracer(foe, 0.022 - mission.skill * 0.006, 1.4 + mission.skill * 0.6, 9);
    }
    if (foe.kind === 'sam' || foe.kind === 'barco') this.seek(foe, dist > 450 && dist < 2800 && !blocked(land, foe.x, foe.y + 14, foe.z, me.x, me.y, me.z, 9), dt);
  }
  /** Disparan a ráfagas, con un respiro entre una y otra. */
  private burst(foe: Foe) {
    return (this.time + foe.phase) % 2.7 < 1.1 + this.mission.skill * 0.3;
  }
  /** Se turnan para disparar: nunca te ametrallan todos a la vez. */
  private turns(foe: Foe, dist: number) {
    const most = this.mission.skill > 0.6 ? 2 : 1;
    return this.foes.filter((other) => other !== foe && other.air && other.mode === 'hunt' && gap(other, this.me) < dist).length < most;
  }
  /** Un enemigo te fija y dispara un misil. */
  private seek(foe: Foe, sees: boolean, dt: number) {
    const { mission, rng } = this;
    const most = mission.skill > 0.6 ? 2 : 1;
    if (!sees || foe.reload > 0 || mission.skill < 0.1 || this.rockets.filter((r) => !r.mine && !r.lost).length >= most) {
      foe.lock = Math.max(0, foe.lock - dt * 0.6);
      return;
    }
    foe.lock += dt / (3 - mission.skill);
    if (foe.lock < 1) return;
    foe.lock = 0;
    foe.reload = between(rng, 16, 24) - mission.skill * 5;
    this.fireAt(foe);
  }
  private fireAt(foe: Foe) {
    const way = foe.air ? forward(foe) : toward({ x: foe.x, y: foe.y - 400, z: foe.z }, this.me);
    this.rockets.push({ px: foe.x, py: foe.y + (foe.air ? -2 : 12), pz: foe.z, ...way, speed: 200, life: 8.5, mine: false, target: null, lost: false, id: this.serial++ });
    this.events.push({ type: 'launch', mine: false });
  }
  private tracer(foe: Flyer, spread: number, hurt: number, up = 0) {
    const { me, rng } = this;
    const from = { x: foe.x, y: foe.y + up, z: foe.z };
    const t = gap(from, me) / 950;
    const f = forward(me);
    const way = toward(from, { x: me.x + f.x * me.speed * t, y: me.y + f.y * me.speed * t, z: me.z + f.z * me.speed * t });
    const off = () => (rng() + rng() - 1) * spread;
    this.bullets.push({ ...from, dx: (way.x + off()) * 950, dy: (way.y + off()) * 950, dz: (way.z + off()) * 950, life: 1.4, mine: false, hurt, friend: false });
  }

  /** Los drones siguen las calles; en el campo, el valle. */
  private patrol(foe: Foe, dt: number) {
    const { rng, land } = this;
    if (land.zone === 'ciudad' && this.mission.waves[this.wave]!.foes[0]!.kind === 'dron') {
      const [lx, lz] = foe.lane;
      const along = lx ? foe.x : foe.z;
      const next = along + (lx + lz) * foe.speed * dt;
      const cross = Math.floor(along / BLOCK) !== Math.floor(next / BLOCK);
      foe.x += lx * foe.speed * dt;
      foe.z += lz * foe.speed * dt;
      if (cross) {
        const far = Math.max(Math.abs(foe.x), Math.abs(foe.z)) > 1500;
        if (far || rng() < 0.24) {
          foe.x = Math.round(foe.x / BLOCK) * BLOCK;
          foe.z = Math.round(foe.z / BLOCK) * BLOCK;
          foe.lane = far ? (Math.abs(foe.x) > Math.abs(foe.z) ? [-Math.sign(foe.x), 0] : [0, -Math.sign(foe.z)]) : lx ? [0, rng() < 0.5 ? 1 : -1] : [rng() < 0.5 ? 1 : -1, 0];
        }
      }
      const turn = angleDelta(foe.yaw, Math.atan2(-foe.lane[0], -foe.lane[1]));
      foe.yaw += clamp(turn * 5, -3.4, 3.4) * dt;
      foe.roll = damp(foe.roll, clamp(turn * 1.1, -0.9, 0.9), 5, dt);
      return;
    }
    const a = foe.phase + this.time * 0.16;
    this.steer(foe, this.safe(foe, { x: Math.cos(a) * 0.9, y: Math.sin(this.time * 0.5 + foe.phase) * 0.12, z: Math.sin(a) * 0.9 }, 190), foe.turn, dt);
    this.advance(foe, dt);
  }

  /** Tramontana: vuela contigo y persigue a quien te persigue. */
  private escort(dt: number) {
    const friend = this.friend!;
    const { me, rng } = this;
    friend.clock -= dt;
    friend.gun -= dt;
    if (friend.clock <= 0 || (friend.target && friend.target.hp <= 0)) {
      const air = this.foes.filter((foe) => foe.air && gap(foe, me) < 4500 && foe !== this.target);
      friend.target = rng() < 0.75 && air.length ? air.reduce((a, b) => (gap(b, friend) < gap(a, friend) ? b : a)) : null;
      friend.clock = between(rng, 5, 9);
    }
    const { target } = friend;
    const f = forward(me);
    const seat = { x: me.x + Math.cos(me.yaw) * 52 - f.x * 10, y: me.y + 9, z: me.z - Math.sin(me.yaw) * 52 - f.z * 10 };
    const far = gap(friend, seat);
    if (target && gap(target, friend) < 140) friend.clock = 0;
    if (!target && far < 900) {
      // En formación, pegado a tu ala.
      const ahead = { x: seat.x + f.x * 420, y: seat.y + f.y * 420, z: seat.z + f.z * 420 };
      this.steer(friend, this.safe(friend, toward(friend, ahead), 30), 1.3, dt);
      const behind = (seat.x - friend.x) * f.x + (seat.y - friend.y) * f.y + (seat.z - friend.z) * f.z;
      friend.speed = damp(friend.speed, clamp(me.speed + behind * 0.8, 95, 340), 2.4, dt);
    } else {
      this.steer(friend, this.safe(friend, toward(friend, target ?? seat), 130), 0.85, dt);
      friend.speed = damp(friend.speed, target ? 195 : 310, 1, dt);
    }
    this.advance(friend, dt);
    friend.y = Math.max(friend.y, floorAt(this.land, friend.x, friend.z) + 18);
    if (!target || this.over) return;
    const way = toward(friend, target);
    if (gap(friend, target) < 900 && between3(forward(friend), way) < 0.12 && friend.gun <= 0) {
      friend.gun = 0.12;
      const off = () => (rng() + rng() - 1) * 0.018;
      this.bullets.push({ x: friend.x, y: friend.y, z: friend.z, dx: (way.x + off()) * 1000, dy: (way.y + off()) * 1000, dz: (way.z + off()) * 1000, life: 1, mine: true, hurt: 1.4, friend: true });
    }
  }

  /** Elige a quién apuntas y va fijando el misil. */
  private aim(dt: number) {
    const { me } = this;
    const f = forward(me);
    let best: Foe | null = null;
    let least = 0.62;
    for (const foe of this.foes) {
      const dist = gap(foe, me);
      if (dist > 3600) continue;
      const off = between3(f, toward(me, foe)) + dist / 14000 - (foe === this.target ? 0.1 : 0);
      if (off < least) [best, least] = [foe, off];
    }
    if (best !== this.target) this.lock = 0;
    this.target = best;
    const ready = this.lock >= 1;
    const holds = best && between3(f, toward(me, best)) < 0.36 && gap(best, me) < 2700;
    this.lock = clamp(this.lock + (holds ? dt / 0.85 : -dt * 1.6), 0, 1);
    if (!ready && this.lock >= 1) this.events.push({ type: 'locked' });
    this.alarm.locked = this.foes.some((foe) => foe.lock > 0.25);
    this.alarm.missile = this.rockets.some((rocket) => !rocket.mine && !rocket.lost);
  }
  /** Punto al que hay que disparar para acertar a algo que se mueve. */
  leadOf(foe: Foe): Dir {
    const { me } = this;
    const t = gap(foe, me) / 1150;
    const f = forward(foe);
    const speed = foe.air ? foe.speed : 0;
    return { x: foe.x + f.x * speed * t, y: foe.y + f.y * speed * t + (foe.air ? 0 : foe.size * 0.3), z: foe.z + f.z * speed * t };
  }

  private gun = 0;
  private shoot(dt: number) {
    const { me, rng, land } = this;
    this.gun -= dt;
    if (this.input.fire && this.gun <= 0 && !this.over) {
      this.gun = 1 / 15;
      let way = forward(me);
      const { target } = this;
      if (target) {
        // Una pequeña ayuda: si ya apuntas casi bien, las balas van al sitio.
        const aim = toward(me, this.leadOf(target));
        const off = between3(way, aim);
        const help = clamp(1.6 - off / 0.07, 0, 1);
        way = { x: way.x + (aim.x - way.x) * help, y: way.y + (aim.y - way.y) * help, z: way.z + (aim.z - way.z) * help };
      }
      const off = () => (rng() + rng() - 1) * 0.004;
      this.bullets.push({ x: me.x + way.x * 9, y: me.y + way.y * 9 - 0.5, z: me.z + way.z * 9, dx: (way.x + off()) * 1150, dy: (way.y + off()) * 1150, dz: (way.z + off()) * 1150, life: 1.15, mine: true, hurt: 6.2 * (1 + this.kit.gun * 0.16), friend: false });
      this.events.push({ type: 'fire' });
    }
    this.bullets = this.bullets.filter((b) => {
      b.life -= dt;
      if (b.life <= 0) return false;
      const [sx, sy, sz] = [b.dx * dt, b.dy * dt, b.dz * dt];
      const meets = (at: Dir, size: number) => {
        const [ox, oy, oz] = [at.x - b.x, at.y - b.y, at.z - b.z];
        const t = clamp((ox * sx + oy * sy + oz * sz) / (sx * sx + sy * sy + sz * sz), 0, 1);
        return (ox - sx * t) ** 2 + (oy - sy * t) ** 2 + (oz - sz * t) ** 2 < size * size;
      };
      if (b.mine) {
        for (const foe of this.foes) {
          if (!meets(foe.air ? foe : { x: foe.x, y: foe.y + foe.size * 0.3, z: foe.z }, foe.size)) continue;
          this.strike(foe, b.hurt, b.friend ? 'friend' : 'gun', { x: foe.x + (rng() - 0.5) * foe.size, y: foe.y + (rng() - 0.3) * foe.size * 0.5, z: foe.z + (rng() - 0.5) * foe.size });
          return false;
        }
      } else if (!this.over && meets(this.me, 6.5)) {
        if (this.me.evade <= 0) this.harm(b.hurt, b, false);
        return false;
      }
      b.x += sx;
      b.y += sy;
      b.z += sz;
      const floor = floorAt(land, b.x, b.z);
      if (b.y < floor || (b.y < 480 && buildingAt(land, b.x, b.y, b.z))) {
        this.events.push({ type: 'splash', at: { x: b.x, y: Math.max(b.y, floor), z: b.z }, water: floor === 0 && b.y < 2 });
        return false;
      }
      return true;
    });
  }

  private chase(dt: number) {
    const { me, land } = this;
    this.rockets = this.rockets.filter((r) => {
      r.life -= dt;
      const spot = { x: r.px, y: r.py, z: r.pz };
      if (r.mine && r.target && r.target.hp <= 0) r.target = this.target && this.target.hp > 0 ? this.target : null;
      const goal = r.lost ? null : r.mine ? r.target && this.leadOf(r.target) : me;
      r.speed = Math.min(r.mine ? 520 : 335 + this.mission.skill * 45, r.speed + (r.mine ? 420 : 190) * dt);
      if (goal) {
        const way = toward(spot, goal);
        const off = between3(r, way);
        const most = (r.mine ? 2.6 : 0.82 + this.mission.skill * 0.3) * dt;
        const k = off < 1e-3 ? 1 : Math.min(1, most / off);
        const [x, y, z] = [r.x + (way.x - r.x) * k, r.y + (way.y - r.y) * k, r.z + (way.z - r.z) * k];
        const n = Math.hypot(x, y, z) || 1;
        [r.x, r.y, r.z] = [x / n, y / n, z / n];
      } else if (r.lost) r.y -= 0.5 * dt;
      r.px += r.x * r.speed * dt;
      r.py += r.y * r.speed * dt;
      r.pz += r.z * r.speed * dt;
      const now = { x: r.px, y: r.py, z: r.pz };
      if (r.mine && r.target && gap(now, r.target) < r.target.size + r.speed * dt) {
        this.strike(r.target, 82, 'missile', now);
        return false;
      }
      if (!r.mine && !r.lost && !this.over && gap(now, me) < 11) {
        this.harm(20 + this.mission.skill * 9, now, true);
        return false;
      }
      const floor = floorAt(land, r.px, r.pz);
      if (r.life <= 0 || r.py < floor || buildingAt(land, r.px, r.py, r.pz)) {
        if (r.py < floor + 5 || r.life > 0) this.events.push({ type: 'splash', at: now, water: floor === 0 });
        if (!r.mine && !r.lost) {
          this.counts.dodged += 1;
          this.events.push({ type: 'dodged' });
        }
        return false;
      }
      return true;
    });
  }

  private strike(foe: Foe, hurt: number, by: 'gun' | 'missile' | 'friend', at: Dir) {
    if (foe.hp <= 0) return;
    foe.hp -= hurt;
    foe.hit = 1;
    this.events.push({ type: 'hit', foe, at, big: by === 'missile' });
    if (foe.hp > 0) return;
    this.foes = this.foes.filter((item) => item !== foe);
    if (this.target === foe) this.target = null;
    if (by !== 'friend') {
      if (foe.air) this.counts.kills += 1;
      else this.counts.sites += 1;
      if (by === 'gun' && foe.air) this.counts.gunKills += 1;
      if (foe.kind === 'as') this.counts.aces += 1;
    }
    this.events.push({ type: 'down', foe, by });
  }

  /** Estrellas: cumplir, volver con medio avión y hacerlo a tiempo. */
  get stars() {
    return this.over === 'won' ? 1 + Number(this.me.hull >= 50) + Number(this.time <= this.mission.par) : 0;
  }
}
