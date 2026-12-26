import { at, BaseScene, circle, clamp, ellipse, line, paint, poly, roundRect, TAU, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { LEVELS } from './levels';
import { chooseShot, FIELD, kickoff, MAX, moving, stepField } from './sim';
import type { Body, Shot } from './sim';

const INK = '#2a1a10';
const CREAM = '#fff4dd';
const RED = '#d8392b';
const GREEN = '#1f7a4d';
const WOOD = '#b9743c';
const DUEL_GOALS = 2;

/** Fútbol con chapas: arrastra hacia atrás una de las tuyas y suelta. */
export class ChapasScene extends BaseScene {
  private readonly level;
  private bodies: Body[] = kickoff();
  private turn: 1 | 2 = 1;
  private goals = { 1: 0, 2: 0 };
  private rolling = false;
  private pull: { cap: number; dx: number; dy: number; x: number; y: number } | null = null;
  private plan: { shot: Shot; wait: number } | null = null;
  private pause = 0;
  private banner = { text: '', t: 0 };
  private shots = 0;

  constructor(api: SceneApi) {
    super(api);
    this.level = LEVELS.find((item) => item.id === api.level) ?? LEVELS[0];
  }

  private field() {
    const { width, height, top, bottom } = this.api.view;
    const tall = height > width;
    const [w, h] = tall ? [FIELD.height, FIELD.width + 14] : [FIELD.width + 14, FIELD.height];
    const scale = Math.min((width - 36) / w, (height - top - bottom - 34) / h);
    const left = (width - w * scale) / 2 + (tall ? 0 : 7 * scale);
    const y0 = top + 14 + (height - top - bottom - 34 - h * scale) / 2 + (tall ? 7 * scale : 0);
    return {
      scale, tall, left, top: y0,
      at: (x: number, y: number) => (tall ? { x: left + y * scale, y: y0 + (FIELD.width - x) * scale } : { x: left + x * scale, y: y0 + y * scale }),
    };
  }

  protected pointer({ type, x, y, touch }: PointerInput) {
    if (type === 'down' && this.mine(this.turn) && !this.rolling && this.pause <= 0) {
      const { at: spot, scale } = this.field();
      const reach = Math.max(touch ? 38 : 28, 5 * scale);
      const near = (this.turn === 1 ? [0, 1, 2] : [3, 4, 5]).map((cap) => {
        const p = spot(this.bodies[cap]!.x, this.bodies[cap]!.y);
        return { cap, d: Math.hypot(p.x - x, p.y - y) };
      }).toSorted((a, b) => a.d - b.d)[0]!;
      if (near.d < reach) this.pull = { cap: near.cap, dx: 0, dy: 0, x, y };
    } else if (type === 'move' && this.pull) {
      this.pull.dx = this.pull.x - x;
      this.pull.dy = this.pull.y - y;
    } else if (type === 'up' && this.pull) {
      const { cap, dx, dy } = this.pull;
      this.pull = null;
      const force = clamp(Math.hypot(dx, dy) / 150, 0, 1);
      if (force < 0.08) return;
      const angle = Math.atan2(dy, dx);
      this.shots += 1;
      const turned = this.field().tall ? angle + Math.PI / 2 : angle;
      // En un duelo viajan las velocidades ya calculadas: así no depende de cada navegador.
      if (!this.sendMove([cap, Math.cos(turned) * force * MAX, Math.sin(turned) * force * MAX])) this.kick({ cap, force, angle: turned });
    } else if (type === 'cancel') this.pull = null;
  }

  private kick({ cap, angle, force }: Shot) {
    this.launch(cap, Math.cos(angle) * force * MAX, Math.sin(angle) * force * MAX);
  }

  private launch(cap: number, vx: number, vy: number) {
    Object.assign(this.bodies[cap]!, { vx, vy });
    this.rolling = true;
    this.api.play('bounce', 1.2);
  }

  protected step(dt: number) {
    this.banner.t -= dt;
    if (this.pause > 0) {
      this.pause -= dt;
      if (this.pause <= 0) this.bodies = kickoff();
      return;
    }
    if (this.rolling) {
      const event = stepField(this.bodies, dt);
      if (event === 'knock') this.api.play('tap', 1.1 + this.rng() * 0.5);
      else if (event) this.goal(event);
      if (this.rolling && !moving(this.bodies)) {
        this.rolling = false;
        this.turn = this.turn === 1 ? 2 : 1;
      }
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
    if (this.turn !== 2) return;
    if (!this.plan) this.plan = { shot: chooseShot(this.bodies, this.level.tries, this.level.aim, this.rng), wait: 0.75 };
    this.plan.wait -= dt;
    if (this.plan.wait > 0) return;
    this.kick(this.plan.shot);
    this.plan = null;
  }

  private goal(team: 1 | 2) {
    this.goals[team] += 1;
    this.rolling = false;
    this.turn = team === 1 ? 2 : 1;
    const { versus } = this.api;
    const mine = team === 1 || versus !== null;
    this.api.play(mine ? 'coin' : 'hit');
    this.shake.add(mine ? 12 : 6);
    const { x, y } = this.field().at(team === 1 ? FIELD.width : 0, 30);
    if (mine) this.particles.burst(x, y, { count: 36, color: [RED, '#ffc72c', CREAM], speed: 320, size: 9 });
    this.banner = { text: versus ? `¡Gol de ${versus.names[team]}!` : mine ? '¡GOOOL!' : `Gol de ${this.level.name}`, t: 1.5 };
    this.pause = 1.5;
    const stats = [{ label: 'Resultado', value: `${this.goals[1]}–${this.goals[2]}` }, { label: 'Tus tiros', value: String(this.shots) }];
    if (this.goals[team] < (versus ? DUEL_GOALS : this.level.goals)) return;
    if (versus) {
      this.end('Fin del partido', { delay: 1.6, winner: team });
      return;
    }
    if (mine) this.end('¡Partidazo!', { delay: 1.6, outcome: 'won', stars: this.goals[2] === 0 ? 3 : this.goals[2] === 1 ? 2 : 1, stats });
    else this.end('Pide la revancha', { delay: 1.6, outcome: 'lost', stars: 0, detail: 'Tapa tu portería con una chapa antes de lanzarte al ataque.', stats });
  }

  override hud() {
    if (this.api.versus) return this.versusHud(this.turn, (side) => `${this.goals[side]}/${DUEL_GOALS}`);
    return [{ label: 'Tú', value: String(this.goals[1]), hot: this.turn === 1 && !this.over }, { label: this.level.name, value: String(this.goals[2]), hot: this.turn === 2 && !this.over }, { label: 'Gana con', value: String(this.level.goals) }];
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height }: View) {
    // Mesa de madera con cercos de vasos
    ctx.fillStyle = WOOD;
    ctx.fillRect(0, 0, width, height);
    for (let y = 0; y < height; y += 74) {
      ctx.fillStyle = (y / 74) % 2 ? '#b06c36' : '#c17d44';
      ctx.fillRect(0, y, width, 71);
      for (let i = 0; i < 5; i++) line(ctx, [[((i * 311 + y * 3) % 900) / 900 * width, y + 14 + i * 11], [((i * 311 + y * 3) % 900) / 900 * width + 90, y + 15 + i * 11]], 'rgba(42,26,16,.12)', 2.5);
    }
    ellipse(ctx, width * 0.07, height * 0.8, 52, 52, null, 'rgba(255,244,221,.28)', 8);
    ellipse(ctx, width * 0.95, height * 0.3, 60, 60, null, 'rgba(255,244,221,.22)', 7);
    this.shake.apply(ctx);
    const { scale, tall, left, top, at: spot } = this.field();
    const [w, h] = tall ? [FIELD.height * scale, FIELD.width * scale] : [FIELD.width * scale, FIELD.height * scale];
    // Porterías: cajas de cerillas
    for (const side of [0, 1]) {
      const p = spot(side ? FIELD.width : 0, 30);
      at(ctx, p.x, p.y, () => {
        const [gw, gd] = [FIELD.goal * 2 * scale, 6.2 * scale];
        ctx.beginPath();
        ctx.rect(0, -gw / 2 - 5, gd, gw + 10);
        paint(ctx, CREAM, INK, 5);
        ctx.fillStyle = side ? '#2f6fb0' : RED;
        ctx.fillRect(gd - 9, -gw / 2 - 3, 8, gw + 6);
        for (let i = 1; i < 7; i++) line(ctx, [[2, -gw / 2 + (i * gw) / 7], [gd - 10, -gw / 2 + (i * gw) / 7]], '#d9c8a8', 2);
      }, tall ? (side ? -Math.PI / 2 : Math.PI / 2) : side ? 0 : Math.PI);
    }
    roundRect(ctx, left - 8, top - 8, w + 16, h + 16, 8, INK);
    ctx.fillStyle = GREEN;
    ctx.fillRect(left, top, w, h);
    for (let i = 0; i < 10; i += 2) {
      const [a, b] = [spot(i * 10, 0), spot(i * 10 + 10, 60)];
      ctx.fillStyle = '#25875a';
      ctx.fillRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(a.x - b.x), Math.abs(a.y - b.y));
    }
    // Líneas de tiza
    const chalk = 'rgba(255,244,221,.8)';
    const mid = [spot(50, 0), spot(50, 60)] as const;
    line(ctx, mid.map(({ x, y }) => [x, y] as const), chalk, 3);
    const c = spot(50, 30);
    ellipse(ctx, c.x, c.y, 9 * scale, 9 * scale, null, chalk, 3);
    for (const side of [0, 1]) line(ctx, [[side * 100, 14], [side ? 86 : 14, 14], [side ? 86 : 14, 46], [side * 100, 46]].map(([x, y]) => {
      const p = spot(x!, y!);
      return [p.x, p.y] as const;
    }), chalk, 3);
    for (const side of [0, 1]) line(ctx, [30 - FIELD.goal, 30 + FIELD.goal].map((y) => {
      const p = spot(side * 100, y);
      return [p.x, p.y] as const;
    }), CREAM, 6);
    this.bodies.forEach((body, i) => {
      const p = spot(body.x, body.y);
      const r = body.r * scale;
      if (body.team === 0) {
        ellipse(ctx, p.x + 2, p.y + 4, r, r * 0.9, 'rgba(20,40,25,.45)');
        circle(ctx, p.x, p.y, r + 1.5, INK);
        circle(ctx, p.x, p.y, r - 1, '#f0cf8a');
        ctx.beginPath();
        ctx.arc(p.x + r * 0.3, p.y - r * 0.1, r * 0.4, 1.8, 4.4);
        paint(ctx, null, '#a87a35', 2.5);
        return;
      }
      const ready = body.team === this.turn && this.mine(this.turn) && !this.rolling && this.pause <= 0 && !this.over;
      if (ready && !this.pull) ellipse(ctx, p.x, p.y, r + 7 + Math.sin(this.time * 5 + i) * 2, r + 7 + Math.sin(this.time * 5 + i) * 2, null, 'rgba(255,244,221,.85)', 3);
      cap(ctx, p.x, p.y, r, body.team, this.bodies[i]!.x * 0.12, this.level.id);
    });
    if (this.pull) {
      const { dx, dy } = this.pull;
      const p = spot(this.bodies[this.pull.cap]!.x, this.bodies[this.pull.cap]!.y);
      const force = clamp(Math.hypot(dx, dy) / 150, 0, 1);
      if (force > 0.08) at(ctx, p.x, p.y, () => {
        const len = 40 + force * 110;
        poly(ctx, [[26, -6], [len, -6], [len, -17], [len + 26, 0], [len, 17], [len, 6], [26, 6]], force > 0.8 ? '#ffc72c' : CREAM, INK, 4);
      }, Math.atan2(dy, dx));
    }
    if (this.plan) {
      const p = spot(this.bodies[this.plan.shot.cap]!.x, this.bodies[this.plan.shot.cap]!.y);
      ellipse(ctx, p.x, p.y, 34, 34, null, '#ffc72c', 4);
    }
    this.particles.render(ctx);
    if (this.banner.t > 0) {
      const size = Math.min(76, width / (this.banner.text.length * 0.56));
      at(ctx, width / 2, height / 2, () => {
        ctx.lineWidth = 14;
        ctx.strokeStyle = INK;
        ctx.lineJoin = 'round';
        text(ctx, this.banner.text, 0, 0, size, INK);
        ctx.strokeText(this.banner.text, 0, 0);
        text(ctx, this.banner.text, 0, 0, size, CREAM);
      }, -0.05);
    }
  }
}

/** Chapa vista desde arriba, con sus 21 dientes. */
function cap(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, team: 1 | 2, turn: number, rival: string) {
  ellipse(ctx, x + 2, y + 5, r * 1.05, r, 'rgba(20,40,25,.45)');
  at(ctx, x, y, () => {
    ctx.beginPath();
    for (let i = 0; i < 42; i++) {
      const k = i % 2 ? r * 0.92 : r * 1.08;
      ctx.lineTo(Math.cos((i / 42) * TAU) * k, Math.sin((i / 42) * TAU) * k);
    }
    ctx.closePath();
    paint(ctx, team === 1 ? RED : ['#e8c021', '#ef8a2f', '#3f9fd0', '#7a4a2a', '#20396b'][Number(rival) - 1]!, INK, 3);
    circle(ctx, 0, 0, r * 0.72, CREAM);
    if (team === 1) poly(ctx, Array.from({ length: 10 }, (_, i) => {
      const k = i % 2 ? r * 0.24 : r * 0.56;
      return [Math.sin((i / 10) * TAU) * k, -Math.cos((i / 10) * TAU) * k] as const;
    }), RED);
    else {
      circle(ctx, 0, 0, r * 0.5, INK);
      for (const s of [-1, 1]) line(ctx, [[-r * 0.26, s * -r * 0.26], [r * 0.26, s * r * 0.26]], CREAM, r * 0.14);
    }
  }, turn);
}
