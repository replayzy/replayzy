import { BaseScene, clamp, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { DIRS, Line, same } from './line';
import type { Cell, LineEvent } from './line';
import { Diorama, engine, LANDS, MOODS, paint } from './models';

const INK = '#13233a';
const CREAM = '#f6e7c6';
const COATS = ['#e84a4a', '#3f8ae0', '#f0b02e', '#4faa5a', '#a85ac8', '#f07ab0', '#ffffff'] as const;
const WHY = { edge: 'Se acabaron las vías: gira antes de la valla.', tail: 'Deja siempre una salida libre a la cola.', rock: 'Rodea los obstáculos, o coge la pala roja para apartarlos.' } as const;
const hash = (n: number) => Math.abs(Math.sin(n * 91.7) * 43758.5) % 1;

/** Cada viajero añade un vagón: llena el tren y llévalo a la estación. */
export class TrenDeLaTardeScene extends BaseScene {
  readonly sim: Line;
  readonly world = new Diorama();
  private readonly loco;
  private readonly sparks = new Sparks(this.world.scene, { max: 220 });
  private readonly show: boolean;
  private start: { x: number; y: number } | null = null;
  private smoke: { x: number; y: number; z: number; t: number }[] = [];
  private puff = 0;
  private banner = 2.4;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    const { width, height } = api.view;
    this.sim = new Line(api.seed, height > width, Object.fromEntries(['whistle', 'clock', 'mail', 'plow', 'fare'].map((id) => [id, api.upgrade(id)])));
    this.loco = engine(api.skin);
    this.world.scene.add(this.loco);
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type === 'down') this.start = { x, y };
    else if (type === 'move' && this.start) {
      const [dx, dy] = [x - this.start.x, y - this.start.y];
      if (Math.hypot(dx, dy) < 22) return;
      this.sim.steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
      this.start = { x, y };
    } else if (type !== 'move') this.start = null;
  }

  protected action(action: string, down: boolean) {
    if (down) this.sim.steer(action);
  }

  /** En la portada conduce solo: gira hacia el viajero si hay sitio. */
  private autopilot() {
    const { sim } = this;
    const [x, y] = sim.cars[0]!;
    const bad = ([cx, cy]: Cell) => cx < 0 || cy < 0 || cx >= sim.cols || cy >= sim.rows || sim.rocks.some((one) => same(one, [cx, cy])) || same(sim.station, [cx, cy]) || sim.cars.some((one) => same(one, [cx, cy])) || (sim.tunnels?.some((one) => same(one, [cx, cy])) ?? false);
    const best = Object.entries(DIRS).filter(([, [dx, dy]]) => !bad([x + dx, y + dy])).toSorted(([, a], [, b]) => Math.hypot(x + a[0] - sim.stop[0], y + a[1] - sim.stop[1]) - Math.hypot(x + b[0] - sim.stop[0], y + b[1] - sim.stop[1]))[0];
    if (best) sim.steer(best[0]);
    sim.started = true;
    sim.lives = 3;
  }

  protected step(dt: number) {
    const { sim } = this;
    if (this.show && sim.t < 0.1) this.autopilot();
    if (this.show && sim.cars.length > 9) sim.cars.pop();
    sim.step(dt);
    this.score = sim.score;
    for (const event of sim.events.splice(0)) this.react(event);
  }

  private at([x, y]: readonly [number, number]) {
    return { x: x - (this.sim.cols - 1) / 2, z: y - (this.sim.rows - 1) / 2 };
  }

  private react({ type, cell, value = 0, why }: LineEvent) {
    const { api, sparks, sim } = this;
    const { x, z } = this.at(cell);
    const pop = (message: string, color: string, size: number) => {
      const spot = this.world.project(api.view, x, 1.4, z);
      this.popups.add(clamp(spot.x, 80, api.view.width - 80), Math.max(spot.y, api.view.top + 40), message, color, size);
    };
    const burst = (count: number, color: string[], speed = 3, up = 4) => sparks.burst(x, 0.6, z, { count, color, speed, size: 0.12, up });
    if (type === 'turn') api.play('tap', 0.7);
    else if (type === 'people') { api.play('coin', 0.9 + (sim.aboard % 8) * 0.06); pop(`+${value}`, '#fff', 30); burst(12, ['#ffffff', '#e5a93b']); }
    else if (type === 'mail') { api.play('lap'); pop(`¡Correo! +${value}`, '#ffe08a', 34); burst(18, ['#ffffff', CREAM]); }
    else if (type === 'clock') { api.play('boost', 0.7); pop('¡Con calma!', '#a8e4ff', 32); }
    else if (type === 'plow') { api.play('boost'); pop('¡Quitapiedras!', '#ffb0a0', 32); }
    else if (type === 'smash') { api.play('hit', 1.3); this.shake.add(9); pop(`¡Fuera! +${value}`, '#ffe08a', 34); burst(30, ['#c8c0b0', '#8a8278', '#ffffff'], 6, 6); }
    else if (type === 'tunnel') api.play('jump', 0.6);
    else if (type === 'open') { api.play('win', 0.9); this.popups.add(api.view.width / 2, api.view.height * 0.3, '¡Tren lleno! A la estación', '#ffe08a', 36); }
    else if (type === 'arrive') {
      api.play('win');
      this.banner = 2.6;
      this.popups.add(api.view.width / 2, api.view.height * 0.58, `¡Puntuales! +${value}`, '#ffe08a', 40);
      burst(50, ['#e5a93b', '#c8402e', '#ffffff', '#4faa5a'], 7, 8);
    } else if (type === 'crash') {
      api.play('hit', 0.7);
      this.shake.add(15);
      burst(34, ['#ffffff', '#c8c0b0', INK], 5, 6);
      if (sim.lives > 0) pop('¡Frenazo!', '#ffb0a0', 38);
    } else this.finale(why ?? 'edge');
  }

  private finale(why: keyof typeof WHY) {
    const { counts, score, line } = this.sim;
    this.end('Fin de trayecto', {
      delay: 0.9, score, coins: counts.fares, counts: { ...counts, line }, detail: WHY[why],
      stats: [{ label: 'Viajeros', value: String(counts.people) }, { label: 'Líneas completas', value: String(counts.lines) }, { label: 'Tren más largo', value: `${Math.max(counts.cars, this.sim.cars.length - 2)} vagones` }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    if (this.sim.started || this.banner > 0.6) this.banner = Math.max(0, this.banner - dt);
    this.puff -= dt;
    if (this.puff <= 0 && this.sim.started && this.sim.rest === 0) {
      const { x, z } = this.loco.position;
      const turn = this.loco.rotation.y;
      this.smoke.push({ x: x + Math.sin(turn) * 0.42, y: 1, z: z + Math.cos(turn) * 0.42, t: 0 });
      this.puff = 0.14;
    }
    for (const one of this.smoke) {
      one.t += dt;
      one.y += dt * 1.3;
      one.x -= dt * 0.35;
    }
    this.smoke = this.smoke.filter((one) => one.t < 1.3);
  }

  override hud() {
    const { aboard, need, line, lives } = this.sim;
    return [...this.scoreHud(), { label: `Línea ${line}`, value: `${Math.min(aboard, need)}/${need}` }, { label: 'Silbatos', value: '●'.repeat(lives) || '–', hot: lives === 1 }];
  }

  /** Posición suavizada de un vagón: los giros salen redondos y los túneles no cruzan el mapa. */
  private place(i: number, t: number) {
    const { cars, dir, derailed, over } = this.sim;
    const here = cars[i]!;
    const near = (cell: Cell | undefined, fallback: Cell): Cell => (cell && Math.abs(cell[0] - here[0]) + Math.abs(cell[1] - here[1]) === 1 ? cell : fallback);
    const [older, newer] = [cars[i + 1], i === 0 ? ([here[0] + dir[0], here[1] + dir[1]] as Cell) : cars[i - 1]];
    const flip = (cell: Cell): Cell => [here[0] * 2 - cell[0], here[1] * 2 - cell[1]];
    const back = near(older, flip(near(newer, [here[0] + 1, here[1]])));
    const next = near(newer, flip(back));
    const from = [(back[0] + here[0]) / 2, (back[1] + here[1]) / 2] as const;
    const to = i === 0 && (over || derailed) ? here : ([(here[0] + next[0]) / 2, (here[1] + next[1]) / 2] as const);
    const mix = (p: number, q: number, r: number) => (1 - t) ** 2 * p + 2 * t * (1 - t) * q + t * t * r;
    const slope = (p: number, q: number, r: number) => (1 - t) * (q - p) + t * (r - q);
    return { ...this.at([mix(from[0], here[0], to[0]), mix(from[1], here[1], to[1])]), turn: Math.atan2(slope(from[0], here[0], to[0]) || 1e-6, slope(from[1], here[1], to[1])) };
  }

  private land(time: number) {
    const { bits } = this.world;
    const { sim } = this;
    const kind = (sim.line - 1) % 4;
    const { ground, edge, tree } = LANDS[kind]!;
    const [w, d] = [sim.cols / 2, sim.rows / 2];
    for (let x = 0; x < sim.cols; x++) for (let y = 0; y < sim.rows; y++) {
      const spot = this.at([x, y]);
      bits.tile.put(spot.x, 0, spot.z, { color: ground[(x + y) % 2]! });
    }
    // La maqueta, sobre su mesa.
    bits.base.put(0, -0.55, 0, { sx: w * 2 + 5.4, sy: 0.7, sz: d * 2 + 5.4, color: edge });
    bits.base.put(0, -1.15, 0, { sx: w * 2 + 6, sy: 0.6, sz: d * 2 + 6, color: '#7a4a2e' });
    bits.base.put(0, -4.5, 0, { sx: 120, sy: 1, sz: 120, color: ['#e8b070', '#7fc8e0', '#a8bcdc', '#3a3f6a'][kind]! });
    for (let i = 0; i < sim.cols; i++) for (const k of [-1, 1]) bits.post.put(i - w, 0, k * (d + 0.12), { color: '#ffffff' });
    for (let i = 0; i < sim.rows; i++) for (const k of [-1, 1]) bits.post.put(k * (w + 0.12), 0, d - i, { ry: Math.PI / 2, color: '#ffffff' });
    for (let i = 0; i < 64; i++) {
      const h = hash(i + kind * 70);
      const along = (i / 64) * (w + d) * 4;
      const out = 0.75 + h * 1.2;
      const [x, z] = along < w * 2 ? [along - w, -d - out] : along < w * 2 + d * 2 ? [w + out, along - w * 2 - d] : along < w * 4 + d * 2 ? [w * 3 + d * 2 - along, d + out] : [-w - out, w * 4 + d * 3 - along];
      const s = 0.8 + h * 0.6;
      if (kind === 0) (i % 4 === 0 ? bits.house : i % 3 ? bits.tree : bits.wheat).put(x, -0.2, z, { color: i % 4 === 0 || i % 3 === 0 ? '#ffffff' : tree, s: i % 4 === 0 ? 0.75 : s, ry: i });
      else if (kind === 1) { if (i % 9 === 4) bits.boat.put(x, -0.1 + Math.sin(time * 2 + i) * 0.05, z, { ry: i, s: 0.9 }); else if (i % 5 === 0) bits.palm.put(x, -0.25, z, { ry: i, s: s * 1.1 }); else if (i % 5 === 2) bits.stone.put(x, -0.25, z, { color: '#e8d0a0', s: 0.6 }); }
      else if (kind === 2) (i % 7 ? bits.fir : bits.house).put(x, -0.2, z, { color: i % 7 ? tree : '#ffffff', s: i % 7 ? s * 1.1 : 0.75, ry: i });
      else if (z < d) bits.block.put(x, -0.2, z, { color: ['#7a6ab8', '#5a7ac8', '#a86a9a', '#4a6a9a'][i % 4]!, sy: 0.5 + h * 1.1, s: 0.8 });
    }
    if (kind === 1) bits.light.put(w + 1.3, -0.2, -d - 1.2, { color: '#ffffff', s: 1.3 });
    if (kind === 2) for (let i = 0; i < 60; i++) bits.flake.put(-10 + hash(i) * 20 + Math.sin(time + i) * 0.3, 7 - ((time * (0.8 + hash(i + 9)) + i) % 7), -8 + hash(i + 30) * 16, { color: '#ffffff' });
    for (const [i, cell] of sim.rocks.entries()) {
      const { x, z } = this.at(cell);
      if (kind === 0) (i % 2 ? bits.cow : bits.hay).put(x, 0, z, { ry: i * 1.7 + (i % 2 ? Math.sin(time + i) * 0.2 : 0), s: i % 2 ? 1.25 : 1 });
      else if (kind === 3) bits.block.put(x, 0, z, { color: ['#c88a4a', '#5a9ac8', '#c86a7a'][i % 3]!, sy: 0.8 });
      else {
        bits.stone.put(x, 0, z, { ry: i * 2, color: kind === 1 ? '#c8a878' : '#8a94a8' });
        if (kind === 2) bits.snowcap.put(x, 0, z, { ry: i });
      }
    }
  }

  private stops(time: number) {
    const { bits } = this.world;
    const { sim } = this;
    if (sim.tunnels) for (const hole of sim.tunnels) {
      const { x, z } = this.at(hole);
      bits.hole.put(x, 0, z, { color: ['#7a9a4a', '#d8b070', '#b8c8e0', '#5a5f98'][(sim.line - 1) % 4]! });
    }
    const home = this.at(sim.station);
    bits.station.put(home.x, 0, home.z, { color: sim.open ? '#fff6dc' : '#c8bca8' });
    if (sim.open) {
      bits.beam.put(home.x, 0, home.z, { color: '#ffe08a', s: 1.2 + Math.sin(time * 5) * 0.08 });
      bits.arrow.put(home.x, 2.4 + Math.sin(time * 6) * 0.18, home.z, { color: '#ffd23f', s: 1.2 });
    } else bits.barrier.put(home.x, 0, home.z, {});
    const wait = this.at(sim.stop);
    const coat = COATS[sim.counts.people % 7]!;
    const hop = Math.abs(Math.sin(time * 5)) * 0.14;
    bits.waiting.put(wait.x, 0, wait.z);
    bits.person.put(wait.x, 0.06 + hop, wait.z, { color: coat, s: 1.2, ry: Math.sin(time * 2) * 0.4 });
    bits.head.put(wait.x, 0.76 + hop, wait.z, { color: '#f4c8a0', s: 1.15, ry: Math.sin(time * 2) * 0.4 });
    bits.hat.put(wait.x, 0.06 + hop, wait.z, { color: coat, s: 1.2 });
    bits.ring.put(wait.x, 0.12, wait.z, { color: '#ffffff', s: 1.15 + Math.sin(time * 5) * 0.12 });
    if (!sim.extra) return;
    const { kind, cell, left } = sim.extra;
    const { x, z } = this.at(cell);
    if (left < 2 && Math.floor(time * 8) % 2) return;
    bits[kind === 'mail' ? 'sack' : kind].put(x, 0.1 + Math.sin(time * 4) * 0.06, z, { ry: time * 1.6, s: 1.25 });
    bits.ring.put(x, 0.05, z, { color: '#ffd23f', s: 0.5 + (left / 8) * 0.7 });
    bits.beam.put(x, 0, z, { color: '#fff0b0', s: 0.8 });
  }

  private train() {
    const { bits } = this.world;
    const { sim } = this;
    const { body, trim } = paint(this.api.skin);
    const { rail } = LANDS[(sim.line - 1) % 4]!;
    const t = sim.derailed || sim.over ? 1 : sim.t;
    const head = this.place(0, t);
    this.loco.position.set(head.x, 0.06, head.z);
    this.loco.rotation.set(0, head.turn, sim.derailed || sim.over ? 0.5 : 0);
    this.loco.visible = !(sim.derailed && Math.floor(this.time * 12) % 2);
    if (sim.plow) bits.plow.put(head.x + Math.sin(head.turn) * 0.62, 0, head.z + Math.cos(head.turn) * 0.62, { ry: head.turn });
    for (let i = 0; i < sim.cars.length; i++) {
      // Las vías se ponen solas bajo el tren, y una casilla por delante.
      for (const k of [0.17, 0.5, 0.83]) {
        const spot = this.place(i, k);
        bits.sleeper.put(spot.x, 0, spot.z, { ry: spot.turn, color: rail });
        bits.rail.put(spot.x, 0, spot.z, { ry: spot.turn });
      }
      if (i === 0 || i === sim.cars.length - 1) continue;
      const { x, z, turn } = this.place(i, t);
      if (i === 1) {
        bits.coal.put(x, 0.06, z, { ry: turn, color: body });
        continue;
      }
      bits.car.put(x, 0.06, z, { ry: turn, color: i % 2 ? body : trim });
      if (i < 3) continue;
      const bob = Math.abs(Math.sin(this.time * 6 + i)) * 0.03;
      bits.head.put(x, 0.89 + bob, z, { ry: turn + 0.5, color: ['#f4c8a0', '#c88a5a', '#8a5a3a'][i % 3]! });
      bits.rider.put(x, 0.06 + bob, z, { ry: turn + 0.5, color: COATS[(i * 3 + sim.line) % 7]! });
    }
    for (const { x, y, z, t: age } of this.smoke) bits.puff.put(x, y, z, { s: (0.35 + age * 0.7) * clamp((1.3 - age) * 4, 0, 1), color: '#ffffff' });
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, sim, time } = this;
    const kind = (sim.line - 1) % 4;
    world.blend(MOODS[kind]!, MOODS[kind]!, 0);
    world.begin();
    this.land(time);
    this.stops(time);
    this.train();
    world.flush();
    this.sparks.render();
    const jolt = this.shake.offset();
    const [jx, jz] = [jolt.x * 0.015, jolt.y * 0.015];
    world.light(0, 0, 0);
    const tall = view.height > view.width;
    const { x, z } = this.loco.position;
    if (this.show) {
      if (tall) world.aim(view, 46, [x * 0.5 + 1, 6.4, z * 0.5 + 8], [x * 0.5, 0.4, z * 0.5 - 0.6]);
      else world.aim(view, 40, [x * 0.5 - 0.4, 5, z * 0.5 + 7.4], [x * 0.5 - 1.6, 0.2, z * 0.5 - 0.2]);
      return;
    }
    if (tall) world.aim(view, 44, [jx, 21.4, 12.4 + jz], [jx, 0, -0.5 + jz]);
    else world.aim(view, 40, [jx, 14.6, 9.6 + jz], [jx, 0, -0.35 + jz]);
    if (sim.slow > 0) {
      roundRect(ctx, 12, view.top + 12, 118, 24, 5, INK);
      roundRect(ctx, 15, view.top + 15, Math.max(10, 112 * clamp(sim.slow / (6 + this.api.upgrade('clock') * 1.2), 0, 1)), 18, 4, '#8fd0f0');
      text(ctx, 'Con calma', 71, view.top + 25, 13, INK);
    }
    if (this.banner > 0) this.ticket(ctx, view);
    else if (!sim.started && sim.rest === 0) text(ctx, 'Gira para arrancar', view.width / 2, view.height - 40, 24, '#fff');
    this.popups.render(ctx);
  }

  /** Cada línea se anuncia con su billete. */
  private ticket(ctx: CanvasRenderingContext2D, { width, height }: View) {
    const { line, need } = this.sim;
    const k = clamp(this.banner * 3, 0, 1);
    const w = Math.min(420, width - 40);
    ctx.save();
    ctx.translate(width / 2, height * 0.34 - (1 - k) * 60);
    ctx.globalAlpha = k;
    ctx.rotate(-0.02);
    roundRect(ctx, -w / 2 + 5, -53, w, 116, 8, 'rgba(19,35,58,.5)');
    roundRect(ctx, -w / 2, -58, w, 116, 8, CREAM);
    ctx.fillStyle = '#c8402e';
    ctx.fillRect(-w / 2, -40, w, 6);
    for (let i = 0; i < 9; i++) roundRect(ctx, w / 2 - 56, -26 + i * 9, 3, 5, 1, INK);
    text(ctx, `LÍNEA ${line}`, -22, -16, 19, '#c8402e');
    text(ctx, LANDS[(line - 1) % 4]!.name, -22, 12, Math.min(32, w / 12), INK);
    text(ctx, `Recoge ${need} viajeros y ve a la estación`, -22, 41, Math.min(15, w / 25), INK);
    text(ctx, String(need), w / 2 - 28, 6, 30, INK);
    ctx.restore();
  }
}
