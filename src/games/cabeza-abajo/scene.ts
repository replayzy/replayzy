import { BaseScene, clamp, damp, paint, rivalFace, roundRect, text } from '@/game-kit';
import type { SceneApi, View } from '@/game-kit';
import { model, Sparks } from '@/game-kit/three';
import { HEIGHT, Mansion } from './mansion';
import type { RunEvent } from './mansion';
import { hero, House, PLACES, purple } from './models';
import { LEVELS } from './rooms';

const INK = '#160c22';
const BONE = '#f3e6c8';
const LIME = '#b6e34a';
const PINK = '#ff5c9a';
const SWEETS = [LIME, PINK, '#5fd0ff', '#ffc94a'] as const;

/** La sala que se ve: pared, muebles, bloques, trampas y premios. */
function paintHouse(world: House, sim: Mansion, place: number, from: number, to: number, time: number) {
  const { bits } = world;
  const look = PLACES[place]!;
  const { width } = sim;
  // Papel pintado, zócalo y molduras
  for (let i = Math.floor(from / 2) - 1; i <= to / 2 + 1; i++) {
    bits.wall.put(i * 2 + 1, 5, -3.4, { sx: 2, sy: 14, sz: 0.2, color: look.wall[((i % 2) + 2) % 2]! });
    bits.wall.put(i * 2 + 1, 1.7, -3.2, { sx: 1.8, sy: 1.5, sz: 0.2, color: look.panel });
    bits.wall.put(i * 2 + 1, 8.4, -3.2, { sx: 1.8, sy: 1.1, sz: 0.2, color: look.panel });
  }
  bits.wall.put((from + to) / 2, 2.6, -3.1, { sx: to - from + 10, sy: 0.16, sz: 0.3, color: look.rim });
  bits.wall.put((from + to) / 2, 7.7, -3.1, { sx: to - from + 10, sy: 0.16, sz: 0.3, color: look.rim });
  for (let i = Math.floor(from / 6) - 1; i <= to / 6 + 1; i++) {
    const x = i * 6 + 3;
    const turn = ((i * 5) % 4 + 4) % 4;
    if (place === 0) {
      if (turn < 2) bits.window.put(x, 5.1, -3.1);
      else if (turn === 2) bits.portrait.put(x, 5.1, -3.1, { rz: Math.sin(i * 3) * 0.08 });
      else bits.shelf.put(x, 5.1, -3);
    } else if (place === 1) {
      bits.window.put(x, 5.1, -3.1);
      bits.plant.put(x + 3, 2.7, -2.7, { s: 0.95 + (turn % 2) * 0.2 });
    } else if (turn === 0) {
      bits.clock.put(x, 5.2, -3);
      bits.hand.put(x, 5.2, -2.78, { rz: -time * 0.6 });
      bits.hand.put(x, 5.2, -2.76, { rz: -time * 0.05 - i, s: 0.72 });
    } else if (turn === 2) bits.window.put(x, 5.1, -3.1);
    else bits.gear.put(x, 5.1, -3.1, { s: 1.9, rz: time * 0.4 * (turn === 1 ? 1 : -1), color: '#54609a' });
  }
  // Bloques: solo se dibuja lo que se ve por delante; el canto dorado marca dónde se pisa.
  for (let x = Math.floor(from) - 1; x <= to + 1; x++) for (let r = -1; r <= HEIGHT; r++) {
    const row = clamp(r, 0, HEIGHT - 1);
    const char = x < 0 || x >= width ? '#' : sim.rows[row]![x]!;
    const y = HEIGHT - r - 0.5;
    const cx = x + 0.5;
    if (r !== row) {
      if (char === '#' || char === '>' || char === '<') bits.block.put(cx, r < 0 ? HEIGHT + 5 : -5, 0, { sy: 10, color: look.deep });
      continue;
    }
    const open = (dr: number) => {
      const next = sim.rows[r + dr]?.[x];
      return next !== undefined && next !== '#';
    };
    if (char === '#') {
      bits.block.put(cx, y, 0, { color: look.block[(x + r) % 2 === 0 ? 0 : 1]! });
      if (open(-1)) bits.rim.put(cx, y + 0.46, 0, { color: look.rim });
      if (open(1)) bits.rim.put(cx, y - 0.46, 0, { color: look.rim });
    } else if (char === '>' || char === '<') {
      const top = r === HEIGHT - 1;
      const dir = char === '>' ? 1 : -1;
      bits.block.put(cx, y, 0, { color: '#8f2644' });
      bits.rim.put(cx, y + (top ? 0.46 : -0.46), 0, { color: '#d8405e' });
      bits.arrow.put(cx + ((((time * dir * 1.6) % 1) + 1) % 1) - 0.5, y + (top ? 0.56 : -0.56), 0.9, { ry: dir > 0 ? 0 : Math.PI, color: '#ffd98a' });
    } else if (char === '^' || char === 'v') {
      const up = char === '^';
      const edge = up ? y - 0.5 : y + 0.5;
      bits.candle.put(cx, edge, 0.25, { rx: up ? 0 : Math.PI, s: 0.95 });
      bits.flame.put(cx, edge, 0.25, { rx: up ? 0 : Math.PI, s: 0.95, sy: 1 + Math.sin(time * 17 + x * 3) * 0.09 });
      bits.halo.put(cx, edge + (up ? 0.6 : -0.6), 0.2, { s: 0.75 + Math.sin(time * 9 + x) * 0.05, color: '#ffb050' });
    } else if (char === '=') {
      const crack = sim.cracks.get(x);
      const drop = crack === undefined ? 0 : crack < 0.42 ? Math.sin(time * 60) * 0.05 : (crack - 0.42) ** 2 * 26;
      const under = r > 4;
      if (drop < 9) bits.book.put(cx + (crack && crack < 0.42 ? drop : 0), y + (crack && crack > 0.42 ? (under ? -drop : drop) : 0), 0, { rx: under ? 0 : Math.PI, rz: crack && crack > 0.42 ? crack * (x % 2 ? 1 : -1) : 0 });
    } else if (char === '~') {
      const top = r === HEIGHT - 1;
      bits.mirror.put(cx, y + (top ? 0.3 : -0.3), 0, { rx: top ? 0 : Math.PI, sy: 1 + Math.sin(time * 5 + x) * 0.3 });
      bits.halo.put(cx, y + (top ? 0.9 : -0.9), 0, { sx: 0.6, sy: 0.8, sz: 0.8, color: '#8ff5ff' });
    } else if (char === 'X') {
      if (!sim.open) bits.bar.put(cx, y, 0);
    }
    if ((r === 0 || r === HEIGHT - 1) && char !== '#' && char !== '>' && char !== '<') bits.mist.put(cx, r === 0 ? HEIGHT + 1.1 : -1.1, Math.sin(time + x) * 0.2, { s: 1 + Math.sin(time * 1.3 + x * 2) * 0.1, color: place === 1 ? '#5affc0' : '#b07aff' });
  }
  for (const { x, y, lit } of sim.lamps) {
    if (x < from - 2 || x > to + 2) continue;
    bits.lantern.put(x, y - 0.5, -0.8);
    bits.glow.put(x, y - 0.5, -0.8, { color: lit ? LIME : '#6a5a80' });
    if (lit) bits.halo.put(x, y + 1.3, -0.7, { s: 1.1 + Math.sin(time * 4) * 0.06, color: LIME });
  }
  for (const prize of sim.prizes) {
    if (prize.got || prize.x < from - 2 || prize.x > to + 2) continue;
    const y = prize.y + Math.sin(time * 3 + prize.x) * 0.07;
    if (prize.kind === 'candy') bits.candy.put(prize.x, y, 0.2, { ry: Math.sin(time * 2.4 + prize.x) * 0.8, rz: 0.4, color: SWEETS[Math.floor(prize.x) % 4]! });
    else {
      bits[prize.kind === 'giant' ? 'giant' : 'key'].put(prize.x, y, 0.3, { ry: Math.sin(time * 1.8) * 0.6, s: 1 + Math.sin(time * 4) * 0.04 });
      bits.halo.put(prize.x, y, 0, { s: 1.05, color: prize.kind === 'giant' ? '#ff9ac8' : '#ffd98a' });
    }
  }
  for (const shape of sim.shapes) {
    const p = sim.where(shape);
    if (p.x < from - 3 || p.x > to + 3) continue;
    if (shape.kind === 'gear') bits.gear.put(p.x, p.y, 0, { rz: time * 3 });
    else {
      const next = Math.cos(sim.time * 1.3 + shape.phase);
      bits.ghost.put(p.x, p.y + Math.sin(time * 3) * 0.08, 0.2, { ry: next * 0.7, rx: p.y > 5 ? Math.PI : 0, sy: 1 + Math.sin(time * 5) * 0.04 });
    }
  }
  bits.door.put(sim.door + 0.8, 1, -1.2);
  bits.doorway.put(sim.door + 0.8, 1, -1.2);
  bits.halo.put(sim.door + 0.8, 3, -0.8, { s: 2.6 + Math.sin(time * 2) * 0.1, color: '#fff2b0' });
}

/** Correr, dar la vuelta al mundo y salir de la mansión con los bolsillos llenos. */
export class CabezaAbajoScene extends BaseScene {
  readonly world: House;
  private readonly sim: Mansion;
  private readonly night: (typeof LEVELS)[number];
  private readonly body;
  private readonly hunter;
  private readonly sparks: Sparks;
  private look = 1;
  private roll = 0;
  private squash = 0;
  private camera = { x: 5, y: 5 };
  private title = 2.6;
  private warned = false;
  private readonly seen = { flips: 0, mirrors: 0, cracks: 0 };

  constructor(api: SceneApi) {
    super(api);
    this.night = LEVELS.find(({ id }) => id === api.level) ?? LEVELS[0]!;
    this.sim = new Mansion(this.night.rooms, { chase: this.night.chase, shields: api.upgrade('shield'), magnet: api.upgrade('magnet'), air: api.upgrade('air') });
    this.world = new House(this.night.place);
    this.body = model(hero(api.skin));
    this.body.rotation.order = 'ZYX';
    this.hunter = model(purple());
    this.hunter.visible = false;
    this.world.scene.add(this.body, this.hunter);
    this.sparks = new Sparks(this.world.scene, { max: 220 });
  }

  protected action(action: string, down: boolean) {
    if (down && action === 'flip') this.sim.flip();
  }

  protected step(dt: number) {
    const { sim, api } = this;
    const move = Number(api.isHeld('right')) - Number(api.isHeld('left'));
    if (move !== 0) this.look = move;
    sim.step(dt, move);
    this.score = this.count();
    for (const event of sim.events) this.react(event);
    sim.events = [];
  }
  private count() {
    const { sim } = this;
    return sim.candy * 10 + sim.giants * 150 + Math.floor(clamp(sim.hero.x / sim.door, 0, 1) * 500);
  }

  private say(message: string, color: string, size: number, dy = 1.1) {
    const { x, y, down } = this.sim.hero;
    const p = this.world.project(this.api.view, x, y + dy * down, 0.5);
    this.popups.add(clamp(p.x, 90, this.api.view.width - 90), p.y, message, color, size);
  }

  private react(event: RunEvent) {
    const { sim, api } = this;
    const { x, y, down } = sim.hero;
    const burst = (count: number, color: readonly string[], speed = 3, size = 0.13) => this.sparks.burst(x, y, 0.4, { count, color, speed, size, life: 0.6, up: down * 2 });
    switch (event.type) {
      case 'flip':
        this.seen.flips += 1;
        this.squash = -0.5;
        api.play('jump', down === 1 ? 0.8 : 1.1);
        burst(8, [BONE, '#c8a8e8'], 2);
        break;
      case 'land':
        this.squash = 1;
        api.play('tap', 0.6);
        break;
      case 'candy':
        api.play('coin', 1 + (sim.candy % 6) * 0.06);
        burst(7, SWEETS, 2.4, 0.1);
        break;
      case 'giant':
        api.play('win', 1.2);
        burst(30, [PINK, '#ffffff', LIME], 5, 0.17);
        this.say('¡Caramelo gigante!', '#ffb3d4', 30);
        break;
      case 'key':
      case 'gate':
        if (event.type === 'gate') break;
        api.play('lap', 1.2);
        burst(20, ['#ffc94a', '#ffffff'], 4);
        this.say('¡La reja se ha abierto!', '#ffd98a', 26);
        break;
      case 'lamp':
        api.play('catch', 1.2);
        burst(16, [LIME, '#ffffff'], 3);
        this.say('Farol encendido', LIME, 22);
        break;
      case 'mirror':
        this.seen.mirrors += 1;
        this.squash = -0.8;
        api.play('bounce', 1.2);
        burst(14, ['#8ff5ff', '#ffffff'], 4);
        break;
      case 'crack':
        this.seen.cracks += 1;
        api.play('tap', 0.4);
        break;
      case 'shield':
        api.play('hit', 1.4);
        this.shake.add(8);
        this.say('¡El amuleto te salva!', '#8fd8ff', 24);
        break;
      case 'die':
        api.play('hit', 0.8);
        this.shake.add(13);
        this.sparks.burst(event.x, clamp(event.y, 0.5, HEIGHT - 0.5), 0.4, { count: 30, color: ['#ffffff', '#b07aff', LIME], speed: 5, size: 0.2, life: 0.8, up: 2 });
        break;
      case 'home':
        this.finish();
    }
  }

  private finish() {
    const { sim, night } = this;
    const all = sim.prizes.filter(({ kind }) => kind === 'giant').length;
    const every = sim.giants === all;
    const calm = sim.falls <= 2;
    const stars = 1 + Number(every) + Number(calm);
    const bonus = Math.max(0, Math.round((160 - sim.clock) * 4));
    this.score = this.count() + bonus;
    this.api.play('win');
    for (let i = 0; i < 4; i++) this.sparks.burst(sim.door + i - 1, 3 + i, 0.5, { count: 26, color: SWEETS, speed: 5, size: 0.2, life: 1.3, up: 4 });
    const chased = night.chase !== undefined;
    this.end('¡Fuera de la mansión!', {
      delay: 1.4, outcome: 'won', stars, score: this.score,
      coins: Math.round((sim.candy + sim.giants * 8 + 8 + stars * 4) * (1 + this.api.upgrade('bag') * 0.15)),
      counts: { ...this.seen, candy: sim.candy, giants: sim.giants, keys: sim.keys, wins: 1, clean: Number(sim.falls === 0), perfect: Number(stars === 3), chases: Number(chased), cool: Number(chased && sim.falls === 0), last: Number(night === LEVELS.at(-1)) },
      detail: stars === 3 ? 'Ni un caramelo se ha quedado dentro.' : every ? 'Con dos sustos como mucho, otra estrella.' : 'Te falta algún caramelo gigante: otra estrella.',
      stats: [{ label: 'Gigantes', value: `${sim.giants}/${all}` }, { label: 'Caramelos', value: String(sim.candy) }, { label: 'Sustos', value: String(sim.falls) }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    const { sim } = this;
    this.sparks.update(dt);
    this.title -= dt;
    this.squash = damp(this.squash, 0, 9, dt);
    this.roll = damp(this.roll, sim.hero.down === 1 ? 0 : Math.PI, 15, dt);
    if (sim.over === 'home') {
      sim.hero.x = damp(sim.hero.x, sim.door + 0.8, 3, dt);
      sim.hero.y = damp(sim.hero.y, 1.45, 4, dt);
      sim.hero.down = 1;
    }
    if (sim.dead > 0.35) return;
    const ahead = sim.hero.x + this.look * 1.4 + (sim.chase > 0 ? -0.6 : 0.8);
    this.camera.x = damp(this.camera.x, ahead, sim.dead > 0 ? 9 : 5, dt);
    this.camera.y = damp(this.camera.y, 5 + (sim.hero.y - 5) * 0.16, 4, dt);
  }

  ghost() {
    return [Math.round(this.sim.hero.x * 10) / 10, Math.round(this.sim.hero.y * 10) / 10];
  }

  override hud() {
    const { sim } = this;
    const all = sim.prizes.filter(({ kind }) => kind === 'giant').length;
    return [
      { label: 'Gigantes', value: `${sim.giants}/${all}`, hot: sim.giants === all },
      { label: 'Sustos', value: String(sim.falls) },
    ];
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, sim, time, camera } = this;
    const { bits } = world;
    const tall = view.height > view.width;
    const jolt = this.shake.offset();
    const aspect = view.width / view.height;
    const reach = tall ? 7.5 : Math.min(20, 9 * aspect + 2);
    world.begin();
    paintHouse(world, sim, this.night.place, camera.x - reach, camera.x + reach, time);
    const { x, y, vx, down } = sim.hero;
    const gone = sim.dead > 0;
    this.body.visible = !gone && (sim.safe <= 0 || Math.sin(time * 34) > -0.3);
    const stride = sim.hero.ground && Math.abs(vx) > 1 ? Math.abs(Math.sin(time * 15)) * 0.1 : 0;
    this.body.position.set(x, y + (stride + 0.13) * down, 0.2);
    if (!gone) bits.halo.put(x, y, -0.6, { s: 1.15, color: '#fff0c0' });
    // Mira hacia donde corre, un poco girado hacia la cámara, también boca abajo.
    const upside = Math.cos(this.roll) < 0 ? -1 : 1;
    this.body.rotation.set(0, this.look * upside * 0.85, this.roll + (sim.hero.ground ? Math.sin(time * 15) * 0.07 * Math.min(1, Math.abs(vx) / 4) : 0));
    const fat = 1 + this.squash * 0.22;
    this.body.scale.set(1.38 * fat, 1.38 / fat, 1.38 * fat);
    if (sim.shields > 0 && !gone) bits.shield.put(x, y, 0.2, { s: 1 + Math.sin(time * 4) * 0.04, color: '#8fd8ff' });
    this.hunter.visible = sim.chase > 0 && sim.started;
    if (this.hunter.visible) {
      const hx = Math.max(sim.hunter - 1.7, -6);
      this.hunter.position.set(hx, 4.6 + Math.sin(time * 2.6) * 1.1, 0.6);
      this.hunter.rotation.set(0, 0.7, Math.sin(time * 3) * 0.08);
      this.hunter.scale.setScalar(1.35 + Math.sin(time * 6) * 0.04);
      for (let i = 0; i < 12; i++) bits.mist.put(hx - 2.5 - (i % 3) * 1.6, ((i * 2.3 + time * 0.7) % 12) - 1, (i % 4) - 1, { s: 1.7, color: '#7a3fd0' });
    }
    world.flush();
    this.sparks.render();
    world.light(camera.x, 5, 0);
    world.aim(view, tall ? 44 : 40, [camera.x + jolt.x * 0.03 - 0.6, camera.y + 1.1 + jolt.y * 0.03, tall ? 19 : 16.6], [camera.x + jolt.x * 0.03, tall ? camera.y - 0.7 : camera.y + 0.15, 0]);
    for (const rival of this.api.rivals()) {
      const rx = rival.pos[0] ?? 0;
      if (Math.abs(rx - camera.x) > reach) continue;
      const p = world.project(view, rx, rival.pos[1] ?? 1, 0.6);
      rivalFace(ctx, rival, p.x, p.y, 15);
    }
    this.overlay(ctx, view);
    this.popups.render(ctx);
  }

  private overlay(ctx: CanvasRenderingContext2D, view: View) {
    const { sim, title, night } = this;
    const { width, height, top } = view;
    const tall = height > width;
    // Cuánto falta para la puerta, y por dónde viene Morado.
    const w = Math.min(230, width * 0.42);
    const [x, y] = [width / 2 - w / 2, top + (tall ? 18 : 8) + (this.api.party ? 34 : 0)];
    roundRect(ctx, x - 5, y - 4, w + 10, 16, 8, INK);
    roundRect(ctx, x, y, w, 8, 4, '#5a3f78');
    roundRect(ctx, x, y, Math.max(8, w * clamp(sim.hero.x / sim.door, 0, 1)), 8, 4, LIME);
    for (const lamp of sim.lamps) dot(ctx, x + (w * lamp.x) / sim.door, y + 4, 5, lamp.lit ? '#ffffff' : '#a88ac8');
    if (sim.chase > 0) dot(ctx, x + w * clamp(sim.hunter / sim.door, 0, 1), y + 4, 8, '#a45cff');
    if (sim.chase > 0 && !sim.started) {
      text(ctx, '¡Morado viene detrás! Corre', width / 2, height * 0.66, 24, '#e0b8ff');
      this.warned = true;
    } else if (!this.warned && night.id === '1' && sim.hero.x < 12) text(ctx, 'Da la vuelta y corre por el techo', width / 2, height * (tall ? 0.7 : 0.8), 22, BONE);
    if (title > 0) {
      ctx.globalAlpha = clamp(Math.min(title, 2.6 - title) * 4, 0, 1);
      const size = Math.min(46, width / 10);
      text(ctx, `Noche ${night.id}`, width / 2, height * 0.3 - size, size * 0.5, LIME);
      text(ctx, night.name, width / 2 + 2, height * 0.3 + 3, size, INK);
      text(ctx, night.name, width / 2, height * 0.3, size, BONE);
      ctx.globalAlpha = 1;
    }
  }
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  paint(ctx, color, INK, 3);
}

/** Detrás del menú: el disfraz elegido pasea y se da la vuelta. */
export class MansionShowcase extends BaseScene {
  readonly world = new House(0);
  private readonly sim = new Mansion('velas columnas');
  private readonly body;
  private roll = 0;

  constructor(api: SceneApi) {
    super(api);
    this.body = model(hero(api.skin));
    this.body.rotation.order = 'ZYX';
    this.world.scene.add(this.body);
  }

  protected step() {}
  override update(dt: number) {
    super.update(dt);
    this.roll = damp(this.roll, this.time % 6 > 3 ? Math.PI : 0, 7, dt);
  }

  protected draw(_: CanvasRenderingContext2D, view: View) {
    const { world, sim, time, roll } = this;
    world.begin();
    paintHouse(world, sim, 0, 6, 34, time);
    const lift = (1 - Math.cos(roll)) / 2;
    const x = 17.6;
    this.body.position.set(x, 1.72 + lift * 6.56 + Math.abs(Math.sin(time * 7)) * 0.12 * (1 - lift * 2), 0.8);
    this.body.rotation.set(0, (Math.cos(roll) < 0 ? 0.35 : -0.35) + Math.sin(time * 1.2) * 0.2, roll);
    this.body.scale.setScalar(1.75);
    world.flush();
    world.light(x, 5, 0);
    if (view.width > view.height) world.aim(view, 36, [x - 2.4, 5.4, 14.5], [x - 3.1, 5, 0]);
    else world.aim(view, 50, [x + 1, this.body.position.y - 0.8, 11], [x, this.body.position.y - 2.9, 0]);
  }
}
