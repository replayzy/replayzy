import { BaseScene, clamp, damp, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { BOMB, Factory, GUN } from './factory';
import type { FactoryEvent } from './factory';
import { GUM, MOODS, Operator, Plant, PLANTS } from './models';
import { BEAR, COLS, STONE } from './sim';

const INK = '#3b1431';
const RED = '#e6213a';
const WIDE = COLS / 2 + 0.25;
const TRAY = { x: 2.6, y: GUN - 0.2 };

interface Fall { x: number; y: number; z: number; vx: number; vy: number; color: number; spin: number }

/** Junta tres del mismo sabor y libera a los osos de gominola. */
export class FabricaDeChiclesScene extends BaseScene {
  readonly sim: Factory;
  readonly world = new Plant();
  private readonly worker: Operator;
  private readonly sparks = new Sparks(this.world.scene, { max: 300 });
  private readonly show: boolean;
  private falls: Fall[] = [];
  private slide = 0;
  private joy = 0;
  private fear = 0;
  private kick = 0;
  private banner = 2.2;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.sim = new Factory(api.seed, Object.fromEntries(['jam', 'bomb', 'bear', 'coin'].map((id) => [id, api.upgrade(id)])));
    this.worker = new Operator(api.skin);
    this.world.scene.add(this.worker.group);
  }

  /** La cámara mira de frente, así que pantalla y panel van en proporción. */
  private point(px: number, py: number) {
    const { view } = this.api;
    const [a, b] = [this.world.project(view, 0, 0, 0), this.world.project(view, 1, -1, 0)];
    return { x: (px - a.x) / (b.x - a.x || 1), y: -(py - a.y) / (b.y - a.y || 1) };
  }

  protected pointer({ type, x, y }: PointerInput) {
    const { sim } = this;
    const spot = this.point(x, y);
    if (type === 'down' && Math.hypot(spot.x - TRAY.x, spot.y - TRAY.y) < 1.1) {
      sim.swap();
      return;
    }
    if (spot.y < GUN + 0.7) return;
    if (type === 'down' || type === 'move') sim.aimAt(spot.x, spot.y);
    else if (type === 'up') sim.fire();
  }

  protected action(action: string, down: boolean) {
    if (!down) return;
    if (action === 'fire') this.sim.fire();
    else if (action === 'down') this.sim.swap();
  }

  protected step(dt: number) {
    const { sim, api } = this;
    if (this.show) {
      sim.angle = Math.sin(this.time * 0.7) * 0.8;
      sim.misses = 0;
      if (Math.floor(this.time * 0.6) !== Math.floor((this.time - dt) * 0.6)) sim.fire();
    }
    sim.turn((Number(api.isHeld('right')) - Number(api.isHeld('left'))) * 1.4 * dt);
    sim.step(dt);
    this.score = sim.score;
    for (const event of sim.events.splice(0)) this.react(event);
  }

  private react({ type, x, y, value = 0, cells = [], loose = [] }: FactoryEvent) {
    const { api, sparks, sim } = this;
    const pop = (message: string, color: string, size: number) => {
      const spot = this.world.project(api.view, x, y, 0.6);
      this.popups.add(clamp(spot.x, 90, api.view.width - 90), spot.y, message, color, size);
    };
    const drop = (items: typeof loose) => {
      for (const item of items) this.falls.push({ ...item, z: 0.4, vx: (this.rng() - 0.5) * 4, vy: 2 + this.rng() * 2, spin: this.rng() * 6 });
    };
    if (type === 'shot') { api.play('jump', 1.3); this.kick = 1; }
    else if (type === 'bounce') api.play('tap', 1.5);
    else if (type === 'swap') api.play('tap');
    else if (type === 'stick') { api.play('bounce', 0.8); this.fear = 0.7; }
    else if (type === 'boom') { api.play('hit', 0.8); this.shake.add(15); pop('¡PUM!', '#ffc928', 54); sparks.burst(x, y, 0.5, { count: 46, color: ['#ffc928', '#ff4f8b', '#ffffff'], speed: 9, size: 0.26, up: 4 }); }
    else if (type === 'pop') {
      api.play('coin', 0.8 + Math.min(sim.streak, 6) * 0.1);
      for (const cell of cells) {
        sparks.burst(cell.x, cell.y, 0.4, { count: 6, color: [GUM[cell.color % BEAR] ?? '#c8bcd4', '#ffffff'], speed: 4.5, size: 0.2, up: 2 });
        if (cell.color >= BEAR) drop([cell]);
      }
      drop(loose);
      pop(`+${value}`, '#ffffff', 28 + Math.min(24, cells.length + loose.length * 2));
      if (loose.length > 5) { this.shake.add(9); this.popups.add(api.view.width / 2, api.view.height * 0.56, `¡Avalancha de ${loose.length}!`, '#ffc928', 36); }
      this.joy = 0.9;
    } else if (type === 'bear') { api.play('catch', 1.2); this.popups.add(api.view.width / 2, api.view.height * 0.64, value > 1 ? `¡${value} osos libres!` : '¡Oso libre!', '#ff9ad0', 32); }
    else if (type === 'gift') { api.play('boost', 1.2); this.popups.add(api.view.width / 2, api.view.height * 0.72, '¡Bomba dulce lista!', '#ffc928', 30); }
    else if (type === 'lower') { api.play('hit', 0.6); this.slide = 1; this.shake.add(7); }
    else if (type === 'order') { api.play('win'); drop(loose); this.joy = 2.2; this.banner = 3.6; this.popups.add(api.view.width / 2, api.view.height * 0.42, `¡Pedido listo! +${value}`, '#ffc928', 42); }
    else { this.fear = 9; this.finale(); }
  }

  private finale() {
    const { counts, score, order } = this.sim;
    this.end('Máquina atascada', {
      delay: 0.9, score, coins: counts.coins, counts: { ...counts, order }, detail: 'Apunta a los chicles que sujetan a otros: todo lo que cuelga cae y vale el doble.',
      stats: [{ label: 'Pedidos listos', value: String(counts.orders) }, { label: 'Osos rescatados', value: String(counts.bears) }, { label: 'Mayor avalancha', value: String(counts.fall) }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    this.slide = damp(this.slide, 0, 8, dt);
    this.kick = damp(this.kick, 0, 10, dt);
    this.joy = Math.max(0, this.joy - dt);
    this.fear = Math.max(0, this.fear - dt);
    this.banner = Math.max(0, this.banner - dt);
    for (const item of this.falls) {
      item.vy -= 26 * dt;
      item.x += item.vx * dt;
      item.y += item.vy * dt;
      item.z += dt * 1.6;
      if (Math.abs(item.x) > WIDE - 0.4) item.vx *= -1;
    }
    this.falls = this.falls.filter((item) => item.y > GUN - 6);
  }

  override hud() {
    const { misses, margin, bears, streak } = this.sim;
    return [...this.scoreHud(), { label: `Pedido ${this.sim.order}`, value: `${bears} ${bears === 1 ? 'oso' : 'osos'}` }, { label: 'Fallos', value: `${misses}/${margin}`, hot: misses === margin - 1 }, ...(streak > 1 ? [{ label: 'Racha', value: `×${Math.min(5, streak)}`, hot: true }] : [])];
  }

  private gum(x: number, y: number, z: number, cell: number, spin = 0, s = 1) {
    const { bits } = this.world;
    if (cell === BOMB) {
      bits.bomb.put(x, y, z, { s, rz: spin });
      return;
    }
    if (cell === STONE) {
      bits.stone.put(x, y, z, { s, rz: spin });
      return;
    }
    const color = GUM[cell % BEAR]!;
    if (cell >= BEAR) {
      // El oso va delante de su chicle, dando golpecitos.
      bits.gum.put(x, y, z - 0.12, { color, s: s * 0.98 });
      bits.bear.put(x, y - 0.02, z + 0.4, { color: '#fff4e4', s: s * 1.2, rz: spin || Math.sin(this.time * 5 + x * 3 + y) * 0.16 });
      return;
    }
    bits.gum.put(x, y, z, { color, s });
    bits.shine.put(x - 0.17 * s, y + 0.22 * s, z + 0.41 * s, { s, color: '#ffffff' });
  }

  private machine(time: number) {
    const { bits } = this.world;
    const { sim } = this;
    const { back, pipe } = PLANTS[(sim.order - 1) % 4]!;
    // Pared a rayas, tuberías y engranajes que no paran.
    for (let i = -9; i <= 9; i++) bits.wall.put(i * 2.6, -5, -6, { sx: 2.6, sy: 40, sz: 0.4, color: back[Math.abs(i) % 2]! });
    bits.floor.put(0, GUN - 3.4, 0, { color: '#c8708e' });
    for (const k of [-1, 1]) {
      for (let y = 0; y < 5; y++) {
        bits.pipe.put(k * 7.2, 3 - y * 4.6, -2.4, { sy: 4.6, color: pipe });
        bits.ring.put(k * 7.2, 1 - y * 4.6, -2.4, { color: '#fff4e4' });
      }
      bits.gear.put(k * 9.8, -3.4, -2.8, { rz: k * time * 0.8 });
      bits.cog.put(k * 11.2, -5.6, -2.8, { rz: -k * time * 1.25 });
      bits.gear.put(k * 14.2, -9.4, -3.4, { rz: k * time * 0.6, s: 1.2 });
      bits.jar.put(k * 10.4, -12.6, -1.6, { s: 1.3, rz: Math.sin(time * 1.4 + k) * 0.03 });
      // Chicles que suben por un tubo de cristal.
      bits.glass.put(k * 13, -3, -1.8, { sy: 16, color: '#ffffff' });
      for (let i = 0; i < 7; i++) this.gum(k * 13, -11 + ((time * 1.6 + i * 2.3) % 16), -1.8, (i + (k > 0 ? 3 : 0)) % 6, 0, 1.1);
    }
    for (let i = -18; i <= 18; i++) bits.belt.put(i * 1.12 + ((time * 1.4) % 1.12), GUN - 3.15, 3.2, {});
    for (let i = 0; i < 8; i++) bits.pack.put(-20 + ((time * 1.4 + i * 5.3) % 42), GUN - 3.03, 3.2, { color: GUM[i % 6]!, s: 0.8 });
    // El armario de la máquina.
    bits.wall.put(0, -5.9, -0.85, { sx: WIDE * 2 + 0.4, sy: 13.4, sz: 0.3, color: '#fff4e4' });
    for (let i = 0; i < 9; i++) bits.wall.put(0, -0.6 - i * 1.5, -0.68, { sx: WIDE * 2, sy: 0.05, sz: 0.04, color: '#f4d8d0' });
    for (const k of [-1, 1]) {
      bits.wall.put(k * (WIDE + 0.42), -5.9, 0, { sx: 0.8, sy: 13.6, sz: 1.5, color: RED });
      for (let i = 0; i < 9; i++) bits.rivet.put(k * (WIDE + 0.42), 0 - i * 1.5, 0.78);
    }
    bits.dome.put(0, 1.25, -0.2);
    bits.base.put(0, GUN - 1.6, -0.6);
    // Luces de fallos: cuando se encienden todas, baja el techo.
    for (let i = 0; i < sim.margin; i++) {
      const on = i < sim.misses;
      bits.light.put((i - (sim.margin - 1) / 2) * 0.62, GUN - 1.85, 0.68, { color: on ? (sim.misses === sim.margin - 1 && Math.floor(time * 6) % 2 ? '#ffb0b8' : RED) : '#8ae0a0' });
    }
    // Línea de peligro.
    for (let i = 0; i < 16; i++) bits.wall.put(-WIDE + 0.3 + i * 0.6, -11, -0.62, { sx: 0.34, sy: 0.09, sz: 0.06, color: RED });
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, sim, time } = this;
    const { bits } = world;
    const kind = (sim.order - 1) % 4;
    world.blend(MOODS[kind]!, MOODS[kind]!, 0);
    const { group, arms } = this.worker;
    group.position.set(-3.1, GUN - 0.42 + (this.joy > 0 ? Math.abs(Math.sin(time * 12)) * 0.35 : 0), 0.5);
    group.rotation.y = 0.35;
    group.scale.setScalar(0.95);
    arms.forEach((arm, i) => { arm.rotation.z = (i ? 1 : -1) * (this.joy > 0 ? 2.6 : this.fear > 0 ? 2.3 : 0.35 + Math.sin(time * 2) * 0.06); });
    world.begin();
    this.machine(time);
    const drop = this.slide * 0.87;
    sim.hive.forEach((line, row) => line.forEach((cell, col) => {
      if (cell < 0) return;
      const { x, y } = sim.spot(row, col);
      const wobble = sim.misses === sim.margin - 1 ? Math.sin(time * 30 + row) * 0.025 : 0;
      this.gum(x + wobble, y + drop, 0, cell);
    }));
    for (const item of this.falls) this.gum(item.x, item.y, item.z, item.color, item.spin + time * 6);
    if (sim.shot) this.gum(sim.shot.x, sim.shot.y, 0, sim.shot.color, time * 9);
    const recoil = this.kick * 0.25;
    bits.barrel.put(-Math.sin(sim.angle) * recoil, GUN - 0.55 - Math.cos(sim.angle) * recoil, 0.1, { rz: -sim.angle });
    if (sim.rest <= 0) {
      this.gum(Math.sin(sim.angle) * 0.95, GUN - 0.55 + Math.cos(sim.angle) * 0.95, 0.55, sim.now, 0, 0.35 + sim.load * 0.65);
      bits.tray.put(TRAY.x, TRAY.y, 0.5);
      this.gum(TRAY.x, TRAY.y, 0.55, sim.next, 0, 0.85);
      if (!this.show && !sim.over) sim.guide(11 + this.api.upgrade('aim') * 7).forEach((p, i) => bits.dot.put(p.x, p.y, 0.5, { s: 1.3 - i * 0.012, color: sim.now === BOMB ? '#3b1431' : GUM[sim.now]! }));
    }
    world.flush();
    this.sparks.render();
    const jolt = this.shake.offset();
    const [jx, jy] = [jolt.x * 0.015, jolt.y * 0.015];
    world.light(0, -5, 0);
    const tall = view.height > view.width;
    if (this.show) {
      if (tall) world.aim(view, 34, [3.4, -8.6, 25], [0.6, -7.6, 0]);
      else world.aim(view, 34, [-9, -6.4, 21], [-4.6, -7.4, 0]);
      return;
    }
    // Encaja el panel entre el marcador y el borde de abajo.
    const free = 1 - (view.top + 6) / view.height;
    const span = Math.max(16.3 / free, 10.9 / (view.width / view.height));
    const bottom = tall ? -15.9 - (span * free - 16.3) / 2 : -15.6;
    const cy = bottom + span / 2;
    world.aim(view, 30, [jx, cy + jy, span / 2 / Math.tan((15 * Math.PI) / 180)], [jx, cy + jy, 0], true);
    this.gauge(ctx, view);
    if (this.banner > 0 && this.banner < 2.2) this.slip(ctx, view);
    this.popups.render(ctx);
  }

  /** Cuánto falta para la próxima bomba. */
  private gauge(ctx: CanvasRenderingContext2D, view: View) {
    const { sim } = this;
    const a = this.world.project(view, -1.4, GUN - 1.72, 0.7);
    const b = this.world.project(view, 1.4, GUN - 2.05, 0.7);
    const w = b.x - a.x;
    roundRect(ctx, a.x, a.y + w * 0.12, w, w * 0.1, w * 0.05, INK);
    roundRect(ctx, a.x + 2, a.y + w * 0.12 + 2, Math.max(w * 0.08, (w - 4) * clamp(sim.charge / sim.needed, 0, 1)), w * 0.1 - 4, w * 0.04, '#ffc928');
  }

  private slip(ctx: CanvasRenderingContext2D, { width, height }: View) {
    const { sim } = this;
    const w = Math.min(330, width - 50);
    const k = clamp(Math.min(this.banner * 3, (2.2 - this.banner) * 5), 0, 1);
    ctx.save();
    ctx.translate(width / 2, height * 0.6);
    ctx.scale(k, k);
    ctx.rotate(-0.03);
    roundRect(ctx, -w / 2, -56, w, 112, 12, INK);
    roundRect(ctx, -w / 2 + 4, -52, w - 8, 104, 9, '#fff4e4');
    text(ctx, `Pedido ${sim.order}`, 0, -28, 22, RED);
    text(ctx, PLANTS[(sim.order - 1) % 4]!.name, 0, 1, 31, INK);
    text(ctx, `Rescata ${sim.bears} osos de gominola`, 0, 31, 18, INK);
    ctx.restore();
  }
}
