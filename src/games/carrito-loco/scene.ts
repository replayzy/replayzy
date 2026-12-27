import { at, BaseScene, clamp, damp, line, paint, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { product } from './goods';
import { Market, MOODS, SHOP, Shopper } from './models';
import { LANE, PLACE, Shop } from './shop';
import type { ShopEvent } from './shop';

const INK = '#201a3d';
const PLACES = ['Frutería', 'Congelados', 'Juguetería', 'Jardín'] as const;
const hash = (n: number) => Math.abs(Math.sin(n * 61.7) * 43758.5) % 1;
const DEFEAT = ['¡Limpieza en el pasillo tres!', '¡Gerente a caja, por favor!', '¡Se acabó la paciencia!'] as const;

/** Tres pasillos, una lista de la compra y ningún freno. */
export class CarritoLocoScene extends BaseScene {
  readonly shop: Shop;
  readonly world = new Market();
  private readonly hero: Shopper;
  private readonly sparks = new Sparks(this.world.scene, { max: 240 });
  private readonly show: boolean;
  private swipe: { x: number; y: number; used: boolean } | null = null;
  private eye = 0;
  private place = 0;
  private tick = 0;
  private zoom = 0;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.shop = new Shop(api.seed, Object.fromEntries(['wheels', 'patience', 'magnet', 'rocket', 'coupon'].map((id) => [id, api.upgrade(id)])));
    this.hero = new Shopper(api.skin);
    this.world.scene.add(this.hero.group);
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
      this.popups.add(this.api.view.width / 2, this.api.view.height * 0.4, `¡${PLACES[place % 4]!}!`, '#fff', 46);
      this.api.play('win', 1.1);
    }
  }

  private react({ type, x, y, d, value = 0 }: ShopEvent) {
    const { api, sparks, shop } = this;
    const burst = (count: number, color: string[], speed = 4, up = 4) => sparks.burst(x, y + 0.8, -d, { count, color, speed, size: 0.2, up });
    const pop = (message: string, color = '#fff', size = 30) => {
      const spot = this.world.project(api.view, x, y + 3, -d);
      this.popups.add(clamp(spot.x, 90, api.view.width - 90), spot.y, message, color, size);
    };
    if (type === 'coupon') { api.play('coin', 0.95 + (shop.counts.coupons % 8) * 0.05); burst(3, ['#ffe100', '#fff'], 2, 2); }
    else if (type === 'good') { api.play('catch', 0.9 + shop.load.length * 0.1); pop('+10', '#7aff9a', 36); burst(14, ['#ffe100', '#e4002b', '#fff']); }
    else if (type === 'wrong') { api.play('tap', 0.5); pop('¡Eso no!', '#ffd0d0', 26); }
    else if (type === 'list') {
      api.play('win');
      this.popups.add(api.view.width / 2, api.view.height * 0.34, `¡Compra hecha! +${value}`, '#ffe100', 42);
      sparks.burst(x, 2, -d - 3, { count: 60, color: ['#ffe100', '#e4002b', '#0072ce', '#5ad87a', '#fff'], speed: 9, size: 0.26, up: 8 });
    } else if (type === 'magnet') { api.play('boost'); pop('¡Imán!', '#ffb0a0'); }
    else if (type === 'rocket') { api.play('boost', 1.3); pop('¡Refresco cohete!', '#ffe100', 34); }
    else if (type === 'shield') { api.play('boost', 0.8); pop('¡Garantía!', '#a8ffb8'); }
    else if (type === 'jump') api.play('jump');
    else if (type === 'land') burst(5, ['#fff', '#e8e0d0'], 2, 2);
    else if (type === 'smash') { api.play('hit', 1.3); this.shake.add(7); burst(24, ['#c08a4a', '#e4002b', '#ffe100', '#0072ce'], 8, 8); }
    else if (type === 'saved') { api.play('bounce'); pop('¡Con garantía!', '#a8ffb8'); burst(16, ['#5ad87a', '#fff']); }
    else if (type === 'crash') { api.play('hit'); this.shake.add(13); burst(26, ['#c08a4a', '#ffe100', '#e4002b', '#7fd8ff'], 6, 7); }
    else this.finale();
  }

  private finale() {
    const { counts, score, d } = this.shop;
    this.end(DEFEAT[Math.floor(d) % 3]!, {
      delay: 1, score, coins: counts.coupons, counts: { ...counts, place: this.place },
      detail: counts.lists === 0 ? 'Mira la lista de arriba: solo cuentan esos productos.' : undefined,
      stats: [{ label: 'Listas completas', value: String(counts.lists) }, { label: 'Cupones', value: String(counts.coupons) }, { label: 'Sección', value: PLACES[this.place % 4]! }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    this.eye = damp(this.eye, this.shop.x * 0.62, 7, dt);
    this.zoom = damp(this.zoom, this.shop.rocket > 0 ? 1 : 0, 4, dt);
    if (!this.shop.over) this.tick += dt * (6 + this.shop.speed * 0.75);
  }

  override hud() {
    const { lives } = this.shop;
    return [...this.scoreHud(), { label: 'Paciencia', value: '●'.repeat(lives) || '–', hot: lives === 1 }];
  }

  private aisles() {
    const { bits, food } = this.world;
    const { d } = this.shop;
    const zoneAt = (at: number) => Math.max(0, Math.floor(at / PLACE)) % 4;
    for (let k = Math.floor((d - 9) / 2.6); k * 2.6 < d + 76; k++) {
      const { floor } = SHOP[zoneAt(k * 2.6)]!;
      for (let i = -2; i <= 2; i++) bits.floor.put(i * 2.6, 0, -k * 2.6, { color: floor[(((k + i) % 2) + 2) % 2]! });
    }
    for (let k = Math.floor((d - 10) / 6); k * 6 < d + 76; k++) {
      const z = -k * 6;
      const zone = zoneAt(k * 6);
      const look = SHOP[zone]!;
      for (const side of [-1, 1]) {
        const x = side * 5.5;
        const turn = side > 0 ? 0 : Math.PI;
        if (zone === 1 && (k + (side > 0 ? 1 : 0)) % 2 === 0) {
          bits.freezer.put(x, 0, z, { ry: turn });
          for (let i = 0; i < 8; i++) bits.pack.put(x - 0.4 + (i % 2) * 0.8, 0.98, z - 2 + (i >> 1) * 1.3, { s: 0.72, color: look.goods[(i + k * 3) % 5 < 0 ? 0 : (i + k * 3) % 5]! });
          continue;
        }
        bits.shelf.put(x, 0, z, { ry: turn, color: look.shelf });
        for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) {
          const h = hash(k * 31 + row * 7 + i + side * 3);
          const color = look.goods[Math.floor(h * 5)]!;
          const spot = [x - side * 0.25, [0.28, 1.46, 2.66][row]!, z - 2.2 + i * 1.1] as const;
          if (h > 0.94) continue;
          const kind = (row + k + (side > 0 ? 1 : 0)) % 3;
          if (zone === 2 && row === 1 && i % 2 === 0) bits.bear.put(...spot, { ry: -side * Math.PI / 2, s: 0.5, color });
          else if (zone === 3 && row !== 2) bits.plant.put(...spot, { s: 0.52, color });
          else (kind === 0 ? bits.pack : kind === 1 ? bits.jar : bits.ball).put(...spot, { s: 0.95 + h * 0.12, color });
        }
        if (k % 3 === 0) bits.star.put(x - side * 0.9, 3.2, z + 1, { ry: -side * Math.PI / 2 + side * 0.4, rz: hash(k) - 0.5, color: '#ffe100' });
      }
      bits.lamp.put(0, 11, z, { color: '#ffffff' });
      if (k % 6 === 3) {
        bits.sign.put(0, 9.2, z, { color: look.sign });
        const goods = Object.keys(food) as (keyof typeof food)[];
        for (let i = 0; i < 4; i++) food[goods[(((k + i * 3) % 8) + 8) % 8]!].put(-1.7 + i * 1.13, 9.2, z + 0.3, { s: 0.85 });
      }
      if (k % 11 === 7) for (const side of [-1, 1]) bits.plant.put(side * 4.35, 0, z + 2.9, { s: 0.8, color: '#4fb85a' });
    }
  }

  private things(time: number) {
    const { bits, food, blocks } = this.world;
    const { shop } = this;
    for (const item of shop.items) {
      const ahead = item.d - shop.d;
      if (ahead > 72 || ahead < -8 || (item.done && item.kind !== 'block')) continue;
      const bob = Math.sin(time * 3 + item.phase) * 0.08;
      const z = -item.d;
      if (item.kind === 'block') {
        if (item.done && shop.rocket > 0) continue;
        const granny = item.block === 'granny';
        blocks[item.block!].put(item.x, granny ? Math.abs(Math.sin(time * 7)) * 0.07 : 0, z, { ry: granny ? item.vx * 1.1 : 0, rz: item.done ? 0.2 : granny ? Math.sin(time * 7) * 0.05 : 0, s: 1.05 });
      } else if (item.kind === 'coupon') bits.coupon.put(item.x, item.y + 0.75 + bob, z, { ry: time * 2.6 + item.d * 0.2, s: 1.05 });
      else if (item.kind === 'good') {
        const wanted = shop.list.some((one) => one.good === item.good && !one.got);
        food[item.good!].put(item.x, 1 + bob, z, { ry: time * 1.6, s: wanted ? 1.45 : 1.05 });
        if (wanted) { bits.halo.put(item.x, 1 + bob, z, { s: 1.25 + Math.sin(time * 6) * 0.08, color: '#fff3a0' }); bits.ring.put(item.x, 0.02, z, { color: '#ffe100', s: 1 + Math.sin(time * 6) * 0.1 }); }
      } else {
        bits.halo.put(item.x, 1 + bob, z, { s: 1.2, color: item.kind === 'magnet' ? '#ffb0a0' : item.kind === 'rocket' ? '#a0d0ff' : '#a8ffb8' });
        (item.kind === 'rocket' ? bits.soda : bits[item.kind]).put(item.x, 1 + bob, z, { ry: time * 2, s: 1.15 });
      }
    }
    // Lo comprado se amontona en el carro.
    const { group } = this.hero;
    shop.load.forEach((good, i) => food[good].put(group.position.x + (i % 2 ? 0.28 : -0.28), group.position.y + 0.95 + Math.floor(i / 2) * 0.34, group.position.z - 0.65 - (i % 3) * 0.3, { ry: i * 1.3, rz: 0.2, s: 0.8 }));
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, shop, time } = this;
    const part = shop.d / PLACE;
    const zone = Math.floor(part);
    world.blend(MOODS[zone % 4]!, MOODS[(zone + 1) % 4]!, clamp((part - zone - 0.93) / 0.07, 0, 1));
    const { group } = this.hero;
    group.position.set(shop.x, shop.y, -shop.d);
    group.rotation.set(shop.over ? -0.5 : -shop.vy * 0.02, (shop.x - (shop.lane - 1) * LANE) * 0.16 + (shop.spin > 0 ? Math.sin(shop.spin * 16) * shop.spin * 1.4 : 0), 0);
    group.visible = shop.over || this.show || shop.safe <= 0 || Math.floor(time * 13) % 2 === 0;
    this.hero.run(this.tick, shop.y > 0.1);
    world.begin();
    this.aisles();
    this.things(time);
    if (shop.rocket > 0) for (const k of [-1, 1]) world.bits.flame.put(shop.x + k * 0.5, shop.y + 0.4, -shop.d + 0.2, { s: 1.1 + Math.sin(time * 40 + k) * 0.25 });
    if (shop.shield) world.bits.bubble.put(shop.x, shop.y + 1.1, -shop.d - 0.2, { color: '#a8ffb8' });
    world.flush();
    this.sparks.render();
    const jolt = this.shake.offset();
    const [x, z] = [this.eye + jolt.x * 0.02, -shop.d];
    const hop = shop.y * 0.3 + jolt.y * 0.02;
    world.light(0, 0, z - 9);
    const tall = view.height > view.width;
    if (this.show) {
      if (tall) world.aim(view, 44, [shop.x * 0.4 + 2.6, 3.4, z - 7.4], [shop.x * 0.5, 1.4, z]);
      else world.aim(view, 42, [shop.x * 0.3 + 1.6, 2.9, z - 7.6], [shop.x * 0.3 + 2.7, 1.5, z]);
      return;
    }
    if (tall) world.aim(view, 54 + this.zoom * 9, [x, 6.4 + hop, z + 7.4], [x * 0.9, 1.5 + hop, z - 5]);
    else world.aim(view, 50 + this.zoom * 9, [x, 5.2 + hop, z + 6.9], [x * 0.9, 1.7 + hop, z - 5]);
    this.paper(ctx, view);
    let row = view.top + 12;
    for (const [left, full, name, color] of [[shop.magnet, 7 + this.api.upgrade('magnet') * 1.4, 'Imán', '#ff8a7a'], [shop.rocket, 3 + this.api.upgrade('rocket') * 0.6, 'Cohete', '#5ab8ff']] as const) {
      if (left <= 0) continue;
      roundRect(ctx, 12, row, 112, 24, 5, INK);
      roundRect(ctx, 15, row + 3, Math.max(10, 106 * clamp(left / full, 0, 1)), 18, 4, color);
      text(ctx, name, 68, row + 13.5, 13, INK);
      row += 30;
    }
    if (shop.time < 2.4) text(ctx, tall ? 'Desliza a los lados y hacia arriba' : 'Flechas para cambiar de pasillo y saltar', view.width / 2, view.height - 34, tall ? 21 : 25, '#fff');
    this.popups.render(ctx);
  }

  /** La lista de la compra, siempre a la vista. */
  private paper(ctx: CanvasRenderingContext2D, { width, top }: View) {
    const { list } = this.shop;
    const w = list.length * 56 + 22;
    const y = top + 6 + (this.api.party ? 34 : 0);
    at(ctx, width / 2, y + 34, () => {
      ctx.beginPath();
      ctx.roundRect(-w / 2, -32, w, 66, 6);
      paint(ctx, '#fff', INK, 4);
      ctx.fillStyle = '#e4002b';
      ctx.fillRect(-w / 2 + 2, -30, w - 4, 8);
    }, -0.015);
    list.forEach(({ good, got }, i) => at(ctx, width / 2 - w / 2 + 39 + i * 56, y + 40, () => {
      ctx.globalAlpha = got ? 0.3 : 1;
      product(ctx, good);
      ctx.globalAlpha = 1;
      if (got) line(ctx, [[-22, 2], [-6, 18], [26, -20]], '#1a9a4b', 9);
    }, 0, 0.76));
  }
}
