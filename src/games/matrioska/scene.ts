import { BaseScene, circle, clamp, damp, lerp, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { DOLLS, GUEST_NAMES, Market, MOODS, PLACES } from './models';
import { advise, Shop, SIZE } from './shop';
import type { ShopEvent, Tool } from './shop';

const LINE = '#2b1a2e';
const GOLD = '#f6c445';
const CREAM = '#fff3d6';
const GAP = 1.14;
const X = (x: number) => (x - (SIZE - 1) / 2) * GAP;
interface Body { x: number; y: number; pop: number; open: number }
interface Leaving { level: number; x: number; y: number; tx: number; ty: number; t: number; sold: boolean }
const BUTTONS: readonly { id: Tool; label: string }[] = [{ id: 'saw', label: 'Sierra' }, { id: 'undo', label: 'Deshacer' }];

/** Tienda de matrioskas en 3D: junta muñecas iguales y sirve la que pide cada cliente. */
export class MatrioskaScene extends BaseScene {
  readonly shop: Shop;
  readonly world: Market;
  private readonly sparks: Sparks;
  private readonly show: boolean;
  private readonly bodies = new Map<number, Body>();
  private leaving: Leaving[] = [];
  private from: { x: number; y: number } | null = null;
  private sawing = false;
  private note = { text: '', t: 0 };
  /** Cliente: entra por la derecha, espera y se va por la izquierda. */
  guest = { kind: 0, x: 6, joy: 0 };
  private going: { kind: number; x: number } | null = null;
  private mood = 0;
  private wait = 0.6;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.shop = new Shop(this.rng, { saw: api.upgrade('saw'), undo: api.upgrade('undo'), pine: api.upgrade('pine'), tip: api.upgrade('tip') });
    this.world = new Market(api.skin);
    this.sparks = new Sparks(this.world.scene, { max: 300 });
    this.guest.kind = Math.floor(this.rng() * GUEST_NAMES.length);
  }

  private get tall() { return this.api.view.height > this.api.view.width; }
  private get place() { return Math.min(3, Math.floor(this.shop.served / 6)); }

  private button(i: number) {
    const { width, height, bottom } = this.api.view;
    return this.tall ? { x: width / 2 + (i - 0.5) * 152, y: height - bottom - 32, w: 142 } : { x: width - 80, y: height / 2 + (i - 0.5) * 60, w: 136 };
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type === 'down') {
      const index = BUTTONS.findIndex((_, i) => Math.abs(x - this.button(i).x) < this.button(i).w / 2 && Math.abs(y - this.button(i).y) < 26);
      if (index >= 0) this.press(BUTTONS[index]!.id);
      else this.from = { x, y };
    } else if (type === 'move' && this.from) {
      const [dx, dy] = [x - this.from.x, y - this.from.y];
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 34) return;
      this.from = null;
      if (Math.abs(dx) > Math.abs(dy)) this.slide(Math.sign(dx), 0);
      else this.slide(0, Math.sign(dy));
    } else if (type === 'up' && this.from) {
      this.from = null;
      this.tap(x, y);
    } else if (type === 'cancel') this.from = null;
  }

  protected action(action: string, down: boolean) {
    if (!down) return;
    if (action === 'saw' || action === 'undo') this.press(action);
    else if (action === 'serve') {
      const doll = this.shop.dolls.find(({ level }) => level === this.shop.order);
      if (doll) this.shop.deliver(doll.x, doll.y);
      else this.api.play('hit', 1.5);
    } else {
      const way = ({ left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] } as Record<string, [number, number]>)[action];
      if (way) this.slide(...way);
    }
  }

  private say(message: string) { this.note = { text: message, t: 1.8 }; }

  private press(id: Tool) {
    const { shop, api } = this;
    if (this.over) return;
    if (shop.tools[id] < 1) {
      api.play('hit', 1.4);
      this.say('Cada 3 encargos te regalan una');
    } else if (id === 'saw') {
      this.sawing = !this.sawing;
      api.play('tap');
      if (this.sawing) this.say('Toca lo que quieras quitar');
    } else if (shop.undo()) {
      this.sawing = false;
      api.play('tap', 0.6);
    } else {
      api.play('hit', 1.4);
      this.say('No hay nada que deshacer');
    }
  }

  private tap(px: number, py: number) {
    const at = this.world.floorAt(this.api.view, px, py, 0.35);
    if (!at) return;
    const [x, y] = [Math.round(at.x / GAP + (SIZE - 1) / 2), Math.round(at.z / GAP + (SIZE - 1) / 2)];
    if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
    if (this.sawing) {
      if (this.shop.saw(x, y)) this.sawing = false;
      return;
    }
    if (!this.shop.deliver(x, y) && this.shop.find(x, y)) this.say(`Piden la muñeca número ${this.shop.order}`);
  }

  private slide(dx: number, dy: number) {
    if (this.over) return;
    this.sawing = false;
    if (this.shop.slide(dx, dy)) this.api.play('tap', 0.8);
  }

  protected step(dt: number) {
    const { shop } = this;
    if (this.show) {
      this.wait -= dt;
      if (this.wait <= 0) {
        this.wait = 0.42;
        const ready = shop.dolls.find(({ level }) => level === shop.order);
        const way = advise(shop);
        if (ready) shop.deliver(ready.x, ready.y);
        else if (way) shop.slide(...way);
        else if (shop.dolls[0]) shop.saw(shop.dolls[0].x, shop.dolls[0].y);
      }
    }
    for (const event of shop.events.splice(0)) this.react(event);
    this.score = shop.score;
  }

  private react(event: ShopEvent) {
    const { api, sparks, shop } = this;
    if (event.type === 'stuck') {
      if (!this.show) this.finale();
      return;
    }
    if (event.type === 'new') {
      this.say(`¡Muñeca nueva: la ${event.level}!`);
      api.play('coin');
      return;
    }
    if (event.type === 'gift') {
      this.say(event.tool === 'saw' ? '¡Te regalan una sierra!' : '¡Te regalan un deshacer!');
      return;
    }
    const [x, z] = [X(event.x), X(event.y)];
    if (event.type === 'merge') {
      const body = this.bodies.get(event.from.id);
      if (body) this.leaving.push({ level: event.from.level, x: body.x, y: body.y, tx: event.x, ty: event.y, t: 0, sold: false });
      const grown = shop.dolls.find((doll) => doll.x === event.x && doll.y === event.y);
      const target = grown && this.bodies.get(grown.id);
      if (target) [target.pop, target.open] = [1, 1];
      const [scarf, dress] = DOLLS[event.level - 1]!;
      sparks.burst(x, 0.6, z, { count: 8 + event.level * 3, color: [scarf, dress, GOLD], speed: 3 + event.level * 0.3, size: 0.13, up: 3 });
      api.play('catch', 0.7 + event.level * 0.09);
      if (event.level > 5) this.shake.add(event.level - 3);
    } else if (event.type === 'crate') {
      sparks.burst(x, 0.5, z, { count: event.broken ? 26 : 9, color: ['#c8925a', '#e8b880', '#8a5a34'], speed: 5, size: 0.17, up: 4 });
      api.play(event.broken ? 'bounce' : 'hit', event.broken ? 0.7 : 1.2);
    } else if (event.type === 'nail') {
      this.say('¡Una caja! Junta muñecas a su lado');
      api.play('bounce', 0.5);
    } else {
      const place = Math.floor(shop.served / 6);
      this.leaving.push({ level: event.level, x: event.x, y: event.y, tx: event.x, ty: event.y, t: 0, sold: true });
      this.going = { kind: this.guest.kind, x: this.guest.x };
      this.guest = { kind: (this.guest.kind + 1 + Math.floor(this.rng() * (GUEST_NAMES.length - 1))) % GUEST_NAMES.length, x: 7, joy: 0 };
      sparks.burst(-1, 1.4, -4, { count: 30, color: [GOLD, '#ff8aa0', CREAM], speed: 5, size: 0.16, up: 5 });
      api.play('win', 1.2);
      const { view } = api;
      if (!this.show) this.popups.add(view.width / 2, view.top + view.height * 0.24, `+${event.gain}`, GOLD, 34);
      if (shop.served % 6 === 0 && place <= 3) this.say(PLACES[place]!.name);
    }
  }

  private finale() {
    const { shop, api } = this;
    api.play('lose');
    this.end('No cabe ni una más', {
      delay: 1.6, score: shop.score, coins: Math.round(shop.served * 2 + shop.biggest),
      counts: { ...shop.counts, biggest: shop.biggest, streak: shop.served },
      stats: [{ label: 'Encargos', value: String(shop.served) }, { label: 'Muñeca mayor', value: `n.º ${shop.biggest}` }, { label: 'Movimientos', value: String(shop.moves) }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    this.note.t -= dt;
    this.mood = damp(this.mood, this.place, 1.5, dt);
    this.guest.x = damp(this.guest.x, -1.15, 5, dt);
    if (this.going) {
      this.going.x -= dt * 7;
      if (this.going.x < -9) this.going = null;
    }
    for (const doll of this.shop.dolls) {
      let body = this.bodies.get(doll.id);
      if (!body) this.bodies.set(doll.id, body = { x: doll.x, y: doll.y, pop: -1, open: 0 });
      body.x = damp(body.x, doll.x, 20, dt);
      body.y = damp(body.y, doll.y, 20, dt);
      body.pop = damp(body.pop, 0, 9, dt);
      body.open = Math.max(0, body.open - dt * 3.2);
    }
    for (const id of this.bodies.keys()) if (!this.shop.dolls.some((doll) => doll.id === id)) this.bodies.delete(id);
    for (const item of this.leaving) {
      item.t += dt * (item.sold ? 2.2 : 6);
      if (!item.sold) [item.x, item.y] = [damp(item.x, item.tx, 20, dt), damp(item.y, item.ty, 20, dt)];
    }
    this.leaving = this.leaving.filter(({ t }) => t < 1);
  }

  override hud() {
    return [{ label: 'Puntos', value: String(this.shop.score) }, { label: 'Encargos', value: String(this.shop.served) }, { label: 'Mayor', value: `n.º ${this.shop.biggest}` }];
  }

  private stall(time: number) {
    const { bits } = this.world;
    const place = PLACES[Math.round(this.mood)]!;
    const wide = SIZE * GAP;
    bits.slab.put(0, -0.5, 0, { sx: wide + 0.7, sy: 0.7, sz: wide + 0.7, color: '#8a2438' });
    bits.slab.put(0, -0.2, 0, { sx: wide + 0.45, sy: 0.22, sz: wide + 0.45, color: '#f6c445' });
    bits.slab.put(0, -0.13, 0, { sx: wide + 0.2, sy: 0.18, sz: wide + 0.2, color: '#5a2a44' });
    bits.slab.put(0, -1.2, 0.2, { sx: wide + 6, sy: 0.8, sz: wide + 1.6, color: '#b8743c' });
    for (let i = 0; i < 9; i++) bits.slab.put(0, -0.8, (i - 4) * 0.72 + 0.2, { sx: wide + 6.2, sy: 0.06, sz: 0.68, color: i % 2 ? '#c8844a' : '#d09058' });
    for (let i = 0; i < SIZE * SIZE; i++) bits.cell.put(X(i % SIZE), 0, X(Math.floor(i / SIZE)), { color: '#74405c' });
    // Plaza con casas de cúpula de cebolla.
    bits.slab.put(0, -1.8, -14, { sx: 90, sy: 0.4, sz: 40, color: place.ground });
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 3.5;
      const z = -10.5 - (i % 2) * 2.4;
      const tall = 1 + ((i * 5) % 4) * 0.22;
      bits.house.put(x, -1.6, z, { s: 1, sy: tall, color: place.wall[i % 2] });
      bits.dome.put(x, -1.6 + 2.6 * tall, z, { s: 1.15, color: place.dome[i % 2] });
      if (i % 2 === 0) for (const k of [-1, 1]) bits.dome.put(x + k * 0.95, -1.6 + 2.6 * tall - 0.2, z + 0.3, { s: 0.55, color: place.dome[1 - (i % 2)] });
      for (const k of [-1, 1]) bits.window.put(x + k * 0.55, -0.2 + (tall - 1) * 1.3, z + 1.04, { color: place.lamp });
    }
    for (let i = 0; i < 10; i++) bits.tree.put((i < 5 ? -1 : 1) * (4.6 + (i % 5) * 1.7), -1.6, -5.4 - ((i * 3) % 5) * 0.8, { s: 0.75 + ((i * 7) % 3) * 0.14, color: place.tree });
    for (let i = 0; i < 26; i++) bits.lamp.put((i - 12.5) * 0.72, 3.1 + Math.abs((i % 9) - 4) * 0.12, -6.6, { color: i % 2 ? place.lamp : '#ffffff', s: 0.85 + Math.sin(time * 3 + i) * 0.14 });
    // Nieve, pétalos, luces o confeti según el sitio.
    const color = ['#ffffff', '#ffb0cc', '#ffe27a', '#ffd23f'][this.place]!;
    for (let i = 0; i < 60; i++) {
      const t = (time * (0.07 + (i % 5) * 0.012) + i / 60) % 1;
      bits.flake.put(((i * 7.7) % 20) - 10 + Math.sin(time + i) * 0.5, 6 - t * 8, ((i * 5.3) % 8) - 9, { s: 0.8 + (i % 3) * 0.35, color });
    }
  }

  private people(time: number) {
    const { world, shop, guest, going } = this;
    const z = -SIZE * GAP / 2 - 1.55;
    const near = Math.abs(guest.x + 1.15) < 0.4;
    const ready = shop.dolls.some(({ level }) => level === shop.order);
    const hop = near ? (ready ? Math.abs(Math.sin(time * 7)) * 0.22 : Math.sin(time * 2) * 0.02) : Math.abs(Math.sin(time * 11)) * 0.25;
    world.guests[guest.kind]!.put(guest.x, -0.5 + hop, z, { s: 1.25, ry: near ? 0.1 + Math.sin(time * 1.3) * 0.12 : -0.9, rx: -0.12 });
    if (going) world.guests[going.kind]!.put(going.x, -0.5 + Math.abs(Math.sin(time * 11)) * 0.35, z - 0.4, { s: 1.25, ry: -1, rx: -0.1 });
    const s = clamp(1 - Math.abs(guest.x + 1.15) * 0.7, 0, 1);
    if (s <= 0.02) return;
    world.bits.bubble.put(1.05, 0.95, z - 0.1, { s, rx: -0.5 });
    world.doll(shop.order, 1.05, 0.25, z + 0.35, s * 1.15, { ry: Math.sin(time * 1.5) * 0.35, rx: -0.4 });
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, shop, time, tall, api } = this;
    const from = Math.floor(this.mood);
    world.blend(MOODS[from]!, MOODS[Math.min(3, from + 1)]!, this.mood - from);
    world.begin();
    this.stall(time);
    this.people(time);
    for (const { x, y, hits } of shop.crates) {
      world.bits.crate.put(X(x), 0, X(y), { ry: Math.sin(x * 3 + y) * 0.08 });
      for (let i = 0; i < hits; i++) world.bits.nail.put(X(x) + (i - (hits - 1) / 2) * 0.24, 0.77, X(y));
    }
    for (const doll of shop.dolls) {
      const body = this.bodies.get(doll.id);
      if (!body) continue;
      const wanted = doll.level === shop.order;
      const s = (0.86 + Math.min(doll.level, 12) * 0.022) * (1 + body.pop * (body.pop > 0 ? 0.16 : 0.95));
      const hop = wanted ? Math.abs(Math.sin(time * 6)) * 0.14 : 0;
      world.doll(doll.level, X(body.x), 0.03 + hop, X(body.y), s, { ry: Math.sin(time * 1.6 + doll.id) * 0.1 + (doll.x - body.x) * 0.5, rx: -0.24 + (body.y - doll.y) * 0.25, open: Math.sin(clamp(body.open, 0, 1) * Math.PI) });
      if (wanted || this.sawing) world.bits.ring.put(X(doll.x), 0.07, X(doll.y), { color: this.sawing ? '#ff6a5a' : '#ffe27a', s: 0.98 + Math.sin(time * 6) * 0.04 });
    }
    for (const { level, x, y, t, sold } of this.leaving) {
      if (sold) world.doll(level, lerp(X(x), -0.9, t), Math.sin(t * Math.PI) * 2.6, lerp(X(y), -3.8, t), 1.1, { ry: t * 7 });
      else world.doll(level, X(x), 0.03, X(y), 0.86 * (1 - t * 0.6));
    }
    if (this.sawing) world.bits.saw.put(Math.sin(time * 8) * 0.3, 1.9, X(3) + 0.7, { rx: -0.6, s: 1.3 });
    world.flush();
    this.sparks.render();
    world.light(0, 0, 0);
    const jolt = this.shake.offset();
    const [jx, jy] = [jolt.x * 0.01, jolt.y * 0.01];
    if (this.show) {
      if (tall) world.aim(view, 34, [-1.4, 6.4, 9.4], [0, 0.4, -1], true);
      else world.aim(view, 32, [-3.6, 4.6, 8.4], [-0.5, 0.45, -1.2], true);
      return;
    }
    const half = SIZE * GAP / 2 + 0.25;
    const free = { top: view.top + (api.party ? 40 : 6), low: view.height - view.bottom - 62 };
    world.frame(view, 30, free, [[-half, -0.2, half], [half, -0.2, half], [-half, 0, -half], [half, 0, -half], [-1.2, 1.75, -half - 1.4]], (d, s) => [[jx, d * 0.76 + jy, d * 0.65 + s], [jx, jy, s]]);
    this.overlay(ctx, view);
  }

  /** Números de las muñecas, botones y avisos. */
  private overlay(ctx: CanvasRenderingContext2D, view: View) {
    const { world, shop, time } = this;
    const unit = world.project(view, 0.5, 0, 0).x - world.project(view, -0.5, 0, 0).x;
    for (const doll of shop.dolls) {
      const body = this.bodies.get(doll.id);
      if (!body || body.open > 0.1 || body.pop < -0.3) continue;
      const spot = world.project(view, X(body.x), 0.4 + (doll.level === shop.order ? Math.abs(Math.sin(time * 6)) * 0.14 : 0), X(body.y) + 0.3);
      circle(ctx, spot.x, spot.y, unit * 0.13, LINE);
      text(ctx, String(doll.level), spot.x, spot.y + 1, unit * 0.18, '#ffffff');
    }
    if (Math.abs(this.guest.x + 1.15) < 0.3) {
      const spot = world.project(view, 1.75, 0.55, -SIZE * GAP / 2 - 1.2);
      circle(ctx, spot.x, spot.y, unit * 0.21, LINE);
      circle(ctx, spot.x, spot.y, unit * 0.18, GOLD);
      text(ctx, String(shop.order), spot.x, spot.y + 1, unit * 0.27, LINE);
    }
    BUTTONS.forEach(({ id, label }, i) => {
      const { x, y, w } = this.button(i);
      const live = shop.tools[id] > 0;
      roundRect(ctx, x - w / 2, y - 23, w, 46, 14, LINE);
      roundRect(ctx, x - w / 2 + 3, y - 20, w - 6, 40, 11, id === 'saw' && this.sawing ? '#ff8a7a' : live ? CREAM : '#8a6a7a');
      text(ctx, `${label} · ${shop.tools[id]}`, x, y + 1, 17, LINE);
    });
    const intro = time < 3.4;
    if (this.note.t > 0 || intro) {
      const message = this.note.t > 0 ? this.note.text : `${GUEST_NAMES[this.guest.kind]} quiere la muñeca ${shop.order}`;
      const w = Math.min(view.width - 20, message.length * 10 + 44);
      const y = this.tall ? view.top + (this.api.party ? 58 : 26) : view.height - view.bottom - 30;
      ctx.save();
      ctx.globalAlpha = clamp((this.note.t > 0 ? this.note.t : 3.4 - time) * 4, 0, 1);
      roundRect(ctx, view.width / 2 - w / 2, y - 21, w, 42, 14, LINE);
      roundRect(ctx, view.width / 2 - w / 2 + 3, y - 18, w - 6, 36, 11, GOLD);
      text(ctx, message, view.width / 2, y + 1, Math.min(18, (w - 28) / (message.length * 0.56)), LINE);
      ctx.restore();
    }
    this.popups.render(ctx);
  }
}
