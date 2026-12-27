import { at, BaseScene, clamp, damp, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { BAG } from './bag';
import { LEVELS } from './levels';
import { Bar, K, MOODS, SODAS, TABLES } from './models';
import { chooseShot, FIELD, kickoff, MAX, mirror, moving, preview, stepField } from './sim';
import type { Body, Prop, Shot } from './sim';

const INK = '#2a1a10';
const CREAM = '#fff4dd';
const GOLD = '#ffc72c';
const DUEL_GOALS = 2;
const FULL_PULL = 150;
const X = (x: number) => (x - FIELD.width / 2) * K;
const Z = (y: number) => (y - FIELD.height / 2) * K;

/** Fútbol con chapas en 3D: arrastra hacia atrás una de las tuyas y suelta. */
export class ChapasScene extends BaseScene {
  readonly level;
  readonly world: Bar;
  private readonly sparks: Sparks;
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
  private trail: { x: number; y: number; t: number }[] = [];
  private roll = 0;
  private cheer = { side: 0, t: 0 };
  private readonly aims = Array.from({ length: 6 }, (_, i) => (i < 3 ? Math.PI / 2 : -Math.PI / 2));
  private readonly tally = { goals: 0, olives: 0, fizz: 0, quick: 0 };
  private behind = false;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.level = (show ? LEVELS[2] : LEVELS.find((item) => item.id === api.level)) ?? LEVELS[0]!;
    // En un duelo la mesa va limpia: misma física en las dos pantallas.
    this.props = api.versus ? [] : this.level.props;
    this.colors = BAG.skins.find(({ id }) => id === api.skin)?.colors ?? BAG.skins[0]!.colors;
    this.world = new Bar(api.skin);
    this.sparks = new Sparks(this.world.scene, { max: 320 });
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
    this.sparks.burst(X(this.bodies[cap]!.x), 0.2, Z(this.bodies[cap]!.y), { count: 10, color: [CREAM, '#e8d0a0'], speed: 3, size: 0.12, up: 2 });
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
      this.sparks.burst(X(olive.x), 0.4, Z(olive.y), { count: 14, color: ['#a8d04a', CREAM], speed: 3, size: 0.13, up: 3 });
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
      this.banner = { text: '¡Tiro con gas listo!', t: 1.3 };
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
    this.shake.add(mine ? 12 : 6);
    this.cheer = { side: team, t: 2.4 };
    this.sparks.burst(team === 1 ? X(102) : X(-2), 0.7, 0, { count: 60, color: [team === 1 ? this.colors[0] : SODAS[LEVELS.indexOf(this.level)]!, GOLD, CREAM], speed: 8, size: 0.2, up: 6 });
    this.banner = { text: versus ? `¡Gol de ${versus.names[team]}!` : team === 1 ? '¡GOOOL!' : `Gol de ${this.level.name}`, t: 1.5 };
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
    this.end(won ? '¡Partidazo!' : 'Pide la revancha', {
      delay: 1.8, outcome: won ? 'won' : 'lost', stars, detail: won ? undefined : 'Tapa tu portería con una chapa antes de lanzarte al ataque.',
      stats: [{ label: 'Resultado', value: `${this.goals[1]}–${this.goals[2]}` }, { label: 'Tus tiros', value: String(this.shots) }],
      coins: this.tally.olives + (won ? 8 + stars * 3 + LEVELS.indexOf(this.level) + this.api.upgrade('coin') * 4 : 2),
      counts: { ...this.tally, wins: Number(won), clean: Number(stars === 3), comeback: Number(won && this.behind), beaten: won ? Number(this.level.id) : 0 },
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    this.cheer.t -= dt;
    const ball = this.bodies.at(-1)!;
    this.roll += Math.hypot(ball.vx, ball.vy) * dt * 0.3;
    for (let i = 0; i < 6; i++) {
      const body = this.bodies[i]!;
      const speed = Math.hypot(body.vx, body.vy);
      // Rodando gira como una peonza; parada, mira al garbanzo.
      if (speed > 4) this.aims[i]! += speed * dt * 0.09;
      else {
        const want = Math.atan2(ball.x - body.x, ball.y - body.y);
        const gap = Math.atan2(Math.sin(want - this.aims[i]!), Math.cos(want - this.aims[i]!));
        this.aims[i] = this.aims[i]! + damp(0, gap, 6, dt);
      }
      if (speed > 30 && (this.fizzing || speed > 70)) this.trail.push({ x: body.x, y: body.y, t: 0.4 });
    }
    for (const puff of this.trail) puff.t -= dt;
    this.trail = this.trail.filter(({ t }) => t > 0).slice(-36);
  }

  override hud() {
    if (this.api.versus) return this.versusHud(this.turn, (side) => `${this.goals[side]}/${DUEL_GOALS}`);
    return [{ label: 'Tú', value: String(this.goals[1]), hot: this.turn === 1 && !this.over }, { label: this.level.name, value: String(this.goals[2]), hot: this.turn === 2 && !this.over }, { label: 'Gana con', value: String(this.level.goals) }];
  }

  private table() {
    const { bits } = this.world;
    const { wood, rim, felt, floor } = TABLES[this.zone]!;
    const [w, h] = [FIELD.width * K, FIELD.height * K];
    for (let i = 0; i < 13; i++) bits.slab.put(0, -0.45, (i - 6) * 1.7, { sx: 30, sy: 0.5, sz: 1.67, color: wood[i % 2] });
    bits.slab.put(0, -0.75, 0, { sx: 30.6, sy: 0.6, sz: 22.8, color: rim });
    bits.slab.put(0, -7, 0, { sx: 140, sy: 0.4, sz: 140, color: floor });
    for (let i = 0; i < 10; i++) bits.slab.put(X(i * 10 + 5), -0.1, 0, { sx: w / 10, sy: 0.2, sz: h, color: felt[i % 2] });
    for (const k of [-1, 1]) {
      bits.slab.put(0, 0.08, k * (h / 2 + 0.16), { sx: w + 0.64, sy: 0.56, sz: 0.32, color: rim });
      for (const s of [-1, 1]) bits.slab.put(k * (w / 2 + 0.16), 0.08, s * (h / 2 + 1.92) / 2 + s * 0.02, { sx: 0.32, sy: 0.56, sz: h / 2 - 1.92, color: rim });
    }
    const chalk = (x: number, z: number, sx: number, sz: number) => bits.chalk.put(x, 0.012, z, { sx, sz, color: CREAM });
    chalk(0, 0, 0.07, h);
    bits.hoop.put(0, 0.012, 0, { s: 9 * K, color: CREAM });
    for (const k of [-1, 1]) {
      chalk(k * X(86), 0, 0.07, 32 * K);
      for (const s of [-1, 1]) chalk(k * X(93), s * 16 * K, 14 * K, 0.07);
      chalk(k * (w / 2), 0, 0.1, FIELD.goal * 2 * K);
    }
    bits.goal.put(w / 2, 0, 0, { color: SODAS[LEVELS.indexOf(this.level)] });
    bits.goal.put(-w / 2, 0, 0, { ry: Math.PI, color: this.colors[0] });
    for (const prop of this.props) {
      const [x, z, s] = [X(prop.x), Z(prop.y), prop.r * K];
      if (prop.kind === 'cork') bits.cork.put(x, 0, z, { s, sy: s * 1.05 });
      else if (prop.kind === 'glass') {
        bits.drink.put(x, 0, z, { s, color: SODAS[(LEVELS.indexOf(this.level) + 3) % 16] });
        bits.glass.put(x, 0, z, { s });
      } else if (prop.kind === 'spill') bits.spill.put(x, 0.02, z, { s: s * 0.96, sy: 1, color: '#c8f0ff' });
      else bits.napkin.put(x, 0.015, z, { s });
    }
    for (const { x, y } of this.olives) bits.olive.put(X(x), Math.abs(Math.sin(this.time * 2 + x)) * 0.12, Z(y), { ry: this.time * 1.5 + x });
  }

  /** Botellas, aperitivo y público de chapas alrededor del campo. */
  private crowd() {
    const { bits } = this.world;
    const { time, cheer } = this;
    const foe = SODAS[LEVELS.indexOf(this.level)]!;
    const fans = this.tall ? Array.from({ length: 24 }, (_, i) => [X(6 + (i % 12) * 8), (i < 12 ? -1 : 1) * 5.95]) : Array.from({ length: 26 }, (_, i) => [X(2 + (i % 13) * 8), i < 13 ? -6.2 : -7.5]);
    fans.forEach(([x, z], i) => {
      const side = x! < 0 ? 1 : 2;
      const happy = cheer.t > 0 && cheer.side === side;
      const y = happy ? Math.abs(Math.sin(time * 9 + i)) * 0.9 : Math.max(0, Math.sin(time * 2 + i * 1.7)) * 0.08;
      const ry = Math.atan2(X(this.bodies.at(-1)!.x) - x!, Z(this.bodies.at(-1)!.y) - z!);
      bits.crown.put(x!, 0.05 + y, z!, { s: 0.8, rx: 0.35, ry, color: side === 1 ? this.colors[i % 3 ? 0 : 1] : i % 3 ? foe : CREAM });
      bits.fan.put(x!, 0.05 + y, z!, { s: 0.8, rx: 0.35, ry });
    });
    const far = this.tall ? 11 : -9.4;
    const place = (i: number): [number, number] => (this.tall ? [far + (i % 2) * 1.2, (i - 2.5) * 2.1] : [(i - 2.5) * 4.4, far - (i % 2) * 1.1]);
    for (let i = 0; i < 6; i++) {
      const [x, z] = place(i);
      if (i === 1 || i === 4) bits.bowl.put(x, -0.2, z);
      else bits.bottle.put(x, -0.2, z, { s: 1.05, color: i % 2 ? foe : SODAS[(i * 5 + 3) % 16] });
    }
    for (let i = 0; i < 28; i++) {
      const a = (i - 13.5) * 0.95;
      const [x, z] = this.tall ? [15, a * 0.7] : [a, -14];
      bits.bulb.put(x, 4.6 + Math.abs((i % 14) - 6.5) * 0.14, z, { color: ['#ffe27a', '#ff8a6a', '#8ae0ff'][i % 3], s: 0.85 + Math.sin(time * 3 + i) * 0.12 });
    }
  }

  private team() {
    const { bits } = this.world;
    const { bodies, time, trail } = this;
    bodies.forEach((body, i) => {
      const [x, z] = [X(body.x), Z(body.y)];
      if (body.team === 0) {
        bits.pea.put(x, 0.37, z, { rx: this.roll, ry: Math.atan2(body.vx, body.vy) });
        return;
      }
      const won = this.cheer.t > 0 && this.cheer.side === body.team;
      const y = won ? Math.abs(Math.sin(time * 9 + i * 2)) * 0.7 : 0;
      const held = this.pull?.cap === i || this.plan?.shot.cap === i;
      const s = held ? 1 + Math.sin(time * 20) * 0.025 : 1;
      const options = { ry: this.aims[i]!, s, sy: s * (held ? 0.88 : 1) };
      bits.crown.put(x, y, z, { ...options, color: body.team === 1 ? this.colors[0] : SODAS[this.api.versus ? 4 : LEVELS.indexOf(this.level)] });
      (body.team === 1 ? bits.mine : bits.foe).put(x, y, z, options);
      if (this.ready && body.team === this.turn && !this.pull) bits.hoop.put(x, 0.03, z, { s: 0.84 + Math.sin(time * 5 + i) * 0.05, color: this.gas >= 1 ? GOLD : '#ffffff' });
    });
    trail.forEach(({ x, y, t }) => bits.spark.put(X(x), 0.2 + (0.4 - t) * 1.4, Z(y), { s: 0.4 + t * 2.4, color: this.fizzing ? '#aef0ff' : CREAM }));
    const shot = this.pull ? { cap: this.pull.cap, angle: this.heading(this.pull.dx, this.pull.dy), force: clamp(Math.hypot(this.pull.dx, this.pull.dy) / FULL_PULL, 0, 1) } : this.plan && this.show ? { ...this.plan.shot } : null;
    if (!shot || shot.force < 0.08) return;
    const body = bodies[shot.cap]!;
    const color = this.gas >= 1 && !this.show ? '#8aeaff' : shot.force > 0.8 ? GOLD : CREAM;
    const reach = this.api.versus ? 40 : 26 + this.api.upgrade('aim') * 16;
    const guide = preview(bodies, shot.cap, Math.cos(shot.angle) * shot.force * this.top, Math.sin(shot.angle) * shot.force * this.top, reach, this.props);
    guide.path.slice(0, 44).forEach(({ x, y }) => bits.dot.put(X(x), 0.05, Z(y), { s: 1.3, sy: 1, color }));
    guide.ball.slice(0, 40).forEach(({ x, y }) => bits.dot.put(X(x), 0.05, Z(y), { s: 1.1, sy: 1, color: '#ffe09a' }));
    const far = 1 + shot.force * 0.9;
    bits.tip.put(X(body.x) + Math.cos(shot.angle) * far, 0.35, Z(body.y) + Math.sin(shot.angle) * far, { ry: Math.PI / 2 - shot.angle, s: 0.7 + shot.force * 0.5, color });
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, tall, api } = this;
    const mood = MOODS[this.zone]!;
    world.blend(mood, mood, 0);
    world.begin();
    this.table();
    this.crowd();
    this.team();
    world.flush();
    this.sparks.render();
    world.light(0, 0, 0);
    const jolt = this.shake.offset();
    const [jx, jy] = [jolt.x * 0.012, jolt.y * 0.012];
    if (this.show) {
      const ball = this.bodies.at(-1)!;
      const [x, z] = [X(ball.x) * 0.45, Z(ball.y) * 0.3];
      if (tall) world.aim(view, 34, [x - 11.5, 11, 3], [x + 0.6, 0, 0], true);
      else world.aim(view, 32, [x - 3.4 + jx, 6.6 + jy, z + 11.6], [x - 0.4, 0, z], true);
      return;
    }
    const top = view.top + (api.party ? 40 : 8);
    const low = view.height - view.bottom - (api.versus ? 8 : 52);
    const [a, b] = [X(103), 5.2];
    if (tall) world.frame(view, 30, { top, low }, [[-a, 0, -b], [-a, 0, b], [a, 0.6, -b], [a, 0.6, b]], (d, s) => [[-d * 0.42 - s + jx, d * 0.9 + jy, 0], [-s + jx, jy, 0]]);
    else world.frame(view, 30, { top: top + 20, low }, [[-a, 0, b], [a, 0, b], [-a, 0.6, -b], [a, 0.6, -b]], (d, s) => [[jx, d * 0.82 + jy, d * 0.57 + s], [jx, jy, s]]);
    this.panel(ctx, view);
    this.popups.render(ctx);
  }

  private panel(ctx: CanvasRenderingContext2D, view: View) {
    const { api, gas, time } = this;
    if (!api.versus) {
      const [w, y] = [Math.min(300, view.width - 40), view.height - view.bottom - 26];
      const x = view.width / 2 - w / 2;
      roundRect(ctx, x - 4, y - 16, w + 8, 32, 16, INK);
      roundRect(ctx, x, y - 12, w, 24, 12, '#6a4a34');
      if (gas > 0.04) roundRect(ctx, x, y - 12, Math.max(24, w * gas), 24, 12, gas >= 1 && Math.sin(time * 8) > 0 ? '#c8f6ff' : '#5ad0f0');
      text(ctx, gas >= 1 ? '¡Próximo tiro, con gas!' : 'Burbujas: toca el garbanzo', view.width / 2, y + 1, 15, gas >= 1 ? INK : CREAM);
    }
    if (this.banner.t > 0) {
      const { text: message } = this.banner;
      const size = Math.min(76, (view.width - 24) / (message.length * 0.5));
      at(ctx, view.width / 2, view.height * 0.46, () => {
        ctx.lineWidth = size * 0.2;
        ctx.strokeStyle = INK;
        ctx.lineJoin = 'round';
        text(ctx, message, 0, 0, size, INK);
        ctx.strokeText(message, 0, 0);
        text(ctx, message, 0, 0, size, CREAM);
      }, -0.05, Math.min(1, (1.6 - this.banner.t) * 6 + 0.3));
      return;
    }
    if (api.versus || time > 3.4) return;
    const line = `${this.level.name}: ${this.level.line}`;
    const w = Math.min(view.width - 20, line.length * 9 + 40);
    ctx.save();
    ctx.globalAlpha = clamp((3.4 - time) * 3, 0, 1);
    const y = view.top + (api.party ? 64 : 30);
    roundRect(ctx, view.width / 2 - w / 2, y - 21, w, 42, 21, INK);
    roundRect(ctx, view.width / 2 - w / 2 + 4, y - 17, w - 8, 34, 17, CREAM);
    text(ctx, line, view.width / 2, y + 1, Math.min(19, (w - 30) / (line.length * 0.46)), '#a82318');
    ctx.restore();
  }
}
