import { BaseScene, circle, clamp, damp, line } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Dust, label } from '@/game-kit/studio';
import { BAG } from './bag';
import { HALLS, LEVELS } from './levels';
import { Hall, HALL, Lantern, MOODS, mote } from './models';
import { BLUE, DX, DY, flipMirror, GREEN, isSolved, parse, RED, solve, trace } from './optics';
import type { Board, Light, Trace } from './optics';

const [INK, CREAM, GOLD] = ['#16151a', '#f2ead9', '#d8b066'];
const TYPE = { family: "'Josefin Sans'", weight: 600 };
const LIGHTS: Record<Light, string> = { 1: '#ff3346', 2: '#2ee07e', 3: '#ffd23a', 4: '#2f7dff', 5: '#f45cf0', 6: '#35dcff', 7: '#ffffff' };
const colorOf = (light: Light) => LIGHTS[light] ?? '#6b7290';
const GATES = ['#ff9238', '#4fe6b6'];
const mixed = (light: Light) => (light & (light - 1)) !== 0;

/** Lumi gira espejos para llevar cada color a su cristal. */
export class PrismaliaScene extends BaseScene {
  readonly level;
  readonly world = new Hall();
  board: Board;
  private readonly start: Board;
  private light: Trace;
  /** Ángulo dibujado de cada espejo: persigue al real. */
  private readonly angles: number[];
  private readonly sparks: Dust;
  private readonly hero: Lantern;
  private readonly show: boolean;
  /** Dónde vuela Lumi: va al espejo que se acaba de girar. */
  private readonly fly: { x: number; z: number };
  private goal: { x: number; z: number };
  private moves = 0;
  private hints: number;
  private asked = 0;
  private cursor: number | null = null;
  private advice = -1;
  private solved = 0;
  private wait = 1;
  private plan: number[] = [];
  private note = { text: '', t: 0 };

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.level = (show ? LEVELS[17] : LEVELS.find((item) => item.id === api.level)) ?? LEVELS[0]!;
    this.start = parse(this.level.rows);
    this.board = this.start;
    this.light = trace(this.board);
    this.angles = this.board.cells.map((cell) => this.angle(cell));
    this.sparks = new Dust(this.world.scene, 320, 5, 1.2, true);
    const skin = BAG.skins.find(({ id }) => id === api.skin) ?? BAG.skins[0]!;
    this.hero = new Lantern(skin.id, skin.colors[0]);
    this.world.scene.add(this.hero.group, this.hero.spark);
    this.hints = 1 + api.upgrade('hint');
    this.goal = this.home;
    this.fly = { ...this.goal };
    if (show) this.plan = solve(this.board) ?? [];
  }

  private get tall() { return this.api.view.height > this.api.view.width; }
  private get zone() { return Math.floor(LEVELS.indexOf(this.level) / 8); }
  private get home() { return this.tall ? { x: 0, z: -this.start.size / 2 - 1.1 } : { x: -this.start.size / 2 - 1.35, z: 0.4 }; }
  private angle(cell: Board['cells'][number]) { return cell.kind === 'mirror' && cell.flip ? -Math.PI / 4 : Math.PI / 4; }
  private spot(index: number) { return { x: (index % this.board.size) - (this.board.size - 1) / 2, z: Math.floor(index / this.board.size) - (this.board.size - 1) / 2 }; }

  private tool(i: number) {
    const { width, height, bottom } = this.api.view;
    return this.tall ? { x: width / 2 + (i ? 52 : -52), y: height - bottom - 58 } : { x: width - 52, y: height / 2 + (i ? 58 : -28) };
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type !== 'down' || this.show || this.solved) return;
    this.cursor = null;
    for (const i of [0, 1]) if (Math.hypot(x - this.tool(i).x, y - this.tool(i).y) < 36) {
      this.press(i);
      return;
    }
    // El espejo sobresale del suelo: se toca a media altura.
    const at = this.world.floorAt(this.api.view, x, y, 0.35);
    if (!at) return;
    const { size } = this.board;
    const [col, row] = [Math.round(at.x + (size - 1) / 2), Math.round(at.z + (size - 1) / 2)];
    if (col >= 0 && row >= 0 && col < size && row < size) this.flip(row * size + col);
  }

  protected action(action: string, down: boolean) {
    if (!down || this.solved) return;
    if (action === 'reset' || action === 'hint') {
      this.press(action === 'hint' ? 1 : 0);
      return;
    }
    const { size, cells } = this.board;
    const at = this.cursor ?? cells.findIndex((cell) => cell.kind === 'mirror');
    const way = ({ up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] } as Record<string, [number, number]>)[action];
    if (way) this.cursor = this.cursor === null ? at : ((Math.floor(at / size) + way[1] + size) % size) * size + ((at % size) + way[0] + size) % size;
    else this.flip(this.cursor = at);
  }

  private press(tool: number) {
    const { api } = this;
    if (tool === 0) {
      if (this.moves === 0) return;
      this.board = this.start;
      this.light = trace(this.board);
      this.moves = 0;
      this.advice = -1;
      api.play('tap', 0.5);
      return;
    }
    if (this.hints < 1) {
      this.note = { text: 'Lumi ya no tiene más pistas', t: 2 };
      return;
    }
    const next = solve(this.board)?.[0];
    if (next === undefined || this.advice >= 0) return;
    this.hints -= 1;
    this.asked += 1;
    this.advice = next;
    this.goal = this.spot(next);
    this.note = { text: 'Gira ese espejo', t: 2.5 };
    api.play('boost');
  }

  private count(board = this.board, light = this.light) { return board.cells.filter((cell, i) => cell.kind === 'target' && light.received.get(i) === cell.need).length; }

  private flip(index: number) {
    if (this.solved || this.board.cells[index]?.kind !== 'mirror') return;
    const { api } = this;
    const before = this.light;
    const had = this.count();
    this.board = flipMirror(this.board, index);
    this.light = trace(this.board);
    this.moves += 1;
    this.advice = -1;
    this.goal = this.spot(index);
    const lit = this.count();
    api.play(lit > had ? 'catch' : 'tap', 1 + lit * 0.12);
    this.sparks.burst(this.goal.x, 0.5, this.goal.z, { count: 6, color: '#ffd9a0', speed: 0.8, size: 0.09, grow: 0, life: 0.6, up: 1.2, alpha: 0.8 });
    this.board.cells.forEach((cell, i) => {
      if (cell.kind !== 'target' || this.light.received.get(i) !== cell.need || before.received.get(i) === cell.need) return;
      const { x, z } = this.spot(i);
      this.sparks.burst(x, 0.9, z, { count: 16, color: [colorOf(cell.need), '#ffffff'], speed: 1.5, size: 0.1, grow: 0, life: 0.9, up: 2.6, alpha: 0.9 });
    });
    if (isSolved(this.board, this.light)) this.finale();
  }

  private finale() {
    const { api, level, moves, board } = this;
    this.solved = 0.001;
    this.goal = this.home;
    api.play('win');
    board.cells.forEach((cell, i) => {
      if (cell.kind !== 'target') return;
      const { x, z } = this.spot(i);
      this.sparks.burst(x, 1, z, { count: 30, color: [colorOf(cell.need), '#ffe2b0', '#ffffff'], speed: 2.2, size: 0.11, grow: 0, life: 1.4, up: 4, alpha: 0.9 });
    });
    if (this.show) return;
    const extra = moves - level.par - api.upgrade('slack');
    const stars = extra <= 0 ? 3 : extra <= 4 ? 2 : 1;
    const targets = board.cells.flatMap((cell) => (cell.kind === 'target' ? [cell.need] : []));
    this.end(level.id === String(LEVELS.length) ? 'Todas las vidrieras, resueltas' : 'Todo iluminado', {
      delay: 2, outcome: 'won', stars, stats: [{ label: 'Giros', value: String(moves) }, { label: 'Mínimo', value: String(level.par) }],
      coins: 5 + stars * 4 + Math.floor(Number(level.id) / 3) + api.upgrade('coin') * 4,
      counts: { wins: 1, lit: targets.length, mixes: targets.filter(mixed).length, clean: Number(moves <= level.par), alone: Number(this.asked === 0), hall: Number(level.id) },
    });
  }

  protected step(dt: number) {
    if (!this.show) return;
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = 1.1;
    if (this.solved) {
      this.solved = 0;
      this.board = this.start;
      this.light = trace(this.board);
      this.plan = solve(this.board) ?? [];
    } else if (this.plan.length > 0) this.flip(this.plan.shift()!);
    if (this.solved) this.wait = 3.5;
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    this.note.t -= dt;
    if (this.solved) this.solved += dt;
    this.board.cells.forEach((cell, i) => { this.angles[i] = damp(this.angles[i]!, this.angle(cell), 16, dt); });
    this.fly.x = damp(this.fly.x, this.goal.x, 5, dt);
    this.fly.z = damp(this.fly.z, this.goal.z, 5, dt);
  }

  override hud() {
    const { level, moves, board } = this;
    const targets = board.cells.filter((cell) => cell.kind === 'target').length;
    return [{ label: HALLS[this.zone]!, value: `N.º ${level.id}` }, { label: 'Giros', value: `${moves}/${level.par}`, hot: moves > level.par + this.api.upgrade('slack') }, { label: 'Cristales', value: `${this.count()}/${targets}` }];
  }

  private hall(time: number) {
    const { bits } = this.world;
    const look = HALL[this.zone]!;
    const h = this.board.size / 2;
    bits.base.put(0, -0.75, 0);
    bits.table.put(0, -0.45, 0, { sx: h * 2 + 0.94, sz: h * 2 + 0.94, color: look.rim });
    bits.inlay.put(0, -0.175, 0, { sx: h * 2 + 0.34, sz: h * 2 + 0.34 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      bits.post.put(a * (h + 0.3), -0.15, b * (h + 0.3), { s: 0.62 });
      bits.claw.put(a * (h - 0.2), -0.75, b * (h + 0.4));
    }
    // Minerales de la sala, alrededor de la mesa.
    for (let i = 0; i < 34; i++) {
      const angle = i * 2.4;
      const far = h + 1.7 + (i % 6) * 0.8;
      const [x, z] = [Math.sin(angle) * far * 1.25, Math.cos(angle) * far];
      if (Math.abs(x) < h + 1 && Math.abs(z) < h + 1) continue;
      // Hueco para el farol.
      if (Math.hypot(x - this.home.x, z - this.home.z) < 1.2) continue;
      bits.shard.put(x, -0.75, z, { s: (z > h ? 0.6 : 0.85) + (i % 4) * 0.22, ry: i * 1.7, color: look.deco });
    }
    for (let i = 0; i < 16; i++) {
      const at = mote(i, time, h + 2);
      bits.dot.put(at.x, at.y, at.z, { color: '#8a7a62', s: 0.14 + (i % 3) * 0.05 });
    }
  }

  private pieces(time: number) {
    const { bits } = this.world;
    const { board, light } = this;
    const look = HALL[this.zone]!;
    const lamps: { x: number; z: number; color: string }[] = [];
    board.cells.forEach((cell, i) => {
      const { x, z } = this.spot(i);
      const wave = this.solved ? Math.max(0, Math.sin(clamp(this.solved * 7 - Math.hypot(x, z) * 1.1, 0, Math.PI))) * 0.08 : 0;
      bits.tile.put(x, wave, z, { color: look.tile[(i + Math.floor(i / board.size) * (1 - (board.size % 2))) % 2] });
      if (cell.kind === 'mirror') {
        bits[cell.split ? 'split' : 'mirror'].put(x, wave, z, { ry: this.angles[i] });
        if (i === this.advice) {
          bits.ring.put(x, 0.03, z, { color: '#ffd27a', s: 1 + Math.sin(time * 5) * 0.04 });
          bits.glow.put(x, 0.4, z, { color: '#a87838', s: 0.9 });
        }
      } else if (cell.kind === 'source') {
        bits.lamp.put(x, wave, z, { ry: Math.atan2(DX[cell.dir], DY[cell.dir]) });
        bits.bulb.put(x, wave, z, { ry: Math.atan2(DX[cell.dir], DY[cell.dir]), color: colorOf(cell.light) });
      } else if (cell.kind === 'filter') {
        bits.cage.put(x, wave, z);
        bits.glass.put(x, wave, z, { color: colorOf(cell.tint) });
      } else if (cell.kind === 'gate') {
        bits.gate.put(x, wave, z);
        bits.swirl.put(x, wave, z, { ry: time * 0.9, color: GATES[cell.pair] });
        bits.glow.put(x, 0.12 + wave, z, { s: 0.5, color: GATES[cell.pair] });
      } else if (cell.kind === 'target') {
        const got = light.received.get(i) ?? 0;
        const lit = got === cell.need;
        const color = colorOf(cell.need);
        bits.stand.put(x, wave, z);
        bits[lit ? 'shine' : 'gem'].put(x, wave, z, { ry: lit ? time * 0.4 : 0.3, color: lit ? color : this.dim(cell.need), s: 1.12 });
        if (lit) {
          bits.glow.put(x, 0.6, z, { s: 1 + Math.sin(time * 2 + i) * 0.04, color });
          lamps.push({ x, z, color });
        }
        // Un punto por cada color que pide: se entiende también sin distinguirlos.
        const parts = [RED, GREEN, BLUE].filter((part) => cell.need & part);
        parts.forEach((part, k) => {
          const at = [x + (k - (parts.length - 1) / 2) * 0.21, 0.06 + wave, z + 0.41] as const;
          bits.dotRim.put(...at);
          bits.dot.put(...at, { color: got & part ? '#ffffff' : colorOf(part), s: got & part ? 1.15 : 0.95 });
        });
      }
    });
    this.world.shineOn(lamps, 1 + Math.sin(time * 2) * 0.05);
  }

  private dim(light: Light) { return `#${[RED, GREEN, BLUE].map((part) => (light & part ? 'a8' : '2c')).join('')}`; }

  private beams(time: number) {
    const { bits } = this.world;
    const { size, cells } = this.board;
    const pulse = 1 + Math.sin(time * 4) * 0.05;
    // Dos rayos por el mismo tramo se ven como uno, con la mezcla de sus colores.
    const paths = new Map<string, Trace['beams'][number]>();
    for (const beam of this.light.beams) {
      const { x, y, dir, exits } = beam;
      const [ax, ay] = exits ? [x, y] : [Math.min(x, x + DX[dir]), Math.min(y, y + DY[dir])];
      const key = `${ax} ${ay} ${exits ? dir + 10 : dir % 2}`;
      const known = paths.get(key);
      paths.set(key, known ? { ...known, light: known.light | beam.light } : beam);
    }
    for (const { x, y, dir, light, exits } of paths.values()) {
      const { x: px, z: pz } = this.spot(y * size + x);
      const reach = exits ? 0.48 : 1;
      const from = cells[y * size + x]!.kind === 'source' ? 0.36 : 0;
      const middle = (from + reach) / 2;
      const [bx, bz] = [px + DX[dir] * middle, pz + DY[dir] * middle];
      const ry = dir % 2 ? 1.571 : 0;
      const color = colorOf(light);
      bits.beam.put(bx, 0.45, bz, { ry, sz: reach - from + 0.01, color });
      bits.aura.put(bx, 0.45, bz, { ry, sz: reach - from, sx: pulse, color });
      bits.wash.put(bx, 0.012, bz, { ry, sz: reach - from, color });
      if (exits) bits.glow.put(px + DX[dir] * reach, 0.45, pz + DY[dir] * reach, { color, s: 0.26 });
    }
    if (this.cursor !== null) {
      const { x, z } = this.spot(this.cursor);
      bits.ring.put(x, 0.05, z, { color: '#ffffff' });
    }
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, time, tall, api } = this;
    const mood = MOODS[this.zone]!;
    world.blend(mood, mood, 0);
    world.begin();
    this.hall(time);
    this.pieces(time);
    this.beams(time);
    world.flush();
    const { group, spark } = this.hero;
    const { home } = this;
    group.position.set(home.x, -0.75, home.z);
    group.scale.setScalar(tall ? 1.05 : 1.35);
    spark.position.set(this.fly.x + Math.sin(time * 1.7) * 0.16, 1.15 + Math.sin(time * 2.3) * 0.12, this.fly.z + Math.cos(time * 1.3) * 0.16);
    this.hero.burn(time);
    this.sparks.render();
    world.light(0, 0, 0);
    const jolt = this.shake.offset();
    const [jx, jy] = [jolt.x * 0.01, jolt.y * 0.01];
    if (this.show) {
      world.depth();
      if (tall) world.aim(view, 34, [1, 12, 9.5], [0, 0, -0.3], true);
      else world.aim(view, 32, [-3.6, 6.4, 8.2], [-1.7, 0, 0.2], true);
      return;
    }
    const h = this.board.size / 2 + 0.4;
    const free = { top: view.top + (api.party ? 42 : 10), low: view.height - view.bottom - (tall ? 112 : 12) };
    const points: [number, number, number][] = [[-h, 0, h], [h, 0, h], [-h, tall ? 0 : 0.8, -h], [h, tall ? 0 : 0.8, -h], ...(tall ? [[0, 1.3, -h - 1.2] as [number, number, number]] : [[-h - 1.9, 0, 0], [h + 1.2, 0, 0]] as [number, number, number][])];
    world.depth();
    world.frame(view, 28, free, points, (d, s) => [[jx + (tall ? 0 : -0.35), d * 0.82 + jy, d * 0.57 + s], [jx + (tall ? 0 : -0.35), jy, s]]);
    this.overlay(ctx, view);
  }

  private overlay(ctx: CanvasRenderingContext2D, view: View) {
    const { time, world, board } = this;
    // Un color de más: aspa roja sobre el cristal.
    board.cells.forEach((cell, i) => {
      const got = this.light.received.get(i) ?? 0;
      if (cell.kind !== 'target' || (got & ~cell.need) === 0) return;
      const { x, z } = this.spot(i);
      const at = world.project(view, x, 1.25, z);
      circle(ctx, at.x, at.y, 11, INK);
      circle(ctx, at.x, at.y, 9.5, '#c8372e');
      line(ctx, [[at.x - 3.5, at.y - 3.5], [at.x + 3.5, at.y + 3.5]], CREAM, 2);
      line(ctx, [[at.x + 3.5, at.y - 3.5], [at.x - 3.5, at.y + 3.5]], CREAM, 2);
    });
    if (!this.solved) for (const i of [0, 1]) {
      const { x, y } = this.tool(i);
      const live = i ? this.hints > 0 : this.moves > 0;
      ctx.save();
      ctx.globalAlpha = live ? 1 : 0.5;
      circle(ctx, x, y, 28, 'rgb(22 21 26 / .72)');
      ctx.beginPath();
      ctx.arc(x, y, 28, 0, Math.PI * 2);
      ctx.lineWidth = 1.25;
      ctx.strokeStyle = 'rgb(242 234 217 / .7)';
      ctx.stroke();
      if (i) label(ctx, String(this.hints), x, y + 1.5, 23, GOLD, TYPE);
      else {
        ctx.beginPath();
        ctx.arc(x, y, 9.5, -Math.PI * 0.3, Math.PI * 1.35);
        ctx.lineWidth = 2;
        ctx.strokeStyle = CREAM;
        ctx.stroke();
        line(ctx, [[x - 11, y - 12], [x - 4.5, y - 8.5], [x - 8, y - 2]], CREAM, 2);
      }
      ctx.shadowColor = '#000';
      ctx.shadowBlur = 6;
      label(ctx, i ? 'Pista' : 'Repetir', x, y + 42, 14, CREAM, TYPE);
      ctx.restore();
    }
    const tips: Record<string, string> = { 1: 'Toca el espejo para girarlo', 9: 'Dos luces juntas hacen un color nuevo', 17: 'El espejo de barrotes parte la luz en dos', 25: 'El vidrio solo deja pasar su color', 33: 'La luz sale por el otro portal' };
    const intro = tips[this.level.id];
    const message = this.note.t > 0 ? this.note.text : intro && time < 6 ? intro : '';
    if (!message) return;
    ctx.save();
    ctx.globalAlpha = clamp((this.note.t > 0 ? this.note.t : 6 - time) * 4, 0, 1);
    ctx.shadowColor = 'rgb(0 0 0 / .9)';
    ctx.shadowBlur = 10;
    label(ctx, message, view.width / 2, view.top + (this.api.party ? 58 : 20), Math.min(20, (view.width - 24) / (message.length * 0.47)), CREAM, TYPE);
    ctx.restore();
  }
}
