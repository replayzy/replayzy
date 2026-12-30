import { BaseScene, clamp, damp } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Dust, label, meter, Notes, Spring } from '@/game-kit/studio';
import { product } from './goods';
import { Cart, Market, MOODS, SHOP } from './models';
import { Elder, Pusher } from './people';
import { LANE, PLACE, Shop } from './shop';
import type { Item, ShopEvent } from './shop';

const INK = '#28241f';
const PAPER = '#f4f0e4';
const RED = '#b42820';
const TYPE = { family: "'Barlow Condensed'" };
const PLUSH = ['#8c5c38', '#b48c60', '#58483c', '#a87c6c'] as const;
const BALLS = ['#b83428', '#d8a830', '#2c5c94', '#3c7c4c', '#d8d4c8'] as const;
const PETALS = ['#b83c4c', '#d8a03c', '#d0c8c4', '#8c4c84', '#cc6c3c'] as const;
const hash = (n: number) => Math.abs(Math.sin(n * 61.7) * 43758.5) % 1;
const mod = (n: number, m: number) => ((n % m) + m) % m;
const DEFEAT = ['¡Limpieza en el pasillo tres!', '¡Gerente a caja, por favor!', '¡Se acabó la paciencia!'] as const;

/** Tres pasillos, una lista de la compra y ningún freno. */
export class CarritoLocoScene extends BaseScene {
  readonly shop: Shop;
  readonly world = new Market();
  private readonly hero: Pusher;
  private readonly cart: Cart;
  private readonly elders = [0, 1, 0, 1].map((kind) => new Elder(kind));
  private readonly crossing = new Map<Item, Elder>();
  private readonly dust = new Dust(this.world.scene, 420, 9, 0.8);
  private readonly notes = new Notes();
  private gains: { x: number; y: number; d: number; value: string; color: string; t: number }[] = [];
  private readonly show: boolean;
  private swipe: { x: number; y: number; used: boolean } | null = null;
  private eye = 0;
  private place = 0;
  private zoom = 0;
  private hurt = 0;
  private drawn = 0;
  private last = 0;
  private readonly roll = new Spring(9, 0.45);
  private readonly pitch = new Spring(11, 0.42);

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.shop = new Shop(api.seed, Object.fromEntries(['wheels', 'patience', 'magnet', 'rocket', 'coupon'].map((id) => [id, api.upgrade(id)])));
    this.hero = new Pusher(api.skin);
    this.cart = new Cart(api.skin);
    this.cart.group.add(this.hero.group);
    this.hero.group.position.z = 0.72;
    this.world.scene.add(this.cart.group, ...this.elders.map((one) => one.group));
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type === 'down') this.swipe = { x, y, used: false };
    else if (type === 'move' && this.swipe && !this.swipe.used) {
      const [dx, dy] = [x - this.swipe.x, y - this.swipe.y];
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return;
      this.swipe.used = true;
      if (Math.abs(dx) > Math.abs(dy)) this.move(Math.sign(dx));
      else if (dy < 0) this.shop.jump();
    } else if (type === 'up' && this.swipe) {
      // Un toque sin deslizar: a los lados cambia de pasillo, en el centro salta.
      const side = x / this.api.view.width;
      if (!this.swipe.used) {
        if (side < 0.33) this.move(-1);
        else if (side > 0.67) this.move(1);
        else this.shop.jump();
      }
      this.swipe = null;
    } else if (type === 'cancel') this.swipe = null;
  }

  protected action(action: string, down: boolean) {
    if (!down) return;
    if (action === 'left' || action === 'right') this.move(action === 'left' ? -1 : 1);
    else this.shop.jump();
  }

  private move(dir: number) {
    if (this.shop.move(dir)) this.api.play('tap', 1.2);
  }

  /** En la portada se compra sola. */
  private autopilot() {
    const { shop } = this;
    shop.lives = 3;
    const near = shop.items.filter((item) => !item.done && item.kind === 'block' && item.d > shop.d && item.d < shop.d + 9);
    const busy = (lane: number) => near.some((item) => Math.abs(item.x - (lane - 1) * LANE) < 1.4);
    if (busy(shop.lane)) shop.move(busy(shop.lane + 1) || shop.lane === 2 ? -1 : 1);
  }

  protected step(dt: number) {
    const { shop } = this;
    if (this.show) this.autopilot();
    shop.step(dt);
    this.score = shop.score;
    for (const event of shop.events.splice(0)) this.react(event);
    const place = Math.floor(shop.d / PLACE);
    if (place > this.place) {
      this.place = place;
      this.say(SHOP[place % 4]!.name);
      this.api.play('win', 1.1);
    }
  }

  private say(message: string, color = PAPER) {
    if (!this.show) this.notes.say(message, color, 1.7);
  }

  private react({ type, x, y, d, block, value = 0 }: ShopEvent) {
    const { api, dust, shop } = this;
    const gain = (message: string, color = PAPER) => this.gains.push({ x, y: y + 2.2, d, value: message, color, t: 0 });
    const scraps = (count: number, color: string[], speed: number, up: number, size = 0.16) => dust.burst(x, y + 0.7, -d, { count, color, speed, size, grow: 0, life: 0.9, up, alpha: 1, spread: 0.7, drift: [0, 0, -shop.speed * 0.5] });
    if (type === 'coupon') api.play('coin', 0.95 + (shop.counts.coupons % 8) * 0.05);
    else if (type === 'good') { api.play('catch', 0.9 + shop.load.length * 0.1); gain('+10'); }
    else if (type === 'wrong') { api.play('tap', 0.5); gain('No está en la lista', '#e8b0a0'); }
    else if (type === 'list') { api.play('win'); this.say(`Compra hecha: +${value}`, '#f0c850'); }
    else if (type === 'magnet') { api.play('boost'); this.say('Imán'); }
    else if (type === 'rocket') { api.play('boost', 1.3); this.say('Refresco cohete', '#f0c850'); }
    else if (type === 'shield') { api.play('boost', 0.8); this.say('Garantía'); }
    else if (type === 'jump') { api.play('jump'); this.pitch.speed += 1.6; }
    else if (type === 'land') { this.pitch.speed -= 1.4; dust.burst(x, 0.1, -d, { count: 6, color: '#c8c0b4', speed: 1.4, size: 0.4, life: 0.4, up: 0.4, alpha: 0.16, spread: 1 }); }
    else if (type === 'smash') { api.play('hit', 1.3); this.shake.add(7); scraps(26, block === 'crate' ? ['#d87420', '#2c6440'] : ['#b08c60', '#c8a878', '#a83428', '#e4dccc'], 7, 7, 0.24); }
    else if (type === 'saved') { api.play('bounce'); this.say('Cubierto por la garantía'); this.jolt(1.4); scraps(16, ['#2c7450', '#4c9070'], 4, 4); }
    else if (type === 'crash') { api.play('hit'); this.shake.add(12); this.hurt = 1; this.jolt(3); scraps(24, block === 'spill' ? ['#dce4e4', '#b8c8cc'] : block === 'cans' ? ['#b4b8b8', '#b82c20', '#1c4c80'] : ['#b08c60', '#c8a878', '#e4dccc'], 5, 5, 0.2); }
    else this.finale();
  }

  /** Golpe: el carro cabecea y se tuerce. */
  private jolt(force: number) {
    this.pitch.speed -= force;
    this.roll.speed += (hash(this.shop.d) > 0.5 ? 1 : -1) * force * 1.5;
  }

  private finale() {
    const { counts, score, d } = this.shop;
    this.end(DEFEAT[Math.floor(d) % 3]!, {
      delay: 1, score, coins: counts.coupons, counts: { ...counts, place: this.place },
      detail: counts.lists === 0 ? 'Mira la lista de arriba: solo cuentan esos productos.' : undefined,
      stats: [{ label: 'Listas completas', value: String(counts.lists) }, { label: 'Cupones', value: String(counts.coupons) }, { label: 'Sección', value: SHOP[this.place % 4]!.name }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.dust.update(dt);
    this.notes.update(dt);
    for (const gain of this.gains) gain.t += dt;
    this.gains = this.gains.filter(({ t }) => t < 0.9);
    this.hurt = damp(this.hurt, 0, 3.4, dt);
    this.eye = damp(this.eye, this.shop.x * 0.62, 7, dt);
    this.zoom = damp(this.zoom, this.shop.rocket > 0 ? 1 : 0, 4, dt);
    if (this.shop.rocket > 0 && !this.shop.over) this.dust.burst(this.shop.x, this.shop.y + 0.75, -this.shop.d + 0.1, { count: 5, color: ['#ece4d4', '#c8a888', '#f4f0e8'], speed: 1.6, size: 0.34, grow: 1.4, life: 0.6, up: 1.2, alpha: 0.75, spread: 0.4, drift: [0, 0, 9] });
  }

  override hud() {
    const { lives } = this.shop;
    return [...this.scoreHud(), { label: 'Paciencia', value: String(lives), hot: lives === 1 }];
  }

  private aisles() {
    const { bits, shelves, banners, signs } = this.world;
    const { d } = this.shop;
    // En la portada se mira hacia atrás.
    const [from, to] = this.show ? [d - 84, d + 14] : [d - 12, d + 84];
    const zoneAt = (at: number) => mod(Math.max(0, Math.floor(at / PLACE)), 4);
    for (let k = Math.floor(from / 3); k * 3 < to; k++) {
      const { floor, band } = SHOP[zoneAt(k * 3)]!;
      bits.floor.put(0, -0.15, -k * 3 - 1.5, { color: floor });
      for (const x of [-1.5, 1.5, -4.5, 4.5]) bits.inlay.put(x * (LANE / 3), 0.002, -k * 3 - 1.5, { sx: Math.abs(x) > 2 ? 0.16 : 0.055, sz: 3, color: band });
    }
    for (let k = Math.floor(from / 6); k * 6 < to; k++) {
      const z = -k * 6;
      const zone = zoneAt(k * 6);
      const look = SHOP[zone]!;
      bits.ceiling.put(0, 9.4, z);
      for (const x of [-2.7, 2.7]) bits.lamp.put(x, 7.1, z);
      for (const side of [-1, 1]) {
        const h = hash(k * 3.1 + side * 7);
        const turn = side > 0 ? 0 : Math.PI;
        const x = side * 5.25;
        bits.wall.put(side * 17, 4, z, { color: '#c8c0b0' });
        if (k % 3 === (side > 0 ? 0 : 1)) banners[zone]!.put(side * 16.8, 6.3, z, { ry: -side * Math.PI / 2, s: 1.3 });
        // Cajas de reserva encima de las estanterías.
        if (h > 0.34) for (let i = 0; i < 3; i++) { const n = hash(k * 7 + side + i * 3); if (n > 0.3) bits.top.put(x + side * 0.1, 4.39 + n * 0.26, z - 2 + i * 1.9 + n * 0.4, { sx: 0.8, sy: 0.4 + n * 0.5, sz: 0.9 + n * 0.6, ry: (n - 0.5) * 0.2 }); }
        // De vez en cuando se abre un hueco con algo grande.
        if (zone >= 2 && mod(k + (side > 0 ? 2 : 0), 4) === 0) {
          for (let i = 0; i < 4; i++) {
            const pz = z - 2.2 + i * 1.5;
            const n = hash(k * 5 + i + side);
            if (zone === 3) { bits.plant.put(x - side * 0.1, 0.02, pz, { s: 1.15 + n * 0.5, ry: n * 6, color: n > 0.5 ? '#54743c' : '#3c5c30' }); if (i % 2) bits.bloom.put(x - side * 0.1, 0.02, pz, { s: 1.15 + n * 0.5, ry: n * 6, color: PETALS[Math.floor(n * 5)]! }); }
          }
          if (zone === 2) for (let j = 0; j < 3; j++) {
            const pz = z - 2 + j * 1.9;
            if (j === 1) { bits.cage.put(x - side * 0.1, 0, pz, { s: 1.3 }); for (let i = 0; i < 9; i++) bits.ball.put(x - side * 0.1 + Math.cos(i * 2.4) * (i % 4 ? 0.36 : 0), 0.44 + Math.floor(i / 4) * 0.44, pz + Math.sin(i * 2.4) * (i % 4 ? 0.36 : 0), { s: 1.05, ry: i, rx: i * 2, color: BALLS[mod(i + k, 5)]! }); }
            else { bits.top.put(x + side * 0.05, 0.55, pz, { sx: 1.1, sy: 1.1, sz: 1.5 }); bits.bear.put(x - side * 0.05, 1.12, pz, { ry: -side * Math.PI / 2 + (hash(k + j) - 0.5) * 0.6, s: 1.25, color: PLUSH[mod(k + j, 4)]! }); }
          }
          continue;
        }
        const set = shelves[zone]!;
        const pick = zone < 2 ? (mod(k, 4) === (side > 0 ? 3 : 1) ? 2 : mod(k + (side > 0 ? 1 : 0), 2)) : mod(k + (side > 0 ? 1 : 0), set.length);
        set[pick]!.put(x, 0, z, { ry: turn, color: look.shelf });
        if (zone === 0 && pick === 2 && h > 0.5) bits.plant.put(side * 4.35, 0, z + 2.9, { s: 0.7, color: '#54743c', ry: h * 6 });
      }
      if (mod(k, 6) === 3) signs[zone]!.put(0, 6.7, z, { s: 0.8 });
    }
  }

  /** Un vecino para cada obstáculo que anda. */
  private walkers(time: number, dt: number, seen: Set<Item>) {
    const { shop, world } = this;
    for (const [item, elder] of this.crossing) if (!seen.has(item)) { elder.group.visible = false; this.crossing.delete(item); }
    for (const item of seen) {
      let elder = this.crossing.get(item);
      if (!elder) {
        elder = this.elders.find((one) => ![...this.crossing.values()].includes(one));
        if (!elder) continue;
        this.crossing.set(item, elder);
        elder.group.visible = true;
      }
      const near = clamp(1 - Math.abs(item.d - shop.d) / 7, 0, 1);
      const { hand, tip } = elder.pose(item.x, -item.d, item.vx, time, dt, item.phase, item.d > shop.d - 2 ? near : 0);
      const [dx, dy, dz] = [hand[0] - tip[0], hand[1] - tip[1], hand[2] - tip[2]];
      const flat = Math.hypot(dx, dz);
      world.bits.cane.put(tip[0], tip[1], tip[2], { ry: Math.atan2(dx, dz), rx: Math.atan2(flat, dy), sy: Math.hypot(flat, dy), s: 1 });
    }
  }

  private things(time: number, dt: number) {
    const { bits, food, blocks } = this.world;
    const { shop } = this;
    const people = new Set<Item>();
    for (const item of shop.items) {
      const ahead = item.d - shop.d;
      if (ahead > 74 || ahead < -9 || (item.done && item.kind !== 'block')) continue;
      // Que nada tape a quien compra en la portada.
      if (this.show && ahead > -1 && ahead < 10) continue;
      const bob = Math.sin(time * 2.4 + item.phase) * 0.05;
      const z = -item.d;
      if (item.kind === 'block') {
        if (item.done && shop.rocket > 0) continue;
        if (item.block === 'granny') { if (ahead < 58) people.add(item); continue; }
        blocks[item.block!].put(item.x, 0, z, { ry: (hash(item.phase) - 0.5) * 0.24, rz: item.done && item.block !== 'spill' ? 0.14 : 0, s: 1.05 });
      } else if (item.kind === 'coupon') bits.coupon.put(item.x, item.y + 0.75 + bob, z, { ry: Math.sin(time * 1.6 + item.d * 0.25) * 0.75, rz: 0.08, s: 0.86 });
      else if (item.kind === 'good') {
        const wanted = shop.list.some((one) => one.good === item.good && !one.got);
        food[item.good!].put(item.x, (wanted ? 1.05 : 0.8) + bob, z, { ry: time * 0.9 + item.phase, rx: 0.12, s: wanted ? 1.3 : 0.9 });
        if (wanted) bits.ring.put(item.x, 0.03, z, { color: '#f0c040' });
      } else {
        bits.ring.put(item.x, 0.03, z, { color: '#f4f0e4', s: 0.8 });
        (item.kind === 'rocket' ? bits.soda : bits[item.kind]).put(item.x, 1.05 + bob, z, { ry: item.kind === 'shield' ? Math.sin(time * 1.4) * 0.6 : time * 1.2, rz: 0.12, s: 1.2 });
      }
    }
    this.walkers(time, dt, people);
  }

  /** Lo comprado se amontona dentro del carro y se mueve con él. */
  private load() {
    const { group } = this.cart;
    group.updateMatrixWorld();
    const { shop, world } = this;
    const [sy, cy] = [Math.sin(group.rotation.y), Math.cos(group.rotation.y)];
    shop.load.forEach((good, i) => {
      const [x, y, z] = [(i % 2 ? 0.27 : -0.27), 0.86 + Math.floor(i / 2) * 0.3, -0.62 - (i % 3) * 0.32];
      world.food[good].put(group.position.x + x * cy + z * sy, group.position.y + y - z * Math.sin(group.rotation.x), group.position.z - x * sy + z * cy, { ry: i * 1.3 + group.rotation.y, rz: 0.3 * (i % 2 ? 1 : -1), rx: 0.2, s: 0.62 });
    });
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, shop, time } = this;
    const dt = clamp(time - this.drawn, 0, 0.05);
    this.drawn = time;
    const part = shop.d / PLACE;
    const zone = Math.floor(part);
    world.blend(MOODS[mod(zone, 4)]!, MOODS[mod(zone + 1, 4)]!, clamp((part - zone - 0.93) / 0.07, 0, 1));
    const { group } = this.cart;
    const side = dt > 0 ? clamp((shop.x - this.last) / dt / 11, -1, 1) : 0;
    this.last = shop.x;
    const speed = shop.over ? 0 : shop.speed;
    const roll = this.roll.to(-side * 0.13, dt);
    const pitch = this.pitch.to(shop.y > 0.05 ? clamp(shop.vy * 0.022, -0.16, 0.2) : 0, dt);
    group.position.set(shop.x, shop.y, -shop.d);
    group.rotation.set(pitch, -side * 0.26 + (shop.spin > 0 ? Math.sin(shop.spin * 15) * shop.spin * 0.9 : 0), roll * 0.6);
    group.visible = shop.over || this.show || shop.safe <= 0 || Math.floor(time * 13) % 2 === 0;
    this.cart.roll(shop.d, time, side, speed);
    this.hero.pose(time, dt, { speed, air: shop.y, side, rocket: shop.rocket > 0 && !shop.over, hurt: this.hurt, over: shop.over });
    world.begin();
    this.aisles();
    this.things(time, dt);
    if (group.visible) {
      this.load();
      if (shop.shield) world.bits.bumper.put(shop.x, shop.y, -shop.d, { ry: group.rotation.y, rx: group.rotation.x });
    }
    world.flush();
    this.dust.render();
    const jolt = this.shake.offset();
    const [x, z] = [this.eye + jolt.x * 0.014, -shop.d];
    const hop = shop.y * 0.3 + jolt.y * 0.014;
    world.light(0, 0, z - 9);
    const tall = view.height > view.width;
    if (this.show) {
      if (tall) world.aim(view, 40, [shop.x * 0.4 + 2.2, 2.4, z - 6.8], [shop.x * 0.5 - 0.6, 2, z]);
      else world.aim(view, 36, [shop.x * 0.3 + 3, 2, z - 5.6], [shop.x * 0.3 + 1.15, 1.35, z]);
      return;
    }
    if (tall) world.aim(view, 54 + this.zoom * 8, [x, 5.7 + hop, z + 7.4], [x * 0.9, 1.5 + hop, z - 5]);
    else world.aim(view, 48 + this.zoom * 8, [x, 4.5 + hop, z + 7], [x * 0.9, 1.75 + hop, z - 5]);
    for (const { x: gx, y, d, value, color, t } of this.gains) {
      const spot = world.project(view, gx, y + t * 0.8, -Math.max(d, shop.d - 1));
      ctx.globalAlpha = clamp((0.9 - t) * 4, 0, 1);
      const size = value.length > 5 ? 21 : 34;
      const at = clamp(spot.x, 90, view.width - 90);
      label(ctx, value, at + 1, spot.y + 2, size, 'rgb(20 16 12 / .8)', TYPE);
      label(ctx, value, at, spot.y, size, color, TYPE);
      ctx.globalAlpha = 1;
    }
    this.paper(ctx, view);
    let row = view.top + 16;
    for (const [left, full, name] of [[shop.magnet, 7 + this.api.upgrade('magnet') * 1.4, 'Imán'], [shop.rocket, 3 + this.api.upgrade('rocket') * 0.6, 'Refresco']] as const) {
      if (left <= 0) continue;
      ctx.fillStyle = 'rgb(24 20 16 / .7)';
      ctx.fillRect(12, row, 118, 32);
      label(ctx, name, 20, row + 12, 17, PAPER, TYPE, 'left');
      meter(ctx, 20, row + 23, 102, 3, left / full, '#f0c040');
      row += 38;
    }
    if (shop.time < 2.4) label(ctx, tall ? 'Desliza a los lados y hacia arriba' : 'Flechas para cambiar de pasillo y saltar', view.width / 2, view.height - 34, tall ? 20 : 24, PAPER, TYPE);
    this.notes.render(ctx, view.width / 2, view.height * (tall ? 0.3 : 0.31), 27, TYPE, true);
  }

  /** La lista de la compra, siempre a la vista: una hoja de cuaderno con lo que falta. */
  private paper(ctx: CanvasRenderingContext2D, { width, top }: View) {
    const { list } = this.shop;
    const w = list.length * 54 + 40;
    const y = top + 8 + (this.api.party ? 34 : 0);
    ctx.save();
    ctx.translate(width / 2, y + 34);
    ctx.rotate(-0.012);
    ctx.shadowColor = 'rgb(0 0 0 / .45)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
    ctx.fillStyle = PAPER;
    ctx.fillRect(-w / 2, -32, w, 66);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = 'rgb(70 110 150 / .22)';
    for (const line of [-16, 0, 16]) ctx.fillRect(-w / 2, line, w, 1);
    ctx.fillStyle = 'rgb(180 40 32 / .5)'; ctx.fillRect(-w / 2 + 19, -32, 1.2, 66);
    ctx.fillStyle = INK;
    for (const hole of [-20, 1, 22]) { ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.arc(-w / 2 + 9, hole, 3, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
    list.forEach(({ good, got }, i) => {
      ctx.save();
      ctx.translate(-w / 2 + 48 + i * 54, 1);
      ctx.scale(0.84, 0.84);
      ctx.globalAlpha = got ? 0.34 : 1;
      product(ctx, good);
      ctx.globalAlpha = 1;
      if (got) { ctx.strokeStyle = RED; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-25, 9); ctx.quadraticCurveTo(-4, -3, 26, -8); ctx.stroke(); }
      ctx.restore();
    });
    ctx.restore();
  }
}
