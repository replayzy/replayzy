import { Color } from 'three';
import { BaseScene, clamp, damp, lerp, rivalFace } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Dust, label, meter, Notes, undersea } from '@/game-kit/studio';
import { Cave, GAP, PLACE } from './cave';
import type { CaveEvent } from './cave';
import { AIR, LOOKS, MOODS, PAINT, Sea } from './models';
import { Sub } from './subs';

const PLACES = ['El arrecife', 'El naufragio', 'El abismo', 'La ciudad hundida'] as const;
const SPARE = new Color();
const TYPE = { family: "'Barlow Condensed'" };
const hash = (n: number) => Math.abs(Math.sin(n * 91.7) * 43758.5) % 1;
const zoneOf = (x: number) => Math.max(0, Math.floor(x / PLACE)) % 4;

/** Submarino en una cueva: mantén para subir, suelta para bajar. */
export class HondoScene extends BaseScene {
  readonly world = new Sea();
  readonly cave: Cave;
  private readonly sub: Sub;
  private readonly dust = new Dust(this.world.scene, 320, -0.8, 1.4);
  private readonly notes = new Notes();
  private readonly show: boolean;
  private place = 0;
  private trail = 0;
  private eyeY = 0;
  /** Fogonazo de la última explosión. */
  private flash = { x: 0, y: 0, time: 0 };

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.cave = new Cave(api.seed, Object.fromEntries(['tank', 'hull', 'magnet', 'torpedo', 'luck'].map((id) => [id, api.upgrade(id)])));
    this.sub = new Sub(api.skin);
    this.world.scene.add(this.sub.group);
  }

  private hold(down: boolean) {
    this.cave.up = down;
    if (down) this.cave.started = true;
  }
  protected pointer({ type }: PointerInput) {
    if (type !== 'move') this.hold(type === 'down');
  }
  protected action(_: string, down: boolean) {
    this.hold(down);
  }

  protected step(dt: number) {
    const { cave } = this;
    cave.step(dt);
    this.score = cave.score;
    for (const event of cave.events.splice(0)) this.react(event);
    this.trail -= dt;
    if (cave.up && !cave.over && this.trail <= 0) {
      this.trail = 0.06;
      this.dust.burst(cave.x - 1.1, cave.y, 0.1, { count: 2, color: '#d0e8ec', speed: 0.5, size: 0.09, grow: 0.3, life: 0.8, up: 0.5, alpha: 0.4, spread: 0.12, drift: [-1.6, 0, 0] });
    }
    const place = Math.floor(cave.x / PLACE);
    if (place > this.place) {
      this.place = place;
      this.notes.say(PLACES[place % 4]!, '#ffffff', 2.6);
      this.api.play('win', 0.9);
    }
  }

  private react({ type, x, y }: CaveEvent) {
    const { api, dust, cave, notes } = this;
    const puff = (count: number, color: string | string[], speed = 1.4, size = 0.12) => dust.burst(x, y, 0.4, { count, color, speed, size, grow: size * 4, life: 0.6, up: 0.8, alpha: 0.5, spread: 0.3 });
    if (type === 'pearl') { api.play('coin', 0.9 + (cave.counts.pearls % 7) * 0.07); puff(3, '#ece4dc', 0.8, 0.07); }
    else if (type === 'big') { api.play('coin', 1.5); puff(6, '#ece4dc', 1, 0.09); }
    else if (type === 'air') { api.play('boost'); notes.say('Aire recuperado', '#b4e4e0'); puff(16, '#d8f0f0', 1.6, 0.14); }
    else if (type === 'chest') { api.play('win', 1.2); notes.say('Cofre: +10 perlas', '#f0c88c'); puff(14, ['#c8a864', '#a89c84'], 1.4, 0.16); }
    else if (type === 'torpedo') { api.play('catch'); notes.say('Torpedos cargados', '#ffffff'); }
    else if (type === 'shield') { api.play('boost', 1.3); notes.say('Escudo: aguanta un golpe', '#b4e4e0'); }
    else if (type === 'shot') api.play('jump', 0.6);
    else if (type === 'boom') {
      api.play('hit', 0.7);
      this.shake.add(6);
      this.flash = { x, y, time: 0.28 };
      puff(26, ['#dcecec', '#a8c4c8'], 4, 0.25);
      puff(12, ['#3c3c3c', '#5c5450'], 2, 0.45);
    } else if (type === 'saved') { api.play('bounce', 1.3); puff(18, '#a8dce0', 2.4, 0.14); notes.say('El escudo ha parado el golpe', '#b4e4e0'); }
    else if (type === 'hurt') { api.play('hit', 0.8); this.shake.add(8); puff(16, ['#a89c88', '#7c746c'], 2.2, 0.22); if (cave.hull > 0) notes.say(cave.hull === 1 ? 'Casco al límite' : 'Casco dañado', '#f0a08c'); }
    else this.finale(type === 'empty');
  }

  private finale(empty: boolean) {
    const { counts, metres } = this.cave;
    this.api.play('lose');
    this.end(empty ? 'Sin aire: a la superficie' : 'El submarino necesita un taller', {
      delay: 1.1, score: this.score, coins: counts.pearls + Math.floor(metres / 20), counts: { ...counts, metres, place: this.place },
      detail: metres < 90 ? 'Toques cortos y seguidos mantienen mejor la altura.' : undefined,
      stats: [{ label: 'Metros', value: String(metres) }, { label: 'Perlas', value: String(counts.pearls) }, { label: 'Zona', value: PLACES[this.place % 4]! }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.dust.update(dt);
    this.notes.update(dt);
    this.flash.time -= dt;
    this.eyeY = damp(this.eyeY, this.cave.y * 0.35, 3, dt);
  }

  override hud() {
    const { air, hull } = this.cave;
    return [...this.scoreHud(), { label: 'Aire', value: `${Math.max(0, Math.ceil(air * 100))} %`, hot: air < 0.3 }, { label: 'Casco', value: '●'.repeat(hull) || '–', hot: hull === 1 }];
  }

  ghost() {
    return [Math.round(this.cave.x * 10) / 10, Math.round(this.cave.y * 10) / 10];
  }

  private walls(from: number, to: number, time: number) {
    const { bits } = this.world;
    for (let i = Math.floor(from / GAP); i * GAP < to; i++) {
      const rib = this.cave.ribs[clamp(i, 0, this.cave.ribs.length - 1)]!;
      const x = i * GAP;
      const h = hash(i);
      const zone = zoneOf(x + (hash(i + 7) - 0.5) * 14);
      const paint = PAINT[zone]!;
      for (const k of [-1, 1]) {
        const edge = rib.mid + rib.half * k;
        const crag = (i + k) % 2 ? bits.rockA : bits.rockB;
        crag.put(x, edge + k * 1.75, -0.3 + h * 0.5, { ry: i * 1.3 + k, rx: h * 2, s: 1.02 + h * 0.14, color: paint.rock });
        crag.put(x + 0.6, edge + k * 4, 0.4, { ry: i + k * 2, s: 1.6, color: paint.rock });
        bits.lip.put(x, edge + k * 0.36, -0.1, { ry: i * 2 + k, s: 1 + h * 0.2, color: paint.edge });
        if ((i + (k > 0 ? 1 : 0)) % 2) continue;
        const color = paint.plants[Math.floor(hash(i * 3 + k) * 4)]!;
        const sway = Math.sin(time * 0.9 + i) * 0.06;
        const turn = { rx: k > 0 ? Math.PI : 0, rz: sway, ry: h * 6, s: 0.55 + h * 0.4, color };
        const z = -0.9 + hash(i + 3) * 1.5;
        const kind = Math.floor(hash(i * 5 + k) * 4);
        if (zone === 1 && k < 0) bits.kelp.put(x, edge - 0.1, -1.6, { rz: sway, ry: h, s: 0.5 + h * 0.4 });
        else if (kind === 0) bits.fan.put(x, edge, z, { ...turn, ry: h });
        else if (kind === 1) bits.staghorn.put(x, edge, z, turn);
        else if (kind === 2) bits.sponge.put(x, edge, z, turn);
        if (zone === 2) for (let j = 0; j < 2; j++) bits.spark.put(x + hash(i + j * 9) * 1.2, edge + k * 0.1, 0.8 + j * 0.2, { s: 0.35 + (Math.sin(time * 1.6 + i * 2 + j) + 1) * 0.35 });
      }
    }
  }

  private far(cx: number, time: number) {
    const { bits } = this.world;
    for (let k = Math.floor((cx - 32) / 4.6); k * 4.6 < cx + 36; k++) {
      const x = k * 4.6;
      const h = hash(k + 20);
      const zone = zoneOf(x);
      const paint = PAINT[zone]!;
      const n = ((k % 12) + 12) % 12;
      bits.far.put(x, -9.6 + h * 1.6, -11 - h * 3, { ry: k, s: 1.1 + h * 0.4, color: paint.rock });
      if (zone !== 0) bits.far.put(x, 11 - h * 2, -12 - h * 3, { ry: k * 2, s: 1.2, color: paint.rock });
      if (zone === 1 && n === 5) bits.ship.put(x, -5.6, -8.5, { rz: 0.1, ry: 0.3, rx: 0.2, s: 1.25 });
      if (zone === 1 && n === 10) bits.anchor.put(x, -5, -6, { rz: 0.5, ry: 0.4, s: 1.3 });
      if (zone === 2 && n % 4 === 1) {
        bits.smoker.put(x, -7.4, -8, { ry: k, s: 1 + h * 0.4 });
        for (let j = 0; j < 7; j++) { const up = (time * 0.35 + j / 7 + h) % 1; bits.halo.put(x + Math.sin(up * 5 + j + k) * 0.6 * up, -2.8 + up * 5, -8, { s: 0.5 + up * 1.8, color: `rgb(${Math.round(30 * (1 - up))}, ${Math.round(38 * (1 - up))}, ${Math.round(44 * (1 - up))})` }); }
      }
      if (zone === 3 && n % 6 === 2) bits.temple.put(x, -7.6, -10.5, { ry: 0.16, rz: 0.03 });
      if (zone === 3 && n % 6 === 5) bits.column.put(x, -6.6, -6.4, { rz: h < 0.5 ? 0.22 : -0.06, ry: h * 4, s: 0.9 + h * 0.3 });
      if (k % 3) continue;
      // Bancos de peces.
      const way = Math.cos(time * 0.3 + k) > 0;
      for (let i = 0; i < 14; i++) bits.tiny.put(x + Math.sin(time * 0.3 + k) * 3 + hash(k + i) * 2.8, -1.5 + h * 5 + hash(k * 3 + i) * 1.5 + Math.sin(time * 1.4 + i) * 0.08, -4.5 - hash(i + 40) * 2, { ry: way ? 0.1 : Math.PI - 0.1, rz: Math.sin(time * 6 + i) * 0.05, s: 0.8 + hash(i) * 0.3 });
    }
    if (zoneOf(cx) === 2) bits.whale.put(cx + 26 - ((time * 1.2) % 60), 1.6 + Math.sin(time * 0.3) * 0.5, -14, { ry: Math.PI + 0.15, rz: Math.sin(time * 0.5) * 0.04, s: 0.8 });
    for (let i = 0; i < 90; i++) bits.mote.put(cx - 17 + ((((hash(i) * 34 - cx * 0.9) % 34) + 34) % 34), -7.5 + ((hash(i + 60) * 15 + time * 0.08 * (1 + (i % 4))) % 15), -4 + hash(i + 200) * 7, { s: 0.012 + hash(i + 90) * 0.018 });
    for (let i = 0; i < 16; i++) bits.bubble.put(cx - 16 + ((((i * 7.7 - cx) % 34) + 34) % 34) + Math.sin(time * 2 + i) * 0.1, -8 + ((i * 3.1 + time * (0.8 + (i % 3) * 0.3)) % 17), -2.5 + (i % 5) * 0.6, { s: 0.03 + (i % 4) * 0.02 });
  }

  private items(cx: number, time: number) {
    const { bits } = this.world;
    const { cave } = this;
    for (const thing of cave.things) {
      if (thing.gone || Math.abs(thing.x - cx) > 21) continue;
      const { x, kind, phase } = thing;
      const y = cave.swim(thing);
      const bob = Math.sin(time * 1.6 + phase) * 0.06;
      if (kind === 'pearl') { bits.pearl.put(x, y + bob, 0); bits.halo.put(x, y + bob, -0.1, { s: 0.5, color: '#4c4844' }); }
      else if (kind === 'big') { bits.shell.put(x, y + bob, 0, { ry: Math.sin(time * 0.7 + phase) * 0.4, rx: 0.25, s: 0.95 }); bits.pearl.put(x, y + bob + 0.04, 0.05, { s: 1.25 }); bits.halo.put(x, y + bob, -0.3, { s: 1.1, color: '#544c48' }); }
      else if (kind === 'air') { bits.bubble.put(x, y + bob, 0, { s: 0.95 + Math.sin(time * 2) * 0.03 }); bits.tank.put(x, y + bob, 0, { ry: time * 0.8, rz: 0.2, s: 1.15 }); bits.halo.put(x, y + bob, -0.6, { s: 1.6, color: '#34544c' }); }
      else if (kind === 'jelly') {
        const beat = 1 + Math.sin(time * 2.6 + phase) * 0.09;
        bits.jelly.put(x, y - 0.05, 0, { sx: beat, sy: 2 - beat, sz: beat, rz: Math.sin(time + phase) * 0.08, color: ['#d88c94', '#a8a4c8', '#8cc0c8'][Math.floor(phase) % 3]! });
        bits.halo.put(x, y + 0.2, -0.3, { s: 1.3, color: ['#44282c', '#30303c', '#24383c'][Math.floor(phase) % 3]! });
      } else if (kind === 'mine') {
        const wall = cave.wall(x);
        const up = y > (wall.top + wall.bottom) / 2;
        const long = Math.abs((up ? wall.top : wall.bottom) - y) + 0.4;
        for (let d = 0.66; d < long; d += 0.23) bits.chain.put(x, y + bob + (up ? d : -d), 0);
        bits.mine.put(x, y + bob, 0, { rz: (up ? Math.PI : 0) + Math.sin(time + phase) * 0.12, ry: phase });
      } else if (kind === 'fish') bits.fish.put(x, y, 0, { rz: Math.sin(time * 4 + phase) * 0.06, ry: Math.sin(time * 9 + phase) * 0.14, s: 1.05 });
      else if (kind === 'chest') { bits.chest.put(x, y - 0.3, 0.3, { ry: 0.3, rz: 0.08, s: 1.05 }); bits.halo.put(x, y, -0.4, { s: 1.4, color: '#584424' }); }
      else if (kind === 'torpedo') { bits.torpedo.put(x, y + bob, 0, { ry: Math.sin(time * 0.8) * 0.5, rz: 0.3 }); bits.halo.put(x, y + bob, -0.4, { s: 1.2, color: '#4c3028' }); }
      else if (kind === 'shield') { bits.shield.put(x, y + bob, 0, { ry: time, rx: 0.3 }); bits.halo.put(x, y + bob, -0.3, { s: 1.3, color: '#284c50' }); }
      else {
        const wall = cave.wall(x);
        const down = y < (wall.top + wall.bottom) / 2;
        bits.spike.put(x, y, 0, { rx: down ? 0 : Math.PI, ry: phase, sy: thing.size / 2 + 0.2, color: PAINT[zoneOf(x)]!.edge });
      }
    }
    for (const shot of cave.shots) bits.torpedo.put(shot.x, shot.y, 0, { rx: time * 14 });
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, cave, time } = this;
    const part = Math.max(0, cave.x / PLACE);
    const zone = Math.floor(part);
    const mix = clamp((part - zone - 0.88) / 0.12, 0, 1);
    const [here, next] = [zone % 4, (zone + 1) % 4];
    world.blend(MOODS[here]!, MOODS[next]!, mix);
    world.look = LOOKS[mix > 0.5 ? next : here]!;
    const [a, b] = [AIR[here]!, AIR[next]!];
    undersea.glint.value = lerp(a.glint, b.glint, mix);
    const tall = view.height > view.width;
    const cx = cave.x + (tall ? 1.9 : 5);
    world.begin(time, cx, this.eyeY, lerp(a.sun, b.sun, mix));
    this.walls(cx - (tall ? 10 : 18), cx + (tall ? 11 : 19), time);
    this.far(cx, time);
    this.items(cx, time);
    const { group, prop } = this.sub;
    const tilt = cave.over ? -0.5 : cave.vy * 0.055;
    group.position.set(cave.x, cave.y, 0);
    group.rotation.set(0, this.show ? -0.5 : -0.2, tilt);
    group.visible = cave.over || cave.safe <= 0 || Math.floor(time * 10) % 2 === 0;
    prop.rotation.x = time * (cave.up ? 26 : 12);
    if (cave.shield) world.bits.bubble.put(cave.x, cave.y, 0, { s: 1.4 });
    // Foco de proa: alumbra la roca y se ve en el agua.
    const power = cave.over ? 0 : lerp(a.beam, b.beam, mix);
    const aim = [Math.cos(tilt), Math.sin(tilt) - 0.06] as const;
    world.beam.intensity = power;
    world.beam.position.set(cave.x + 0.9, cave.y, 0.5);
    world.beam.target.position.set(cave.x + 0.9 + aim[0] * 10, cave.y + aim[1] * 10, -0.6);
    const haze = world.haze!;
    haze.color.set(a.haze).lerp(SPARE.set(b.haze), mix);
    haze.lamp(cave.x + 0.8, cave.y, 0.2, '#ffeed0', 1.6 + power * 0.05, 17, [aim[0], aim[1], 0], 0.945);
    if (this.flash.time > 0) haze.lamp(this.flash.x, this.flash.y, 0.5, '#ffb070', this.flash.time * 11, 5);
    world.flush();
    this.dust.render();
    const jolt = this.shake.offset();
    const [jx, jy] = [jolt.x * 0.012, jolt.y * 0.012];
    world.light(cx, 0, 0);
    if (this.show) {
      if (tall) world.aim(view, 40, [cave.x + 3, 1.2, 12], [cave.x + 0.8, -1, 0]);
      else world.aim(view, 36, [cave.x + 0.6, 1, 13.4], [cave.x - 1.8, 0.5, 0]);
      return;
    }
    if (tall) world.aim(view, 40, [cx + jx, this.eyeY + 0.6 + jy, 20.5], [cx + jx, this.eyeY + jy, 0]);
    else world.aim(view, 38, [cx - 1 + jx, this.eyeY + 0.8 + jy, 18.6], [cx + jx, this.eyeY + jy, 0]);
    for (const rival of this.api.rivals()) {
      const spot = world.project(view, rival.pos[0] ?? 0, rival.pos[1] ?? 0, 0);
      if (spot.ahead) rivalFace(ctx, rival, spot.x, spot.y, 16);
    }
    // El aire también se ve de un vistazo.
    const middle = view.width / 2;
    const w = Math.min(250, view.width - 150);
    const by = view.top + 14 + (this.api.party ? 34 : 0);
    const low = cave.air < 0.3;
    ctx.fillStyle = 'rgb(8 20 26 / .72)';
    ctx.fillRect(middle - w / 2 - 8, by - 6, w + 16, cave.ammo > 0 ? 44 : 20);
    meter(ctx, middle - w / 2, by, w, 8, cave.air, low && Math.sin(time * 8) > 0 ? '#e8705c' : low ? '#f0a08c' : '#a8d8d0');
    if (cave.ammo > 0) label(ctx, `Torpedos ${cave.ammo}`, middle, by + 23, 16, '#eef4f2', TYPE);
    if (!cave.started) this.plate(ctx, 'Mantén para subir, suelta para bajar', middle, view.height - 44, tall ? 19 : 23);
    this.notes.render(ctx, middle, Math.max(view.height * 0.24, by + 72), tall ? 21 : 26, TYPE, true);
  }

  private plate(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, size: number) {
    ctx.font = `600 ${size}px ${TYPE.family}, system-ui, sans-serif`;
    const wide = ctx.measureText(value).width + size * 1.4;
    ctx.fillStyle = 'rgb(8 20 26 / .72)';
    ctx.fillRect(x - wide / 2, y - size * 0.72, wide, size * 1.44);
    label(ctx, value, x, y + 1, size, '#eef4f2', TYPE);
  }
}
