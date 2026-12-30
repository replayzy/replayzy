import { BaseScene, clamp, damp } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Dust, label, Notes, Spring } from '@/game-kit/studio';
import { LEVELS, WINGS } from './levels';
import { ARTS, MOODS, Museum } from './models';
import { caught, guardAt, laserOn, lit, LOOK, parse, solve, step, WAYS } from './patrol';
import type { Room, State } from './patrol';
import { Guard, Photographer } from './people';

const PAPER = '#f4ead5';
const GOLD = '#d8ac58';
const RED = '#d8483c';
const TYPE = { family: "'Barlow Condensed'" };
/** Segundos que tarda un turno en dibujarse. */
const BEAT = 0.17;
/** Cuánto se abre una puerta al tener la llave. */
const AJAR = 1.5;

/** Mapi fotografía los cuadros de noche. Los vigilantes solo se mueven cuando se mueve ella. */
export class MuseoDeNocheScene extends BaseScene {
  readonly level;
  readonly room: Room;
  readonly world: Museum;
  state: State;
  /** Adonde vuelve si la pillan: la última foto o la entrada. */
  private safe: State;
  private readonly dust: Dust;
  private readonly hero: Photographer;
  private readonly guards: Guard[];
  private readonly show: boolean;
  private readonly body: { x: number; y: number };
  private readonly eyes: { x: number; y: number; yaw: number }[];
  private yaw = 0;
  private turn = 0;
  private readonly doors = new Spring(6, 0.7);
  private readonly notes = new Notes();
  private speed = 0;
  private readonly paces: number[];
  private drawn = 0;
  private wait = 0;
  private path: [number, number][] = [];
  private careful = false;
  private hearts: number;
  private hints: number;
  private times = 0;
  private told = false;
  private hides = 0;
  private alarm = 0;
  private flash = 0;
  private finished = 0;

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
    this.world = new Museum(this.room, this.zone, [...new Set(this.room.photos.map((_, i) => this.art(i)))]);
    this.dust = new Dust(this.world.scene, 160, 3, 0.4);
    this.paces = this.eyes.map(() => 0);
    this.hero = new Photographer(api.skin);
    this.guards = this.room.guards.map((_, i) => new Guard(i));
    this.world.scene.add(this.hero.group);
    this.guards.forEach((guard, i) => { if (!this.room.guards[i]!.spins) this.world.scene.add(guard.group); });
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
      this.notes.say('Ya no quedan más planos', PAPER, 2);
      return;
    }
    const path = solve(this.room, this.state);
    if (!path) return;
    this.hints -= 1;
    this.careful = false;
    this.path = path.slice(0, 5);
    this.notes.say('El plano dice: cinco pasos por aquí', PAPER, 2.4);
    this.api.play('boost');
  }

  private advance(dx: number, dy: number) {
    const { api, room, state } = this;
    if (dx || dy) this.yaw = Math.atan2(dx, dy);
    const next = step(room, state, dx, dy);
    if (!next) {
      this.path = [];
      const cell = state.cell + dx + dy * room.cols;
      if (cell === room.exit) this.notes.say('Antes de salir faltan fotos', PAPER, 2);
      else if (room.doors.has(cell)) this.notes.say('Esa puerta necesita la llave', PAPER, 2);
      api.play('hit', 1.5);
      return;
    }
    const danger = caught(room, next.cell, next.turn, state.cell);
    if (danger && this.careful) {
      this.path = [];
      this.notes.say('Cuidado: ahí te verían', PAPER, 1.6);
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
      this.notes.say('La llave', PAPER, 1.5);
    } else if (next.cell === room.exit) this.finale();
    else api.play('tap', dx || dy ? 0.8 : 0.5);
  }

  private shoot(next: State) {
    const art = this.art(this.room.photos.indexOf(next.cell));
    this.yaw = Math.PI;
    this.flash = 1;
    this.safe = next;
    this.path = [];
    this.careful = false;
    this.api.play('catch');
    this.notes.say(`Foto: «${ARTS[art]}»`, PAPER, 2.2);
  }

  private art(index: number) { return (LEVELS.indexOf(this.level) * 2 + index) % ARTS.length; }

  private busted() {
    this.path = [];
    this.alarm = 1.1;
    this.hearts -= 1;
    this.times += 1;
    this.shake.add(9);
    this.api.play('hit');
    this.notes.say('¡Alto ahí!', RED, 1.4);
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
    this.dust.update(dt);
    this.notes.update(dt);
    this.flash = Math.max(0, this.flash - dt * 1.5);
    if (this.finished) this.finished += dt;
    const swing = (from: number, to: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * Math.min(1, dt * 11);
    const goal = this.xy(this.state.cell);
    const [bx, by] = [this.body.x, this.body.y];
    this.body.x = damp(this.body.x, goal.x, 13, dt);
    this.body.y = damp(this.body.y, goal.y, 13, dt);
    this.speed = damp(this.speed, Math.hypot(this.body.x - bx, this.body.y - by) / Math.max(dt, 0.001), 18, dt);
    this.turn = swing(this.turn, this.yaw);
    this.eyes.forEach((eye, i) => {
      const { cell, dir } = guardAt(this.room, i, this.state.turn);
      const to = this.xy(cell);
      const [ex, ey] = [eye.x, eye.y];
      eye.x = damp(eye.x, to.x, 12, dt);
      eye.y = damp(eye.y, to.y, 12, dt);
      this.paces[i] = damp(this.paces[i]!, Math.hypot(eye.x - ex, eye.y - ey) / Math.max(dt, 0.001), 18, dt);
      eye.yaw = swing(eye.yaw, this.facing(dir));
    });
  }

  override hud() {
    return [{ label: WINGS[this.zone]!, value: `N.º ${this.level.id}` }, { label: 'Fotos', value: `${this.taken}/${this.room.photos.length}` }, { label: 'Turnos', value: `${this.state.turn}/${this.level.par}`, hot: this.state.turn > this.level.par * 1.5 + 4 }];
  }

  /** Lo que se ve alrededor de la sala: piezas grandes y cordones. */
  private halls() {
    const { room, world: { bits, shown } } = this;
    const [w, h] = [room.cols / 2, room.rows / 2];
    const show = (i: number, x: number, z: number, ry: number) => {
      shown[i % shown.length]!.put(x, -0.1, z, { ry });
      bits.halo.put(x, -0.085, z, { s: 3, color: '#54401f' });
    };
    for (let i = 0; i < 4; i++) show(i, (i - 1.5) * 3.1, -h - 2.1, (i - 1.5) * -0.12);
    for (const side of [-1, 1]) for (let i = 0; i < 2; i++) show(i + (side > 0 ? 1 : 0), side * (w + 2.1), -h + 2 + i * 3.4, -side * 0.7);
    for (let i = 0; i < 5; i++) bits.rope.put((i - 2) * 1.3, -0.1, h + 0.75);
  }

  private things(time: number, dt: number) {
    const { room, state, world } = this;
    const { bits, arts } = world;
    const alert = this.alarm > 0;
    room.photos.forEach((cell, i) => {
      const { x, y } = this.xy(cell);
      const done = (state.seen & (1 << i)) !== 0;
      const hung = (world.tops[cell - room.cols] ?? 0) > 0.6;
      const [py, pz, rx] = hung ? [0.66, y - 0.455, -0.07] : [0.68, y - 0.4, -0.2];
      arts.get(this.art(i))!.put(x, py, pz, { rx });
      bits.picture.put(x, py, pz, { rx });
      if (!hung) bits.easel.put(x, 0, y - 0.46);
      bits.halo.put(x, 0.004, y - 0.12, { s: 1.2, color: '#5c4826' });
      bits.goal.put(x, 0.012, y, { color: done ? '#5c9c6c' : '#f4ead5' });
    });
    const out = this.xy(room.exit);
    bits.exit.put(out.x, 0, out.y - 0.45);
    bits.sign.put(out.x, 0, out.y - 0.4, { color: this.open ? '#ffffff' : '#4c5450', rx: -0.1 });
    bits.rug.put(out.x, 0, out.y);
    if (this.open) bits.goal.put(out.x, 0.024, out.y, { color: '#58c880', s: 1 + Math.sin(time * 3) * 0.05 });
    for (const cell of room.plants) {
      const { x, y } = this.xy(cell);
      const near = Math.hypot(this.body.x - x, this.body.y - y) < 0.4;
      const shiver = near ? Math.min(1, this.speed * 0.6) : 0;
      // Se agacha detrás: la maceta queda delante.
      bits.plant.put(x, 0, y + (near ? 0.2 : 0), { ry: cell, rz: Math.sin(time * 19) * 0.05 * shiver + Math.sin(time * 0.8 + cell) * 0.012, s: 1 });
    }
    if (room.key >= 0 && !state.key) {
      const { x, y } = this.xy(room.key);
      bits.key.put(x, 0.42 + Math.sin(time * 2) * 0.025, y, { ry: time * 1.1, s: 1.15 });
      bits.goal.put(x, 0.012, y, { color: GOLD });
    }
    const swing = this.doors.to(state.key ? AJAR : 0, dt);
    for (const cell of room.doors) {
      const { x, y } = this.xy(cell);
      const across = room.walls[cell - 1] && room.walls[cell + 1];
      const ry = across ? 0 : Math.PI / 2;
      bits.jamb.put(x, 0, y, { ry });
      bits.leaf.put(x - Math.cos(ry) * 0.47, 0, y + Math.sin(ry) * 0.47, { ry: ry + swing });
    }
    // Lo alumbrado ahora, con velo de luz; lo que se alumbrará en el próximo turno, solo las esquinas.
    const now = new Set<number>();
    const soon = new Set<number>();
    room.guards.forEach((_, i) => {
      for (const cell of lit(room, guardAt(room, i, state.turn))) now.add(cell);
      for (const cell of lit(room, guardAt(room, i, state.turn + 1))) soon.add(cell);
    });
    for (const cell of now) {
      const { x, y } = this.xy(cell);
      bits.watch.put(x, 0.008, y, { color: alert ? '#d03018' : '#d89c30' });
    }
    for (const { cell, late } of room.lasers) {
      const { x, y } = this.xy(cell);
      const ry = room.walls[cell - 1] || room.walls[cell + 1] ? 0 : Math.PI / 2;
      bits.post.put(x, 0, y, { ry });
      if (laserOn(late, state.turn)) {
        bits.ray.put(x, 0, y, { ry });
        bits.watch.put(x, 0.008, y, { color: '#b02c1c' });
      }
      if (laserOn(late, state.turn + 1)) soon.add(cell);
    }
    for (const cell of soon) {
      const { x, y } = this.xy(cell);
      bits.soon.put(x, 0.016, y, { color: '#e8843c' });
    }
    this.eyes.forEach((eye, i) => {
      const { spins } = room.guards[i]!;
      const [dx, dz] = [Math.sin(eye.yaw), Math.cos(eye.yaw)];
      let from: [number, number, number] = [eye.x + dx * 0.22, 0.91, eye.y + dz * 0.22];
      if (spins) bits.turret.put(eye.x, 0, eye.y, { ry: eye.yaw });
      else {
        const guard = this.guards[i]!;
        guard.group.position.set(eye.x, 0, eye.y);
        guard.group.rotation.y = eye.yaw + Math.PI;
        guard.pose(time, dt, this.paces[i]!, alert);
        from = [guard.lamp.x, guard.lamp.y, guard.lamp.z];
      }
      const reach = lit(room, guardAt(room, i, state.turn)).length - 0.5;
      const beam = world.beams[i]!;
      beam.position.set(from[0] + dx * 0.1, from[1], from[2] + dz * 0.1);
      beam.target.position.set(eye.x + dx * 2.6, 0.1, eye.y + dz * 2.6);
      beam.target.updateMatrixWorld();
      beam.color.set(alert ? '#ffb090' : '#ffe8b8');
      world.haze.lamp(from[0], from[1], from[2], alert ? '#ff9070' : '#ffe4b0', 2.6, clamp(reach, 0.6, 3.4) + 0.3, [dx, -0.2, dz], 0.945);
    });
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, time, tall, api, room, body } = this;
    const dt = clamp(time - this.drawn, 0, 0.05);
    this.drawn = time;
    const mood = MOODS[this.zone]!;
    world.blend(mood, mood, 0);
    world.begin();
    this.halls();
    this.things(time, dt);
    world.flush();
    const { group } = this.hero;
    const hidden = room.plants.has(this.state.cell);
    const won = this.finished > 0 && this.hearts > 0;
    group.position.set(body.x, 0, body.y + (hidden ? -0.13 : 0.08));
    group.rotation.y = (won ? 0.5 : this.turn) + Math.PI;
    world.follow.position.set(body.x + 0.25, 1.5, body.y + 0.75);
    this.hero.pose(time, dt, { speed: this.speed, hidden: hidden && this.speed < 1.2, aim: this.flash, caught: this.alarm > 0 || (this.finished > 0 && this.hearts <= 0), won });
    this.dust.render();
    world.light(0, 0, 0);
    const jolt = this.shake.offset();
    const [jx, jy] = [jolt.x * 0.007, jolt.y * 0.007];
    const [w, h] = [room.cols / 2, room.rows / 2];
    if (this.show) {
      if (tall) world.aim(view, 34, [2, 9, 8], [0.2, 1.1, 0.6], true);
      else world.aim(view, 26, [-3.6, 5.8, 8.2], [-1.3, 0.35, 0], true);
      return;
    }
    const free = { top: view.top + (api.party ? 78 : 40), low: view.height - view.bottom - (tall ? 100 : 12) };
    const points: [number, number, number][] = [[-w + 0.4, 0, h - 0.4], [w - 0.4 + (tall ? 0 : 1.2), 0, h - 0.4], [-w + 0.4, 1, -h + 0.6], [w - 0.4, 1, -h + 0.6]];
    world.frame(view, 28, free, points, (d, s) => [[jx + (tall ? 0 : 0.5), d * 0.79 + jy, d * 0.61 + s], [jx + (tall ? 0 : 0.5), jy, s]]);
    this.overlay(ctx, view);
  }

  private overlay(ctx: CanvasRenderingContext2D, view: View) {
    const { time } = this;
    if (this.flash > 0.72) {
      ctx.fillStyle = `rgb(255 250 240 / ${(this.flash - 0.72) * 2.4})`;
      ctx.fillRect(0, 0, view.width, view.height);
    }
    const y = view.top + (this.api.party ? 56 : 20);
    const total = 3 + this.api.upgrade('heart');
    // Avisos que quedan: tarjetas de visitante, tachadas al gastarlas.
    label(ctx, 'Avisos', view.width / 2, y - 5, 14, 'rgb(244 234 213 / .72)', TYPE);
    for (let i = 0; i < total; i++) {
      const x = view.width / 2 + (i - (total - 1) / 2) * 22 - 7;
      ctx.fillStyle = i < this.hearts ? PAPER : 'rgb(244 234 213 / .2)';
      ctx.fillRect(x, y + 7, 14, 5);
    }
    if (!this.finished) for (const i of [0, 1]) {
      const { x, y: py } = this.tool(i);
      const on = i === 0 || this.hints > 0;
      ctx.fillStyle = 'rgb(16 17 22 / .78)';
      ctx.beginPath(); ctx.arc(x, py, 36, 0, 7); ctx.fill();
      ctx.strokeStyle = on ? 'rgb(244 234 213 / .55)' : 'rgb(244 234 213 / .2)'; ctx.lineWidth = 1.4; ctx.stroke();
      const ink = on ? PAPER : 'rgb(244 234 213 / .4)';
      if (i === 0) {
        ctx.fillStyle = ink;
        for (const k of [-1, 1]) ctx.fillRect(x + k * 5.5 - 2, py - 18, 4, 17);
      } else label(ctx, String(this.hints), x, py - 9, 24, on ? GOLD : ink, TYPE);
      label(ctx, i ? 'Plano' : 'Esperar', x, py + 13, 15, ink, TYPE);
    }
    const tips: Record<string, string> = { 1: 'Haz la foto y sal. Todos se mueven a la vez que tú', 2: 'Detrás de la planta no te ven', 3: 'Las esquinas naranjas avisan de lo que alumbrarán después', 7: 'Las torretas giran un cuarto en cada turno', 13: 'Busca la llave para abrir la puerta', 19: 'El láser: dos turnos encendido, dos apagado' };
    const intro = tips[this.level.id];
    if (intro && !this.told && time > 0.3) {
      this.told = true;
      this.notes.say(intro, PAPER, 7);
    }
    this.notes.render(ctx, view.width / 2, this.tall ? y + 46 : view.height - view.bottom - 34, 22, TYPE, true);
  }
}
