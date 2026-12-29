import { BaseScene, clamp, damp } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Dust, label, meter, Notes } from '@/game-kit/studio';
import { DIRS, Line, same } from './line';
import type { Cell, LineEvent } from './line';
import { Diorama, Engine, LANDS, livery, MOODS } from './models';

const TYPE = { family: "'Barlow Condensed'" };
const WHY = { edge: 'Se acabaron las vías: gira antes de la valla.', tail: 'Deja siempre una salida libre a la cola.', rock: 'Rodea los obstáculos, o coge el quitapiedras para apartarlos.' } as const;
/** Por debajo de aquí ya es agua. */
const SEA_LINE = -0.4;
const hash = (n: number) => Math.abs(Math.sin(n * 91.7) * 43758.5) % 1;

/** Cada viajero añade un vagón: llena el tren y llévalo a la estación. */
export class TrenDeLaTardeScene extends BaseScene {
  readonly sim: Line;
  readonly world: Diorama;
  private readonly engine: Engine;
  private readonly loco;
  private readonly smoke: Dust;
  private readonly dirt: Dust;
  private readonly notes = new Notes();
  private readonly show: boolean;
  private start: { x: number; y: number } | null = null;
  private view = [0, 0];
  private gone = 0;
  private puff = 0;
  private notice = 0;
  private banner = 2.4;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    const { width, height } = api.view;
    this.sim = new Line(api.seed, height > width, Object.fromEntries(['whistle', 'clock', 'mail', 'plow', 'fare'].map((id) => [id, api.upgrade(id)])));
    this.world = new Diorama(api.skin);
    this.engine = new Engine(api.skin);
    this.loco = this.engine.group;
    this.smoke = new Dust(this.world.scene, 260, -0.35, 0.7);
    this.dirt = new Dust(this.world.scene, 260, 5, 0.6);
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
    const { api, sim } = this;
    const { x, z } = this.at(cell);
    const say = (message: string, color = '#ffffff', life = 1.5) => { this.notes.say(message, color, life); this.notice = life; };
    const burst = (count: number, power: number, color = ['#c8bca4', '#8c8070']) => this.dirt.burst(x, 0.15, z, { count, color, speed: power, size: 0.12, grow: 0.9, life: 0.8, up: power, alpha: 0.55, spread: 0.35 });
    if (type === 'turn') api.play('tap', 0.7);
    else if (type === 'people') { api.play('coin', 0.9 + (sim.aboard % 8) * 0.06); say(`+${value}`); burst(8, 0.8); }
    else if (type === 'mail') { api.play('lap'); say(`Correo +${value}`, '#f0d090'); burst(10, 1); }
    else if (type === 'clock') { api.play('boost', 0.7); say('Marcha lenta', '#b8d4e0'); }
    else if (type === 'plow') { api.play('boost'); say('Quitapiedras montado', '#f0d090'); }
    else if (type === 'smash') { api.play('hit', 1.3); this.shake.add(7); say(`Vía libre +${value}`, '#f0d090'); burst(60, 3); }
    else if (type === 'tunnel') api.play('jump', 0.6);
    else if (type === 'open') { api.play('win', 0.9); say('Tren completo: a la estación', '#f0d090', 2.4); }
    else if (type === 'arrive') {
      api.play('win');
      this.banner = 2.6;
      say(`Llegada puntual +${value}`, '#f0d090', 2);
    } else if (type === 'crash') {
      api.play('hit', 0.7);
      this.shake.add(12);
      burst(70, 2.6);
      if (sim.lives > 0) say('Descarrilamiento', '#f0a088');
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
    this.smoke.update(dt);
    this.dirt.update(dt);
    this.notes.update(dt);
    this.notice = Math.max(0, this.notice - dt);
    if (this.sim.started || this.banner > 0.6) this.banner = Math.max(0, this.banner - dt);
    const { x, z } = this.loco.position;
    const turn = this.loco.rotation.y;
    const [tall, ahead] = this.engine.stack;
    this.view = [damp(this.view[0]!, x, 7, dt), damp(this.view[1]!, z, 7, dt)];
    const moving = this.sim.started && this.sim.rest === 0;
    this.puff -= dt;
    if (tall && this.puff <= 0 && !this.sim.over) {
      this.smoke.burst(x + Math.sin(turn) * ahead, tall, z + Math.cos(turn) * ahead, { count: moving ? 2 : 1, color: ['#e4e0dc', '#a8a4a0', '#c8c4c0'], speed: 0.12, size: moving ? 0.13 : 0.08, grow: 0.42, life: moving ? 1.5 : 1.1, up: moving ? 1.1 : 0.5, alpha: moving ? 0.4 : 0.22, spread: 0.02, drift: [-0.35, 0, 0] });
      this.puff = moving ? 0.07 : 0.16;
    }
  }

  override hud() {
    const { aboard, need, line, lives } = this.sim;
    return [...this.scoreHud(), { label: `Línea ${line}`, value: `${Math.min(aboard, need)}/${need}` }, { label: 'Silbatos', value: String(lives), hot: lives === 1 }];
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
    const { world, sim } = this;
    const kind = (sim.line - 1) % 4;
    const [w, d] = [sim.cols / 2, sim.rows / 2];
    world.lay(kind, sim.cols, sim.rows);
    if (kind === 1) world.tide(time);
    const edge = kind === 3 ? bits.fence : bits.post;
    for (let i = 0; i < sim.cols; i++) for (const k of [-1, 1]) edge.put(i - w, 0, k * (d + 0.1));
    for (let i = 0; i < sim.rows; i++) for (const k of [-1, 1]) edge.put(k * (w + 0.1), 0, d - i, { ry: Math.PI / 2 });
    const busy = (x: number, z: number) => sim.cars.some((car) => { const at = this.at(car); return Math.hypot(at.x - x, at.z - z) < 0.75; });
    const floor = (x: number, z: number) => world.heightAt(kind, x, z, w, d);
    // Hierba y piedras sueltas; dentro, solo donde no pasa el tren.
    if (kind < 2) for (let i = 0; i < 600; i++) {
      const [x, z] = [(hash(i + 0.3) - 0.5) * (w * 2 + 5), (hash(i + 0.7) - 0.5) * (d * 2 + 4)];
      const inside = Math.abs(x) < w && Math.abs(z) < d;
      const y = floor(x, z);
      if ((inside && (i % 5 > 2 || busy(x, z))) || y < -0.25) continue;
      bits.grass.put(x, y, z, { s: 0.08 + hash(i) * (inside ? 0.05 : 0.14), ry: i, color: kind ? '#b0b070' : i % 2 ? '#8c9c50' : '#788c40' });
    }
    // Lo que rodea la vía: lo alto, atrás y a los lados, para no taparla.
    for (let i = 0; i < 150; i++) {
      const [a, b, h] = [hash(i + 0.1), hash(i + 0.55), hash(i + 0.9)];
      const [x, z] = [(a - 0.5) * (w * 2 + 22), -d - 13 + b * (d * 2 + 17)];
      const out = Math.max(Math.abs(x) - w, Math.abs(z) - d);
      const front = z > d;
      if (out < 0.7) continue;
      const y = floor(x, z);
      if (kind === 0) {
        if (i % 14 === 0 && !front && out > 1.4) bits.house.put(x, y, z, { ry: h * 0.9 - 0.45, color: i % 28 ? '#8c4c34' : '#7c5c48' });
        else if (i % 3 === 0) bits.oak.put(x, y - 0.05, z, { s: (front ? 0.1 : 0.17) + h * 0.07, ry: i, color: ['#c8cc84', '#a4b464', '#d8b460'][i % 5 % 3]! });
        else if (i % 3 === 1) bits.bush.put(x, y, z, { s: 0.11 + h * 0.09, ry: i, color: '#b0b86c' });
        else if (i % 9 === 2) bits.bale.put(x, y, z, { s: 0.5, ry: i });
      } else if (kind === 1) {
        if (y < SEA_LINE) { if (i % 11 === 3 && out > 3) bits.boat.put(x, -0.42 + Math.sin(time * 1.4 + i) * 0.03, z, { ry: i + time * 0.02, rz: Math.sin(time + i) * 0.05, s: 0.8 }); else if (i % 6 === 0) bits.rock.put(x, -0.5, z, { s: 0.5 + h * 0.6, ry: i, color: '#a89880' }); }
        else if (x < -w - 0.8) (i % 9 === 0 && out > 1.4 ? bits.house : i % 2 ? bits.pine : bits.bush).put(x, y - 0.05, z, { s: i % 9 === 0 && out > 1.4 ? 1 : 0.12 + h * 0.07, ry: i % 9 ? i : 0.3, color: i % 9 ? '#b8bc84' : '#a85c3c' });
        else if (i % 3 === 0) bits.rock.put(x, y - 0.05, z, { s: 0.25 + h * 0.35, ry: i, color: '#c0ac8c' });
      } else if (kind === 2) {
        if (i % 17 === 0 && !front && out < 5) bits.house.put(x, y - 0.1, z, { ry: h - 0.5, color: '#dce4ec' });
        else if (y < 3.4 && i % 5) (i % 3 ? bits.fir : bits.pine).put(x, y - 0.08, z, { s: (front ? 0.09 : 0.14) + h * 0.08, ry: i });
        else if (i % 5 === 0) bits.rock.put(x, y - 0.1, z, { s: 0.6 + h, ry: i, color: '#8c9098' });
      }
    }
    if (kind === 3) {
      for (let i = -6; i <= 6; i++) for (let j = 0; j < 8; j++) {
        const [x, z] = [i * 2.1, -d - 1.9 + j * 2.1 - 6.3];
        const h = hash(i * 13 + j * 7 + 90);
        const out = Math.max(Math.abs(x) - w, Math.abs(z) - d);
        if (out < 1.1 || h < 0.1) continue;
        (h > 0.55 ? bits.flatsB : bits.flatsA).put(x, 0, z, { sy: (0.45 + h * 0.6) * (z > -d ? 0.55 : 1), ry: Math.floor(h * 4) * Math.PI / 2 });
      }
      for (let i = 0; i < 6; i++) for (const k of [-1, 1]) {
        const x = -w + 1 + (i * (w * 2 - 2)) / 5;
        bits.lamp.put(x, 0, k * (d + 0.4), { ry: k > 0 ? Math.PI : 0 });
        bits.pool.put(x, 0.02, k * (d - 0.1), { s: 1.5 });
      }
    }
    if (kind === 1) bits.lighthouse.put(w + 1.5, -0.25, -d - 1.2, { s: 1.15 });
    if (kind === 2) for (let i = 0; i < 90; i++) bits.flake.put(-11 + hash(i) * 22 + Math.sin(time + i) * 0.3, 9 - ((time * (0.7 + hash(i + 9) * 0.6) + i) % 9), -9 + hash(i + 30) * 18);
    for (const [i, cell] of sim.rocks.entries()) {
      const { x, z } = this.at(cell);
      if (kind === 0) (i % 2 ? bits.cow : bits.bale).put(x, 0, z, { ry: i * 1.7 + (i % 2 ? Math.sin(time * 0.5 + i) * 0.12 : 0), s: i % 2 ? 1.05 : 0.95 });
      else if (kind === 3) bits.crate.put(x, 0, z, { ry: (i % 2) * Math.PI / 2, color: ['#8c4428', '#2c5870', '#6c6c34'][i % 3]! });
      else {
        bits.rock.put(x, 0, z, { ry: i * 2, color: kind === 1 ? '#c0a884' : '#8c9098' });
        if (kind === 2) bits.cap.put(x, 0, z, { ry: i * 2 });
      }
    }
  }

  private stops(time: number) {
    const { bits } = this.world;
    const { sim } = this;
    const dark = (sim.line - 1) % 4 === 3;
    if (sim.tunnels) for (const hole of sim.tunnels) {
      const { x, z } = this.at(hole);
      bits.tunnel.put(x, 0, z, { color: ['#a4a87c', '#c8b08c', '#c4ccd4', '#7c8084'][(sim.line - 1) % 4]! });
    }
    const home = this.at(sim.station);
    const pulse = 1 + Math.sin(time * 4) * 0.05;
    bits.station.put(home.x, 0, home.z);
    bits.signal.put(home.x + 0.62, 0, home.z + 0.5, { color: sim.open ? '#3cd070' : '#e0301c' });
    if (sim.open) bits.ring.put(home.x, 0.05, home.z, { color: '#e8a83c', s: 1.45 * pulse });
    else for (const k of [-1, 1]) bits.barrier.put(home.x, 0, home.z + k * 0.54);
    if (dark || sim.open) bits.pool.put(home.x, 0.03, home.z, { s: 1.5 });
    const wait = this.at(sim.stop);
    bits.halt.put(wait.x, 0, wait.z);
    bits.ring.put(wait.x, 0.05, wait.z, { color: (sim.line - 1) % 4 === 2 ? '#c4541c' : '#f4e8c8', s: pulse * 1.05 });
    if (dark) bits.pool.put(wait.x, 0.1, wait.z, { s: 1.2 });
    this.world.passenger(sim.counts.people, wait.x, wait.z, time);
    if (!sim.extra) return;
    const { kind, cell, left } = sim.extra;
    const { x, z } = this.at(cell);
    if (left < 2 && Math.floor(time * 5) % 2) return;
    bits[kind === 'mail' ? 'sack' : kind].put(x, 0.08 + Math.sin(time * 3) * 0.03, z, { ry: Math.sin(time * 1.2) * 0.7, s: 1.25 });
    bits.ring.put(x, 0.04, z, { color: '#e8a83c', s: 0.45 + (left / 8) * 0.5 });
  }

  private train() {
    const { bits } = this.world;
    const { sim } = this;
    const t = sim.derailed || sim.over ? 1 : sim.t;
    const head = this.place(0, t);
    const off = sim.derailed || sim.over;
    this.gone = off ? Math.min(1, this.gone + 0.12) : 0;
    this.engine.run(Math.min(0.3, Math.hypot(head.x - this.loco.position.x, head.z - this.loco.position.z)));
    this.loco.position.set(head.x, this.gone * 0.03, head.z);
    this.loco.rotation.set(0, head.turn + this.gone * 0.25, this.gone * 0.42);
    if (sim.plow) bits.plow.put(head.x + Math.sin(head.turn) * 0.5, 0, head.z + Math.cos(head.turn) * 0.5, { ry: head.turn });
    if ((sim.line - 1) % 4 === 3) bits.pool.put(head.x + Math.sin(head.turn) * 1.3, 0.05, head.z + Math.cos(head.turn) * 1.3, { ry: head.turn, sx: 0.6, sz: 1.2 });
    const steam = !['diesel', 'electric'].includes(livery(this.api.skin).kind);
    for (let i = 0; i < sim.cars.length; i++) {
      // Las vías se ponen solas bajo el tren, y una casilla por delante.
      for (let k = 0; k < 7; k++) {
        const spot = this.place(i, (k + 0.5) / 7);
        bits.rail.put(spot.x, 0, spot.z, { ry: spot.turn, sz: 1.25 });
        bits.bed.put(spot.x, k * 0.0012, spot.z, { ry: spot.turn });
      }
      for (let k = 0; k < 5; k++) {
        const spot = this.place(i, (k + 0.5) / 5);
        bits.sleeper.put(spot.x, 0, spot.z, { ry: spot.turn });
      }
      if (i === 0 || i === sim.cars.length - 1) continue;
      const { x, z, turn } = this.place(i, t);
      (i === 1 && steam ? bits.tender : bits.car).put(x, 0, z, { ry: turn });
    }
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
    this.smoke.render();
    this.dirt.render();
    const jolt = this.shake.offset();
    const [jx, jz] = [jolt.x * 0.015, jolt.y * 0.015];
    world.light(0, 0, 0);
    const tall = view.height > view.width;
    if (this.show) {
      const [x, z] = this.view as [number, number];
      if (tall) world.aim(view, 40, [x + 1, 4.4, z + 5.6], [x, 0.1, z + 0.4]);
      else world.aim(view, 34, [x - 0.2, 2.7, z + 5], [x - 0.75, 0.2, z]);
      return;
    }
    if (tall) world.aim(view, 44, [jx, 21.4, 12.4 + jz], [jx, 0, -0.5 + jz]);
    else world.aim(view, 40, [jx, 14.6, 9.6 + jz], [jx, 0, -0.35 + jz]);
    if (sim.slow > 0) {
      label(ctx, 'Marcha lenta', 18, view.top + 16, 15, '#f0f0e8', TYPE, 'left');
      meter(ctx, 18, view.top + 28, 120, 3, clamp(sim.slow / (6 + this.api.upgrade('clock') * 1.2), 0, 1), '#e0a44c');
    }
    if (this.banner > 0) this.ticket(ctx, view);
    else if (!sim.started && sim.rest === 0) label(ctx, 'Gira para arrancar', view.width / 2, view.height - 40, 23, '#f4f0e4', TYPE);
    // Sobre la nieve, el aviso necesita un fondo.
    if (kind === 2 && this.notice > 0 && this.banner <= 0) {
      ctx.fillStyle = `rgb(14 18 20 / ${clamp(this.notice * 3, 0, 1) * 0.6})`;
      ctx.fillRect(view.width / 2 - 170, view.top + view.height * 0.12 - 22, 340, 44);
    }
    this.notes.render(ctx, view.width / 2, view.top + view.height * 0.12, tall ? 25 : 28, TYPE);
  }

  /** Cada línea se anuncia en una franja. */
  private ticket(ctx: CanvasRenderingContext2D, { width, height }: View) {
    const { line, need } = this.sim;
    const y = height * 0.36;
    ctx.save();
    ctx.globalAlpha = clamp(this.banner * 3, 0, 1);
    ctx.fillStyle = 'rgb(14 18 20 / .78)';
    ctx.fillRect(0, y - 58, width, 116);
    label(ctx, `Línea ${line}`, width / 2, y - 33, 17, '#d8a850', TYPE);
    label(ctx, LANDS[(line - 1) % 4]!, width / 2, y, 38, '#f4f0e4', TYPE);
    label(ctx, `Recoge ${need} viajeros y ve a la estación`, width / 2, y + 34, 17, '#c8ccc8', TYPE);
    ctx.restore();
  }
}
