import { BaseScene, clamp, damp, lerp, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { LEVELS } from './levels';
import { Champion, MOODS, Rival, Temple, TEMPLES } from './models';
import { choose, COLS, COST, emptyBoard, landing, plan, ROWS, threats, topOf, winner } from './sim';
import type { Board, Power, Side } from './sim';

const NIGHT = '#241a52';
const GOLD = '#ffc82e';
const SILVER = '#dfe6f5';
interface Falling { col: number; row: number; side: Side; y: number; v: number; bounced: boolean }
interface Memory { board: Board; gems: number[]; charges: Record<Side, number> }
type Button = Power | 'undo';
const BUTTONS: readonly { id: Button; label: string }[] = [{ id: 'comet', label: 'Cometa' }, { id: 'eclipse', label: 'Eclipse' }, { id: 'undo', label: 'Deshacer' }];

/** Cuatro en línea en 3D: tus soles contra las lunas de dieciséis rivales. */
export class CuatroLunasScene extends BaseScene {
  readonly level;
  readonly board: Board = emptyBoard();
  readonly world: Temple;
  private readonly sparks: Sparks;
  private readonly rival: Rival;
  private readonly champion: Champion;
  private readonly show: boolean;
  private falling: Falling | null = null;
  private turn: Side = 1;
  private wait = 0;
  private hover = 3;
  private aiming: Power | null = null;
  private strike: { col: number; power: Power; side: Side; t: number } | null = null;
  private line: number[] | null = null;
  private gems: number[];
  private charges: Record<Side, number> = { 1: 0, 2: 0 };
  private memory: Memory[] = [];
  private undos: number;
  private moves = 0;
  private readonly counts = { drops: 0, gems: 0, comet: 0, eclipse: 0 };
  private undone = 0;
  private mood: Record<Side, number> = { 1: 0, 2: 0 };
  private squash: Record<number, number> = {};
  private result: Side | 0 | null = null;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.world = new Temple(api.skin);
    this.sparks = new Sparks(this.world.scene, { max: 300 });
    this.level = (show ? LEVELS[4] : LEVELS.find((item) => item.id === api.level)) ?? LEVELS[0];
    this.undos = api.versus ? 0 : 1 + api.upgrade('undo');
    // En un duelo entre personas el tablero va limpio y sin poderes.
    this.gems = api.versus ? [] : [...this.level.gems];
    if (!api.versus) {
      for (const cell of this.level.blocks) this.board[cell] = 3;
      this.charges[1] = api.upgrade('charge');
    }
    this.rival = new Rival(LEVELS.indexOf(this.level));
    this.champion = new Champion(api.skin);
    this.world.scene.add(this.rival.group, this.champion.group);
  }

  private get tall() { return this.api.view.height > this.api.view.width; }
  private get room() { return this.api.versus ? 3 : Math.floor(LEVELS.indexOf(this.level) / 4); }
  private get quiet() { return !this.falling && !this.strike && this.result === null; }
  private get buttons() { return this.api.versus ? [] : BUTTONS.filter(({ id }) => id === 'undo' || this.level.gems.length > 0 || this.charges[1] > 0); }

  private spot(col: number, row: number) { return { x: col - 3, y: 2.5 - row }; }

  private button(i: number) {
    const { width, height, bottom } = this.api.view;
    const n = this.buttons.length;
    const w = Math.min(136, (width - 32) / Math.max(3, n));
    return { x: width / 2 + (i - (n - 1) / 2) * (w + 8), y: height - bottom - 32, w };
  }

  protected pointer({ type, x, y }: PointerInput) {
    const { view } = this.api;
    const index = this.buttons.findIndex((_, i) => Math.abs(x - this.button(i).x) < this.button(i).w / 2 && Math.abs(y - this.button(i).y) < 25);
    if (index >= 0) {
      if (type === 'up') this.press(this.buttons[index]!.id);
      return;
    }
    const [a, b] = [this.world.project(view, 0, 0, 0.3).x, this.world.project(view, 1, 0, 0.3).x];
    this.hover = clamp(Math.round((x - a) / (b - a || 1)) + 3, 0, COLS - 1);
    if (type === 'up') this.choose(this.hover);
  }

  protected action(action: string, down: boolean) {
    if (!down) return;
    if (action === 'left') this.hover = Math.max(0, this.hover - 1);
    else if (action === 'right') this.hover = Math.min(COLS - 1, this.hover + 1);
    else if (action === 'comet' || action === 'eclipse' || action === 'undo') this.press(action);
    else this.choose(this.hover);
  }

  private press(id: Button) {
    if (this.api.versus || !this.quiet || this.turn !== 1) return;
    if (id === 'undo') {
      const last = this.memory.pop();
      if (!last || this.undos < 1) {
        if (last) this.memory.push(last);
        this.api.play('hit', 1.4);
        return;
      }
      last.board.forEach((value, i) => { this.board[i] = value; });
      this.gems = last.gems;
      this.charges = last.charges;
      this.undos -= 1;
      this.undone += 1;
      this.moves = Math.max(0, this.moves - 1);
      this.aiming = null;
      this.api.play('tap', 0.6);
    } else if (this.charges[1] >= COST[id]) {
      this.aiming = this.aiming === id ? null : id;
      this.api.play('tap');
    } else {
      this.api.play('hit', 1.4);
      this.say(`Te faltan estrellas: cuesta ${COST[id]}`);
    }
  }

  private say(message: string) { this.popups.add(this.api.view.width / 2, this.api.view.height * 0.5, message, '#ffffff', 26); }

  private remember() {
    if (!this.api.versus) this.memory.push({ board: [...this.board], gems: [...this.gems], charges: { ...this.charges } });
  }

  private choose(col: number) {
    if (!this.quiet || !this.mine(this.turn)) return;
    if (this.aiming) {
      const cell = topOf(this.board, col);
      if (cell < 0 || this.board[cell] !== 2) {
        this.api.play('hit', 1.4);
        this.say('Elige una columna con una luna arriba');
        return;
      }
      this.remember();
      this.moves += 1;
      this.launch(col, this.aiming, 1);
      this.aiming = null;
      return;
    }
    if (landing(this.board, col) < 0) {
      this.api.play('hit', 1.4);
      return;
    }
    if (this.sendMove(col)) return;
    this.remember();
    this.drop(col, 1);
  }

  private launch(col: number, power: Power, side: Side) {
    this.charges[side] -= COST[power];
    this.strike = { col, power, side, t: 0 };
    if (side === 1) this.counts[power] += 1;
    this.mood[side] = 1;
    this.api.play('boost', power === 'comet' ? 1.2 : 0.7);
  }

  private drop(col: number, side: Side) {
    const row = landing(this.board, col);
    if (row < 0) return;
    this.falling = { col, row, side, y: -1.1, v: 0, bounced: false };
    if (side === 1) {
      this.moves += 1;
      this.counts.drops += 1;
    }
  }

  protected step(dt: number) {
    const { falling, strike } = this;
    if (falling) this.fall(falling, dt);
    else if (strike) {
      strike.t += dt * 1.9;
      if (strike.t < 1) return;
      this.strike = null;
      this.hit(strike);
    } else if (this.result !== null) return;
    else if (this.api.versus) {
      const col = this.nextMove();
      if (typeof col === 'number' && Number.isInteger(col) && col >= 0 && col < COLS) this.drop(col, this.turn);
    } else if (this.turn === 2 || this.show) {
      this.wait -= dt;
      if (this.wait <= 0) this.think();
    }
  }

  private think() {
    const { board, level, rng } = this;
    if (this.turn === 1) {
      const seen = board.map((value) => (value === 1 ? 2 : value === 2 ? 1 : value));
      this.drop(choose(seen, 3, 0.1, rng), 1);
      return;
    }
    const { col, power } = plan(board, level, rng, level.greedy ? this.charges[2] : 0);
    if (power) {
      this.say(power === 'comet' ? `¡${level.name} lanza un cometa!` : `¡${level.name} provoca un eclipse!`);
      this.launch(col, power, 2);
    } else this.drop(col, 2);
  }

  private fall(falling: Falling, dt: number) {
    falling.v += 46 * dt;
    falling.y += falling.v * dt;
    if (falling.y < falling.row) return;
    if (!falling.bounced && falling.v > 6) {
      falling.bounced = true;
      falling.y = falling.row;
      falling.v *= -0.24;
      this.api.play('bounce', falling.side === 1 ? 1.2 : 0.8);
      this.shake.add(2.5);
      return;
    }
    const cell = falling.row * COLS + falling.col;
    this.falling = null;
    this.board[cell] = falling.side;
    if (this.gems.includes(cell)) {
      this.gems = this.gems.filter((gem) => gem !== cell);
      this.charges[falling.side] += 1;
      this.mood[falling.side] = 1;
      const { x, y } = this.spot(falling.col, falling.row);
      this.sparks.burst(x, y, 0.8, { count: 26, color: ['#ffe04a', '#ffffff'], speed: 5, size: 0.17, up: 3 });
      this.api.play('coin');
      if (falling.side === 1) {
        this.counts.gems += 1;
        this.say(this.counts.gems === 1 ? '¡Estrella! Úsala para lanzar un cometa' : '¡Estrella!');
      }
    }
    this.settle(falling.side);
  }

  private hit({ col, power, side }: { col: number; power: Power; side: Side }) {
    const cell = topOf(this.board, col);
    const { x, y } = this.spot(col, Math.floor(cell / COLS));
    this.board[cell] = power === 'comet' ? 0 : side;
    this.shake.add(power === 'comet' ? 11 : 5);
    this.api.play(power === 'comet' ? 'hit' : 'lap', 0.8);
    this.sparks.burst(x, y, 0.8, { count: 36, color: power === 'comet' ? ['#ff8a4a', '#ffe08a', SILVER] : ['#8a6af0', '#ffffff', GOLD], speed: 7, size: 0.2, up: 3 });
    this.squash[cell] = 1;
    this.settle(side);
  }

  private settle(side: Side) {
    this.line = winner(this.board);
    const { level, moves, api } = this;
    const { name } = level;
    if (this.line) {
      const by = this.board[this.line[0]!] as Side;
      this.result = by;
      this.mood[by] = 9;
      for (const cell of this.line) {
        const { x, y } = this.spot(cell % COLS, Math.floor(cell / COLS));
        this.sparks.burst(x, y, 0.8, { count: 16, color: [GOLD, '#ffffff'], speed: 6, size: 0.17, up: 3 });
      }
      if (this.show) return;
      api.play(by === 1 || api.versus ? 'win' : 'lose');
      if (api.versus) {
        this.end(`Gana ${api.versus.names[by]}`, { delay: 2, winner: by });
        return;
      }
      const stats = [{ label: 'Tus jugadas', value: String(moves) }];
      const won = by === 1;
      const stars = !won ? 0 : moves <= 12 && this.undone === 0 ? 3 : moves <= 17 ? 2 : 1;
      const step = Math.abs(this.line[1]! - this.line[0]!);
      this.end(won ? `Has vencido a ${name}` : `Gana ${name}`, {
        delay: 2, outcome: won ? 'won' : 'lost', stars, stats, detail: won ? undefined : 'Antes de soltar la tuya, mira dónde quiere caer la suya.',
        coins: won ? 8 + stars * 3 + LEVELS.indexOf(level) + api.upgrade('coin') * 4 : 3,
        counts: { ...this.counts, wins: Number(won), diagonal: Number(won && step !== 1 && step !== COLS), quick: Number(won && moves <= 9), firm: Number(won && this.undone === 0), beaten: won ? Number(level.id) : 0 },
      });
      return;
    }
    if (!this.board.includes(0) || landingFree(this.board) === 0) {
      this.result = 0;
      if (!this.show) this.end('Eclipse: empate', { delay: 1.4, outcome: 'won', stars: 1, winner: 0, coins: 4, counts: { ...this.counts } });
      return;
    }
    this.turn = side === 1 ? 2 : 1;
    this.wait = this.show ? 0.35 : 0.6;
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    for (const side of [1, 2] as const) this.mood[side] = Math.max(0, this.mood[side] - dt);
    for (const key of Object.keys(this.squash)) this.squash[Number(key)] = damp(this.squash[Number(key)]!, 0, 7, dt);
    if (this.show && this.result !== null && this.mood[1] < 6 && this.mood[2] < 6) {
      this.result = null;
      this.line = null;
      this.board.fill(0);
      this.gems = [...this.level.gems];
      this.mood = { 1: 0, 2: 0 };
    }
  }

  override hud() {
    if (this.api.versus) return this.versusHud(this.turn, (side) => (side === 1 ? 'Soles' : 'Lunas'));
    return [{ label: 'Rival', value: this.level.name }, { label: 'Turno', value: this.turn === 1 ? 'Tú' : this.level.name, hot: this.turn === 1 }, ...(this.level.gems.length > 0 || this.charges[1] > 0 ? [{ label: 'Estrellas', value: `${this.charges[1]} · ${this.charges[2]}` }] : [])];
  }

  private temple(time: number) {
    const { bits, board } = this.world;
    const { board: tint, stone, trim } = TEMPLES[this.room]!;
    board.material.color.set(tint);
    bits.back.put(0, 0, -0.42, { color: '#1c1444' });
    bits.wheel.put(0, 0.6, -9, { rz: time * 0.03, color: trim });
    for (let i = 0; i < 100; i++) bits.dot.put(((i * 17.3) % 44) - 22, ((i * 11.9) % 30) - 12, -11 - (i % 3), { s: 0.6 + (i % 4) * 0.35 + Math.sin(time * 1.5 + i * 1.7) * 0.3, color: i % 6 ? '#ffffff' : trim });
    for (let i = 0; i < 12; i++) bits.cloud.put((((i * 5.3 + time * 0.25 * (1 + (i % 2))) % 40) + 40) % 40 - 20, -5.4 - (i % 3) * 0.6, -5 + (i % 4) * 1.6, { color: i % 2 ? '#ffffff' : stone, s: 1.1 + (i % 3) * 0.2 });
    // Escalinata del templo y pies del tablero.
    for (const [i, w] of [9.4, 11.4, 13.6].entries()) bits.slab.put(0, -3.85 - i * 0.5, 0.4, { sx: w, sy: 0.5, sz: 3 + i * 1.6, color: i % 2 ? '#ffffff' : stone });
    for (const k of [-1, 1]) {
      bits.slab.put(k * 3.98, -0.3, 0.1, { sx: 0.42, sy: 6.8, sz: 1, color: trim });
      bits.slab.put(k * 3.98, 3.25, 0.1, { sx: 0.7, sy: 0.4, sz: 1.2, color: stone });
      const x = k * (this.tall ? 5.6 : 9.6);
      for (const z of [-2.4, -6]) bits.column.put(x + (z < -3 ? k * 1.4 : 0), -4.9, z, { color: stone, sy: 1.15 });
      const fire = k * (this.tall ? 4.4 : 5.6);
      bits.dish.put(fire, this.tall ? -2.9 : -2.6, 1.1, { color: trim, s: this.tall ? 0.7 : 1 });
      bits.flame.put(fire, this.tall ? -2.9 : -2.6, 1.1, { s: this.tall ? 0.7 : 1, sy: (this.tall ? 0.7 : 1) * (1 + Math.sin(time * 11 + k) * 0.13), sx: (this.tall ? 0.7 : 1) * (1 - Math.sin(time * 11 + k) * 0.08) });
    }
    for (let i = 0; i < 30; i++) bits.stud.put((i % 6) - 2.5, 2 - Math.floor(i / 6), 0.54, { color: trim });
  }

  private actors(time: number) {
    const { mood, result, turn } = this;
    const [hero, foe] = [this.champion.group, this.rival.group];
    const place = this.tall ? { hx: -2.4, hy: 6.1, fx: 2.2, fy: 6.2, s: 0.92 } : { hx: -6.9, hy: 0.2, fx: 6.9, fy: 0.8, s: 1.3 };
    const hop = (side: Side) => (mood[side] > 0 ? Math.abs(Math.sin(time * 8)) * 0.55 : 0);
    const sad = (side: Side) => (result !== null && result !== 0 && result !== side ? 0.3 : 0);
    hero.position.set(place.hx, place.hy + hop(1) + Math.sin(time * 2) * 0.1, 0.4);
    hero.rotation.set(sad(1), 0.35 + Math.sin(time * 1.1) * 0.08, sad(1) * 0.6 + (turn === 1 && result === null ? Math.sin(time * 5) * 0.06 : 0));
    hero.scale.setScalar(place.s * (turn === 1 && result === null ? 1.06 : 0.96) * (this.tall ? 0.85 : 1));
    foe.position.set(place.fx, place.fy + hop(2) + Math.sin(time * 1.7 + 1) * 0.14, 0.2);
    foe.rotation.set(sad(2), -0.35 + Math.sin(time * 0.9) * 0.08, -sad(2) * 0.6 + (turn === 2 && result === null ? Math.sin(time * 5) * 0.06 : 0));
    foe.scale.setScalar(place.s * (turn === 2 && result === null ? 1.06 : 0.96));
  }

  private pieces(time: number) {
    const { bits } = this.world;
    const { board, line, falling, strike, aiming, hover } = this;
    const put = (side: number, x: number, y: number, z: number, more = {}) => (side === 1 ? bits.mine : bits.theirs).put(x, y, z, more);
    board.forEach((side, i) => {
      const { x, y } = this.spot(i % COLS, Math.floor(i / COLS));
      const lit = line?.includes(i);
      if (side === 3) bits.rock.put(x, y, 0, { rz: i });
      else if (side) put(side, x, y, lit ? 0.3 : 0, { ry: lit ? Math.sin(time * 5 + i * 0.2) * 0.5 : 0, s: 1 + (this.squash[i] ?? 0) * 0.3 });
      if (lit) bits.ring.put(x, y, 0.62, { color: '#ffffff', rz: time });
      if (this.gems.includes(i)) bits.gem.put(x, y, 0.1, { ry: time * 1.8, s: 1.15 + Math.sin(time * 4 + i) * 0.1 });
    });
    if (falling) {
      const { x, y } = this.spot(falling.col, Math.min(falling.y, falling.row));
      put(falling.side, x, y, 0, { sy: 1 + Math.min(0.12, falling.v * 0.005) });
    }
    if (strike) {
      const cell = topOf(board, strike.col);
      const { x, y } = this.spot(strike.col, Math.floor(cell / COLS));
      if (strike.power === 'comet') bits.comet.put(lerp(x + 6, x, strike.t), lerp(y + 11, y, strike.t), 0.9, { rz: -0.5, s: 1.2 });
      else for (let k = 0; k < 3; k++) bits.ring.put(x, y, 0.65, { s: 2.6 - strike.t * 1.6 + k * 0.4, rz: time * (4 - k), color: k ? '#b89aff' : GOLD });
    } else if (this.quiet && this.mine(this.turn) && !this.show) {
      const { x } = this.spot(hover, 0);
      if (aiming) {
        const cell = topOf(board, hover);
        const row = cell < 0 ? 0 : Math.floor(cell / COLS);
        if (aiming === 'comet') bits.comet.put(x, 3.9 + Math.sin(time * 5) * 0.12, 0.3, { s: 0.8 });
        else bits.ring.put(x, 3.9, 0.3, { rz: time * 3, color: '#b89aff', s: 1.1 });
        if (cell >= 0) bits.ring.put(x, 2.5 - row, 0.6, { color: board[cell] === 2 ? '#7affa0' : '#ff7a6a', rz: time });
      } else {
        put(this.turn, x, 3.82 + Math.sin(time * 4) * 0.08, 0);
        bits.arrow.put(x, 3.16, 0.6, { s: 0.6, color: GOLD, ry: time * 2 });
        const row = landing(board, hover);
        if (row >= 0) bits.ghost.put(x, 2.5 - row, 0, { color: this.turn === 1 ? GOLD : SILVER });
      }
      if (this.api.upgrade('eye') > 0 && !this.api.versus) for (const cell of threats(board, 2)) {
        const spot = this.spot(cell % COLS, Math.floor(cell / COLS));
        bits.ring.put(spot.x, spot.y, 0.55, { color: '#ff6a5a', s: 0.8 + Math.sin(time * 6) * 0.06 });
      }
    }
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, time } = this;
    const mood = MOODS[this.room]!;
    world.blend(mood, mood, 0);
    world.begin();
    this.temple(time);
    this.pieces(time);
    this.actors(time);
    world.flush();
    this.sparks.render();
    world.light(0, 0, 0);
    const jolt = this.shake.offset();
    const [jx, jy] = [jolt.x * 0.01, jolt.y * 0.01];
    if (this.show) {
      if (this.tall) world.aim(view, 32, [-3, 2, 25], [0, 1.6, 0], true);
      else world.aim(view, 32, [-4.4, 1.6, 17], [-1.6, 0.2, 0], true);
      return;
    }
    const free = 1 - (view.top + view.bottom + (this.api.party ? 30 : 0) + 56) / view.height;
    const [low, tall, across] = this.tall ? [-3.7, 11.7, 8.9] : [-3.7, 8.2, 18.4];
    const span = Math.max(tall / free, across / (view.width / view.height));
    const y = low - (span * free - tall) * 0.5 - (span * (view.bottom + 56)) / view.height + span / 2;
    world.aim(view, 26, [jx, y + jy, span / 2 / Math.tan((13 * Math.PI) / 180)], [jx, y + jy, 0], true);
    this.panel(ctx, view);
    this.popups.render(ctx);
  }

  private panel(ctx: CanvasRenderingContext2D, view: View) {
    const mine = this.quiet && this.turn === 1;
    this.buttons.forEach(({ id, label }, i) => {
      const { x, y, w } = this.button(i);
      const live = mine && (id === 'undo' ? this.undos > 0 && this.memory.length > 0 : this.charges[1] >= COST[id]);
      const on = this.aiming === id;
      roundRect(ctx, x - w / 2, y - 23, w, 46, 23, on ? '#ffffff' : NIGHT);
      roundRect(ctx, x - w / 2 + 3, y - 20, w - 6, 40, 20, live ? (id === 'comet' ? '#e0602e' : id === 'eclipse' ? '#7a4ae0' : '#2f7ac0') : '#4a4070');
      text(ctx, label, x, y - 5, Math.min(18, w / 6.8), live ? '#ffffff' : '#b0a8d0');
      text(ctx, id === 'undo' ? `quedan ${this.undos}` : '★'.repeat(COST[id]), x, y + 12, 12, live ? '#ffe89a' : '#9a90c0');
    });
    // Presentación: el rival suelta su frase.
    if (!this.api.versus && this.time < 3.4) {
      const k = clamp(Math.min(this.time * 4, (3.4 - this.time) * 4), 0, 1);
      const spot = this.world.project(view, this.rival.group.position.x, this.rival.group.position.y - 1.6, 0.5);
      const { line } = this.level;
      const w = Math.min(view.width - 24, line.length * 9.2 + 34);
      const x = clamp(spot.x, w / 2 + 10, view.width - w / 2 - 10);
      ctx.save();
      ctx.globalAlpha = k;
      roundRect(ctx, x - w / 2, spot.y - 18, w, 38, 19, '#ffffff');
      text(ctx, line, x, spot.y + 2, Math.min(17, (w - 26) / (line.length * 0.5)), NIGHT);
      ctx.restore();
    }
  }
}

/** Columnas en las que aún cabe algo. */
function landingFree(board: Board) {
  return Array.from({ length: COLS }, (_, col) => landing(board, col)).filter((row) => row >= 0 && row < ROWS).length;
}
