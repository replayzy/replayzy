import { BaseScene, circle, clamp, damp, line, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { BAG } from './bag';
import { LEVELS, ROOMS } from './levels';
import { FLOORS, Lizard, MOODS, TILES, Villa } from './models';
import { clues, solve } from './mosaic';
import type { Clue } from './mosaic';

const INK = '#4b2e1e';
const CREAM = '#fff6e2';
const GOLD = '#f0c060';
/** Separación de los números, en casillas. */
const STEP = 0.66;

/** Mosaicos romanos en 3D: los números dicen cuántas teselas seguidas lleva cada fila y columna. */
export class TeselaScene extends BaseScene {
  readonly level;
  readonly world: Villa;
  private readonly sparks: Sparks;
  private readonly hero: Lizard;
  private readonly show: boolean;
  private readonly art: string[];
  private readonly cols: number;
  private readonly rows: number;
  private readonly across: Clue[][];
  private readonly down: Clue[][];
  private readonly colors: string[];
  readonly state: string[];
  private readonly set: number[];
  /** Herramienta en la mano: un color, `#` o `.` para la equis. */
  private brush: string;
  private stroke = false;
  private cursor: number | null = null;
  private last = -1;
  private mistakes = 0;
  private spare: number;
  private hints: number;
  private asked = 0;
  private tiles = 0;
  private done = 0;
  private hop = 0;
  private note = { text: '', t: 0 };
  private wait = 0.6;
  private readonly deep: { x: number; y: number };

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.level = (show ? LEVELS[21] : LEVELS.find((item) => item.id === api.level)) ?? LEVELS[0]!;
    const { rows, color } = this.level;
    [this.cols, this.rows] = [rows[0]!.length, rows.length];
    this.art = [...rows.join('')];
    this.across = rows.map((row) => clues([...row], color));
    this.down = Array.from({ length: this.cols }, (_, x) => clues(rows.map((row) => row[x]!), color));
    this.deep = { x: Math.max(...this.across.map((c) => c.length)) * STEP + 0.35, y: Math.max(...this.down.map((c) => c.length)) * STEP + 0.35 };
    this.colors = color ? [...new Set(this.art)].filter((c) => c !== '.') : ['#'];
    this.brush = this.colors[0]!;
    this.state = this.art.map(() => '');
    this.set = this.art.map(() => 0);
    this.world = new Villa();
    this.sparks = new Sparks(this.world.scene, { max: 340 });
    const skin = BAG.skins.find(({ id }) => id === api.skin) ?? BAG.skins[0]!;
    this.hero = new Lizard(skin.id, skin.colors[0]);
    this.world.scene.add(this.hero.group);
    this.hints = 2 + api.upgrade('hint');
    this.spare = api.upgrade('glue');
    if (api.upgrade('start') > 0) {
      const row = Math.floor(this.rows / 2);
      for (let x = 0; x < this.cols; x++) this.state[row * this.cols + x] = this.art[row * this.cols + x]!;
    }
  }

  private get tall() { return this.api.view.height > this.api.view.width; }
  /** Lo que se busca en cada casilla: hueco, color o, sin colores, simplemente tesela. */
  private want(index: number) { return this.art[index] === '.' ? '.' : this.level.color ? this.art[index]! : '#'; }
  private spot(index: number) { return { x: (index % this.cols) - (this.cols - 1) / 2, z: Math.floor(index / this.cols) - (this.rows - 1) / 2 }; }
  private get tools() { return [...this.colors, '.', '?']; }

  private tool(i: number) {
    const { width, height, bottom } = this.api.view;
    const n = this.tools.length;
    const gap = this.tall ? Math.min(66, (width - 16) / n) : Math.min(66, (height - 150) / n);
    return this.tall ? { x: width / 2 + (i - (n - 1) / 2) * gap, y: height - bottom - 34, r: gap * 0.45 } : { x: width - 46, y: height / 2 + (i - (n - 1) / 2) * gap + 16, r: gap * 0.45 };
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (this.show) return;
    if (type === 'up' || type === 'cancel') {
      this.stroke = false;
      return;
    }
    if (type === 'down') {
      const index = this.tools.findIndex((_, i) => Math.hypot(x - this.tool(i).x, y - this.tool(i).y) < this.tool(i).r + 4);
      if (index >= 0) {
        this.choose(this.tools[index]!);
        return;
      }
      this.cursor = null;
      this.stroke = true;
    }
    if (!this.stroke) return;
    const at = this.world.floorAt(this.api.view, x, y, 0.05);
    if (!at) return;
    const [col, row] = [Math.round(at.x + (this.cols - 1) / 2), Math.round(at.z + (this.rows - 1) / 2)];
    if (col >= 0 && row >= 0 && col < this.cols && row < this.rows) this.place(row * this.cols + col, this.brush);
  }

  protected action(action: string, down: boolean) {
    if (!down) return;
    const move = ({ left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] } as Record<string, [number, number]>)[action];
    if (move) {
      const now = this.cursor ?? 0;
      const [x, y] = [clamp((now % this.cols) + move[0], 0, this.cols - 1), clamp(Math.floor(now / this.cols) + move[1], 0, this.rows - 1)];
      this.cursor = this.cursor === null ? 0 : y * this.cols + x;
    } else if (action === 'brush') {
      const brushes = this.tools.slice(0, -1);
      this.choose(brushes[(brushes.indexOf(this.brush) + 1) % brushes.length]!);
    } else if (action === 'hint') this.choose('?');
    else if (this.cursor !== null) this.place(this.cursor, this.brush);
  }

  private choose(tool: string) {
    if (this.done || this.over) return;
    this.api.play('tap');
    if (tool === '?') this.hint();
    else this.brush = tool;
  }

  /** Lina pone una línea que ya se puede deducir. */
  private hint() {
    if (this.hints < 1) {
      this.note = { text: 'No te quedan pistas en este mosaico', t: 2 };
      return;
    }
    const known = [...this.state];
    solve(this.across, this.down, known, true);
    const found = known.flatMap((value, i) => (value !== '' && this.state[i] === '' ? [i] : []));
    if (found.length === 0) return;
    this.hints -= 1;
    this.asked += 1;
    this.hop = 1;
    this.api.play('boost');
    for (const i of found) this.fill(i);
    this.finishLines(found);
  }

  private fill(index: number) {
    if (this.state[index] !== '') return;
    this.state[index] = this.want(index);
    if (this.state[index] === '.') return;
    this.tiles += 1;
    const { x, z } = this.spot(index);
    this.sparks.burst(x, 0.3, z, { count: 5, color: [TILES[this.want(index)]!, CREAM], speed: 2.5, size: 0.12, up: 2 });
  }

  private place(index: number, kind: string) {
    if (this.state[index] !== '' || this.done || this.over) return;
    this.last = index;
    const right = this.want(index) === kind;
    this.fill(index);
    if (right) this.api.play('tap', kind === '.' ? 0.6 : 0.9 + (index % this.cols) * 0.05);
    else {
      this.stroke = false;
      this.shake.add(8);
      this.api.play('hit', 1.2);
      const { x, z } = this.spot(index);
      this.sparks.burst(x, 0.3, z, { count: 16, color: ['#d8402f', INK], speed: 5, size: 0.14, up: 4 });
      if (this.spare > 0) {
        this.spare -= 1;
        this.note = { text: 'El mortero estaba fresco: no cuenta', t: 2 };
      } else this.mistakes += 1;
    }
    this.finishLines([index]);
  }

  /** Una línea con todas sus teselas se rellena sola de huecos. */
  private finishLines(touched: readonly number[]) {
    const { cols, rows } = this;
    for (const index of touched) {
      const [col, row] = [index % cols, Math.floor(index / cols)];
      for (const cells of [Array.from({ length: cols }, (_, x) => row * cols + x), Array.from({ length: rows }, (_, y) => y * cols + col)]) {
        if (!cells.some((i) => this.state[i] === '') || !this.ready(cells)) continue;
        for (const i of cells) this.state[i] ||= '.';
        this.api.play('catch', 1.1);
        this.hop = 0.5;
      }
    }
    if (this.art.every((value, i) => value === '.' || this.state[i] !== '')) this.finale();
  }

  private ready(cells: readonly number[]) { return cells.every((i) => this.art[i] === '.' || this.state[i] !== ''); }

  private finale() {
    const { api, level, mistakes } = this;
    this.done = 0.001;
    this.hop = 99;
    api.play('win');
    this.sparks.burst(0, 1, 0, { count: 90, color: [...this.colors.map((c) => TILES[c]!), GOLD, CREAM], speed: 10, size: 0.22, up: 8 });
    if (this.show) return;
    const stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
    this.end(`¡${level.name}!`, {
      delay: 3, outcome: 'won', stars, stats: [{ label: 'Mosaico', value: level.name }, { label: 'Fallos', value: String(mistakes) }],
      coins: 5 + stars * 4 + Math.floor(Number(level.id) / 2) + api.upgrade('coin') * 4,
      counts: { wins: 1, tiles: this.tiles, clean: Number(stars === 3), alone: Number(this.asked === 0), color: Number(Boolean(level.color)), room: Number(level.id) },
    });
  }

  protected step(dt: number) {
    if (!this.show) return;
    this.wait -= dt;
    if (this.wait > 0) return;
    if (this.done) {
      this.done = 0;
      this.hop = 0;
      this.state.fill('');
      this.set.fill(0);
      this.wait = 0.6;
      return;
    }
    const next = this.state.findIndex((value, i) => value === '' && this.art[i] !== '.');
    this.fill(next);
    this.finishLines([next]);
    this.wait = this.done ? 4 : 0.07;
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    this.note.t -= dt;
    this.hop = Math.max(0, this.hop - dt);
    if (this.done) this.done += dt;
    this.state.forEach((value, i) => { this.set[i] = damp(this.set[i]!, value !== '' && value !== '.' ? 1 : 0, 13, dt); });
  }

  override hud() {
    const total = this.art.filter((value) => value !== '.').length;
    const done = this.state.filter((value) => value !== '' && value !== '.').length;
    return [{ label: ROOMS[Math.floor(LEVELS.indexOf(this.level) / 6)]!, value: this.done ? this.level.name : `N.º ${this.level.id}` }, { label: 'Teselas', value: `${done}/${total}` }, { label: 'Fallos', value: String(this.mistakes), hot: this.mistakes > 0 }];
  }

  private villa() {
    const { bits } = this.world;
    const { floor, frame, trim, extra } = FLOORS[Math.floor(LEVELS.indexOf(this.level) / 6)]!;
    const [w, h] = [this.cols / 2, this.rows / 2];
    const { deep } = this;
    for (let i = 0; i < 16 * 16; i++) {
      const [col, row] = [(i % 16) - 7.5, Math.floor(i / 16) - 8];
      bits.floor.put(col * 3, -0.62, row * 3, { color: floor[(Math.floor(col + 8) + row + 8) % 2] });
    }
    // Losa con los números a la izquierda y arriba.
    bits.slab.put(-deep.x / 2, -0.4, -deep.y / 2, { sx: this.cols + deep.x + 0.7, sy: 0.44, sz: this.rows + deep.y + 0.7, color: frame });
    bits.slab.put(-deep.x / 2, -0.32, -deep.y / 2, { sx: this.cols + deep.x + 0.36, sy: 0.4, sz: this.rows + deep.y + 0.36, color: trim });
    bits.slab.put(0, -0.28, 0, { sx: this.cols + 0.1, sy: 0.4, sz: this.rows + 0.1, color: '#b09a78' });
    const [col, row] = this.last >= 0 ? [this.last % this.cols, Math.floor(this.last / this.cols)] : [-1, -1];
    if (!this.done) {
      for (let y = 0; y < this.rows; y++) bits.slab.put(-w - deep.x / 2, -0.09, y - h + 0.5, { sx: deep.x - 0.08, sy: 0.05, sz: 0.94, color: y === row ? '#ffe9a8' : y % 2 ? '#f4e6cc' : CREAM });
      for (let x = 0; x < this.cols; x++) bits.slab.put(x - w + 0.5, -0.09, -h - deep.y / 2, { sx: 0.94, sy: 0.05, sz: deep.y - 0.08, color: x === col ? '#ffe9a8' : x % 2 ? '#f4e6cc' : CREAM });
    }
    const [ex, ez] = [w + 3.6, h + deep.y];
    for (let i = 0; i < 7; i++) bits.column.put((i - 3) * 4.6, -0.6, -ez - 4.4, { color: '#fffaf0' });
    bits.slab.put(0, 3.85, -ez - 4.4, { sx: 34, sy: 0.7, sz: 1.6, color: frame });
    bits.slab.put(0, 4.3, -ez - 4.4, { sx: 34.6, sy: 0.24, sz: 1.9, color: trim });
    for (let i = 0; i < 4; i++) bits.jar.put((i - 1.5) * 4.6 + 1.2, -0.6, -ez - 2.8, { color: extra, s: 0.8 + (i % 2) * 0.2 });
    for (const [i, [x, z]] of ([[-ex - deep.x - 3.4, -2], [-ex - deep.x - 3, 4], [ex + 2.6, -h - 1], [ex + 2.6, h + 1]] as const).entries()) bits.bush.put(x, -0.6, z, { s: 1.1 + (i % 2) * 0.2, color: extra });
    bits.pile.put(this.tall ? w - 0.6 : -w - deep.x - 2.6, -0.6, this.tall ? -ez - 1.3 : h - 0.4, { s: 1.3 });
  }

  private mosaic(time: number) {
    const { bits } = this.world;
    this.art.forEach((letter, i) => {
      const { x, z } = this.spot(i);
      const [col, row] = [i % this.cols, Math.floor(i / this.cols)];
      const wave = this.done ? Math.max(0, Math.sin(clamp(this.done * 5 - (col + row) * 0.28, 0, Math.PI))) * 0.7 : 0;
      bits.base.put(x, wave * 0.5, z, { color: this.done ? '#fff0d4' : (Math.floor(col / 5) + Math.floor(row / 5)) % 2 ? '#cdb78c' : '#dcc9a0' });
      if (this.state[i] === '.' && !this.done) bits.cross.put(x, 0, z, { color: '#a48c64' });
      const size = this.set[i]!;
      if (size < 0.02) return;
      // Sin colores en los números, el dibujo se descubre al final.
      const plain = !this.level.color && !(this.done * 5 - (col + row) * 0.28 > Math.PI / 2);
      bits.tile.put(x, (1 - size) * 1.6 + wave, z, { s: 0.6 + size * 0.4, ry: (1 - size) * 1.5, rx: wave * 0.2, color: TILES[plain ? '#' : letter] });
    });
    if (this.cursor !== null && !this.done) {
      const { x, z } = this.spot(this.cursor);
      bits.ring.put(x, 0.08, z, { color: '#ffffff', s: 1 + Math.sin(time * 6) * 0.03 });
    }
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, time, tall, api, deep } = this;
    const mood = MOODS[Math.floor(LEVELS.indexOf(this.level) / 6)]!;
    world.blend(mood, mood, 0);
    world.begin();
    this.villa();
    this.mosaic(time);
    world.flush();
    const [w, h] = [this.cols / 2, this.rows / 2];
    const { group } = this.hero;
    const jump = this.hop > 0 ? Math.abs(Math.sin(time * 9)) * 0.4 : 0;
    const size = Math.max(1.1, this.cols * 0.15);
    if (tall) group.position.set(-w * 0.5, -0.6 + jump, -h - deep.y - size * 0.75);
    else group.position.set(-w - deep.x - size * 0.95, -0.6 + jump, 0.2);
    group.rotation.set(-0.45, (tall ? 0.15 : 0.45) + Math.sin(time) * 0.12, Math.sin(time * 2.2) * 0.03);
    group.scale.setScalar(size);
    this.sparks.render();
    world.light(0, 0, 0);
    const jolt = this.shake.offset();
    const [jx, jy] = [jolt.x * 0.01, jolt.y * 0.01];
    if (this.show) {
      if (tall) world.aim(view, 34, [-4, 17, 14], [-0.6, 0, -0.8], true);
      else world.aim(view, 32, [-8.4, 10.6, 13], [-2.4, 0, -0.6], true);
      return;
    }
    const free = { top: view.top + (api.party ? 40 : 6), low: view.height - view.bottom - (tall ? 72 : 10) };
    const [x0, x1, z0, z1] = [-w - deep.x - 0.4, w + 0.4, -h - deep.y - 0.4, h + 0.4];
    const points: [number, number, number][] = [[x0, 0, z1], [x1, 0, z1], [x0, 0, z0], [x1, 0, z0], ...(tall ? [[-w * 0.5, size * 1.6, z0 - size * 0.6] as [number, number, number]] : [[x0 - size * 1.8, 0, 0], [x1 + size * 1.1, 0, 0]] as [number, number, number][])];
    const cx = tall ? (x0 + x1) / 2 : (x0 + x1) / 2 - size * 0.35;
    world.frame(view, 26, free, points, (d, s) => [[cx + jx, d * 0.93 + jy, d * 0.37 + s], [cx + jx, jy, s]]);
    this.numbers(ctx, view);
    this.overlay(ctx, view);
  }

  private numbers(ctx: CanvasRenderingContext2D, view: View) {
    if (this.done) return;
    const { world, cols, rows } = this;
    const unit = world.project(view, 0.5, 0, 0).x - world.project(view, -0.5, 0, 0).x;
    const put = ({ n, c }: Clue, x: number, z: number, ready: boolean) => {
      const spot = world.project(view, x, 0, z);
      ctx.globalAlpha = ready ? 0.28 : 1;
      if (c === 'w' && this.level.color) roundRect(ctx, spot.x - unit * 0.33, spot.y - unit * 0.37, unit * 0.66, unit * 0.74, unit * 0.14, INK);
      if (this.level.color) roundRect(ctx, spot.x - unit * 0.3, spot.y - unit * 0.34, unit * 0.6, unit * 0.68, unit * 0.12, TILES[c]!);
      text(ctx, String(n), spot.x, spot.y + unit * 0.03, unit * 0.58, this.level.color ? ('wyc'.includes(c) ? INK : '#ffffff') : INK);
      ctx.globalAlpha = 1;
    };
    this.across.forEach((groups, y) => {
      const ready = this.ready(Array.from({ length: cols }, (_, x) => y * cols + x));
      const list = groups.length > 0 ? groups : [{ n: 0, c: 'w' }];
      list.forEach((clue, i) => put(clue, -cols / 2 - 0.4 - (list.length - 1 - i) * STEP, y - (rows - 1) / 2, ready));
    });
    this.down.forEach((groups, x) => {
      const ready = this.ready(Array.from({ length: rows }, (_, y) => y * cols + x));
      const list = groups.length > 0 ? groups : [{ n: 0, c: 'w' }];
      list.forEach((clue, i) => put(clue, x - (cols - 1) / 2, -rows / 2 - 0.42 - (list.length - 1 - i) * STEP, ready));
    });
  }

  private overlay(ctx: CanvasRenderingContext2D, view: View) {
    const { time } = this;
    if (!this.done) this.tools.forEach((tool, i) => {
      const { x, y, r } = this.tool(i);
      const on = tool === this.brush;
      circle(ctx, x, y, r + (on ? 4 : 0), INK);
      circle(ctx, x, y, r - (on ? 1 : 3), on ? GOLD : CREAM);
      if (tool === '?') {
        circle(ctx, x, y, r - 3, this.hints > 0 ? '#8ad05a' : '#c8b898');
        text(ctx, `${this.hints}`, x, y + 6, r * 0.75, INK);
        text(ctx, 'PISTA', x, y - r * 0.42, r * 0.34, INK);
      } else if (tool === '.') {
        const k = r * 0.32;
        line(ctx, [[x - k, y - k], [x + k, y + k]], INK, 5);
        line(ctx, [[x + k, y - k], [x - k, y + k]], INK, 5);
      } else {
        roundRect(ctx, x - r * 0.52, y - r * 0.52, r * 1.04, r * 1.04, 7, INK);
        roundRect(ctx, x - r * 0.46, y - r * 0.46, r * 0.92, r * 0.92, 5, TILES[tool]!);
      }
    });
    const tips: Record<string, string> = { 1: 'El 5 dice que hay cinco teselas seguidas', 2: 'Dos números: dos grupos con un hueco en medio', 3: 'Con la equis marcas lo que está vacío', 13: '¡Números de colores! Dos colores distintos pueden ir pegados' };
    const intro = tips[this.level.id];
    const message = this.note.t > 0 ? this.note.text : intro && time < 6 ? intro : '';
    if (!message) return;
    const wide = Math.min(view.width - 16, message.length * 9.2 + 36);
    const y = view.top + (this.api.party ? 58 : 24);
    ctx.save();
    ctx.globalAlpha = clamp((this.note.t > 0 ? this.note.t : 6 - time) * 4, 0, 1);
    roundRect(ctx, view.width / 2 - wide / 2, y - 20, wide, 40, 5, INK);
    roundRect(ctx, view.width / 2 - wide / 2 + 3, y - 17, wide - 6, 34, 3, CREAM);
    text(ctx, message, view.width / 2, y + 1, Math.min(16, (wide - 24) / (message.length * 0.6)), INK);
    ctx.restore();
  }
}
