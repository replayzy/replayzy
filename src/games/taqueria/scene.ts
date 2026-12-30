import { BaseScene, clamp, damp, rivalFace } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { label, meter, Notes } from '@/game-kit/studio';
import { smooth } from '@/game-kit/studio/city';
import { BAG } from './bag';
import { DAYS, DRINKS, NEWS, RAW, TOPPINGS } from './days';
import type { Food, GuestKind } from './days';
import { icon } from './food';
import { Kitchen } from './kitchen';
import type { Guest, Item, KitchenEvent, Station } from './kitchen';
import { COOK, FLOOR, JUICE, M, Stand } from './models';
import { Cast, cook } from './people';
import type { Customer } from './people';

const TYPE = { family: "'Barlow Condensed'" };
const PLATE = 'rgb(20 17 15 / .8)';
const PAPER = '#f4ecdc';
const HALF = Math.PI / 2;
const GOLD = '#e0ac44';
const GREEN = '#7cb45c';
const RED = '#d8503c';
type Spot = { x: number; y: number; z: number };
const SEAT_X = [-2.75, 0, 2.75] as const;
const SEAT_Z = -2.5;
/** Dónde ponen los pies de verdad: más cerca, para llegar al mostrador con las manos. */
const STAND_Z = -2.42;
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

/** Quien está en escena: llega de la cola, espera en su sitio y se va por la calle. */
interface Actor { body: Customer; guest: Guest | null; seat: number; x: number; z: number; ry: number; speed: number; out: number; mood: 'wait' | 'happy' | 'angry'; hold: number; bag: Item | null }

/** Un día detrás del mostrador: tortilla, plancha, ingredientes y a la mesa. */
export class TaqueriaScene extends BaseScene {
  readonly world: Stand;
  private readonly kitchen: Kitchen;
  private readonly cast: Cast;
  private readonly notes = new Notes();
  private readonly colors: readonly [string, string];
  private readonly trays: Station[];
  private spots: Map<Station, Spot>;
  private readonly pop = new Map<Station, number>();
  private readonly wrong = new Map<Station, number>();
  private readonly tags: { text: string; color: string; spot: Spot; time: number; size: number }[] = [];
  private flying: { item: Item | 'coin'; from: Spot; to: Spot; t: number; pace: number }[] = [];
  private seated: (Actor | null)[] = [null, null, null];
  private leaving: Actor[] = [];
  private queue: Actor[] = [];
  private shown = 0;
  private intro = 2.6;
  private boost = 0;
  private help: Station | null = null;
  private idle = 0;
  private smoke = 0;
  private dress = 0;

  constructor(api: SceneApi) {
    super(api);
    this.kitchen = new Kitchen(api.level ?? '1', this.rng, { grill: api.upgrade('grill'), pan: api.upgrade('pan'), radio: api.upgrade('radio'), tips: api.upgrade('tips'), drinks: api.upgrade('drinks') });
    const skin = BAG.skins.find(({ id }) => id === api.skin) ?? BAG.skins[0]!;
    this.colors = skin.colors as [string, string];
    this.world = new Stand(this.kitchen.day.place, skin.id, this.colors);
    this.cast = new Cast((one) => this.world.scene.add(one.group));
    this.trays = TRAYS.filter((id) => id === 'tortilla' || this.kitchen.menu.has(id as Food));
    this.spots = places(false, this.kitchen.grill.length, this.trays);
    this.line();
    this.people(1 / 60);
  }

  /** Los dos siguientes ya se ven esperando detrás. */
  private line() {
    const { arrived, day } = this.kitchen;
    while (this.queue.length < 2 && arrived + this.queue.length < day.line.length) {
      const n = arrived + this.queue.length;
      const body = this.cast.take(day.line[n] as GuestKind, n);
      const side = n % 2 ? 1 : -1;
      this.queue.push({ body, guest: null, seat: -1, x: side * (this.time ? 10 : 1.4), z: -6.2 - (n % 3) * 0.3, ry: Math.PI, speed: 0, out: 0, mood: 'wait', hold: 0, bag: null });
    }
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
      // Mientras se lee el cartel del día se viste al resto de la gente.
      this.dress += dt;
      if (this.dress > 0.12) {
        this.dress = 0;
        const one = this.cast.ready([...new Set(this.kitchen.day.line)] as GuestKind[]);
        if (one) this.world.soon.push(one.group);
      }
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

  private tag(spot: Spot, text: string, color: string, size: number, up = 0.9) {
    this.tags.push({ text, color, size, time: 0, spot: { ...spot, y: spot.y + up } });
  }
  private seat(i: number): Spot {
    return { x: SEAT_X[i]!, y: 0.6, z: SEAT_Z };
  }

  private react(event: KitchenEvent) {
    const { dust } = this.world;
    const spot = 'at' in event ? this.spots.get(event.at) : undefined;
    const steam = (at: Spot, count: number, color = '#e8e4dc', alpha = 0.22) => dust.burst(at.x, at.y + 0.2, at.z, { count, color, speed: 0.5, size: 0.35, grow: 0.9, life: 1, up: 1.4, alpha, spread: 0.5 });
    switch (event.type) {
      case 'place':
        this.pop.set(event.at, 1);
        this.api.play('tap', 0.9 + (this.kitchen.boards[Number(event.at[1])]?.length ?? 0) * 0.12);
        break;
      case 'cook':
        this.pop.set(event.at, 1);
        this.api.play('jump', 0.6);
        if (spot) steam(spot, 10);
        break;
      case 'ready':
        this.pop.set(event.at, 0.5);
        this.api.play('catch', 1.5);
        break;
      case 'burn':
        this.api.play('hit', 0.7);
        if (spot) {
          this.tag(spot, '¡Se quemó!', RED, 24);
          steam(spot, 18, '#4c4844', 0.5);
        }
        break;
      case 'toss':
        this.api.play('jump', 0.7);
        if (spot) steam(spot, 6, '#8c8478');
        break;
      case 'ask':
        this.wrong.set(event.at, 1);
        this.api.play('hit', 1.5);
        this.notes.say('Nadie lo pide así. Toca otra vez para tirarlo', PAPER, 2);
        break;
      case 'pour':
        break;
      case 'no':
        this.wrong.set(event.at, 1);
        this.api.play('hit', 1.6);
        if (spot) this.tag(spot, event.why, PAPER, 18);
        break;
      case 'serve': {
        const to = this.seat(event.seat);
        this.api.play('coin', 0.9 + Math.min(event.combo, 8) * 0.07);
        this.tag(to, `+${event.pay}`, GOLD, 26, -0.15);
        if (event.combo > 1) this.notes.say(`Racha ×${event.combo}`, event.combo > 3 ? GOLD : PAPER, 1.1);
        if (spot) this.flying.push({ item: event.item, from: { ...spot, y: spot.y + 0.15 }, to: { x: to.x, y: 0.12, z: -1.1 }, t: 0, pace: 3.2 });
        const [x, z] = this.tall ? [2.95, -0.75] : [1.58, -0.8];
        for (let i = 0; i < 3; i++) this.flying.push({ item: 'coin', from: { x: to.x + (i - 1) * 0.2, y: 0.2, z: -1 }, to: { x, y: 0.55, z }, t: -0.35 - i * 0.12, pace: 1.7 });
        break;
      }
      case 'happy': {
        this.api.play('win', 1.3);
        this.tag(this.seat(event.seat), event.kind === 'c' ? `¡Cinco tenedores! +${event.tip}` : `Propina +${event.tip}`, '#f0d49c', 22, 1.5);
        if (event.kind === 'm') {
          this.boost = 3;
          this.notes.say('¡Música para todos!', GOLD, 2);
        }
        const actor = this.seated[event.seat];
        const last = actor?.guest?.order.findLast(({ item }) => item.kind === 'taco') ?? actor?.guest?.order.at(-1);
        if (actor) actor.bag = last?.item ?? null;
        break;
      }
      case 'angry':
        this.api.play('hit', 0.6);
        this.shake.add(3);
        this.tag(this.seat(event.seat), '¡Me voy!', RED, 26, 1.5);
        break;
      case 'arrive':
        this.api.play('tap', 0.6);
        this.sit(event.seat);
        break;
      case 'close':
        this.finish();
    }
  }
  /** El primero de la cola se acerca al sitio libre. */
  private sit(seat: number) {
    const guest = this.kitchen.guests[seat];
    if (!guest) return;
    const old = this.seated[seat];
    if (old) this.leaving.push(old);
    const actor = this.queue.shift() ?? { body: this.cast.take(guest.kind, guest.look), x: 9, z: -6, ry: Math.PI, speed: 0, out: 0, hold: 0, bag: null, guest: null, seat, mood: 'wait' as const };
    this.seated[seat] = Object.assign(actor, { guest, seat, mood: 'wait' as const });
    this.line();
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
    const { dust } = this.world;
    dust.update(dt);
    this.notes.update(dt);
    this.boost = Math.max(0, this.boost - dt);
    this.shown = damp(this.shown, this.score, 8, dt);
    for (const map of [this.pop, this.wrong]) for (const [id, value] of map) {
      if (value < 0.01) map.delete(id);
      else map.set(id, damp(value, 0, 8, dt));
    }
    for (const tag of this.tags) tag.time += dt;
    while (this.tags[0] && this.tags[0].time > 1.3) this.tags.shift();
    for (const thing of this.flying) thing.t += dt * thing.pace;
    this.flying = this.flying.filter(({ t }) => t < 1);
    this.people(dt);
    // Vapor y humo de la plancha.
    this.smoke += dt;
    if (this.smoke < 0.09) return;
    this.smoke = 0;
    this.kitchen.grill.forEach((slot, i) => {
      const spot = this.spots.get(`g${i}`);
      if (!slot || !spot) return;
      const burnt = slot.heat >= this.kitchen.cook + this.kitchen.burn;
      const late = slot.heat > this.kitchen.cook + this.kitchen.burn * 0.6;
      dust.burst(spot.x, spot.y + 0.2, spot.z, { count: 1, color: burnt ? '#3c3835' : late ? '#8c857c' : '#e8e6e0', speed: 0.18, size: 0.26, grow: 0.7, life: burnt ? 1.8 : 1.3, up: 1, alpha: burnt ? 0.5 : late ? 0.3 : 0.16, spread: 0.5 });
    });
  }

  private people(dt: number) {
    const { time } = this;
    const go = (actor: Actor, x: number, z: number, pace: number, rest: number) => {
      const [dx, dz] = [x - actor.x, z - actor.z];
      const far = Math.hypot(dx, dz);
      actor.speed = damp(actor.speed, Math.min(pace, far * 4.5), 9, dt);
      const step = Math.min(far, actor.speed * dt);
      if (far > 0.001) { actor.x += (dx / far) * step; actor.z += (dz / far) * step; }
      const aim = far > 0.35 ? Math.atan2(-dx, -dz) : rest;
      actor.ry += Math.atan2(Math.sin(aim - actor.ry), Math.cos(aim - actor.ry)) * (1 - Math.exp(-9 * dt));
      return far;
    };
    const show = (actor: Actor, doing: 'queue' | 'wait' | 'eat' | 'angry', worry = 0, cheer = 0) => {
      const { body } = actor;
      body.group.position.set(actor.x, FLOOR, actor.z);
      body.group.rotation.y = actor.ry;
      body.pose(time, dt, { speed: actor.speed, doing, worry, cheer, music: this.boost > 0 });
    };
    this.queue.forEach((actor, i) => {
      go(actor, i ? 1.5 : -1.3, -5.6 - i * 0.7, 3.4, Math.PI + (i ? 0.25 : -0.2));
      show(actor, 'queue');
    });
    this.seated.forEach((actor, seat) => {
      if (!actor) return;
      const guest = actor.guest!;
      const x = SEAT_X[seat]!;
      const far = go(actor, x, STAND_Z, 6.4, Math.PI);
      actor.mood = guest.mood;
      if (guest.mood === 'wait') show(actor, far < 0.6 ? 'wait' : 'queue', smooth(0.42, 0.12, guest.patience / guest.full), guest.bounce);
      else {
        actor.hold += dt;
        show(actor, guest.mood === 'happy' ? 'eat' : 'angry', 0, guest.mood === 'happy' ? smooth(0.6, 0, actor.hold) : 0);
        if (actor.hold > 0.75) { this.leaving.push(actor); this.seated[seat] = null; }
      }
    });
    for (const actor of this.leaving) {
      const side = actor.seat === 0 || (actor.seat === 1 && actor.guest!.look % 2) ? -1 : 1;
      actor.out += dt;
      const clear = actor.z < -3.7 || actor.out > 1.2;
      go(actor, clear ? side * 14 : actor.x + side * 1.2, -4.3, actor.mood === 'angry' ? 5.2 : 3.9, 0);
      show(actor, actor.mood === 'happy' ? 'eat' : actor.out < 0.6 ? 'angry' : 'queue');
    }
    this.leaving = this.leaving.filter((actor) => {
      if (Math.abs(actor.x) < 9.5 && actor.out < 7) return true;
      this.cast.drop(actor.body);
      return false;
    });
  }
  override live() {
    return this.score;
  }

  override hud() {
    const { kitchen } = this;
    const waiting = kitchen.left + kitchen.guests.filter(Boolean).length;
    return [{ label: 'Clientes', value: String(waiting) }, { label: 'Pesos', value: String(this.score), hot: kitchen.stars > 0 }];
  }
  private tall = false;

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, kitchen, time } = this;
    const tall = view.height > view.width;
    this.tall = tall;
    this.spots = places(tall, kitchen.grill.length, this.trays);
    const jolt = this.shake.offset();
    if (tall) world.aim(view, 40, [jolt.x * 0.02, 9.6, 12.6], [jolt.x * 0.02, 2, 0]);
    else world.aim(view, Math.max(33, (Math.atan(0.535 / (view.width / view.height)) * 360) / Math.PI), [jolt.x * 0.02, 6.2, 11.4], [jolt.x * 0.02, 1.35, -0.5]);
    world.light(0, 0, -1);
    world.begin();
    world.backdrop(time, this.colors);
    this.counter(tall, view);
    this.stations(tall);
    for (const { item, from, to, t } of this.flying) {
      if (t < 0) continue;
      const k = smooth(0, 1, t);
      const [x, y, z] = [from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k + Math.sin(k * Math.PI) * (item === 'coin' ? 1.1 : 0.7), from.z + (to.z - from.z) * k];
      if (item === 'coin') world.bits.coin.put(x, y, z, { rx: t * 14, rz: t * 5 });
      else this.portion(item, x, y, z, 1);
    }
    world.flush();
    this.overlay(ctx, view, tall);
  }
  /** Un pedido servido: en el plato, en el aire o en la mano. */
  private portion(item: Item, x: number, y: number, z: number, s: number, ry = 0) {
    const { bits, raw } = this.world;
    if (item.kind === 'taco') bits.taco.put(x, y + 0.05, z, { s: s * 2.7, ry, rx: -0.75 });
    else if (item.kind === 'elote') raw.elote.put(x, y, z, { s: s * 0.72, ry, color: COOK.elote[1] });
    else this.drink(DRINKS.indexOf(item.drink), x, y, z, 1, s * 0.8);
  }
  private drink(i: number, x: number, y: number, z: number, full: number, s: number) {
    const { bits } = this.world;
    bits.glass.put(x, y, z, { s });
    if (full > 0.04) bits.juice.put(x, y, z, { s, sy: s * full, color: JUICE[i]! });
    if (full > 0.4) bits.ice.put(x, y + (0.72 * full - 0.03) * s, z, { s: s * smooth(0.4, 0.7, full), ry: i * 2 });
    if (full >= 1) bits.straw.put(x, y, z, { s, ry: i * 1.4 });
  }

  private counter(tall: boolean, view: View) {
    const { bits } = this.world;
    const [a, b] = this.colors;
    if (tall) for (const z of [0.75, 4.2]) bits.deck.put(0, 0, z);
    else { bits.deck.put(0, 0, 0.78); bits.deck.put(0, -0.001, 4.86); }
    bits.ledge.put(0, 0, -1.16);
    // El toldo queda pegado al borde de arriba, sea cual sea la pantalla.
    let roof = 4;
    while (roof < 8 && this.world.project(view, 0, roof + 0.42, -1.1).y > 0) roof += 0.05;
    if (!tall) for (let i = -13; i <= 13; i++) bits.valance.put(i * 0.62, roof, -1.1, { rx: Math.sin(this.time * 1.4 + i * 0.5) * 0.05, color: i % 2 ? b : a });
    const beat = this.boost > 0 ? Math.abs(Math.sin(this.time * 9)) * 0.03 : 0;
    if (tall) bits.keepsake.put(3.45, 0, -0.55, { s: 0.55 });
    else {
      bits.keepsake.put(-6.12, 0, -0.35, { s: 0.74, ry: 0.35 });
      bits.lime.put(-0.95, 0, -0.74, { s: 0.8 });
      bits.bottle.put(0.85, 0, -0.76, { color: '#a02c1c' });
      bits.bottle.put(1.12, 0, -0.72, { color: '#4c7438' });
      bits.napkins.put(-1.62, 0, -0.86, { s: 0.8, ry: 0.1 });
      bits.spatula.put(6.35, 0.03, 0.1, { ry: 0.2 });
    }
    if (this.api.upgrade('tips') > 0 || !tall) bits.tips.put(tall ? 2.95 : 1.58, 0, tall ? -0.75 : -0.8, { s: tall ? 0.6 : 0.8 });
    if (this.api.upgrade('radio') > 0 && !tall) bits.radio.put(-5.95, beat, 1.12, { ry: 0.3, s: 0.8 });
  }

  private stations(tall: boolean) {
    const { world, kitchen, time } = this;
    const { bits, heaps, tops, raw } = world;
    const jump = (id: Station) => (this.pop.get(id) ?? 0) ** 2 * 0.22;
    const jog = (id: Station) => Math.sin(time * 55) * (this.wrong.get(id) ?? 0) * 0.07;
    for (const id of this.trays) {
      const { x, y, z } = this.spots.get(id)!;
      const px = x + jog(id);
      const dip = 1 - (this.pop.get(id) ?? 0) * 0.06;
      if (id === 'tortilla') {
        bits.basket.put(px, y, z, { s: 1.05 });
        if (jump(id) > 0.01) bits.bread.put(px, y + 0.44 + jump(id) * 2, z, { s: 1.05, rx: jump(id) });
        continue;
      }
      bits.tray.put(px, y, z);
      heaps[id as Food].put(px, y, z, { sy: dip, color: id in COOK ? COOK[id as keyof typeof COOK][0] : '#ffffff' });
    }
    // Plancha
    const slots = kitchen.grill.map((_, i) => this.spots.get(`g${i}`)!);
    if (tall) bits.pan.put(slots.reduce((sum, spot) => sum + spot.x, 0) / slots.length, 0, 2, { sx: (slots.length * 1.12 + 0.35) / 2.9, sz: 0.6 });
    else bits.pan.put(4.6, 0, 0.15);
    kitchen.grill.forEach((slot, i) => {
      if (!slot) return;
      const id: Station = `g${i}`;
      const { x, y, z } = this.spots.get(id)!;
      const { heat, raw: kind } = slot;
      const burnt = heat >= kitchen.cook + kitchen.burn;
      const [pale, done] = COOK[kind];
      const over = clamp((heat - kitchen.cook) / kitchen.burn, 0, 1);
      const color = burnt ? '#1c1714' : heat >= kitchen.cook ? mix(done, '#4c3020', over ** 2 * 0.6) : mix(pale, done, (heat / kitchen.cook) ** 1.4);
      const sizzle = heat < kitchen.cook ? Math.sin(time * 41 + i) * 0.004 : 0;
      raw[kind].put(x + jog(id) + sizzle, y + 0.05 + jump(id), z, { s: 1.08 - (heat / (kitchen.cook + kitchen.burn)) * 0.1, ry: i * 1.3 + (kind === 'elote' ? 0.4 : 0), rx: jump(id) * 0.6, color });
    });
    // Tablas y tacos
    kitchen.boards.forEach((fill, i) => {
      const id: Station = `b${i}`;
      const spot = this.spots.get(id)!;
      bits.board.put(spot.x, spot.y, spot.z, { ry: tall ? HALF : 0.5 - i * 0.12 });
      if (!fill) return;
      const [x, lift] = [spot.x + jog(id), jump(id)];
      const wanted = kitchen.guests.some((guest) => guest?.mood === 'wait' && guest.order.some(({ item, done }) => !done && item.kind === 'taco' && item.fill.length === fill.length && fill.every((f) => item.fill.includes(f))));
      if (wanted) bits.match.put(spot.x, 0.02, spot.z, { s: 1 + Math.sin(time * 5) * 0.012, color: GREEN });
      bits.shell.put(x, 0.085 + lift * 0.4, spot.z, { ry: i * 1.9 });
      const meat = fill.find((f) => f === 'carne' || f === 'pollo');
      if (meat) tops[meat].put(x, 0.1 + lift * 0.4, spot.z, { ry: i, color: COOK[meat as 'carne' | 'pollo'][1] });
      const rest = fill.filter((f) => f !== meat);
      rest.forEach((f, k) => tops[f].put(x, (meat ? 0.13 : 0.06) + k * 0.05 + lift, spot.z, { ry: i + k * 2.1, s: 0.96 }));
    });
    DRINKS.forEach((drink, i) => {
      if (!kitchen.menu.has(drink)) return;
      const id: Station = `d${i}`;
      const { x, y, z } = this.spots.get(id)!;
      const full = kitchen.glasses[i]!;
      const px = x + jog(id);
      bits.coaster.put(x, y, z);
      this.drink(i, px, y + 0.03 + jump(id) * 0.6, z, full, 1.12);
      // La jarra se inclina sola mientras se llena el vaso.
      const tip = smooth(0, 0.05, full) * smooth(1, 0.95, full);
      const [jx, jz] = tall ? [x + 0.12, z - 0.86] : [x + 0.05, z - 0.85];
      const [ux, uy, uz] = [jx + (px + 0.62 - jx) * tip, tip * 1.0, jz + (z - jz) * tip];
      bits.jug.put(ux, y + uy, uz, { rz: tip * 1.15, s: tall ? 0.8 : 1, color: JUICE[i]! });
      if (tip > 0.9 && full < 0.96) bits.stream.put(px + 0.0, y + 0.1 + full * 0.7, z, { sy: 1.24 - full * 0.7, color: JUICE[i]! });
    });
    // Lo que ya tiene cada cliente delante, y lo que se lleva en la mano.
    kitchen.guests.forEach((guest, seat) => {
      if (!guest || guest.mood !== 'wait') return;
      const served = guest.order.filter(({ done }) => done);
      served.forEach(({ item }, i) => {
        const x = SEAT_X[seat]! + (i - (served.length - 1) / 2) * 0.66;
        bits.plate.put(x, 0.07, -1.12);
        if (guest.bounce < 0.3 || i < served.length - 1) this.portion(item, x, 0.1, -1.12, 0.9);
      });
    });
    for (const actor of [...this.seated, ...this.leaving]) if (actor?.bag && actor.mood === 'happy') {
      const { grip } = actor.body;
      if (actor.bag.kind === 'drink') this.drink(DRINKS.indexOf(actor.bag.drink), grip.x, grip.y - 0.35, grip.z, 0.8, 0.5);
      else if (actor.bag.kind === 'elote') world.raw.elote.put(grip.x, grip.y - 0.04, grip.z, { s: 0.5, ry: actor.ry, color: COOK.elote[1] });
      else bits.taco.put(grip.x, grip.y, grip.z, { s: M * 1.15, ry: actor.ry });
    }
  }

  private overlay(ctx: CanvasRenderingContext2D, view: View, tall: boolean) {
    const { kitchen, world, time } = this;
    const { width } = view;
    // Punto de cada pieza en la plancha: se llena, está lista y se pasa.
    kitchen.grill.forEach((slot, i) => {
      if (!slot || slot.heat >= kitchen.cook + kitchen.burn) return;
      const spot = this.spots.get(`g${i}`)!;
      const p = world.project(view, spot.x + 0.36, spot.y + 0.42, spot.z);
      const ready = slot.heat >= kitchen.cook;
      const over = ready ? (slot.heat - kitchen.cook) / kitchen.burn : 0;
      const r = tall ? 9 : 10;
      ctx.lineCap = 'butt';
      ctx.fillStyle = PLATE; ctx.beginPath(); ctx.arc(p.x, p.y, r + 3, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgb(240 236 226 / .3)'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.arc(p.x, p.y, r - 1.2, 0, 7); ctx.stroke();
      ctx.strokeStyle = ready ? (over > 0.6 ? (Math.sin(time * 14) > 0 ? RED : GOLD) : GREEN) : PAPER;
      ctx.lineWidth = 3.4; ctx.beginPath(); ctx.arc(p.x, p.y, r - 1.2, -HALF, -HALF + Math.PI * 2 * (ready ? 1 - over : slot.heat / kitchen.cook)); ctx.stroke();
      if (ready) { ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(p.x - 3.6, p.y + 0.2); ctx.lineTo(p.x - 0.8, p.y + 3); ctx.lineTo(p.x + 4, p.y - 3); ctx.stroke(); }
    });
    for (const guest of kitchen.guests) if (guest && guest.mood === 'wait' && guest.enter > 0.85) this.ticket(ctx, view, guest, tall);
    // Lo que falta para cada estrella
    const w = Math.min(tall ? 190 : 240, width * 0.44);
    const [x, y] = [width / 2 - w / 2, view.top + (tall ? 20 : 12) + (this.api.party ? 34 : 0)];
    const [one, two, three] = kitchen.goals;
    const share = (money: number) => (money < one ? (money / one) * 0.4 : money < two ? 0.4 + ((money - one) / (two - one)) * 0.3 : 0.7 + Math.min(1, (money - two) / (three - two)) * 0.3);
    ctx.fillStyle = PLATE;
    ctx.fillRect(x - 12, y - 10, w + 28, 24);
    meter(ctx, x, y, w, 4, share(this.shown), GOLD);
    [0.4, 0.7, 1].forEach((k, i) => star(ctx, x + w * k, y + 2, 8, kitchen.money >= kitchen.goals[i]! ? GOLD : '#8c8478'));
    for (const { text, color, spot, time: t, size } of this.tags) {
      const p = world.project(view, spot.x, spot.y, spot.z);
      ctx.save();
      ctx.globalAlpha = clamp(Math.min(t * 9, (1.3 - t) * 3.4), 0, 1);
      ctx.font = `600 ${size}px ${TYPE.family}`;
      const wide = ctx.measureText(text).width / 2 + 9;
      const [tx, ty] = [clamp(p.x, wide + 4, width - wide - 4), p.y - smooth(0, 0.5, t) * 16];
      ctx.fillStyle = PLATE;
      ctx.fillRect(tx - wide, ty - size * 0.62, wide * 2, size * 1.24);
      label(ctx, text, tx, ty, size, color, TYPE);
      ctx.restore();
    }
    this.notes.render(ctx, width / 2, view.top + (tall ? 58 : 46), 22, TYPE, true);
    if (this.help && !this.over && this.intro <= 0) {
      const p = this.spots.get(this.help)!;
      const s = world.project(view, p.x, p.y + 0.55, p.z);
      const bob = Math.sin(time * 5) * 3;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const [color, line] of [['rgb(20 17 15 / .75)', 9], [GOLD, 4.5]] as const) {
        ctx.strokeStyle = color; ctx.lineWidth = line; ctx.beginPath();
        ctx.moveTo(s.x, s.y - 40 + bob); ctx.lineTo(s.x, s.y - 8 + bob); ctx.moveTo(s.x - 11, s.y - 19 + bob); ctx.lineTo(s.x, s.y - 8 + bob); ctx.lineTo(s.x + 11, s.y - 19 + bob); ctx.stroke();
      }
    }
    if (this.intro > 0) this.card(ctx, view);
    this.api.rivals().slice(0, 4).forEach((rival, i) => rivalFace(ctx, rival, width - 24 - i * 34, view.top + (tall ? 44 : 30), 13));
  }

  private card(ctx: CanvasRenderingContext2D, view: View) {
    const { kitchen } = this;
    const { fresh } = kitchen;
    const extra = kitchen.number > 1 && fresh.length > 0;
    const w = Math.min(360, view.width - 40);
    const h = 112 + (extra ? 58 : 0);
    ctx.save();
    ctx.globalAlpha = clamp(Math.min(this.intro, 2.6 - this.intro) * 5, 0, 1);
    ctx.translate(view.width / 2, view.height * 0.42);
    ctx.fillStyle = 'rgb(20 17 15 / .9)'; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = this.colors[0]; ctx.fillRect(-w / 2, -h / 2, w, 4);
    label(ctx, `Día ${kitchen.number}`, 0, -h / 2 + 26, 17, GOLD, TYPE);
    label(ctx, kitchen.day.name, 0, -h / 2 + 55, 32, PAPER, TYPE);
    label(ctx, `${kitchen.day.line.length} clientes. Consigue ${kitchen.goals[0]} pesos`, 0, -h / 2 + 87, 17, '#c8bca8', TYPE);
    if (extra) {
      ctx.fillStyle = 'rgb(255 255 255 / .09)'; ctx.fillRect(-w / 2 + 16, h / 2 - 60, w - 32, 46);
      icon(ctx, fresh[0]!, -w / 2 + 46, h / 2 - 37, 38);
      label(ctx, `Nuevo: ${NEWS[fresh[0]!]}`, -w / 2 + 74, h / 2 - 37, 20, PAPER, TYPE, 'left');
    }
    ctx.restore();
  }

  /** La comanda de cada cliente: qué lleva, qué está servido y cuánto aguanta. */
  private ticket(ctx: CanvasRenderingContext2D, view: View, guest: Guest, tall: boolean) {
    const tallness = guest.kind === 'a' ? 3.02 : guest.kind === 'm' || guest.kind === 'l' ? 3.3 : 3.18;
    const head = this.world.project(view, SEAT_X[guest.seat]!, FLOOR + tallness, SEAT_Z);
    const k = tall ? 0.94 : 1.06;
    const [row, cell] = [31 * k, 30 * k];
    const widest = Math.max(...guest.order.map(({ item }) => (item.kind === 'taco' ? item.fill.length : 1)));
    const w = Math.max(58, widest * cell + 14);
    const h = guest.order.length * row + 14;
    const left = guest.patience / guest.full;
    const x = clamp(head.x, w / 2 + 4, view.width - w / 2 - 4) + (left < 0.25 ? Math.sin(this.time * 20) * 1.4 : 0);
    const y = Math.max(view.top + (tall ? 40 : 30), head.y - h - 10);
    ctx.save();
    ctx.shadowColor = 'rgb(0 0 0 / .4)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2;
    ctx.fillStyle = PAPER;
    ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h);
    ctx.lineTo(x + 7, y + h); ctx.lineTo(clamp(head.x, x - w / 2 + 7, x + w / 2 - 7), y + h + 8); ctx.lineTo(x - 7, y + h); ctx.lineTo(x - w / 2, y + h); ctx.closePath(); ctx.fill();
    ctx.restore();
    guest.order.forEach(({ item, done }, i) => {
      const cy = y + 4 + row * (i + 0.5);
      if (i > 0) { ctx.fillStyle = 'rgb(42 34 28 / .18)'; ctx.fillRect(x - w / 2 + 7, cy - row / 2, w - 14, 1); }
      ctx.globalAlpha = done ? 0.25 : 1;
      if (item.kind === 'taco') item.fill.forEach((food, n) => icon(ctx, food, x + (n - (item.fill.length - 1) / 2) * cell, cy, cell));
      else icon(ctx, item.kind === 'drink' ? item.drink : 'elote', x, cy, cell);
      ctx.globalAlpha = 1;
      if (!done) return;
      ctx.strokeStyle = '#3c7c34'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(x - 8, cy); ctx.lineTo(x - 2, cy + 6); ctx.lineTo(x + 9, cy - 7); ctx.stroke();
    });
    meter(ctx, x - w / 2 + 6, y + h - 7, w - 12, 3.5, clamp(left, 0, 1), left < 0.3 ? '#c03828' : left < 0.55 ? '#d08c24' : '#4c8c44', 'rgb(42 34 28 / .18)');
  }
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) ctx.lineTo(x + Math.sin((i * Math.PI) / 5) * r * (i % 2 ? 0.44 : 1), y - Math.cos((i * Math.PI) / 5) * r * (i % 2 ? 0.44 : 1));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}
function mix(a: string, b: string, t: number) {
  const part = (hex: string, i: number) => Number.parseInt(hex.slice(i, i + 2), 16);
  return `#${[1, 3, 5].map((i) => Math.round(part(a, i) + (part(b, i) - part(a, i)) * t).toString(16).padStart(2, '0')).join('')}`;
}

/** Detrás del menú: el puesto elegido, visto desde la plaza. */
export class StandShowcase extends BaseScene {
  readonly world: Stand;
  private readonly colors: readonly [string, string];
  private readonly crew;
  private smoke = 0;

  constructor(api: SceneApi) {
    super(api);
    const skin = BAG.skins.find(({ id }) => id === api.skin) ?? BAG.skins[0]!;
    this.colors = skin.colors as [string, string];
    this.world = new Stand(0, skin.id, this.colors, skin.name);
    const cast = new Cast((one) => this.world.scene.add(one.group));
    this.crew = [{ body: cook(), x: 0.2, z: -4.7, ry: Math.PI, doing: 'wait' as const }, { body: cast.take('n', 1), x: -1.9, z: -0.7, ry: 0.15, doing: 'queue' as const }, { body: cast.take('m', 0), x: 3.7, z: -0.4, ry: 0.5, doing: 'eat' as const }, { body: cast.take('n', 0), x: -3.7, z: -0.1, ry: -0.35, doing: 'queue' as const }];
    this.world.scene.add(this.crew[0]!.body.group);
    for (let i = 0; i < 40; i++) this.update(1 / 60);
  }

  protected step() {}
  override update(dt: number) {
    super.update(dt);
    const { world, crew } = this;
    for (const { body, x, z, ry, doing } of crew) {
      body.group.position.set(x, FLOOR, z);
      body.group.rotation.y = ry;
      body.pose(this.time, dt, { speed: 0, doing, worry: 0, cheer: 0 });
    }
    world.dust.update(dt);
    this.smoke += dt;
    if (this.smoke < 0.12) return;
    this.smoke = 0;
    world.dust.burst(1.9, 0.35, -3.3, { count: 1, color: '#e8e6e0', speed: 0.2, size: 0.3, grow: 0.8, life: 1.6, up: 1, alpha: 0.18, spread: 0.7 });
  }

  protected draw(_: CanvasRenderingContext2D, view: View) {
    const { world, time } = this;
    const { bits, heaps, raw } = world;
    world.begin();
    world.backdrop(time, this.colors, false);
    const z = -3.4;
    world.putCart(0, z);
    const top = FLOOR + 0.925 * M;
    (['queso', 'tomate', 'aguacate', 'cebolla'] as const).forEach((id, i) => {
      bits.tray.put(-0.55 + i * 0.62, top, z + 0.45, { s: 0.54 });
      heaps[id].put(-0.55 + i * 0.62, top, z + 0.45, { s: 0.54 });
    });
    bits.basket.put(-1.3, top, z + 0.4, { s: 0.6 });
    bits.pan.put(2, top, z - 0.1, { s: 0.42 });
    raw.carne.put(1.8, top + 0.08, z - 0.1, { s: 0.5, color: COOK.carne[1] });
    raw.pollo.put(2.25, top + 0.08, z, { s: 0.45, color: COOK.pollo[1] });
    bits.jar.put(-2.25, top, z + 0.1, { s: 0.8, color: JUICE[0] });
    bits.jar.put(-1.75, top, z - 0.45, { s: 0.8, color: JUICE[1] });
    bits.keepsake.put(2.35, FLOOR + 0.965 * M, z + 1.16, { s: 0.4 });
    bits.bottle.put(-0.9, FLOOR + 0.965 * M, z + 1.14, { s: 0.7, color: '#a02c1c' });
    bits.bottle.put(-0.66, FLOOR + 0.965 * M, z + 1.14, { s: 0.7, color: '#4c7438' });
    bits.taco.put(this.crew[2]!.body.grip.x, this.crew[2]!.body.grip.y, this.crew[2]!.body.grip.z, { s: M * 1.15, ry: 0.5 });
    world.flush();
    world.light(0, 0, -2);
    if (view.width > view.height) world.aim(view, 34, [-2.4, 2.2, 10.5], [-3.1, 0.95, -3]);
    else world.aim(view, 36, [0.8, 2.4, 13], [0, -0.6, -3]);
  }
}
