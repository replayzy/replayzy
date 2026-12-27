import { BaseScene, clamp, damp, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { Cinema, SNACKS } from './cinema';
import type { CinemaEvent, Walker } from './cinema';
import { COLS, open, ROWS, WAYS } from './maze';
import { GHOSTS, Hall, MOODS, ROOMS, Usher } from './models';

const RED = '#e33b2e';
const SILVER = '#f4ecd8';
const TITLES = ['EL PASILLO MALDITO', 'LA BUTACA VACÍA', 'NO BAJES AL SÓTANO', 'EL REGRESO DEL PASILLO', 'LA BUTACA CONTRAATACA', 'ALGO EN LAS TUBERÍAS'] as const;
const hash = (n: number) => Math.abs(Math.sin(n * 71.3) * 43758.5) % 1;

/** El cine está encantado: recoge las palomitas y alumbra a los fantasmas. */
export class BuuuScene extends BaseScene {
  readonly sim: Cinema;
  readonly world = new Hall();
  private readonly hero: Usher;
  private readonly sparks = new Sparks(this.world.scene, { max: 220 });
  private readonly show: boolean;
  private swipe: { x: number; y: number } | null = null;
  private turn = 0;
  private phase = 0;
  private eye = { x: 0, z: 3 };
  private boo = 0;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.sim = new Cinema(api.seed, Object.fromEntries(['speed', 'light', 'lives', 'snack', 'tip'].map((id) => [id, api.upgrade(id)])));
    this.hero = new Usher(api.skin);
    this.world.scene.add(this.hero.group);
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type === 'down') this.swipe = { x, y };
    else if (type === 'move' && this.swipe) {
      const [dx, dy] = [x - this.swipe.x, y - this.swipe.y];
      if (Math.hypot(dx, dy) < 18) return;
      this.sim.want = Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
      this.swipe = { x, y };
    } else if (type !== 'move') this.swipe = null;
  }

  protected action(action: string, down: boolean) {
    if (down && action in WAYS) this.sim.want = WAYS[action as keyof typeof WAYS];
  }

  /** En la portada pasea sin que le pillen. */
  private autopilot() {
    const { sim } = this;
    const { hero, maze } = sim;
    sim.lives = 3;
    for (const ghost of sim.ghosts) ghost.wait = Math.max(ghost.wait, Math.hypot(ghost.x - hero.x, ghost.y - hero.y) < 3 ? 0.4 : 0);
    if (hero.t > 0.1) return;
    const ways = Object.values(WAYS).filter(([x, y]) => open(maze, hero.x + x, hero.y + y) && (x !== -hero.dir[0] || y !== -hero.dir[1]) && hero.y + y > 10);
    if (ways.length > 0) sim.want = ways[Math.floor(this.rng() * ways.length)]!;
  }

  protected step(dt: number) {
    const { sim } = this;
    if (this.show) this.autopilot();
    sim.step(dt);
    this.score = sim.score;
    for (const event of sim.events.splice(0)) this.react(event);
  }

  private at(who: { x: number; y: number }) {
    return { x: who.x - (COLS - 1) / 2, z: who.y - (ROWS - 1) / 2 };
  }

  private place({ x, y, dir, t }: Walker) {
    return this.at({ x: x + dir[0] * t, y: y + dir[1] * t });
  }

  private react({ type, x, y, value = 0, name = 0 }: CinemaEvent) {
    const { api, sparks, sim } = this;
    const spot = this.at({ x, y });
    const pop = (message: string, color: string, size: number) => {
      const point = this.world.project(api.view, spot.x, 1.6, spot.z);
      this.popups.add(clamp(point.x, 90, api.view.width - 90), point.y, message, color, size);
    };
    const burst = (count: number, color: string[], speed = 3, up = 4) => sparks.burst(spot.x, 0.7, spot.z, { count, color, speed, size: 0.12, up });
    if (type === 'corn') api.play('tap', 1.3 + (sim.counts.corn % 2) * 0.25);
    else if (type === 'light') { api.play('boost'); pop('¡A por ellos!', '#ffe08a', 36); burst(26, ['#ffe08a', '#ffffff'], 6, 5); }
    else if (type === 'dark') api.play('tap', 0.5);
    else if (type === 'scare') { api.play('coin', 0.8 + sim.chain * 0.15); pop(`¡Buuu! +${value}`, '#ffffff', 30 + sim.chain * 5); burst(24, [GHOSTS[name]!, '#ffffff'], 5, 6); }
    else if (type === 'serve') { api.play('jump', 1.4); pop('¡Aperitivo!', '#ffd0e4', 26); }
    else if (type === 'snack') { api.play('lap'); pop(`¡Ñam! +${value}`, '#ffd0e4', 36); burst(22, ['#ff7ab8', '#ffe08a', '#ffffff'], 5, 6); }
    else if (type === 'caught') { api.play('hit', 0.6); this.shake.add(17); this.boo = 1.3; burst(34, ['#ffffff', GHOSTS[name]!], 7, 7); }
    else if (type === 'reel') { api.play('win'); this.popups.add(api.view.width / 2, api.view.height * 0.62, `¡Rollo completo! +${value}`, '#ffe08a', 34); }
    else this.finale();
  }

  private finale() {
    const { counts, score, reel } = this.sim;
    this.end('Fin de la película', {
      delay: 1.2, score, coins: counts.tickets, counts: { ...counts, reel },
      detail: counts.scared === 0 ? 'Guarda las linternas para cuando tengas a varios fantasmas cerca.' : undefined,
      stats: [{ label: 'Rollo', value: String(reel) }, { label: 'Palomitas', value: String(counts.corn) }, { label: 'Fantasmas asustados', value: String(counts.scared) }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    const { hero } = this.sim;
    this.boo = Math.max(0, this.boo - dt);
    if (hero.dir[0] || hero.dir[1]) {
      const goal = Math.atan2(hero.dir[0], hero.dir[1]);
      this.turn += Math.atan2(Math.sin(goal - this.turn), Math.cos(goal - this.turn)) * Math.min(1, dt * 16);
      this.phase += dt * 17;
    }
    const { x, z } = this.place(hero);
    // Al cruzar el túnel la cámara no salta: vuelve deprisa.
    this.eye.x = damp(this.eye.x, x, 5, dt);
    this.eye.z = damp(this.eye.z, z, 5, dt);
  }

  override hud() {
    const { reel, lives, corn } = this.sim;
    return [...this.scoreHud(), { label: `Rollo ${reel}`, value: `${corn.size}` }, { label: 'Vidas', value: '●'.repeat(lives) || '–', hot: lives === 1 }];
  }

  private hall(time: number) {
    const { bits } = this.world;
    const { sim } = this;
    const kind = (sim.reel - 1) % 3;
    const { floor, wall, top, out } = ROOMS[kind]!;
    bits.out.put(0, -0.75, 0, { sx: 70, sz: 70, color: out });
    sim.maze.forEach((row, y) => [...row].forEach((tile, x) => {
      const { x: px, z } = this.at({ x, y });
      bits.tile.put(px, 0, z, { color: floor[(x + y) % 2]! });
      if (tile === '=') bits.door.put(px, 0, z);
      if (tile !== '#') return;
      const edge = x === 0 || y === 0 || x === COLS - 1 || y === ROWS - 1;
      const house = y > 7 && y < 11 && x > 5 && x < 11;
      if (house || edge || kind === 0) {
        bits.wall.put(px, 0, z, { color: house ? '#4a3a6a' : wall });
        bits.top.put(px, 0, z, { color: house ? '#8a6ac8' : edge && kind < 2 ? '#ffc85a' : top });
      } else if (kind === 1) bits.seat.put(px, 0, z, { color: (x + y) % 5 ? wall : '#e8606a' });
      else (hash(x * 3 + y * 19) < 0.35 ? bits.pipe : bits.crate).put(px, 0, z, { color: hash(x + y * 7) < 0.5 ? '#b88a58' : '#a87848', sy: 0.85 + hash(x * 9 + y) * 0.35 });
    }));
    // Al fondo, la pantalla; alrededor, bombillas de marquesina.
    const back = -(ROWS / 2) - 1.2;
    const flick = 0.93 + Math.sin(time * 23) * 0.03;
    const shade = Math.round(232 * flick).toString(16);
    bits.screen.put(0, 0, back, { color: `#${shade}${shade}${shade}` });
    for (const k of [-1, 1]) bits.curtain.put(k > 0 ? 4.7 : -6.4, 0, back, { color: RED });
    for (let i = 0; i < 60; i++) {
      const along = i / 60;
      const on = Math.floor(time * 4 + i) % 3 === 0;
      const long = (COLS + ROWS) * 2;
      const d = along * long;
      const [x, z] = d < COLS ? [d - COLS / 2, -ROWS / 2 - 0.3] : d < COLS + ROWS ? [COLS / 2 + 0.3, d - COLS - ROWS / 2] : d < COLS * 2 + ROWS ? [COLS * 1.5 + ROWS - d, ROWS / 2 + 0.3] : [-COLS / 2 - 0.3, COLS * 2 + ROWS * 1.5 - d];
      bits.bulb.put(x, 0.35, z, { color: on ? '#fff3a0' : '#c87a3a', s: on ? 1.15 : 0.85 });
    }
  }

  private treats(time: number) {
    const { bits } = this.world;
    const { sim } = this;
    for (const cell of sim.corn) {
      const { x, z } = this.at({ x: cell % COLS, y: Math.floor(cell / COLS) });
      bits.corn.put(x, 0.3 + Math.sin(time * 3 + cell) * 0.03, z, { ry: cell });
    }
    for (const cell of sim.lamps) {
      const { x, z } = this.at({ x: cell % COLS, y: Math.floor(cell / COLS) });
      bits.lamp.put(x, 0.5 + Math.sin(time * 4) * 0.08, z, { ry: time * 2, rz: 0.35, s: 1.15 });
      bits.halo.put(x, 0.55, z, { color: '#fff3a0', s: 0.95 + Math.sin(time * 6) * 0.1 });
      bits.ring.put(x, 0.03, z, { color: '#ffe08a', s: 0.85 });
    }
    if (!sim.snack) return;
    const { x, z } = this.at(sim.snack);
    if (sim.snack.left < 2.5 && Math.floor(time * 8) % 2) return;
    bits[SNACKS[sim.snack.kind]!].put(x, 0.55 + Math.sin(time * 5) * 0.08, z, { ry: time * 2, s: 1.35 });
    bits.halo.put(x, 0.55, z, { color: '#ffb8dc', s: 1.05 });
  }

  private haunt(time: number) {
    const { bits } = this.world;
    const { sim } = this;
    for (const ghost of sim.ghosts) {
      const { x, z } = this.place(ghost);
      const { name, state, dir } = ghost;
      const y = 0.06 + Math.sin(time * 4 + name * 1.6) * 0.09;
      const ry = Math.atan2(dir[0] * 0.75, dir[1] * 0.6 + 0.75);
      if (state !== 'eyes') {
        const ending = sim.light < 2 && Math.floor(time * 7) % 2 === 0;
        const color = state === 'scared' ? (ending ? '#ffffff' : '#4a6af0') : GHOSTS[name]!;
        bits.ghost.put(x + (state === 'scared' ? Math.sin(time * 40) * 0.03 : 0), y, z, { ry, color, s: 1.08, rz: Math.sin(time * 3 + name) * 0.07, sy: 1 + Math.sin(time * 6 + name) * 0.05 });
        (state === 'scared' ? bits.zig : bits.mouth).put(x, y + 0.02, z, { ry, s: 1.08 });
        if (state === 'chase' && name !== 2) bits.brow.put(x, y + 0.02, z, { ry, s: 1.08 });
      }
      bits.eyes.put(x, y + (state === 'eyes' ? Math.sin(time * 9) * 0.1 : 0.02), z, { ry, s: state === 'eyes' ? 1.3 : 1.08 });
    }
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, sim, time } = this;
    const kind = (sim.reel - 1) % 3;
    world.blend(MOODS[kind]!, MOODS[kind]!, 0);
    const { x, z } = this.place(sim.hero);
    const { group, beam } = this.hero;
    group.position.set(x, sim.over ? 0.1 : Math.abs(Math.sin(this.phase)) * 0.05, z);
    group.rotation.set(sim.over ? -1.4 : 0, this.turn, 0);
    group.scale.setScalar(1.12);
    beam.visible = sim.light > 2 || (sim.light > 0 && Math.floor(time * 9) % 2 === 0);
    if (sim.hero.dir[0] || sim.hero.dir[1]) this.hero.run(this.phase);
    world.begin();
    this.hall(time);
    this.treats(time);
    this.haunt(time);
    if (sim.over) for (let i = 0; i < 4; i++) world.bits.star.put(x + Math.cos(time * 5 + i * 1.57) * 0.5, 0.9, z + Math.sin(time * 5 + i * 1.57) * 0.5, { color: '#ffe08a' });
    world.flush();
    this.sparks.render();
    const jolt = this.shake.offset();
    const [jx, jz] = [jolt.x * 0.015, jolt.y * 0.015];
    const tall = view.height > view.width;
    if (this.show) {
      world.light(x, 0, z);
      const { eye } = this;
      if (tall) world.aim(view, 44, [eye.x, 5.4, eye.z + 6.6], [eye.x, 0.5, eye.z - 0.6]);
      else world.aim(view, 40, [eye.x - 0.8, 4.2, eye.z + 5.8], [eye.x - 1.7, 0.7, eye.z - 0.3]);
      return;
    }
    if (tall) {
      // En vertical la cámara acompaña: las casillas tienen que verse bien con el dedo.
      const [cx, cz] = [clamp(this.eye.x, -2.9, 2.9) + jx, clamp(this.eye.z, -3.4, 3.4) + jz];
      world.light(cx, 0, cz);
      world.aim(view, 44, [cx, 18.4, cz + 9.2], [cx, 0, cz + 0.2]);
    } else {
      const [cx, cz] = [this.eye.x * 0.22 + jx, this.eye.z * 0.3 + jz];
      world.light(0, 0, cz);
      world.aim(view, 40, [cx, 20.2, 12.4 + cz], [cx, 0, 0.1 + cz]);
    }
    if (sim.light > 0) {
      const w = Math.min(280, view.width - 60);
      const y = view.top + 14 + (this.api.party ? 34 : 0);
      roundRect(ctx, view.width / 2 - w / 2, y, w, 16, 8, '#16121e');
      roundRect(ctx, view.width / 2 - w / 2 + 3, y + 3, Math.max(10, (w - 6) * clamp(sim.light / sim.shine, 0, 1)), 10, 5, sim.light < 2 ? RED : '#ffe08a');
    }
    if (sim.pause > 0) this.card(ctx, view);
    this.popups.render(ctx);
  }

  /** Rótulo de película muda entre rollos y sustos. */
  private card(ctx: CanvasRenderingContext2D, { width, height }: View) {
    const { sim } = this;
    const [w, y] = [Math.min(460, width - 36), height * 0.4];
    ctx.globalAlpha = clamp(sim.pause * 3, 0, 1);
    roundRect(ctx, width / 2 - w / 2, y - 74, w, 148, 10, '#0e0d0b');
    ctx.strokeStyle = SILVER;
    ctx.lineWidth = 3;
    ctx.strokeRect(width / 2 - w / 2 + 11, y - 63, w - 22, 126);
    if (this.boo > 0 || sim.lives < 3 && sim.counts.reels === sim.reel - 1 && sim.pause <= 1.7 && sim.time > 3) {
      text(ctx, '¡BUUU!', width / 2, y - 10, 64, RED);
      text(ctx, 'Respira y vuelve a empezar', width / 2, y + 38, 19, SILVER);
    } else {
      const title = TITLES[(sim.reel - 1) % 6]!;
      text(ctx, `ROLLO ${sim.reel}: ${ROOMS[(sim.reel - 1) % 3]!.name}`, width / 2, y - 36, 19, '#ffe08a');
      text(ctx, title, width / 2, y + 4, Math.min(42, (w - 50) / (title.length * 0.5)), SILVER);
      text(ctx, sim.reel === 1 ? 'Recoge todas las palomitas' : sim.reel < 4 ? 'Hoy hay un fantasma más' : 'Tienen más prisa que nunca', width / 2, y + 42, 18, SILVER);
    }
    ctx.globalAlpha = 1;
  }
}
