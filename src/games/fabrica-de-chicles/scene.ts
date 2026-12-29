import { BaseScene, clamp, damp } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Dust, label, meter, Notes } from '@/game-kit/studio';
import { BOMB, Factory, GUN } from './factory';
import type { FactoryEvent } from './factory';
import { GUM, LOOKS, MOODS, Operator, Plant, PLANTS } from './models';
import { BEAR, COLS, STONE } from './sim';

const CREAM = '#f2e8d4';
const GOLD = '#e0b050';
const CHERRY = '#8c1418';
const PLATE = 'rgb(24 14 12 / .84)';
const TYPE = { family: "'Barlow Condensed'" };
const WIDE = COLS / 2 + 0.25;
const TRAY = { x: 2.6, y: GUN - 0.2 };

interface Fall { x: number; y: number; z: number; vx: number; vy: number; color: number; spin: number }

/** Junta tres del mismo sabor y libera a los osos de gominola. */
export class FabricaDeChiclesScene extends BaseScene {
  readonly sim: Factory;
  readonly world = new Plant();
  private readonly worker: Operator;
  private readonly dust = new Dust(this.world.scene, 420, 7, 0.7);
  private readonly notes = new Notes();
  /** Puntos que se quedan un momento donde se ganaron. */
  private gains: { x: number; y: number; value: number; size: number; t: number }[] = [];
  private drawn = 0;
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
    this.world.scene.add(this.worker.person.group);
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
    const { api, dust, sim } = this;
    const say = (message: string, color = CREAM) => { if (!this.show) this.notes.say(message, color, 1.7); };
    const drop = (items: typeof loose) => {
      for (const item of items) this.falls.push({ ...item, z: 0.4, vx: (this.rng() - 0.5) * 4, vy: 2 + this.rng() * 2, spin: this.rng() * 6 });
    };
    if (type === 'shot') { api.play('jump', 1.3); this.kick = 1; }
    else if (type === 'bounce') api.play('tap', 1.5);
    else if (type === 'swap') api.play('tap');
    else if (type === 'stick') { api.play('bounce', 0.8); this.fear = 0.7; }
    else if (type === 'boom') { api.play('hit', 0.8); this.shake.add(15); dust.burst(x, y, 0.6, { count: 26, color: ['#d8c8b8', '#a89888'], speed: 5, size: 0.9, grow: 1.6, life: 0.9, up: 1, alpha: 0.3 }); dust.burst(x, y, 0.8, { count: 50, color: ['#f0c070', '#e88038', '#f8ead0'], speed: 8, size: 0.13, life: 0.8, up: 3, alpha: 1 }); }
    else if (type === 'pop') {
      api.play('coin', 0.8 + Math.min(sim.streak, 6) * 0.1);
      for (const cell of cells) {
        // La cáscara de azúcar salta en esquirlas y deja algo de polvo.
        const color = GUM[cell.color % BEAR] ?? '#9c8c80';
        dust.burst(cell.x, cell.y, 0.45, { count: 11, color: [color, color, '#f0e4d4'], speed: 3.4, size: 0.13, grow: 0, life: 0.65, up: 1.6, alpha: 1, spread: 0.3 });
        dust.burst(cell.x, cell.y, 0.5, { count: 3, color: '#f0e4d8', speed: 0.8, size: 0.6, grow: 1, life: 0.45, up: 0.3, alpha: 0.16, spread: 0.2 });
        if (cell.color >= BEAR) drop([cell]);
      }
      drop(loose);
      this.gains.push({ x, y, value, size: 24 + Math.min(20, cells.length + loose.length * 2), t: 0 });
      if (loose.length > 5) { this.shake.add(9); say(`Avalancha de ${loose.length}`, GOLD); }
      this.joy = 0.9;
    } else if (type === 'bear') { api.play('catch', 1.2); say(value > 1 ? `${value} osos libres` : 'Un oso libre'); }
    else if (type === 'gift') { api.play('boost', 1.2); say('Bomba lista', GOLD); }
    else if (type === 'lower') { api.play('hit', 0.6); this.slide = 1; this.shake.add(7); }
    else if (type === 'order') { api.play('win'); drop(loose); this.joy = 2.2; this.banner = 3.6; say(`Pedido listo: +${value}`, GOLD); }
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
    this.dust.update(dt);
    this.notes.update(dt);
    for (const gain of this.gains) gain.t += dt;
    this.gains = this.gains.filter(({ t }) => t < 1.1);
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
      // El oso va dentro de su cápsula, dando golpecitos.
      const knock = spin || Math.sin(this.time * 3.1 + x * 3 + y) * Math.max(0, Math.sin(this.time * 0.9 + x * 5 + y * 3)) * 0.2;
      bits.cup.put(x, y, z, { color, s, rz: spin, rx: 0.42 });
      bits.lid.put(x, y, z, { s, rz: spin, rx: 0.42 });
      bits.bear.put(x, y + 0.08 * s, z + 0.02 * s, { color, s: s * 1.08, rz: knock });
      return;
    }
    // Cada bola cae como cae: ninguna repite postura.
    bits.gum.put(x, y, z, { color, s, rx: cell * 1.7 + x * 2.3, ry: x * 3.1 + cell, rz: spin });
  }

  private machine(time: number) {
    const { bits } = this.world;
    const { sim } = this;
    const { brick, tile, glass, light } = PLANTS[(sim.order - 1) % 4]!;
    // Nave de ladrillo con ventanales, zócalo de azulejo y lámparas.
    for (let i = -3; i <= 3; i++) {
      const x = i * 9.4;
      bits.brick.put(x + 4.7, -4, -8.4, { sx: 4.8, sy: 24, sz: 0.8, color: brick });
      bits.brick.put(x, 6.2, -8.4, { sx: 4.7, sy: 4, sz: 0.8, color: brick });
      bits.pane.put(x, -0.9, -8.6, { color: glass });
      bits.window.put(x, -0.9, -8.5);
    }
    bits.brick.put(0, -8.2, -8.4, { sx: 70, sy: 4.4, sz: 0.76, color: brick });
    bits.tile.put(0, -13, -8.1, { sx: 70, sy: 6.4, sz: 0.8, color: tile });
    bits.enamel.put(0, -9.75, -7.8, { sx: 70, sy: 0.24, sz: 0.5, color: '#28221e' });
    bits.floor.put(0, GUN - 4, 0);
    for (const x of [-9.6, 9.6]) bits.lamp.put(x, 0.6 + light * 0.4, -3.6, { rz: Math.sin(time * 0.7 + x) * 0.012 });
    for (const k of [-1, 1]) {
      // Tuberías de cobre con sus bridas
      for (const [x, z] of [[7.5, -5.6], [8.4, -5.9]] as const) { bits.pipe.put(k * x, -5, z, { sy: 24 }); for (const y of [2.4, -2.6, -7.8]) bits.flange.put(k * x, y + x * 0.3 - 2, z); }
      // Tren de engranajes que mueve la máquina
      bits.gear.put(k * 6.9, -2.9, -1.7, { rz: k * time * 0.42 });
      bits.cog.put(k * 6.9 + k * 1.62, -4.78, -1.7, { rz: -k * time * 0.42 * (22 / 13) + 0.12 });
      bits.gear.put(k * 6.9, -6.7, -1.7, { rz: k * time * 0.42 + 0.1, s: 1 });
      // Ollas de cobre, removiendo
      bits.kettle.put(k * 12, -11.6, -3.6);
      bits.syrup.put(k * 12, -11.3, -3.6, { color: GUM[(sim.order + (k > 0 ? 2 : 0)) % 6]! });
      bits.paddle.put(k * 12, -11.5, -3.6, { ry: k * time * 0.8 });
      // Bolas que suben por el tubo de cristal
      bits.glass.put(k * 10.4, -4, -2.2, { sy: 22 });
      for (const y of [2.6, -2.2, -7]) bits.collar.put(k * 10.4, y, -2.2);
      for (let i = 0; i < 9; i++) this.gum(k * 10.4 + Math.sin(i * 5) * 0.1, -14 + ((time * 1.3 + i * 2.3) % 20.7), -2.2, (i + (k > 0 ? 3 : 0)) % 6, time * 0.8 + i, 1.1);
    }
    for (let i = -20; i <= 20; i++) bits.belt.put(i * 1.12 + ((time * 0.9) % 1.12), GUN - 3.42, 3.4);
    for (let i = 0; i < 9; i++) bits.pack.put(-23 + ((time * 0.9 + i * 5.3) % 47), GUN - 3.33, 3.4, { color: GUM[i % 6]!, s: 0.86, ry: i * 2 });
    // El armario de la máquina
    bits.enamel.put(0, -6.5, -0.85, { sx: WIDE * 2 + 0.4, sy: 14.6, sz: 0.3, color: '#c0b8a4' });
    for (let i = 0; i < 9; i++) bits.enamel.put(0, -0.6 - i * 1.5, -0.7, { sx: WIDE * 2, sy: 0.035, sz: 0.04, color: '#8c8068' });
    for (const k of [-1, 1]) {
      bits.column.put(k * (WIDE + 0.42), -5.9, 0);
      bits.rail.put(k * (WIDE + 0.02), -5.9, 0.7, { sx: 0.06, sy: 13.2, sz: 0.1 });
    }
    bits.dome.put(0, 1.25, -0.2);
    bits.base.put(0, GUN - 1.6, -0.6);
    for (let i = -5; i <= 5; i++) if (Math.abs(i) !== 0) bits.rivet.put(i * 1.06, GUN - 0.62, 0.62);
    // Luces de fallos: cuando se encienden todas, baja el techo.
    for (let i = 0; i < sim.margin; i++) {
      const on = i < sim.misses;
      const [x, y] = [(i - (sim.margin - 1) / 2) * 0.62, GUN - 1.62];
      bits.bezel.put(x, y, 0.62);
      bits.light.put(x, y, 0.66, { color: on ? (sim.misses === sim.margin - 1 && Math.floor(time * 5) % 2 ? '#ff9078' : '#e83020') : '#2c4030' });
    }
    // Línea de peligro.
    for (let i = 0; i < 16; i++) bits.enamel.put(-WIDE + 0.3 + i * 0.6, -11, -0.67, { sx: 0.34, sy: 0.07, sz: 0.06, color: '#9c1c18' });
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, sim, time } = this;
    const { bits } = world;
    const kind = (sim.order - 1) % 4;
    world.blend(MOODS[kind]!, MOODS[kind]!, 0);
    world.look = LOOKS[kind]!;
    const { person } = this.worker;
    const size = 1.36;
    const [px, py, pz] = [-2.55, GUN - 0.42, 0.05];
    const grip = this.worker.pose(time, clamp(time - this.drawn, 0, 0.05), sim.angle, this.kick, this.joy, this.fear);
    this.drawn = time;
    const turn = -Math.PI / 2 - 0.62;
    person.group.position.set(px, py, pz);
    person.group.rotation.y = turn;
    person.group.scale.setScalar(size);
    world.begin();
    // La palanca va de la rótula del cañón a la mano.
    const hand = [px + (Math.cos(turn) * grip[0] + Math.sin(turn) * grip[2]) * size, py + (grip[1] + 0.02) * size, pz + (-Math.sin(turn) * grip[0] + Math.cos(turn) * grip[2]) * size] as const;
    const foot = [-1.5, GUN - 0.42, 0.42] as const;
    const [dx, dy, dz] = [hand[0] - foot[0], hand[1] - foot[1], hand[2] - foot[2]];
    const flat = Math.hypot(dx, dz);
    bits.lever.put(foot[0], foot[1], foot[2], { ry: Math.atan2(dx, dz), rx: Math.atan2(flat, dy), sy: Math.hypot(flat, dy) });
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
      if (!this.show && !sim.over) sim.guide(11 + this.api.upgrade('aim') * 7).forEach((p, i) => bits.dot.put(p.x, p.y, 0.5, { s: 1.3 - i * 0.012, color: sim.now === BOMB ? '#141014' : GUM[sim.now]! }));
    }
    world.flush();
    this.dust.render();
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
    for (const { x, y, value, size, t } of this.gains) {
      const spot = world.project(view, x, y + t * 0.7, 0.8);
      ctx.globalAlpha = clamp((1.1 - t) * 4, 0, 1);
      const text = `+${value}`;
      const at = clamp(spot.x, 60, view.width - 60);
      label(ctx, text, at + 1, spot.y + 2, size, 'rgb(16 8 6 / .75)', TYPE);
      label(ctx, text, at, spot.y, size, CREAM, TYPE);
      ctx.globalAlpha = 1;
    }
    if (this.banner > 0 && this.banner < 2.2) this.slip(ctx, view);
    this.notes.render(ctx, view.width / 2, view.height * 0.66, 24, TYPE, true);
  }

  /** Cuánto falta para la próxima bomba. */
  private gauge(ctx: CanvasRenderingContext2D, view: View) {
    const { sim, world } = this;
    const a = world.project(view, -1.4, GUN - 2.02, 0.7);
    const b = world.project(view, 1.4, GUN - 2.02, 0.7);
    meter(ctx, a.x, a.y, b.x - a.x, Math.max(4, (b.x - a.x) * 0.045), sim.charge / sim.needed, GOLD, 'rgb(242 232 212 / .16)');
  }

  /** Albarán del pedido nuevo. */
  private slip(ctx: CanvasRenderingContext2D, { width, height }: View) {
    const { sim } = this;
    const w = Math.min(340, width - 50);
    ctx.save();
    ctx.globalAlpha = clamp(Math.min(this.banner * 4, (2.2 - this.banner) * 6), 0, 1);
    ctx.translate(width / 2, height * 0.58);
    ctx.fillStyle = PLATE;
    ctx.fillRect(-w / 2, -58, w, 116);
    ctx.fillStyle = CHERRY;
    ctx.fillRect(-w / 2, -58, 5, 116);
    label(ctx, `Pedido ${sim.order}`, -w / 2 + 26, -31, 19, GOLD, TYPE, 'left');
    label(ctx, PLANTS[(sim.order - 1) % 4]!.name, -w / 2 + 26, 0, 32, CREAM, TYPE, 'left');
    label(ctx, `Rescata ${sim.bears} osos de gominola`, -w / 2 + 26, 32, 19, CREAM, TYPE, 'left');
    ctx.restore();
  }
}
