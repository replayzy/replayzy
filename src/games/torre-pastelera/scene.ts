import { BaseScene, clamp, damp, rivalFace, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { Baker, FLAVORS, MOODS, Pantry } from './models';

const LAYER = 0.62;
const START = 3.3;
/** Pisos por pedido: al completarlo se entrega y empieza otra tarta encima. */
const ORDER = 12;
const GAP = 1.35;
const INK = '#4a2430';
const PLACES = ['El pueblo', 'Las nubes', 'El atardecer', 'El espacio'] as const;
const CLIENTS = ['un cumpleaños', 'una boda', 'el alcalde', 'la abuela', 'un bautizo', 'el circo', 'la reina', 'el faro', 'un robot', 'la luna'] as const;

type Kind = 'plain' | 'gold' | 'jelly' | 'ice';
interface Layer { x: number; z: number; w: number; d: number; y: number; flavor: number; kind: Kind; fall: number }
interface Crumb extends Layer { vx: number; vy: number; vz: number; spin: number; turn: number }

const SPECIAL: Record<Kind, { name: string; color: string }> = {
  plain: { name: '', color: '' }, gold: { name: '¡Piso de oro!', color: '#ffb400' }, jelly: { name: 'Gelatina: tiembla', color: '#e8405c' }, ice: { name: 'Helado: va rápido', color: '#2f9fd8' },
};

/** Se suelta un piso tras otro; lo que sobresale se corta. Cada doce se entrega el pedido. */
export class TorrePasteleraScene extends BaseScene {
  readonly world = new Pantry();
  private readonly baker: Baker;
  private readonly sparks = new Sparks(this.world.scene, { max: 200 });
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

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.baker = new Baker(api.skin);
    this.world.scene.add(this.baker.group);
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
    if (kind !== 'plain') this.say(SPECIAL[kind].name, SPECIAL[kind].color, 26);
    return { x: top.x, z: top.z, w: top.w, d: top.d, y: top.y + LAYER, flavor, kind, fall: 0 };
  }

  private drop() {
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
      this.say(this.streak > 1 ? `¡Clavado ×${this.streak}!` : '¡Clavado!', INK, 28 + Math.min(this.streak, 6) * 2);
      this.sparks.burst(landed.x, landed.y, landed.z, { count: 16 + Math.min(this.streak, 6) * 4, color: ['#ffd23f', '#ff7a95', '#ffffff'], speed: 5, size: 0.16, up: 3 });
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
    this.sparks.burst(top.x, top.y + 1, top.z, { count: 60, color: ['#ff7a95', '#ffd23f', '#8fd8f0', '#ffffff'], speed: 8, size: 0.2, up: 7, life: 1.1 });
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
    this.say(PLACES[place]!, '#ffffff', 40);
  }

  private miss(offset: number, axis: 'x' | 'z') {
    const { moving } = this;
    const way = Math.sign(offset);
    this.crumbs.push({ ...moving, vx: axis === 'x' ? way * 0.8 : 0, vz: axis === 'z' ? way * 0.8 : 0, vy: 0, spin: way * 1.6, turn: 0 });
    this.api.play('hit');
    this.streak = 0;
    if (this.nets > 0) {
      this.nets -= 1;
      this.say('¡Red de azúcar!', '#e8405c', 32);
      this.moving = this.next();
      return;
    }
    this.end('¡Se cayó el piso!', {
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
    this.sparks.update(dt);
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

  private say(message: string, color: string, size: number) {
    if (!this.show) this.popups.add(this.api.view.width / 2, this.api.view.height * 0.27, message, color, size);
  }

  override hud() {
    const { best, target } = this.api;
    const goal = target ?? best;
    return [{ label: 'Puntos', value: String(this.score), hot: goal !== null && this.score > goal }, { label: 'Pedido', value: `${this.floors % ORDER}/${ORDER}` }, { label: 'Guindas', value: String(this.coins) }];
  }

  private slab({ x, y, z, w, d, flavor, kind }: Layer, rz = 0, rx = 0, crush = 0) {
    const { bits } = this.world;
    const { cake, cream, dot } = FLAVORS[flavor]!;
    const main = kind === 'gold' ? '#ffc21f' : kind === 'jelly' ? '#ff6f8d' : kind === 'ice' ? '#a8e6ff' : cake;
    const h = LAYER * (1 - crush * 0.25);
    const wide = 1 + crush * 0.05;
    const base = y - LAYER / 2;
    bits.cake.put(x, base + h * 0.36, z, { sx: w * wide, sy: h * 0.72, sz: d * wide, rz, rx, color: main });
    if (rz || rx) {
      bits.cake.put(x, y + h * 0.28, z, { sx: w, sy: h * 0.26, sz: d, rz, rx, color: cream });
      return;
    }
    bits.cake.put(x, base + h * 0.84, z, { sx: (w + 0.07) * wide, sy: h * 0.3, sz: (d + 0.07) * wide, color: kind === 'gold' ? '#ffe28a' : cream });
    // Solo se ven los dos lados que dan a la cámara.
    for (const [side, long] of [[0, w], [1, d]] as const) {
      const count = Math.max(1, Math.round(long / 0.3));
      for (let i = 0; i < count; i++) {
        const along = ((i + 0.5) / count - 0.5) * long;
        const drop = 0.55 + ((i * 7 + flavor * 5 + side * 3) % 4) * 0.22;
        bits.drip.put(x + (side ? w / 2 : along), base + h * 0.72, z + (side ? along : d / 2), { sy: drop, color: kind === 'gold' ? '#ffe28a' : cream });
      }
    }
    return dot;
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, time, camera } = this;
    const { bits } = world;
    const up = clamp(camera / 20, 0, 2.999);
    const from = Math.floor(up);
    world.blend(MOODS[from]!, MOODS[from + 1]!, clamp((up - from - 0.35) * 2, 0, 1));
    world.begin();
    world.town(camera, time);
    // Peana de la primera tarta
    if (camera < 14) {
      bits.pillar.put(0, -1.4, 0, { sx: 5, sy: 2, sz: 5 });
      bits.path.put(0, -2.3, 0, { s: 1.8, sy: 4, color: '#ffffff' });
    }
    for (const p of this.plates) {
      if (p.y < camera - 12) continue;
      bits.plate.put(p.x, p.y, p.z, { sx: p.w / 3.4, sz: p.d / 3.4 });
      if (p.y > 0) for (const a of [-1, 1]) for (const b of [-1, 1]) bits.pillar.put(p.x + a * p.w * 0.3, p.y - 0.55, p.z + b * p.d * 0.3, { sy: 0.92 });
    }
    for (const layer of [...this.done.slice(-14), ...this.stack]) {
      if (layer.y < camera - 11) continue;
      const last = layer === this.stack.at(-1);
      const dot = this.slab({ ...layer, y: layer.y + layer.fall * 0.7 }, 0, 0, last ? this.squash : 0);
      if (last && dot && layer.fall < 0.3) for (const a of [-1, 1]) for (const b of [-1, 1]) bits.berry.put(layer.x + a * (layer.w / 2 - 0.2), layer.y + LAYER / 2, layer.z + b * (layer.d / 2 - 0.2), { color: dot, s: Math.min(1, layer.w) });
    }
    for (const top of this.tops) if (top.y > camera - 11) bits.cherry.put(top.x, top.y + 0.6, top.z);
    for (const c of this.crumbs) this.slab(c, c.vx ? -c.turn : 0, c.vz ? c.turn : 0);
    const { moving } = this;
    const { group } = this.baker;
    const hover = 0.75;
    if (!this.over) {
      const y = moving.y + hover;
      this.slab({ ...moving, y });
      group.position.set(moving.x, y + 1.62 + Math.sin(time * 5) * 0.05, moving.z);
      for (const a of [-1, 1]) for (const b of [-1, 1]) {
        const [dx, dz] = [a * (moving.w / 2 - 0.12), b * (moving.d / 2 - 0.12)];
        const long = Math.hypot(dx, 0.9, dz);
        bits.rope.put(moving.x + dx / 2, y + 0.3 + 0.45, moving.z + dz / 2, { sy: long, rx: -Math.atan2(dz, 0.9), rz: Math.atan2(dx, Math.hypot(dz, 0.9)) });
      }
    } else group.position.y += 0.02;
    const tilt = Math.cos(this.phase) * 0.22;
    group.rotation.set(this.axis === 'z' ? tilt : 0, 0.62 + Math.sin(time) * 0.1, this.axis === 'x' ? -tilt : 0);
    this.baker.spin(time);
    world.flush();
    this.sparks.render();
    const jolt = this.shake.offset();
    world.light(0, camera, 0);
    const wide = view.width > view.height;
    if (this.show) {
      if (wide) world.aim(view, 36, [2.4, camera + 1.6, 10.5], [-2.7, camera - 0.2, 0]);
      else world.aim(view, 40, [5, camera + 2.4, 9.6], [0, camera - 3.4, 0]);
      return;
    }
    world.aim(view, wide ? 41 : 44, [7.2 + jolt.x * 0.02, camera + 6, 10.4 + jolt.y * 0.02], [0, camera - (wide ? 0.5 : 1), 0]);
    // Hasta dónde llega la tarta de cada rival
    for (const [i, rival] of this.api.rivals().entries()) {
      const spot = world.project(view, -3.1, rival.pos[0] ?? 0, 2.2);
      rivalFace(ctx, rival, clamp(spot.x - (i % 3) * 36, 24, view.width - 24), clamp(spot.y, view.top + 40, view.height - 40), 14);
    }
    if (this.card > 0) {
      const alpha = clamp(this.card * 2, 0, 1);
      ctx.globalAlpha = alpha;
      const x = view.width / 2;
      const y = view.height - 74;
      roundRect(ctx, x - 150, y - 29, 300, 58, 20, '#ffffff');
      text(ctx, this.orders ? '¡Entregado! Ahora, para' : 'Primer pedido: para', x, y - 11, 15, '#c2375a');
      text(ctx, CLIENTS[this.orders % CLIENTS.length]!, x, y + 13, 22, INK);
      ctx.globalAlpha = 1;
    }
    // Red de azúcar disponible
    for (let i = 0; i < this.nets; i++) text(ctx, '♥', 26 + i * 26, view.top + 24, 26, '#e8405c');
    this.popups.render(ctx);
  }

  ghost() {
    return [Math.round(this.stack.at(-1)!.y * 10) / 10];
  }
}
