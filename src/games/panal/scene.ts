import { BaseScene, clamp, damp, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { BAG } from './bag';
import { AROUND, Hive } from './hive';
import type { Cell, HiveEvent } from './hive';
import { LEVELS, ZONES } from './levels';
import { Apiary, Bee, FIELDS, MOODS } from './models';

const DARK = '#3d2205';
const HONEY = '#ffb81c';
const CREAM = '#fff4d2';
const NUMBERS = ['', '#1f6f9a', '#2f7a3e', '#c0361f', '#6a3a94', '#8a4b00', '#111111'] as const;
const ROOT = Math.sqrt(3);
/** Segundos con el dedo quieto para marcar una celda. */
const HOLD = 0.36;
type Tool = 'open' | 'mark' | 'scout';
const TOOLS: readonly { id: Tool; label: string }[] = [{ id: 'open', label: 'Destapar' }, { id: 'mark', label: 'Marcar' }, { id: 'scout', label: 'Pista' }];
const place = (q: number, r: number) => ({ x: ROOT * (q + r / 2), z: r * 1.5 });

/** Panal en 3D: cada número cuenta las avispas de alrededor. Se resuelve siempre con lógica. */
export class PanalScene extends BaseScene {
  readonly level;
  hive: Hive;
  readonly world: Apiary;
  private readonly sparks: Sparks;
  private readonly bee: Bee;
  private readonly show: boolean;
  private marking = false;
  private scouts: number;
  private asked = 0;
  private press: { cell: Cell; t: number; done: boolean } | null = null;
  private cursor: Cell | null = null;
  /** Tapas que saltan por el aire. */
  private lids: { x: number; z: number; t: number; delay: number; spin: number }[] = [];
  private readonly shown: number[];
  private readonly half: { x: number; z: number };
  private readonly fly = { x: 0, z: 0, y: 1.6, tx: 0, tz: 0, busy: 0, ry: 0 };
  private note = { text: '', t: 0 };
  private joy = 0;
  private wait = 0.8;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.level = (show ? LEVELS[4] : LEVELS.find((item) => item.id === api.level)) ?? LEVELS[0];
    this.hive = this.build();
    this.shown = this.hive.cells.map(() => 0);
    this.world = new Apiary();
    this.sparks = new Sparks(this.world.scene, { max: 320 });
    const skin = BAG.skins.find(({ id }) => id === api.skin) ?? BAG.skins[0]!;
    this.bee = new Bee(skin.id, skin.colors);
    this.world.scene.add(this.bee.group);
    this.scouts = 1 + api.upgrade('scout');
    const spots = this.hive.cells.map(({ q, r }) => place(q, r));
    const edge = 'lines' in this.level ? 0.9 : 0;
    this.half = { x: Math.max(...spots.map(({ x }) => x)) + 1.1 + edge, z: Math.max(...spots.map(({ z }) => z)) + 1.2 + edge * 0.8 };
  }

  private get tall() { return this.api.view.height > this.api.view.width; }
  private build() { return new Hive({ ...this.level, jars: 2 + this.api.upgrade('jar') }, this.rng, 3 + this.api.upgrade('suit')); }

  private tool(i: number) {
    const { width, height, bottom } = this.api.view;
    return this.tall ? { x: width / 2 + (i - 1) * 134, y: height - bottom - 32, w: 126 } : { x: width - 74, y: height / 2 + (i - 1) * 62, w: 128 };
  }

  private pick(x: number, y: number) {
    const at = this.world.floorAt(this.api.view, x, y, 0.3);
    if (!at) return null;
    return this.hive.cells.find(({ q, r }) => Math.hypot(place(q, r).x - at.x, place(q, r).z - at.z) < 0.9) ?? null;
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (this.show) return;
    if (type === 'down') {
      const index = TOOLS.findIndex((_, i) => Math.abs(x - this.tool(i).x) < this.tool(i).w / 2 && Math.abs(y - this.tool(i).y) < 28);
      if (index >= 0) {
        this.choose(TOOLS[index]!.id);
        return;
      }
      const cell = this.pick(x, y);
      this.cursor = null;
      this.press = cell ? { cell, t: 0, done: false } : null;
    } else if (type === 'move') {
      if (this.press && this.pick(x, y) !== this.press.cell) this.press = null;
    } else {
      if (type === 'up' && this.press && !this.press.done) this.use(this.press.cell, this.marking);
      this.press = null;
    }
  }

  protected action(action: string, down: boolean) {
    if (!down) return;
    if (action === 'scout') {
      this.choose('scout');
      return;
    }
    const move = ({ left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] } as Record<string, [number, number]>)[action];
    const now = this.cursor ?? this.hive.cells[this.hive.at(0, 0) ?? Math.floor(this.hive.cells.length / 2)]!;
    if (move) this.cursor = this.hive.cells[this.hive.at(now.q + move[0], now.r + move[1]) ?? now.id]!;
    else this.use(now, action === 'mark' || this.marking);
  }

  private say(message: string) { this.note = { text: message, t: 2 }; }

  private choose(tool: Tool) {
    if (this.over || this.hive.over) return;
    this.api.play('tap');
    if (tool !== 'scout') {
      this.marking = tool === 'mark';
      return;
    }
    if (this.scouts < 1) {
      this.say('Ya no quedan pistas en este panal');
      return;
    }
    const id = this.hive.hint();
    if (id < 0) return;
    this.scouts -= 1;
    this.asked += 1;
    const cell = this.hive.cells[id]!;
    if (cell.mark) this.hive.toggle(id);
    this.api.play('boost');
    this.use(cell, false);
  }

  private use(cell: Cell, mark: boolean) {
    if (this.over || this.hive.over) return;
    const { x, z } = place(cell.q, cell.r);
    [this.fly.tx, this.fly.tz, this.fly.busy] = [x, z, 1.1];
    if (mark) {
      if (this.hive.toggle(cell.id)) this.api.play('tap', cell.mark ? 1.5 : 0.8);
      return;
    }
    if (!this.hive.open(cell.id) && !cell.open) this.api.play('hit', 1.6);
    for (const event of this.hive.events.splice(0)) this.react(event);
  }

  private react(event: HiveEvent) {
    const { api, hive, sparks } = this;
    if (event.type === 'open') {
      const first = hive.cells[event.cells[0]!]!;
      const from = place(first.q, first.r);
      for (const id of event.cells) {
        const { x, z } = place(hive.cells[id]!.q, hive.cells[id]!.r);
        this.lids.push({ x, z, t: 0, delay: Math.hypot(x - from.x, z - from.z) * 0.035, spin: this.rng() * 6 });
      }
      api.play(event.cells.length > 3 ? 'coin' : 'catch', 0.9 + Math.min(event.cells.length, 20) * 0.02);
      return;
    }
    if (event.type === 'jar' || event.type === 'sting') {
      const { x, z } = place(hive.cells[event.cell]!.q, hive.cells[event.cell]!.r);
      if (event.type === 'jar') {
        sparks.burst(x, 0.6, z, { count: 18, color: [HONEY, '#ffe8a0'], speed: 5, size: 0.2, up: 5 });
        api.play('coin', 1.3);
        return;
      }
      this.lids.push({ x, z, t: 0, delay: 0, spin: 1 });
      sparks.burst(x, 0.6, z, { count: 26, color: ['#ff5a3a', DARK, '#ffd23f'], speed: 7, size: 0.2, up: 5 });
      this.shake.add(12);
      api.play('hit');
      this.say(hive.stings < hive.lives ? `¡Ay! Te quedan ${hive.lives - hive.stings}` : '¡Ay, ay, ay!');
      return;
    }
    const won = event.type === 'won';
    const stars = won ? (hive.stings === 0 ? 3 : hive.stings === 1 ? 2 : 1) : 0;
    this.joy = won ? 99 : 0;
    api.play(won ? 'win' : 'lose');
    if (won) sparks.burst(0, 1, 0, { count: 90, color: [HONEY, '#ffe8a0', '#ff8a9a', '#ffffff'], speed: 11, size: 0.25, up: 9 });
    if (this.show) return;
    this.end(won ? '¡Miel para todos!' : 'Demasiados picotazos', {
      delay: 2.2, outcome: won ? 'won' : 'lost', stars, detail: won ? undefined : 'Marca con una hoja las celdas en las que sospeches.',
      stats: [{ label: 'Picotazos', value: String(hive.stings) }, { label: 'Tarros', value: String(hive.jars) }],
      coins: hive.jars * 2 + (won ? 5 + stars * 4 + Math.floor(Number(this.level.id) / 2) + api.upgrade('coin') * 4 : 1),
      counts: { wins: Number(won), jars: hive.jars, cells: hive.cells.filter((cell) => cell.open && !cell.wasp).length, clean: Number(won && hive.stings === 0), alone: Number(won && this.asked === 0), hive: won ? Number(this.level.id) : 0 },
    });
  }

  protected step(dt: number) {
    const { press } = this;
    if (this.show) {
      this.wait -= dt;
      if (this.wait > 0) return;
      this.wait = 0.7;
      if (this.hive.over) {
        this.hive = this.build();
        this.joy = 0;
        this.shown.fill(0);
        return;
      }
      this.use(this.hive.cells[this.hive.hint()]!, false);
      if (this.hive.over) this.wait = 3;
      return;
    }
    if (!press || press.done) return;
    press.t += dt;
    if (press.t < HOLD) return;
    press.done = true;
    this.use(press.cell, true);
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    this.note.t -= dt;
    for (const lid of this.lids) {
      if (lid.delay > 0) lid.delay -= dt;
      else lid.t += dt * 1.7;
    }
    this.lids = this.lids.filter(({ t }) => t < 1);
    this.hive.cells.forEach((cell, i) => { this.shown[i] = damp(this.shown[i]!, cell.open ? 1 : 0, 7, dt); });
    const { fly, time } = this;
    fly.busy -= dt;
    const home = fly.busy <= 0;
    const [tx, tz] = home ? (this.tall ? [-this.half.x * 0.45 + Math.sin(time * 0.8) * 1.5, -this.half.z - 1.9] : [-this.half.x - 1.4, Math.sin(time * 0.7) * 2.4]) : [fly.tx - 0.2, fly.tz - 0.7];
    const [px, pz] = [fly.x, fly.z];
    fly.x = damp(fly.x, tx, home ? 2.4 : 7, dt);
    fly.z = damp(fly.z, tz, home ? 2.4 : 7, dt);
    fly.y = damp(fly.y, home ? 1.7 : 1.1, 5, dt);
    const moving = Math.hypot(fly.x - px, fly.z - pz) > dt * 1.5;
    const want = moving && dt > 0 ? clamp((fly.x - px) / dt * 0.12, -1.2, 1.2) : this.tall ? 0.1 : 0.5;
    fly.ry = damp(fly.ry, want, 6, dt);
  }

  override hud() {
    const { hive } = this;
    const left = hive.lives - hive.stings;
    return [{ label: ZONES[this.level.zone]!, value: this.level.name }, { label: 'Avispas', value: String(hive.left) }, { label: 'Vidas', value: '●'.repeat(Math.max(0, left)) || '–', hot: left === 1 }];
  }

  private field(time: number) {
    const { bits } = this.world;
    const { ground, petal, tree, fruit } = FIELDS[this.level.zone]!;
    const { x: w, z: h } = this.half;
    bits.ground.put(0, -1.9, 0, { color: ground });
    for (let i = 0; i < 150; i++) {
      const [x, z] = [((i * 73) % 151) / 151 * 46 - 23, ((i * 41) % 149) / 149 * 40 - 22];
      if (Math.abs(x) < w + 0.4 && Math.abs(z) < h + 0.4) continue;
      bits.stem.put(x, -1.7, z, { s: 1 + (i % 4) * 0.22, rz: Math.sin(time * 1.4 + i) * 0.08, color: petal[i % 2] });
    }
    for (let i = 0; i < 11; i++) {
      const [x, z] = i < 7 ? [(i - 3) * 5.6, -h - 7 - (i % 2) * 2.6] : [(i % 2 ? -1 : 1) * (w + 6.5), (i - 9) * 5 + 1];
      bits.tree.put(x, -1.8, z, { s: 1 + (i % 3) * 0.16, ry: i, color: tree });
      for (let k = 0; k < 5; k++) bits.fruit.put(x + Math.sin(k * 1.9 + i) * 1.4, 1 + (k % 3) * 0.7, z + 1 + Math.cos(k * 1.9) * 0.4, { color: fruit });
    }
    bits.house.put(this.tall ? w * 0.5 : w + 3.6, -1.1, this.tall ? -h - 2.6 : -h * 0.5, { s: 1.25, ry: -0.3 });
    for (let i = 0; i < 34; i++) bits.speck.put(((i * 7.7) % 30) - 15 + Math.sin(time * 0.6 + i) * 1.2, 0.8 + ((i * 3.1) % 4) + Math.sin(time + i * 2) * 0.4, ((i * 5.3) % 24) - 12, { color: petal[i % 2] });
  }

  private comb(time: number) {
    const { bits } = this.world;
    const { hive, press, lids } = this;
    for (const cell of hive.cells) {
      const { x, z } = place(cell.q, cell.r);
      const shown = this.shown[cell.id]!;
      bits.wall.put(x, 0, z, { color: '#b86a10' });
      if (!cell.open) {
        const held = press?.cell === cell ? Math.min(1, press.t / HOLD) : 0;
        const wave = this.joy ? Math.max(0, Math.sin(time * 5 - Math.hypot(x, z) * 0.5)) * 0.4 : 0;
        bits.wax.put(x, wave - held * 0.16, z, { color: cell.mark ? '#c8dc8a' : (cell.q - cell.r + 30) % 3 ? '#f0a41c' : '#f8b02a' });
        if (cell.mark) bits.leaf.put(x, 0.5 + wave - held * 0.16, z, { ry: Math.sin(time * 2 + cell.id) * 0.1, s: 1.15 });
        if (this.cursor === cell) bits.ring.put(x, 0.44, z, { color: '#ffffff' });
        continue;
      }
      bits.pit.put(x, 0, z);
      if (cell.wasp) {
        bits.alarm.put(x, 0, z);
        bits.wasp.put(x, 0.1 + Math.abs(Math.sin(time * 9 + cell.id)) * 0.25 * shown, z, { s: 1.15 * shown + 0.01, ry: Math.sin(time * 7 + cell.id) * 0.35, rx: -0.5 });
      } else if (cell.pollen) bits.pollen.put(x, 0, z, { s: 0.6 + shown * 0.4 });
      else if (cell.near === 0) bits.honey.put(x, 0, z, { s: shown });
      if (cell.jar && !cell.wasp) bits.jar.put(x + (cell.near ? 0.42 : 0), 0.05 + Math.sin(shown * Math.PI) * 1.2, z - (cell.near ? 0.3 : 0), { s: cell.near ? 0.62 : 1, rx: -0.2, ry: Math.sin(time + cell.id) * 0.3 });
      if (this.cursor === cell) bits.ring.put(x, 0.12, z, { color: '#c0361f' });
    }
    for (const { q, r, way, cells, count } of hive.lines) {
      const { x, z } = place(q, r);
      const [dq, dr] = AROUND[way]!;
      const step = place(dq, dr);
      const ry = Math.atan2(step.x, step.z);
      bits.sign.put(x, 0, z, { ry });
      const left = count - cells.filter((id) => hive.cells[id]!.mark || (hive.cells[id]!.open && hive.cells[id]!.wasp)).length;
      const near = this.cursor ? cells.includes(this.cursor.id) : this.press ? cells.includes(this.press.cell.id) : false;
      if (near) bits.beam.put(x, 0.5, z, { ry, sz: cells.length * ROOT, color: left === 0 ? '#8ae04a' : '#ffffff' });
    }
    for (const { x, z, t, delay, spin } of lids) {
      if (delay > 0) bits.wax.put(x, 0, z, { color: '#f8b02a' });
      else bits.wax.put(x + Math.sin(spin) * t * 2.2, Math.sin(t * Math.PI) * 2.4 + 0.1, z + Math.cos(spin) * t * 1.6, { rx: t * 7, rz: spin * t, s: 1 - t, color: '#f8b02a' });
    }
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, time, tall, api, fly, half } = this;
    const mood = MOODS[this.level.zone]!;
    world.blend(mood, mood, 0);
    world.begin();
    this.field(time);
    this.comb(time);
    world.flush();
    const { group, wings } = this.bee;
    const dance = this.joy ? Math.sin(time * 8) * 0.5 : 0;
    group.position.set(fly.x, fly.y + Math.sin(time * 4) * 0.12 + Math.abs(dance), fly.z);
    group.rotation.set(-0.35, fly.ry + (this.joy ? time * 5 : 0), Math.sin(time * 3) * 0.06);
    group.scale.setScalar(tall ? 1.5 : 1.75);
    wings.forEach((wing, i) => { wing.rotation.z = (i ? 1 : -1) * (0.25 + Math.sin(time * 60) * 0.5); });
    this.sparks.render();
    world.light(0, 0, 0);
    const jolt = this.shake.offset();
    const [jx, jy] = [jolt.x * 0.02, jolt.y * 0.02];
    if (this.show) {
      if (tall) world.aim(view, 34, [-3, 15, 14], [0, 0, 0], true);
      else world.aim(view, 32, [-7, 9.6, 13.5], [-2.2, 0, 0.2], true);
      return;
    }
    const free = { top: view.top + (api.party ? 40 : 6), low: view.height - view.bottom - (tall ? 64 : 12) };
    const side = tall ? half.x : half.x + 3.1;
    const points: [number, number, number][] = [[-side, 0, 0], [side, 0, 0], [0, 0, half.z], [0, 0.5, -half.z], ...(tall ? [[0, 1.8, -half.z - 1.6] as [number, number, number]] : [])];
    world.frame(view, 28, free, points, (d, s) => [[jx, d * 0.87 + jy, d * 0.5 + s], [jx, jy, s]]);
    this.overlay(ctx, view);
  }

  private overlay(ctx: CanvasRenderingContext2D, view: View) {
    const { world, hive, time } = this;
    const unit = world.project(view, 0.5, 0, 0).x - world.project(view, -0.5, 0, 0).x;
    for (const cell of hive.cells) {
      if (!cell.open || cell.wasp || cell.pollen || cell.near === 0 || this.shown[cell.id]! < 0.3) continue;
      const { x, z } = place(cell.q, cell.r);
      const spot = world.project(view, x - (cell.jar ? 0.15 : 0), 0.1, z + (cell.jar ? 0.12 : 0));
      text(ctx, String(cell.near), spot.x, spot.y + unit * 0.05, unit * 1.05 * Math.min(1, this.shown[cell.id]! * 1.2), NUMBERS[cell.near]!);
    }
    for (const line of hive.lines) {
      const { x, z } = place(line.q, line.r);
      const spot = world.project(view, x, 0.3, z);
      text(ctx, String(line.count), spot.x, spot.y + unit * 0.04, unit * 0.72, DARK);
    }
    TOOLS.forEach(({ id, label }, i) => {
      const { x, y, w } = this.tool(i);
      const on = id === 'scout' ? false : (id === 'mark') === this.marking;
      roundRect(ctx, x - w / 2, y - 26, w, 52, 26, DARK);
      roundRect(ctx, x - w / 2 + 4, y - 22, w - 8, 44, 22, on ? HONEY : id === 'scout' && this.scouts > 0 ? '#bfe87a' : CREAM);
      text(ctx, id === 'scout' ? `${label} · ${this.scouts}` : label, x, y + 2, 19, DARK);
    });
    const tips: Record<string, string> = { 1: 'Toca una celda. El número cuenta las avispas de al lado', 2: 'Mantén pulsado para marcar una avispa con una hoja', 3: 'Toca un número con sus avispas marcadas y se abre el resto', 6: 'Los carteles del borde cuentan las avispas de toda la fila', 11: 'El polen tapa el número: esa celda no da pista' };
    const intro = tips[this.level.id];
    const message = this.note.t > 0 ? this.note.text : intro && time < 6 ? intro : '';
    if (!message) return;
    const wide = Math.min(view.width - 16, message.length * 9 + 40);
    const y = view.top + (this.api.party ? 58 : 24);
    ctx.save();
    ctx.globalAlpha = clamp((this.note.t > 0 ? this.note.t : 6 - time) * 4, 0, 1);
    roundRect(ctx, view.width / 2 - wide / 2, y - 21, wide, 42, 21, DARK);
    roundRect(ctx, view.width / 2 - wide / 2 + 3, y - 18, wide - 6, 36, 18, CREAM);
    text(ctx, message, view.width / 2, y + 2, Math.min(18, (wide - 30) / (message.length * 0.47)), DARK);
    ctx.restore();
  }
}
