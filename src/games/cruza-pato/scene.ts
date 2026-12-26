import { BaseScene, clamp, damp, lerp, rivalFace, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { COLS, Course, LOOP, ZONE, zoneAt } from './lanes';
import type { Lane, Power } from './lanes';
import { Critter, MOODS, PAINT, Streets } from './models';

const BLACK = '#17181a';
const YELLOW = '#ffcd00';
const CARS = ['#ff4a3a', '#2f7de0', '#ffffff', '#ff9a1f', '#9a56d8', '#3fc07a'] as const;
const ZONES = ['La ciudad', 'La granja', 'La nieve', 'La playa'] as const;
const POWERS: Record<Power, { name: string; color: string }> = {
  helmet: { name: '¡Casco!', color: '#ffcd00' }, wings: { name: '¡A volar!', color: '#ffffff' }, clock: { name: '¡Tráfico lento!', color: '#5ff08a' }, magnet: { name: '¡Imán!', color: '#ff7a6b' },
};
const CLOCK = 6;
const MAGNET = 9;
type Fate = 'splat' | 'splash' | 'gull';

/** Dibuja las filas que se ven. La usan la partida y el menú. */
function paintLanes(world: Streets, lanes: readonly Lane[], from: number, to: number, clock: number, time: number, place: (lane: Lane, x: number) => number, train: (lane: Lane) => { warn: boolean; x: number | null }) {
  const { bits } = world;
  for (let row = from; row <= to; row++) {
    const lane = lanes[row];
    const z = -row;
    const zone = zoneAt(row) % 4;
    const paint = PAINT[zone]!;
    if (!lane) {
      bits.ground.put(0, 0, z, { color: paint.a });
      for (let x = -14; x <= 14; x++) if ((x * 7 + row * 13) % 3 && (Math.abs(x) > 4 || row < -4)) world.trees[zone]![0]!.put(x + 0.3, 0, z, { s: 1.1, ry: x });
      continue;
    }
    const water = lane.kind === 'river' || lane.kind === 'pads';
    bits.ground.put(0, water ? -0.28 : lane.kind === 'road' ? -0.06 : 0, z, { color: water ? paint.water : lane.kind === 'road' ? paint.road : lane.kind === 'rail' ? '#a5968a' : row % 2 ? paint.a : paint.b });
    if (lane.kind === 'grass') {
      for (const col of lane.trees) world.trees[zone]![(col * 5 + row * 3) % 3]!.put(col - 4, 0, z, { ry: ((col * 3 + row) % 5) * 0.12 - 0.24, s: 0.95 + ((col + row) % 3) * 0.06 });
      // Más allá de los lados, todo lleno: por ahí no se pasa.
      for (let k = 0; k < 9; k++) for (const side of [-1, 1]) if ((k * 3 + row * 7 + side) % 4 !== 0) world.trees[zone]![(k + row) % 5 === 0 ? 2 : 0]!.put(side * (5.3 + k * 1.15), 0, z, { ry: k, s: 1.05 + ((k + row) % 3) * 0.12 });
      for (let k = 0; k < 4; k++) bits.tuft.put(((row * 37 + k * 53) % 90) / 10 - 4.4, 0, z + 0.32, { color: zone === 2 ? '#c9d8ee' : zone === 0 ? '#4fa332' : '#b99a34' });
    } else if (lane.kind === 'road') {
      if (lanes[row + 1]?.kind === 'road') for (let x = -14; x <= 14; x += 1.3) bits.line.put(x, -0.04, z - 0.5, { color: zone === 1 ? '#c4a27c' : '#ffffff' });
      for (const item of lane.items) {
        const x = place(lane, item.x) + item.w / 2 - 4.5;
        const list = item.w > 2 ? world.long : world.cars;
        list[item.look % list.length]!.put(x, -0.06 + Math.abs(Math.sin(clock * 9 + item.x)) * 0.025, z, { ry: lane.speed > 0 ? 0 : Math.PI, color: CARS[item.look]! });
      }
    } else if (lane.kind === 'river') {
      for (const item of lane.items) bits.log.put(place(lane, item.x) + item.w / 2 - 4.5, -0.3 + Math.sin(time * 2 + item.x) * 0.03, z, { sx: item.w });
    } else if (lane.kind === 'pads') {
      for (let col = 0; col < COLS; col++) if (!lane.trees.includes(col)) bits.pad.put(col - 4, -0.1 + Math.sin(time * 2 + col) * 0.02, z, { ry: col * 2 });
    } else {
      for (let x = -13; x <= 13; x += 0.62) bits.sleeper.put(x, 0.02, z);
      for (const side of [-0.24, 0.24]) bits.metal.put(0, 0.08, z + side);
      const { warn, x } = train(lane);
      for (const px of [-5, 5]) {
        bits.post.put(px, 0, z + 0.42);
        for (const k of [-1, 1]) bits.lamp.put(px + k * 0.17, 1.3, z + 0.52, { color: warn && Math.sin(time * 18) * k > 0 ? '#ff3b2e' : '#5a201c' });
      }
      const way = Math.sign(lane.speed);
      if (x !== null) for (let i = 0; i < 6; i++) (i ? bits.wagon : bits.engine).put(way * (x - 7 - i * 2), 0.08, z, { ry: way > 0 ? 0 : Math.PI });
    }
    if (water) for (let i = 0; i < 6; i++) bits.foam.put(((((i * 4.3 + row * 1.7 + (lane.speed || 0.2) * clock) % 26) + 26) % 26) - 13, -0.26, z + ((i * 7) % 5) * 0.16 - 0.32);
    for (const col of lane.coins) (lane.big ? bits.big : bits.coin).put(col - 4, 0.42 + Math.sin(time * 4 + row) * 0.06, z, { ry: time * 2.4 });
    if (lane.power) {
      bits.halo.put(lane.power.col - 4, 0.03, z, { color: POWERS[lane.power.kind].color, s: 1 + Math.sin(time * 5) * 0.12, sy: 1 });
      bits[lane.power.kind].put(lane.power.col - 4, 0.6 + Math.sin(time * 4) * 0.08, z, { ry: Math.sin(time * 1.5) * 0.7, s: 1.15 });
    }
  }
}

/** Ciudad, granja, nieve y playa sin fin. Un toque, un paso. */
export class CruzaPatoScene extends BaseScene {
  readonly world = new Streets();
  private readonly critter: Critter;
  private readonly sparks: Sparks;
  private readonly course: Course;
  private readonly lanes: Lane[];
  private row = 0;
  private col = 4;
  private hop = { x: 4, y: 0, t: 1 };
  private face = Math.PI;
  private angle = Math.PI;
  private eye = { x: 0, row: 0 };
  private best = 0;
  private coins = 0;
  private start: { x: number; y: number } | null = null;
  private clock = 0;
  private fate: Fate | null = null;
  /** Fila hasta la que ha llegado la gaviota: si te alcanza, te lleva. */
  private gull = -6;
  private helmet: boolean;
  private safe = 0;
  private slow = 0;
  private magnet = 0;
  private fly = 0;
  private zone = 0;
  private readonly counts = { roads: 0, rivers: 0, rails: 0, powers: 0, flights: 0 };

  constructor(api: SceneApi) {
    super(api);
    this.course = new Course(this.rng, api.upgrade('cookie'));
    this.lanes = this.course.lanes;
    this.course.grow(34);
    this.critter = new Critter(api.skin);
    this.sparks = new Sparks(this.world.scene, { max: 160 });
    this.world.scene.add(this.critter.group);
    this.helmet = api.upgrade('helmet') > 0 && this.rng() < api.upgrade('helmet') * 0.25;
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type === 'down') this.start = { x, y };
    else if (type === 'move' && this.start) {
      // El gesto cuenta en cuanto es claro, sin esperar a levantar el dedo.
      const [dx, dy] = [x - this.start.x, y - this.start.y];
      if (Math.hypot(dx, dy) < 34) return;
      this.start = null;
      this.go(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
    } else if (type === 'up' && this.start) {
      this.start = null;
      this.go('up');
    } else if (type === 'cancel') this.start = null;
  }

  protected action(action: string, down: boolean) {
    if (down) this.go(action);
  }

  private go(action: string) {
    if (this.fly > 0 || this.over) return;
    const [dx, dy] = ({ left: [-1, 0], right: [1, 0], up: [0, 1], down: [0, -1], tap: [0, 1] } as Record<string, [number, number]>)[action] ?? [0, 0];
    if (dx === 0 && dy === 0) return;
    const row = this.row + dy;
    // Sobre un tronco la posición no es entera: al dejarlo se cuadra.
    const lane = this.lanes[row];
    const col = lane?.kind === 'river' ? this.col + dx : Math.round(this.col + dx);
    this.face = Math.atan2(dx, -dy);
    if (!lane || row < 0 || row < this.best - 4 || col < -0.4 || col > COLS - 0.6 || (lane.kind === 'grass' && lane.trees.includes(col))) {
      this.api.play('tap', 0.5);
      return;
    }
    this.move(row, col);
    this.api.play('jump', 1.2 + this.rng() * 0.2);
  }

  private move(row: number, col: number) {
    this.hop = { x: this.col, y: this.row, t: 0 };
    this.row = row;
    this.col = col;
    const lane = this.lanes[row]!;
    if (row > this.best) {
      this.best = row;
      this.score = row;
      if (lane.kind === 'road') this.counts.roads += 1;
      else if (lane.kind === 'rail') this.counts.rails += 1;
      else if (lane.kind !== 'grass') this.counts.rivers += 1;
      this.course.grow(row + 34);
      const zone = zoneAt(row);
      if (zone > this.zone) {
        this.zone = zone;
        this.say(ZONES[zone % 4]!, YELLOW);
        this.api.play('win', 1.1);
      }
    }
    this.grab(lane, col, row);
  }

  private grab(lane: Lane, col: number, row: number) {
    const i = lane.coins.findIndex((coin) => Math.abs(coin - col) < 0.6);
    if (i >= 0) this.take(lane, i, row);
    if (!lane.power || Math.abs(lane.power.col - col) > 0.6) return;
    const { kind } = lane.power;
    lane.power = null;
    this.counts.powers += 1;
    this.say(POWERS[kind].name, POWERS[kind].color);
    this.api.play('boost');
    this.sparks.burst(col - 4, 0.6, -row, { count: 20, color: [POWERS[kind].color, '#ffffff'], speed: 5, size: 0.16 });
    if (kind === 'helmet') this.helmet = true;
    else if (kind === 'clock') this.slow = CLOCK + this.api.upgrade('clock') * 1.2;
    else if (kind === 'magnet') this.magnet = MAGNET + this.api.upgrade('magnet') * 1.6;
    else {
      this.fly = 12 + this.api.upgrade('wings') * 2;
      this.counts.flights += 1;
      this.face = Math.PI;
    }
  }

  private take(lane: Lane, i: number, row: number) {
    const [col] = lane.coins.splice(i, 1);
    this.coins += lane.big ? 5 : 1;
    this.api.play('coin', lane.big ? 0.8 : 1);
    this.sparks.burst(col! - 4, 0.5, -row, { count: 8, color: ['#ffb52e', '#fff0a0'], speed: 3.5, size: 0.13 });
  }

  private place(lane: Lane, x: number) {
    return ((((x + lane.speed * this.clock) % LOOP) + LOOP) % LOOP) - 4;
  }

  /** El tren pasa cada pocos segundos; antes suena y parpadea. */
  private train(lane: Lane) {
    const t = (this.clock + lane.phase) % 6;
    return { warn: t > 3.4 && t < 5.6, x: t > 4.8 ? (t - 4.8) * 26 : null };
  }

  private flight = 0;
  protected step(dt: number) {
    this.safe -= dt;
    this.magnet -= dt;
    this.slow -= dt;
    // El reloj del tráfico es el que se frena.
    this.clock += dt * (this.slow > 0 ? 0.45 : 1);
    this.hop.t = Math.min(1, this.hop.t + dt * 7.5);
    if (this.magnet > 0) for (let row = Math.max(0, this.row - 2); row <= this.row + 3; row++) {
      const lane = this.lanes[row]!;
      if (lane.coins.length > 0) this.take(lane, 0, row);
    }
    if (this.best > 0) this.gull = Math.max(this.gull + dt * (0.35 + Math.min(0.6, this.best / 300)), this.best - 9);
    if (this.fly > 0) {
      this.flight += dt;
      if (this.flight < 0.09) return;
      this.flight = 0;
      this.fly -= 1;
      // Se posa en la primera hierba con sitio.
      const next = this.lanes[this.row + 1]!;
      this.move(this.row + 1, Math.round(this.col));
      if (this.fly <= 0 && (next.kind !== 'grass' || next.trees.includes(this.col))) this.fly = 1;
      if (this.fly <= 0) this.safe = 0.6;
      return;
    }
    if (this.row < this.gull) {
      this.lose('gull');
      return;
    }
    const lane = this.lanes[this.row]!;
    const landed = this.hop.t > 0.6;
    if (lane.kind === 'river' && landed) {
      const log = lane.items.find((item) => {
        const x = this.place(lane, item.x);
        return this.col + 0.5 > x - 0.1 && this.col + 0.5 < x + item.w + 0.1;
      });
      if (!log) {
        this.crash('splash');
        return;
      }
      this.col += lane.speed * dt * (this.slow > 0 ? 0.45 : 1);
      if (this.col < -0.7 || this.col > COLS - 0.3) this.crash('splash');
    } else if (lane.kind === 'pads' && landed) {
      if (lane.trees.includes(Math.round(this.col))) this.crash('splash');
    } else if (lane.kind === 'road' && this.safe <= 0) {
      if (lane.items.some((item) => {
        const x = this.place(lane, item.x);
        return this.col + 0.74 > x && this.col + 0.26 < x + item.w;
      })) this.crash('splat');
    } else if (lane.kind === 'rail' && this.safe <= 0) {
      const { x } = this.train(lane);
      const along = lane.speed > 0 ? this.col : COLS - 1 - this.col;
      if (x !== null && x - 2.7 > along && x - 14 < along) this.crash('splat');
    }
  }

  /** Con casco se vuelve a la última hierba; sin él, se acaba. */
  private crash(how: Fate) {
    if (!this.helmet) {
      this.lose(how);
      return;
    }
    this.helmet = false;
    let row = this.row - 1;
    while (row > 0 && this.lanes[row]!.kind !== 'grass') row -= 1;
    const free = [...Array(COLS).keys()].filter((col) => !this.lanes[row]!.trees.includes(col)).toSorted((a, b) => Math.abs(a - this.col) - Math.abs(b - this.col));
    this.hop = { x: this.col, y: this.row, t: 0 };
    this.row = row;
    this.col = free[0] ?? 4;
    this.gull = Math.min(this.gull, row - 5);
    this.safe = 1;
    this.shake.add(10);
    this.api.play('hit');
    this.say('¡Menos mal el casco!', YELLOW);
    this.sparks.burst(this.hop.x - 4, 0.8, -this.hop.y, { count: 20, color: [YELLOW, '#ffffff'], speed: 6, size: 0.18 });
  }

  private lose(how: Fate) {
    this.fate = how;
    this.shake.add(how === 'splat' ? 14 : 6);
    this.api.play('hit', how === 'splat' ? 1.2 : 0.7);
    this.sparks.burst(this.col - 4, 0.3, -this.row, { count: 26, color: how === 'splash' ? ['#ffffff', '#8fd2f5'] : ['#ffffff', '#e6ebf2'], speed: 5, size: 0.18, life: 0.9, up: how === 'splash' ? 5 : 2 });
    this.end({ splash: '¡Al agua!', splat: '¡Ceda el paso!', gull: '¡Se lo lleva la gaviota!' }[how], {
      delay: 1.3, score: this.score, coins: this.coins, counts: { ...this.counts, coins: this.coins, steps: this.best, zone: this.zone },
      detail: how === 'gull' ? 'No te quedes atrás: la gaviota no espera.' : undefined,
      stats: [{ label: 'Pasos', value: String(this.best) }, { label: 'Galletas', value: String(this.coins) }, { label: 'Barrio', value: ZONES[this.zone % 4]! }],
    });
  }

  private say(message: string, color: string) {
    this.popups.add(this.api.view.width / 2, this.api.view.height * 0.3, message, color, 34);
  }

  override update(dt: number) {
    super.update(dt);
    if (this.over) this.clock += dt * 0.4;
    this.sparks.update(dt);
    // La cámara también empuja un poco: así se nota que la gaviota viene.
    this.eye.row = damp(this.eye.row, Math.max(this.row, this.gull + 3.4), 5, dt);
    this.eye.x = damp(this.eye.x, (this.col - 4) * 0.45, 4, dt);
    const turn = this.face - this.angle;
    this.angle += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 18);
  }

  ghost() {
    return [this.row, Math.round(this.col * 10) / 10];
  }

  override hud() {
    return [{ label: 'Pasos', value: String(this.score), hot: this.api.best !== null && this.score > this.api.best }, { label: 'Galletas', value: String(this.coins) }];
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, time } = this;
    const part = this.eye.row / ZONE;
    const zone = Math.max(0, Math.floor(part));
    world.blend(MOODS[zone % 4]!, MOODS[(zone + 1) % 4]!, clamp((part - zone - 0.88) / 0.12, 0, 1));
    world.begin();
    paintLanes(world, this.lanes, Math.floor(this.eye.row) - 7, Math.floor(this.eye.row) + 19, this.clock, time, (lane, x) => this.place(lane, x), (lane) => this.train(lane));
    const { t } = this.hop;
    const row = lerp(this.hop.y, this.row, t);
    const lane = this.lanes[this.row]!;
    const x = lerp(this.hop.x, this.col, t) - 4;
    const { group } = this.critter;
    const lift = Math.sin(t * Math.PI) * 0.55 + (this.fly > 0 ? 1.7 : 0);
    const down = this.fate === 'splash' ? -1 : lane.kind === 'river' && t > 0.5 ? 0.03 : lane.kind === 'pads' && t > 0.5 ? -0.06 : 0;
    group.visible = this.fate !== 'gull' && this.fate !== 'splash' && (this.over || this.safe <= 0 || Math.sin(time * 34) > -0.2);
    group.position.set(x, lift + down, -row);
    group.rotation.y = this.angle;
    group.scale.set(1, this.fate === 'splat' ? 0.16 : 1, 1);
    this.critter.helmet.visible = this.helmet;
    this.critter.pose(t, this.fly > 0, time);
    if (this.magnet > 0) world.bits.halo.put(x, 0.05, -row, { color: '#ff7a6b', s: 1.9 + Math.sin(time * 8) * 0.2, sy: 1 });
    // La gaviota se ve venir cuando está cerca.
    const near = this.row - this.gull;
    if (this.best > 0 && (near < 3.2 || this.fate === 'gull')) world.bits.gull.put(x + Math.sin(time * 2) * 0.5, this.fate === 'gull' ? 1.4 + this.time % 2 : 2.4, -row + clamp(near, 0, 4) * 1.5, { ry: Math.PI, rz: Math.sin(time * 9) * 0.14, s: 1.2 });
    world.flush();
    this.sparks.render();

    const jolt = this.shake.offset();
    const ez = -this.eye.row;
    world.light(this.eye.x, 0, ez - 3);
    const tall = view.height > view.width;
    world.aim(view, 32, [this.eye.x + 2.2 + jolt.x * 0.02, tall ? 13.5 : 12.2, ez + (tall ? 9.2 : 8.6) + jolt.y * 0.02], [this.eye.x, 0, ez - (tall ? 1.9 : 2.2)]);
    for (const rival of this.api.rivals()) {
      const spot = world.project(view, (rival.pos[1] ?? 4) - 4, 0.9, -(rival.pos[0] ?? 0));
      if (spot.ahead) rivalFace(ctx, rival, spot.x, spot.y, 17);
    }
    let y = view.top + 8;
    for (const [left, full, name, color] of [[this.slow, CLOCK + this.api.upgrade('clock') * 1.2, 'Lento', '#5ff08a'], [this.magnet, MAGNET + this.api.upgrade('magnet') * 1.6, 'Imán', '#ff7a6b']] as const) {
      if (left <= 0) continue;
      roundRect(ctx, 14, y, 132, 24, 12, 'rgba(23,24,26,.8)');
      roundRect(ctx, 17, y + 3, Math.max(18, 126 * (left / full)), 18, 9, color);
      text(ctx, name, 80, y + 12.5, 13, BLACK);
      y += 30;
    }
    this.popups.render(ctx);
  }
}

/** Detrás del menú: el animal elegido, esperando para cruzar. */
export class CritterShowcase extends BaseScene {
  readonly world = new Streets();
  private readonly critter: Critter;
  private readonly course: Course;

  constructor(api: SceneApi) {
    super(api);
    this.critter = new Critter(api.skin);
    this.world.scene.add(this.critter.group);
    this.course = new Course(this.rng, 0);
    this.course.grow(24);
  }

  protected step() {}

  protected draw(_: CanvasRenderingContext2D, view: View) {
    const { world, time } = this;
    world.begin();
    for (let row = -8; row < 0; row++) world.bits.ground.put(0, 0, -row, { color: row % 2 ? PAINT[0].a : PAINT[0].b });
    paintLanes(world, this.course.lanes, 0, 20, time, time, (lane, x) => ((((x + lane.speed * time) % LOOP) + LOOP) % LOOP) - 4, () => ({ warn: false, x: null }));
    world.flush();
    const beat = (time * 0.8) % 2.4;
    const hop = beat < 1 ? 1 : Math.min(1, (beat - 1) * 3);
    const { group } = this.critter;
    group.position.set(0, Math.sin(hop * Math.PI) * 0.3, -1);
    group.rotation.y = 0.35 + Math.sin(time * 0.7) * 0.5;
    this.critter.pose(hop, false, time);
    world.light(0, 0, -3);
    if (view.width > view.height) world.aim(view, 34, [-0.4, 2.2, 3.6], [-1, 0.62, -1]);
    else world.aim(view, 34, [0.5, 2.5, 3.3], [0, -0.1, -1]);
  }
}
