import { BaseScene, clamp, damp, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { Feast, isBad, MOST, TOP } from './feast';
import type { Drop, FeastEvent } from './feast';
import { granny, MOODS, PLACES, Street, Waiter } from './models';

const INK = '#141414';
const YELLOW = '#ffd21f';
const WORDS = ['¡ÑAM!', '¡PLOF!', '¡CRUNCH!', '¡YUM!', '¡TOMA!'] as const;
const WALL = -2.6;

/** La abuela ha frito de más. Que no caiga ni una. */
export class LluviaDeCroquetasScene extends BaseScene {
  readonly feast: Feast;
  readonly world = new Street();
  private readonly hero: Waiter;
  private readonly granny = granny();
  private readonly sparks = new Sparks(this.world.scene, { max: 240 });
  private readonly show: boolean;
  private phase = 0;
  private place = 0;
  private banner = 2.2;
  private bend = 0;
  private cheer = [0, 0];
  private stains: { x: number; t: number }[] = [];

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    const { width, height } = api.view;
    this.feast = new Feast(api.seed, height > width, Object.fromEntries(['legs', 'plate', 'cloth', 'power', 'tip'].map((id) => [id, api.upgrade(id)])));
    this.hero = new Waiter(api.skin);
    this.world.scene.add(this.hero.group, this.granny.group);
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type === 'up' || type === 'cancel') return;
    const spot = this.world.floorAt(this.api.view, x, Math.max(y, this.api.view.height * 0.6), 0);
    // Solo importa a qué lado está el dedo, así que se mide a la altura del suelo.
    if (spot) this.feast.goal = (x / this.api.view.width - 0.5) * this.span();
  }

  /** Anchura del mundo que se ve a la altura de quien corre. */
  private span() {
    const { view } = this.api;
    const [a, b] = [this.world.project(view, 0, 1, 0).x, this.world.project(view, 1, 1, 0).x];
    return view.width / Math.max(1, b - a);
  }

  protected action(_: string, down: boolean) {
    if (down) this.feast.goal = null;
  }

  private autopilot() {
    const { feast } = this;
    feast.lives = 4;
    const next = feast.drops.filter((drop) => !isBad(drop.kind)).toSorted((a, b) => a.y - b.y)[0];
    const goal = feast.pile.length > 11 ? feast.wide : (next?.x ?? feast.granny);
    feast.goal = damp(feast.goal ?? 0, goal, 5, 1 / 60);
  }

  protected step(dt: number) {
    const { feast, api } = this;
    if (this.show) this.autopilot();
    feast.steer = Number(api.isHeld('right')) - Number(api.isHeld('left'));
    feast.step(dt);
    this.score = feast.score;
    for (const event of feast.events.splice(0)) this.react(event);
  }

  private react({ type, x, y, value = 0, kind }: FeastEvent) {
    const { api, sparks, feast } = this;
    const { view } = api;
    const pop = (message: string, color: string, size: number, up = 1) => {
      const spot = this.world.project(view, x, y + up, 0);
      this.popups.add(clamp(spot.x, 90, view.width - 90), spot.y, message, color, size);
    };
    const burst = (count: number, color: string[], speed = 4, up = 4) => sparks.burst(x, y, 0.2, { count, color, speed, size: 0.16, up });
    if (type === 'catch') { api.play('catch', 0.8 + feast.pile.length * 0.05); burst(5, ['#e8ac58', '#ffe0a0'], 2.5, 3); if (feast.pile.length % 5 === 0) pop(`¡Pila de ${feast.pile.length}!`, YELLOW, 32); else if (this.rng() < 0.2) pop(WORDS[Math.floor(this.rng() * 5)]!, '#fff', 28); }
    else if (type === 'golden') { api.play('coin'); pop('¡DE ORO!', YELLOW, 42); burst(20, [YELLOW, '#fff6b0'], 5, 6); }
    else if (type === 'full') { api.play('tap'); pop('¡A servir!', '#fff', 30); }
    else if (type === 'miss') { api.play('hit', 1.2); this.shake.add(7); pop('¡CHOF!', '#ffb0a0', 34); burst(12, ['#f4dca0', '#c87f2c'], 4, 4); this.stains.push({ x, t: 4 }); }
    else if (type === 'bonk') { api.play('hit', 0.7); this.shake.add(16); pop(kind === 'cactus' ? '¡AY!' : kind === 'pot' ? '¡CLONC!' : '¡PAF!', '#ff8a80', 52); burst(34, ['#e8ac58', '#c87f2c', '#ffffff'], 7, 7); }
    else if (type === 'serve') {
      api.play('lap', 0.9 + Math.min(value, 60) * 0.006);
      pop(`+${value}`, YELLOW, 34 + Math.min(value, 50) * 0.6, 2);
      burst(16 + Math.min(value, 40), ['#e8ac58', YELLOW, '#ffffff'], 5, 7);
      this.cheer[x > 0 ? 1 : 0] = 1.4;
    } else if (type === 'round') {
      this.banner = 2.6;
      this.place = (feast.round - 1) % 4;
      this.stains = [];
      api.play('win');
      this.popups.add(view.width / 2, view.height * 0.58, `¡Tanda servida! +${value}`, YELLOW, 38);
    } else if (type === 'cloth') { api.play('boost'); pop('¡LIMPIO!', '#a8e4ff', 36); }
    else if (type === 'magnet') { api.play('boost'); pop('¡IMÁN!', '#ffb0a0', 36); }
    else if (type === 'coffee') { api.play('boost', 1.3); pop('¡CAFÉ!', '#ffe0b0', 36); }
    else this.finale();
  }

  private finale() {
    const { counts, score, round } = this.feast;
    this.end('¡Cocina cerrada!', {
      delay: 0.9, score, coins: counts.crumbs, counts: { ...counts, place: round },
      detail: counts.tower === 0 ? 'Lleva la pila a cualquiera de las dos mesas: ahí es donde puntúa.' : undefined,
      stats: [{ label: 'Atrapadas', value: String(counts.caught) }, { label: 'Pila más alta', value: String(counts.tower) }, { label: 'Tanda', value: String(round) }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    const { feast } = this;
    this.phase += Math.abs(feast.vx) * dt * 2.1;
    this.bend = damp(this.bend, -feast.vx * 0.012, 5, dt);
    this.banner = Math.max(0, this.banner - dt);
    this.cheer = this.cheer.map((one) => Math.max(0, one - dt));
    for (const stain of this.stains) stain.t -= dt;
    this.stains = this.stains.filter((stain) => stain.t > 0);
  }

  override hud() {
    const { lives, served, need, round } = this.feast;
    return [...this.scoreHud('Puntos'), { label: `Tanda ${round}`, value: `${Math.min(served, need)}/${need}` }, { label: 'Manteles', value: '●'.repeat(lives) || '–', hot: lives === 1 }];
  }

  /** La fachada con sus balcones; cambia de barrio en cada tanda. */
  private street(time: number) {
    const { bits } = this.world;
    const { feast, place } = this;
    const { wall, trim, door, floor, awning } = PLACES[place]!;
    for (let i = -8; i <= 8; i++) for (let k = -1; k < 11; k++) bits.tile.put(i * 1.84, 0, k * 1.84 - 1, { color: floor[(((i + k) % 2) + 2) % 2]! });
    const beach = place === 2;
    bits.wall.put(0, beach ? 3.1 : 14, WALL - 1.2, { sx: 32, sy: beach ? 6.6 : 28, sz: 2, color: beach ? '#c8904a' : wall });
    if (beach) {
      for (const k of [-1, 1]) {
        bits.palm.put(k * (feast.wide + 1.9), 0, WALL + 1, { rz: -k * 0.08 + Math.sin(time) * 0.02, ry: k });
        bits.umbrella.put(k * (feast.wide - 0.4), 0, -1.6);
      }
    }
    bits.wall.put(0, 5, WALL - 0.12, { sx: 32, sy: 0.3, sz: 0.3, color: trim });
    // La balconada larga por donde pasea la abuela.
    bits.wall.put(0, TOP - 1.2, WALL + 0.9, { sx: feast.wide * 2 + 3, sy: 0.24, sz: 2, color: trim });
    for (let i = 0, n = feast.wide * 2 + 3; i < n; i++) bits.rail.put(i - n / 2 + 0.5, TOP - 1.1, WALL + 1.85);
    for (let i = 0; i < 6; i++) bits.pot.put((i - 2.5) * (feast.wide * 0.42), TOP - 0.06, WALL + 1.95, { color: ['#ff7ab0', '#ffffff', '#ffd21f'][i % 3]!, s: 0.8 });
    for (let i = -3; i <= 3; i++) {
      const x = i * 3.4;
      if (i) {
        bits.window.put(x, 2.8, WALL - 0.16, { color: trim });
        for (const k of [-1, 1]) bits.shutter.put(x + k * 1.08, 2.8, WALL - 0.12, { color: door });
        bits.pot.put(x - 0.4, 1.62, WALL + 0.1, { color: '#ffe0a0', s: 0.85 });
        bits.pot.put(x + 0.4, 1.62, WALL + 0.1, { color: '#ffffff', s: 0.85 });
      } else {
        bits.door.put(x, 0, WALL - 0.12, { color: door });
        for (let s = 0; s < 8; s++) bits.stripe.put(x - 1.57 + s * 0.45, 3.65, WALL + 0.1, { color: s % 2 ? '#ffffff' : awning });
      }
      if (beach) continue;
      bits.window.put(x, TOP + 0.5, WALL - 0.16, { color: trim });
      for (const k of [-1, 1]) bits.shutter.put(x + k * 1.08, TOP + 0.5, WALL - 0.12, { color: door });
      for (const y of [12, 15.6, 19.2]) bits.window.put(x, y, WALL - 0.16, { color: trim });
    }
    if (place === 0) {
      bits.line.put(0, 5.15, WALL + 1.4, { sx: 26 });
      for (let i = -5; i <= 5; i++) if (i % 4 !== 3) bits.cloth.put(i * 1.35, 5.15, WALL + 1.4, { color: ['#ffffff', '#ff9ab0', '#8ad0f0', '#ffe08a'][(i + 8) % 4]!, sx: 0.8 + ((i + 9) % 3) * 0.2, sy: 0.7 + ((i + 7) % 4) * 0.12, rx: Math.sin(time * 1.6 + i) * 0.12 });
    }
    if (place === 1 || place === 3) for (let i = 0; i < 26; i++) {
      const x = (i / 25 - 0.5) * 22;
      const y = 5.6 - Math.abs(Math.sin(i * 0.62)) * 0.7;
      bits.bulb.put(x, y, WALL + 2, { color: ['#ffd21f', '#ff5a6a', '#5ae0a0', '#5ab8ff'][i % 4]!, s: 0.9 + Math.sin(time * 5 + i * 1.7) * 0.25 });
      if (place === 1 && i % 2) bits.flag.put(x, y, WALL + 2, { color: ['#ffd21f', '#1c9ad6', '#ffffff'][i % 3]!, rz: Math.sin(time * 2 + i) * 0.15 });
    }
    if (place === 3) {
      for (const k of [-1, 1]) bits.fir.put(k * (feast.wide + 2), 0, -0.6);
      bits.snow.put(0, TOP - 1.03, WALL + 1.2, { sx: (feast.wide * 2 + 3) / 2.4 });
      for (let i = 0; i < 80; i++) bits.flake.put(-11 + ((i * 53) % 220) / 10 + Math.sin(time + i) * 0.4, 11 - ((time * (1 + (i % 3) * 0.3) + i * 0.7) % 11), -2 + (i % 7), { color: '#ffffff' });
    }
  }

  private crowd(time: number) {
    const { bits } = this.world;
    const { feast } = this;
    const { awning } = PLACES[this.place]!;
    for (const k of [0, 1]) {
      const side = k ? 1 : -1;
      const x = side * (feast.wide + 1.15);
      const joy = this.cheer[k]!;
      const hop = Math.abs(Math.sin(time * 11)) * Math.min(joy, 0.5);
      bits.table.put(x, 0, 0.6, { color: k ? '#ffffff' : awning });
      bits.kid.put(x + side * 0.9, hop, -0.4, { ry: -side * 0.5, s: 0.86 });
      (k ? bits.grandpa : bits.kid).put(x - side * 0.35, hop * 0.7, -0.95, { ry: -side * 0.2 });
      if (feast.pile.length > 0) bits.arrow.put(side * (feast.wide + 0.5), 3.6 + Math.sin(time * 6) * 0.25, 0.4, { color: feast.pile.length > 7 ? '#ffd21f' : '#ffffff', s: feast.pile.length > 7 ? 1.1 : 0.75 });
      if (joy > 0) for (let i = 0; i < 4; i++) bits.croqueta.put(x + Math.cos(i * 1.57) * 0.35, 1.36, 0.6 + Math.sin(i * 1.57) * 0.35, { ry: i });
    }
    bits.dog.put(-feast.wide - 2.4, Math.abs(Math.sin(time * 5)) * 0.1 * (feast.pile.length > 3 ? 2 : 0.4), 1.5, { ry: 1.1 });
  }

  private falling(drop: Drop, time: number) {
    const { bits } = this.world;
    const { kind, x, y, angle } = drop;
    const spin = { rz: angle, rx: angle * 0.4 };
    if (kind === 'croqueta') bits.croqueta.put(x, y, 0, { ...spin, s: 1.25 });
    else if (kind === 'golden') { bits.gold.put(x, y, 0, { ...spin, s: 1.25 }); bits.halo.put(x, y, 0, { color: '#fff3a0', s: 1.05 + Math.sin(time * 8) * 0.1 }); }
    else if (kind === 'shoe') bits.shoe.put(x, y, 0, { ...spin, s: 1.15 });
    else if (kind === 'cactus') bits.cactus.put(x, y, 0, { rz: Math.sin(angle) * 0.5, s: 1.15 });
    else if (kind === 'pot') bits.stew.put(x, y, 0, { ...spin, s: 1.1 });
    else {
      bits.halo.put(x, y, 0, { color: kind === 'magnet' ? '#ffb0a0' : kind === 'coffee' ? '#ffe0b0' : '#a8e4ff', s: 1.15 });
      bits[kind === 'cloth' ? 'napkin' : kind].put(x, y, 0, { ry: time * 2, s: 1.2 });
    }
    // Sombra que dice dónde cae: roja si es un trasto.
    const near = clamp(1 - y / TOP, 0, 1);
    bits.ring.put(x, 0.04, 0, { s: 1.25 - near * 0.75, color: isBad(kind) ? '#ff3a3a' : kind === 'golden' ? '#ffd21f' : '#ffffff' });
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, feast, time } = this;
    const { bits } = world;
    world.blend(MOODS[this.place]!, MOODS[this.place]!, 0);
    const { group } = this.hero;
    group.position.set(feast.x, Math.abs(Math.sin(this.phase)) * 0.06, 0);
    group.rotation.set(0, clamp(feast.vx * 0.11, -1, 1), feast.dizzy > 0 ? Math.sin(time * 16) * 0.2 : -feast.lean * 0.5);
    this.hero.run(this.phase, clamp(Math.abs(feast.vx) / 5, 0, 1));
    this.granny.group.position.set(feast.granny, TOP - 1.08, WALL + 1.15);
    this.granny.group.scale.setScalar(1.15);
    this.granny.pan.rotation.x = feast.throwing > 0 ? 0.5 : Math.sin(time * 9) * 0.06;
    world.begin();
    this.street(time);
    this.crowd(time);
    const top = group.position.y + 2.24;
    bits.plate.put(feast.x, top, 0, { rz: this.bend * 1.5 });
    feast.pile.forEach((kind, i) => {
      const floor = Math.floor(i / 3);
      const [off, h] = [this.bend * (floor + 1) ** 1.35 * 0.5 + Math.sin(time * 4 + floor * 0.5) * floor * 0.012, 0.24 + floor * 0.24];
      const k = (i % 3) - 1;
      const turned = floor % 2 === 1;
      bits[kind === 'golden' ? 'gold' : 'croqueta'].put(feast.x + off + (turned ? k * 0.4 : 0), top + h, turned ? 0 : k * 0.4, { ry: turned ? Math.PI / 2 : 0, rz: turned ? 0 : this.bend * 2 });
    });
    for (const drop of feast.drops) this.falling(drop, time);
    for (const stain of this.stains) bits.splat.put(stain.x, 0.03, 0, { s: clamp(stain.t * 2, 0, 1) });
    if (feast.dizzy > 0) for (let i = 0; i < 4; i++) bits.bulb.put(feast.x + Math.cos(time * 7 + i * 1.57) * 0.6, 2.7, Math.sin(time * 7 + i * 1.57) * 0.6, { color: YELLOW, s: 0.7 });
    world.flush();
    this.sparks.render();
    const jolt = this.shake.offset();
    const [jx, jy] = [jolt.x * 0.018 + feast.x * 0.08, jolt.y * 0.018];
    world.light(0, 3, 0);
    const tall = view.height > view.width;
    if (this.show) {
      if (tall) world.aim(view, 46, [feast.x * 0.7, 3.2, 10.5], [feast.x * 0.7, 3.1, 0]);
      else world.aim(view, 40, [feast.x * 0.5 - 2.4, 2.6, 10.8], [feast.x * 0.5 - 2.9, 3.6, 0]);
      return;
    }
    if (tall) world.aim(view, 42, [jx, 5.4 + jy, 22.5], [jx, 3.6 + jy, 0]);
    else world.aim(view, 40, [jx, 4.8 + jy, 15.2], [jx, 4.15 + jy, 0]);
    this.labels(ctx, view, tall);
    this.popups.render(ctx);
  }

  private labels(ctx: CanvasRenderingContext2D, view: View, tall: boolean) {
    const { feast } = this;
    const { width, height, top } = view;
    if (feast.pile.length > 2) {
      const spot = this.world.project(view, feast.x, feast.plateY + 0.5, 0);
      const words = feast.pile.length >= MOST ? 5 : 0;
      roundRect(ctx, clamp(spot.x, 60, width - 60) - 30 - words * 13, spot.y - 34, 60 + words * 26, 36, 10, INK);
      text(ctx, feast.pile.length >= MOST ? `¡A la mesa! ${feast.worth}` : String(feast.worth), clamp(spot.x, 60, width - 60), spot.y - 16, words ? 21 : 26, feast.pile.length > 7 ? YELLOW : '#fff');
    }
    let row = top + 12;
    for (const [left, name, color] of [[feast.magnet, 'Imán', '#ff8a7a'], [feast.coffee, 'Café', '#e8b878']] as const) {
      if (left <= 0) continue;
      roundRect(ctx, 12, row, 108, 24, 5, INK);
      roundRect(ctx, 15, row + 3, Math.max(10, 102 * clamp(left / (6 + this.api.upgrade('power') * 1.2), 0, 1)), 18, 4, color);
      text(ctx, name, 66, row + 13, 14, INK);
      row += 30;
    }
    if (this.banner <= 0) return;
    ctx.globalAlpha = clamp(this.banner * 2.5, 0, 1);
    text(ctx, PLACES[this.place]!.name.toUpperCase(), width / 2, height * 0.4, tall ? 42 : 58, YELLOW);
    text(ctx, feast.round === 1 ? 'Haz pila y llévala a una mesa' : `Sirve ${feast.need} croquetas`, width / 2, height * 0.4 + 42, 23, '#fff');
    ctx.globalAlpha = 1;
  }
}
