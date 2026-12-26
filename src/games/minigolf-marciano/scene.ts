import { BaseScene, clamp, damp, rivalFace } from '@/game-kit';
import type { PointerInput, SceneApi, Side, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { GolfBall, Links, M, wx, wz } from './course';
import { BAG } from './bag';
import { gemsOf, LEVELS, planetOf } from './levels';
import type { Hole } from './levels';
import { MAX_SPEED, moveBall } from './sim';
import type { Ball } from './sim';

/** Arrastra hacia atrás y suelta, como un tirachinas. */
export class MinigolfMarcianoScene extends BaseScene {
  private readonly hole: Hole;
  /** En un duelo hay dos bolas y se tira por turnos. A solas solo se usa la primera. */
  private readonly balls: Record<Side, Ball & { strokes: number; done: boolean }>;
  private turn: Side = 1;
  private moving = false;
  private slow = 0;
  private pull: { x: number; y: number; dx: number; dy: number } | null = null;
  private sink = 0;
  private trail: { x: number; y: number }[] = [];
  readonly world: Links;
  private readonly sparks: Sparks;
  private readonly models: Record<Side, GolfBall>;
  private readonly colors: readonly [string, string];
  private gems: { x: number; y: number }[];
  /** Reloj de molinos y puertas. */
  private clock = 0;
  private last = { x: 0, y: 0 };
  private readonly eye = { x: 0, z: 0 };
  private readonly counts = { gems: 0, bounces: 0, portals: 0 };
  private readonly ease: number;

  constructor(api: SceneApi) {
    super(api);
    this.hole = LEVELS.find((item) => item.id === api.level) ?? LEVELS[0]!;
    const [x, y] = this.hole.start;
    const ball = () => ({ x, y, vx: 0, vy: 0, strokes: 0, done: false });
    this.balls = { 1: ball(), 2: ball() };
    this.last = { x, y };
    this.gems = api.versus ? [] : gemsOf(this.hole);
    this.ease = 1 + api.upgrade('cup') * 0.12;
    this.world = new Links(this.hole);
    this.sparks = new Sparks(this.world.scene, { max: 160 });
    this.models = { 1: new GolfBall(api.skin), 2: new GolfBall('coral') };
    this.world.scene.add(this.models[1].group);
    if (api.versus) this.world.scene.add(this.models[2].group);
    this.colors = BAG.skins.find(({ id }) => id === api.skin)?.colors ?? BAG.skins[0]!.colors;
  }

  private get ball() {
    return this.balls[this.turn];
  }

  private get tall() {
    return this.api.view.height > this.api.view.width;
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type === 'down' && !this.moving && this.mine(this.turn)) this.pull = { x, y, dx: 0, dy: 0 };
    else if (type === 'move' && this.pull) {
      this.pull.dx = this.pull.x - x;
      this.pull.dy = this.pull.y - y;
    } else if (type === 'up' && this.pull) {
      const { dx, dy } = this.pull;
      this.pull = null;
      const force = this.force(dx, dy);
      if (force > 0.05) this.hit(Math.atan2(dy, dx), force);
    } else if (type === 'cancel') this.pull = null;
  }

  private force(dx: number, dy: number) {
    return clamp(Math.hypot(dx, dy) / 170, 0, 1);
  }

  private hit(angle: number, force: number) {
    const [vx, vy] = [Math.cos(angle) * force * MAX_SPEED, Math.sin(angle) * force * MAX_SPEED];
    // Del lienzo al campo, que en vertical está girado.
    const move: [number, number] = this.tall ? [-vy, vx] : [vx, vy];
    if (!this.sendMove(move)) this.launch(...move);
  }

  private launch(vx: number, vy: number) {
    this.last = { x: this.ball.x, y: this.ball.y };
    Object.assign(this.ball, { vx, vy });
    this.moving = true;
    this.slow = 0;
    this.ball.strokes += 1;
    this.trail = [];
    this.api.play('bounce', 0.8 + (Math.hypot(vx, vy) / MAX_SPEED) * 0.6);
  }

  protected step(dt: number) {
    if (!this.moving) {
      if (!this.api.versus) {
        // Los molinos no esperan: si tocan la bola parada, la mueven.
        this.clock += dt;
        if (this.hole.mills || this.hole.movers) {
          moveBall(this.ball, this.hole, dt, this.clock);
          this.moving = Math.hypot(this.ball.vx, this.ball.vy) > 1.5;
        }
        return;
      }
      const move = this.nextMove();
      if (!Array.isArray(move)) return;
      const [vx, vy] = move.map(Number) as [number, number];
      if (Math.sqrt(vx * vx + vy * vy) <= MAX_SPEED * 1.01) this.launch(vx, vy);
      return;
    }
    this.clock += dt;
    const [ox, oy] = [this.ball.x, this.ball.y];
    const event = moveBall(this.ball, this.hole, dt, this.clock, this.ease);
    if (event !== 'portal') this.models[this.turn].roll((this.ball.x - ox) * M, (this.ball.y - oy) * M);
    this.slow += dt;
    this.gems = this.gems.filter((gem) => {
      if (Math.hypot(gem.x - this.ball.x, gem.y - this.ball.y) > 3.4) return true;
      this.counts.gems += 1;
      this.api.play('coin');
      this.sparks.burst(wx(gem.x), 0.5, wz(gem.y), { count: 14, color: ['#3fe8d4', '#ffffff'], speed: 4, size: 0.13 });
      return false;
    });
    if (event === 'portal') {
      this.counts.portals += 1;
      this.trail = [];
      this.api.play('boost', 1.3);
      this.sparks.burst(wx(this.ball.x), 0.4, wz(this.ball.y), { count: 16, color: ['#3fd0ff', '#ff9a3f'], speed: 4, size: 0.14 });
    } else if (event === 'pit') {
      Object.assign(this.ball, { ...this.last, vx: 0, vy: 0, strokes: this.ball.strokes + 1 });
      this.trail = [];
      this.api.play('lose', 1.4);
      this.popups.add(this.api.view.width / 2, this.api.view.height * 0.35, '¡Al vacío! +1', '#ffcf33', 32);
    }
    if (this.trail.length === 0 || Math.hypot(this.trail.at(-1)!.x - this.ball.x, this.trail.at(-1)!.y - this.ball.y) > 1.2) this.trail.push({ x: this.ball.x, y: this.ball.y });
    if (this.trail.length > 26) this.trail.shift();
    if (event === 'wall') {
      this.counts.bounces += 1;
      this.api.play('tap', 1.5);
      this.sparks.burst(wx(this.ball.x), 0.3, wz(this.ball.y), { count: 5, color: ['#ffffff', this.colors[1]], speed: 3, size: 0.1 });
    }
    if (event === 'pit' || event === 'stop' || this.slow > 12) {
      this.ball.vx = this.ball.vy = 0;
      this.moving = false;
      const spent = this.ball.strokes >= this.hole.par + 5 + this.api.upgrade('extra');
      if (this.api.versus) {
        if (spent) Object.assign(this.ball, { done: true, strokes: this.ball.strokes + 1 });
        this.pass();
      } else if (spent) this.end('Se acabaron los golpes', { outcome: 'lost', stars: 0, coins: this.counts.gems, counts: this.counts, detail: 'Prueba a rebotar en las paredes: a veces es el camino más corto.' });
      return;
    }
    if (event !== 'cup') return;
    this.moving = false;
    this.sink = 1;
    this.sparks.burst(wx(this.hole.cup[0]), 0.4, wz(this.hole.cup[1]), { count: 60, color: ['#4fe0d0', '#ff6b5a', '#ffcf33', '#ffffff'], speed: 7, size: 0.2, life: 1.2, up: 6 });
    this.api.play('coin');
    if (this.api.versus) {
      this.ball.done = true;
      this.pass();
      return;
    }
    const { strokes } = this.ball;
    const over = strokes - this.hole.par;
    const name = strokes === 1 ? '¡Hoyo en uno!' : over < 0 ? '¡Bajo par!' : over === 0 ? '¡Par!' : 'Dentro';
    const stars = over <= 0 ? 3 : over === 1 ? 2 : 1;
    const planet = planetOf(this.hole);
    this.end(name, { delay: 1.6, outcome: 'won', stars, coins: this.counts.gems * 2 + stars * 4 + (strokes === 1 ? 20 : 0),
      counts: { ...this.counts, holes: 1, under: Number(over < 0), ace: Number(strokes === 1), europa: Number(planet === 1), venus: Number(planet === 2), final: Number(this.hole.id === '18') }, stats: [{ label: 'Golpes', value: String(strokes) }, { label: 'Par', value: String(this.hole.par) }, { label: 'Cristales', value: `${this.counts.gems}/3` }] });
  }

  /** Turno del otro, si aún no ha metido la suya. */
  private pass() {
    const { 1: a, 2: b } = this.balls;
    if (a.done && b.done) {
      this.end('Hoyo terminado', { delay: 1.5, winner: a.strokes === b.strokes ? 0 : a.strokes < b.strokes ? 1 : 2 });
      return;
    }
    const other = this.turn === 1 ? 2 : 1;
    if (!this.balls[other].done) this.turn = other;
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    this.sink = damp(this.sink, 0, 1.4, dt);
    this.eye.x = damp(this.eye.x, wx(this.ball.x), 2.5, dt);
    this.eye.z = damp(this.eye.z, wz(this.ball.y), 2.5, dt);
  }

  override hud() {
    if (this.api.versus) return this.versusHud(this.turn, (side) => `${this.balls[side].strokes}${this.balls[side].done ? ' ✓' : ''}`);
    return [{ label: 'Hoyo', value: this.api.level }, { label: 'Par', value: String(this.hole.par) }, { label: 'Golpes', value: String(this.ball.strokes), hot: this.ball.strokes > this.hole.par }];
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, ball, time } = this;
    const { bits } = world;
    world.paint(this.clock, time, this.gems, this.over);
    const [bx, bz] = [wx(ball.x), wz(ball.y)];
    this.trail.forEach((p, i) => bits.dot.put(wx(p.x), 0.2, wz(p.y), { s: 0.05 + (i / this.trail.length) * 0.17, color: this.colors[1] }));
    if (this.pull) {
      const force = this.force(this.pull.dx, this.pull.dy);
      if (force > 0.05) this.preview(force);
    } else if (!this.moving && !this.over && this.mine(this.turn)) bits.soft.put(bx, 0.03, bz, { s: 0.62 + Math.sin(time * 4) * 0.1, sy: 0.01, color: '#ffffff' });
    for (const side of [1, 2] as const) {
      const { x, y, done } = this.balls[side];
      const { group } = this.models[side];
      const sunk = done || (this.over && this.sink > 0);
      group.visible = side === 1 || this.api.versus !== null;
      group.position.set(wx(x), sunk ? 0.32 - (1 - this.sink) * 1.2 : 0.32, wz(y));
      if (sunk && this.sink < 0.55) group.visible = false;
    }
    world.flush();
    this.sparks.render();
    world.light(0, 0, 0);
    // Se ve todo el hoyo, con la cámara inclinada hacia la bola.
    const { x, z } = this.eye;
    if (this.tall) world.aim(view, 40, [x * 0.45 - 9.5, 20.5, z * 0.2], [x * 0.45 + 0.6, 0, z * 0.2]);
    else world.aim(view, 40, [x * 0.36, 17.6, z * 0.25 + 10.4], [x * 0.36, 0, z * 0.25 + 0.35]);
    for (const rival of this.api.rivals()) {
      const spot = world.project(view, wx(rival.pos[0] ?? this.hole.start[0]), 0.4, wz(rival.pos[1] ?? this.hole.start[1]));
      if (spot.ahead) rivalFace(ctx, rival, spot.x, spot.y, 13);
    }
    this.popups.render(ctx);
  }

  ghost() {
    return [Math.round(this.ball.x), Math.round(this.ball.y)];
  }

  /** Por dónde irá la bola; con la mira mejorada se ven también los rebotes. */
  private preview(force: number) {
    const { dx, dy } = this.pull!;
    const d = Math.hypot(dx, dy) || 1;
    const [sx, sy] = [(dx / d) * force * MAX_SPEED, (dy / d) * force * MAX_SPEED];
    const [vx, vy] = this.tall ? [-sy, sx] : [sx, sy];
    const ghost = { x: this.ball.x, y: this.ball.y, vx, vy };
    const dots = 7 + this.api.upgrade('aim') * 6;
    for (let i = 1; i <= dots; i++) {
      for (let n = 0; n < 5; n++) if (moveBall(ghost, this.hole, 1 / 120, this.clock + (i * 5 + n) / 120) === 'cup') return;
      this.world.bits.dot.put(wx(ghost.x), 0.25, wz(ghost.y), { s: 0.17 * (1 - (i / dots) * 0.55), color: force > 0.8 ? '#ff5a4a' : '#ffffff' });
    }
  }
}

/** Detrás del menú: la bola elegida junto a la bandera. */
export class GolfShowcase extends BaseScene {
  readonly world = new Links(LEVELS[2]!);
  private readonly ball: GolfBall;

  constructor(api: SceneApi) {
    super(api);
    this.ball = new GolfBall(api.skin);
    this.ball.group.scale.setScalar(2.1);
    this.world.scene.add(this.ball.group);
  }

  protected step() {}

  override update(dt: number) {
    super.update(dt);
    this.ball.roll(0.32 * dt, 0.12 * dt);
  }

  protected draw(_: CanvasRenderingContext2D, view: View) {
    const { world, time } = this;
    world.paint(time, time, [{ x: 82, y: 41 }, { x: 92, y: 40 }], Math.sin(time * 0.5) > 0.4);
    world.bits.martian.put(wx(94), Math.abs(Math.sin(time * 3)) * 0.2, wz(44), { ry: -0.35, s: 1.5 });
    world.flush();
    const [x, z] = [wx(83), wz(53)];
    this.ball.group.position.set(x, 0.67, z);
    world.light(x, 0, z);
    if (view.width > view.height) world.aim(view, 40, [x - 1.2, 2.4, z + 4.4], [x - 1.45, 0.75, z]);
    else world.aim(view, 40, [x + 0.2, 2.6, z + 4.3], [x + 0.3, -0.05, z]);
  }
}
