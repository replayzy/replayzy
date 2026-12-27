import { BaseScene, clamp, damp, rivalFace, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { Jungle, MOODS, PAINT, Swinger } from './models';
import { PLACE, RIVER, Trail } from './trail';
import type { TrailEvent } from './trail';

const PLACES = ['La selva', 'Las ruinas', 'Las cascadas', 'La noche'] as const;
const GOLD = '#ffd23f';
/** Número estable a partir de una posición, para repartir el decorado. */
const hash = (n: number) => Math.abs(Math.sin(n * 127.1) * 43758.5) % 1;

/** Mantén para agarrarte a la liana y suelta en el momento justo. */
export class LianaScene extends BaseScene {
  readonly world = new Jungle();
  readonly trail: Trail;
  private readonly hero: Swinger;
  private readonly sparks = new Sparks(this.world.scene, { max: 220 });
  private readonly show: boolean;
  private eye = { x: 3, y: 0 };
  private place = 0;
  private boom = 0;
  private log = { x: -99, t: 0 };

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.trail = new Trail(api.seed, Object.fromEntries(['grip', 'leaf', 'magnet', 'log', 'gold'].map((id) => [id, api.upgrade(id)])));
    this.hero = new Swinger(api.skin);
    this.world.scene.add(this.hero.group);
  }

  protected pointer({ type }: PointerInput) {
    if (type === 'down') this.trail.hold();
    else if (type !== 'move') this.trail.release();
  }

  protected action(_: string, down: boolean) {
    if (down) this.trail.hold();
    else this.trail.release();
  }

  protected step(dt: number) {
    const { trail } = this;
    trail.step(dt);
    this.score = trail.score;
    for (const event of trail.events.splice(0)) this.react(event);
    const place = Math.floor(trail.far / PLACE);
    if (place > this.place) {
      this.place = place;
      this.say(PLACES[place % 4]!, '#ffffff', 44);
      this.api.play('win', 1.1);
    }
  }

  private react({ type, x, y }: TrailEvent) {
    const { api, sparks, trail } = this;
    const burst = (count: number, color: string[], speed = 4, up = 3) => sparks.burst(x, y, 0.3, { count, color, speed, size: 0.16, up });
    if (type === 'grab') { api.play('catch', 0.9 + (trail.counts.vines % 5) * 0.07); burst(6, ['#8fcf5a', '#4f9a4a'], 3, 1); }
    else if (type === 'jump') api.play('jump', 0.9);
    else if (type === 'perfect') { api.play('jump', 1.2); this.pop(x, y + 1.6, '¡Perfecto!', GOLD); burst(12, [GOLD, '#fff']); }
    else if (type === 'mango') { api.play('coin', 0.9 + (trail.counts.mangos % 7) * 0.07); burst(6, ['#ffa928', '#f2553a'], 3, 2); }
    else if (type === 'gold') { api.play('win', 1.4); this.pop(x, y + 1, '+5 mangos', GOLD); burst(20, [GOLD, '#fff']); }
    else if (type === 'barrel') { api.play('hit', 1.6); this.pop(x, y + 2.2, '¡Toca para salir!', '#fff'); }
    else if (type === 'fire') { api.play('boost', 1.3); this.boom = 1; this.shake.add(9); burst(30, ['#ffffff', '#ffd23f', '#c98246'], 7, 4); }
    else if (type === 'hippo') { api.play('bounce'); this.pop(x, y + 2, '¡Hipopótamo!', '#e6ccff'); burst(24, ['#ffffff', '#8fd3c4'], 5, 6); }
    else if (type === 'wasps') { api.play('hit', 1.5); this.pop(x, y + 1.4, '¡Avispas!', '#ffc21f'); this.shake.add(7); }
    else if (type === 'leaf') { api.play('boost'); this.say('¡A planear!', '#a8f07a', 34); }
    else if (type === 'magnet') { api.play('boost'); this.say('¡Imán de mangos!', '#ff8a7a', 34); }
    else {
      burst(40, ['#ffffff', '#8fd3c4', PAINT[this.place % 4]!.water], 6, 9);
      api.play('hit', 0.7);
      if (type === 'log') { this.log = { x, t: 1 }; this.pop(x, y + 2, '¡Menos mal el tronco!', GOLD); }
      else this.finale();
    }
  }

  private finale() {
    const { counts, far } = this.trail;
    const metres = Math.max(0, Math.floor(far));
    this.end('¡Chapuzón!', {
      delay: 1.2, score: this.score, coins: counts.mangos + Math.floor(metres / 12), counts: { ...counts, metres, place: this.place },
      detail: metres < 40 ? 'Suelta cuando la liana suba hacia delante, no abajo del todo.' : undefined,
      stats: [{ label: 'Metros', value: String(metres) }, { label: 'Mangos', value: String(counts.mangos) }, { label: 'Paraje', value: PLACES[this.place % 4]! }],
    });
  }

  private say(message: string, color: string, size: number) {
    this.popups.add(this.api.view.width / 2, this.api.view.height * 0.3, message, color, size);
  }
  private pop(x: number, y: number, message: string, color: string) {
    const spot = this.world.project(this.api.view, x, y, 0);
    this.popups.add(clamp(spot.x, 90, this.api.view.width - 90), spot.y, message, color, 24);
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    const { trail } = this;
    const tall = this.api.view.height > this.api.view.width;
    this.eye.x = damp(this.eye.x, trail.x + (tall ? 1.6 : 4.4) + clamp(trail.vx * 0.1, -1, 1.8), 5, dt);
    this.eye.y = damp(this.eye.y, clamp(trail.y - 2, -1, 5) * 0.45, 3, dt);
    this.boom = damp(this.boom, 0, 6, dt);
    this.log.t = Math.max(0, this.log.t - dt * 0.8);
  }

  ghost() {
    return [Math.round(this.trail.x * 10) / 10, Math.round(this.trail.y * 10) / 10];
  }

  override hud() {
    return [...this.scoreHud(), { label: 'Mangos', value: String(this.trail.counts.mangos) }];
  }

  /** El paraje: cada franja del camino decide su decorado por su posición. */
  private scenery(time: number) {
    const { bits } = this.world;
    const cx = this.eye.x;
    const here = PAINT[Math.max(0, Math.floor(cx / PLACE)) % 4]!;
    bits.water.put(cx, RIVER - 0.35, -4, { color: here.water });
    for (let i = 0; i < 44; i++) {
      const x = cx - 26 + ((((i * 5.3 - cx) % 56) + 56) % 56);
      bits.ripple.put(x + Math.sin(time * 0.8 + i) * 0.4, RIVER - 0.17, 4 - (i * 2.7) % 15, { s: 0.6 + (i % 3) * 0.35, sy: 1, color: '#ffffff' });
    }
    for (let k = Math.floor((cx - 34) / 3.4); k * 3.4 < cx + 38; k++) {
      const h = hash(k);
      const x = k * 3.4 + h * 1.6;
      const zone = Math.max(0, Math.floor((x + hash(k + 9) * 16 - 8) / PLACE)) % 4;
      const paint = PAINT[zone]!;
      const z = -9 - hash(k + 3) * 5;
      // Bosque del fondo, en dos filas.
      bits.bank.put(x, RIVER - 0.7, -8.4 - h * 1.5, { ry: k, s: 0.75 + h * 0.4, color: paint.dark });
      if (zone !== 2 || k % 3 === 0) {
        const tall = 12 + h * 5;
        bits.trunk.put(x, RIVER - 0.5, z, { sx: 0.7 + h * 0.5, sz: 0.7 + h * 0.5, sy: tall, rz: (h - 0.5) * 0.12, color: paint.trunk });
        bits.root.put(x, RIVER - 0.5, z + 0.5, { ry: k, color: paint.trunk });
        bits.crown.put(x, RIVER + tall, z, { ry: k, s: 1 + h * 0.5, color: k % 2 ? paint.leaf : paint.dark });
      }
      bits.crown.put(x * 1 + 1.5, RIVER + 5.4 + h * 7, -20 - h * 4, { ry: k * 2, s: 1.8 + h * 0.8, color: paint.far });
      bits.fern.put(x + 1.4, RIVER + 0.4, -6.6 - h, { ry: k, s: 0.9 + h * 0.6, color: k % 2 ? paint.leaf : paint.dark });
      // Techo de hojas del que cuelga todo.
      bits.roof.put(x, 10.4 + hash(k + 5) * 0.9, -1.8 - h * 1.4, { ry: k, s: 0.9 + h * 0.45, color: k % 3 ? paint.dark : paint.leaf });
      if (k % 4 === 0) bits.fern.put(x, RIVER - 0.4, 6.4 + h, { ry: k, s: 1.5, color: paint.dark });
      if (zone === 0 && k % 9 === 0) bits.bird.put(x + Math.sin(time * 0.5 + k) * 4, 5 + h * 3, -6, { rz: Math.sin(time * 8 + k) * 0.3, ry: Math.cos(time * 0.5 + k) > 0 ? 0 : Math.PI, color: ['#ff5a3a', '#2f9fd8', '#ffd23f'][k % 27 / 9 | 0] ?? '#ff5a3a' });
      if (zone === 1) {
        if (((k % 9) + 9) % 9 === 4) bits.stone.put(x, RIVER, -17, { s: 1.05 });
        else if (((k % 5) + 5) % 5 === 1) bits.idol.put(x, RIVER - 0.2, -6.4, { ry: (h - 0.5) * 0.8 });
        else if (k % 2) bits.column.put(x, RIVER - 0.4, -7.4 - h, { rz: (h - 0.5) * 0.16, sy: 0.7 + h * 0.6, color: '#d9bd8c' });
      } else if (zone === 2 && ((k % 5) + 5) % 5 === 2) {
        bits.cliff.put(x, 0.4, -13, { color: '#7a8f9a' });
        bits.fall.put(x, 0.8, -10.8, { color: '#d8f6ff' });
        for (let i = 0; i < 9; i++) bits.streak.put(x - 1.4 + i * 0.35, 7.5 - ((time * 9 + i * 3.7 + k) % 14), -10.4, { color: i % 2 ? '#ffffff' : '#8fdcf5' });
        for (let i = 0; i < 4; i++) bits.foam.put(x - 1.8 + i * 1.2, RIVER + Math.sin(time * 5 + i) * 0.2, -10, { color: '#ffffff' });
      } else if (zone === 3) {
        bits.shroom.put(x + 0.8, RIVER + 0.3, -6 - h * 2, { s: 0.8 + h, color: ['#58f0d8', '#ff7ad0', '#a88aff'][((k % 3) + 3) % 3]! });
        for (let i = 0; i < 2; i++) bits.fly.put(x + Math.sin(time + i * 3 + k) * 1.6, -2 + h * 8 + Math.sin(time * 1.4 + k + i) * 1.2, -3 - i * 2, { s: 1 + Math.sin(time * 5 + k + i) * 0.4, color: '#e8ff8a' });
      }
    }
    const night = this.place % 4 === 3;
    bits.sun.put(cx + 9, 9, -44, { s: night ? 4 : 6.5, color: night ? '#f2f4ff' : '#fff6d0' });
  }

  private rope(ax: number, ay: number, bx: number, by: number, color: string, z = 0) {
    this.world.bits.vine.put((ax + bx) / 2, (ay + by) / 2, z, { sy: Math.hypot(bx - ax, by - ay), rz: Math.atan2(ax - bx, by - ay), color });
  }

  private props(time: number) {
    const { bits } = this.world;
    const { trail } = this;
    for (const hook of trail.hooks) {
      if (Math.abs(hook.x - this.eye.x) > 24) continue;
      if (hook.barrel) {
        const mine = trail.barrel?.hook === hook;
        const aim = mine ? trail.aim : 0.8;
        bits.barrel.put(hook.x, hook.y + (mine ? 0 : Math.sin(time * 2 + hook.x) * 0.25), 0, { rz: aim - Math.PI / 2, s: 1.15 + (mine ? Math.sin(time * 16) * 0.03 : 0) });
        continue;
      }
      const paint = PAINT[Math.max(0, Math.floor(hook.x / PLACE)) % 4]!;
      bits.knot.put(hook.x, hook.y + 0.1, 0, { color: paint.trunk, ry: hook.x });
      for (const a of [0.5, 2.5, 4.2]) bits.leaf.put(hook.x, hook.y + 0.2, 0, { ry: a, rz: -0.35, color: paint.leaf });
      this.rope(hook.x, 11, hook.x, hook.y, '#5f9a3a');
      if (trail.grip?.hook === hook && !this.over) continue;
      const sway = Math.sin(time * 1.4 + hook.x) * 0.35;
      this.rope(hook.x, hook.y, hook.x + sway * 0.4, hook.y - 2.1, '#8fcf5a');
      this.rope(hook.x + sway * 0.4, hook.y - 2.1, hook.x + sway, hook.y - 4, '#7fc04a');
      for (let i = 1; i < 4; i++) bits.leaf.put(hook.x + sway * 0.25 * i, hook.y - i * 1.1, 0.05, { ry: i * 2.4, rz: -0.5, s: 0.7, color: paint.leaf });
    }
    for (const mango of trail.mangos) if (Math.abs(mango.x - this.eye.x) < 24) {
      const y = mango.y + Math.sin(time * 3 + mango.x) * 0.1;
      (mango.gold ? bits.gold : bits.mango).put(mango.x, y, 0, { ry: time * 2, s: mango.gold ? 1.1 : 1.15 });
      if (mango.gold) bits.shine.put(mango.x, y, -0.2, { rz: time, s: 0.8 + Math.sin(time * 5) * 0.2 });
    }
    for (const thing of trail.things) {
      if (Math.abs(thing.x - this.eye.x) > 24) continue;
      const bob = Math.sin(time * 2.4 + thing.x) * 0.14;
      if (thing.kind === 'hippo') bits.hippo.put(thing.x, RIVER - 0.1 + bob - (thing.used ? 1.4 : 0), 0, { ry: -0.35 });
      else if (thing.used) continue;
      else if (thing.kind === 'wasps') {
        bits.hive.put(thing.x, thing.y + bob, 0, { s: 1.05 });
        for (let i = 0; i < 5; i++) bits.wasp.put(thing.x + Math.cos(time * 4 + i * 1.26) * 1.15, thing.y + bob + Math.sin(time * 5 + i * 2) * 0.7, Math.sin(time * 4 + i * 1.26) * 0.8, { ry: -time * 4 - i * 1.26 - 1.57 });
      } else {
        bits.power.put(thing.x, thing.y + bob, 0, { s: 1.15 + Math.sin(time * 5) * 0.06, color: thing.kind === 'leaf' ? '#c8ff9a' : '#ffb0a0' });
        (thing.kind === 'leaf' ? bits.bigleaf : bits.magnet).put(thing.x, thing.y + bob, 0, { ry: time * 2 });
      }
    }
    if (this.log.t > 0) bits.log.put(this.log.x, RIVER + Math.sin(this.log.t * 3) * 0.3, 0);
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, trail, time } = this;
    const part = Math.max(0, this.eye.x / PLACE);
    const zone = Math.floor(part);
    world.blend(MOODS[zone % 4]!, MOODS[(zone + 1) % 4]!, clamp((part - zone - 0.9) / 0.1, 0, 1));
    world.begin();
    this.scenery(time);
    this.props(time);
    const { group } = this.hero;
    const { grip } = trail;
    const drowned = this.over;
    group.visible = !drowned && !trail.barrel;
    let turn = clamp(-trail.vx / 40, -0.5, 0.5) * (trail.glide > 0 ? 0.4 : 1);
    if (grip) {
      turn = Math.atan2(trail.x - grip.hook.x, grip.hook.y - trail.y);
      this.rope(grip.hook.x, grip.hook.y, trail.x - Math.sin(turn) * 1.2, trail.y + Math.cos(turn) * 1.2, '#a8e06a');
    }
    group.position.set(trail.x, trail.y, 0);
    group.rotation.set(0, 0.45, grip ? turn : turn + (trail.dizzy > 0 ? time * 20 : 0));
    group.scale.setScalar(1.25);
    this.hero.pose(grip ? 'swing' : trail.glide > 0 ? 'glide' : 'fly', time, clamp(trail.vx * 0.03, -0.6, 0.6));
    if (trail.magnet > 0) world.bits.power.put(trail.x, trail.y, 0, { s: 2 + Math.sin(time * 9) * 0.12, color: '#ff9a8a' });
    if (this.boom > 0.1) world.bits.foam.put(trail.x - 1, trail.y - 1, 0, { s: this.boom * 2, color: '#ffffff' });
    world.flush();
    this.sparks.render();
    const jolt = this.shake.offset();
    const [x, y] = [this.eye.x + jolt.x * 0.02, this.eye.y + jolt.y * 0.02];
    world.light(x, 0, 0);
    const tall = view.height > view.width;
    if (this.show) {
      if (tall) world.aim(view, 34, [3.4, 3.4, 13], [3, -2.6, 0]);
      else world.aim(view, 38, [1.4, 2.2, 14], [0, 1.4, 0]);
      return;
    }
    if (tall) world.aim(view, 36, [x + 1, y + 2.4, 22], [x, y * 0.7 + 1.9, 0]);
    else world.aim(view, 41, [x + 1.5, y + 2, 21.5], [x, y * 0.7 + 1.4, 0]);
    for (const rival of this.api.rivals()) {
      const spot = world.project(view, rival.pos[0] ?? 0, rival.pos[1] ?? 0, 0);
      if (spot.ahead) rivalFace(ctx, rival, spot.x, spot.y, 17);
    }
    let row = view.top + 10;
    for (const [left, full, name, color] of [[trail.glide, 7 + this.api.upgrade('leaf') * 1.3, 'Planeo', '#7fd85a'], [trail.magnet, 9 + this.api.upgrade('magnet') * 1.6, 'Imán', '#ff8a7a']] as const) {
      if (left <= 0) continue;
      roundRect(ctx, 14, row, 132, 24, 12, 'rgba(12,42,39,.85)');
      roundRect(ctx, 17, row + 3, Math.max(18, 126 * clamp(left / full, 0, 1)), 18, 9, color);
      text(ctx, name, 80, row + 12.5, 13, '#0c2a27');
      row += 30;
    }
    if (!trail.started) text(ctx, 'Mantén para agarrarte, suelta para volar', view.width / 2, view.height - 40, tall ? 21 : 26, '#fff');
    this.popups.render(ctx);
  }
}
