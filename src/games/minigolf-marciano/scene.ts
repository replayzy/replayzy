import { BaseScene, clamp, damp, rivalFace } from '@/game-kit';
import type { PointerInput, SceneApi, Side, View } from '@/game-kit';
import { Dust, Notes } from '@/game-kit/studio';
import { fall, GolfBall, heightOf, Links, M, RADIUS, wx, wz } from './course';
import { BAG } from './bag';
import { gemsOf, LEVELS, planetOf } from './levels';
import type { Hole } from './levels';
import { MAX_SPEED, moveBall } from './sim';
import type { Ball } from './sim';

const TYPE = { family: "'Barlow Condensed'" };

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
  private readonly sparks: Dust;
  private readonly dust: Dust;
  private readonly notes = new Notes();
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
    this.sparks = new Dust(this.world.scene, 200, 7, 0.8, true);
    this.dust = new Dust(this.world.scene, 260, 1.4, 2);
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
      this.sparks.burst(wx(gem.x), 0.5, wz(gem.y), { count: 14, color: ['#5cd8c8', '#d8fff8'], speed: 1.6, size: 0.14, grow: -0.05, life: 0.7, up: 2.4, alpha: 0.9 });
      return false;
    });
    if (event === 'portal') {
      this.counts.portals += 1;
      this.trail = [];
      this.api.play('boost', 1.3);
      this.sparks.burst(wx(this.ball.x), 0.4, wz(this.ball.y), { count: 16, color: ['#3aa8f0', '#ff8a2a'], speed: 1.8, size: 0.14, grow: 0, life: 0.6, up: 2, alpha: 0.9 });
    } else if (event === 'pit') {
      Object.assign(this.ball, { ...this.last, vx: 0, vy: 0, strokes: this.ball.strokes + 1 });
      this.trail = [];
      this.api.play('lose', 1.4);
      this.notes.say('Al vacío: un golpe más', '#f0b060', 1.9);
    }
    if (this.trail.length === 0 || Math.hypot(this.trail.at(-1)!.x - this.ball.x, this.trail.at(-1)!.y - this.ball.y) > 1.2) this.trail.push({ x: this.ball.x, y: this.ball.y });
    if (this.trail.length > 26) this.trail.shift();
    if (event === 'wall') {
      this.counts.bounces += 1;
      this.api.play('tap', 1.5);
      this.sparks.burst(wx(this.ball.x), 0.3, wz(this.ball.y), { count: 4, color: '#ffd8a0', speed: 1.6, size: 0.07, grow: 0, life: 0.35, up: 1.4, alpha: 0.9 });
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
    this.sparks.burst(wx(this.hole.cup[0]), 0.4, wz(this.hole.cup[1]), { count: 26, color: ['#ffd8a0', '#ffffff'], speed: 1.4, size: 0.1, grow: 0, life: 0.9, up: 3.6, alpha: 0.9 });
    this.api.play('coin');
    if (this.api.versus) {
      this.ball.done = true;
      this.pass();
      return;
    }
    const { strokes } = this.ball;
    const over = strokes - this.hole.par;
    const name = strokes === 1 ? 'Hoyo en uno' : over < 0 ? 'Bajo par' : over === 0 ? 'En el par' : 'Dentro';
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
    this.dust.update(dt);
    this.notes.update(dt);
    this.world.breathe(dt);
    this.kick();
    this.sink = damp(this.sink, 0, 1.4, dt);
    this.eye.x = damp(this.eye.x, wx(this.ball.x), 2.5, dt);
    this.eye.z = damp(this.eye.z, wz(this.ball.y), 2.5, dt);
  }

  /** Polvo que levanta la bola, más donde el suelo está suelto. */
  private kick() {
    const { ball, hole } = this;
    const speed = Math.hypot(ball.vx, ball.vy);
    if (!this.moving || speed < 12) return;
    const loose = (hole.dust ?? []).some(([x, y, r]) => Math.hypot(ball.x - x, ball.y - y) < r);
    if (!loose && Math.random() > speed / 130) return;
    this.dust.burst(wx(ball.x), heightOf(hole, wx(ball.x), wz(ball.y)) + 0.05, wz(ball.y), { count: loose ? 4 : 1, color: this.world.powder, speed: 0.5, size: 0.22, grow: 0.9, life: 0.8, up: loose ? 1 : 0.4, alpha: loose ? 0.4 : 0.22 });
  }

  override hud() {
    if (this.api.versus) return this.versusHud(this.turn, (side) => `${this.balls[side].strokes}${this.balls[side].done ? ' ✓' : ''}`);
    return [{ label: 'Hoyo', value: this.api.level }, { label: 'Par', value: String(this.hole.par) }, { label: 'Golpes', value: String(this.ball.strokes), hot: this.ball.strokes > this.hole.par }];
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, ball, time } = this;
    const { bits } = world;
    world.paint(this.clock, time, this.gems);
    const rise = (x: number, y: number) => heightOf(this.hole, wx(x), wz(y));
    const [bx, bz] = [wx(ball.x), wz(ball.y)];
    this.trail.forEach((p, i) => bits.dot.put(wx(p.x), rise(p.x, p.y) + 0.12, wz(p.y), { s: 0.015 + (i / this.trail.length) * 0.05, color: this.colors[1] }));
    if (this.pull) {
      const force = this.force(this.pull.dx, this.pull.dy);
      if (force > 0.05) this.preview(force);
    } else if (!this.moving && !this.over && this.mine(this.turn)) bits.hoop.put(bx, rise(ball.x, ball.y) + 0.03, bz, { s: 0.56 + Math.sin(time * 3) * 0.04, color: '#fff4e4' });
    for (const side of [1, 2] as const) {
      const { x, y, done } = this.balls[side];
      const { group } = this.models[side];
      const sunk = done || (this.over && this.sink > 0);
      group.visible = side === 1 || this.api.versus !== null;
      const top = rise(x, y) + RADIUS;
      // Dentro del hoyo se queda en el fondo.
      group.position.set(wx(sunk ? this.hole.cup[0] : x), sunk ? fall(top, this.sink * 3 - 2) : top, wz(sunk ? this.hole.cup[1] : y));
    }
    world.flush();
    this.sparks.render();
    this.dust.render();
    world.light(0, 0, 0);
    // Se ve todo el hoyo, con la cámara inclinada hacia la bola.
    const { x, z } = this.eye;
    if (this.tall) world.aim(view, 40, [x * 0.45 - 9.5, 20.5, z * 0.2], [x * 0.45 + 0.6, 0, z * 0.2]);
    else {
      const back = Math.max(1, 1.62 / (view.width / view.height));
      world.aim(view, 40, [x * 0.2, 16.6 * back, z * 0.2 + 11.2 * back], [x * 0.2, 0, z * 0.2 + 0.2]);
    }
    for (const rival of this.api.rivals()) {
      const spot = world.project(view, wx(rival.pos[0] ?? this.hole.start[0]), 0.4, wz(rival.pos[1] ?? this.hole.start[1]));
      if (spot.ahead) rivalFace(ctx, rival, spot.x, spot.y, 13);
    }
    this.notes.render(ctx, view.width / 2, view.top + view.height * 0.12, Math.min(28, view.width / 14), TYPE);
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
      this.world.bits.dot.put(wx(ghost.x), heightOf(this.hole, wx(ghost.x), wz(ghost.y)) + 0.2, wz(ghost.y), { s: 0.075 * (1 - (i / dots) * 0.5), color: force > 0.8 ? '#ff7a4a' : '#fff4e4' });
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
    world.paint(time, time, [{ x: 82, y: 41 }, { x: 92, y: 40 }]);
    world.flush();
    const [x, z] = [wx(83), wz(53)];
    this.ball.group.position.set(x, 0.67, z);
    world.light(x, 0, z);
    if (view.width > view.height) world.aim(view, 40, [x - 1.6, 2.5, z + 5], [x - 1.25, 0.6, z]);
    else world.aim(view, 40, [x + 0.2, 2.6, z + 4.3], [x + 0.3, -0.05, z]);
  }
}
