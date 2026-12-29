import { BaseScene, clamp, damp, rivalFace } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Dust, label, meter, noise, Notes } from '@/game-kit/studio';
import { bankAt, Canoe, landAt, Valley, zoneAt } from './models';
import { PLACE, River } from './river';
import type { RiverEvent } from './river';

const PLACES = ['El valle', 'El cañón', 'La jungla', 'El glaciar'] as const;
const TYPE = { family: "'Barlow Condensed'" };
const PINES = ['#f0f4e0', '#d0dcb8', '#ffffff'] as const;
const BROAD = ['#a8bc68', '#c0c870', '#90a858'] as const;
const DENSE = ['#84b050', '#a0c058', '#6c9848'] as const;
const STONES = ['#a4a49c', '#c89068', '#7c8474', '#a8b4c0'] as const;
const hash = (n: number) => Math.abs(Math.sin(n * 97.3) * 43758.5) % 1;
const WHY: Record<string, string> = { rock: 'Mira lejos: las rocas se ven venir.', log: 'Los troncos rebotan de orilla a orilla.', croc: 'Lo que cruza el río va despacio: pásale por detrás.', bank: 'La orilla está más cerca de lo que parece.', swirl: 'Rema fuerte hacia fuera de los remolinos.' };

/** El río baja solo; tú remas a los lados para no comerte una roca. */
export class CanoaBravaScene extends BaseScene {
  readonly river: River;
  readonly world: Valley;
  private readonly canoe: Canoe;
  private readonly spray: Dust;
  private readonly mist: Dust;
  private readonly notes = new Notes();
  private readonly show: boolean;
  private aim: number | null = null;
  private eye = { x: 0, y: 0 };
  private roll = 0;
  private stroke = 0;
  private place = 0;
  private wake = 0;
  private zoom = 0;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.river = new River(api.seed, Object.fromEntries(['paddle', 'hull', 'net', 'turbo', 'shield'].map((id) => [id, api.upgrade(id)])));
    this.world = new Valley(this.river);
    this.spray = new Dust(this.world.scene, 460, 9, 0.7);
    this.mist = new Dust(this.world.scene, 200, -0.15, 0.9);
    this.canoe = new Canoe(api.skin);
    this.world.scene.add(this.canoe.group);
  }

  protected pointer({ type, x }: PointerInput) {
    if (type === 'down') this.aim = x;
    else if (type === 'move' && this.aim !== null) this.aim = x;
    else if (type !== 'move') this.aim = null;
  }
  protected action() {}

  protected step(dt: number) {
    const { river, api } = this;
    let turn = Number(api.isHeld('right')) - Number(api.isHeld('left'));
    if (this.show) turn = clamp((river.center(river.d + 4) - river.x) * 0.8, -1, 1);
    else if (this.aim !== null) {
      const spot = this.world.project(api.view, river.x, river.y, -river.d);
      turn = clamp((this.aim - spot.x) / 46, -1, 1);
    }
    if (this.show) river.lives = 3;
    river.step(dt, turn);
    this.score = river.score;
    this.roll = damp(this.roll, clamp(river.vx / 15, -1, 1), 7, dt);
    this.stroke += dt * (3 + Math.abs(turn) * 7 + (river.turbo > 0 ? 7 : 0));
    for (const event of river.events.splice(0)) this.react(event);
    this.wake -= dt;
    if (this.wake <= 0 && !river.over) {
      this.wake = 0.045;
      const water = river.level(river.d);
      const wet = river.y <= water + 0.1;
      // La proa abre el agua y la pala salpica al entrar.
      if (wet) for (const k of [-1, 1]) this.spray.burst(river.x + k * 0.3, water + 0.08, -river.d - 1.5, { count: 1, color: '#dce8e8', speed: 0.9, size: 0.15, grow: 0.35, life: 0.45, up: 0.9 + river.speed * 0.05, alpha: 0.5 });
      if (wet && Math.abs(Math.sin(this.stroke)) > 0.75) this.spray.burst(river.x + Math.sign(Math.sin(this.stroke)) * 1.05, water + 0.05, -river.d - 0.1, { count: 2, color: '#dce8e8', speed: 0.8, size: 0.13, grow: 0.3, life: 0.4, up: 1.5, alpha: 0.5 });
      for (const fall of river.falls) if (fall > river.d - 8 && fall < river.d + 70) {
        const at = river.center(fall + 2) + (Math.random() - 0.5) * river.half(fall) * 2;
        this.mist.burst(at, river.level(fall + 3) + 0.4, -fall - 2.4, { count: 1, color: '#e4eeee', speed: 0.7, size: 1.3, grow: 1.6, life: 1.5, up: 0.9, alpha: 0.3 });
        this.spray.burst(at, river.level(fall + 3) + 0.1, -fall - 2, { count: 2, color: '#eef4f4', speed: 1.4, size: 0.2, grow: 0.3, life: 0.6, up: 2.6, alpha: 0.55 });
      }
    }
    const place = Math.floor(river.d / PLACE);
    if (place > this.place) {
      this.place = place;
      this.notes.say(PLACES[place % 4]!, '#f4e4c4', 2.2);
      api.play('win', 1.1);
    }
  }

  private react({ type, x, d, by, streak = 0 }: RiverEvent) {
    const { api, spray, river } = this;
    const y = river.level(d);
    const splash = (count: number, up = 4, speed = 2.4) => {
      spray.burst(x, y + 0.2, -d, { count, color: ['#eef4f4', '#c4d8d8'], speed, size: 0.2, grow: 0.35, life: 0.8, up, alpha: 0.7, spread: 0.5 });
      this.mist.burst(x, y + 0.4, -d, { count: Math.ceil(count / 6), color: '#e4eeee', speed: 1, size: 0.8, grow: 1.4, life: 0.9, up: 1, alpha: 0.28, spread: 0.6 });
    };
    const chips = (color: readonly string[]) => spray.burst(x, y + 0.4, -d, { count: 16, color: [...color], speed: 3.4, size: 0.16, grow: 0, life: 0.9, up: 4, alpha: 1, spread: 0.6 });
    const say = (message: string, color = '#ffffff') => this.notes.say(message, color);
    if (type === 'fish') { api.play('coin', 0.9 + (river.counts.fish % 7) * 0.07); splash(8, 2.5, 1.4); }
    else if (type === 'gate') { api.play('catch', 0.9 + Math.min(streak, 8) * 0.07); say(streak > 1 ? `Puerta ×${Math.min(6, streak)}` : 'Puerta', '#b8e0b0'); }
    else if (type === 'turbo') { api.play('boost'); say('A favor de la corriente', '#f4c878'); splash(26, 4, 3); }
    else if (type === 'ring') { api.play('win', 1.4); say('Flotador'); }
    else if (type === 'jump') { api.play('jump', 0.7); say('Cascada'); }
    else if (type === 'splash') { api.play('hit', 0.6); this.shake.add(7); splash(60, 5.5, 3.4); }
    else if (type === 'smash') { api.play('hit', 1.2); this.shake.add(8); splash(30, 5); chips(['#8c7454', '#7c7c78']); say('+5'); }
    else if (type === 'saved') { api.play('bounce'); say('Salvado por el flotador', '#f0b890'); splash(20); }
    else if (type === 'hit') { api.play('hit'); this.shake.add(13); splash(40, 5); chips(['#c89a64', '#8c6c44']); }
    else if (type === 'sunk') this.finale(by ?? 'rock');
  }

  private finale(by: string) {
    const { counts, metres, score } = this.river;
    this.end('Volcado', {
      delay: 1.1, score, coins: counts.fish + Math.floor(metres / 15) + counts.gates, counts: { ...counts, metres, place: this.place }, detail: metres < 260 ? WHY[by] : undefined,
      stats: [{ label: 'Metros', value: String(metres) }, { label: 'Truchas', value: String(counts.fish) }, { label: 'Cascadas', value: String(counts.falls) }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.spray.update(dt);
    this.mist.update(dt);
    this.notes.update(dt);
    const { river, eye } = this;
    eye.x = damp(eye.x, river.x * 0.75 + river.center(river.d + 9) * 0.25, 5, dt);
    eye.y = damp(eye.y, river.y, 5, dt);
    this.zoom = damp(this.zoom, river.turbo > 0 ? 1 : 0, 4, dt);
  }

  override hud() {
    const { lives } = this.river;
    return [...this.scoreHud(), { label: 'Canoa', value: '●'.repeat(lives) || '–', hot: lives === 1 }];
  }

  ghost() {
    return [Math.round(this.river.d * 10) / 10, Math.round(this.river.x * 10) / 10];
  }

  /** Vegetación, piedras y campamentos de las orillas. */
  private land() {
    const { bits } = this.world;
    const { river } = this;
    const start = Math.floor(river.d) - 11;
    for (let d = start; d < start + 94; d++) {
      const [a, b, t] = zoneAt(d + hash(d) * 10);
      for (const k of [-1, 1]) {
        const seed = d * 5 + k;
        const zone = hash(seed + 0.5) < t ? b : a;
        const spot = (e: number, at = d) => landAt(river, at, k, e);
        const h = hash(seed);
        // Cantos rodados a ras de agua, en grupos.
        if (noise(d * 0.35, k * 3 + 9) > 0.42) {
          const p = spot(0.1 + h * 0.8);
          bits.pebble.put(p.x, p.y + 0.02, -d - h, { ry: seed, s: 0.35 + hash(seed + 2) ** 3 * 1.7, color: STONES[zone]! });
        }
        const near = 2.2 + h * 3.4;
        const far = 7 + hash(seed + 3) * 9;
        const deep = 17 + hash(seed + 4) * 14;
        const size = 0.62 + hash(seed + 5) * 0.5;
        const p = spot(near);
        const q = spot(far);
        const r = spot(deep);
        if (zone === 0) {
          if (hash(seed + 6) < 0.34) bits.pine.put(p.x, p.y, -d, { ry: seed, s: size, color: PINES[d % 3 < 0 ? 0 : d % 3]! });
          else if (hash(seed + 6) < 0.46) bits.broad.put(p.x, p.y, -d, { ry: seed, s: size * 0.9, color: BROAD[Math.abs(d) % 3]! });
          if (hash(seed + 7) < 0.5) bits.pine.put(q.x, q.y, -d, { ry: seed, s: size * 1.15, color: PINES[Math.abs(d) % 3]! });
          if (hash(seed + 8) < 0.45) bits.pine.put(r.x, r.y, -d, { ry: seed, s: size * 1.25, color: PINES[1] });
        } else if (zone === 1) {
          if (hash(seed + 6) < 0.16) { const s = spot(0.9 + h); bits.bush.put(s.x, s.y, -d, { ry: seed, s: 0.4 + h * 0.3, color: '#94905c' }); }
          if (hash(seed + 7) < 0.13) bits.pine.put(q.x, q.y, -d, { ry: seed, s: size * 0.62, color: '#b8b890' });
          if (hash(seed + 8) < 0.2) { const s = spot(1 + h * 0.5); bits.rock.put(s.x, s.y - 0.1, -d, { ry: seed, s: 0.3 + h * 0.5, color: STONES[1] }); }
        } else if (zone === 2) {
          if (hash(seed + 6) < 0.3) bits.palm.put(p.x, p.y, -d, { ry: seed, s: size * 0.95 });
          else if (hash(seed + 6) < 0.72) bits.broad.put(p.x, p.y, -d, { ry: seed, s: size * 1.15, color: DENSE[Math.abs(d) % 3]! });
          bits.broad.put(q.x, q.y, -d, { ry: seed, s: size * 1.5, color: DENSE[Math.abs(d + 1) % 3]! });
          const s = spot(0.9 + h);
          bits.bush.put(s.x, s.y - 0.1, -d, { ry: seed, s: 0.45 + h * 0.4, color: DENSE[Math.abs(d + k) % 3]! });
        } else {
          if (hash(seed + 6) < 0.2) bits[h < 0.4 ? 'frost' : 'pine'].put(p.x, p.y, -d, { ry: seed, s: size, color: '#a4bcb8' });
          if (hash(seed + 7) < 0.26) bits[h < 0.4 ? 'frost' : 'pine'].put(q.x, q.y, -d, { ry: seed, s: size * 1.1, color: '#a4bcb8' });
          if (hash(seed + 8) < 0.12) { const s = spot(0.2); bits.berg.put(s.x, s.y - 0.2, -d, { ry: seed, s: 0.5 + h * 0.6 }); }
        }
        if (zone === 0 || zone === 2) for (let i = 0; i < 2; i++) {
          const s = spot(0.8 + hash(seed + i * 9 + 11) * 3.6);
          bits.grass.put(s.x, s.y, -d - hash(seed + i), { ry: seed + i, s: 0.55 + hash(seed + i + 4) * 0.5, color: zone ? '#5c7434' : '#7c8850' });
        }
      }
      const y = river.level(d);
      if (d % 97 === 60 && d > river.d + 2) bits.bridge.put(river.center(d), y, -d);
      if (d % 71 === 12 && zoneAt(d)[0] % 2 === 0) { const p = landAt(river, d, d % 2 ? -1 : 1, 4.2); bits.camp.put(p.x, p.y, -d, { ry: d % 2 ? 0.5 : 2.4, s: 0.95 }); }
    }
  }

  private props(time: number) {
    const { bits } = this.world;
    const { river } = this;
    const wakes: [number, number, number, number][] = [];
    if (river.y <= river.level(river.d) + 0.1) wakes.push([river.x, -river.d, 0.75, 1]);
    for (const thing of river.things) {
      if (thing.d < river.d - 10 || thing.d > river.d + 74) continue;
      const { kind, x, phase } = thing;
      const [y, z] = [river.level(thing.d), -thing.d];
      const bob = Math.sin(time * 2.4 + phase) * 0.05;
      const zone = zoneAt(thing.d)[0];
      if (kind === 'gate') {
        // Puerta de eslalon: colgada de un cable de orilla a orilla.
        const [c, wide] = [river.center(thing.d), bankAt(river, thing.d) + 0.9];
        bits.gate.put(x, y + bob * 0.4, z, { rz: bob * 0.25 });
        bits.lamp.put(x, y, z, { color: thing.gone ? '#4c9c5c' : '#d8a428' });
        bits.board.put(x, y, z);
        bits.wire.put(c, y + 3.4, z, { sx: wide * 2 });
        bits.wire.put(x, y + 3.05, z, { sx: 0.72, rz: Math.PI / 2 });
        for (const k of [-1, 1]) bits.post.put(c + k * wide, y - 0.1, z);
        continue;
      }
      if (kind === 'rock') {
        if (thing.gone) continue;
        if (zone === 3) bits.berg.put(x, y - 0.1, z, { s: thing.r, ry: phase });
        else bits.rock.put(x, y - 0.15, z, { s: thing.r, ry: phase, color: STONES[zone]! });
        wakes.push([x, z, thing.r, -1]);
        continue;
      }
      if (thing.gone) continue;
      if (kind === 'log') { bits.log.put(x, y + bob - 0.08, z, { rx: Math.sin(time * 0.8 + phase) * 0.35, ry: Math.sin(phase) * 0.16 }); wakes.push([x - 0.9, z, 0.6, -1], [x + 0.9, z, 0.6, -1]); }
      else if (kind === 'croc') {
        const sway = Math.sin(time * 3 + phase) * 0.08;
        if (zone === 3) bits.floe.put(x, y + bob, z, { ry: phase });
        else bits.croc.put(x, y + bob * 0.4 - 0.02, z, { ry: (thing.vx > 0 ? Math.PI : 0) + sway });
        wakes.push([x, z, 0.8, -1]);
      } else if (kind === 'swirl') bits.swirl.put(x, y + 0.06, z);
      else if (kind === 'fish') { const hop = Math.sin(time * 2.6 + phase); bits.fish.put(x, y + 0.25 + Math.abs(hop) * 0.65, z, { rx: Math.cos(time * 2.6 + phase) * Math.sign(hop) * 0.7, rz: 1, s: 1.15 }); }
      else if (kind === 'turbo') bits.rush.put(x, y + 0.07, z);
      else bits.ring.put(x, y + bob + 0.08, z, { ry: time * 0.6, rx: 0.12, s: 1.15 });
    }
    wakes.sort((a, b) => Math.abs(a[1] + river.d + 12) - Math.abs(b[1] + river.d + 12));
    this.world.water.wake(wakes);
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, river, time, eye } = this;
    world.begin(river, river.d, time);
    this.land();
    this.props(time);
    const { group } = this.canoe;
    const air = river.y > river.level(river.d) + 0.2;
    group.position.set(river.x, river.y + (river.over ? -0.4 : 0.15 + Math.sin(time * 2.6) * 0.035), -river.d);
    group.rotation.set(air ? clamp(river.vy * 0.07, -0.4, 0.3) : Math.sin(time * 3) * 0.03, -this.roll * 0.55, river.over ? 2.6 : -this.roll * 0.24);
    group.scale.setScalar(1.15);
    group.visible = river.over || this.show || river.safe <= 0 || Math.floor(time * 13) % 2 === 0;
    this.canoe.pose(this.stroke, this.roll);
    if (river.shield) world.bits.ring.put(river.x, river.y + 0.5, -river.d + 1.75, { s: 0.8, rx: 1.25 });
    world.flush();
    this.spray.render();
    this.mist.render();
    const jolt = this.shake.offset();
    const [x, y, z] = [eye.x + jolt.x * 0.02, eye.y + jolt.y * 0.02, -river.d];
    world.light(x, y, z - 9);
    const tall = view.height > view.width;
    if (this.show) {
      if (tall) world.aim(view, 44, [river.x + 2.6, river.y + 2.9, z + 5.6], [river.x, river.y + 0.2, z - 2]);
      else world.aim(view, 42, [river.x + 1.2, river.y + 2.1, z + 5.4], [river.x - 1.6, river.y + 1.1, z - 2]);
      return;
    }
    world.aim(view, (tall ? 50 : 46) + this.zoom * 9, [x, y + (tall ? 9.6 : 7.2), z + (tall ? 9.4 : 8.8)], [x * 0.7 + river.x * 0.3, y, z - (tall ? 6 : 6.5)]);
    for (const rival of this.api.rivals()) {
      const d = rival.pos[0] ?? 0;
      const spot = world.project(view, rival.pos[1] ?? 0, river.level(d) + 0.8, -d);
      if (spot.ahead && d > river.d - 8 && d < river.d + 70) rivalFace(ctx, rival, spot.x, spot.y, 16);
    }
    if (river.turbo > 0) {
      label(ctx, 'Turbo', 18, view.top + 14, 15, '#f0ece0', TYPE, 'left');
      meter(ctx, 18, view.top + 26, 120, 3, clamp(river.turbo / (2.6 + this.api.upgrade('turbo') * 0.5), 0, 1), '#e8a04c');
    }
    if (river.started < 2.2) label(ctx, tall ? 'Mantén el dedo hacia donde quieras ir' : 'Rema con las flechas o el ratón', view.width / 2, view.height - 40, tall ? 20 : 24, '#f4f0e4', TYPE);
    this.notes.render(ctx, view.width / 2, view.top + view.height * 0.16, tall ? 26 : 30, TYPE);
  }
}
