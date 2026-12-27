import { BaseScene, circle, clamp, damp, line, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { BAG } from './bag';
import { HALLS, LEVELS } from './levels';
import { Firefly, GOLD, Hall, HALL, MOODS } from './models';
import { BLUE, DX, DY, flipMirror, GREEN, isSolved, parse, RED, solve, trace } from './optics';
import type { Board, Light, Trace } from './optics';

const INK = '#241838';
const CREAM = '#fff8e8';
const LIGHTS: Record<Light, string> = { 1: '#ff3a5a', 2: '#2ee68a', 3: '#ffe04a', 4: '#3a8aff', 5: '#ff6af0', 6: '#3ae4ff', 7: '#ffffff' };
const colorOf = (light: Light) => LIGHTS[light] ?? '#6b7290';
const GATES = ['#ff9a3a', '#5af0c0'];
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
  private readonly sparks: Sparks;
  private readonly hero: Firefly;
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
    this.sparks = new Sparks(this.world.scene, { max: 320 });
    const skin = BAG.skins.find(({ id }) => id === api.skin) ?? BAG.skins[0]!;
    this.hero = new Firefly(skin.id, ...skin.colors);
    this.world.scene.add(this.hero.group);
    this.hints = 1 + api.upgrade('hint');
    this.goal = this.home;
    this.fly = { ...this.goal };
    if (show) this.plan = solve(this.board) ?? [];
  }

  private get tall() { return this.api.view.height > this.api.view.width; }
  private get zone() { return Math.floor(LEVELS.indexOf(this.level) / 8); }
  private get home() { return this.tall ? { x: 0, z: -this.start.size / 2 - 1.5 } : { x: -this.start.size / 2 - 1.5, z: 0.4 }; }
  private angle(cell: Board['cells'][number]) { return cell.kind === 'mirror' && cell.flip ? -Math.PI / 4 : Math.PI / 4; }
  private spot(index: number) { return { x: (index % this.board.size) - (this.board.size - 1) / 2, z: Math.floor(index / this.board.size) - (this.board.size - 1) / 2 }; }

  private tool(i: number) {
    const { width, height, bottom } = this.api.view;
    return this.tall ? { x: width / 2 + (i ? 52 : -52), y: height - bottom - 42 } : { x: width - 52, y: height / 2 + (i ? 58 : -28) };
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
    this.sparks.burst(this.goal.x, 0.5, this.goal.z, { count: 7, color: [GOLD, '#ffffff'], speed: 2.5, size: 0.1, up: 2 });
    this.board.cells.forEach((cell, i) => {
      if (cell.kind !== 'target' || this.light.received.get(i) !== cell.need || before.received.get(i) === cell.need) return;
      const { x, z } = this.spot(i);
      this.sparks.burst(x, 0.9, z, { count: 20, color: [colorOf(cell.need), '#ffffff'], speed: 4, size: 0.13, up: 4 });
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
      this.sparks.burst(x, 1, z, { count: 34, color: [colorOf(cell.need), GOLD, '#ffffff'], speed: 6, size: 0.16, up: 7 });
    });
    if (this.show) return;
    const extra = moves - level.par - api.upgrade('slack');
    const stars = extra <= 0 ? 3 : extra <= 4 ? 2 : 1;
    const targets = board.cells.flatMap((cell) => (cell.kind === 'target' ? [cell.need] : []));
    this.end(level.id === String(LEVELS.length) ? '¡Dominas la luz!' : '¡Todo iluminado!', {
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
    bits.slab.put(0, -1.1, 0, { sx: 70, sy: 1, sz: 70, color: look.ground });
    bits.slab.put(0, -0.42, 0, { sx: h * 2 + 0.9, sy: 0.5, sz: h * 2 + 0.9, color: GOLD });
    bits.slab.put(0, -0.36, 0, { sx: h * 2 + 0.6, sy: 0.5, sz: h * 2 + 0.6, color: look.rim });
    bits.slab.put(0, -0.32, 0, { sx: h * 2 + 0.1, sy: 0.5, sz: h * 2 + 0.1, color: '#1a1028' });
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) bits.pillar.put(a * (h + 1.1), -0.6, b * (h + 1.1) - (b > 0 ? 0.2 : 0), { s: b > 0 ? 0.5 : 0.95, color: look.rim });
    for (let i = 0; i < 26; i++) {
      const angle = i * 2.4;
      const far = h + 2.6 + (i % 6) * 0.95;
      const [x, z] = [Math.sin(angle) * far * 1.15, Math.cos(angle) * far];
      if (Math.abs(x) < h + 1.6 && Math.abs(z) < h + 1.6) continue;
      if (z > h) bits.spire.put(x, -0.6, z, { s: 0.55, ry: i, color: look.deco });
      else bits.spire.put(x, -0.6, z, { s: 0.8 + (i % 4) * 0.3, ry: i, color: look.deco });
    }
    for (let i = 0; i < 44; i++) bits.star.put(Math.sin(i * 5.1) * (h + 6), 0.4 + ((i * 0.37 + time * 0.12) % 3), Math.cos(i * 3.7) * (h + 5) - 1, { color: i % 3 ? look.deco : '#fff4c0', s: 0.6 + Math.sin(time * 2 + i) * 0.4 });
  }

  private pieces(time: number) {
    const { bits } = this.world;
    const { board, light } = this;
    const look = HALL[this.zone]!;
    board.cells.forEach((cell, i) => {
      const { x, z } = this.spot(i);
      const wave = this.solved ? Math.max(0, Math.sin(clamp(this.solved * 7 - Math.hypot(x, z) * 1.1, 0, Math.PI))) * 0.25 : 0;
      bits.tile.put(x, wave, z, { color: look.tile[(i + Math.floor(i / board.size) * (1 - (board.size % 2))) % 2] });
      if (cell.kind === 'mirror') {
        bits.spot.put(x, wave, z, { color: i === this.advice ? '#fff4b0' : '#8a68c0' });
        bits[cell.split ? 'split' : 'mirror'].put(x, 0.06 + wave, z, { ry: this.angles[i], s: 1 });
        if (i === this.advice) bits.glow.put(x, 0.4, z, { color: '#ffe066', s: 0.8 + Math.sin(time * 6) * 0.1 });
      } else if (cell.kind === 'source') {
        bits.lamp.put(x, wave, z, { ry: Math.atan2(DX[cell.dir], DY[cell.dir]) });
        bits.bulb.put(x, wave, z, { ry: Math.atan2(DX[cell.dir], DY[cell.dir]), color: colorOf(cell.light) });
      } else if (cell.kind === 'filter') {
        bits.cage.put(x, wave, z);
        bits.glass.put(x, wave, z, { color: colorOf(cell.tint) });
      } else if (cell.kind === 'gate') {
        bits.gate.put(x, wave, z, { color: INK });
        bits.swirl.put(x, wave, z, { ry: time * 3, color: GATES[cell.pair] });
        bits.pool.put(x, 0.14 + wave, z, { s: 0.42, color: GATES[cell.pair] });
      } else if (cell.kind === 'target') {
        const got = light.received.get(i) ?? 0;
        const lit = got === cell.need;
        const color = colorOf(cell.need);
        bits.stand.put(x, wave, z);
        const lift = lit ? 0.12 + Math.sin(time * 3 + i) * 0.05 : 0;
        bits[lit ? 'shine' : 'gem'].put(x, wave + lift, z, { ry: lit ? time : 0.3, color: lit ? color : this.dim(cell.need) });
        if (lit) {
          bits.glow.put(x, 0.6, z, { s: 0.62 + Math.sin(time * 4 + i) * 0.05, color });
          bits.glow.put(x, 0.6, z, { s: 0.48, color });
          bits.pool.put(x, 0.03, z, { s: 0.85, color });
        }
        // Un punto por cada color que pide: se entiende también sin distinguirlos.
        const parts = [RED, GREEN, BLUE].filter((part) => cell.need & part);
        parts.forEach((part, k) => bits.dot.put(x + (k - (parts.length - 1) / 2) * 0.24, 0.2 + wave, z + 0.42, { color: got & part ? '#ffffff' : colorOf(part), s: got & part ? 1.25 : 1 }));
      }
    });
  }

  private dim(light: Light) { return `#${[RED, GREEN, BLUE].map((part) => (light & part ? 'b0' : '4a')).join('')}`; }

  private beams(time: number) {
    const { bits } = this.world;
    const { size, cells } = this.board;
    const pulse = 1 + Math.sin(time * 7) * 0.1;
    for (const { x, y, dir, light, exits } of this.light.beams) {
      const { x: px, z: pz } = this.spot(y * size + x);
      const reach = exits ? 0.48 : 1;
      const from = cells[y * size + x]!.kind === 'source' ? 0.4 : 0;
      const middle = (from + reach) / 2;
      const [bx, bz] = [px + DX[dir] * middle, pz + DY[dir] * middle];
      const ry = dir % 2 ? 1.571 : 0;
      const color = colorOf(light);
      bits.beam.put(bx, 0.45, bz, { ry, sz: reach - from + 0.03, color });
      bits.aura.put(bx, 0.45, bz, { ry, sz: reach - from, sx: pulse, sy: pulse, color });
      bits.aura.put(bx, 0.02, bz, { ry, sz: reach - from, sx: 1.7, sy: 0.05, color });
      if (exits) bits.dot.put(px + DX[dir] * reach, 0.45, pz + DY[dir] * reach, { color, s: 0.9 });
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
    const { group } = this.hero;
    const away = clamp((Math.hypot(this.fly.x, this.fly.z) - this.board.size / 2) / 1.2, 0, 1);
    group.position.set(this.fly.x, 0.95 - away * 0.75 + Math.sin(time * 2.6) * 0.1, this.fly.z - 0.25);
    group.rotation.set(-0.2, Math.sin(time) * 0.2 + (tall ? 0 : 0.35) * away, clamp((this.fly.x - this.goal.x) * 0.2, -0.4, 0.4));
    group.scale.setScalar(0.62 + away * 0.45);
    this.hero.flap(time);
    this.sparks.render();
    world.light(0, 0, 0);
    const jolt = this.shake.offset();
    const [jx, jy] = [jolt.x * 0.01, jolt.y * 0.01];
    if (this.show) {
      if (tall) world.aim(view, 34, [1, 12, 9.5], [0, 0, -0.3], true);
      else world.aim(view, 32, [-3.4, 8.2, 8.8], [-1.2, 0, 0.1], true);
      return;
    }
    const h = this.board.size / 2 + 0.4;
    const free = { top: view.top + (api.party ? 42 : 10), low: view.height - view.bottom - (tall ? 92 : 12) };
    const points: [number, number, number][] = [[-h, 0, h], [h, 0, h], [-h, tall ? 0 : 0.8, -h], [h, tall ? 0 : 0.8, -h], ...(tall ? [[0, 1.3, -h - 1.2] as [number, number, number]] : [[-h - 1.9, 0, 0], [h + 1.2, 0, 0]] as [number, number, number][])];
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
      circle(ctx, at.x, at.y, 12, INK);
      circle(ctx, at.x, at.y, 10, '#ff3a5a');
      line(ctx, [[at.x - 4, at.y - 4], [at.x + 4, at.y + 4]], '#ffffff', 3);
      line(ctx, [[at.x + 4, at.y - 4], [at.x - 4, at.y + 4]], '#ffffff', 3);
    });
    if (!this.solved) for (const i of [0, 1]) {
      const { x, y } = this.tool(i);
      circle(ctx, x, y, 32, GOLD);
      circle(ctx, x, y, 28.5, i && this.hints > 0 ? '#ffe89a' : i ? '#a89ab8' : CREAM);
      if (i) {
        text(ctx, String(this.hints), x, y + 6, 21, INK);
        text(ctx, 'PISTA', x, y - 13, 9.5, INK);
      } else {
        ctx.beginPath();
        ctx.arc(x, y, 11, -Math.PI * 0.3, Math.PI * 1.35);
        ctx.lineWidth = 4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        line(ctx, [[x - 13, y - 14], [x - 5, y - 10], [x - 9, y - 2]], INK, 4);
      }
    }
    const tips: Record<string, string> = { 1: 'Toca el espejo para girarlo', 9: 'Dos luces juntas hacen un color nuevo', 17: 'El espejo de barrotes parte la luz en dos', 25: 'El vidrio solo deja pasar su color', 33: 'La luz sale por el otro portal' };
    const intro = tips[this.level.id];
    const message = this.note.t > 0 ? this.note.text : intro && time < 6 ? intro : '';
    if (!message) return;
    const wide = Math.min(view.width - 16, message.length * 10 + 36);
    const y = view.top + (this.api.party ? 58 : 24);
    ctx.save();
    ctx.globalAlpha = clamp((this.note.t > 0 ? this.note.t : 6 - time) * 4, 0, 1);
    roundRect(ctx, view.width / 2 - wide / 2, y - 20, wide, 40, 6, GOLD);
    roundRect(ctx, view.width / 2 - wide / 2 + 3, y - 17, wide - 6, 34, 4, INK);
    text(ctx, message, view.width / 2, y + 1, Math.min(16, (wide - 24) / (message.length * 0.6)), '#ffe9b0');
    ctx.restore();
  }
}
