import { BaseScene, clamp, damp, line } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Dust, label, Notes, Spring } from '@/game-kit/studio';
import { HOUSES, LEVELS } from './levels';
import { HOMES, House, MOODS } from './models';
import { Mover } from './people';
import { isOpen, move, parse, pieceAt, placed, solve, solved, WAYS } from './rooms';
import type { Room, State } from './rooms';

const INK = '#f4efe4';
const GOLD = '#e0b04c';
const TAPE = '#2468ac';
const GREEN = '#4ca860';
const TYPE = { family: "'Barlow Condensed'" };
const TOOLS = ['back', 'reset', 'hint'] as const;
const NAMES = { back: 'Deshacer', reset: 'Reiniciar', hint: 'Manual' } as const;

/** Berta coloca los muebles empujando. Nunca tira de ellos. */
export class MudanzaScene extends BaseScene {
  readonly level;
  readonly room: Room;
  readonly world: House;
  state: State;
  private readonly dust: Dust;
  private readonly hero: Mover;
  private readonly notes = new Notes();
  private readonly doors = new Spring(7, 0.75);
  /** Cada mueble se asienta al llegar a su marca. */
  private readonly settle: Spring[];
  private readonly show: boolean;
  /** Posición dibujada de cada mueble y de Berta: persiguen a la real. */
  private readonly seen: { x: number; y: number }[];
  private body: { x: number; y: number };
  private yaw = 0;
  private turn = 0;
  private speed = 0;
  private lean = 0;
  private stuck = 0;
  private near = 0;
  private door = 0;
  private drawn = 0;
  private told = false;
  private history: State[] = [];
  private path: [number, number][] = [];
  private pace = 0;
  private hints: number;
  private slides = 0;
  private from: { x: number; y: number } | null = null;
  private swiped = false;
  private finished = 0;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.level = (show ? LEVELS[13] : LEVELS.find((item) => item.id === api.level)) ?? LEVELS[0]!;
    this.room = parse(this.level.rows);
    this.state = this.room.start;
    this.seen = this.state.at.map((at) => this.xy(at));
    this.body = this.xy(this.state.hero);
    this.settle = this.state.at.map(() => new Spring(11, 0.45));
    this.world = new House(this.room, this.zone, this.level.id);
    this.dust = new Dust(this.world.scene, 200, 2, 0.5);
    this.hero = new Mover(api.skin);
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
      this.notes.say('Ya has gastado el manual', INK, 2);
      return;
    }
    const path = solve(this.room, this.state);
    if (!path) {
      this.notes.say('Desde aquí ya no se puede: deshaz unos pasos', INK, 3);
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
    this.notes.say('Página 12 del manual: así', INK, 2);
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
      this.stuck = 1;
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
      if (!result.slid) for (const k of [-1, 1]) this.dust.burst(x - dx * 0.4 + dy * k * 0.3, 0.05, y - dy * 0.4 + dx * k * 0.3, { count: 3, color: ['#c8bca8', '#b0a490'], speed: 0.6, size: 0.16, up: 0.4 });
    } else {
      this.lean = Math.min(this.lean, 0.12);
      api.play('tap', 0.7);
    }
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
    this.dust.update(dt);
    this.notes.update(dt);
    this.stuck = damp(this.stuck, 0, 5, dt);
    if (this.finished) this.finished += dt;
    const chase = (item: { x: number; y: number }, to: { x: number; y: number }, speed: number) => {
      const [x, y] = [item.x, item.y];
      item.x = damp(item.x, to.x, speed, dt);
      item.y = damp(item.y, to.y, speed, dt);
      return Math.hypot(item.x - x, item.y - y) / Math.max(dt, 0.001);
    };
    this.speed = damp(this.speed, chase(this.body, this.xy(this.state.hero), 12), 18, dt);
    this.seen.forEach((item, i) => chase(item, this.xy(this.state.at[i]!), this.lean > 0.2 ? 12 : 9));
    this.lean = damp(this.lean, 0, 3.4, dt);
    this.turn += Math.atan2(Math.sin(this.yaw - this.turn), Math.cos(this.yaw - this.turn)) * Math.min(1, dt * 11);
    this.door = this.doors.to(isOpen(this.room, this.state) ? 1 : 0, dt);
  }

  override hud() {
    const { room, state, level } = this;
    const done = state.at.filter((at, i) => placed(room, i, at)).length;
    return [{ label: HOUSES[this.zone]!, value: `N.º ${level.id}` }, { label: 'Pasos', value: `${this.moves}/${level.par}`, hot: this.moves > level.par * 1.15 + 2 + this.api.upgrade('back') * 3 }, { label: 'Muebles', value: `${done}/${room.pieces.length}` }];
  }

  /** La calle: furgoneta, cajas por subir y lo que crece alrededor. */
  private street() {
    const { room, zone, world: { bits } } = this;
    const { outside, leaf } = HOMES[zone]!;
    const [w, h] = [room.cols / 2, room.rows / 2];
    const at = -0.18;
    const hash = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return v - Math.floor(v); };
    if (this.tall) bits.van.put(w * 0.1, at, h + 3.4, { ry: 1.571 });
    else bits.van.put(-w - 2.5, at, 0.4, { ry: 0.08 });
    bits.pile.put(-w - 0.5, at, h - 0.2, { ry: 0.5 });
    bits.pile.put(-w + 0.6, at, h + 0.5, { ry: -0.3 });
    if (outside === 'calle') { bits.kerb.put(0, 0, h + 1.9); bits.road.put(0, 0, h + 1.9); }
    const green = outside === 'jardin';
    for (let i = 0; i < 6; i++) bits.trunk.put((i - 2.5) * 3.6 + hash(i, 1), at, -h - 3 - hash(i, 2) * 1.6, { s: 0.5 + hash(i, 3) * 0.14, ry: i * 2, color: leaf });
    // Seto recortado al fondo y a la derecha.
    for (let i = 0; i < 26; i++) bits.bush.put((i - 12.5) * 0.72, at + 0.28, -h - 1.5 + hash(i, 4) * 0.1, { s: 0.42 + hash(i, 5) * 0.08, ry: i * 1.7, color: leaf });
    for (let i = 0; i < 9; i++) if (outside !== 'calle') bits.bush.put(w + 2.1 + hash(i, 6) * 0.2, at + 0.22, -h + i * 0.9, { s: 0.36 + hash(i, 7) * 0.1, ry: i * 2.1, color: leaf });
    const tufts = green ? 300 : outside === 'tierra' ? 110 : 0;
    for (let i = 0; i < tufts; i++) {
      const [x, z] = [(hash(i, 8) - 0.5) * 24, (hash(i, 9) - 0.5) * 18];
      if (Math.abs(x) < w + 0.1 && Math.abs(z) < h + 0.1) continue;
      bits.grass.put(x, at, z, { s: 0.1 + hash(i, 10) * 0.1, ry: i, color: green ? '#788c50' : '#c0a468' });
    }
  }

  private house(dt: number) {
    const { room, state, world: { bits, items } } = this;
    const home = HOMES[this.zone]!;
    this.street();
    for (const cell of room.goals) {
      const { x, y } = this.xy(cell);
      bits.goal.put(x, 0.012, y, { color: TAPE });
    }
    for (const plate of room.plates) {
      const { x, y } = this.xy(plate);
      bits.plate.put(x, this.door * -0.012, y, { color: this.door > 0.5 ? GREEN : '#d8382c' });
    }
    const fold = Math.max(0, this.door) * 1.47;
    for (const door of room.doors) {
      const { x, y } = this.xy(door);
      const base = room.walls[door - 1] && room.walls[door + 1] ? 0 : Math.PI / 2;
      const [c, s] = [Math.cos(base), Math.sin(base)];
      const put = (px: number, pz: number, ry: number) => bits.leaf.put(x + px * c + pz * s, 0, y - px * s + pz * c, { ry: base + ry });
      const [fx, fz] = [0.234 * Math.cos(fold), 0.234 * Math.sin(fold)];
      put(-0.468, 0, -fold);
      put(-0.468 + fx, fz, fold);
      put(0.468, 0, Math.PI + fold);
      put(0.468 - fx, fz, Math.PI - fold);
      bits.jamb.put(x, 0, y, { ry: base });
    }
    // El hueco del sofá son dos casillas juntas.
    const rugs = [...room.sofas];
    while (rugs.length > 0) {
      const cell = rugs.shift()!;
      const next = [1, room.cols].find((step) => rugs.includes(cell + step)) ?? 1;
      if (rugs.includes(cell + next)) rugs.splice(rugs.indexOf(cell + next), 1);
      const { x, y } = this.xy(cell);
      bits.rug.put(x + (next === 1 ? 0.5 : 0), 0.012, y + (next === 1 ? 0 : 0.5), { ry: next === 1 ? 0 : 1.571, color: TAPE });
    }
    room.pieces.forEach((item, i) => {
      const { x, y } = this.seen[i]!;
      const fit = placed(room, i, state.at[i]!);
      const down = this.settle[i]!.to(fit ? 1 : 0, dt);
      const squash = 1 + (down - (fit ? 1 : 0)) * 0.05;
      // Se inclina una pizca al arrancar: pesa.
      const to = this.xy(state.at[i]!);
      const [tx, tz] = [clamp((to.x - x) * 0.05, -0.04, 0.04), clamp((to.y - y) * 0.05, -0.04, 0.04)];
      const [cx, cy] = [x + item.dx / 2, y + item.dy / 2];
      if (item.long) bits.sofa.put(cx, 0, cy, { ry: item.dy ? 1.571 : 0, sy: squash, color: home.sofa });
      else items[i % items.length]!.put(cx, 0, cy, { rx: tz, rz: -tx, sy: squash, color: home.sofa });
      if (down > 0.05) (item.long ? bits.fits : bits.fit).put(cx, 0.016, cy, { ry: item.dy ? 1.571 : 0, s: 1.04 - down * 0.04, color: GREEN });
    });
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, time, tall, api, room, body } = this;
    const dt = clamp(time - this.drawn, 0, 0.05);
    this.drawn = time;
    const mood = MOODS[this.zone]!;
    world.blend(mood, mood, 0);
    world.begin();
    this.house(dt);
    world.flush();
    const { group } = this.hero;
    // Al empujar se pega al mueble.
    this.near = damp(this.near, this.finished ? 0 : clamp(this.lean * 2.4, 0, 1) * 0.17, 14, dt);
    group.position.set(body.x + Math.sin(this.turn) * this.near, 0, body.y + Math.cos(this.turn) * this.near);
    group.rotation.y = (this.finished ? 0.3 : this.turn) + Math.PI;
    this.hero.pose(time, dt, { speed: this.speed, push: this.finished ? 0 : clamp(this.lean * 2.4, 0, 1), stuck: this.stuck, done: this.finished > 0 });
    this.dust.render();
    world.light(0, 0, 0);
    const jolt = this.shake.offset();
    const [jx, jy] = [jolt.x * 0.006, jolt.y * 0.006];
    const [w, h] = [room.cols / 2 - 0.75, room.rows / 2 - 0.75];
    if (this.show) {
      if (tall) world.aim(view, 34, [2.5, 13, 10.5], [0, 0, 0.6], true);
      else world.aim(view, 28, [-4.6, 8.4, 10.6], [-1.7, 0, 0], true);
      return;
    }
    const free = { top: view.top + (api.party ? 42 : 10), low: view.height - view.bottom - (tall ? 96 : 20) };
    const points: [number, number, number][] = [[-w - 0.1, 0, h], [w + 0.1 + (tall ? 0 : 0.9), 0, h], [-w - 0.1, 1, -h], [w + 0.1, 1, -h]];
    world.frame(view, 28, free, points, (d, s) => [[jx, d * 0.82 + jy, d * 0.57 + s], [jx, jy, s]]);
    this.overlay(ctx, view);
  }

  private overlay(ctx: CanvasRenderingContext2D, view: View) {
    if (!this.finished) TOOLS.forEach((tool, i) => {
      const { x, y } = this.tool(i);
      const on = tool === 'hint' ? this.hints > 0 : this.history.length > 0;
      const ink = on ? INK : 'rgb(244 239 228 / .45)';
      ctx.fillStyle = 'rgb(28 27 25 / .84)';
      ctx.beginPath(); ctx.arc(x, y, 36, 0, 7); ctx.fill();
      ctx.strokeStyle = on ? 'rgb(244 239 228 / .5)' : 'rgb(244 239 228 / .2)'; ctx.lineWidth = 1.4; ctx.stroke();
      if (tool === 'hint') label(ctx, String(this.hints), x, y - 9, 24, on ? GOLD : ink, TYPE);
      else {
        ctx.strokeStyle = ink; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
        ctx.beginPath();
        if (tool === 'back') ctx.arc(x + 1, y - 7, 8, Math.PI, Math.PI * 2.4);
        else ctx.arc(x, y - 9, 8.5, -Math.PI * 0.3, Math.PI * 1.35);
        ctx.stroke();
        line(ctx, tool === 'back' ? [[x - 12, y - 11], [x - 7, y - 5], [x - 1, y - 9]] : [[x - 9, y - 21], [x - 4, y - 16], [x - 8, y - 11]], ink, 2.6);
      }
      label(ctx, NAMES[tool], x, y + 13, 14, ink, TYPE);
    });
    const tips: Record<string, string> = { 1: 'Empuja la nevera hasta la marca azul', 2: 'Solo se empuja: cuidado con las esquinas', 11: 'El sofá ocupa dos casillas y no gira', 19: 'En lo mojado los muebles resbalan hasta el final', 25: 'La puerta se abre con peso encima de la placa roja' };
    const intro = tips[this.level.id];
    if (intro && !this.told && this.time > 0.3) {
      this.told = true;
      this.notes.say(intro, INK, 6);
    }
    this.notes.render(ctx, view.width / 2, view.top + (this.api.party ? 66 : 34), 22, TYPE, true);
  }
}
