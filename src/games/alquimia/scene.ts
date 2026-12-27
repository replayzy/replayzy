import { at, BaseScene, circle, clamp, damp, line, paint, poly, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { LEVELS } from './levels';
import { Helper, Lab, LIQUIDS, MOODS, ROOMS } from './models';
import { deal, pure, pureCount, room, ROOM, sealed, solve, solved } from './potions';
import type { Bench, Move } from './potions';

const INK = '#3b1f14';
const PAPER = '#fff4d8';
const RED = '#a3271f';
const DARK = '#6a5f78';
const GAP = 1.78;
const TALL = 5.3;
const EFFECTS = ['flower', 'beard', 'prop', 'bunny', 'wings', 'crown'] as const;
type Button = 'undo' | 'hint' | 'spare';
const BUTTONS: readonly { id: Button; label: string }[] = [{ id: 'undo', label: 'Deshacer' }, { id: 'hint', label: 'Pista' }, { id: 'spare', label: 'Matraz' }];

/** Botica en 3D: separa los líquidos en capas y que tu ayudante pruebe el resultado. */
export class AlquimiaScene extends BaseScene {
  readonly level;
  readonly world = new Lab();
  bench: Bench;
  private readonly helper: Helper;
  private readonly sparks = new Sparks(this.world.scene, { max: 240, gravity: 7 });
  private readonly show: boolean;
  /** Cuántas capas de abajo siguen sin verse en cada matraz. */
  private hidden: number[];
  private lift: number[] = [];
  private wobble: number[] = [];
  private chosen: number | null = null;
  private pour: (Move & { color: number; t: number }) | null = null;
  private history: { bench: Bench; hidden: number[] }[] = [];
  private cursor: number | null = null;
  private tip: Move | null = null;
  private hints: number;
  private spare = 1;
  private penalty = 0;
  private moves = 0;
  private undone = 0;
  private chain = 0;
  private lastMoves = 0;
  private readonly counts = { pure: 0, chain: 0, found: 0 };
  private joy = 0;
  private magic = -1;
  private wait = 0.6;
  private plan: Move[] = [];

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.level = show ? LEVELS[10]! : LEVELS.find((item) => item.id === api.level) ?? LEVELS[0]!;
    this.bench = deal(this.level.colors, this.level.seed, this.level.seal);
    this.hidden = this.bench.flasks.map((flask) => (this.level.hidden ? Math.max(0, flask.length - 1) : 0));
    this.hints = 1 + api.upgrade('hint');
    this.fit();
    this.helper = new Helper(api.skin);
    this.world.scene.add(this.helper.group);
    if (show) this.plan = solve(this.bench) ?? [];
  }

  private get stage() { return Math.min(3, Math.floor((Number(this.level.id) - 1) / 10)); }
  private get tall() { return this.api.view.height > this.api.view.width; }

  private fit() {
    this.lift = this.bench.flasks.map((_, i) => this.lift[i] ?? 0);
    this.wobble = this.bench.flasks.map((_, i) => this.wobble[i] ?? 0);
  }

  /** Matraces en baldas; el ayudante queda abajo a un lado. */
  private grid() {
    const total = this.bench.flasks.length;
    const per = this.tall ? Math.ceil(total / 2) : total > 6 ? Math.ceil(total / 2) : total;
    const rows = Math.ceil(total / per);
    return { per, rows, total };
  }

  private place(index: number) {
    const { per, rows, total } = this.grid();
    const row = Math.floor(index / per);
    const inRow = row === rows - 1 ? total - row * per : per;
    return { x: ((index % per) - (inRow - 1) / 2) * GAP, y: (rows - 1 - row) * TALL };
  }

  private spot(button: number) {
    const { width, height, bottom } = this.api.view;
    const w = Math.min(150, (width - 40) / 3);
    return { x: width / 2 + (button - 1) * (w + 8), y: height - bottom - 34, w };
  }

  private point(px: number, py: number) {
    const { view } = this.api;
    const [a, b] = [this.world.project(view, 0, 0, 0), this.world.project(view, 1, -1, 0)];
    return { x: (px - a.x) / (b.x - a.x || 1), y: -(py - a.y) / (b.y - a.y || 1) };
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type !== 'down' || this.magic >= 0) return;
    this.cursor = null;
    const button = BUTTONS.findIndex((_, i) => Math.abs(x - this.spot(i).x) < this.spot(i).w / 2 && Math.abs(y - this.spot(i).y) < 26);
    if (button >= 0) {
      this.press(BUTTONS[button]!.id);
      return;
    }
    const p = this.point(x, y);
    const index = this.bench.flasks.findIndex((_, i) => Math.abs(p.x - this.place(i).x) < GAP / 2 && p.y > this.place(i).y - 0.5 && p.y < this.place(i).y + 4.7);
    if (index >= 0) this.choose(index);
    else this.chosen = null;
  }

  protected action(action: string, down: boolean) {
    if (!down || this.magic >= 0) return;
    const { length } = this.bench.flasks;
    if (action === 'undo') this.press('undo');
    else if (action === 'left' || action === 'right') this.cursor = ((this.cursor ?? 0) + (action === 'left' ? -1 : 1) + length) % length;
    else this.choose(this.cursor ?? 0);
  }

  private press(id: Button) {
    if (this.pour) return;
    const { api } = this;
    if (id === 'undo') {
      const last = this.history.pop();
      if (!last) return;
      // Lo que ya se ha descubierto no se vuelve a tapar.
      this.bench = last.bench;
      this.hidden = last.hidden.map((n, i) => Math.min(n, this.bench.flasks[i]!.length));
      this.fit();
      this.moves = Math.max(0, this.moves - 1);
      this.undone += 1;
      this.chosen = null;
      this.tip = null;
      api.play('tap', 0.6);
    } else if (id === 'spare') {
      if (this.spare < 1) return;
      this.spare -= 1;
      this.penalty = api.upgrade('spare') > 0 ? 0 : 1;
      this.bench = { flasks: [...this.bench.flasks, []], seals: [...this.bench.seals, 0] };
      this.hidden.push(0);
      this.history = [];
      this.tip = null;
      this.chosen = null;
      this.fit();
      api.play('boost');
    } else {
      if (this.hints < 1) {
        api.play('hit', 1.4);
        return;
      }
      const path = solve(this.bench, 60) ?? solve(this.bench, 300);
      if (path?.[0]) {
        this.hints -= 1;
        this.tip = path[0];
        this.chosen = null;
        api.play('lap');
      } else {
        api.play('hit', 1.2);
        this.popups.add(api.view.width / 2, api.view.height * 0.5, 'Por aquí no sale: deshaz un poco', '#ffffff', 24);
      }
    }
  }

  private choose(index: number) {
    if (this.pour || this.magic >= 0) return;
    const { api, bench } = this;
    if (this.chosen === null) {
      const flask = bench.flasks[index]!;
      if (flask.length === 0 || pure(flask)) {
        if (sealed(bench, index)) this.refuse(index, `Se abre con ${bench.seals[index]} ${bench.seals[index] === 1 ? 'matraz puro' : 'matraces puros'}`);
        return;
      }
      this.chosen = index;
      api.play('tap');
      return;
    }
    const from = this.chosen;
    this.chosen = null;
    if (from === index) return;
    const count = room(bench, from, index);
    if (count === 0) {
      this.refuse(index, sealed(bench, index) ? 'Está sellado' : bench.flasks[index]!.length === ROOM ? 'Está lleno' : 'Solo color sobre color');
      return;
    }
    this.start({ from, to: index, count });
  }

  private refuse(index: number, why: string) {
    this.wobble[index] = 1;
    this.api.play('hit', 1.4);
    const { x, y } = this.place(index);
    const spot = this.world.project(this.api.view, x, y + 2.4, 1);
    this.popups.add(clamp(spot.x, 120, this.api.view.width - 120), spot.y, why, '#ffffff', 24);
  }

  private start({ from, to, count }: Move) {
    const { bench } = this;
    const a = bench.flasks[from]!;
    // Solo se mueve lo que se ve.
    const seen = Math.min(count, a.length - this.hidden[from]!);
    this.history.push({ bench, hidden: [...this.hidden] });
    this.moves += 1;
    this.tip = null;
    this.pour = { from, to, color: a.at(-1)!, count: seen, t: 0 };
    this.bench = { ...bench, flasks: bench.flasks.map((flask, i) => (i === from ? flask.slice(0, -seen) : flask)) };
    this.api.play('jump', 1.1);
  }

  protected step(dt: number) {
    if (this.show) this.autopilot(dt);
    if (this.magic >= 0) {
      this.magic += dt;
      return;
    }
    const { pour } = this;
    if (!pour) return;
    pour.t += dt * (2.3 + this.api.upgrade('speed') * 0.5);
    if (pour.t < 1) return;
    this.pour = null;
    this.bench = { ...this.bench, flasks: this.bench.flasks.map((flask, i) => (i === pour.to ? [...flask, ...Array.from({ length: pour.count }, () => pour.color)] : flask)) };
    this.settle(pour.from, pour.to, pour.color);
  }

  private settle(from: number, to: number, color: number) {
    const { api, bench } = this;
    const left = bench.flasks[from]!.length;
    if (left > 0 && this.hidden[from]! >= left) {
      this.hidden[from] = left - 1;
      this.counts.found += 1;
      const { x, y } = this.place(from);
      this.sparks.burst(x, y + left * 0.72, 0.6, { count: 10, color: ['#ffffff', LIQUIDS[bench.flasks[from]!.at(-1)!]!], speed: 2.4, size: 0.14, up: 1 });
    }
    if (pure(bench.flasks[to]!)) {
      const { x, y } = this.place(to);
      this.counts.pure += 1;
      this.chain = this.moves - this.lastMoves <= 3 ? this.chain + 1 : 1;
      this.lastMoves = this.moves;
      this.counts.chain = Math.max(this.counts.chain, this.chain);
      this.joy = 1;
      api.play('coin', 0.9 + this.counts.pure * 0.07);
      this.sparks.burst(x, y + 4, 0.5, { count: 30, color: [LIQUIDS[color]!, '#ffe9a8', '#ffffff'], speed: 5, size: 0.2, up: 4 });
      if (bench.seals.some((need) => need > 0 && need === pureCount(bench))) {
        api.play('lap');
        this.popups.add(api.view.width / 2, api.view.height * 0.45, '¡Matraz abierto!', '#ffe08a', 34);
      }
    } else api.play('tap', 0.8 + bench.flasks[to]!.length * 0.12);
    if (solved(bench)) this.finale();
  }

  private finale() {
    const { api, counts, level, moves } = this;
    this.magic = 0;
    this.joy = 9;
    api.play('win');
    if (this.show) return;
    const base = moves <= level.par + 3 ? 3 : moves <= level.par * 1.5 + 3 ? 2 : 1;
    const stars = Math.max(1, base - this.penalty);
    this.end(`¡${level.name}!`, {
      delay: 2.6, outcome: 'won', stars, coins: 5 + stars * 3 + Math.floor(level.colors / 2) + api.upgrade('coin') * 3,
      counts: { ...counts, recipes: 1, perfect: Number(stars === 3), firm: Number(this.undone === 0), room: this.stage + 1, stone: Number(level.id === '40') },
      stats: [{ label: 'Trasvases', value: String(moves) }, { label: 'Tres estrellas con', value: String(level.par + 3) }],
    });
  }

  private autopilot(dt: number) {
    this.wait -= dt;
    if (this.wait > 0 || this.pour) return;
    this.wait = 0.55;
    const move = this.plan.shift();
    if (move) this.start(move);
    else if (this.magic > 3) {
      this.magic = -1;
      this.joy = 0;
      this.bench = deal(this.level.colors, this.level.seed, this.level.seal);
      this.plan = solve(this.bench) ?? [];
      this.history = [];
    }
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    this.joy = Math.max(0, this.joy - dt);
    this.lift.forEach((value, i) => {
      this.lift[i] = damp(value, this.chosen === i ? 1 : 0, 16, dt);
      this.wobble[i] = damp(this.wobble[i]!, 0, 5, dt);
    });
  }

  override hud() {
    return [{ label: 'Receta', value: this.level.id }, { label: 'Puros', value: `${pureCount(this.bench)}/${this.level.colors}` }, { label: 'Trasvases', value: `${this.moves}/${this.level.par + 3}`, hot: this.moves > this.level.par + 3 }];
  }

  /** Todo lo que ocupa: baldas arriba y mostrador con el ayudante debajo. */
  private frame() {
    const { per, rows } = this.grid();
    const half = Math.max((per * GAP) / 2 + 0.7, this.tall ? 3.9 : 5.6);
    const desk = this.tall ? -4 : 0;
    return { half, desk, top: rows * TALL - 0.3, low: desk - 0.8 };
  }

  private lab(time: number) {
    const { bits } = this.world;
    const { wall, wood, top } = ROOMS[this.stage]!;
    const { rows } = this.grid();
    const { half, desk } = this.frame();
    for (let i = -10; i <= 10; i++) bits.block.put(i * 2, 4, -3.4, { sx: 2, sy: 46, sz: 0.4, color: wall[Math.abs(i) % 2]! });
    for (let row = 0; row < rows; row++) {
      if (row === 0 && desk === 0) continue;
      bits.plank.put(0, row * TALL - 0.38, 0, { sx: half * 2 + 0.6, color: top });
      for (const k of [-1, 1]) bits.bracket.put(k * (half - 0.4), row * TALL - 0.4, 0, { color: wood });
    }
    bits.block.put(0, desk - 0.62, 0.6, { sx: 60, sy: 0.7, sz: 4.6, color: top });
    bits.block.put(0, desk - 9, 0.4, { sx: 60, sy: 16.2, sz: 4, color: wood });
    for (let i = -7; i <= 7; i++) bits.block.put(i * 3.2, desk - 5, 2.45, { sx: 0.16, sy: 8, sz: 0.1, color: top });
    // Estanterías de los lados con libros, tarros y plantas.
    for (const k of [-1, 1]) for (let row = 0; row < 4; row++) {
      const x = k * (half + 7.6);
      const y = desk + 3.6 + row * 3.4;
      bits.plank.put(x, y, -2, { sx: 6, color: top });
      for (let i = 0; i < 6; i++) {
        const kind = (i * 3 + row * 5 + (k > 0 ? 2 : 0)) % 7;
        const px = x - 2.4 + i * 0.95;
        if (kind < 4) bits.book.put(px, y + 0.15, -2, { color: LIQUIDS[(i + row * 2) % 6]!, sy: 0.85 + ((i * 7) % 4) * 0.08, rz: kind === 3 ? 0.14 : 0 });
        else if (kind < 6) bits.jar.put(px, y + 0.15, -1.9, { color: LIQUIDS[(i * 2 + row) % 6]! });
        else bits.plant.put(px, y + 0.15, -1.9, { s: 0.8 });
      }
    }
    if (!this.tall) for (const k of [-1, 1]) {
      bits.window.put(k * (half + 2.3), 6.6, -3.1, { s: 0.85, color: wood });
      bits.pane.put(k * (half + 2.3), 6.6, -3.05, { s: 0.85, color: this.stage === 1 ? '#d8f8ff' : this.stage === 0 ? '#ffc88a' : '#20265c' });
      if (this.stage > 1) bits.moon.put(k * (half + 2.3), 6.6, -3, { s: 0.85 });
      bits.bar.put(k * (half + 2.3), 6.6, -3, { s: 0.85, color: wood });
    }
    for (const x of [half + 4.4, -half - 4.4]) {
      bits.candle.put(x, desk - 0.24, 1);
      bits.flame.put(x, desk - 0.24, 1, { sy: 1 + Math.sin(time * 11 + x) * 0.12, sx: 1 - Math.sin(time * 11 + x) * 0.1 });
    }
    const caul = this.tall ? 2 : half + 2;
    bits.cauldron.put(caul, desk - 0.3, 0.2, { s: 0.92 });
    const color = this.magic >= 0 ? LIQUIDS[Math.floor(time * 6) % 6]! : LIQUIDS[(Number(this.level.id) * 3) % 6]!;
    bits.brew.put(caul, desk - 0.3, 0.2, { s: 0.92, color });
    for (let i = 0; i < 7; i++) {
      const t = (time * 0.5 + i / 7) % 1;
      bits.bubble.put(caul + Math.sin(i * 2.6 + time) * 0.7, desk + 1.9 + t * 2, 0.5, { s: 1.5 + t * 2.4, color });
    }
    this.assistant(this.tall ? -1.9 : -half - 2, desk, time);
  }

  /** Aplaude cada matraz puro y al final se bebe el resultado. */
  private assistant(x: number, desk: number, time: number) {
    const { group, lids } = this.helper;
    const { bits } = this.world;
    const drink = this.magic >= 0 && this.magic < 0.8;
    const spin = this.magic >= 0.8 && this.magic < 1.6 ? (this.magic - 0.8) * Math.PI * 5 : 0;
    const hop = this.joy > 0 && !drink ? Math.abs(Math.sin(time * 8)) * 0.35 : 0;
    const breath = 1 + Math.sin(time * 2.4) * 0.02;
    group.position.set(x, desk + 0.1 + hop, 0.7);
    group.rotation.set(drink ? -0.25 : 0, (this.tall ? 0.35 : 0.4) + spin, 0);
    group.scale.set(1.12, 1.12 * breath, 1.12);
    lids.visible = Math.sin(time * 1.3) > 0.985 || drink;
    bits.stool.put(x, desk + 0.12, 0.7);
    if (drink) this.vial(x + 0.75, desk + 1.7, 1.7, (Number(this.level.id) * 5) % 6);
    if (this.magic > 1.2) {
      const effect = EFFECTS[(Number(this.level.id) - 1) % 6]!;
      const s = clamp((this.magic - 1.2) * 4, 0, 1) * 1.15;
      const y = desk + 0.1 + hop;
      const spot = effect === 'wings' ? [y + 1.6, 0.1] : effect === 'beard' ? [y + 1.72, 1.55] : [y + 3.05, 0.75];
      bits[effect].put(x + (effect === 'beard' ? 0.3 : 0), spot[0]!, spot[1]!, { s, ry: effect === 'prop' ? time * 12 : 0.4 });
    }
    if (this.magic > 0.8 && this.magic < 1.5) this.sparks.burst(x, desk + 1.6, 1, { count: 2, color: LIQUIDS.slice(0, 6), speed: 5, size: 0.24, up: 3 });
  }

  private vial(x: number, y: number, z: number, color: number) {
    const { bits } = this.world;
    bits.base.put(x, y, z, { s: 0.45, color: LIQUIDS[color]! });
    bits.layer.put(x, y + 0.18, z, { s: 0.45, color: LIQUIDS[color]! });
  }

  private flask(index: number, time: number) {
    const { bits } = this.world;
    const { bench, pour } = this;
    let { x, y } = this.place(index);
    let z = 0;
    let rz = Math.sin(time * 38) * this.wobble[index]! * 0.07;
    y += this.lift[index]! * 0.55;
    const shown = [...bench.flasks[index]!];
    let part = 1;
    if (pour?.from === index) {
      // Va hasta el otro matraz, se inclina y vuelve.
      const target = this.place(pour.to);
      const go = Math.sin(Math.min(1, pour.t) * Math.PI) ** 0.6;
      const side = target.x >= x ? 1 : -1;
      x += (target.x - side * 3.1 - x) * go;
      y += (target.y + 4.1 - y) * go;
      z = go * 1.4;
      rz = -side * go * 1.12;
      const left = pour.count * Math.max(0, 1 - pour.t * 1.4);
      for (let k = 0; k < Math.ceil(left); k++) shown.push(pour.color);
      part = left % 1 || 1;
      if (go > 0.8) {
        const level = target.y + 0.2 + bench.flasks[pour.to]!.length * 0.72;
        const from = target.y + 4.9;
        bits.stream.put(target.x, (level + from) / 2, 0.25, { sy: from - level, color: LIQUIDS[pour.color]! });
      }
    }
    if (pour?.to === index) {
      const rise = pour.count * clamp((pour.t - 0.25) * 1.9, 0, 1);
      for (let k = 0; k < Math.ceil(rise); k++) shown.push(pour.color);
      part = rise % 1 || 1;
    }
    const [sin, cos] = [Math.sin(rz), Math.cos(rz)];
    const up = (h: number) => [x - sin * h, y + cos * h] as const;
    const dark = (k: number) => k < this.hidden[index]!;
    shown.forEach((color, k) => {
      const tint = dark(k) ? DARK : LIQUIDS[color]!;
      if (k === 0) bits.base.put(...up(0.26), z, { rz, color: tint });
      const h = k === shown.length - 1 ? part : 1;
      bits.layer.put(...up(0.26 + (k + h / 2) * 0.72), z, { rz, sy: h, color: tint });
      if (k === shown.length - 1 || shown[k + 1] !== color || dark(k) !== dark(k + 1)) bits.skin.put(...up(0.26 + (k + h) * 0.72), z, { rz, s: 1.005, color: '#ffffff' });
    });
    if (shown.length > 0) for (let i = 0; i < 3; i++) {
      const t = (time * 0.4 + i / 3 + index * 0.17) % 1;
      const [bx, by] = up(0.4 + t * (shown.length * 0.72 - 0.2));
      bits.bubble.put(bx + Math.sin(i * 4 + index) * 0.34, by, z + 0.52, { s: 0.8 });
    }
    const closed = sealed(bench, index);
    const rim = this.chosen === index || this.cursor === index ? '#ffc82e' : closed ? '#a89878' : '#dff4fa';
    bits.rim.put(x, y, z, { rz, color: rim });
    bits.foot.put(x, y, z, { rz, color: '#c8e0ea' });
    bits.shine.put(x, y, z, { rz });
    bits.glass.put(x, y, z, { rz });
    if (closed) bits.chain.put(x, y, z, { rz });
    if (pure(shown) && !pour) bits.cork.put(x, y, z, { rz });
    if (this.chosen === index) bits.halo.put(x, this.place(index).y - 0.16, 0, { color: '#ffe08a', s: 1 + Math.sin(time * 7) * 0.05 });
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, time, bench } = this;
    const mood = MOODS[this.stage]!;
    world.blend(mood, mood, 0);
    world.begin();
    this.lab(time);
    bench.flasks.forEach((_, i) => this.flask(i, time));
    if (this.tip) for (const [k, i] of [this.tip.from, this.tip.to].entries()) {
      const { x, y } = this.place(i);
      world.bits.arrow.put(x, y + 5 + Math.sin(time * 7) * 0.2, 0.4, { ry: time * 2, color: k ? '#7ae08a' : '#ffc82e' });
    }
    world.flush();
    this.sparks.render();
    const { half, top, low, desk } = this.frame();
    world.light(0, top / 2, 0);
    if (this.show) {
      if (this.tall) world.aim(view, 32, [-3.5, 4, 27], [-0.2, 2.2, 0]);
      else world.aim(view, 32, [-half - 7, 4.6, 15.5], [-half + 0.7, 3.1, 0]);
      return;
    }
    // Encaja baldas, mostrador y botones en lo que deja libre el marcador.
    const free = 1 - (view.top + view.bottom + 78 + (this.api.party ? 30 : 0)) / view.height;
    const wide = this.tall ? half : half + 3.9;
    const span = Math.max((top - low) / free, (wide * 2) / (view.width / view.height));
    const foot = (view.bottom + 66) / view.height;
    const extra = span * free - (top - low);
    const y = low - extra * (this.tall ? 0.35 : 0.5) - span * foot + span / 2;
    const far = span / 2 / Math.tan((13 * Math.PI) / 180);
    world.aim(view, 26, [0, y, far], [0, y, 0], true);
    this.signs(ctx, view);
    this.buttons(ctx);
    if (this.magic > 1.3) {
      const spot = world.project(view, 0, desk + 4.6, 1);
      const w = Math.min(430, view.width - 30);
      roundRect(ctx, view.width / 2 - w / 2, spot.y - 34, w, 68, 12, INK);
      roundRect(ctx, view.width / 2 - w / 2 + 4, spot.y - 30, w - 8, 60, 9, PAPER);
      text(ctx, `Poción: ${this.level.name}`, view.width / 2, spot.y + 1, Math.min(28, (w - 30) / (this.level.name.length + 8) / 0.62), RED);
    }
    this.popups.render(ctx);
  }

  /** Cada líquido lleva su símbolo, para no depender del color; los ocultos, una interrogación. */
  private signs(ctx: CanvasRenderingContext2D, view: View) {
    const { world, bench, pour, time } = this;
    const unit = world.project(view, 1, 0, 0).x - world.project(view, 0, 0, 0).x;
    bench.flasks.forEach((flask, i) => {
      if (pour?.from === i) return;
      const { x, y } = this.place(i);
      const lift = this.lift[i]! * 0.55;
      flask.forEach((color, k) => {
        const spot = world.project(view, x, y + lift + 0.62 + k * 0.72, 0.6);
        if (k < this.hidden[i]!) text(ctx, '?', spot.x, spot.y, unit * 0.5, 'rgba(255,255,255,.75)');
        else glyph(ctx, color, spot.x, spot.y, unit / 46);
      });
      if (sealed(bench, i)) {
        const spot = world.project(view, x, y + 1.78, 1);
        text(ctx, String(bench.seals[i]! - pureCount(bench)), spot.x, spot.y, unit * 0.46, INK);
      }
    });
    if (this.level.id === '1' && this.moves === 0 && !pour) {
      const goal = this.chosen === null ? 0 : bench.flasks.length - 2;
      const spot = world.project(view, this.place(goal).x, this.place(goal).y + 4.9 + Math.sin(time * 5) * 0.15, 0);
      const message = this.chosen === null ? 'Toca este matraz' : 'Y ahora este vacío';
      const w = message.length * 11 + 30;
      roundRect(ctx, clamp(spot.x - w / 2, 8, view.width - w - 8), spot.y - 24, w, 34, 9, RED);
      text(ctx, message, clamp(spot.x, w / 2 + 8, view.width - w / 2 - 8), spot.y - 6, 19, '#ffffff');
    }
  }

  private buttons(ctx: CanvasRenderingContext2D) {
    if (this.magic >= 0) return;
    BUTTONS.forEach(({ id, label }, i) => {
      const { x, y, w } = this.spot(i);
      const left = id === 'undo' ? this.history.length : id === 'hint' ? this.hints : this.spare;
      const live = left > 0;
      roundRect(ctx, x - w / 2, y - 23, w, 46, 16, INK);
      roundRect(ctx, x - w / 2 + 3, y - 20, w - 6, 38, 13, live ? (id === 'undo' ? RED : id === 'hint' ? '#d08a1a' : '#2f7a5a') : '#8a7a70');
      text(ctx, id === 'undo' ? label : `${label} ${left}`, x, y + 1, Math.min(20, w / 6.6), '#ffffff');
    });
  }
}

function glyph(ctx: CanvasRenderingContext2D, id: number, x: number, y: number, s: number) {
  const c = id === 6 || id === 2 ? 'rgba(59,31,20,.5)' : 'rgba(255,255,255,.72)';
  at(ctx, x, y, () => {
    const ring = (cy: number, r: number) => {
      ctx.beginPath();
      ctx.arc(0, cy, r, 0, Math.PI * 2);
      paint(ctx, null, c, 2.6);
    };
    if (id === 0) poly(ctx, [[0, -10], [10, 8], [-10, 8]], null, c, 2.6);
    else if (id === 1) poly(ctx, [[0, 10], [10, -8], [-10, -8]], null, c, 2.6);
    else if (id === 2) {
      ring(0, 9);
      circle(ctx, 0, 0, 2.4, c);
    } else if (id === 3) {
      ring(-4, 6);
      line(ctx, [[0, 2], [0, 12]], c, 2.6);
      line(ctx, [[-5, 7], [5, 7]], c, 2.6);
    } else if (id === 4) {
      ctx.beginPath();
      ctx.arc(2, 0, 10, 0.9, Math.PI * 2 - 0.9);
      ctx.quadraticCurveTo(-3, 0, 8, 8);
      paint(ctx, null, c, 2.6);
    } else if (id === 5) poly(ctx, [[-8, -8], [8, -8], [8, 8], [-8, 8]], null, c, 2.6);
    else if (id === 6) {
      line(ctx, [[-9, -9], [9, 9]], c, 2.6);
      line(ctx, [[9, -9], [-9, 9]], c, 2.6);
    } else for (const dy of [-6, 0, 6]) line(ctx, [[-9, dy], [9, dy]], c, 2.6);
  }, 0, s);
}
