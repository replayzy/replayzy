import { BaseScene, circle, clamp, damp, line, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { BAG } from './bag';
import { HOUSES, LEVELS } from './levels';
import { Elephant, HOMES, House, MOODS } from './models';
import { isOpen, move, parse, pieceAt, placed, solve, solved, WAYS } from './rooms';
import type { Room, State } from './rooms';

const INK = '#2a2430';
const CREAM = '#fffaf0';
const YELLOW = '#ffcc00';
const TOOLS = ['back', 'reset', 'hint'] as const;

/** Berta la elefanta coloca los muebles empujando. Nunca tira de ellos. */
export class MudanzaScene extends BaseScene {
  readonly level;
  readonly room: Room;
  readonly world = new House();
  state: State;
  private readonly sparks: Sparks;
  private readonly hero: Elephant;
  private readonly show: boolean;
  /** Posición dibujada de cada mueble y de Berta: persiguen a la real. */
  private readonly seen: { x: number; y: number }[];
  private body: { x: number; y: number };
  private yaw = 0;
  private turn = 0;
  private stride = 0;
  private lean = 0;
  private door = 0;
  private history: State[] = [];
  private path: [number, number][] = [];
  private pace = 0;
  private hints: number;
  private slides = 0;
  private from: { x: number; y: number } | null = null;
  private swiped = false;
  private note = { text: '', t: 0 };
  private finished = 0;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.level = (show ? LEVELS[13] : LEVELS.find((item) => item.id === api.level)) ?? LEVELS[0]!;
    this.room = parse(this.level.rows);
    this.state = this.room.start;
    this.seen = this.state.at.map((at) => this.xy(at));
    this.body = this.xy(this.state.hero);
    this.sparks = new Sparks(this.world.scene, { max: 300 });
    const skin = BAG.skins.find(({ id }) => id === api.skin) ?? BAG.skins[0]!;
    this.hero = new Elephant(skin.id, ...skin.colors);
    this.world.scene.add(this.hero.group);
    this.hints = 1 + api.upgrade('hint');
    if (show) this.path = solve(this.room) ?? [];
  }

  private get tall() { return this.api.view.height > this.api.view.width; }
  private get zone() { return Math.floor(LEVELS.indexOf(this.level) / 6); }
  private xy(cell: number) { return { x: (cell % this.room.cols) - (this.room.cols - 1) / 2, y: Math.floor(cell / this.room.cols) - (this.room.rows - 1) / 2 }; }
  private get moves() { return this.history.length; }

  private tool(i: number) {
    const { width, height, bottom } = this.api.view;
    return this.tall ? { x: width / 2 + (i - 1) * 92, y: height - bottom - 42 } : { x: width - 54, y: height / 2 + (i - 1) * 84 + 14 };
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (this.show || this.finished) return;
    if (type === 'down') {
      const index = TOOLS.findIndex((_, i) => Math.hypot(x - this.tool(i).x, y - this.tool(i).y) < 36);
      if (index >= 0) this.press(TOOLS[index]!);
      else {
        this.from = { x, y };
        this.swiped = false;
      }
      return;
    }
    if (!this.from) return;
    const [dx, dy] = [x - this.from.x, y - this.from.y];
    const { view } = this.api;
    const cell = this.world.project(view, 0.5, 0, 0).x - this.world.project(view, -0.5, 0, 0).x;
    if (type === 'move' && Math.max(Math.abs(dx), Math.abs(dy)) > cell * 0.6) {
      this.path = [];
      if (Math.abs(dx) > Math.abs(dy)) this.walk(Math.sign(dx), 0);
      else this.walk(0, Math.sign(dy));
      this.from = { x, y };
      this.swiped = true;
    } else if (type === 'up') {
      const at = this.world.floorAt(view, x, y, 0.1);
      if (!this.swiped && at) this.go(Math.round(at.x + (this.room.cols - 1) / 2), Math.round(at.z + (this.room.rows - 1) / 2));
      this.from = null;
    } else if (type === 'cancel') this.from = null;
  }

  /** Un toque: camina hasta ahí, o empuja si se toca el mueble de al lado. */
  private go(col: number, row: number) {
    const { cols, rows } = this.room;
    if (col < 0 || row < 0 || col >= cols || row >= rows) return;
    const [dx, dy] = [col - (this.state.hero % cols), row - Math.floor(this.state.hero / cols)];
    if (Math.abs(dx) + Math.abs(dy) === 1) {
      this.path = [];
      this.walk(dx, dy);
    } else this.path = this.route(row * cols + col);
  }

  private route(target: number): [number, number][] {
    const { room, state } = this;
    const parent = new Map([[state.hero, { from: -1, way: 0 }]]);
    const queue = [state.hero];
    for (const cell of queue) for (const [way, [dx, dy]] of WAYS.entries()) {
      const next = cell + dx + dy * room.cols;
      if (parent.has(next) || room.walls[next] || room.doors.includes(next) && !isOpen(room, { ...state, hero: cell }) || pieceAt(room, state, next) >= 0) continue;
      parent.set(next, { from: cell, way });
      queue.push(next);
    }
    const steps: [number, number][] = [];
    for (let cell = target; parent.has(cell) && cell !== state.hero; cell = parent.get(cell)!.from) steps.unshift([...WAYS[parent.get(cell)!.way]!]);
    return steps;
  }

  protected action(action: string, down: boolean) {
    if (!down || this.finished) return;
    const way = ({ left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] } as Record<string, [number, number]>)[action];
    this.path = [];
    if (way) this.walk(...way);
    else if (action === 'undo') this.press('back');
    else if (action === 'reset' || action === 'hint') this.press(action);
  }

  private press(tool: (typeof TOOLS)[number]) {
    const { api, history } = this;
    this.path = [];
    if (tool === 'hint') {
      this.hint();
      return;
    }
    if (history.length === 0) return;
    this.state = tool === 'back' ? history.pop()! : history[0]!;
    if (tool === 'reset') this.history = [];
    api.play('tap', 0.5);
  }

  /** El manual enseña el siguiente empujón de la mejor solución. */
  private hint() {
    if (this.hints < 1) {
      this.note = { text: 'Ya has gastado el manual', t: 2 };
      return;
    }
    const path = solve(this.room, this.state);
    if (!path) {
      this.note = { text: 'Desde aquí ya no se puede: deshaz unos pasos', t: 3 };
      this.api.play('hit', 1.2);
      return;
    }
    this.hints -= 1;
    let { state } = this;
    let last = -1;
    const end = path.findIndex(([dx, dy]) => {
      const result = move(this.room, state, dx, dy)!;
      const stop = last >= 0 && result.piece !== last;
      ({ state } = result);
      if (result.piece >= 0) last = result.piece;
      return stop;
    });
    this.path = end < 0 ? path : path.slice(0, end);
    this.note = { text: 'Página 12 del manual: así', t: 2 };
    this.api.play('boost');
  }

  private walk(dx: number, dy: number) {
    if (this.over || this.finished) return;
    const { api, room } = this;
    this.yaw = Math.atan2(dx, dy);
    const before = isOpen(room, this.state);
    const result = move(room, this.state, dx, dy);
    if (!result) {
      this.path = [];
      this.lean = 0.6;
      api.play('hit', 1.5);
      return;
    }
    this.history.push(this.state);
    this.state = result.state;
    if (result.piece >= 0) {
      this.lean = 1;
      this.slides += result.slid;
      const at = this.state.at[result.piece]!;
      const home = placed(room, result.piece, at);
      api.play(home ? 'coin' : result.slid ? 'boost' : 'bounce', home ? 1 : 0.7);
      const { x, y } = this.xy(at);
      this.sparks.burst(x, 0.2, y, home ? { count: 22, color: [YELLOW, '#ffffff', '#3ab85a'], speed: 5, size: 0.14, up: 4 } : { count: 5, color: [result.slid ? '#a8e8ff' : '#fff4e0'], speed: 2, size: 0.12, up: 1.5 });
    } else api.play('tap', 0.7);
    if (isOpen(room, this.state) !== before) {
      api.play('catch', before ? 0.6 : 1.1);
      this.shake.add(4);
    }
    if (solved(room, this.state)) this.finale();
  }

  private finale() {
    const { api, level, moves, room } = this;
    this.finished = 0.001;
    this.path = [];
    this.yaw = 0;
    api.play('win');
    this.sparks.burst(0, 1.5, 0, { count: 80, color: [YELLOW, '#0f78c8', '#ff7a5a', '#ffffff'], speed: 8, size: 0.18, up: 8 });
    if (this.show) return;
    const slack = api.upgrade('back') * 3;
    const stars = moves <= level.par * 1.15 + 2 + slack ? 3 : moves <= level.par * 1.7 + 6 + slack ? 2 : 1;
    this.end('¡Todo en su sitio!', {
      delay: 1.9, outcome: 'won', stars, stats: [{ label: 'Pasos', value: String(moves) }, { label: 'Ideal', value: String(level.par) }],
      coins: 5 + stars * 4 + Math.floor(Number(level.id) / 2) + api.upgrade('coin') * 4,
      counts: { wins: 1, placed: room.pieces.length, sofas: room.pieces.filter(({ long }) => long).length, slides: this.slides, clean: Number(stars === 3), house: Number(level.id) },
    });
  }

  protected step(dt: number) {
    if (this.show && this.finished > 3) {
      this.finished = 0;
      this.history = [];
      this.state = this.room.start;
      this.path = solve(this.room) ?? [];
      this.pace = -0.8;
    }
    if (this.path.length === 0) return;
    this.pace += dt;
    if (this.pace < (this.show ? 0.28 : 0.13 - this.api.upgrade('shoes') * 0.025)) return;
    this.pace = 0;
    this.walk(...this.path.shift()!);
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    this.note.t -= dt;
    if (this.finished) this.finished += dt;
    const chase = (item: { x: number; y: number }, to: { x: number; y: number }, speed: number) => {
      const before = item.x + item.y;
      item.x = damp(item.x, to.x, speed, dt);
      item.y = damp(item.y, to.y, speed, dt);
      return Math.abs(item.x + item.y - before);
    };
    this.stride += chase(this.body, this.xy(this.state.hero), 15);
    this.seen.forEach((item, i) => chase(item, this.xy(this.state.at[i]!), this.lean > 0.2 ? 15 : 11));
    this.lean = damp(this.lean, 0, 5, dt);
    this.turn += Math.atan2(Math.sin(this.yaw - this.turn), Math.cos(this.yaw - this.turn)) * Math.min(1, dt * 14);
    this.door = damp(this.door, isOpen(this.room, this.state) ? 1 : 0, 9, dt);
  }

  override hud() {
    const { room, state, level } = this;
    const done = state.at.filter((at, i) => placed(room, i, at)).length;
    return [{ label: HOUSES[this.zone]!, value: `N.º ${level.id}` }, { label: 'Pasos', value: `${this.moves}/${level.par}`, hot: this.moves > level.par * 1.15 + 2 + this.api.upgrade('back') * 3 }, { label: 'Muebles', value: `${done}/${room.pieces.length}` }];
  }

  private house(time: number) {
    const { room, state, world: { bits, items } } = this;
    const home = HOMES[this.zone]!;
    const [w, h] = [room.cols / 2, room.rows / 2];
    bits.slab.put(0, -0.75, 0, { sx: 80, sy: 1, sz: 80, color: home.ground });
    bits.slab.put(0, -0.7, h + 5, { sx: 80, sy: 1, sz: 3, color: home.path });
    bits.slab.put(w - 2, -0.69, h + 2, { sx: 1.6, sy: 1, sz: 5, color: home.path });
    const inside = (cell: number) => cell >= 0 && cell < room.walls.length && !room.walls[cell];
    room.walls.forEach((wall, cell) => {
      const { x, y } = this.xy(cell);
      const [col, row] = [cell % room.cols, Math.floor(cell / room.cols)];
      if (!wall) {
        bits.plank.put(x, 0, y, { color: home.floor[(col + row) % 2] });
        if (room.wet[cell]) bits.water.put(x, 0, y);
        return;
      }
      // Solo se levantan las paredes que rodean una habitación.
      const near = [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => col + dx >= 0 && col + dx < room.cols && inside(cell + dx + dy * room.cols)));
      if (!near) return;
      const s = row > 0 && inside(cell - room.cols) ? 0.24 : 0.72;
      bits.wall.put(x, 0, y, { sy: s, color: home.wall });
      bits.cap.put(x, (s - 1) * 0.9, y, { color: home.top });
    });
    for (const cell of room.goals) {
      const { x, y } = this.xy(cell);
      bits.goal.put(x, 0, y, { color: '#1a78d8', s: 1 + Math.sin(time * 3) * 0.03 });
    }
    for (const plate of room.plates) {
      const { x, y } = this.xy(plate);
      bits.plate.put(x, this.door * -0.04, y, { color: this.door > 0.5 ? '#6ae07a' : '#ff5a5a' });
    }
    for (const door of room.doors) {
      const { x, y } = this.xy(door);
      bits.door.put(x, -this.door * 0.97, y, { ry: room.walls[door - 1] && room.walls[door + 1] ? 0 : 1.571 });
    }
    // Cada hueco de sofá es una alfombra de dos casillas.
    const rugs = [...room.sofas];
    while (rugs.length > 0) {
      const cell = rugs.shift()!;
      const next = [1, room.cols].find((step) => rugs.includes(cell + step)) ?? 1;
      if (rugs.includes(cell + next)) rugs.splice(rugs.indexOf(cell + next), 1);
      const { x, y } = this.xy(cell);
      bits.rug.put(x + (next === 1 ? 0.5 : 0), 0, y + (next === 1 ? 0 : 0.5), { ry: next === 1 ? 0 : 1.571, color: '#1a78d8' });
    }
    room.pieces.forEach((piece, i) => {
      const { x, y } = this.seen[i]!;
      const fit = placed(room, i, state.at[i]!);
      const hop = this.finished ? Math.max(0, Math.sin(this.finished * 9 - i * 0.7)) * 0.25 : 0;
      const [cx, cy] = [x + piece.dx / 2, y + piece.dy / 2];
      if (piece.long) bits.sofa.put(cx, hop, cy, { ry: piece.dy ? 1.571 : 0, color: home.sofa });
      else items[i % items.length]!.put(cx, hop, cy);
      if (fit) bits.tick.put(cx, 1.45 + hop + Math.sin(time * 3 + i) * 0.06, cy, { s: 0.75, rx: -0.6 });
    });
    for (let i = 0; i < 10; i++) {
      const side = i % 2 ? 1 : -1;
      bits.tree.put(side * (w + 1.9 + (i % 3) * 1.1), -0.25, -h - 1.4 + i * 1.15, { color: home.leaf, s: 0.8 + (i % 4) * 0.12 });
    }
    for (let i = 0; i < 26; i++) bits.flower.put(Math.sin(i * 7.3) * (w + 4), -0.25, i % 2 ? h + 1.6 + (i % 5) * 0.35 : -h - 1.1 - (i % 5) * 0.8, { color: ['#ff7a9a', '#ffd23f', '#ffffff', '#b08aff'][i % 4], s: 0.8 });
    if (this.tall) bits.van.put(-w * 0.45, -0.2, h + 4.8, { ry: 1.571 });
    else bits.van.put(-w - 4.2, -0.2, h - 1.8, { ry: 0.5 });
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, time, tall, api, room, body } = this;
    const mood = MOODS[this.zone]!;
    world.blend(mood, mood, 0);
    world.begin();
    this.house(time);
    world.flush();
    const { group } = this.hero;
    group.position.set(body.x, this.finished ? Math.abs(Math.sin(time * 8)) * 0.3 : Math.abs(Math.sin(this.stride * Math.PI)) * 0.06, body.y);
    group.rotation.y = this.finished ? Math.sin(time * 5) * 0.5 : this.turn;
    group.scale.setScalar(0.92);
    this.hero.pose(time, this.stride, this.lean);
    this.sparks.render();
    world.light(0, 0, 0);
    const jolt = this.shake.offset();
    const [jx, jy] = [jolt.x * 0.01, jolt.y * 0.01];
    const [w, h] = [room.cols / 2, room.rows / 2];
    if (this.show) {
      if (tall) world.aim(view, 34, [3, 14, 12], [0, 0, 0], true);
      else world.aim(view, 32, [-5, 9.5, 11], [-1.4, 0, 0.2], true);
      return;
    }
    const free = { top: view.top + (api.party ? 42 : 10), low: view.height - view.bottom - (tall ? 92 : 14) };
    const points: [number, number, number][] = [[-w - 0.1, 0, h], [w + 0.1 + (tall ? 0 : 1.1), 0, h], [-w - 0.1, 0.8, -h], [w + 0.1, 0.8, -h]];
    world.frame(view, 28, free, points, (d, s) => [[jx, d * 0.8 + jy, d * 0.6 + s], [jx, jy, s]]);
    this.overlay(ctx, view);
  }

  private overlay(ctx: CanvasRenderingContext2D, view: View) {
    const { time } = this;
    if (!this.finished) TOOLS.forEach((tool, i) => {
      const { x, y } = this.tool(i);
      circle(ctx, x, y, 32, INK);
      circle(ctx, x, y, 28.5, tool === 'hint' ? (this.hints > 0 ? YELLOW : '#d0c8b8') : CREAM);
      if (tool === 'hint') {
        text(ctx, String(this.hints), x, y + 6, 22, INK);
        text(ctx, 'MANUAL', x, y - 13, 10, INK);
        return;
      }
      ctx.beginPath();
      if (tool === 'back') ctx.arc(x + 1, y + 4, 10, Math.PI, Math.PI * 2.4);
      else ctx.arc(x, y, 11, -Math.PI * 0.3, Math.PI * 1.35);
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = INK;
      ctx.stroke();
      if (tool === 'back') line(ctx, [[x - 15, y - 3], [x - 9, y + 6], [x - 1, y]], INK, 4.5);
      else line(ctx, [[x - 13, y - 14], [x - 5, y - 10], [x - 9, y - 2]], INK, 4.5);
    });
    const tips: Record<string, string> = { 1: 'Empuja la nevera hasta la marca azul', 2: 'Solo se empuja: cuidado con las esquinas', 11: 'El sofá ocupa dos casillas y no gira', 19: 'En lo mojado los muebles resbalan hasta el final', 25: 'La puerta se abre con peso encima de la placa roja' };
    const intro = tips[this.level.id];
    const message = this.note.t > 0 ? this.note.text : intro && time < 6 ? intro : '';
    if (!message) return;
    const wide = Math.min(view.width - 16, message.length * 9 + 36);
    const y = view.top + (this.api.party ? 58 : 24);
    ctx.save();
    ctx.globalAlpha = clamp((this.note.t > 0 ? this.note.t : 6 - time) * 4, 0, 1);
    roundRect(ctx, view.width / 2 - wide / 2, y - 20, wide, 40, 20, INK);
    roundRect(ctx, view.width / 2 - wide / 2 + 3, y - 17, wide - 6, 34, 17, CREAM);
    text(ctx, message, view.width / 2, y + 1, Math.min(18, (wide - 24) / (message.length * 0.46)), INK);
    ctx.restore();
  }
}
