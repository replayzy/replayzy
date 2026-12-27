import { BaseScene, clamp, damp, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { PALETTES } from './bag';
import { Cat, HOUSES, MOODS, Street } from './models';
import { EMBLEMS, SIZE, TOOLS, Wall } from './wall';
import type { Piece, Tool, WallEvent } from './wall';

const INK = '#15315f';
const NAMES: Record<Tool, string> = { hammer: 'Martillo', turn: 'Girar', swap: 'Cambiar' };
const cx = (at: number) => (at % SIZE) - (SIZE - 1) / 2;
const cy = (at: number) => (SIZE - 1) / 2 - Math.floor(at / SIZE);

/** Fachada en 3D: las piezas esperan en el andamio y los encargos cambian de casa. */
export class AzulejoScene extends BaseScene {
  readonly sim: Wall;
  readonly world: Street;
  private readonly cat = new Cat();
  private readonly sparks: Sparks;
  private readonly show: boolean;
  private held: { slot: number; x: number; y: number; touch: boolean } | null = null;
  private armed = false;
  private readonly grow = [0, 0, 0];
  private readonly flash = Array.from({ length: SIZE * SIZE }, () => 0);
  private readonly pop = Array.from({ length: SIZE * SIZE }, () => 0);
  private falls: { x: number; y: number; z: number; vx: number; vy: number; tone: number; spin: number }[] = [];
  private walk = { x: -2, goal: -2, turn: 0, joy: 0 };
  private banner = 2.6;
  private stuck = 0;
  private wait = 1;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.sim = new Wall(api.seed, Object.fromEntries(['hammer', 'turn', 'swap', 'emblem', 'coin'].map((id) => [id, api.upgrade(id)])));
    this.world = new Street(api.skin);
    this.sparks = new Sparks(this.world.scene, { max: 260 });
    this.world.scene.add(this.cat.group);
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
    const { api, sparks } = this;
    const { view } = api;
    const pop = (message: string, color: string, size: number, y = 0) => {
      const spot = this.world.project(view, 0, y, 1);
      this.popups.add(spot.x, spot.y, message, color, size);
    };
    const fly = (cells: { at: number; tone: number }[]) => {
      for (const { at, tone } of cells) {
        this.flash[at] = 1;
        this.falls.push({ x: cx(at), y: cy(at), z: 0.6, vx: (this.rng() - 0.5) * 5, vy: 3 + this.rng() * 4, tone, spin: (this.rng() - 0.5) * 9 });
        sparks.burst(cx(at), cy(at), 0.6, { count: 3, color: [...PALETTES[api.skin] ?? PALETTES.lisboa!], speed: 4, size: 0.17, up: 2 });
      }
    };
    if (event.type === 'place') { api.play('tap', 0.7); this.walk.goal = clamp(event.col - 4, -3.2, 2.6); }
    else if (event.type === 'clear') {
      fly(event.cells);
      api.play('coin', 0.9 + event.streak * 0.1);
      this.shake.add(3 + event.lines * 3);
      this.walk.joy = 0.9;
      pop(event.streak > 1 ? `+${event.value} · racha ×${event.streak}` : `+${event.value}`, '#ffffff', 40 + event.lines * 4, 0.6);
      if (event.lines > 1) pop(event.lines > 2 ? `¡${event.lines} líneas! ¡Qué arte!` : '¡Doble!', '#ffe08a', 38, 2);
    } else if (event.type === 'smash') { fly(event.cells); api.play('hit', 0.9); this.shake.add(12); }
    else if (event.type === 'order') {
      api.play('win');
      this.banner = 4.4;
      this.walk.joy = 2.4;
      pop(`¡Encargo listo! +${event.value}`, '#ffe08a', 38, -1.4);
      pop(`Regalo: ${NAMES[event.gift].toLowerCase()}`, '#ffffff', 28, -2.6);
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
    this.sparks.update(dt);
    const { walk } = this;
    this.banner = Math.max(0, this.banner - dt);
    this.stuck = Math.max(0, this.stuck - dt);
    walk.joy = Math.max(0, walk.joy - dt);
    if (Math.abs(walk.goal - walk.x) > 0.1) {
      walk.x += clamp(walk.goal - walk.x, -dt * 2.6, dt * 2.6);
      walk.turn = damp(walk.turn, walk.goal > walk.x ? 0 : Math.PI, 8, dt);
    } else walk.turn = damp(walk.turn, walk.x > 0.6 ? Math.PI : 0, 6, dt);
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

  private put(x: number, y: number, z: number, tone: number, s = 1, rz = 0, sz = 1) {
    this.world.tiles[(tone % 10) - 1]!.put(x, y, z, { s, rz, sz });
    if (tone >= 10) this.world.bits[EMBLEMS[Math.floor(tone / 10) - 1]!].put(x, y, z + (sz - 1) * 0.1, { s: s * 1.02, rz });
  }

  private piece(piece: Piece, x: number, y: number, z: number, s: number, rz = 0) {
    piece.cells.forEach(([px, py], i) => {
      const [dx, dy] = [(px - piece.cols / 2 + 0.5) * s, -(py - piece.rows / 2 + 0.5) * s];
      this.put(x + dx * Math.cos(rz) - dy * Math.sin(rz), y + dx * Math.sin(rz) + dy * Math.cos(rz), z, piece.tone + (i === piece.mark ? (piece.emblem + 1) * 10 : 0), s, rz);
    });
  }

  private street(time: number) {
    const { bits } = this.world;
    const { order } = this.sim;
    const house = HOUSES[(order - 1) % HOUSES.length]!;
    const wide = this.wide;
    // La casa del encargo y sus vecinas.
    bits.block.put(0, -4, -1.4, { sx: 17.4, sy: 25, sz: 1.6, color: house.wall });
    bits.roof.put(0, 9.6, -0.9, { sx: 18.4, sy: 1.7 });
    bits.block.put(0, 8.6, -0.6, { sx: 17.6, sy: 0.5, sz: 0.5, color: house.trim });
    for (const k of [-1, 1]) {
      bits.block.put(k * 8.5, -4, -0.6, { sx: 0.6, sy: 25, sz: 0.4, color: house.trim });
      const near = HOUSES[(order + (k > 0 ? 1 : 3)) % HOUSES.length]!;
      bits.block.put(k * 15.4, -6 + k, -2.4, { sx: 13, sy: 25, sz: 2, color: near.wall });
      bits.roof.put(k * 15.4, 6.7 + k, -2, { sx: 13.6, sy: 1.4 });
      for (const x of [12, 15.4, 18.8]) for (const y of [3.4, -1.6, -6.6]) bits.pane.put(k * x, y + k, -1.3);
      for (const y of [5.6, -8.3]) if (!wide || y < 0) bits.pane.put(k * 6.6, y, -0.5, { s: 0.9 });
      for (const y of [1.45, -3.55]) bits.pot.put(k * 12, y + k - 0.1, -0.85, { s: 0.9 });
    }
    bits.block.put(0, -16, 4, { sx: 70, sy: 4, sz: 14, color: '#d8ccb8' });
    if (!wide) bits.tram.put(((time * 3) % 46) - 23, -14, 3);
    for (let i = 0; i < 4; i++) bits.cloud.put(((i * 13 + time * 0.25) % 48) - 24, 11.5 + (i % 2) * 2.2, -9, { s: 1.1 });
    for (let i = 0; i < 30; i++) {
      const x = i * 0.95 - 13.8;
      bits.flag.put(x, 8.1 - Math.cos(((x % 7) / 7) * 6.28) * 0.22, -0.35, { color: ['#e8404a', '#ffc82e', '#3aa85a', '#3a8ae0', '#ffffff'][i % 5]!, rz: Math.sin(time * 2 + i) * 0.14, sz: 0.2 });
    }
  }

  private scaffold(time: number) {
    const { bits } = this.world;
    const { sim, wide } = this;
    bits.frame.put(0, 0, -0.45);
    if (wide) {
      for (const x of [5.2, 8.2]) bits.pole.put(x, -2, 0.3, { sy: 16 });
      for (let i = 0; i < 3; i++) bits.plank.put(6.7, this.slot(i).y - 1.5, 0, { sx: 3.3 });
    } else bits.plank.put(0, -8.15, 0, { sx: 10 });
    sim.tray.forEach((piece, i) => {
      if (!piece || this.held?.slot === i) return;
      const spot = this.slot(i);
      const s = Math.min(0.72, 2.6 / Math.max(piece.cols, piece.rows)) * this.grow[i]!;
      const room = sim.room(piece);
      this.piece(piece, spot.x, spot.y + (room ? Math.sin(time * 2 + i) * 0.05 : 0), 0.5, s * (room ? 1 : 0.8), room ? 0 : Math.sin(time * 3) * 0.05);
    });
    TOOLS.forEach((tool, i) => {
      const spot = this.tool(i);
      const live = sim.tools[tool] > 0;
      const call = live && this.stuck > 0 ? 1 + Math.sin(time * 12) * 0.08 : 1;
      bits.button.put(spot.x, spot.y, 0, { s: call, color: live ? '#ffffff' : '#8a8a94' });
      const swing = tool === 'hammer' && this.armed ? Math.sin(time * 10) * 0.5 : 0;
      if (tool === 'hammer') bits.hammer.put(spot.x, spot.y + 0.06, 0.45, { s: 0.85, rz: 0.4 + swing });
      else bits[tool].put(spot.x, spot.y, 0.4, { s: 0.95, color: live ? '#ffffff' : '#b8b8c0' });
    });
  }

  private panel() {
    const { bits } = this.world;
    const { sim } = this;
    const target = this.target();
    const lit = target?.ok ? sim.preview(target.piece, target.col, target.row) : new Set<number>();
    sim.grid.forEach((tone, at) => {
      const [x, y] = [cx(at), cy(at)];
      bits.socket.put(x, y, -0.16, { color: (at + Math.floor(at / SIZE)) % 2 ? '#e0d6c0' : '#ece4d2' });
      const lift = lit.has(at) ? 0.18 + Math.sin(this.time * 12) * 0.05 : 0;
      if (tone > 0) this.put(x, y, 0.06 + lift + this.pop[at]! * 1.5, tone, 1 - this.pop[at]! * 0.5, 0);
      if (this.flash[at]! > 0) bits.flash.put(x, y, 0.3, { s: this.flash[at]! });
    });
    if (target?.ok) for (const [px, py] of target.piece.cells) bits.hint.put(target.col + px - 3.5, 3.5 - target.row - py, 0.02, { color: lit.size > 0 ? '#ffc82e' : '#5a9ae8' });
    if (target) this.piece(target.piece, target.x, target.y, 1.1, 1);
    for (const item of this.falls) this.put(item.x, item.y, item.z, item.tone, 0.9, item.spin * this.time);
    // Cartel del encargo, con el gato encima.
    const n = sim.goals.length;
    bits.sign.put(0, 5.35, 0, { sx: 2.5 * n + 0.7 });
    sim.goals.forEach((goal, i) => bits[EMBLEMS[goal.emblem]!].put((i - (n - 1) / 2) * 2.5 - 0.55, 5.35, 0.06, { s: 1.25 }));
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, sim, time, walk } = this;
    const mood = MOODS[(sim.order - 1) % MOODS.length]!;
    world.blend(mood, mood, 0);
    const { group, tail } = this.cat;
    const reach = sim.goals.length * 1.25 - 0.5;
    const moving = Math.abs(walk.goal - walk.x) > 0.1;
    group.position.set(clamp(walk.x, -reach, reach), 6.1 + (walk.joy > 0 ? Math.abs(Math.sin(time * 9)) * 0.6 : moving ? Math.abs(Math.sin(time * 12)) * 0.08 : 0), 0);
    group.rotation.y = walk.turn - Math.sin(walk.turn) * 0.6;
    tail.rotation.z = Math.sin(time * 2.6) * 0.35;
    world.begin();
    this.street(time);
    this.scaffold(time);
    this.panel();
    world.flush();
    this.sparks.render();
    const jolt = this.shake.offset();
    const [jx, jy] = [jolt.x * 0.013, jolt.y * 0.013];
    world.light(0, 0, 0);
    if (this.show) {
      if (this.wide) world.aim(view, 34, [-11, -1.5, 18], [-3.6, 1.3, 0]);
      else world.aim(view, 34, [-5, -2, 25], [0.4, 0.6, 0]);
      return;
    }
    const free = 1 - (view.top + 4) / view.height;
    const [tall, base, middle, across] = this.wide ? [12.9, -4.9, 0.6, 16.4] : [19.2, -11.5, 0, 9.7];
    const span = Math.max(tall / free, across / (view.width / view.height));
    const y = base - (span * free - tall) / 2 + span / 2;
    world.aim(view, 26, [middle + jx, y + jy, span / 2 / Math.tan((13 * Math.PI) / 180)], [middle + jx, y + jy, 0], true);
    this.labels(ctx, view);
    this.popups.render(ctx);
  }

  private labels(ctx: CanvasRenderingContext2D, view: View) {
    const { sim, world } = this;
    const unit = world.project(view, 1, 0, 0).x - world.project(view, 0, 0, 0).x;
    const n = sim.goals.length;
    sim.goals.forEach((goal, i) => {
      const spot = world.project(view, (i - (n - 1) / 2) * 2.5 + 0.55, 5.35, 0.2);
      text(ctx, goal.have >= goal.need ? '✓' : `${goal.have}/${goal.need}`, spot.x, spot.y, unit * 0.66, goal.have >= goal.need ? '#2a9a4a' : INK);
    });
    TOOLS.forEach((tool, i) => {
      const spot = this.tool(i);
      const p = world.project(view, spot.x + 0.75, spot.y + 0.72, 0.4);
      const r = unit * 0.36;
      roundRect(ctx, p.x - r, p.y - r, r * 2, r * 2, r, sim.tools[tool] > 0 ? '#e8404a' : '#7a7a88');
      text(ctx, String(sim.tools[tool]), p.x, p.y + 1, unit * 0.5, '#ffffff');
      const q = world.project(view, spot.x, spot.y - 1.25, 0.4);
      roundRect(ctx, q.x - unit * 1.05, q.y - unit * 0.24, unit * 2.1, unit * 0.5, unit * 0.2, '#fdf8ec');
      text(ctx, NAMES[tool], q.x, q.y + 1, unit * 0.38, INK);
    });
    const message = this.armed ? 'Toca la pared donde quieras golpear' : this.stuck > 0 ? 'No cabe nada: usa una herramienta' : '';
    if (message) this.note(ctx, view, message, 1);
    else if (this.banner > 0 && this.banner < 2.6) this.note(ctx, view, HOUSES[(sim.order - 1) % HOUSES.length]!.name, clamp(Math.min(this.banner * 3, (2.6 - this.banner) * 5), 0, 1), `Encargo ${sim.order}: recoge los dibujos`);
  }

  private note(ctx: CanvasRenderingContext2D, view: View, title: string, k: number, small = '') {
    const w = Math.min(420, view.width - 40);
    const spot = this.world.project(view, 0, 2.6, 0.5);
    const h = small ? 88 : 56;
    ctx.save();
    ctx.translate(spot.x, spot.y);
    ctx.scale(k, k);
    roundRect(ctx, -w / 2, -h / 2, w, h, 8, INK);
    roundRect(ctx, -w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 5, '#fdf8ec');
    text(ctx, title, 0, small ? -12 : 1, Math.min(30, (w - 40) / (title.length * 0.53)), INK);
    if (small) text(ctx, small, 0, 20, 18, '#a8402a');
    ctx.restore();
  }
}
