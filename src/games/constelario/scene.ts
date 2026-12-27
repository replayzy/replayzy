import { Group } from 'three';
import type { Mesh } from 'three';
import { BaseScene, clamp, damp, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { LEVELS } from './levels';
import { Astronomer, MOODS, Night, pane, SKIES } from './models';
import { panes, solve, Trace } from './sky';

const INK = '#0f1c40';
const GOLD = '#ffd97a';
const PALE = '#f4f0ff';
const CORAL = '#ff8a6a';
const MINT = '#8affc8';
/** Unidades del mundo por punto de lámina: el dibujo mide unas diez de lado. */
const UNIT = 0.1;
/** Segundos que se ve el dibujo antes de que llegue la niebla. */
const CLEAR = 5;
type Button = 'undo' | 'hint' | 'again';
const BUTTONS: readonly { id: Button; label: string }[] = [{ id: 'undo', label: 'Borrar' }, { id: 'hint', label: 'Pista' }, { id: 'again', label: 'De nuevo' }];

/** Une las estrellas de un trazo; cada hueco cerrado se convierte en cristal y la figura cobra vida. */
export class ConstelarioScene extends BaseScene {
  readonly level;
  readonly world = new Night();
  trace: Trace;
  private readonly helper: Astronomer;
  private readonly sparks = new Sparks(this.world.scene, { max: 260, gravity: 3 });
  private readonly show: boolean;
  private readonly figure = new Group();
  private readonly glass: { mesh: Mesh; links: number[]; size: number }[];
  private dragging = false;
  private tip = { x: 0, y: 0 };
  private cursor: number | null = null;
  private erased = 0;
  private hints: number;
  private used = 0;
  private advice: number | null = null;
  private glow = 0;
  private finished = -1;
  private pulse: number[];
  private joy = 0;
  private wait = 0.4;
  private plan: number[] = [];
  private warned = false;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.level = show ? LEVELS[30]! : LEVELS.find((item) => item.id === api.level) ?? LEVELS[0]!;
    this.trace = new Trace(this.level);
    this.hints = 1 + api.upgrade('hint');
    this.pulse = this.level.stars.map(() => 0);
    this.helper = new Astronomer(api.skin);
    const all = panes(this.level);
    this.glass = all.map(({ points, links }, i) => ({ mesh: pane(points, this.level.colors[i % this.level.colors.length]!, UNIT), links, size: 0 }));
    for (const { mesh } of this.glass) this.figure.add(mesh);
    this.world.scene.add(this.figure, this.helper.group);
    if (show) this.plan = solve(this.level) ?? [];
  }

  private get sky() { return Math.min(3, Math.floor((Number(this.level.id) - 1) / 10)); }
  private get tall() { return this.api.view.height > this.api.view.width; }

  private spot(star: number) {
    const [x, y] = this.level.stars[star]!;
    return { x: (x - 50) * UNIT, y: (50 - y) * UNIT };
  }

  private point(px: number, py: number) {
    const { view } = this.api;
    const [a, b] = [this.world.project(view, 0, 0, 0), this.world.project(view, 1, -1, 0)];
    return { x: (px - a.x) / (b.x - a.x || 1), y: -(py - a.y) / (b.y - a.y || 1) };
  }

  private near(x: number, y: number, reach: number) {
    let found = -1;
    this.level.stars.forEach((_, i) => {
      const spot = this.spot(i);
      const d = Math.hypot(spot.x - x, spot.y - y);
      if (d >= reach) return;
      reach = d;
      found = i;
    });
    return found;
  }

  private button(i: number) {
    const { width, height, bottom } = this.api.view;
    const w = Math.min(140, (width - 40) / 3);
    return { x: width / 2 + (i - 1) * (w + 8), y: height - bottom - 32, w };
  }

  protected pointer({ type, x, y, touch }: PointerInput) {
    if (this.finished >= 0) return;
    const p = this.point(x, y);
    this.tip = p;
    if (type === 'down') {
      this.cursor = null;
      const button = BUTTONS.findIndex((_, i) => Math.abs(x - this.button(i).x) < this.button(i).w / 2 && Math.abs(y - this.button(i).y) < 24);
      if (button >= 0) {
        this.press(BUTTONS[button]!.id);
        return;
      }
      const star = this.near(p.x, p.y, touch ? 1.05 : 0.85);
      if (star < 0) return;
      this.dragging = true;
      this.visit(star, false);
    } else if (type === 'move' && this.dragging) {
      const star = this.near(p.x, p.y, touch ? 0.72 : 0.6);
      if (star >= 0 && star !== this.trace.route.at(-1)) this.visit(star, true);
    } else if (type !== 'move') this.dragging = false;
  }

  protected action(action: string, down: boolean) {
    if (!down || this.finished >= 0) return;
    const { length } = this.level.stars;
    if (action === 'left' || action === 'right') this.cursor = ((this.cursor ?? 0) + (action === 'left' ? -1 : 1) + length) % length;
    else if (action === 'undo') this.press('undo');
    else this.visit(this.cursor ?? 0, false);
  }

  private press(id: Button) {
    const { api, trace } = this;
    if (id === 'hint') {
      if (this.hints < 1) {
        api.play('hit', 1.4);
        return;
      }
      const path = solve(this.level, trace.route);
      if (path) {
        this.hints -= 1;
        this.used += 1;
        this.advice = path[trace.route.length] ?? null;
        api.play('lap');
      } else this.say('Por aquí ya no sale: borra un poco');
      return;
    }
    if (trace.route.length === 0) return;
    if (id === 'undo') trace.undo();
    else this.trace = new Trace(this.level);
    // Quitar la primera estrella no cuenta como error.
    if (trace.drawn > 0 || id === 'again') this.erased += id === 'again' ? 2 : 1;
    this.advice = null;
    this.warned = false;
    this.dragging = false;
    api.play('tap', 0.6);
  }

  private say(message: string) {
    const { width, height } = this.api.view;
    this.api.play('hit', 1.2);
    this.popups.add(width / 2, height * 0.5, message, '#ffffff', 25);
  }

  private visit(star: number, sliding: boolean) {
    const { trace, api, level } = this;
    const last = trace.route.at(-1);
    if (last === star) return;
    if (!trace.visit(star)) {
      if (sliding) return;
      // Una estrella de la que no se puede seguir: si apenas se ha empezado, cambia el comienzo.
      if (trace.drawn === 0) {
        this.trace = new Trace(level, [star]);
        api.play('tap', 0.8);
      } else if (level.arrows.some((i) => level.links[i]![0] === star && level.links[i]![1] === last && trace.left(i) > 0)) this.say('Esa línea va al revés');
      return;
    }
    this.advice = null;
    this.pulse[star] = 1;
    const { x, y } = this.spot(star);
    if (last === undefined) {
      api.play('tap');
      return;
    }
    this.sparks.burst(x, y, 0.3, { count: 7 + api.upgrade('trail') * 6, color: [GOLD, '#ffffff', ...level.colors], speed: 3, size: 0.16, up: 1 });
    api.play('catch', 0.8 + (trace.drawn / trace.total) * 0.8);
    if (trace.done) this.finale();
    else if (trace.stuck && !this.warned) {
      this.warned = true;
      this.say('Sin salida: borra un poco');
    }
  }

  private finale() {
    const { api, level, trace, erased } = this;
    this.finished = 0;
    this.dragging = false;
    this.joy = 9;
    api.play('win');
    if (this.show) return;
    const free = 2 + api.upgrade('undo') * 2;
    const stars = erased <= free ? 3 : erased <= free + 8 ? 2 : 1;
    this.end(level.name, {
      delay: 3, outcome: 'won', stars, coins: 5 + stars * 3 + Math.floor(trace.total / 5) + api.upgrade('coin') * 3,
      counts: { sheets: 1, lines: trace.total, perfect: Number(stars === 3), glass: this.glass.length, sky: this.sky + 1, firm: Number(erased === 0), alone: Number(this.used === 0), fog: Number(level.fog) },
      stats: [{ label: 'Líneas', value: String(trace.total) }, { label: 'Borrones', value: String(erased) }, { label: 'Tres estrellas con', value: `${free} o menos` }],
    });
  }

  private autopilot(dt: number) {
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = 0.32;
    if (this.finished > 4.5) {
      this.finished = -1;
      this.joy = 0;
      this.trace = new Trace(this.level);
    } else if (this.finished < 0) this.visit(this.plan[this.trace.route.length]!, false);
  }

  protected step(dt: number) {
    if (this.show) this.autopilot(dt);
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    if (this.finished >= 0) {
      const before = this.finished;
      this.finished += dt;
      if (before < 0.7 && this.finished >= 0.7) this.sparks.burst(0, 0, 1, { count: 90, color: [...this.level.colors, '#ffffff'], speed: 11, size: 0.26, up: 2 });
    }
    this.joy = Math.max(0, this.joy - dt);
    this.glow = damp(this.glow, this.finished >= 0 ? 1 : 0, 2.4, dt);
    this.pulse = this.pulse.map((k) => damp(k, 0, 5, dt));
    for (const item of this.glass) {
      const full = this.finished >= 0 || item.links.every((i) => this.trace.left(i) === 0);
      if (full && item.size < 0.02 && this.finished < 0) this.api.play('coin', 1.2);
      item.size = damp(item.size, full ? 1 : 0, 8, dt);
    }
  }

  override hud() {
    return [{ label: 'Lámina', value: this.level.id }, { label: 'Líneas', value: `${this.trace.drawn}/${this.trace.total}` }, { label: 'Borrones', value: String(this.erased), hot: this.erased > 2 + this.api.upgrade('undo') * 2 }];
  }

  private backdrop(time: number) {
    const { bits } = this.world;
    const { ground, hill, deep } = SKIES[this.sky]!;
    for (let i = 0; i < 120; i++) {
      const s = 0.6 + (i % 4) * 0.35 + Math.sin(time * 1.4 + i * 1.7) * 0.3;
      bits.dot.put(((i * 17.3) % 46) - 23, ((i * 11.9) % 34) - 11, -12 - (i % 3), { s, color: i % 7 === 0 ? '#ffd8a0' : i % 5 === 0 ? '#a8d8ff' : '#ffffff' });
    }
    bits.moon.put(this.tall ? 4.4 : 9.6, this.tall ? 9.4 : 5.4, -11, { s: this.tall ? 0.8 : 1 });
    if (this.sky === 3) for (let i = 0; i < 44; i++) bits.aurora.put((i - 21.5) * 1.1, 4.6 + Math.sin(i * 0.3 + time * 0.4) * 1.6, -13.5, { sx: 0.3 + Math.sin(i * 1.3 + time * 0.7) * 0.12, sy: 1.1 + Math.sin(i * 0.7 + time) * 0.45, color: i % 14 < 7 ? '#5affc0' : '#8a9aff' });
    const t = (time * 0.16) % 1;
    if (t < 0.25) bits.comet.put(-15 + t * 120, 10 - t * 26, -11.5, { rz: -0.22 });
    const base = this.floor;
    for (let i = 0; i < 5; i++) bits.hill.put((i - 2) * 9 + 2, base - 1.6, -9, { color: deep, s: 0.9 + (i % 2) * 0.3 });
    for (let i = 0; i < 5; i++) bits.hill.put((i - 2) * 9.6 - 2, base - 2.7, -6, { color: hill, s: 0.95 + (i % 3) * 0.12 });
    bits.ground.put(0, base - 6, -2, { color: ground });
    const near = this.tall ? 0.52 : 1;
    [-11.5, -9.4, -4.2, -2.3, 2.4, 4.3, 10.2, 12.4].forEach((spot, i) => {
      const x = spot * near;
      const z = -3 - (i % 3) * 0.8;
      const y = base - 6 + 6 * Math.sqrt(Math.max(0, 1 - (x / 26) ** 2)) - 0.35;
      const s = 0.62 + (i % 3) * 0.16;
      if (this.sky === 0) bits.pine.put(x, y, z, { s, color: '#2f7a6a' });
      else if (this.sky === 1) bits.palm.put(x, y, z, { s, color: '#2f9a7a', rz: Math.sin(time + i) * 0.03 });
      else if (this.sky === 2) bits.cactus.put(x, y, z, { s, color: '#4a9a6a' });
      else bits.pine.put(x, y, z, { s, color: '#e8f4ff' });
      if (i % 2) bits.rock.put(x + 1, y + 0.1, z + 1, { s: 0.6, color: this.sky === 3 ? '#a8c8dc' : '#6a6a8a' });
    });
    const dome = this.tall ? 3 : 6.9;
    bits.dome.put(dome, base - 0.9, -1.6, { s: this.tall ? 0.8 : 1 });
    const [x, z] = [this.tall ? -3.1 : -7.2, 0.6];
    const y = base - 0.62;
    bits.scope.put(x + 1.5, y + (this.tall ? 0.2 : 0), z - 0.6, { s: this.tall ? 0.66 : 0.85 });
    const { group, lids } = this.helper;
    group.position.set(x, y + (this.joy > 0 ? Math.abs(Math.sin(time * 7)) * 0.5 : 0) + (this.tall ? 0.15 : 0), z);
    group.rotation.set(0, 0.45 + Math.sin(time * 0.6) * 0.15, 0);
    group.scale.set(1, 1 + Math.sin(time * 2.2) * 0.02, 1).multiplyScalar(this.tall ? 0.84 : 1.1);
    lids.visible = Math.sin(time * 1.1) > 0.975;
  }

  private get floor() { return this.tall ? -6.6 : -5.5; }

  /** Con niebla, solo lo que sale de estrellas visitadas. */
  private seen(link: number) {
    const { fog, links } = this.level;
    return !fog || this.show || this.time < CLEAR || this.finished >= 0 || links[link]!.some((star) => this.trace.route.includes(star));
  }

  private chart(time: number) {
    const { bits } = this.world;
    const { level, figure } = this;
    const end = this.finished;
    // Terminada, la figura se asoma, se mece y da brincos.
    const alive = clamp((end - 0.6) * 2, 0, 1);
    figure.rotation.y = Math.sin(time * 1.6) * 0.42 * alive;
    figure.rotation.z = Math.sin(time * 2.6) * 0.06 * alive;
    figure.position.set(0, Math.abs(Math.sin(time * 3.2)) * 0.35 * alive, alive * 0.6);
    this.glass.forEach(({ mesh, size }) => {
      mesh.visible = size > 0.02;
      mesh.scale.set(1, 1, Math.max(0.05, size * (1 + alive * 1.4)));
      (mesh.material as Mesh['material'] & { opacity: number }).opacity = size * 0.94;
    });
    if (alive > 0) for (const [ex, ey] of level.eyes) {
      const [x, y] = [(ex - 50) * UNIT, (50 - ey) * UNIT];
      const turn = figure.rotation.y;
      bits.eye.put(x * Math.cos(turn) + 0.35 * Math.sin(turn), y + figure.position.y, 1.05 - x * Math.sin(turn), { s: alive * 1.15, ry: turn, sy: Math.sin(time * 1.9) > 0.97 ? 0.15 : alive * 1.15 });
    }
    this.stars(time, 1 - alive);
  }

  private stars(time: number, k: number) {
    const { bits } = this.world;
    const { level, trace } = this;
    if (k <= 0.01) return;
    level.links.forEach(([a, b], i) => {
      const [p, q] = [this.spot(a), this.spot(b)];
      const [dx, dy] = [q.x - p.x, q.y - p.y];
      const long = Math.hypot(dx, dy);
      const rz = Math.atan2(dy, dx);
      const [nx, ny] = [-dy / long, dx / long];
      const need = trace.need(i);
      for (let n = 0; n < need; n++) {
        const side = need === 2 ? (n - 0.5) * 0.3 : 0;
        const [cx, cy] = [(p.x + q.x) / 2 + nx * side, (p.y + q.y) / 2 + ny * side];
        if (n < trace.uses[i]!) {
          const color = this.warned ? CORAL : GOLD;
          bits.beam.put(cx, cy, 0.1, { rz, sx: long, sy: k, sz: k, color });
          if (n === 0) bits.glare.put(cx, cy, 0, { rz, sx: long, sy: k, color });
        } else if (this.seen(i)) {
          const count = Math.floor(long / 0.42);
          for (let j = 1; j < count; j++) {
            const t = level.arrows.includes(i) ? (j + ((time * 1.6) % 1)) / count : j / count;
            if (t > 0.96) continue;
            bits.dash.put(p.x + dx * t + nx * side, p.y + dy * t + ny * side, 0, { rz, color: level.arrows.includes(i) ? MINT : PALE, s: k });
          }
        }
      }
      if (level.arrows.includes(i) && trace.left(i) > 0 && this.seen(i)) bits.arrow.put((p.x + q.x) / 2, (p.y + q.y) / 2, 0.12, { rz, s: 1.05 + Math.sin(time * 5) * 0.08, color: MINT });
    });
    const last = trace.route.at(-1);
    if (last !== undefined && this.finished < 0) {
      const p = this.spot(last);
      if (this.dragging) {
        const long = Math.hypot(this.tip.x - p.x, this.tip.y - p.y);
        bits.beam.put((p.x + this.tip.x) / 2, (p.y + this.tip.y) / 2, 0.1, { rz: Math.atan2(this.tip.y - p.y, this.tip.x - p.x), sx: long, color: GOLD });
      }
    }
    level.stars.forEach((_, i) => {
      const { x, y } = this.spot(i);
      const active = i === last;
      const s = (active ? 1.2 : 0.86) * (1 + this.pulse[i]! * 0.6) * k + Math.sin(time * 2.4 + i) * 0.04;
      const next = last !== undefined && trace.way(last, i) >= 0 && this.finished < 0;
      const left = level.links.reduce((sum, pair, n) => sum + (pair.includes(i) ? trace.left(n) : 0), 0);
      bits.star.put(x, y, 0.2, { s, rz: Math.sin(time * 0.9 + i) * 0.14, color: active ? '#ffffff' : trace.route.includes(i) ? GOLD : left === 0 ? '#8a90c0' : '#dfe6ff' });
      if (active || next) bits.halo.put(x, y, -0.1, { s: (active ? 1.25 : 1) + Math.sin(time * 4 + i) * 0.08, color: active ? GOLD : '#a8c8ff' });
      if (i === this.advice || i === this.cursor || (trace.route.length === 0 && left % 2 === 1)) bits.ring.put(x, y, 0.1, { s: 1 + Math.sin(time * 4) * 0.08, rz: time * 0.6, color: i === this.advice ? MINT : GOLD });
    });
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, time } = this;
    const mood = MOODS[this.sky]!;
    world.blend(mood, mood, 0);
    world.begin();
    this.backdrop(time);
    this.chart(time);
    world.flush();
    this.sparks.render();
    world.light(0, 0, 0);
    if (this.show) {
      if (this.tall) world.aim(view, 32, [-2, -0.8, 30], [0, -0.8, 0], true);
      else world.aim(view, 32, [-3.6, -1.4, 23.5], [-1.4, -0.7, 0], true);
      return;
    }
    const free = 1 - (view.top + (this.api.party ? 34 : 0)) / view.height;
    const [low, tall, across] = this.tall ? [-8.6, 14.2, 11] : [-7.9, 13.2, 18.4];
    const span = Math.max(tall / free, across / (view.width / view.height));
    // Lo que sobra se reparte arriba y abajo.
    const y = low - (span * free - tall) * 0.5 + span / 2;
    world.aim(view, 26, [0, y, span / 2 / Math.tan((13 * Math.PI) / 180)], [0, y, 0], true);
    this.labels(ctx, view);
    this.popups.render(ctx);
  }

  private labels(ctx: CanvasRenderingContext2D, view: View) {
    const { trace, level, time } = this;
    if (this.finished >= 0) {
      if (this.finished < 0.8) return;
      const k = clamp((this.finished - 0.8) * 3, 0, 1);
      ctx.save();
      ctx.globalAlpha = k;
      const w = Math.min(380, view.width - 40);
      roundRect(ctx, view.width / 2 - w / 2, view.height - view.bottom - 74, w, 58, 29, INK);
      text(ctx, level.name, view.width / 2, view.height - view.bottom - 44, Math.min(32, w / (level.name.length * 0.58)), GOLD);
      ctx.restore();
      return;
    }
    BUTTONS.forEach(({ id, label }, i) => {
      const { x, y, w } = this.button(i);
      const live = id === 'hint' ? this.hints > 0 : trace.route.length > 0;
      roundRect(ctx, x - w / 2, y - 21, w, 42, 21, INK);
      roundRect(ctx, x - w / 2 + 3, y - 18, w - 6, 36, 18, live ? (id === 'hint' ? '#2f9a7a' : '#4a5ac8') : '#3a4270');
      text(ctx, id === 'hint' ? `${label} ${this.hints}` : label, x, y + 1, Math.min(19, w / 6.4), live ? '#ffffff' : '#a8b0d8');
    });
    const line = this.lesson();
    if (!line) return;
    const w = Math.min(view.width - 24, line.length * 9.6 + 34);
    const y = this.button(0).y - 48 + Math.sin(time * 3) * 2;
    roundRect(ctx, view.width / 2 - w / 2, y - 17, w, 34, 17, GOLD);
    text(ctx, line, view.width / 2, y + 1, Math.min(18, (w - 24) / (line.length * 0.5)), INK);
  }

  /** Cada regla se cuenta en la lámina que la estrena. */
  private lesson() {
    const { trace, level } = this;
    if (level.fog && this.time < CLEAR) return `Memoriza el dibujo: llega la niebla en ${Math.ceil(CLEAR - this.time)}`;
    if (trace.route.length > 1) return null;
    if (level.id === '1') return trace.route.length === 0 ? 'Empieza en una estrella con aro y arrastra' : 'Pasa por todas las líneas una sola vez';
    if (level.id === '13' || level.id === '14') return 'Por las líneas dobles se pasa dos veces';
    if (level.id === '21' || level.id === '22') return 'Las líneas verdes solo van hacia donde apuntan';
    return null;
  }
}
