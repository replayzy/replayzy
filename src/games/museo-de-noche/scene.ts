import { BaseScene, circle, clamp, damp, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { BAG } from './bag';
import { LEVELS, WINGS } from './levels';
import { ARTS, MOODS, Museum, Raccoon, WING } from './models';
import { caught, guardAt, laserOn, lit, LOOK, parse, solve, step, WAYS } from './patrol';
import type { Room, State } from './patrol';

const INK = '#1c1830';
const CREAM = '#fff4e0';
const GOLD = '#f0b84a';
/** Segundos que tarda un turno en dibujarse. */
const BEAT = 0.17;

/** Mapi fotografía los cuadros de noche. Los vigilantes solo se mueven cuando se mueve ella. */
export class MuseoDeNocheScene extends BaseScene {
  readonly level;
  readonly room: Room;
  readonly world = new Museum();
  state: State;
  /** Adonde vuelve si la pillan: la última foto o la entrada. */
  private safe: State;
  private readonly sparks: Sparks;
  private readonly hero: Raccoon;
  private readonly show: boolean;
  private readonly body: { x: number; y: number };
  private readonly eyes: { x: number; y: number; yaw: number }[];
  private yaw = 0;
  private turn = 0;
  private stride = 0;
  private wait = 0;
  private path: [number, number][] = [];
  private careful = false;
  private hearts: number;
  private hints: number;
  private times = 0;
  private hides = 0;
  private alarm = 0;
  private flash = 0;
  private finished = 0;
  private note = { text: '', t: 0 };

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.level = (show ? LEVELS[6] : LEVELS.find((item) => item.id === api.level)) ?? LEVELS[0]!;
    this.room = parse(this.level.rows);
    this.state = this.safe = { cell: this.room.start, turn: 0, seen: 0, key: false };
    this.body = this.xy(this.state.cell);
    this.eyes = this.room.guards.map((_, i) => {
      const { cell, dir } = guardAt(this.room, i, 0);
      return { ...this.xy(cell), yaw: this.facing(dir) };
    });
    this.sparks = new Sparks(this.world.scene, { max: 300 });
    const skin = BAG.skins.find(({ id }) => id === api.skin) ?? BAG.skins[0]!;
    this.hero = new Raccoon(skin.id, ...skin.colors);
    this.world.scene.add(this.hero.group);
    this.hearts = 3 + api.upgrade('heart');
    this.hints = 1 + api.upgrade('hint');
    if (show) this.path = solve(this.room) ?? [];
  }

  private get tall() { return this.api.view.height > this.api.view.width; }
  private get zone() { return Math.floor(LEVELS.indexOf(this.level) / 6); }
  private get taken() { return this.room.photos.filter((_, i) => this.state.seen & (1 << i)).length; }
  private get open() { return this.taken === this.room.photos.length; }
  private xy(cell: number) { return { x: (cell % this.room.cols) - (this.room.cols - 1) / 2, y: Math.floor(cell / this.room.cols) - (this.room.rows - 1) / 2 }; }
  private facing(dir: number) { return Math.atan2(LOOK[dir]![0], LOOK[dir]![1]); }

  private tool(i: number) {
    const { width, height, bottom } = this.api.view;
    return this.tall ? { x: width / 2 + (i ? 58 : -58), y: height - bottom - 46 } : { x: width - 58, y: height / 2 + (i ? 62 : -34) };
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type !== 'down' || this.show || this.finished) return;
    const index = [0, 1].findIndex((i) => Math.hypot(x - this.tool(i).x, y - this.tool(i).y) < 40);
    if (index >= 0) {
      this.press(index);
      return;
    }
    const at = this.world.floorAt(this.api.view, x, y, 0.15);
    if (!at) return;
    const { cols, rows } = this.room;
    const [col, row] = [Math.round(at.x + (cols - 1) / 2), Math.round(at.z + (rows - 1) / 2)];
    if (col < 0 || row < 0 || col >= cols || row >= rows) return;
    const [dx, dy] = [col - (this.state.cell % cols), row - Math.floor(this.state.cell / cols)];
    this.careful = Math.abs(dx) + Math.abs(dy) > 1;
    this.path = this.careful ? this.route(row * cols + col) : [[dx, dy]];
  }

  /** Camino para un toque lejano. Se detiene solo si el siguiente paso es peligroso. */
  private route(target: number): [number, number][] {
    const { room, state } = this;
    const parent = new Map([[state.cell, { from: -1, way: 0 }]]);
    const queue = [state.cell];
    for (const cell of queue) for (const [way, [dx, dy]] of WAYS.entries()) {
      const next = cell + dx + dy * room.cols;
      if (parent.has(next) || !step(room, { ...state, cell }, dx, dy)) continue;
      parent.set(next, { from: cell, way });
      queue.push(next);
    }
    const steps: [number, number][] = [];
    for (let cell = target; parent.has(cell) && cell !== state.cell; cell = parent.get(cell)!.from) steps.unshift([...WAYS[parent.get(cell)!.way]!]);
    return steps;
  }

  protected action(action: string, down: boolean) {
    if (!down || this.finished) return;
    const way = ({ left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] } as Record<string, [number, number]>)[action];
    if (way) {
      this.careful = false;
      if (this.path.length < 2) this.path.push(way);
    } else if (action === 'wait' || action === 'hint') this.press(Number(action === 'hint'));
  }

  private press(tool: number) {
    if (tool === 0) {
      this.careful = false;
      if (this.path.length < 2) this.path = [[0, 0]];
      return;
    }
    if (this.hints < 1 || this.alarm > 0) {
      this.note = { text: 'Ya no quedan más planos', t: 2 };
      return;
    }
    const path = solve(this.room, this.state);
    if (!path) return;
    this.hints -= 1;
    this.careful = false;
    this.path = path.slice(0, 5);
    this.note = { text: 'El plano dice: cinco pasos por aquí', t: 2.4 };
    this.api.play('boost');
  }

  private advance(dx: number, dy: number) {
    const { api, room, state } = this;
    if (dx || dy) this.yaw = Math.atan2(dx, dy);
    const next = step(room, state, dx, dy);
    if (!next) {
      this.path = [];
      const cell = state.cell + dx + dy * room.cols;
      if (cell === room.exit) this.note = { text: 'Antes de salir faltan fotos', t: 2 };
      else if (room.doors.has(cell)) this.note = { text: 'Esa puerta necesita la llave', t: 2 };
      api.play('hit', 1.5);
      return;
    }
    const danger = caught(room, next.cell, next.turn, state.cell);
    if (danger && this.careful) {
      this.path = [];
      this.note = { text: 'Cuidado: ahí te verían', t: 1.6 };
      return;
    }
    this.state = next;
    this.wait = BEAT;
    if (danger) {
      this.busted();
      return;
    }
    if (room.plants.has(next.cell) && caught({ ...room, plants: new Set() }, next.cell, next.turn)) this.hides += 1;
    if (next.seen !== state.seen) this.shoot(next);
    else if (next.key !== state.key) {
      api.play('coin');
      this.note = { text: '¡La llave!', t: 1.5 };
      this.burst(next.cell, '#ffd23f', 20);
    } else if (next.cell === room.exit) this.finale();
    else api.play('tap', dx || dy ? 0.8 : 0.5);
  }

  private burst(cell: number, color: string, count: number) {
    const { x, y } = this.xy(cell);
    this.sparks.burst(x, 0.8, y, { count, color: [color, '#ffffff'], speed: 5, size: 0.14, up: 4 });
  }

  private shoot(next: State) {
    const art = this.art(this.room.photos.indexOf(next.cell));
    this.yaw = Math.PI;
    this.flash = 1;
    this.safe = next;
    this.path = [];
    this.careful = false;
    this.api.play('catch');
    this.note = { text: `Foto: «${ARTS[art]}»`, t: 2.2 };
    this.burst(next.cell, '#ffffff', 26);
  }

  private art(index: number) { return (LEVELS.indexOf(this.level) * 2 + index) % ARTS.length; }

  private busted() {
    this.path = [];
    this.alarm = 1.1;
    this.hearts -= 1;
    this.times += 1;
    this.shake.add(9);
    this.api.play('hit');
    this.burst(this.state.cell, '#ff4a5a', 24);
    if (this.hearts > 0) return;
    this.finished = 0.001;
    this.end('Te acompañan a la puerta', {
      delay: 1.5, outcome: 'lost', stars: 0, coins: 2 + this.taken * 2, counts: { photos: this.taken, hides: this.hides },
      stats: [{ label: 'Fotos', value: `${this.taken}/${this.room.photos.length}` }, { label: 'Turnos', value: String(this.state.turn) }],
    });
  }

  private finale() {
    const { api, level, state, times, room } = this;
    this.finished = 0.001;
    api.play('win');
    this.burst(state.cell, GOLD, 60);
    if (this.show) return;
    const slack = api.upgrade('slack') * 4;
    const quick = state.turn <= level.par * 1.5 + 4 + slack;
    const stars = times === 0 && quick ? 3 : times <= 1 ? 2 : 1;
    this.end('¡Álbum completo!', {
      delay: 1.5, outcome: 'won', stars, detail: stars < 3 ? 'Tres estrellas: que no te vean y sin entretenerte.' : undefined, stats: [{ label: 'Turnos', value: String(state.turn) }, { label: 'Ideal', value: String(level.par) }, { label: 'Pilladas', value: String(times) }],
      coins: 6 + stars * 4 + Math.floor(Number(level.id) / 2) + api.upgrade('coin') * 4,
      counts: { wins: 1, photos: room.photos.length, ghost: Number(times === 0), hides: this.hides, keys: Number(state.key), wing: Number(level.id) },
    });
  }

  protected step(dt: number) {
    if (this.alarm > 0) {
      this.alarm -= dt;
      if (this.alarm <= 0 && this.hearts > 0) {
        this.state = this.safe;
        this.path = [];
      }
      return;
    }
    if (this.show && this.finished > 2.5) {
      this.finished = 0;
      this.state = this.safe = { cell: this.room.start, turn: 0, seen: 0, key: false };
      this.path = [];
    }
    if (this.finished) return;
    if (this.show && this.path.length === 0) this.path = solve(this.room, this.state) ?? [];
    this.wait -= dt;
    if (this.wait > (this.show ? -0.18 : 0) || this.path.length === 0) return;
    const [dx, dy] = this.path.shift()!;
    this.advance(dx, dy);
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    this.note.t -= dt;
    this.flash = Math.max(0, this.flash - dt * 2.5);
    if (this.finished) this.finished += dt;
    const swing = (from: number, to: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * Math.min(1, dt * 14);
    const goal = this.xy(this.state.cell);
    const before = this.body.x + this.body.y;
    this.body.x = damp(this.body.x, goal.x, 17, dt);
    this.body.y = damp(this.body.y, goal.y, 17, dt);
    this.stride += Math.abs(this.body.x + this.body.y - before);
    this.turn = swing(this.turn, this.yaw);
    this.eyes.forEach((eye, i) => {
      const { cell, dir } = guardAt(this.room, i, this.state.turn);
      const to = this.xy(cell);
      eye.x = damp(eye.x, to.x, 15, dt);
      eye.y = damp(eye.y, to.y, 15, dt);
      eye.yaw = swing(eye.yaw, this.facing(dir));
    });
  }

  override hud() {
    return [{ label: WINGS[this.zone]!, value: `N.º ${this.level.id}` }, { label: 'Fotos', value: `${this.taken}/${this.room.photos.length}` }, { label: 'Turnos', value: `${this.state.turn}/${this.level.par}`, hot: this.state.turn > this.level.par * 1.5 + 4 }];
  }

  private halls() {
    const { room, world: { bits, props } } = this;
    const look = WING[this.zone]!;
    bits.slab.put(0, -0.62, 0, { sx: 70, sy: 1, sz: 70, color: look.out });
    const inside = (cell: number) => cell >= 0 && cell < room.walls.length && !room.walls[cell];
    room.walls.forEach((wall, cell) => {
      const { x, y } = this.xy(cell);
      const [col, row] = [cell % room.cols, Math.floor(cell / room.cols)];
      if (!wall) {
        bits.tile.put(x, 0, y, { color: look.floor[(col + row) % 2] });
        return;
      }
      if (![-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => col + dx >= 0 && col + dx < room.cols && inside(cell + dx + dy * room.cols)))) return;
      const s = row > 0 && inside(cell - room.cols) ? 0.45 : 0.85;
      bits.wall.put(x, -0.1, y, { sy: s + 0.1, color: look.wall });
      bits.cap.put(x, (s - 1) * 0.9, y, { color: look.top });
    });
    const [w, h] = [room.cols / 2, room.rows / 2];
    for (let i = 0; i < 8; i++) {
      const side = i % 2 ? 1 : -1;
      if (i < 4) props[this.zone]!.put((i - 1.5) * 3, -0.12, -h - 2.1, { ry: (i - 1.5) * -0.2 });
      else props[this.zone]!.put(side * (w + 2.2), -0.12, -h + (i - 3) * 1.7, { ry: -side * 0.6 });
    }
    for (let i = 0; i < 12; i++) bits.rope.put((i - 5.5) * 1.3, -0.12, h + 1.1);
  }

  private things(time: number) {
    const { room, state, world: { bits, arts } } = this;
    const { cols } = room;
    room.photos.forEach((cell, i) => {
      const { x, y } = this.xy(cell);
      const done = (state.seen & (1 << i)) !== 0;
      bits.mat.put(x, 0, y, { color: done ? '#5ad08a' : '#ffffff', s: 0.9 });
      arts[this.art(i)]!.put(x, 0.62, y - 0.4, { rx: -0.42 });
      if (!done) bits.star.put(x + 0.42, 1.05, y - 0.35, { color: '#ffffff', s: 0.9 + Math.sin(time * 5 + i) * 0.35, rz: time });
    });
    const out = this.xy(room.exit);
    bits.exit.put(out.x, 0, out.y - 0.46, { color: this.open ? '#6af08a' : '#8a5a4a' });
    bits.sign.put(out.x, 0, out.y - 0.42, { color: this.open ? '#6af08a' : '#ff6a5a', rx: -0.1 });
    bits.mat.put(out.x, 0, out.y, { color: this.open ? '#6af08a' : '#7a7088' });
    for (const cell of room.plants) {
      const { x, y } = this.xy(cell);
      bits.plant.put(x, 0, y, { ry: cell, s: state.cell === cell ? 1.18 + Math.sin(time * 6) * 0.02 : 1 });
    }
    if (room.key >= 0 && !state.key) {
      const { x, y } = this.xy(room.key);
      bits.key.put(x, 0.55 + Math.sin(time * 3) * 0.08, y, { ry: time * 2 });
    }
    for (const cell of room.doors) {
      const { x, y } = this.xy(cell);
      bits.door.put(x, state.key ? -0.92 : -0.05, y, { ry: room.walls[cell - 1] && room.walls[cell + 1] ? 0 : 1.571 });
    }
    // Lo alumbrado ahora, en amarillo; lo que se alumbrará en el próximo turno, solo el borde.
    const now = new Set<number>();
    const soon = new Set<number>();
    room.guards.forEach((_, i) => {
      for (const cell of lit(room, guardAt(room, i, state.turn))) now.add(cell);
      for (const cell of lit(room, guardAt(room, i, state.turn + 1))) soon.add(cell);
    });
    for (const cell of now) {
      const { x, y } = this.xy(cell);
      bits.light.put(x, 0.005, y, { color: this.alarm > 0 ? '#ff5a4a' : '#ffcc10' });
    }
    for (const { cell, late } of room.lasers) {
      const { x, y } = this.xy(cell);
      const ry = room.walls[cell - 1] || room.walls[cell + 1] ? 0 : 1.571;
      bits.post.put(x, 0, y, { ry });
      if (laserOn(late, state.turn)) bits.ray.put(x, 0, y, { ry, color: '#ff3a5a' });
      if (laserOn(late, state.turn + 1)) soon.add(cell);
    }
    for (const cell of soon) {
      const { x, y } = this.xy(cell);
      bits.soon.put(x, 0, y, { color: now.has(cell) ? '#b86a00' : '#ff7a2a', s: 0.96 + Math.sin(time * 5) * 0.03 });
    }
    this.eyes.forEach((eye, i) => {
      const { spins } = room.guards[i]!;
      bits[spins ? 'turret' : 'guard'].put(eye.x, spins ? 0 : Math.abs(Math.sin((eye.x + eye.y) * 3)) * 0.05, eye.y, { ry: eye.yaw, color: spins ? '#e8ecf4' : '#dce4f4' });
      const length = lit(room, guardAt(room, i, state.turn)).length - 0.5;
      bits.cone.put(eye.x, 0.5, eye.y, { ry: eye.yaw, sz: length, sx: 0.7, color: '#fff0a0' });
      if (this.alarm > 0) bits.alarm.put(eye.x, 1.75 + Math.sin(time * 14) * 0.06, eye.y, { color: '#ff3a4a', s: 1.2 });
    });
    if (cols > 0 && this.flash > 0) bits.light.put(this.body.x, 0.02, this.body.y, { s: 1 + (1 - this.flash) * 2.4, sy: 1, color: '#ffffff' });
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, time, tall, api, room, body } = this;
    const mood = MOODS[this.zone]!;
    world.blend(mood, mood, 0);
    world.begin();
    this.halls();
    this.things(time);
    world.flush();
    const { group } = this.hero;
    const hidden = room.plants.has(this.state.cell);
    group.position.set(body.x, this.finished && this.hearts > 0 ? Math.abs(Math.sin(time * 8)) * 0.3 : Math.abs(Math.sin(this.stride * Math.PI)) * 0.06, body.y + (hidden ? -0.12 : 0.06));
    group.rotation.y = this.finished && this.hearts > 0 ? Math.sin(time * 5) * 0.5 : this.turn;
    group.scale.setScalar(hidden ? 0.74 : 0.84);
    this.hero.pose(time, this.stride);
    this.sparks.render();
    world.light(0, 0, 0);
    const jolt = this.shake.offset();
    const [jx, jy] = [jolt.x * 0.01, jolt.y * 0.01];
    const [w, h] = [room.cols / 2, room.rows / 2];
    if (this.show) {
      if (tall) world.aim(view, 34, [2, 12, 9], [0, 0, 0], true);
      else world.aim(view, 32, [-4.4, 8.6, 9], [-1.2, 0, 0], true);
      return;
    }
    const free = { top: view.top + (api.party ? 78 : 42), low: view.height - view.bottom - (tall ? 100 : 12) };
    const points: [number, number, number][] = [[-w, 0, h], [w + (tall ? 0 : 1.2), 0, h], [-w, 0.8, -h], [w, 0.8, -h]];
    world.frame(view, 28, free, points, (d, s) => [[jx + (tall ? 0 : 0.5), d * 0.82 + jy, d * 0.57 + s], [jx + (tall ? 0 : 0.5), jy, s]]);
    this.overlay(ctx, view);
  }

  private overlay(ctx: CanvasRenderingContext2D, view: View) {
    const { time } = this;
    if (this.flash > 0.6) {
      ctx.fillStyle = `rgba(255,255,255,${(this.flash - 0.6) * 1.2})`;
      ctx.fillRect(0, 0, view.width, view.height);
    }
    const y = view.top + (this.api.party ? 56 : 20);
    const total = 3 + this.api.upgrade('heart');
    for (let i = 0; i < total; i++) {
      const x = view.width / 2 + (i - (total - 1) / 2) * 34;
      for (const [r, color] of [[13, INK], [10, i < this.hearts ? '#ff6a7a' : '#5a5470']] as const) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(x, y + r);
        ctx.bezierCurveTo(x - r * 1.7, y - r * 0.2, x - r * 0.8, y - r * 1.4, x, y - r * 0.4);
        ctx.bezierCurveTo(x + r * 0.8, y - r * 1.4, x + r * 1.7, y - r * 0.2, x, y + r);
        ctx.fill();
      }
    }
    if (!this.finished) for (const i of [0, 1]) {
      const { x, y: py } = this.tool(i);
      circle(ctx, x, py, 38, INK);
      circle(ctx, x, py, 34, i === 0 ? CREAM : this.hints > 0 ? GOLD : '#9a90a8');
      if (i === 0) {
        for (const k of [-1, 1]) roundRect(ctx, x + k * 7 - 4, py - 18, 8, 20, 3, INK);
        text(ctx, 'ESPERA', x, py + 14, 11, INK);
      } else {
        text(ctx, String(this.hints), x, py - 6, 22, INK);
        text(ctx, 'PLANO', x, py + 14, 11, INK);
      }
    }
    const tips: Record<string, string> = { 1: 'Haz la foto y sal. Todos se mueven a la vez que tú', 2: 'Detrás de la planta no te ven', 3: 'El borde naranja avisa de lo que alumbrarán después', 7: 'Las torretas giran un cuarto en cada turno', 13: 'Busca la llave para abrir la puerta', 19: 'El láser: dos turnos encendido, dos apagado' };
    const intro = tips[this.level.id];
    const message = this.note.t > 0 ? this.note.text : intro && time < 7 ? intro : '';
    if (!message) return;
    const wide = Math.min(view.width - 16, message.length * 9 + 40);
    const my = this.tall ? y + 44 : view.height - view.bottom - 34;
    ctx.save();
    ctx.globalAlpha = clamp((this.note.t > 0 ? this.note.t : 7 - time) * 4, 0, 1);
    roundRect(ctx, view.width / 2 - wide / 2, my - 20, wide, 40, 4, GOLD);
    roundRect(ctx, view.width / 2 - wide / 2 + 3, my - 17, wide - 6, 34, 2, INK);
    text(ctx, message, view.width / 2, my + 1, Math.min(17, (wide - 26) / (message.length * 0.5)), CREAM);
    ctx.restore();
  }
}
