import { BaseScene, clamp, damp, rivalFace, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { Cave, GAP, PLACE } from './cave';
import type { CaveEvent } from './cave';
import { MOODS, PAINT, Sea, Sub } from './models';

const PLACES = ['El arrecife', 'El naufragio', 'El abismo', 'La ciudad hundida'] as const;
const hash = (n: number) => Math.abs(Math.sin(n * 91.7) * 43758.5) % 1;
const zoneOf = (x: number) => Math.max(0, Math.floor(x / PLACE)) % 4;

/** Submarino en una cueva: mantén para subir, suelta para bajar. */
export class HondoScene extends BaseScene {
  readonly world = new Sea();
  readonly cave: Cave;
  private readonly sub: Sub;
  private readonly sparks = new Sparks(this.world.scene, { max: 240, gravity: -2 });
  private readonly show: boolean;
  private place = 0;
  private trail = 0;
  private eyeY = 0;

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
      this.sparks.burst(cave.x - 1, cave.y - 0.1, 0.2, { count: 1, color: ['#d8fbff'], speed: 1, size: 0.16, up: 1.4 });
    }
    const place = Math.floor(cave.x / PLACE);
    if (place > this.place) {
      this.place = place;
      this.popups.add(this.api.view.width / 2, this.api.view.height * 0.3, PLACES[place % 4]!, '#fff', 42);
      this.api.play('win', 0.9);
    }
  }

  private react({ type, x, y }: CaveEvent) {
    const { api, sparks, cave } = this;
    const burst = (count: number, color: string[], speed = 4) => sparks.burst(x, y, 0.3, { count, color, speed, size: 0.18, up: 1 });
    const pop = (message: string, color: string, size = 26) => {
      const spot = this.world.project(api.view, x, y + 1, 0);
      this.popups.add(clamp(spot.x, 80, api.view.width - 80), spot.y, message, color, size);
    };
    if (type === 'pearl') { api.play('coin', 0.9 + (cave.counts.pearls % 7) * 0.07); burst(5, ['#fff', '#ffd0e8'], 2.5); }
    else if (type === 'big') { api.play('coin', 1.5); pop('+3', '#ffd0e8'); burst(10, ['#fff', '#ff9ab8']); }
    else if (type === 'air') { api.play('boost'); pop('¡Aire!', '#fff', 30); burst(18, ['#d8fbff', '#fff']); }
    else if (type === 'chest') { api.play('win', 1.2); pop('¡Tesoro! +10', '#ffd23f', 32); burst(26, ['#ffd23f', '#fff'], 6); }
    else if (type === 'torpedo') { api.play('catch'); pop('Torpedos', '#ff9a8a'); }
    else if (type === 'shield') { api.play('boost', 1.3); pop('¡Burbuja protectora!', '#bff6ff'); }
    else if (type === 'shot') api.play('jump', 0.6);
    else if (type === 'boom') { api.play('hit', 0.7); this.shake.add(9); burst(26, ['#ffd23f', '#ff7a4a', '#fff'], 6); }
    else if (type === 'saved') { api.play('bounce', 1.3); burst(24, ['#bff6ff', '#fff'], 5); pop('¡Por los pelos!', '#bff6ff'); }
    else if (type === 'hurt') { api.play('hit', 0.8); this.shake.add(12); burst(18, ['#fff3a8', '#ff6f9c'], 5); }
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
    this.sparks.update(dt);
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
        bits.rock.put(x, edge + k * 1.85, -0.2 + h * 0.5, { ry: i * 1.3 + k, rx: h * 2, s: 1.02 + h * 0.14, color: paint.rock });
        bits.rock.put(x + 0.6, edge + k * 4.2, 0.5, { ry: i + k * 2, s: 1.45, color: paint.rock });
        bits.lip.put(x, edge + k * 0.35, -0.1, { ry: i * 2 + k, s: 1 + h * 0.2, color: paint.edge });
        if ((i + (k > 0 ? 1 : 0)) % 2) continue;
        const color = paint.plants[Math.floor(hash(i * 3 + k) * 4)]!;
        const sway = Math.sin(time * 1.6 + i) * 0.14;
        const turn = { rx: k > 0 ? Math.PI : 0, rz: sway, ry: h * 6, s: 0.75 + h * 0.5, color };
        const z = -0.9 + hash(i + 3) * 1.8;
        const kind = Math.floor(hash(i * 5 + k) * 4);
        if (zone === 1 && k < 0) bits.kelp.put(x, edge + 0.1, -1.5, { rz: sway, s: 0.6 + h * 0.5, color });
        else if (kind === 0) bits.tuft.put(x, edge, z, turn);
        else if (kind === 1) bits.coral.put(x, edge, z, turn);
        else if (kind === 2 && k < 0) bits.sponge.put(x, edge, z, turn);
        else bits.tuft.put(x, edge, z, { ...turn, s: 1.1 });
        if (zone === 2) bits.eye.put(x + 0.3, edge - k * 0.2, 0.9, { s: 0.7 + Math.sin(time * 3 + i) * 0.4, color });
      }
    }
  }

  private far(cx: number, time: number) {
    const { bits } = this.world;
    for (let k = Math.floor((cx - 34) / 4.6); k * 4.6 < cx + 40; k++) {
      const x = k * 4.6;
      const h = hash(k + 20);
      const zone = zoneOf(x);
      const paint = PAINT[zone]!;
      const n = ((k % 12) + 12) % 12;
      bits.far.put(x, -9.5 + h * 1.5, -11 - h * 3, { ry: k, s: 1.1 + h * 0.4, color: paint.far });
      if (zone !== 0) bits.far.put(x, 11 - h * 2, -12 - h * 3, { ry: k * 2, s: 1.2, color: paint.far });
      if (zone === 0 && k % 3 === 0) bits.ray.put(x + Math.sin(time * 0.3 + k) * 1.5, 0, -9 - h * 3, { rz: 0.35, sx: 0.7 + h, color: '#eafff8' });
      if (zone === 1 && n === 5) bits.ship.put(x, -3.4, -8.5, { rz: 0.16, ry: 0.35 });
      if (zone === 3 && n % 2 === 0) {
        bits.column.put(x, -5.6, -7.4, { color: '#c8b88a', rz: n === 4 ? 0.2 : 0, sy: 0.7 + h * 0.6 });
        if (n % 4 === 0) { bits.column.put(x + 4.6, -5.6, -8.4, { color: '#b8a87a' }); bits.arch.put(x + 2.3, -5.4, -8.4, { color: '#d8c89a' }); }
      }
      // Bancos de peces.
      for (let i = 0; i < 3; i++) bits.tiny.put(x + Math.sin(time * 0.5 + k) * 3 + i * 0.7, -1 + h * 6 - 2 + Math.sin(time + i + k) * 0.4, -4.5 - i * 0.6 - h * 2, { ry: Math.cos(time * 0.5 + k) > 0 ? 0 : Math.PI, s: 1.2, color: paint.plants[(((k + i) % 4) + 4) % 4]! });
    }
    if (zoneOf(cx) === 2 || this.show) bits.whale.put(cx + 24 - ((time * 1.4) % 56), 2 + Math.sin(time * 0.4), -13, { ry: Math.PI, rz: Math.sin(time * 0.6) * 0.05, s: 0.9 });
    for (let i = 0; i < 34; i++) bits.bubble.put(cx - 16 + ((((i * 7.7 - cx * 0.8) % 34) + 34) % 34), -8 + ((i * 3.1 + time * (0.5 + (i % 3) * 0.3)) % 17), -3 + (i % 5) * 0.9, { s: 0.05 + (i % 4) * 0.035, color: '#ffffff' });
  }

  private items(cx: number, time: number) {
    const { bits } = this.world;
    const { cave } = this;
    for (const thing of cave.things) {
      if (thing.gone || Math.abs(thing.x - cx) > 21) continue;
      const { x, kind, phase } = thing;
      const y = cave.swim(thing);
      const bob = Math.sin(time * 2.4 + phase) * 0.08;
      if (kind === 'pearl') { bits.pearl.put(x, y + bob, 0, { color: '#fff4fa' }); bits.halo.put(x, y + bob, 0, { s: 1 + Math.sin(time * 4 + phase) * 0.15, color: '#ffd0ee' }); }
      else if (kind === 'big') { bits.shell.put(x, y + bob, 0, { ry: Math.sin(time + phase) * 0.6, s: 1.05 }); bits.halo.put(x, y + bob, 0, { s: 2.1, color: '#ffd0ee' }); }
      else if (kind === 'air') { bits.bubble.put(x, y + bob, 0, { s: 0.95 + Math.sin(time * 3) * 0.05, color: '#ffffff' }); bits.shine.put(x, y + bob, 0, { color: '#ffffff' }); bits.bubble.put(x + 0.1, y + bob, 0.1, { s: 0.6, color: '#8fffe8' }); }
      else if (kind === 'jelly') {
        const color = ['#ff7ad0', '#a88aff', '#5ad8ff'][Math.floor(phase) % 3]!;
        const beat = 1 + Math.sin(time * 4 + phase) * 0.08;
        bits.jelly.put(x, y, 0, { sx: beat, sy: 2 - beat, sz: beat, color });
        for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) bits.arm.put(x - 0.42 + i * 0.28 + Math.sin(time * 3 + i + j) * 0.09, y - 0.1 - j * 0.5, 0.1, { rz: Math.sin(time * 3 + i + j) * 0.3, color });
      } else if (kind === 'mine') {
        const wall = cave.wall(x);
        const end = y > (wall.top + wall.bottom) / 2 ? wall.top : wall.bottom;
        for (let i = 1; i < 6; i++) bits.chain.put(x, y + ((end - y) * i) / 5.5, 0);
        bits.mine.put(x, y + bob, 0, { rz: Math.sin(time + phase) * 0.2 });
      } else if (kind === 'fish') bits.fish.put(x, y, 0, { rz: Math.sin(time * 9 + phase) * 0.08, ry: Math.sin(time * 9 + phase) * 0.16, s: 1.05 });
      else if (kind === 'chest') bits.chest.put(x, y - 0.6, 0.3, { ry: 0.2, rz: Math.sin(time * 6) * 0.03, s: 1.05 });
      else if (kind === 'torpedo') { bits.torpedo.put(x, y + bob, 0, { ry: time * 2 }); bits.bubble.put(x, y + bob, 0, { s: 0.85, color: '#ffb0a0' }); }
      else if (kind === 'shield') { bits.bubble.put(x, y + bob, 0, { s: 0.7 + Math.sin(time * 5) * 0.05, color: '#7ae8ff' }); bits.pearl.put(x, y + bob, 0, { s: 1.4, color: '#7ae8ff' }); }
      else {
        const wall = cave.wall(x);
        const down = y < (wall.top + wall.bottom) / 2;
        bits.spike.put(x, y, 0, { rx: down ? 0 : Math.PI, sy: thing.size / 2 + 0.25, color: PAINT[zoneOf(x)]!.edge });
      }
    }
    for (const shot of cave.shots) bits.torpedo.put(shot.x, shot.y, 0, { rx: time * 14 });
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, cave, time } = this;
    const part = Math.max(0, cave.x / PLACE);
    const zone = Math.floor(part);
    world.blend(MOODS[zone % 4]!, MOODS[(zone + 1) % 4]!, clamp((part - zone - 0.92) / 0.08, 0, 1));
    const tall = view.height > view.width;
    const cx = cave.x + (tall ? 1.9 : 5);
    world.begin();
    this.walls(cx - (tall ? 10 : 18), cx + (tall ? 11 : 19), time);
    this.far(cx, time);
    this.items(cx, time);
    const { group, prop } = this.sub;
    group.position.set(cave.x, cave.y, 0);
    group.rotation.set(0, this.show ? -0.5 : -0.18, cave.over ? -0.5 : cave.vy * 0.055);
    group.scale.setScalar(1.02);
    group.visible = cave.over || cave.safe <= 0 || Math.floor(time * 14) % 2 === 0;
    prop.rotation.x = time * (cave.up ? 26 : 12);
    if (cave.shield) world.bits.bubble.put(cave.x, cave.y, 0, { s: 1.35 + Math.sin(time * 5) * 0.04, color: '#7ae8ff' });
    world.bits.lamp.put(cave.x + 4.1, cave.y + cave.vy * 0.2, 0, { sx: 6.4, sy: 2.3, sz: 1.5, rz: cave.vy * 0.05, color: '#fff3a8' });
    world.flush();
    this.sparks.render();
    const jolt = this.shake.offset();
    const [jx, jy] = [jolt.x * 0.02, jolt.y * 0.02];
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
    const w = Math.min(250, view.width - 150);
    const [bx, by] = [view.width / 2 - w / 2, view.top + 12 + (this.api.party ? 34 : 0)];
    roundRect(ctx, bx, by, w, 20, 10, 'rgba(3,26,43,.75)');
    roundRect(ctx, bx + 3, by + 3, Math.max(14, (w - 6) * clamp(cave.air, 0, 1)), 14, 7, cave.air < 0.3 && Math.sin(time * 12) > 0 ? '#ff6f9c' : '#7affe0');
    if (cave.ammo > 0) text(ctx, `Torpedos ${cave.ammo}`, view.width / 2, by + 36, 17, '#ffb0a0');
    if (!cave.started) text(ctx, 'Mantén para subir, suelta para bajar', view.width / 2, view.height - 40, tall ? 21 : 27, '#fff');
    this.popups.render(ctx);
  }
}
