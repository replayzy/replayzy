import { at, BaseScene, clamp, damp, paint, poly, rivalFace, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { BAG } from './bag';
import { DAYS, DRINKS, NEWS, RAW, TOPPINGS } from './days';
import type { Food } from './days';
import { drawFood, drawItem } from './food';
import { Kitchen } from './kitchen';
import type { Guest, KitchenEvent, Station } from './kitchen';
import { COOK, FLOOR, model, Stand, topper } from './models';

const INK = '#3a1330';
const PINK = '#c4176a';
const YELLOW = '#ffc72c';
const TEAL = '#00a19a';
const CREAM = '#fff5e1';
const RED = '#e5262b';
const JUICE = ['#d81f5a', '#fff0d8'] as const;
type Spot = { x: number; y: number; z: number };
const SEAT_X = [-2.75, 0, 2.75] as const;
const SEAT_Z = -2.5;
const TRAYS: readonly Station[] = ['tortilla', ...RAW, ...TOPPINGS];

/** Dónde está cada cosa: a lo ancho en horizontal, en filas en vertical. */
function places(tall: boolean, slots: number, trays: readonly Station[]) {
  const spots = new Map<Station, Spot>();
  const put = (id: Station, x: number, y: number, z: number) => spots.set(id, { x, y, z });
  if (tall) {
    for (let i = 0; i < 3; i++) put(`b${i}`, (i - 1) * 2.1, 0, 0.1);
    for (let i = 0; i < slots; i++) put(`g${i}`, -2.55 + i * 1.12, 0.12, 2);
    DRINKS.forEach((_, i) => put(`d${i}`, 1.9 + i * 0.95, 0, 2));
    const first = Math.ceil(trays.length / 2);
    trays.forEach((id, i) => {
      const [row, n, k] = i < first ? [0, first, i] : [1, trays.length - first, i - first];
      put(id, (k - (n - 1) / 2) * 1.24, 0, 3.7 + row * 1.25);
    });
  } else {
    for (let i = 0; i < 3; i++) put(`b${i}`, (i - 1) * 2.1, 0, 0.1);
    for (let i = 0; i < slots; i++) put(`g${i}`, 4 + (i % 2) * 1.2, 0.12, -0.35 + Math.floor(i / 2) * 1);
    DRINKS.forEach((_, i) => put(`d${i}`, -5.1 + i * 1.1, 0, 0.1));
    trays.forEach((id, i) => put(id, (i - (trays.length - 1) / 2) * 1.22, 0, 2.1));
  }
  return spots;
}

/** Un día detrás del mostrador: tortilla, plancha, ingredientes y a la mesa. */
export class TaqueriaScene extends BaseScene {
  readonly world: Stand;
  private readonly kitchen: Kitchen;
  private readonly sparks: Sparks;
  private readonly mascot;
  private readonly colors: readonly [string, string];
  private readonly trays: Station[];
  private spots: Map<Station, Spot>;
  private readonly pop = new Map<Station, number>();
  private readonly wrong = new Map<Station, number>();
  private readonly flying: { item: 'coin'; from: Spot; to: Spot; t: number }[] = [];
  private shown = 0;
  private intro = 2.6;
  private boost = 0;
  private help: Station | null = null;
  private idle = 0;

  constructor(api: SceneApi) {
    super(api);
    this.kitchen = new Kitchen(api.level ?? '1', this.rng, { grill: api.upgrade('grill'), pan: api.upgrade('pan'), radio: api.upgrade('radio'), tips: api.upgrade('tips'), drinks: api.upgrade('drinks') });
    this.world = new Stand(this.kitchen.day.place);
    this.sparks = new Sparks(this.world.scene, { max: 220 });
    this.mascot = model(topper(api.skin));
    this.world.scene.add(this.mascot);
    const skin = BAG.skins.find(({ id }) => id === api.skin) ?? BAG.skins[0]!;
    this.colors = skin.colors as [string, string];
    this.trays = TRAYS.filter((id) => id === 'tortilla' || this.kitchen.menu.has(id as Food));
    this.spots = places(false, this.kitchen.grill.length, this.trays);
  }

  protected pointer({ type, x, y, touch }: PointerInput) {
    if (type !== 'down') return;
    const { view } = this.api;
    let best: Station | null = null;
    let near = Infinity;
    const unit = this.unit(view);
    for (const [id, spot] of this.spots) {
      if (id[0] === 'd' && id.length === 2 && !this.kitchen.menu.has(DRINKS[Number(id[1])]!)) continue;
      const p = this.world.project(view, spot.x, spot.y + 0.2, spot.z);
      const reach = unit * (id[0] === 'b' && id.length === 2 ? 0.95 : 0.62) + (touch ? 7 : 2);
      const d = Math.hypot(p.x - x, (p.y - y) * 1.1) / reach;
      if (d < 1.15 && d < near) {
        near = d;
        best = id;
      }
    }
    if (best) this.touch(best);
    else {
      // Tocar a un cliente le da lo que ya esté listo para él.
      const seat = SEAT_X.findIndex((sx) => {
        const p = this.world.project(view, sx, 0.6, SEAT_Z);
        return Math.abs(p.x - x) < unit * 1.25 && y < p.y + unit * 1.4;
      });
      const guest = this.kitchen.guests[seat];
      if (guest) this.offer(guest);
    }
  }
  private offer(guest: Guest) {
    for (const { item, done } of guest.order) {
      if (done) continue;
      const board = item.kind === 'taco' ? this.kitchen.boards.findIndex((fill) => fill && fill.length === item.fill.length && fill.every((food) => item.fill.includes(food))) : -1;
      if (board >= 0) {
        this.touch(`b${board}`);
        return;
      }
      if (item.kind === 'drink' && this.kitchen.glasses[DRINKS.indexOf(item.drink)] === 1) {
        this.touch(`d${DRINKS.indexOf(item.drink)}`);
        return;
      }
    }
  }
  /** Cuánto mide en pantalla una unidad del mostrador. */
  private unit(view: View) {
    return Math.abs(this.world.project(view, 1, 0, 1.5).x - this.world.project(view, 0, 0, 1.5).x);
  }

  protected action(action: string, down: boolean) {
    if (!down) return;
    if (/^t\d$/.test(action)) {
      const id = this.trays[Number(action[1]) - 1];
      if (id) this.touch(id);
    } else this.touch(action as Station);
  }
  private touch(id: Station) {
    if (!this.spots.has(id)) return;
    this.idle = 0;
    this.pop.set(id, 1);
    this.kitchen.tap(id);
  }

  protected step(dt: number) {
    if (this.intro > 0) {
      this.intro -= dt;
      if (this.intro > 1.2) return;
    }
    this.kitchen.step(dt);
    this.score = this.kitchen.money;
    for (const event of this.kitchen.events) this.react(event);
    this.kitchen.events = [];
    // El primer día se señala siempre el siguiente toque; después, solo si alguien se queda parado.
    this.idle += dt;
    this.help = this.kitchen.number === 1 || this.idle > 7 ? this.kitchen.advice() : null;
  }

  private label(spot: Spot, message: string, color: string, size: number, up = 0.9) {
    const p = this.world.project(this.api.view, spot.x, spot.y + up, spot.z);
    this.popups.add(clamp(p.x, 70, this.api.view.width - 70), p.y, message, color, size);
  }
  private seat(i: number): Spot {
    return { x: SEAT_X[i]!, y: 0.6, z: SEAT_Z };
  }

  private react(event: KitchenEvent) {
    const spot = 'at' in event ? this.spots.get(event.at) : undefined;
    const burst = (at_: Spot, count: number, color: readonly string[], size = 0.12) => this.sparks.burst(at_.x, at_.y + 0.4, at_.z, { count, color, speed: 2.6, size, life: 0.6, up: 3 });
    switch (event.type) {
      case 'place':
        this.pop.set(event.at, 1);
        this.api.play('tap', 0.9 + (this.kitchen.boards[Number(event.at[1])]?.length ?? 0) * 0.12);
        break;
      case 'cook':
        this.pop.set(event.at, 1);
        this.api.play('jump', 0.6);
        if (spot) burst(spot, 6, ['#ffffff', YELLOW], 0.08);
        break;
      case 'ready':
        this.pop.set(event.at, 1);
        this.api.play('catch', 1.5);
        break;
      case 'burn':
        this.api.play('hit', 0.7);
        if (spot) {
          this.label(spot, '¡Se quemó!', RED, 24);
          burst(spot, 14, ['#3a3040', '#6a6070'], 0.2);
        }
        break;
      case 'toss':
        this.api.play('jump', 0.7);
        if (spot) burst(spot, 10, ['#8a7a90', CREAM]);
        break;
      case 'ask':
        this.wrong.set(event.at, 1);
        this.api.play('hit', 1.5);
        if (spot) this.label(spot, 'Nadie lo pide así. Toca otra vez para tirarlo', CREAM, 18);
        break;
      case 'pour':
        break;
      case 'no':
        this.wrong.set(event.at, 1);
        this.api.play('hit', 1.6);
        if (spot) this.label(spot, event.why, CREAM, 19);
        break;
      case 'serve': {
        const to = this.seat(event.seat);
        this.api.play('coin', 0.9 + Math.min(event.combo, 8) * 0.07);
        this.label(to, `+${event.pay}`, YELLOW, 30, 1.9);
        if (event.combo > 1) this.popups.add(this.api.view.width / 2, this.api.view.height * 0.55, `Racha ×${event.combo}`, event.combo > 3 ? YELLOW : CREAM, 22 + Math.min(event.combo, 8) * 2);
        for (let i = 0; i < 3; i++) this.flying.push({ item: 'coin', from: { ...to, x: to.x + (i - 1) * 0.3 }, to: { x: -4.6, y: 2, z: 0 }, t: -i * 0.08 });
        break;
      }
      case 'happy':
        this.api.play('win', 1.3);
        this.label(this.seat(event.seat), event.kind === 'c' ? `¡Cinco tenedores! +${event.tip}` : `Propina +${event.tip}`, '#ffe28a', 24, 1.2);
        if (event.kind === 'm') {
          this.boost = 3;
          this.popups.add(this.api.view.width / 2, this.api.view.height * 0.36, '¡Música para todos!', YELLOW, 32);
        }
        burst({ ...this.seat(event.seat), y: 1.4 }, 22, [PINK, YELLOW, TEAL, '#ff6a2b'], 0.16);
        break;
      case 'angry':
        this.api.play('hit', 0.6);
        this.shake.add(6);
        this.label(this.seat(event.seat), '¡Me voy!', RED, 28, 1.2);
        break;
      case 'arrive':
        this.api.play('tap', 0.6);
        break;
      case 'close':
        this.finish();
    }
  }

  private finish() {
    const { kitchen } = this;
    const { counts, stars, number, goals, money } = kitchen;
    const won = stars > 0;
    this.api.play(won ? 'win' : 'hit');
    this.end(won ? '¡Día redondo!' : 'Hoy no salen las cuentas', {
      delay: 1.5, outcome: won ? 'won' : 'lost', stars, score: money, coins: Math.round(money / 12) + (won ? 6 + number * 2 + stars * 5 : 0),
      counts: { ...counts, wins: Number(won), calm: Number(won && counts.angry === 0), perfect: Number(stars === 3), clean: Number(won && number >= 11 && counts.burnt === 0), last: Number(won && number === DAYS.length) },
      detail: stars === 3 ? 'No se puede servir mejor.' : won ? `Para ${stars + 1} estrellas hacen falta ${goals[stars]} pesos.` : `Hacían falta ${goals[0]} pesos. Ve poniendo carne en la plancha antes de que la pidan.`,
      stats: [{ label: 'Contentos', value: `${counts.happy}/${kitchen.day.line.length}` }, { label: 'Tacos', value: String(counts.tacos) }, { label: 'Mejor racha', value: `×${counts.best}` }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    this.boost = Math.max(0, this.boost - dt);
    this.shown = damp(this.shown, this.score, 8, dt);
    for (const map of [this.pop, this.wrong]) for (const [id, value] of map) {
      if (value < 0.01) map.delete(id);
      else map.set(id, damp(value, 0, 8, dt));
    }
    for (const coin of this.flying) coin.t += dt * 1.8;
    while (this.flying[0] && this.flying[0].t > 1) this.flying.shift();
  }
  override live() {
    return this.score;
  }

  override hud() {
    const { kitchen } = this;
    const waiting = kitchen.left + kitchen.guests.filter(Boolean).length;
    return [{ label: 'Clientes', value: String(waiting) }, { label: 'Pesos', value: String(this.score), hot: kitchen.stars > 0 }];
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, kitchen, time } = this;
    const { bits } = world;
    const tall = view.height > view.width;
    this.spots = places(tall, kitchen.grill.length, this.trays);
    const jolt = this.shake.offset();
    if (tall) world.aim(view, 40, [jolt.x * 0.02, 9.6, 12.6], [jolt.x * 0.02, 2, 0]);
    else world.aim(view, Math.max(33, (Math.atan(0.535 / (view.width / view.height)) * 360) / Math.PI), [jolt.x * 0.02, 6.2, 11.4], [jolt.x * 0.02, 1.35, -0.5]);
    world.light(0, 0, 0);
    world.begin();
    world.backdrop(kitchen.day.place, time);
    this.counter(tall);
    for (const guest of kitchen.guests) if (guest) this.person(guest);
    this.stations(tall);
    for (const coin of this.flying) {
      if (coin.t < 0) continue;
      const k = coin.t;
      bits.coin.put(coin.from.x + (coin.to.x - coin.from.x) * k, coin.from.y + 1 + Math.sin(k * Math.PI) * 2 + (coin.to.y - coin.from.y) * k, coin.from.z + (coin.to.z - coin.from.z) * k, { rx: k * 12 });
    }
    world.flush();
    this.sparks.render();
    this.overlay(ctx, view, tall);
    this.popups.render(ctx);
  }

  private counter(tall: boolean) {
    const { block, picado } = this.world.bits;
    const [a, b] = this.colors;
    const depth = tall ? 6.7 : 4.1;
    const mid = depth / 2 - 1.3;
    block.put(0, -4.01, mid, { sx: 24, sy: 8, sz: depth, color: a });
    block.put(0, -0.02, mid, { sx: 24, sy: 0.06, sz: depth, color: '#f7d9a8' });
    // Azulejos de colores en el borde que ven los clientes, y tablas en la encimera.
    for (let i = -11; i <= 11; i++) block.put(i * 0.62, 0.03, -1.18, { sx: 0.56, sy: 0.12, sz: 0.36, color: i % 2 ? b : a });
    for (let i = 0; i < depth / 1.2; i++) block.put(0, 0.012, -0.4 + i * 1.25, { sx: 14, sy: 0.02, sz: 0.04, color: '#e0b67c' });
    if (!tall) for (let i = -9; i <= 9; i++) picado.put(i * 1, 5.05, -1, { s: 0.95, color: i % 2 ? a : b, rx: Math.sin(this.time * 1.4 + i) * 0.06 });
    const mascot = tall ? { x: 3.35, y: 0.05, z: -0.7, s: 0.62 } : { x: -6.1, y: 0.05, z: -0.2, s: 0.85 };
    this.mascot.position.set(mascot.x, mascot.y, mascot.z);
    this.mascot.scale.setScalar(mascot.s * (1 + Math.max(0, this.boost) * Math.sin(this.time * 14) * 0.02));
    this.mascot.rotation.set(0, Math.sin(this.time * 0.8) * 0.2, this.boost > 0 ? Math.sin(this.time * 9) * 0.15 : 0);
  }

  private person(guest: Guest) {
    const { world, time, boost } = this;
    const { bits } = world;
    const enter = guest.enter * guest.enter * (3 - 2 * guest.enter);
    const side = guest.seat === 0 || (guest.seat === 1 && guest.look % 2) ? -1 : 1;
    const out = guest.mood === 'wait' ? 0 : clamp(1 - guest.leave / 0.7, 0, 1);
    const x = SEAT_X[guest.seat]! + side * ((1 - enter) * 9 + out * out * 9);
    const walking = enter < 1 || out > 0;
    const worry = guest.mood === 'wait' && guest.patience / guest.full < 0.3;
    const hop = walking ? Math.abs(Math.sin(time * 9)) * 0.14 : guest.mood === 'happy' ? Math.abs(Math.sin(time * 10)) * 0.4 : boost > 0 ? Math.abs(Math.sin(time * 7 + guest.seat)) * 0.2 : guest.bounce * Math.abs(Math.sin(time * 12)) * 0.25;
    const y = FLOOR + 0.35 + hop;
    const breathe = 1 + Math.sin(time * 2.4 + guest.look) * 0.012;
    const ry = walking ? (enter < 1 ? -side : side) * 0.9 : Math.sin(time * 0.9 + guest.look) * 0.08 + (worry ? Math.sin(time * 22) * 0.05 : 0);
    const s = 1.12;
    world.person(guest.kind, guest.look).put(x, y, SEAT_Z, { ry, s, sy: breathe, color: guest.mood === 'angry' ? '#ff9a8a' : '#ffffff' });
    const sad = guest.mood === 'angry' || worry;
    const [mx, mz] = [Math.sin(ry) * 0.6 * s, Math.cos(ry) * 0.6 * s];
    if (guest.kind !== 'l') bits[sad ? 'frown' : 'smile'].put(x + mx * 0.95, y + 1.94 * s * breathe, SEAT_Z + mz * 0.95, { ry, s: s * (guest.mood === 'happy' ? 1.6 : 1.15) });
    if (guest.mood === 'happy') for (let i = 0; i < 3; i++) bits.heart.put(x + Math.sin(time * 3 + i * 2) * 0.7, y + 3 + ((time * 1.4 + i * 0.4) % 1.2), SEAT_Z, { s: 1.1 });
    bits.shadow.put(x, FLOOR + 0.05, SEAT_Z);
  }

  private stations(tall: boolean) {
    const { world, kitchen, time } = this;
    const { bits, food } = world;
    const jump = (id: Station) => (this.pop.get(id) ?? 0) * 0.28;
    const jog = (id: Station) => Math.sin(time * 55) * (this.wrong.get(id) ?? 0) * 0.12;
    for (const id of this.trays) {
      const { x, y, z } = this.spots.get(id)!;
      bits.tray.put(x, y, z, { color: id === 'tortilla' ? '#ffd9a0' : (RAW as readonly string[]).includes(id) ? '#ffc4c0' : '#d8f2e0' });
      const px = x + jog(id);
      if (id === 'tortilla') for (let i = 0; i < 6; i++) bits.tortilla.put(px + Math.sin(i * 2.4) * 0.03, y + 0.14 + i * 0.07 + (i === 5 ? jump(id) : 0), z, { ry: i });
      else {
        const color = id in COOK ? COOK[id as keyof typeof COOK][0] : '#ffffff';
        for (const [dx, dz, r, dy] of [[-0.23, -0.18, 0, 0], [0.22, -0.16, 1.4, 0], [-0.2, 0.2, 2.6, 0], [0.22, 0.19, 4, 0], [0, 0, 0.8, 0.14]] as const) food[id as Food].put(px + dx, y + 0.1 + dy + (dy ? jump(id) : 0), z + dz, { ry: r, s: 0.88, color });
      }
    }
    // Plancha
    const slots = kitchen.grill.map((_, i) => this.spots.get(`g${i}`)!);
    const [cx, cz] = tall ? [slots.reduce((sum, spot) => sum + spot.x, 0) / slots.length, 2] : [4.6, 0.15];
    const [w, d] = tall ? [slots.length * 1.12 + 0.1, 1.4] : [2.7, 2.3];
    bits.block.put(cx, 0.03, cz, { sx: w + 0.2, sy: 0.12, sz: d + 0.2, color: '#6a6478' });
    bits.block.put(cx, 0.09, cz, { sx: w, sy: 0.08, sz: d, color: '#2f2a3a' });
    for (let i = 0; i < 7; i++) bits.shine.put(cx, 0.135, cz + ((i - 3) * d) / 7.4, { sx: w - 0.12, sy: 0.01, sz: 0.05, color: ['#5a3040', '#7a3440', '#a0403c'][Math.floor(Math.abs(Math.sin(time * 3 + i * 1.7)) * 2.99)]! });
    kitchen.grill.forEach((slot, i) => {
      if (!slot) return;
      const id: Station = `g${i}`;
      const { x, y, z } = this.spots.get(id)!;
      const { heat, raw } = slot;
      const burnt = heat >= kitchen.cook + kitchen.burn;
      const danger = !burnt && heat > kitchen.cook + kitchen.burn * 0.6;
      const [pale, done] = COOK[raw];
      const color = burnt ? '#2a2230' : heat >= kitchen.cook ? done : mix(pale, done, (heat / kitchen.cook) * 0.6);
      food[raw].put(x + jog(id), y + 0.04 + jump(id) + (heat < kitchen.cook ? Math.abs(Math.sin(time * 13 + i)) * 0.03 : 0), z, { s: 1.45, ry: i, color });
      const puffs = burnt ? 4 : heat >= kitchen.cook ? 2 : 1;
      for (let k = 0; k < puffs; k++) {
        const t = (time * 0.9 + k / puffs + i * 0.3) % 1;
        bits.steam.put(x + Math.sin(time * 2 + k * 2) * 0.13, y + 0.4 + t * 1.2, z, { s: 0.07 + t * 0.12, color: burnt || danger ? '#5a5060' : '#ffffff' });
      }
      if (heat >= kitchen.cook && !burnt) bits.ring.put(x, y + 0.03, z, { s: 0.62 + Math.sin(time * 8) * 0.02, color: danger ? (Math.sin(time * 16) > 0 ? '#ff3b3b' : '#ffc72c') : '#5fe08a' });
    });
    // Tablas y tacos
    kitchen.boards.forEach((fill, i) => {
      const id: Station = `b${i}`;
      const spot = this.spots.get(id)!;
      bits.board.put(spot.x, spot.y, spot.z);
      if (!fill) return;
      const lift = jump(id);
      const x = spot.x + jog(id);
      const wanted = kitchen.guests.some((guest) => guest?.mood === 'wait' && guest.order.some(({ item, done }) => !done && item.kind === 'taco' && item.fill.length === fill.length && fill.every((f) => item.fill.includes(f))));
      if (wanted) bits.ring.put(spot.x, 0.13, spot.z, { s: 1.04 + Math.sin(time * 7) * 0.02, color: '#5fe08a' });
      bits.shell.put(x, 0.08 + lift, spot.z, { ry: i });
      fill.forEach((f, k) => {
        const meat = f === 'carne' || f === 'pollo';
        const color = meat ? COOK[f][1] : '#ffffff';
        const n = Math.max(1, fill.length - 1);
        if (meat) for (const [dx, dz] of [[-0.25, 0.1], [0.24, 0.05], [0, -0.22]] as const) food[f].put(x + dx, 0.2 + lift, spot.z + dz, { s: 0.85, ry: dx * 9, color });
        else {
          const a = ((k + 0.3) / n) * Math.PI * 2;
          for (const e of [0, Math.PI]) food[f].put(x + Math.cos(a + e) * 0.34, 0.3 + k * 0.03 + lift, spot.z + Math.sin(a + e) * 0.32, { s: 0.85, ry: a + e, color });
        }
      });
    });
    DRINKS.forEach((drink, i) => {
      if (!kitchen.menu.has(drink)) return;
      const id: Station = `d${i}`;
      const { x, y, z } = this.spots.get(id)!;
      const full = kitchen.glasses[i]!;
      const px = x + jog(id);
      bits.tray.put(x, y, z, { s: 0.8, sy: 0.3, color: '#ffffff' });
      bits.glass.put(px, y + 0.08 + jump(id), z, { s: 1.15 });
      if (full > 0.05) bits.juice.put(px, y + 0.09 + jump(id), z, { s: 1.15, sy: full, color: JUICE[i]! });
      if (full >= 1) bits.straw.put(px, y + 0.1 + jump(id), z, { s: 1.1, color: i ? PINK : YELLOW });
      else bits.block.put(x, y + 1.35, z, { sx: 0.07, sy: 1.1, sz: 0.07, color: JUICE[i]! });
    });
  }

  private overlay(ctx: CanvasRenderingContext2D, view: View, tall: boolean) {
    const { kitchen, world, time } = this;
    const { width } = view;
    for (const guest of kitchen.guests) if (guest && guest.mood === 'wait' && guest.enter > 0.85) this.bubble(ctx, view, guest, tall);
    // Lo que falta para cada estrella
    const w = Math.min(tall ? 200 : 260, width * 0.44);
    const [x, y] = [width / 2 - w / 2, view.top + (tall ? 18 : 8) + (this.api.party ? 34 : 0)];
    const [one, two, three] = kitchen.goals;
    const spot = (money: number) => (money < one ? (money / one) * 0.4 : money < two ? 0.4 + ((money - one) / (two - one)) * 0.3 : 0.7 + Math.min(1, (money - two) / (three - two)) * 0.3);
    roundRect(ctx, x - 5, y - 4, w + 10, 18, 9, INK);
    roundRect(ctx, x, y, w, 10, 5, '#7a4a6a');
    if (this.shown > 1) roundRect(ctx, x, y, Math.max(8, w * spot(this.shown)), 10, 5, YELLOW);
    [0.4, 0.7, 1].forEach((k, i) => star(ctx, x + w * k - (i === 2 ? 4 : 0), y + 5, 13, kitchen.money >= kitchen.goals[i]! ? YELLOW : CREAM));
    if (this.help && !this.over && this.intro <= 0) {
      const p = this.spots.get(this.help)!;
      const s = world.project(view, p.x, p.y + 1.15, p.z);
      const bob = Math.sin(time * 6) * 5;
      poly(ctx, [[s.x - 9, s.y - 30 + bob], [s.x + 9, s.y - 30 + bob], [s.x + 9, s.y - 12 + bob], [s.x + 20, s.y - 12 + bob], [s.x, s.y + 10 + bob], [s.x - 20, s.y - 12 + bob], [s.x - 9, s.y - 12 + bob]], YELLOW, INK, 5);
    }
    if (this.intro > 0) this.card(ctx, view);
    this.api.rivals().slice(0, 4).forEach((rival, i) => rivalFace(ctx, rival, width - 24 - i * 34, view.top + (tall ? 44 : 30), 13));
  }

  private card(ctx: CanvasRenderingContext2D, view: View) {
    const { kitchen } = this;
    const show = clamp(Math.min(this.intro, 2.6 - this.intro) * 5, 0, 1);
    const w = Math.min(380, view.width - 36);
    const { fresh } = kitchen;
    const h = 118 + (kitchen.number > 1 && fresh.length ? 64 : 0);
    at(ctx, view.width / 2, view.height * 0.42, () => {
      roundRect(ctx, -w / 2 - 6, -h / 2 - 6, w + 12, h + 12, 20, INK);
      roundRect(ctx, -w / 2, -h / 2, w, h, 15, CREAM);
      roundRect(ctx, -w / 2 + 6, -h / 2 + 6, w - 12, 34, 10, PINK);
      text(ctx, `Día ${kitchen.number}`, 0, -h / 2 + 24, 22, CREAM);
      text(ctx, kitchen.day.name, 0, -h / 2 + 64, Math.min(30, w / 11), INK);
      text(ctx, `${kitchen.day.line.length} clientes. Consigue ${kitchen.goals[0]} pesos`, 0, -h / 2 + 95, 16, INK);
      if (kitchen.number > 1 && fresh.length) {
        const food = fresh[0]!;
        roundRect(ctx, -w / 2 + 18, h / 2 - 66, w - 36, 52, 12, YELLOW);
        drawItem(ctx, food, -w / 2 + 48, h / 2 - 40, 1.1);
        text(ctx, `Nuevo: ${NEWS[food]}`, 14, h / 2 - 39, 19, INK);
      }
    }, 0, 0.7 + show * 0.3);
  }

  /** Lo que pide cada cliente, con lo servido tachado, y cuánto aguanta. */
  private bubble(ctx: CanvasRenderingContext2D, view: View, guest: Guest, tall: boolean) {
    const head = this.world.project(view, SEAT_X[guest.seat]!, FLOOR + 3.35 + (guest.kind === 'm' || guest.kind === 'c' ? 0.45 : 0), SEAT_Z);
    const k = tall ? 0.9 : 1.1;
    const row = 30 * k;
    const cell = 29 * k;
    const widest = Math.max(...guest.order.map(({ item }) => (item.kind === 'taco' ? item.fill.length : 1)));
    const w = Math.max(62, widest * cell + 16);
    const h = guest.order.length * row + 18;
    const x = clamp(head.x, w / 2 + 4, view.width - w / 2 - 4);
    const y = Math.max(view.top + (tall ? 42 : 26), head.y - h - 14);
    const left = guest.patience / guest.full;
    const worry = left < 0.3 ? Math.sin(this.time * 18) * 2 : 0;
    ctx.beginPath();
    ctx.roundRect(x - w / 2 + worry, y, w, h, 13);
    paint(ctx, '#ffffff', INK, 4);
    poly(ctx, [[x - 8 + worry, y + h - 1], [x + 8 + worry, y + h - 1], [head.x, y + h + 11]], '#ffffff');
    guest.order.forEach(({ item, done }, i) => {
      const cy = y + row * (i + 0.5) + 3;
      ctx.globalAlpha = done ? 0.28 : 1;
      if (item.kind === 'taco') {
        roundRect(ctx, x - w / 2 + 6 + worry, cy - row / 2 + 1.5, w - 12, row - 3, 8, '#ffe9b8');
        item.fill.forEach((food, n) => at(ctx, x + (n - (item.fill.length - 1) / 2) * cell + worry, cy, () => drawFood(ctx, food), 0, 0.72 * k));
      } else drawItem(ctx, item.kind === 'drink' ? item.drink : 'elote', x + worry, cy, 0.8 * k);
      ctx.globalAlpha = 1;
      if (done) poly(ctx, [[x - 9, cy], [x - 3, cy + 7], [x + 11, cy - 8], [x + 7, cy - 11], [x - 3, cy], [x - 6, cy - 4]], '#1f9a5a');
    });
    roundRect(ctx, x - w / 2 + 8 + worry, y + h - 12, w - 16, 6, 3, '#e6dccb');
    roundRect(ctx, x - w / 2 + 8 + worry, y + h - 12, Math.max(5, (w - 16) * clamp(left, 0, 1)), 6, 3, left < 0.3 ? RED : left < 0.55 ? '#ff9a2b' : TEAL);
  }
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  poly(ctx, Array.from({ length: 10 }, (_, i) => [x + Math.sin((i * Math.PI) / 5) * r * (i % 2 ? 0.5 : 1), y - Math.cos((i * Math.PI) / 5) * r * (i % 2 ? 0.5 : 1)] as const), color, INK, 3);
}
function mix(a: string, b: string, t: number) {
  const part = (hex: string, i: number) => Number.parseInt(hex.slice(i, i + 2), 16);
  return `#${[1, 3, 5].map((i) => Math.round(part(a, i) + (part(b, i) - part(a, i)) * t).toString(16).padStart(2, '0')).join('')}`;
}

/** Detrás del menú: el puesto elegido, visto desde la plaza. */
export class StandShowcase extends BaseScene {
  readonly world = new Stand(0);
  private readonly mascot;
  private readonly colors: readonly [string, string];

  constructor(api: SceneApi) {
    super(api);
    this.mascot = model(topper(api.skin));
    this.world.scene.add(this.mascot);
    this.colors = (BAG.skins.find(({ id }) => id === api.skin) ?? BAG.skins[0]!).colors as [string, string];
  }

  protected step() {}

  protected draw(_: CanvasRenderingContext2D, view: View) {
    const { world, time } = this;
    const { bits, food } = world;
    const { block } = bits;
    const [a, b] = this.colors;
    world.begin();
    world.backdrop(0, time);
    const z = -3.4;
    block.put(0, FLOOR + 0.75, z, { sx: 5, sy: 1.5, sz: 2, color: a });
    for (let i = 0; i < 9; i++) block.put(-2.2 + i * 0.55, FLOOR + 0.75, z + 1.01, { sx: 0.27, sy: 1.5, sz: 0.06, color: b });
    block.put(0, FLOOR + 1.56, z + 0.1, { sx: 5.4, sy: 0.14, sz: 2.4, color: '#f7d9a8' });
    for (const s of [-1, 1]) {
      block.put(s * 2.4, FLOOR + 2.8, z + 0.7, { sx: 0.14, sy: 2.5, sz: 0.14, color: '#ffffff' });
      block.put(s * 2.4, FLOOR + 2.8, z - 0.8, { sx: 0.14, sy: 2.5, sz: 0.14, color: '#ffffff' });
    }
    block.put(0, FLOOR + 4.25, z - 0.4, { sx: 5.4, sy: 0.4, sz: 2.2, color: a });
    for (let i = 0; i < 10; i++) block.put(-2.43 + i * 0.54, FLOOR + 3.98, z + 1.05, { sx: 0.54, sy: 0.08, sz: 1.2, rx: 0.5, color: i % 2 ? a : b });
    this.mascot.position.set(0, FLOOR + 4.5 + Math.abs(Math.sin(time * 2)) * 0.08, z - 0.2);
    this.mascot.scale.setScalar(1.5);
    this.mascot.rotation.y = Math.sin(time * 0.9) * 0.35;
    // Quien atiende y quien espera
    world.people[4]!.put(-0.5, FLOOR + 0.45, z - 0.35, { ry: Math.sin(time) * 0.2, s: 1.02 });
    bits.smile.put(-0.5 + Math.sin(Math.sin(time) * 0.2) * 0.58, FLOOR + 2.4, z + 0.24, { s: 1.4 });
    (['queso', 'tomate', 'aguacate', 'cebolla'] as const).forEach((id, i) => {
      bits.tray.put(0.7 + i * 0.52, FLOOR + 1.63, z + 0.75, { s: 0.48 });
      food[id].put(0.7 + i * 0.52, FLOOR + 1.68, z + 0.75, { s: 0.85 });
    });
    world.people[1]!.put(-4.6, FLOOR, z + 0.6, { ry: 1, s: 0.95 });
    world.special.m.put(3.45, FLOOR + Math.abs(Math.sin(time * 5)) * 0.1, z + 1.2, { ry: -0.35, s: 0.95 });
    bits.smile.put(3.45 - Math.sin(0.35) * 0.54, FLOOR + 1.83 + Math.abs(Math.sin(time * 5)) * 0.1, z + 1.2 + Math.cos(0.35) * 0.54, { ry: -0.35, s: 1.2 });
    world.flush();
    world.light(0, 0, -2);
    if (view.width > view.height) world.aim(view, 34, [-2.4, 2.2, 10.5], [-3.1, 0.95, -3]);
    else world.aim(view, 36, [0.8, 2.4, 13], [0, -0.6, -3]);
  }
}
