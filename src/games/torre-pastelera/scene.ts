import { BaseScene, clamp, damp, rivalFace } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Dust, label, Notes } from '@/game-kit/studio';
import { FLAVORS, Pantry, Ship } from './models';

const LAYER = 0.62;
const START = 3.3;
/** Pisos por pedido: al completarlo se entrega y empieza otra tarta encima. */
const ORDER = 12;
const GAP = 1.35;
const PALE = '#f2ece0';
const TYPE = { family: "'Barlow Condensed'" };
const hash = (n: number) => Math.abs(Math.sin(n * 91.7) * 43758.5) % 1;
const PLACES = ['El pueblo', 'Las nubes', 'El atardecer', 'El espacio'] as const;
const CLIENTS = ['un cumpleaños', 'una boda', 'el alcalde', 'la abuela', 'un bautizo', 'el circo', 'la reina', 'el faro', 'un robot', 'la luna'] as const;

type Kind = 'plain' | 'gold' | 'jelly' | 'ice';
interface Layer { x: number; z: number; w: number; d: number; y: number; flavor: number; kind: Kind; fall: number }
interface Crumb extends Layer { vx: number; vy: number; vz: number; spin: number; turn: number }

const SPECIAL: Record<Kind, { name: string; color: string }> = {
  plain: { name: '', color: '' }, gold: { name: 'Pan de oro: +6 guindas', color: '#f0c87c' }, jelly: { name: 'Gelatina: tiembla', color: '#f0a090' }, ice: { name: 'Helado: va rápido', color: '#b8dce8' },
};

/** Se suelta un piso tras otro; lo que sobresale se corta. Cada doce se entrega el pedido. */
export class TorrePasteleraScene extends BaseScene {
  readonly world = new Pantry();
  /** Dos dirigibles: uno trae el piso y el otro se marcha después de soltarlo. */
  private readonly ships: [Ship, Ship];
  private readonly dust = new Dust(this.world.scene, 260, 7, 0.6);
  private readonly notes = new Notes();
  private readonly show: boolean;
  private readonly size: number;
  /** Tarta en marcha: el primer piso es la base. */
  private stack: Layer[] = [];
  /** Tartas entregadas, que siguen sosteniendo a las de arriba. */
  private done: Layer[] = [];
  private tops: Layer[] = [];
  private floors = 0;
  private plates: { y: number; w: number; d: number; x: number; z: number }[] = [];
  private crumbs: Crumb[] = [];
  private moving: Layer;
  private phase = -Math.PI / 2;
  private streak = 0;
  private best = 0;
  private perfect = 0;
  private coins = 0;
  private orders = 0;
  private nets: number;
  private camera = 0;
  private squash = 0;
  private place = 0;
  private card = 3;
  /** Llegada del piso que cuelga, y el dirigible que se va. */
  private arrive = 1;
  private lean = 0;
  private away = { x: 0, y: 0, z: 0, vx: 0, vz: 0, turn: 0, time: 9 };

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.ships = [new Ship(api.skin), new Ship(api.skin)];
    this.world.scene.add(...this.ships.map(({ group }) => group));
    this.size = START + api.upgrade('start') * 0.22;
    this.nets = api.upgrade('spoon');
    this.plates.push({ y: -0.4, w: this.size, d: this.size, x: 0, z: 0 });
    this.stack.push({ x: 0, z: 0, w: this.size, d: this.size, y: 0, flavor: 0, kind: 'plain', fall: 0 });
    if (show) for (let i = 1; i < 7; i++) this.stack.push({ x: Math.sin(i * 2) * 0.12, z: Math.cos(i * 3) * 0.12, w: this.size - i * 0.16, d: this.size - i * 0.16, y: i * LAYER, flavor: i % 6, kind: 'plain', fall: 0 });
    this.moving = this.next();
  }

  protected pointer({ type }: PointerInput) {
    if (type === 'down') this.drop();
  }

  protected action(_: string, down: boolean) {
    if (down) this.drop();
  }

  /** El eje se alterna: un piso viene por la izquierda y el siguiente por la derecha. */
  private get axis(): 'x' | 'z' {
    return this.floors % 2 ? 'z' : 'x';
  }

  private get speed() {
    const base = 1.55 + Math.min(this.floors, 70) * 0.022;
    return base * (this.moving.kind === 'ice' ? 1.35 : this.moving.kind === 'gold' ? 1.15 : 1);
  }

  private next(): Layer {
    const top = this.stack.at(-1)!;
    const n = this.floors + 1;
    const roll = this.rng();
    const kind: Kind = n < 6 || this.show ? 'plain' : roll < 0.1 ? 'gold' : n > ORDER && roll < 0.22 ? 'jelly' : n > ORDER * 2 && roll < 0.33 ? 'ice' : 'plain';
    const flavor = (top.flavor + 1 + Math.floor(this.rng() * (FLAVORS.length - 1))) % FLAVORS.length;
    this.phase = this.rng() < 0.5 ? -Math.PI / 2 : Math.PI / 2;
    if (kind !== 'plain') this.say(SPECIAL[kind].name, SPECIAL[kind].color);
    return { x: top.x, z: top.z, w: top.w, d: top.d, y: top.y + LAYER, flavor, kind, fall: 0 };
  }

  /** El dirigible, ya sin peso, sube y sigue su camino. */
  private leave() {
    const { moving, axis } = this;
    const speed = Math.cos(this.phase) * this.speed * 3;
    this.away = { x: moving.x, y: moving.y, z: moving.z, vx: axis === 'x' ? speed : 0, vz: axis === 'z' ? speed : 0, turn: this.ships[0].group.rotation.y, time: 0 };
    this.arrive = 0;
  }

  private drop() {
    this.leave();
    const top = this.stack.at(-1)!;
    const { moving, axis } = this;
    const side = axis === 'x' ? 'w' : 'd';
    const offset = moving[axis] - top[axis];
    if (Math.abs(offset) >= (moving[side] + top[side]) / 2 - 0.03) {
      this.miss(offset, axis);
      return;
    }
    const landed: Layer = { ...moving, fall: 1 };
    const easy = 0.13 + this.api.upgrade('eye') * 0.022;
    if (Math.abs(offset) <= easy) {
      this.streak += 1;
      this.perfect += 1;
      this.best = Math.max(this.best, this.streak);
      landed[axis] = top[axis];
      if (this.streak >= 2) {
        const grow = 0.14 + this.api.upgrade('cream') * 0.035;
        landed.w = Math.min(this.size, landed.w + grow);
        landed.d = Math.min(this.size, landed.d + grow);
      }
      this.api.play('coin', 1 + Math.min(this.streak, 9) * 0.08);
      this.say(this.streak > 1 ? `Clavado ×${this.streak}` : 'Clavado', this.streak > 2 ? '#f0c87c' : '#ffffff');
      // Azúcar glas que salta por los cuatro costados.
      for (let i = 0; i < 4; i++) this.dust.burst(landed.x + (i < 2 ? (i ? 1 : -1) * landed.w * 0.5 : 0), landed.y - LAYER / 2, landed.z + (i > 1 ? (i > 2 ? 1 : -1) * landed.d * 0.5 : 0), { count: 7 + Math.min(this.streak, 6), color: '#f4ece0', speed: 1.5, size: 0.14, grow: 0.7, life: 0.6, up: 1, alpha: 0.4, spread: 1.4 });
    } else {
      this.streak = 0;
      const [a, b] = [Math.max(moving[axis] - moving[side] / 2, top[axis] - top[side] / 2), Math.min(moving[axis] + moving[side] / 2, top[axis] + top[side] / 2)];
      const way = Math.sign(offset);
      const cut = moving[side] - (b - a);
      const crumb: Crumb = { ...moving, vx: 0, vy: 0.6, vz: 0, spin: way * 2.6, turn: 0 };
      crumb[side] = cut;
      crumb[axis] = way > 0 ? b + cut / 2 : a - cut / 2;
      crumb[axis === 'x' ? 'vx' : 'vz'] = way * 1.3;
      this.crumbs.push(crumb);
      this.dust.burst(crumb.x - (axis === 'x' ? (way * cut) / 2 : 0), crumb.y, crumb.z - (axis === 'z' ? (way * cut) / 2 : 0), { count: 26, color: [FLAVORS[moving.flavor]!.cake, FLAVORS[moving.flavor]!.fill], speed: 1.3, size: 0.07, grow: 0, life: 0.9, up: 1.8, alpha: 1, spread: 1 });
      landed[side] = b - a;
      landed[axis] = (a + b) / 2;
      this.api.play('bounce', 0.8);
    }
    this.stack.push(landed);
    this.floors += 1;
    this.score += 1 + Math.min(this.streak, 5);
    const pay = (moving.kind === 'gold' ? 6 : 0) + (this.streak >= 3 ? 1 : 0);
    this.coins += pay;
    this.squash = 1;
    if (this.floors % ORDER === 0) this.deliver();
    this.enter();
    this.moving = this.next();
  }

  /** Pedido listo: base nueva sobre columnas, y la tarta recupera anchura. */
  private deliver() {
    const top = this.stack.at(-1)!;
    this.orders += 1;
    this.coins += 8 + this.orders * 2 + this.api.upgrade('tip') * 4;
    this.score += 5;
    this.card = 2.6;
    this.api.play('win');
    this.dust.burst(top.x, top.y + 0.6, top.z, { count: 50, color: ['#f4ece0', '#e0c890'], speed: 3.4, size: 0.12, grow: 0.5, up: 4, life: 1.1, alpha: 0.6, spread: 2 });
    const w = Math.min(this.size, Math.max(top.w + 0.5, this.size * 0.72));
    const d = Math.min(this.size, Math.max(top.d + 0.5, this.size * 0.72));
    const y = top.y + GAP;
    this.plates.push({ y: y - LAYER / 2 - 0.1, x: top.x, z: top.z, w, d });
    top.fall = 0;
    this.tops.push(top);
    this.done.push(...this.stack);
    this.stack = [{ ...top, w, d, y, kind: 'plain', fall: 1 }];
  }

  private enter() {
    const height = this.stack.at(-1)!.y;
    const place = height > 52 ? 3 : height > 32 ? 2 : height > 12 ? 1 : 0;
    if (place <= this.place) return;
    this.place = place;
    this.say(PLACES[place]!, '#ffffff', 2.4);
  }

  private miss(offset: number, axis: 'x' | 'z') {
    const { moving } = this;
    const way = Math.sign(offset);
    this.crumbs.push({ ...moving, vx: axis === 'x' ? way * 0.8 : 0, vz: axis === 'z' ? way * 0.8 : 0, vy: 0, spin: way * 1.6, turn: 0 });
    this.api.play('hit');
    this.streak = 0;
    if (this.nets > 0) {
      this.nets -= 1;
      this.say('La red de azúcar lo ha salvado', '#f0c87c');
      this.moving = this.next();
      return;
    }
    this.end('El piso se ha caído', {
      delay: 1.2, score: this.score, coins: this.coins + Math.floor(this.floors / 3),
      counts: { floors: this.floors, perfect: this.perfect, streak: this.best, orders: this.orders, coins: this.coins, place: this.place },
      detail: this.floors < 6 ? 'Toca justo cuando el piso esté encima del anterior.' : undefined,
      stats: [{ label: 'Pisos', value: String(this.floors) }, { label: 'Pedidos', value: String(this.orders) }, { label: 'Mejor racha', value: String(this.best) }],
    });
  }

  protected step(dt: number) {
    this.phase += dt * this.speed;
    const top = this.stack.at(-1)!;
    const swing = this.show ? 0.25 : 4.1;
    const wave = this.moving.kind === 'jelly' ? Math.sin(this.time * 11) * 0.16 : 0;
    this.moving[this.axis] = top[this.axis] + Math.sin(this.phase) * swing + wave;
    this.card -= dt;
  }

  override update(dt: number) {
    super.update(dt);
    this.dust.update(dt);
    this.notes.update(dt);
    this.arrive = damp(this.arrive, 1, 7, dt);
    this.lean = damp(this.lean, this.axis === 'z' ? 1 : 0, 5, dt);
    const { away } = this;
    away.time += dt;
    away.y += Math.min(away.time * 5, 3.4) * dt;
    away.x += away.vx * dt;
    away.z += away.vz * dt;
    this.camera = damp(this.camera, this.stack.at(-1)!.y, 4, dt);
    this.squash = damp(this.squash, 0, 9, dt);
    for (const layer of this.stack.slice(-2)) layer.fall = Math.max(0, layer.fall - dt * 8);
    for (const c of this.crumbs) {
      c.vy -= 15 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.z += c.vz * dt;
      c.turn += c.spin * dt;
    }
    this.crumbs = this.crumbs.filter((c) => c.y > this.camera - 16);
  }

  private say(message: string, color: string, life = 1.3) {
    if (!this.show) this.notes.say(message, color, life);
  }

  override hud() {
    const { best, target } = this.api;
    const goal = target ?? best;
    return [{ label: 'Puntos', value: String(this.score), hot: goal !== null && this.score > goal }, { label: 'Pedido', value: `${this.floors % ORDER}/${ORDER}` }, { label: 'Guindas', value: String(this.coins) }];
  }

  /** Bizcocho, relleno, bizcocho y cobertura que gotea. `turn` y `tip` lo hacen caer girando. */
  private slab({ x, y, z, w, d, flavor, kind }: Layer, turn = 0, tip = 0, crush = 0) {
    const { bits } = this.world;
    const { cake, fill, cream } = FLAVORS[flavor]!;
    const h = LAYER * (1 - crush * 0.22);
    const wide = 1 + crush * 0.04;
    const pose = { rz: turn, rx: tip };
    const at = (up: number) => [x - Math.sin(turn) * up, y - LAYER / 2 + h / 2 + Math.cos(turn) * Math.cos(tip) * up, z + Math.sin(tip) * up] as const;
    const part = (prop: (typeof bits)['sponge'], up: number, tall: number, grow: number, color: string) => prop.put(...at(up * h), { ...pose, sx: (w + grow) * wide, sy: tall * h, sz: (d + grow) * wide, color });
    if (kind === 'jelly') part(bits.jelly, -0.08, 0.84, 0, '#b02430');
    else if (kind === 'gold') part(bits.leaf, -0.08, 0.84, 0, '#e8b850');
    else {
      const soft = kind === 'ice';
      const dough = soft ? bits.cream : bits.sponge;
      part(dough, -0.32, 0.36, 0, soft ? '#d8b8a8' : cake);
      part(bits.cream, -0.09, 0.1, 0.03, soft ? '#e8e0d0' : fill);
      part(dough, 0.14, 0.36, 0, soft ? '#c8d0b4' : cake);
    }
    const coat = kind === 'gold' ? '#dccfb0' : kind === 'ice' ? '#4c2c20' : kind === 'jelly' ? '#dcd0c0' : cream;
    part(bits.cream, 0.4, 0.2, 0.05, coat);
    if (Math.abs(turn) + Math.abs(tip) > 0.08) return;
    const edge = y - LAYER / 2 + h * 0.9;
    const r = h * 0.1;
    const [hw, hd] = [(w / 2 + 0.02) * wide, (d / 2 + 0.02) * wide];
    for (const k of [-1, 1]) {
      bits.lip.put(x, edge, z + k * hd, { sx: hw * 2, sy: r, sz: r, color: coat });
      bits.lip.put(x + k * hw, edge, z, { ry: Math.PI / 2, sx: hd * 2, sy: r, sz: r, color: coat });
      for (const j of [-1, 1]) bits.corner.put(x + k * hw, edge, z + j * hd, { s: r, color: coat });
    }
    // Solo se ven los dos lados que dan a la cámara.
    for (const [side, long] of [[0, w], [1, d]] as const) {
      const count = Math.round(long / 0.27);
      for (let i = 0; i < count; i++) {
        const seed = i * 7.3 + flavor * 5 + side * 31 + y * 3;
        if (hash(seed + 2) < 0.16) continue;
        const along = ((i + 0.2 + hash(seed) * 0.6) / count - 0.5) * long;
        bits.drip.put(x + (side ? hw + 0.015 : along), edge - 0.02, z + (side ? along : hd + 0.015), { sy: 0.45 + hash(seed + 1) ** 1.5 * 1.25, sx: 0.85 + hash(seed + 3) * 0.45, sz: 0.8, color: coat });
      }
    }
  }

  /** Rosetas y fruta sobre una tarta terminada. */
  private garnish({ x, y, z, w, d, flavor }: Layer) {
    const { bits } = this.world;
    const { cream, fruit } = FLAVORS[flavor]!;
    const top = y + LAYER / 2;
    const n = 10;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI * 2;
      const [cx, cz] = [Math.cos(a), Math.sin(a)];
      const k = 0.42 / Math.max(Math.abs(cx), Math.abs(cz));
      bits.rosette.put(x + cx * k * w, top, z + cz * k * d, { ry: i * 2, s: Math.min(1, w * 0.5), color: cream });
    }
    for (let i = 0; i < 11; i++) {
      const [a, r] = [i * 2.4, Math.sqrt(i / 11) * 0.27];
      bits[i % 4 === 3 ? 'blueberry' : fruit].put(x + Math.cos(a) * r * w, top, z + Math.sin(a) * r * d, { ry: i * 1.9, rz: (hash(i) - 0.5) * 0.7, rx: (hash(i + 9) - 0.5) * 0.7, s: 1.05 + hash(i + 4) * 0.25 });
    }
  }

  private link(a: readonly [number, number, number], b: readonly [number, number, number]) {
    const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const long = Math.hypot(dx, dy, dz);
    this.world.bits.rope.put((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, { sy: long, rz: Math.asin(-dx / long), rx: Math.atan2(dz, dy) });
  }

  /** El dirigible va un poco por delante de la carga, que se queda atrás y se balancea. */
  private carry(time: number) {
    const { moving, arrive, axis } = this;
    const { bits } = this.world;
    const [ship, other] = this.ships;
    const push = Math.cos(this.phase) * (this.show ? 0.05 : 0.3) * (this.speed / 2);
    const y = moving.y + 0.75 + (1 - arrive) * 1.5;
    const [ax, az] = axis === 'x' ? [push, 0] : [0, push];
    const sway = Math.sin(time * 1.7) * 0.03;
    this.slab({ ...moving, y }, axis === 'x' ? push * 0.1 + 1e-6 : 0, axis === 'z' ? -push * 0.1 : 0);
    const at = [moving.x + ax, y + 2.1 + Math.sin(time * 1.3) * 0.05, moving.z + az + sway] as const;
    ship.group.position.set(...at);
    ship.group.rotation.set(axis === 'z' ? push * 0.18 : 0, 0.2 + this.lean * 1.1 + Math.sin(time * 0.6) * 0.06, axis === 'x' ? -push * 0.18 : Math.sin(time * 1.1) * 0.02);
    ship.spin(time);
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const [cx, cz] = [moving.x + a * (moving.w / 2 - 0.14), moving.z + b * (moving.d / 2 - 0.14)];
      bits.pin.put(cx, y + LAYER / 2 + 0.05, cz, { ry: a * b });
      this.link([cx, y + LAYER / 2 + 0.17, cz], [at[0], at[1] - 0.72, at[2]]);
    }
    const { away } = this;
    other.group.visible = away.time < 1.6;
    other.group.position.set(away.x, away.y + 2.85, away.z);
    other.group.rotation.set(0, away.turn, Math.min(away.time, 0.5) * 0.3);
    other.spin(time * 1.4);
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, time, camera } = this;
    const { bits } = world;
    world.begin(camera, time);
    for (const p of this.plates) {
      if (p.y < camera - 12) continue;
      bits.board.put(p.x, p.y, p.z, { sx: p.w + 0.4, sz: p.d + 0.4 });
      if (p.y > 0) for (const a of [-1, 1]) for (const b of [-1, 1]) bits.column.put(p.x + a * p.w * 0.3, p.y - 0.55, p.z + b * p.d * 0.3, { sy: 0.98 });
    }
    for (const layer of [...this.done.slice(-14), ...this.stack]) {
      if (layer.y < camera - 11) continue;
      this.slab({ ...layer, y: layer.y + layer.fall * 0.7 }, 0, 0, layer === this.stack.at(-1) ? this.squash : 0);
    }
    for (const top of this.tops) if (top.y > camera - 11) this.garnish(top);
    if (this.show) this.garnish(this.stack.at(-1)!);
    for (const c of this.crumbs) this.slab(c, c.vx ? -c.turn : 0, c.vz ? c.turn : 0);
    const { group } = this.ships[0];
    if (!this.over) this.carry(time);
    else {
      group.position.y += 0.02;
      this.ships[0].spin(time);
    }
    group.visible = !this.show;
    const jolt = this.shake.offset();
    world.light(0, camera, 0);
    const wide = view.width > view.height;
    if (this.show) {
      if (wide) world.aim(view, 36, [2.4, camera + 1.6, 10.5], [-2.7, camera - 0.2, 0]);
      else world.aim(view, 40, [5, camera + 2.4, 9.6], [0, camera - 3.4, 0]);
    } else world.aim(view, wide ? 41 : 44, [7.2 + jolt.x * 0.02, camera + 6, 10.4 + jolt.y * 0.02], [0, camera - (wide ? 0.5 : 1), 0]);
    world.flush();
    this.dust.render();
    if (this.show) return;
    // Hasta dónde llega la tarta de cada rival
    for (const [i, rival] of this.api.rivals().entries()) {
      const spot = world.project(view, -3.1, rival.pos[0] ?? 0, 2.2);
      rivalFace(ctx, rival, clamp(spot.x - (i % 3) * 36, 24, view.width - 24), clamp(spot.y, view.top + 40, view.height - 40), 14);
    }
    if (this.card > 0) {
      ctx.globalAlpha = clamp(this.card * 2, 0, 1);
      const [x, y] = [view.width / 2, view.height - 66];
      ctx.fillStyle = 'rgb(25 19 16 / .8)';
      ctx.fillRect(x - 130, y - 28, 260, 56);
      label(ctx, this.orders ? 'Entregado. El siguiente, para' : 'Primer pedido, para', x, y - 11, 15, '#cfa67c', TYPE);
      label(ctx, CLIENTS[this.orders % CLIENTS.length]!, x, y + 11, 23, PALE, TYPE);
      ctx.globalAlpha = 1;
    }
    if (this.nets) label(ctx, `Redes de azúcar ${this.nets}`, 18, view.top + 22, 17, PALE, TYPE, 'left');
    this.notes.render(ctx, view.width / 2, view.height * 0.2, wide ? 27 : 24, TYPE, true);
  }

  ghost() {
    return [Math.round(this.stack.at(-1)!.y * 10) / 10];
  }
}
