import { BaseScene, clamp, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { LEVELS } from './levels';
import { BigCat, MOODS, Rooftop, TOWNS } from './models';
import { choose, count, flips, moves, other, owner, spend, startBoard, targets, trick } from './sim';
import type { Board, Power, Side } from './sim';

const BLACK = '#14141c';
const WHITE = '#fafafa';
interface Flip { from: number; t: number }
interface Memory { board: Board; fish: number[]; purse: Record<Side, number> }
type Button = Power | 'undo';
const BUTTONS: readonly { id: Button; label: string }[] = [{ id: 'mouse', label: 'Ratón' }, { id: 'box', label: 'Caja' }, { id: 'undo', label: 'Deshacer' }];

/** Reversi de tejado en 3D: encierra a los gatos blancos entre los tuyos y cambiarán de bando. */
export class GatoBlancoGatoNegroScene extends BaseScene {
  readonly level;
  private readonly size: number;
  board: Board;
  readonly world: Rooftop;
  private readonly sparks: Sparks;
  private readonly hero: BigCat;
  private readonly foe: BigCat;
  private readonly show: boolean;
  private readonly flipping = new Map<number, Flip>();
  private turn: Side = 1;
  private wait = 0;
  private options: number[];
  private cursor: number | null = null;
  private last = -1;
  private note = { text: '', t: 0 };
  private fish: number[];
  private purse: Record<Side, number> = { 1: 0, 2: 0 };
  private aiming: Power | null = null;
  private memory: Memory[] = [];
  private undos: number;
  private hop: Record<Side, number> = { 1: 0, 2: 0 };
  private closed = false;
  private readonly tally = { turned: 0, corners: 0, biggest: 0, fish: 0, mouse: 0, box: 0 };
  private shot: { key: string; distance: number; shift: number } | null = null;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.level = (show ? LEVELS[4] : LEVELS.find((item) => item.id === api.level)) ?? LEVELS[0];
    this.size = this.level.size;
    this.world = new Rooftop(api.skin);
    this.sparks = new Sparks(this.world.scene, { max: 260 });
    // Entre personas, tejado limpio y sin sardinas.
    this.board = startBoard(this.size, api.versus ? [] : this.level.blocks);
    this.fish = api.versus ? [] : [...this.level.fish];
    this.purse[1] = api.versus ? 0 : api.upgrade('fish');
    this.undos = api.versus ? 0 : 1 + api.upgrade('undo');
    this.options = moves(this.board, this.size, 1);
    this.hero = new BigCat(1, api.skin);
    this.foe = new BigCat(2, LEVELS.indexOf(this.level));
    this.world.scene.add(this.hero.group, this.foe.group);
  }

  private get tall() { return this.api.view.height > this.api.view.width; }
  private get town() { return this.api.versus ? 0 : Math.floor(LEVELS.indexOf(this.level) / 4); }
  private get buttons() { return this.api.versus ? [] : BUTTONS.filter(({ id }) => id === 'undo' || this.level.fish.length > 0 || this.purse[1] > 0); }
  private get ready() { return this.flipping.size === 0 && !this.closed && this.mine(this.turn); }

  private spot(cell: number) { return { x: (cell % this.size) - (this.size - 1) / 2, z: Math.floor(cell / this.size) - (this.size - 1) / 2 }; }

  private button(i: number) {
    const { width, height, bottom } = this.api.view;
    const n = this.buttons.length;
    const w = Math.min(132, (width - 32) / Math.max(3, n));
    return { x: width / 2 + (i - (n - 1) / 2) * (w + 8), y: height - bottom - 31, w };
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type !== 'down') return;
    this.cursor = null;
    const index = this.buttons.findIndex((_, i) => Math.abs(x - this.button(i).x) < this.button(i).w / 2 && Math.abs(y - this.button(i).y) < 24);
    if (index >= 0) {
      this.press(this.buttons[index]!.id);
      return;
    }
    const at = this.world.floorAt(this.api.view, x, y, 0.1);
    if (!at) return;
    const [col, row] = [Math.round(at.x + (this.size - 1) / 2), Math.round(at.z + (this.size - 1) / 2)];
    if (col >= 0 && row >= 0 && col < this.size && row < this.size) this.tryPlay(row * this.size + col);
  }

  protected action(action: string, down: boolean) {
    if (!down) return;
    if (action === 'mouse' || action === 'box' || action === 'undo') {
      this.press(action);
      return;
    }
    const move = ({ left: -1, right: 1, up: -this.size, down: this.size } as Record<string, number>)[action];
    if (move === undefined) this.tryPlay(this.cursor ?? this.options[0] ?? 0);
    else this.cursor = this.cursor === null ? (this.options[0] ?? 0) : clamp(this.cursor + move, 0, this.board.length - 1);
  }

  private say(message: string) { this.note = { text: message, t: 1.7 }; }

  private press(id: Button) {
    if (this.api.versus || !this.ready) return;
    const { api } = this;
    if (id === 'undo') {
      const last = this.undos > 0 ? this.memory.pop() : undefined;
      if (!last) {
        api.play('hit', 1.4);
        return;
      }
      ({ board: this.board, fish: this.fish, purse: this.purse } = last);
      this.options = moves(this.board, this.size, 1);
      this.undos -= 1;
      this.aiming = null;
      this.last = -1;
      api.play('tap', 0.6);
    } else if (this.purse[1] < 1) {
      api.play('hit', 1.4);
      this.say('Te falta una sardina');
    } else {
      this.aiming = this.aiming === id ? null : id;
      api.play('tap');
      if (this.aiming) this.say(id === 'mouse' ? 'Elige un gato blanco: se vendrá contigo' : 'Elige un gato tuyo: nadie lo cambiará');
    }
  }

  private remember() {
    if (!this.api.versus) this.memory.push({ board: [...this.board], fish: [...this.fish], purse: { ...this.purse } });
  }

  private tryPlay(cell: number) {
    if (!this.ready || this.show) return;
    if (this.aiming) {
      if (!targets(this.board, this.aiming, 1).includes(cell)) {
        this.api.play('hit', 1.5);
        return;
      }
      this.remember();
      this.cast(this.aiming, cell, 1);
      this.aiming = null;
    } else if (this.options.includes(cell)) {
      if (this.sendMove(cell)) return;
      this.remember();
      this.place(cell);
    } else if (this.board[cell] === 0) this.api.play('hit', 1.5);
  }

  /** Ratón o caja: cuesta una sardina y no gasta turno. */
  private cast(power: Power, cell: number, side: Side) {
    this.purse[side] -= 1;
    if (side === 1) this.tally[power] += 1;
    this.flipping.set(cell, { from: this.board[cell]!, t: 1 });
    this.board = trick(this.board, power, cell, side);
    this.options = moves(this.board, this.size, this.turn);
    this.hop[side] = 0.8;
    const { x, z } = this.spot(cell);
    this.sparks.burst(x, 0.8, z, { count: 18, color: [TOWNS[this.town]!.accent, '#ffffff'], speed: 4, size: 0.14, up: 3 });
    this.api.play('boost', power === 'mouse' ? 1.3 : 0.8);
    this.wait = 0.8;
    if (this.options.length === 0) this.pass(this.turn);
  }

  private place(cell: number) {
    const { size } = this;
    const side = this.turn;
    const turned = flips(this.board, size, cell, side);
    this.flipping.set(cell, { from: 0, t: 1 });
    this.board = [...this.board];
    this.board[cell] = side;
    this.last = cell;
    for (const i of turned) {
      const far = Math.max(Math.abs((i % size) - (cell % size)), Math.abs(Math.floor(i / size) - Math.floor(cell / size)));
      this.flipping.set(i, { from: other(side), t: 1 + far * 0.35 });
      this.board[i] = side;
    }
    const { x, z } = this.spot(cell);
    this.sparks.burst(x, 0.3, z, { count: 10, color: ['#ffffff', '#c8ccd8'], speed: 3, size: 0.12, up: 2 });
    if (side === 1) {
      const edge = (v: number) => v === 0 || v === size - 1;
      this.tally.turned += turned.length;
      this.tally.biggest = Math.max(this.tally.biggest, turned.length);
      if (edge(cell % size) && edge(Math.floor(cell / size))) {
        this.tally.corners += 1;
        if (!this.api.versus) this.say('¡Esquina tuya para siempre!');
      }
    }
    if (turned.length > 4) this.hop[side] = 1.2;
    if (this.fish.includes(cell)) {
      this.fish = this.fish.filter((item) => item !== cell);
      this.purse[side] += 1;
      this.hop[side] = 1;
      if (side === 1) {
        this.tally.fish += 1;
        this.say(this.tally.fish === 1 ? '¡Sardina! Gástala en un ratón o una caja' : '¡Otra sardina!');
      }
      this.api.play('coin');
    } else this.api.play(turned.length > 3 ? 'coin' : 'catch', side === 1 ? 0.8 : 1.2);
    this.turn = other(side);
    this.options = moves(this.board, size, this.turn);
    this.wait = this.show ? 0.25 : 0.55;
    if (this.options.length === 0) this.pass(this.turn);
  }

  /** `side` no puede mover: pasa, y si el otro tampoco puede, se acaba. */
  private pass(side: Side) {
    this.turn = other(side);
    this.options = moves(this.board, this.size, this.turn);
    if (this.options.length > 0) this.say(this.api.versus ? `${this.api.versus.names[side]} no puede mover: pasa` : side === 2 ? `${this.level.name} no puede mover: pasa` : 'No puedes mover: pasas');
    else this.finish();
  }

  private finish() {
    const { api, level, tally } = this;
    const [mine, yours] = [count(this.board, 1), count(this.board, 2)];
    const lead = mine - yours;
    this.closed = true;
    this.hop[lead >= 0 ? 1 : 2] = 99;
    if (this.show) return;
    const stats = [{ label: 'Negros', value: String(mine) }, { label: 'Blancos', value: String(yours) }];
    if (api.versus) {
      this.end(lead ? 'Fin' : 'Empate', { delay: 1.8, winner: lead > 0 ? 1 : lead < 0 ? 2 : 0 });
      return;
    }
    api.play(lead >= 0 ? 'win' : 'lose');
    const stars = lead < 0 ? 0 : lead >= mine * 0.55 ? 3 : lead >= mine * 0.25 ? 2 : 1;
    const won = lead > 0;
    this.end(won ? 'La noche es tuya' : lead === 0 ? 'Todos los gatos son pardos' : 'Mañana será otro día', {
      delay: 2, outcome: lead >= 0 ? 'won' : 'lost', stars, stats, detail: lead < 0 ? 'Una esquina no se puede voltear nunca. Ve a por ellas.' : lead === 0 ? 'Empate exacto.' : undefined,
      coins: won ? 8 + stars * 3 + LEVELS.indexOf(level) + api.upgrade('coin') * 4 : 3,
      counts: { ...tally, wins: Number(won), lead: Math.max(0, lead), beaten: won ? Number(level.id) : 0 },
    });
  }

  protected step(dt: number) {
    if (this.flipping.size > 0 || this.closed) return;
    if (this.api.versus) {
      const cell = this.nextMove();
      if (typeof cell === 'number' && this.options.includes(cell)) this.place(cell);
      return;
    }
    if (this.turn !== 2 && !this.show) return;
    this.wait -= dt;
    if (this.wait > 0) return;
    if (this.turn === 1) {
      this.place(choose(this.board.map((v) => (v === 1 ? 2 : v === 2 ? 1 : v)), this.size, 2, 0.1, this.rng));
      return;
    }
    const treat = this.level.greedy && this.purse[2] > 0 ? spend(this.board, this.size) : null;
    if (treat) {
      this.say(`¡${this.level.name} suelta un ratón!`);
      this.cast(treat.power, treat.cell, 2);
    } else this.place(choose(this.board, this.size, this.level.depth, this.level.slip, this.rng));
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    this.note.t -= dt;
    for (const side of [1, 2] as const) this.hop[side] = Math.max(0, this.hop[side] - dt);
    for (const [cell, flip] of this.flipping) {
      flip.t -= dt * (this.show ? 3 : 3.4);
      if (flip.t <= 0) this.flipping.delete(cell);
    }
    if (this.show && this.closed && this.hop[1] < 96 && this.hop[2] < 96) {
      this.closed = false;
      this.hop = { 1: 0, 2: 0 };
      this.board = startBoard(this.size);
      this.fish = [...this.level.fish];
      this.turn = 1;
      this.options = moves(this.board, this.size, 1);
    }
  }

  override hud() {
    const { board, purse } = this;
    if (this.api.versus) return this.versusHud(this.turn, (side) => String(count(board, side)));
    return [{ label: 'Negros', value: String(count(board, 1)), hot: this.turn === 1 && !this.over }, { label: this.level.name, value: String(count(board, 2)), hot: this.turn === 2 && !this.over }, ...(this.level.fish.length > 0 || purse[1] > 0 ? [{ label: 'Sardinas', value: `${purse[1]} · ${purse[2]}` }] : [])];
  }

  private city(time: number) {
    const { bits } = this.world;
    const { accent, wall, roof, edge, tiles } = TOWNS[this.town]!;
    const half = this.size / 2;
    bits.slab.put(0, -0.55, 0, { sx: this.size + 0.7, sy: 0.7, sz: this.size + 0.7, color: edge });
    bits.slab.put(0, -0.3, 0, { sx: this.size + 1, sy: 0.18, sz: this.size + 1, color: accent });
    bits.slab.put(0, -5.4, 0, { sx: this.size + 0.2, sy: 9, sz: this.size + 0.2, color: wall });
    // Los tejados de alrededor, más bajos que el nuestro.
    let n = 0;
    for (let row = -3; row <= 2; row++) for (let col = -3; col <= 3; col++) {
      const [x, z] = [col * 4.6 + (row & 1) * 1.6, row * 4.7 - 0.6];
      if (Math.abs(x) < half + 2.4 && Math.abs(z) < half + 2.4) continue;
      if (n >= 30) break;
      const y = -3.4 - ((col * 7 + row * 13 + 90) % 5) * 0.5 - (row > 0 ? 1.6 : 0);
      bits.house.put(x, y, z, { color: wall, s: 1.05 });
      bits.windows.put(x, y, z, { color: (col * 3 + row * 5 + 60) % 4 ? accent : '#30354a', s: 1.05 });
      bits.roof.put(x, y, z, { color: roof, s: 1.05 });
      n += 1;
    }
    bits.slab.put(0, -10.4, 0, { sx: 120, sy: 0.4, sz: 120, color: edge });
    bits.moon.put(this.tall ? 5 : 11, 4, -24, { color: this.town === 3 ? '#fff6d0' : '#f4f6ff', s: 1.1 });
    for (let i = 0; i < 40; i++) bits.lamp.put((i - 20) * 0.9, 1.4 + Math.sin(i * 1.1) * 0.25 + Math.abs((i % 13) - 6) * 0.13, -half - 3.4, { color: i % 2 ? accent : '#ffffff', s: 0.7 + Math.sin(time * 3 + i) * 0.12 });
    if (this.town === 1) for (let i = 0; i < 64; i++) {
      const t = (time * (0.06 + (i % 5) * 0.01) + i / 64) % 1;
      bits.snow.put(((i * 7.7) % 22) - 11 + Math.sin(time + i) * 0.5, 7 - t * 11, ((i * 5.3) % 16) - 8, { s: 0.8 + (i % 3) * 0.3 });
    }
    this.board.forEach((cell, i) => {
      const { x, z } = this.spot(i);
      const color = tiles[(i + Math.floor(i / this.size)) % 2]!;
      bits.tile.put(x, 0, z, { color });
      if (cell !== 3) return;
      bits.chimney.put(x, 0, z);
      for (let k = 0; k < 3; k++) {
        const t = (time * 0.35 + k / 3 + i * 0.13) % 1;
        bits.puff.put(x + Math.sin(time + k + i) * 0.1 + t * 0.4, 1.2 + t * 1.3, z, { s: 0.4 + t * 0.9 });
      }
    });
    for (const i of this.fish) {
      const { x, z } = this.spot(i);
      bits.fish.put(x, 0.36 + Math.sin(time * 3 + i) * 0.06, z, { ry: time * 1.4, rz: 0.2, s: 1.45 });
    }
  }

  private cats(time: number) {
    const { bits } = this.world;
    const { board, flipping, aiming } = this;
    const { accent } = TOWNS[this.town]!;
    board.forEach((now, i) => {
      const { x, z } = this.spot(i);
      const flip = flipping.get(i);
      const t = flip ? clamp(flip.t, 0, 1) : 0;
      const shown = flip && t > 0.5 ? flip.from : now;
      if (shown === 0 || shown === 3) return;
      const side = owner(shown);
      const leap = flip ? Math.sin(t * Math.PI) : 0;
      const win = this.closed && this.hop[side as Side] > 0 ? Math.abs(Math.sin(time * 7 + i)) * 0.3 : 0;
      const sway = Math.sin(time * 1.6 + i * 1.9) * 0.05;
      // Da una voltereta en el aire y cae del otro color.
      const s = flip && flip.from === 0 ? 1 - t * 0.5 : 1;
      (side === 1 ? bits.black : bits.white).put(x, leap * 1.15 + win, z, { ry: sway + (flip ? t * Math.PI * 2 : 0), rx: flip && flip.from !== 0 ? -t * Math.PI * 2 : 0, s, sy: s * (1 + Math.sin(time * 2.4 + i) * 0.015) });
      if (now > 3) bits.box.put(x, t * 1.5, z);
    });
    if (this.last >= 0) {
      const { x, z } = this.spot(this.last);
      bits.ring.put(x, 0.03, z, { color: accent });
    }
    if (!this.ready || this.over || this.show) return;
    if (aiming) {
      for (const i of targets(board, aiming, 1)) {
        const { x, z } = this.spot(i);
        bits.ring.put(x, 0.06 + Math.sin(time * 6 + i) * 0.03, z, { color: accent, s: 0.95 + Math.sin(time * 6) * 0.04 });
      }
      if (aiming === 'mouse') bits.mouse.put(Math.sin(time * 1.3) * this.size * 0.45, 0, this.size / 2 + 0.25, { ry: Math.cos(time * 1.3) > 0 ? 1.57 : -1.57, s: 1.4 });
      return;
    }
    for (const i of this.options) {
      const { x, z } = this.spot(i);
      bits.paw.put(x, 0.06, z, { color: this.turn === 1 ? BLACK : '#ffffff', s: 1.25 + Math.sin(time * 4 + i) * 0.1 });
    }
    if (this.cursor !== null) {
      const { x, z } = this.spot(this.cursor);
      bits.ring.put(x, 0.12, z, { color: '#ffffff', s: 1.04 });
    }
  }

  private watchers(time: number) {
    const half = this.size / 2;
    const { bits } = this.world;
    for (const side of [1, 2] as const) {
      const { group } = side === 1 ? this.hero : this.foe;
      const k = side === 1 ? -1 : 1;
      const [x, z] = this.tall ? [k * half * 0.56, -half - 1.4] : [k * (half + 1.9), -0.6];
      const active = this.turn === side && !this.closed;
      const s = this.tall ? 1.7 : 2.5;
      const jump = this.hop[side] > 0 ? Math.abs(Math.sin(time * 9)) * 0.4 : 0;
      bits.perch.put(x, 0, z, { s: this.tall ? 0.85 : 1.15, color: active ? TOWNS[this.town]!.accent : '#c8ccd8' });
      group.position.set(x, 0.12 + jump, z);
      group.rotation.set(0, -k * (this.tall ? 0.25 : 0.5) + Math.sin(time * 0.9 + k) * 0.1, active ? Math.sin(time * 5) * 0.05 : 0);
      group.scale.set(s, s * (1 + Math.sin(time * 2.2 + k) * 0.015), s);
    }
  }

  /** Busca la distancia a la que cabe todo lo que importa entre el marcador y los botones. */
  private aim(view: View, jx: number, jy: number) {
    const { world, tall, api } = this;
    const half = this.size / 2;
    const top = view.top + (api.party ? 34 : 0) + 4;
    const low = view.height - view.bottom - (this.buttons.length > 0 ? 60 : 8);
    const key = `${view.width}|${view.height}|${view.top}|${view.bottom}`;
    const look = (distance: number, shift: number) => world.aim(view, 30, [jx, distance * (tall ? 0.86 : 0.8) + jy, distance * (tall ? 0.52 : 0.6) + shift], [jx, jy, shift], true);
    if (this.shot?.key !== key) {
      const points = [...[-1, 1].flatMap((k) => [[k * (half + 0.5), -0.3, half + 0.5], [k * (half + 0.5), 1, -half - 0.5]]), ...(tall ? [[0, 2, -half - 1.4]] : [[-half - 3, 1, 0], [half + 3, 1, 0], [half + 2, 2.7, -0.6]])] as [number, number, number][];
      let [distance, shift] = [8, 0];
      for (let i = 0; i < 90; i++) {
        look(distance, shift);
        const spots = points.map((p) => world.project(view, ...p)).map(({ x, y }) => [x, y] as const);
        const [y0, y1] = [Math.min(...spots.map((p) => p[1])), Math.max(...spots.map((p) => p[1]))];
        const [x0, x1] = [Math.min(...spots.map((p) => p[0])), Math.max(...spots.map((p) => p[0]))];
        const unit = world.project(view, 1, 0, 0).x - world.project(view, 0, 0, 0).x;
        shift += (((y0 + y1) / 2 - (top + low) / 2) / unit) * 0.8;
        if (y1 - y0 > low - top || x1 - x0 > view.width - 8) distance += 0.25;
        else if (i > 6 && Math.abs((y0 + y1) / 2 - (top + low) / 2) < 3) break;
      }
      this.shot = { key, distance, shift };
    }
    look(this.shot.distance, this.shot.shift);
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, time } = this;
    const mood = MOODS[this.town]!;
    world.blend(mood, mood, 0);
    world.begin();
    this.city(time);
    this.cats(time);
    this.watchers(time);
    world.flush();
    this.sparks.render();
    world.light(0, 0, 0);
    const jolt = this.shake.offset();
    if (this.show) {
      if (this.tall) world.aim(view, 32, [-3, 9.5, 14.5], [0, -0.2, 0], true);
      else world.aim(view, 32, [-5.4, 5.6, 11.6], [-1.6, 0.4, -0.3], true);
      return;
    }
    this.aim(view, jolt.x * 0.01, jolt.y * 0.01);
    if (this.api.upgrade('eye') > 0 && this.ready && !this.aiming && !this.over) for (const i of this.options) {
      const { x, z } = this.spot(i);
      const spot = world.project(view, x + 0.28, 0, z + 0.3);
      text(ctx, String(flips(this.board, this.size, i, this.turn).length), spot.x, spot.y, 14, BLACK);
    }
    this.panel(ctx, view);
    this.popups.render(ctx);
  }

  private panel(ctx: CanvasRenderingContext2D, view: View) {
    const { accent } = TOWNS[this.town]!;
    this.buttons.forEach(({ id, label }, i) => {
      const { x, y, w } = this.button(i);
      const live = this.ready && this.turn === 1 && (id === 'undo' ? this.undos > 0 && this.memory.length > 0 : this.purse[1] > 0);
      roundRect(ctx, x - w / 2, y - 22, w, 44, 8, BLACK);
      roundRect(ctx, x - w / 2 + 3, y - 19, w - 6, 38, 6, this.aiming === id ? accent : live ? WHITE : '#6a6f80');
      text(ctx, label, x, y - 5, Math.min(17, w / 7), live ? BLACK : '#c8ccd8');
      text(ctx, id === 'undo' ? `quedan ${this.undos}` : '1 sardina', x, y + 11, 11, live ? '#5a5f70' : '#b0b4c4');
    });
    const intro = !this.api.versus && this.time < 3.2;
    if (this.note.t <= 0 && !intro) return;
    const message = this.note.t > 0 ? this.note.text : this.level.line;
    const left = this.note.t > 0 ? this.note.t : 3.2 - this.time;
    const w = Math.min(view.width - 20, message.length * 10 + 40);
    const y = view.top + (this.api.party ? 60 : 30);
    ctx.save();
    ctx.globalAlpha = clamp(left * 4, 0, 1);
    roundRect(ctx, view.width / 2 - w / 2, y - 22, w, 44, 6, BLACK);
    roundRect(ctx, view.width / 2 - w / 2 + 4, y - 18, w - 8, 36, 4, WHITE);
    text(ctx, message, view.width / 2, y + 1, Math.min(18, (w - 24) / (message.length * 0.54)), BLACK);
    ctx.restore();
  }
}
