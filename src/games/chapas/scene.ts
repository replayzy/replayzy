import { BaseScene, clamp } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Dust, label, meter } from '@/game-kit/studio';
import { BAG } from './bag';
import { LEVELS } from './levels';
import { Bar, K, MOODS, SODAS } from './models';
import { chooseShot, FIELD, kickoff, MAX, mirror, moving, preview, stepField } from './sim';
import type { Body, Prop, Shot } from './sim';

const CREAM = '#f1e6d2';
const GOLD = '#e8b34a';
const TITLE = { family: "'Bevan'", weight: 400 };
const TYPE = { family: "'Barlow Condensed'", weight: 600 };
const DUEL_GOALS = 2;
const FULL_PULL = 150;
const X = (x: number) => (x - FIELD.width / 2) * K;
const Z = (y: number) => (y - FIELD.height / 2) * K;

/** Fútbol con chapas en 3D: arrastra hacia atrás una de las tuyas y suelta. */
export class ChapasScene extends BaseScene {
  readonly level;
  readonly world: Bar;
  private readonly foam: Dust;
  private readonly props: readonly Prop[];
  private readonly show: boolean;
  private readonly colors: readonly [string, string];
  bodies: Body[];
  private turn: 1 | 2 = 1;
  private goals = { 1: 0, 2: 0 };
  private rolling = false;
  pull: { cap: number; dx: number; dy: number; x: number; y: number } | null = null;
  private plan: { shot: Shot; wait: number } | null = null;
  private pause = 0;
  private banner = { text: '', t: 0 };
  private shots = 0;
  private sinceKick = 0;
  /** Burbujas: con la botella llena el siguiente tiro sale con gas. */
  private gas = 0;
  private fizzing = false;
  private olives: { x: number; y: number }[] = [];
  private ballFrom = { x: 50, y: 30 };
  private roll = 0;
  /** Cada chapa cae girada a su manera. */
  private readonly aims = Array.from({ length: 6 }, (_, i) => Math.sin(i * 7.3 + 1) * 0.9);
  private readonly tally = { goals: 0, olives: 0, fizz: 0, quick: 0 };
  private behind = false;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.level = (show ? LEVELS[2] : LEVELS.find((item) => item.id === api.level)) ?? LEVELS[0]!;
    // En un duelo la mesa va limpia: misma física en las dos pantallas.
    this.props = api.versus ? [] : this.level.props;
    this.colors = BAG.skins.find(({ id }) => id === api.skin)?.colors ?? BAG.skins[0]!.colors;
    const team = Math.max(0, BAG.skins.findIndex(({ id }) => id === api.skin));
    const rival = LEVELS.indexOf(this.level);
    this.world = new Bar(this.zone, { name: BAG.skins[team]!.name, colors: this.colors, design: [2, 3, 0, 1, 4, 2, 0, 4][team]! }, api.versus ? { name: LEVELS[4]!.name, soda: 4 } : { name: this.level.name, soda: rival });
    this.foam = new Dust(this.world.scene, 260, 5, 1.4);
    this.bodies = this.reset();
  }

  private get tall() { return this.api.view.height > this.api.view.width; }
  private get zone() { return this.api.versus ? 0 : Math.floor(LEVELS.indexOf(this.level) / 4); }
  private get ready() { return this.mine(this.turn) && !this.rolling && this.pause <= 0 && !this.over && !this.show; }

  private reset() {
    this.sinceKick = 0;
    if (!this.api.versus) this.olives = [0, 1].map(() => ({ x: 20 + this.rng() * 60, y: 6 + this.rng() * 48 })).filter(({ x, y }) => !this.props.some((prop) => Math.hypot(prop.x - x, prop.y - y) < prop.r + 3));
    return kickoff(this.api.versus ? undefined : this.level.caps);
  }

  /** Dirección en el campo de un arrastre en la pantalla. */
  private heading(dx: number, dy: number) { return this.tall ? Math.atan2(dx, -dy) : Math.atan2(dy, dx); }
  private get top() { return this.api.versus || this.show ? MAX : MAX * (0.94 + this.api.upgrade('force') * 0.04) * (this.gas >= 1 ? 1.3 : 1); }

  protected pointer({ type, x, y, touch }: PointerInput) {
    if (type === 'down' && this.ready) {
      const { view } = this.api;
      const near = (this.turn === 1 ? [0, 1, 2] : [3, 4, 5]).map((cap) => {
        const spot = this.world.project(view, X(this.bodies[cap]!.x), 0.2, Z(this.bodies[cap]!.y));
        return { cap, d: Math.hypot(spot.x - x, spot.y - y) };
      }).toSorted((a, b) => a.d - b.d)[0]!;
      if (near.d < (touch ? 52 : 40)) {
        this.pull = { cap: near.cap, dx: 0, dy: 0, x, y };
        this.api.play('tap');
      }
    } else if (type === 'move' && this.pull) {
      this.pull.dx = this.pull.x - x;
      this.pull.dy = this.pull.y - y;
    } else if (type === 'up' && this.pull) {
      const { cap, dx, dy } = this.pull;
      this.pull = null;
      const force = clamp(Math.hypot(dx, dy) / FULL_PULL, 0, 1);
      if (force < 0.08 || !this.ready) return;
      const angle = this.heading(dx, dy);
      this.shots += 1;
      this.sinceKick += 1;
      const [vx, vy] = [Math.cos(angle) * force * this.top, Math.sin(angle) * force * this.top];
      // En un duelo viajan las velocidades ya calculadas: así no depende de cada navegador.
      if (this.sendMove([cap, vx, vy])) return;
      this.fizzing = this.gas >= 1;
      if (this.fizzing) {
        this.gas = 0;
        this.api.play('boost');
      }
      this.launch(cap, vx, vy);
    } else if (type === 'cancel') this.pull = null;
  }

  private launch(cap: number, vx: number, vy: number) {
    Object.assign(this.bodies[cap]!, { vx, vy });
    const ball = this.bodies.at(-1)!;
    this.ballFrom = { x: ball.x, y: ball.y };
    this.rolling = true;
    this.api.play('bounce', 1.2);
    if (this.fizzing) this.foam.burst(X(this.bodies[cap]!.x), 0.2, Z(this.bodies[cap]!.y), { count: 26, color: '#fff6e4', speed: 3.4, size: 0.24, grow: 0.5, life: 0.7, up: 2.4, alpha: 0.6 });
  }

  protected step(dt: number) {
    this.banner.t -= dt;
    if (this.pause > 0) {
      this.pause -= dt;
      if (this.pause <= 0) this.bodies = this.reset();
      return;
    }
    if (this.rolling) {
      this.move(dt);
      return;
    }
    if (this.api.versus) {
      const shot = this.nextMove();
      if (!Array.isArray(shot)) return;
      const [cap, vx, vy] = shot.map(Number) as [number, number, number];
      const own = this.turn === 1 ? cap >= 0 && cap <= 2 : cap >= 3 && cap <= 5;
      if (own && Number.isInteger(cap) && Math.sqrt(vx * vx + vy * vy) <= MAX * 1.01) this.launch(cap, vx, vy);
      return;
    }
    if (this.turn !== 2 && !this.show) return;
    if (!this.plan) {
      const shot = this.turn === 2 ? chooseShot(this.bodies, this.level.tries, this.level.aim, this.rng, this.props) : chooseShot(mirror(this.bodies), 40, 0.05, this.rng, this.props);
      this.plan = { shot: this.turn === 2 ? shot : { cap: shot.cap - 3, angle: Math.PI - shot.angle, force: shot.force }, wait: 0.85 };
    }
    this.plan.wait -= dt;
    if (this.plan.wait > 0) return;
    const { cap, angle, force } = this.plan.shot;
    this.launch(cap, Math.cos(angle) * force * MAX, Math.sin(angle) * force * MAX);
    this.plan = null;
  }

  private move(dt: number) {
    const event = stepField(this.bodies, dt, this.props);
    if (event === 'knock') this.api.play('tap', 1.1 + this.rng() * 0.5);
    else if (event) {
      this.goal(event);
      return;
    }
    if (this.turn === 1 && !this.api.versus) for (const olive of this.olives) {
      if (!this.bodies.slice(0, 3).some((body) => Math.hypot(body.x - olive.x, body.y - olive.y) < body.r + 2)) continue;
      this.olives = this.olives.filter((other) => other !== olive);
      this.tally.olives += 1;
      this.fill(0.15);
      this.api.play('coin');
    }
    if (moving(this.bodies)) return;
    this.rolling = false;
    const ball = this.bodies.at(-1)!;
    if (this.turn === 1 && !this.fizzing && Math.hypot(ball.x - this.ballFrom.x, ball.y - this.ballFrom.y) > 2) this.fill(0.2);
    this.fizzing = false;
    this.turn = this.turn === 1 ? 2 : 1;
  }

  private fill(amount: number) {
    if (this.api.versus || this.show) return;
    const before = this.gas;
    this.gas = Math.min(1, this.gas + amount * (1 + this.api.upgrade('fizz') * 0.2));
    if (this.gas >= 1 && before < 1) {
      this.banner = { text: 'Tiro con gas listo', t: 1.3 };
      this.api.play('catch', 1.3);
    }
  }

  private goal(team: 1 | 2) {
    const { versus } = this.api;
    this.goals[team] += 1;
    this.rolling = false;
    if (team === 1 && this.turn === 1) {
      this.tally.goals += 1;
      if (this.fizzing) this.tally.fizz += 1;
      if (this.sinceKick <= 2) this.tally.quick = 1;
    }
    this.fizzing = false;
    if (this.goals[2] > this.goals[1]) this.behind = true;
    this.turn = team === 1 ? 2 : 1;
    const mine = team === 1 || versus !== null;
    this.api.play(mine ? 'coin' : 'hit');
    this.shake.add(mine ? 7 : 4);
    this.foam.burst(team === 1 ? X(103) : X(-3), 0.5, 0, { count: 70, color: ['#fff6e4', '#f0dcb8'], speed: 4.5, size: 0.3, grow: 0.7, life: 1, up: 5, alpha: 0.6, spread: 1.4 });
    this.banner = { text: versus ? `Gol de ${versus.names[team]}` : team === 1 ? 'Gol' : `Gol de ${this.level.name}`, t: 1.5 };
    this.pause = 1.5;
    if (this.show) {
      if (this.goals[team] >= 3) this.goals = { 1: 0, 2: 0 };
      return;
    }
    if (this.goals[team] < (versus ? DUEL_GOALS : this.level.goals)) return;
    if (versus) {
      this.end('Fin del partido', { delay: 1.6, winner: team });
      return;
    }
    const won = team === 1;
    const stars = won ? (this.goals[2] === 0 ? 3 : this.goals[2] === 1 ? 2 : 1) : 0;
    this.api.play(won ? 'win' : 'lose');
    this.end(won ? 'Partido ganado' : 'Partido perdido', {
      delay: 1.8, outcome: won ? 'won' : 'lost', stars, detail: won ? undefined : 'Tapa tu portería con una chapa antes de lanzarte al ataque.',
      stats: [{ label: 'Resultado', value: `${this.goals[1]}–${this.goals[2]}` }, { label: 'Tus tiros', value: String(this.shots) }],
      coins: this.tally.olives + (won ? 8 + stars * 3 + LEVELS.indexOf(this.level) + this.api.upgrade('coin') * 4 : 2),
      counts: { ...this.tally, wins: Number(won), clean: Number(stars === 3), comeback: Number(won && this.behind), beaten: won ? Number(this.level.id) : 0 },
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.foam.update(dt);
    const ball = this.bodies.at(-1)!;
    this.roll += Math.hypot(ball.vx, ball.vy) * dt * 0.3;
    for (let i = 0; i < 6; i++) {
      const body = this.bodies[i]!;
      const speed = Math.hypot(body.vx, body.vy);
      this.aims[i]! += speed * dt * (i % 2 ? 0.05 : -0.05);
      if (speed > 24 && this.fizzing && Math.floor(this.time * 60) % 2 === 0) this.foam.burst(X(body.x), 0.12, Z(body.y), { count: 1, color: '#fff6e4', speed: 0.5, size: 0.3, grow: 0.6, life: 0.7, up: 0.5, alpha: 0.45 });
    }
  }

  override hud() {
    if (this.api.versus) return this.versusHud(this.turn, (side) => `${this.goals[side]}/${DUEL_GOALS}`);
    return [{ label: 'Tú', value: String(this.goals[1]), hot: this.turn === 1 && !this.over }, { label: this.level.name, value: String(this.goals[2]), hot: this.turn === 2 && !this.over }, { label: 'Gana con', value: String(this.level.goals) }];
  }

  private table() {
    const { bits } = this.world;
    const w = FIELD.width * K;
    const soda = SODAS[this.api.versus ? 4 : LEVELS.indexOf(this.level)]!;
    bits.goal.put(w / 2, 0, 0, { color: soda[0] });
    bits.goal.put(-w / 2, 0, 0, { ry: Math.PI, color: this.colors[0] });
    for (const prop of this.props) {
      const [x, z, s] = [X(prop.x), Z(prop.y), prop.r * K];
      if (prop.kind === 'cork') bits.cork.put(x, 0, z, { s, ry: x * 3 });
      else if (prop.kind === 'glass') {
        bits.drink.put(x, 0, z, { s, color: '#b8651c' });
        bits.glass.put(x, 0, z, { s });
      } else if (prop.kind === 'spill') bits.spill.put(x, 0.012, z, { s, ry: x + z });
      else bits.napkin.put(x, 0.016, z, { s, ry: x });
    }
    for (const { x, y } of this.olives) bits.olive.put(X(x), 0.21, Z(y), { ry: x });
  }

  /** Lo que hay por la mesa, fuera del campo. */
  private around() {
    const { bits } = this.world;
    const place = (x: number, z: number): [number, number] => (this.tall ? [z < 0 ? 5.4 - z * 0.72 : -13 - z * 0.4, x * 0.42] : [x, z]);
    [[-9.6, -8.6], [-7.7, -9.9], [6.4, -9.2], [10.6, -8.4]].forEach(([x, z], i) => bits.bottle.put(...at(place(x!, z!)), { ry: i * 2, color: i % 2 ? this.colors[0] : SODAS[(LEVELS.indexOf(this.level) + i) % 16]![0] }));
    [[-1.4, -7.8], [12.4, 3.6]].forEach(([x, z], k) => {
      const [bx, bz] = place(x!, z!);
      bits.bowl.put(bx, 0, bz);
      for (let i = 0; i < 11; i++) bits.olive.put(bx + Math.sin(i * 2.4) * (0.14 + (i % 4) * 0.2), 0.42 + (i % 3) * 0.12, bz + Math.cos(i * 2.4) * (0.14 + (i % 4) * 0.2), { ry: i * 1.9 + k, rx: i * 0.7 });
    });
    [[-4.6, -6.6], [-5.1, -7.1], [2.4, -6.9], [-11.6, 5.4], [9.8, -6.3]].forEach(([x, z], i) => bits.match.put(...at(place(x!, z!), 0.04), { ry: i * 1.3 + 0.4 }));
    [[3.7, -7.7], [4.7, -8.3], [-11.2, -4.6], [11.9, -3.4], [-12.4, 2.2]].forEach(([x, z], i) => (i % 2 ? bits.mine : bits.foe).put(...at(place(x!, z!)), { ry: i * 2.1, color: i % 2 ? this.colors[0] : SODAS[this.api.versus ? 4 : LEVELS.indexOf(this.level)]![0] }));
  }

  private team() {
    const { bits } = this.world;
    const { bodies } = this;
    const soda = SODAS[this.api.versus ? 4 : LEVELS.indexOf(this.level)]!;
    bodies.forEach((body, i) => {
      const [x, z] = [X(body.x), Z(body.y)];
      if (body.team === 0) {
        bits.pea.put(x, 0.35, z, { rx: this.roll, ry: Math.atan2(body.vx, body.vy) });
        return;
      }
      (body.team === 1 ? bits.mine : bits.foe).put(x, 0, z, { ry: this.aims[i]!, color: body.team === 1 ? this.colors[0] : soda[0] });
      const chosen = this.pull?.cap === i;
      if (this.ready && body.team === this.turn && (!this.pull || chosen)) bits.hoop.put(x, 0.02, z, { s: chosen ? 0.92 : 0.86, color: this.gas >= 1 || chosen ? GOLD : '#d8d0c0' });
    });
    const shot = this.pull ? { cap: this.pull.cap, angle: this.heading(this.pull.dx, this.pull.dy), force: clamp(Math.hypot(this.pull.dx, this.pull.dy) / FULL_PULL, 0, 1) } : this.plan && this.show ? { ...this.plan.shot } : null;
    if (!shot || shot.force < 0.08) return;
    const body = bodies[shot.cap]!;
    const color = this.gas >= 1 && !this.show ? GOLD : CREAM;
    const reach = this.api.versus ? 40 : 26 + this.api.upgrade('aim') * 16;
    const guide = preview(bodies, shot.cap, Math.cos(shot.angle) * shot.force * this.top, Math.sin(shot.angle) * shot.force * this.top, reach, this.props);
    guide.path.slice(0, 44).forEach(({ x, y }) => bits.dash.put(X(x), 0.03, Z(y), { color }));
    guide.ball.slice(0, 40).forEach(({ x, y }) => bits.dash.put(X(x), 0.03, Z(y), { s: 0.8, color: '#e0c08a' }));
    const far = 1.05 + shot.force * 0.9;
    bits.tip.put(X(body.x) + Math.cos(shot.angle) * far, 0.04, Z(body.y) + Math.sin(shot.angle) * far, { ry: -Math.PI / 2 - shot.angle, s: 0.9 + shot.force * 0.5, color });
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, tall, api } = this;
    const mood = MOODS[this.zone]!;
    world.blend(mood, mood, 0);
    world.begin();
    this.table();
    this.around();
    this.team();
    world.flush();
    this.foam.render();
    world.light(0, 0, 0);
    const jolt = this.shake.offset();
    const [jx, jy] = [jolt.x * 0.012, jolt.y * 0.012];
    if (this.show) {
      const ball = this.bodies.at(-1)!;
      const [x, z] = [X(ball.x) * 0.45, Z(ball.y) * 0.3];
      if (tall) world.aim(view, 34, [x - 9.5, 7.4, 2.4], [x + 0.2, 0, 0], true);
      else world.aim(view, 32, [x - 4.6 + jx, 3.7 + jy, z + 8.6], [x - 1.3, 0.1, z - 0.4], true);
      return;
    }
    const top = view.top + (api.party ? 40 : 8);
    const low = view.height - view.bottom - (api.versus ? 8 : 52);
    const [a, b] = [X(103), 5.2];
    if (tall) world.frame(view, 30, { top, low }, [[-a, 0, -b], [-a, 0, b], [a, 0.6, -b], [a, 0.6, b]], (d, s) => [[-d * 0.42 - s + jx, d * 0.9 + jy, 0], [-s + jx, jy, 0]]);
    else world.frame(view, 30, { top: top + 20, low }, [[-a, 0, b], [a, 0, b], [-a, 0.6, -b], [a, 0.6, -b]], (d, s) => [[jx, d * 0.82 + jy, d * 0.57 + s], [jx, jy, s]]);
    this.panel(ctx, view);
  }

  private panel(ctx: CanvasRenderingContext2D, view: View) {
    const { api, gas, time } = this;
    const middle = view.width / 2;
    ctx.save();
    ctx.shadowColor = 'rgb(0 0 0 / .8)';
    ctx.shadowBlur = 8;
    if (!api.versus) {
      const [w, y] = [Math.min(260, view.width - 60), view.height - view.bottom - 20];
      const full = gas >= 1;
      label(ctx, full ? 'Próximo tiro, con gas' : 'Tiro con gas', middle - w / 2, y - 13, 16, full ? GOLD : CREAM, TYPE, 'left');
      if (!full) label(ctx, `${Math.round(gas * 100)} %`, middle + w / 2, y - 13, 16, CREAM, TYPE, 'right');
      meter(ctx, middle - w / 2, y, w, 4, gas, full ? GOLD : CREAM, 'rgb(255 255 255 / .22)');
    }
    if (this.banner.t > 0) {
      const { text: message } = this.banner;
      const size = message.length < 6 ? Math.min(104, view.width / 4) : Math.min(46, (view.width - 40) / (message.length * 0.62));
      ctx.globalAlpha = clamp(Math.min((1.6 - this.banner.t) * 8, this.banner.t * 4), 0, 1);
      ctx.shadowBlur = 24;
      label(ctx, message, middle, view.height * 0.44, size, CREAM, TITLE);
    } else if (!api.versus && time < 3.4) {
      ctx.globalAlpha = clamp(Math.min(time * 3, (3.4 - time) * 3), 0, 1);
      const y = view.height * 0.44;
      const size = Math.min(46, view.width / (this.level.name.length * 0.75));
      ctx.shadowBlur = 20;
      label(ctx, 'Rival', middle, y - size * 0.95, 19, GOLD, TYPE);
      label(ctx, this.level.name, middle, y, size, CREAM, TITLE);
      label(ctx, `«${this.level.line}»`, middle, y + size * 0.95, 21, CREAM, { family: TYPE.family, weight: 500 });
    }
    ctx.restore();
  }
}
/** Un punto de la mesa como posición, a la altura `y`. */
const at = ([x, z]: [number, number], y = 0): [number, number, number] => [x, y, z];
