import { BaseScene, clamp, damp, lerp } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Dust, label, Notes, Spring } from '@/game-kit/studio';
import { DOLLS } from './dolls';
import { GUEST_NAMES, Market, PLACES } from './models';
import { Guest } from './people';
import type { Cast } from './people';
import { advise, Shop, SIZE } from './shop';
import type { ShopEvent, Tool } from './shop';

const PLATE = 'rgb(24 16 13 / .84)';
const GOLD = '#e0b468';
const CREAM = '#f2e8d4';
const TYPE = { family: "'Barlow Condensed'" };
/** Donde se para el cliente, al otro lado del mostrador. */
const [STOP, BACK] = [-1.15, -3.72];
const GAP = 1.14;
const X = (x: number) => (x - (SIZE - 1) / 2) * GAP;
interface Body { x: number; y: number; pop: number; open: number; tip: Spring; roll: Spring }
interface Leaving { level: number; x: number; y: number; tx: number; ty: number; t: number; sold: boolean }
const BUTTONS: readonly { id: Tool; label: string }[] = [{ id: 'saw', label: 'Sierra' }, { id: 'undo', label: 'Deshacer' }];

/** Tienda de matrioskas en 3D: junta muñecas iguales y sirve la que pide cada cliente. */
export class MatrioskaScene extends BaseScene {
  readonly shop: Shop;
  readonly world: Market;
  private readonly dust: Dust;
  private readonly notes = new Notes();
  private readonly show: boolean;
  private readonly bodies = new Map<number, Body>();
  private leaving: Leaving[] = [];
  private from: { x: number; y: number } | null = null;
  private sawing = false;
  /** Cliente: entra por la derecha, espera y se va por la izquierda con su muñeca. */
  private guest: Guest;
  private going: Guest[] = [];
  private readonly cast: Cast = new Map();
  private seen = 0;
  private mood = 0;
  private wait = 0.6;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.shop = new Shop(this.rng, { saw: api.upgrade('saw'), undo: api.upgrade('undo'), pine: api.upgrade('pine'), tip: api.upgrade('tip') });
    this.world = new Market(api.skin);
    this.dust = new Dust(this.world.scene, 300, 5, 0.8);
    this.guest = this.greet(Math.floor(this.rng() * GUEST_NAMES.length), 5.5);
  }

  private greet(kind: number, x: number) {
    const guest = new Guest(this.cast, kind, x, this.seen);
    this.seen += 1;
    this.world.scene.add(guest.person.group);
    return guest;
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

  private say(message: string) { if (!this.show) this.notes.say(message, CREAM, 1.9); }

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
    const { api, dust, shop } = this;
    if (event.type === 'stuck') {
      if (!this.show) this.finale();
      return;
    }
    if (event.type === 'new') {
      this.say(`Muñeca nueva: la ${event.level}`);
      api.play('coin');
      return;
    }
    if (event.type === 'gift') {
      this.say(event.tool === 'saw' ? 'Te regalan una sierra' : 'Te regalan un deshacer');
      return;
    }
    const [x, z] = [X(event.x), X(event.y)];
    if (event.type === 'merge') {
      const body = this.bodies.get(event.from.id);
      if (body) this.leaving.push({ level: event.from.level, x: body.x, y: body.y, tx: event.x, ty: event.y, t: 0, sold: false });
      const grown = shop.dolls.find((doll) => doll.x === event.x && doll.y === event.y);
      const target = grown && this.bodies.get(grown.id);
      if (target) [target.pop, target.open] = [1, 1];
      const [scarf] = DOLLS[event.level - 1]!;
      // Serrín fino y alguna lasca de pintura.
      dust.burst(x, 0.55, z, { count: 10 + event.level * 2, color: ['#e0c498', '#c8a06c', scarf], speed: 1.6 + event.level * 0.12, size: 0.05, grow: 0.02, life: 0.7, up: 2, alpha: 0.95, spread: 0.3 });
      dust.burst(x, 0.45, z, { count: 5, color: '#e4d4b8', speed: 0.8, size: 0.25, grow: 0.8, life: 0.5, up: 0.6, alpha: 0.16, spread: 0.3 });
      api.play('catch', 0.7 + event.level * 0.09);
      if (event.level > 5) this.shake.add(event.level - 3);
    } else if (event.type === 'crate') {
      dust.burst(x, 0.5, z, { count: event.broken ? 44 : 14, color: ['#b88c5c', '#d8b484', '#7c5434'], speed: 3, size: 0.09, grow: 0, life: 0.8, up: 3, alpha: 1, spread: 0.6 });
      if (event.broken) dust.burst(x, 0.3, z, { count: 12, color: '#d8c4a4', speed: 1.4, size: 0.5, grow: 1.2, life: 0.7, up: 0.6, alpha: 0.2, spread: 0.6 });
      api.play(event.broken ? 'bounce' : 'hit', event.broken ? 0.7 : 1.2);
    } else if (event.type === 'nail') {
      this.say('Una caja: junta muñecas a su lado');
      api.play('bounce', 0.5);
    } else {
      const place = Math.floor(shop.served / 6);
      this.leaving.push({ level: event.level, x: event.x, y: event.y, tx: event.x, ty: event.y, t: 0, sold: true });
      const { guest } = this;
      guest.prize = event.level;
      guest.gone = 0;
      this.going.push(guest);
      this.guest = this.greet((guest.kind + 1 + Math.floor(this.rng() * (GUEST_NAMES.length - 1))) % GUEST_NAMES.length, 6.5);
      api.play('win', 1.2);
      if (!this.show) this.notes.say(`+${event.gain}`, GOLD, 1.5);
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
    this.dust.update(dt);
    this.notes.update(dt);
    this.mood = damp(this.mood, this.place, 1.5, dt);
    // Entra a paso vivo y frena al llegar al mostrador.
    const far = STOP - this.guest.x;
    this.guest.x += Math.sign(far) * Math.min(Math.abs(far), Math.min(5.6, 0.5 + Math.abs(far) * 3.4) * dt);
    for (const guest of this.going) {
      guest.gone += dt;
      guest.x -= dt * clamp((guest.gone - 0.4) * 5, 0, 3.6);
      if (guest.x < -10) guest.leave();
    }
    this.going = this.going.filter(({ x }) => x >= -10);
    for (const doll of this.shop.dolls) {
      let body = this.bodies.get(doll.id);
      if (!body) this.bodies.set(doll.id, body = { x: doll.x, y: doll.y, pop: -1, open: 0, tip: new Spring(13, 0.2), roll: new Spring(13, 0.2) });
      const [ox, oy] = [body.x, body.y];
      body.x = damp(body.x, doll.x, 20, dt);
      body.y = damp(body.y, doll.y, 20, dt);
      // Al frenar cabecea como un tentetieso.
      body.roll.to(clamp((body.x - ox) / Math.max(dt, 1e-3) / 40, -0.3, 0.3), dt);
      body.tip.to(clamp((body.y - oy) / Math.max(dt, 1e-3) / 40, -0.3, 0.3), dt);
      body.pop = damp(body.pop, 0, 9, dt);
      body.open = Math.max(0, body.open - dt * 3.2);
    }
    for (const id of this.bodies.keys()) if (!this.shop.dolls.some((doll) => doll.id === id)) this.bodies.delete(id);
    for (const item of this.leaving) {
      item.t += dt * (item.sold ? 2.4 : 6);
      if (!item.sold) [item.x, item.y] = [damp(item.x, item.tx, 20, dt), damp(item.y, item.ty, 20, dt)];
    }
    this.leaving = this.leaving.filter(({ t }) => t < 1);
  }

  override hud() {
    return [{ label: 'Puntos', value: String(this.shop.score) }, { label: 'Encargos', value: String(this.shop.served) }, { label: 'Mayor', value: `n.º ${this.shop.biggest}` }];
  }

  private stall() {
    const { bits } = this.world;
    const wide = SIZE * GAP;
    // Bandeja de nogal con cantos vistos.
    for (const k of [-1, 1]) {
      bits.plank.put(0, -0.16, k * (wide / 2 + 0.16), { sx: wide + 0.62, sy: 0.44, sz: 0.3, color: '#6c4028' });
      bits.plank.put(k * (wide / 2 + 0.16), -0.16, 0, { sx: wide + 0.02, sy: 0.44, sz: 0.3, ry: Math.PI / 2, color: '#6c4028' });
    }
    bits.plank.put(0, -0.3, 0, { sx: wide + 0.1, sy: 0.4, sz: wide + 0.1, color: '#4c2c1c' });
    for (let i = 0; i < SIZE * SIZE; i++) { const [x, y] = [i % SIZE, Math.floor(i / SIZE)]; bits.cell.put(X(x), 0, X(y), { ry: ((x + y) % 2) * (Math.PI / 2), color: (x + y) % 2 ? '#e8dccc' : '#c8b09c' }); }
    // Mostrador de tablas
    bits.plank.put(0, -1.25, -0.1, { sx: wide + 6, sy: 0.7, sz: wide + 1.7, color: '#8c6848' });
    for (let i = 0; i < 9; i++) bits.plank.put(Math.sin(i * 5) * 0.06, -0.62, (i - 4) * 0.74 - 0.1, { sx: wide + 6.3, sy: 0.12, sz: 0.725, color: ['#b08c64', '#a07c58', '#bc9870'][(i * 5) % 3]! });
    bits.stand.put(1.05, -0.56, -3, { sy: 2 });
    const side = wide / 2 + 0.95;
    for (const [x, z, size] of [[side + 0.2, -2.3, 0.95], [side + 0.95, -1.9, 0.8], [side + 0.35, -1.45, 0.62], [-side - 0.1, -2.4, 0.86], [-side - 0.75, -2, 1]] as const) bits.raw.put(x, -0.56, z, { s: size, ry: x * 3, rx: -0.03 });
    for (const [x, z, color] of [[-side, 0.2, '#a03426'], [-side - 0.42, 0.45, '#c4943c'], [-side - 0.08, 0.72, '#285474'], [-side - 0.6, 0.02, '#2c6656']] as const) bits.jar.put(x, -0.56, z, { ry: z, color });
    for (const [x, z, rz, rx] of [[-side, 0.2, 0.3, 0.1], [-side - 0.42, 0.45, -0.25, 0.2]] as const) bits.brush.put(x, -0.5, z, { rz, rx });
    bits.brush.put(-side - 0.6, -0.54, 1.5, { rx: Math.PI / 2, ry: 0.5 });
  }

  private people(time: number) {
    const { world, shop, guest, going } = this;
    const [size, low] = [1.55, -1.78];
    const dt = clamp(time - this.drawn, 0, 0.05);
    this.drawn = time;
    const ready = shop.dolls.some(({ level }) => level === shop.order);
    for (const one of [...going, guest]) {
      one.pose(time, dt, ready && one === guest);
      const { group } = one.person;
      group.scale.setScalar(size);
      group.position.set(one.x, low, BACK - (one.gone > 0.4 ? Math.min(0.5, one.gone - 0.4) : 0));
      if (one.gone < 0.42) continue;
      // La lleva abrazada contra el pecho.
      const { y } = group.rotation;
      world.dolls.put(one.prize, group.position.x - Math.sin(y) * 0.56, low + 1.44, group.position.z - Math.cos(y) * 0.56, 0.72, { ry: y - Math.PI, rx: 0 });
    }
    const s = clamp(1 - Math.abs(guest.x - STOP) * 0.7, 0, 1);
    if (s > 0.02) world.dolls.put(shop.order, 1.05, 0.08, -3, s, { ry: Math.sin(time * 0.9) * 0.3, rx: -0.12 });
  }
  private drawn = 0;

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, shop, time, tall, api } = this;
    world.begin(this.mood, time);
    this.stall();
    this.people(time);
    for (const { x, y, hits } of shop.crates) {
      world.bits.crate.put(X(x), 0.02, X(y), { ry: Math.sin(x * 3 + y) * 0.08 });
      for (let i = 0; i < hits; i++) world.bits.nail.put(X(x) + (i - (hits - 1) / 2) * 0.24, 0.81, X(y));
    }
    for (const doll of shop.dolls) {
      const body = this.bodies.get(doll.id);
      if (!body) continue;
      const wanted = doll.level === shop.order;
      const s = (0.85 + Math.min(doll.level, 12) * 0.018) * (1 + body.pop * (body.pop > 0 ? 0.12 : 0.95));
      // La que piden se mece un poco, como si la hubieran tocado.
      const rock = wanted ? Math.sin(time * 5) * 0.06 * Math.max(0, Math.sin(time * 1.1)) : 0;
      world.dolls.put(doll.level, X(body.x), 0.015, X(body.y), s, { ry: Math.sin(doll.id * 2.3) * 0.08, rx: -0.38 + body.tip.value, rz: rock - body.roll.value, open: Math.sin(clamp(body.open, 0, 1) * Math.PI) });
      if (wanted || this.sawing) world.bits.mark.put(X(doll.x), 0.03, X(doll.y), { color: this.sawing ? '#d8543c' : '#f0c070' });
    }
    for (const { level, x, y, t, sold } of this.leaving) {
      const k = t * t * (3 - 2 * t);
      if (sold) world.dolls.put(level, lerp(X(x), STOP, k), Math.sin(t * Math.PI) * 1.5 - 0.34 * k, lerp(X(y), BACK + 0.56, k), lerp(0.95, 0.72, k), { ry: t * 0.5, rx: -0.24 * (1 - k) });
      else world.dolls.put(level, X(x), 0.03, X(y), 0.86 * (1 - t * 0.6));
    }
    if (this.sawing) world.bits.saw.put(Math.sin(time * 5) * 0.25, 1.7, X(3) + 0.7, { rx: -0.7, rz: Math.sin(time * 5) * 0.04, s: 1.5 });
    world.light(0, 0, 0);
    const jolt = this.shake.offset();
    const [jx, jy] = [jolt.x * 0.008, jolt.y * 0.008];
    if (this.show) {
      if (tall) world.aim(view, 34, [-1.4, 6.4, 9.4], [0, 0.4, -1], true);
      else world.aim(view, 32, [-3.6, 4.2, 8.4], [-0.7, 0.55, -1.4], true);
    } else {
      const half = SIZE * GAP / 2 + 0.25;
      const free = { top: view.top + (api.party ? 40 : 6), low: view.height - view.bottom - 62 };
      world.frame(view, 30, free, [[-half, -0.2, half], [half, -0.2, half], [-half, 0, -half], [half, 0, -half], [-1.2, 1.5, -half - 1.3]], (d, s) => [[jx, d * 0.84 + jy, d * 0.545 + s], [jx, jy, s]]);
    }
    world.flush();
    this.dust.render();
    if (!this.show) this.overlay(ctx, view);
  }

  /** Lo que piden, botones y avisos. */
  private overlay(ctx: CanvasRenderingContext2D, view: View) {
    const { world, shop, time, tall } = this;
    const plate = (value: string, x: number, y: number, size: number, color: string, back = PLATE, width = 0) => {
      ctx.font = `600 ${size}px ${TYPE.family}, system-ui, sans-serif`;
      const w = width || ctx.measureText(value).width + size * 1.3;
      ctx.fillStyle = back;
      ctx.fillRect(x - w / 2, y - size * 0.8, w, size * 1.6);
      label(ctx, value, x, y + 1, size, color, TYPE);
    };
    if (Math.abs(this.guest.x - STOP) < 0.4) {
      const spot = world.project(view, 1.95, 0.5, -3);
      plate(`N.º ${shop.order}`, spot.x, spot.y, tall ? 19 : 22, GOLD);
    }
    BUTTONS.forEach(({ id, label: name }, i) => {
      const { x, y, w } = this.button(i);
      const live = shop.tools[id] > 0;
      const on = id === 'saw' && this.sawing;
      ctx.fillStyle = on ? '#c8543c' : PLATE;
      ctx.fillRect(x - w / 2, y - 22, w, 44);
      ctx.strokeStyle = live ? 'rgb(224 180 104 / .55)' : 'rgb(242 232 212 / .18)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x - w / 2 + 0.5, y - 21.5, w - 1, 43);
      label(ctx, name, x - w / 2 + 14, y + 1, 18, live ? CREAM : 'rgb(242 232 212 / .5)', TYPE, 'left');
      label(ctx, String(shop.tools[id]), x + w / 2 - 14, y + 1, 20, on ? '#ffffff' : live ? GOLD : 'rgb(242 232 212 / .5)', TYPE, 'right');
    });
    const y = tall ? view.top + (this.api.party ? 58 : 26) : view.height - view.bottom - 30;
    if (time < 3.4) {
      ctx.globalAlpha = clamp((3.4 - time) * 4, 0, 1);
      plate(`${GUEST_NAMES[this.guest.kind]} quiere la muñeca ${shop.order}`, view.width / 2, y, 20, CREAM);
      ctx.globalAlpha = 1;
    } else this.notes.render(ctx, view.width / 2, y, 21, TYPE, true);
  }
}
