import { BaseScene, clamp, damp } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Dust, label, noise, Notes } from '@/game-kit/studio';
import { PALETTES } from './bag';
import { HOUSES, Street } from './models';
import { EMBLEMS, SIZE, TOOLS, Wall } from './wall';
import type { Piece, Tool, WallEvent } from './wall';

const [CREAM, GOLD] = ['#f3ecdc', '#d9ad52'];
const TYPE = { family: "'Barlow Condensed'" };
const TITLE = { family: "'Yeseva One'", weight: 400 };
const NAMES: Record<Tool, string> = { hammer: 'Martillo', turn: 'Girar', swap: 'Cambiar' };
/** El horno no da dos blancos iguales. */
const SHADES = ['#ffffff', '#f4f1ea', '#fbf8f2', '#ece9e2', '#f8f4ea', '#f0eeea', '#fffdf8'] as const;
const cx = (at: number) => (at % SIZE) - (SIZE - 1) / 2;
const cy = (at: number) => (SIZE - 1) / 2 - Math.floor(at / SIZE);

/** Fachada en 3D: las piezas esperan en el andamio y los encargos cambian de casa. */
export class AzulejoScene extends BaseScene {
  readonly sim: Wall;
  readonly world: Street;
  private readonly dust: Dust;
  private readonly chips: Dust;
  private readonly notes = new Notes();
  private readonly show: boolean;
  private held: { slot: number; x: number; y: number; touch: boolean } | null = null;
  private armed = false;
  private readonly grow = [0, 0, 0];
  private readonly flash = Array.from({ length: SIZE * SIZE }, () => 0);
  private readonly pop = Array.from({ length: SIZE * SIZE }, () => 0);
  private falls: { x: number; y: number; z: number; vx: number; vy: number; tone: number; spin: number }[] = [];
  private banner = 2.6;
  private stuck = 0;
  private wait = 1;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.sim = new Wall(api.seed, Object.fromEntries(['hammer', 'turn', 'swap', 'emblem', 'coin'].map((id) => [id, api.upgrade(id)])));
    this.world = new Street(api.skin);
    this.dust = new Dust(this.world.scene, 260, 0.6, 1.8);
    this.chips = new Dust(this.world.scene, 260, 16, 0.3);
    if (show) this.dress();
  }

  private get wide() { return this.api.view.width > this.api.view.height; }

  /** En apaisado el andamio va a la derecha; en vertical, debajo. */
  private slot(i: number) { return this.wide ? { x: 6.7, y: 3 - i * 3.1 } : { x: (i - 1) * 3.2, y: -6.5 }; }
  private tool(i: number) { return this.wide ? { x: -6, y: 2.6 - i * 2.7 } : { x: (i - 1) * 2.9, y: -9.5 }; }

  private point(px: number, py: number) {
    const { view } = this.api;
    const [a, b] = [this.world.project(view, 0, 0, 0), this.world.project(view, 1, -1, 0)];
    return { x: (px - a.x) / (b.x - a.x || 1), y: -(py - a.y) / (b.y - a.y || 1) };
  }

  private target() {
    const { held } = this;
    const piece = held && this.sim.tray[held.slot];
    if (!held || !piece) return null;
    const spot = this.point(held.x, held.y);
    // Con el dedo, la pieza flota por encima para que se vea.
    if (held.touch) spot.y += piece.rows / 2 + 1.1;
    const [col, row] = [Math.round(spot.x + SIZE / 2 - piece.cols / 2), Math.round(SIZE / 2 - spot.y - piece.rows / 2)];
    return { piece, ...spot, col, row, ok: this.sim.fits(piece, col, row) };
  }

  protected pointer({ type, x, y, touch }: PointerInput) {
    const { api, sim } = this;
    if (type === 'down') {
      const spot = this.point(x, y);
      if (this.armed) {
        this.armed = false;
        const [col, row] = [Math.floor(spot.x + SIZE / 2), Math.floor(SIZE / 2 - spot.y)];
        if (col >= 0 && row >= 0 && col < SIZE && row < SIZE) {
          sim.use('hammer', row * SIZE + col);
          return;
        }
      }
      const tool = TOOLS.findIndex((_, i) => Math.hypot(this.tool(i).x - spot.x, this.tool(i).y - spot.y) < 1.15);
      if (tool >= 0) {
        this.pick(TOOLS[tool]!);
        return;
      }
      const slot = [0, 1, 2].findIndex((i) => Math.abs(this.slot(i).x - spot.x) < 1.6 && Math.abs(this.slot(i).y - spot.y) < 1.5);
      if (slot >= 0 && sim.tray[slot]) {
        this.held = { slot, x, y, touch };
        api.play('tap');
      }
    } else if (this.held && type !== 'cancel') {
      this.held.x = x;
      this.held.y = y;
      if (type === 'up') this.drop();
    } else this.held = null;
  }

  private pick(tool: Tool) {
    const { api, sim } = this;
    if (sim.tools[tool] < 1) api.play('hit', 1.5);
    else if (tool === 'hammer') {
      this.armed = true;
      api.play('tap');
    } else if (sim.use(tool)) {
      api.play('boost', tool === 'turn' ? 1.3 : 1);
      this.grow.fill(0.3);
    }
  }

  private drop() {
    const target = this.target();
    const { slot } = this.held!;
    this.held = null;
    if (!target) return;
    if (target.ok) this.sim.place(slot, target.col, target.row);
    else {
      this.grow[slot] = 0.6;
      this.api.play('hit', 1.5);
    }
  }

  /** La portada empieza con el paño a medio poner. */
  private dress() {
    for (let i = 0; i < 40; i++) {
      this.wait = 0;
      if (this.sim.grid.filter(Boolean).length < 34) this.autopilot(0);
    }
    this.sim.events.length = 0;
  }

  /** En la portada coloca sola, siempre donde más luce. */
  private autopilot(dt: number) {
    const { sim } = this;
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = 0.9;
    const moves = sim.tray.flatMap((piece, slot) => (piece ? sim.grid.flatMap((_, at) => {
      const [col, row] = [at % SIZE, Math.floor(at / SIZE)];
      return sim.fits(piece, col, row) ? [{ slot, col, row, value: sim.preview(piece, col, row).size * 5 + row + this.rng() }] : [];
    }) : []));
    const best = moves.toSorted((a, b) => b.value - a.value)[0];
    if (best) sim.place(best.slot, best.col, best.row);
    else {
      sim.tools.hammer = 5;
      sim.use('hammer', 9 * Math.floor(1 + this.rng() * 6));
    }
  }

  protected step(dt: number) {
    const { sim } = this;
    if (this.show) this.autopilot(dt);
    this.score = sim.score;
    for (const event of sim.events.splice(0)) this.react(event);
  }

  private react(event: WallEvent) {
    const { api, notes } = this;
    const fly = (cells: { at: number; tone: number }[], hard = false) => {
      for (const { at, tone } of cells) {
        this.flash[at] = 1;
        this.falls.push({ x: cx(at), y: cy(at), z: 0.5, vx: (this.rng() - 0.5) * 3.4, vy: 1 + this.rng() * 2.6, tone, spin: (this.rng() - 0.5) * 5 });
        this.dust.burst(cx(at), cy(at), 0.4, { count: hard ? 4 : 2, color: ['#d8cfc0', '#b9ae9e'], speed: 0.9, size: 0.6, grow: 1.1, life: 0.9, up: 0.5, alpha: 0.28 });
        this.chips.burst(cx(at), cy(at), 0.4, { count: hard ? 7 : 3, color: ['#b9764f', '#e6dfd0', PALETTES[api.skin]?.[1] ?? '#23478a'], speed: 3, size: 0.12, grow: 0, life: 0.8, up: 3, alpha: 1 });
      }
    };
    if (event.type === 'place') {
      api.play('tap', 0.7);
      this.dust.burst(event.col - 3.2, 3 - event.row, 0.3, { count: 5, color: '#cfc5b4', speed: 0.8, size: 0.5, grow: 0.9, life: 0.7, up: 0.2, alpha: 0.2 });
    } else if (event.type === 'clear') {
      fly(event.cells);
      api.play('coin', 0.9 + event.streak * 0.1);
      this.shake.add(1.5 + event.lines * 1.5);
      notes.say(event.streak > 1 ? `+${event.value} · racha ×${event.streak}` : `+${event.value}`, CREAM);
      if (event.lines > 1) notes.say(event.lines > 2 ? `${event.lines} líneas de una vez` : 'Doble línea', GOLD);
    } else if (event.type === 'smash') { fly(event.cells, true); api.play('hit', 0.9); this.shake.add(8); }
    else if (event.type === 'order') {
      api.play('win');
      this.banner = 4.4;
      notes.say(`Encargo terminado: +${event.value}`, GOLD, 1.9);
      notes.say(`Regalo: ${NAMES[event.gift].toLowerCase()}`, CREAM, 1.9);
    } else if (event.type === 'bricks') for (const at of event.cells) this.pop[at] = 1;
    else if (event.type === 'deal') { this.grow.fill(0); api.play('jump', 0.8); }
    else if (event.type === 'stuck') { this.stuck = 3; api.play('hit', 1.2); }
    else this.finale();
  }

  private finale() {
    const { counts, score, order } = this.sim;
    this.end('No cabe ninguna más', {
      delay: 1.4, score, coins: counts.coins, counts: { ...counts, order, best: score }, detail: 'Guarda el martillo para cuando la pared esté casi llena.',
      stats: [{ label: 'Encargos', value: String(counts.orders) }, { label: 'Líneas', value: String(counts.lines) }, { label: 'Mejor racha', value: `×${counts.streak}` }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.dust.update(dt);
    this.chips.update(dt);
    this.notes.update(dt);
    this.banner = Math.max(0, this.banner - dt);
    this.stuck = Math.max(0, this.stuck - dt);
    this.grow.forEach((value, i) => { this.grow[i] = damp(value, 1, 9, dt); });
    this.flash.forEach((value, i) => { if (value > 0) this.flash[i] = Math.max(0, value - dt * 3.4); });
    this.pop.forEach((value, i) => { if (value > 0) this.pop[i] = Math.max(0, value - dt * 2.4); });
    for (const item of this.falls) {
      item.vy -= 24 * dt;
      item.x += item.vx * dt;
      item.y += item.vy * dt;
      item.z += dt * 3;
    }
    this.falls = this.falls.filter((item) => item.y > -16);
  }

  override hud() {
    const { order, streak } = this.sim;
    return [...this.scoreHud(), { label: 'Encargo', value: String(order) }, ...(streak > 1 ? [{ label: 'Racha', value: `×${streak}`, hot: true }] : [])];
  }

  /** Cada azulejo queda un pelo torcido, así que el brillo cambia de uno a otro. */
  private put(x: number, y: number, z: number, tone: number, s = 1, rz = 0, seed = -1, tumble = 0) {
    const tilt = (n: number) => (seed < 0 ? 0 : (noise(seed, n + 0.5) - 0.5));
    const pose = { s, rz: rz + tilt(1) * 0.012, rx: tilt(4) * 0.03 + tumble, ry: tilt(7) * 0.03 + tumble * 0.6, color: seed < 0 ? '#ffffff' : SHADES[seed % SHADES.length]! };
    const figure = EMBLEMS[Math.floor(tone / 10) - 1];
    (figure ? this.world.figures[figure] : this.world.tiles[(tone % 10) - 1]!).put(x, y, z, pose);
  }

  private piece(piece: Piece, x: number, y: number, z: number, s: number, rz = 0) {
    piece.cells.forEach(([px, py], i) => {
      const [dx, dy] = [(px - piece.cols / 2 + 0.5) * s, -(py - piece.rows / 2 + 0.5) * s];
      this.put(x + dx * Math.cos(rz) - dy * Math.sin(rz), y + dx * Math.sin(rz) + dy * Math.cos(rz), z, piece.tone + (i === piece.mark ? (piece.emblem + 1) * 10 : 0), s, rz);
    });
  }

  private street() {
    const { bits } = this.world;
    const house = HOUSES[(this.sim.order - 1) % HOUSES.length]!;
    bits.wall.put(0, 0, -0.3, { color: house.wall });
    bits.bed.put(0, 0, 0);
    for (const k of [-1, 1]) {
      for (const y of [4.4, -5.6]) bits.window.put(k * 13.2, y, -0.2, { color: house.trim });
      bits.pipe.put(k * 9.7, 0, -0.02);
    }
  }

  private scaffold() {
    const { bits, signs } = this.world;
    const { sim, wide } = this;
    if (wide) {
      for (const x of [5.25, 8.15]) {
        bits.pole.put(x, -2, 0.3, { sy: 26 });
        for (let i = 0; i < 3; i++) bits.joint.put(x, this.slot(i).y - 1.62, 0.3);
      }
      for (let i = 0; i < 3; i++) bits.plank.put(6.7, this.slot(i).y - 1.5, 0.42, { sx: 3.4 });
    } else {
      bits.plank.put(0, -8.15, 0.42, { sx: 11 });
      for (const x of [-4.7, 4.7]) { bits.pole.put(x, -14.2, 0.3, { sy: 12 }); bits.joint.put(x, -8.32, 0.3); }
    }
    sim.tray.forEach((piece, i) => {
      if (!piece || this.held?.slot === i) return;
      const spot = this.slot(i);
      const s = Math.min(0.72, 2.6 / Math.max(piece.cols, piece.rows)) * this.grow[i]!;
      const room = sim.room(piece);
      // Las piezas descansan sobre el tablón, apoyadas en la pared.
      this.piece(piece, spot.x, spot.y - (wide ? 1.42 : 1.57) + (piece.rows * s) / 2, 0.45, s * (room ? 1 : 0.86));
    });
    if (!this.show) TOOLS.forEach((tool, i) => {
      const spot = this.tool(i);
      const live = sim.tools[tool] > 0;
      const call = (live && this.stuck > 0) || (tool === 'hammer' && this.armed) ? 1.04 + Math.sin(this.time * 8) * 0.03 : 1;
      signs[tool].put(spot.x, spot.y, -0.2, { s: call, color: tool === 'hammer' && this.armed ? '#ffdf9a' : live ? '#ffffff' : '#77746e' });
    });
  }

  private panel() {
    const { bits, figures } = this.world;
    const { sim } = this;
    const target = this.target();
    const lit = target?.ok ? sim.preview(target.piece, target.col, target.row) : new Set<number>();
    sim.grid.forEach((tone, at) => {
      const [x, y] = [cx(at), cy(at)];
      const lift = lit.has(at) ? 0.12 + Math.sin(this.time * 9) * 0.03 : 0;
      if (tone > 0) this.put(x, y, 0.02 + lift + this.pop[at]! * 1.5, tone, 1 - this.pop[at]! * 0.4, 0, at);
      if (this.flash[at]! > 0) bits.flash.put(x, y, 0.24, { s: this.flash[at]!, color: '#fff3da' });
    });
    if (target?.ok) for (const [px, py] of target.piece.cells) bits.hint.put(target.col + px - 3.5, 3.5 - target.row - py, 0, { color: lit.size > 0 ? '#e8b64a' : '#8fb4e6' });
    if (target) this.piece(target.piece, target.x, target.y, 1.1, 1);
    for (const item of this.falls) this.put(item.x, item.y, item.z, item.tone, 0.96, item.spin * (item.z - 0.5) * 0.5, -1, item.spin * (item.z - 0.5) * 0.3);
    // Losa del encargo, con una muestra de cada figura.
    const n = sim.goals.length;
    bits.plaque.put(0, 5.62, -0.14, { sx: 2.6 * n + 0.5 });
    sim.goals.forEach((goal, i) => figures[EMBLEMS[goal.emblem]!].put((i - (n - 1) / 2) * 2.6 - 0.58, 5.62, 0.02, { s: 1.02 }));
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, sim, time } = this;
    world.hour(sim.order, time);
    world.begin();
    this.street();
    this.scaffold();
    this.panel();
    world.flush();
    this.dust.render();
    this.chips.render();
    const jolt = this.shake.offset();
    const [jx, jy] = [jolt.x * 0.009, jolt.y * 0.009];
    world.light(0, 0, 0);
    if (this.show) {
      if (this.wide) world.aim(view, 34, [-9.4, -4.4, 13.5], [-2.6, 0.1, 0]);
      else world.aim(view, 34, [-6, -4, 21], [0.4, 0.2, 0]);
      return;
    }
    const free = 1 - (view.top + 4) / view.height;
    const [tall, base, middle, across] = this.wide ? [12.4, -5.3, 0.6, 16.4] : [19.2, -11.5, 0, 9.9];
    const span = Math.max(tall / free, across / (view.width / view.height));
    const y = base - (span * free - tall) / 2 + span / 2;
    world.aim(view, 26, [middle + jx, y + jy, span / 2 / Math.tan((13 * Math.PI) / 180)], [middle + jx, y + jy, 0], true);
    this.labels(ctx, view);
  }

  private labels(ctx: CanvasRenderingContext2D, view: View) {
    const { sim, world } = this;
    const unit = world.project(view, 1, 0, 0).x - world.project(view, 0, 0, 0).x;
    const n = sim.goals.length;
    sim.goals.forEach((goal, i) => {
      const spot = world.project(view, (i - (n - 1) / 2) * 2.6 + 0.62, 5.62, 0.05);
      const done = goal.have >= goal.need;
      label(ctx, done ? 'Hecho' : `${goal.have}/${goal.need}`, spot.x, spot.y, unit * (done ? 0.44 : 0.6), done ? '#2c5a3a' : '#26221d', TYPE);
    });
    ctx.save();
    ctx.shadowColor = 'rgb(0 0 0 / .7)';
    ctx.shadowBlur = unit * 0.14;
    TOOLS.forEach((tool, i) => {
      const spot = this.tool(i);
      const q = world.project(view, spot.x, spot.y - 1.13, 0);
      label(ctx, `${NAMES[tool]} · ${sim.tools[tool]}`, q.x, q.y, Math.max(13, unit * 0.42), sim.tools[tool] > 0 ? CREAM : 'rgb(243 236 220 / .6)', TYPE);
    });
    ctx.restore();
    const at = world.project(view, 0, 2.2, 0.5);
    const size = clamp(view.width * 0.05, 24, 38);
    this.notes.render(ctx, at.x, at.y, size, TITLE);
    const message = this.armed ? 'Toca la pared donde quieras golpear' : this.stuck > 0 ? 'No cabe nada: usa una herramienta' : '';
    if (message) this.note(ctx, view, message, 1);
    else if (this.banner > 0 && this.banner < 2.6) this.note(ctx, view, HOUSES[(sim.order - 1) % HOUSES.length]!.name, clamp(Math.min(this.banner * 3, (2.6 - this.banner) * 5), 0, 1), `Encargo ${sim.order}: recoge los dibujos`);
  }

  private note(ctx: CanvasRenderingContext2D, view: View, title: string, alpha: number, small = '') {
    const spot = this.world.project(view, 0, 0.2, 0.5);
    const across = this.world.project(view, 4.6, 0, 0.5).x - this.world.project(view, -4.6, 0, 0.5).x;
    const size = Math.min(34, across / 15);
    const h = small ? size * 3.1 : size * 2.2;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgb(18 24 36 / .88)';
    ctx.fillRect(spot.x - across / 2, spot.y - h / 2, across, h);
    label(ctx, title, spot.x, spot.y - (small ? size * 0.45 : 0), size, CREAM, small ? TITLE : TYPE);
    if (small) label(ctx, small, spot.x, spot.y + size * 0.72, size * 0.68, GOLD, TYPE);
    ctx.restore();
  }
}
