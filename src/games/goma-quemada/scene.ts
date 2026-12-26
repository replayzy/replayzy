import { circle, clamp, damp, glow, Particles, Popups, rivalFace, roundRect, Shake, TAU } from '@/game-kit';
import type { Scene, SceneApi, View } from '@/game-kit';
import { formatTime } from '@/platform/registry/score';
import { LAPS, RaceSim } from './sim';
import { getTrack } from './tracks';
import type { Track } from './tracks';
import { buildScenery } from './scenery';
import type { Prop, Scenery } from './scenery';
import { ghostAt, GhostRecorder, readGhosts } from './ghost';
import type { Ghost } from './ghost';

const COUNTDOWN = 2.4;
const MAX_SKIDS = 900;
const INK = '#1f2430';
const CREAM = '#fff1cf';
const RED = '#e63329';

export class RaceScene implements Scene {
  private readonly api: SceneApi;
  private readonly track: Track;
  private readonly sim: RaceSim;
  private readonly scenery: Scenery;
  private readonly ghosts: Record<string, Ghost>;
  private readonly record: Ghost | undefined;
  private readonly recorder = new GhostRecorder();
  private readonly particles = new Particles();
  private readonly popups = new Popups();
  private readonly shake: Shake;
  private skids: { x: number; y: number }[] = [];
  private skidTimer = 0;
  private countdown = COUNTDOWN;
  private camera: { x: number; y: number };
  private zoom = 1;
  private endTimer = 0;

  constructor(api: SceneApi) {
    this.api = api;
    this.track = getTrack(api.level);
    this.sim = new RaceSim(this.track);
    this.scenery = buildScenery(this.track);
    this.ghosts = readGhosts(api.readData());
    this.record = this.ghosts[this.track.id];
    this.shake = new Shake(!api.reducedMotion);
    this.camera = { x: this.sim.state.x, y: this.sim.state.y };
  }

  update(dt: number) {
    this.particles.update(dt);
    this.popups.update(dt);
    this.shake.update(dt);
    if (this.countdown > 0) {
      const before = Math.ceil(this.countdown / 0.8);
      this.countdown -= dt;
      if (Math.ceil(this.countdown / 0.8) !== before) this.api.play(this.countdown <= 0 ? 'lap' : 'tap');
      return;
    }
    const car = this.sim.state;
    this.recorder.record(car);
    const steer = Number(this.api.isHeld('right')) - Number(this.api.isHeld('left'));
    this.sim.update(dt, steer, this.api.isHeld('brake'));
    this.readEvents();
    this.leaveMarks(dt);

    const lead = 0.42;
    this.camera.x = damp(this.camera.x, car.x + car.vx * lead, 4, dt);
    this.camera.y = damp(this.camera.y, car.y + car.vy * lead, 4, dt);
    this.zoom = damp(this.zoom, car.boost > 0 ? 0.9 : 1, 3, dt);
    if (car.done) {
      this.endTimer += dt;
      if (this.endTimer > 0.6) this.finish();
    }
  }

  private readEvents() {
    const car = this.sim.state;
    for (const event of this.sim.events.splice(0)) {
      if (event.type === 'boost') {
        this.api.play('boost', 0.8 + event.power * 0.5);
        this.shake.add(4);
        this.popups.add(car.x, car.y - 40, event.power > 0.85 ? '¡Turbo máximo!' : '¡Turbo!', CREAM, 28);
      } else if (event.type === 'lap') {
        this.api.play('lap');
        this.popups.add(car.x, car.y - 50, formatTime(event.time), CREAM, 34);
      } else if (event.type === 'reset') {
        this.api.play('hit');
      }
    }
  }

  private leaveMarks(dt: number) {
    const car = this.sim.state;
    this.skidTimer += dt;
    if (this.skidTimer < 0.025) return;
    this.skidTimer = 0;
    const cos = Math.cos(car.heading);
    const sin = Math.sin(car.heading);
    if (car.drifting) {
      for (const side of [-9, 9]) {
        const x = car.x - cos * 14 - sin * side;
        const y = car.y - sin * 14 + cos * side;
        this.skids.push({ x, y });
        const color = car.charge > 0.85 ? '#ff6a3d' : car.charge > 0.3 ? '#ffc233' : CREAM;
        this.particles.burst(x, y, { count: 1, color, speed: 40, size: 11, life: 0.6 });
      }
      if (this.skids.length > MAX_SKIDS) this.skids.splice(0, this.skids.length - MAX_SKIDS);
    }
    if (car.boost > 0) {
      this.particles.burst(car.x - cos * 20, car.y - sin * 20, { count: 2, color: ['#ffc233', '#ff6a3d', CREAM], speed: 120, size: 5, life: 0.3, angle: car.heading + Math.PI, spread: 0.6 });
    }
    if (car.offroad) this.particles.burst(car.x, car.y, { count: 1, color: this.track.look.patch, speed: 70, size: 6 });
  }

  private finish() {
    const { time, laps } = this.sim.state;
    if (!this.record || time < this.record.time) {
      this.api.writeData({ ...this.ghosts, [this.track.id]: { time: Math.round(time * 100) / 100, samples: this.recorder.samples } });
    }
    const [gold, silver, bronze] = this.track.medals;
    const medal = time <= gold ? 'Medalla de oro' : time <= silver ? 'Medalla de plata' : time <= bronze ? 'Medalla de bronce' : 'Meta';
    const goal = time <= gold ? null : time <= silver ? gold : time <= bronze ? silver : bronze;
    this.api.finish({
      outcome: 'finished',
      headline: medal,
      detail: goal === null ? '¡No hay medalla mejor! Ahora gana a tu fantasma.' : `Baja de ${formatTime(goal)} para la siguiente medalla.`,
      score: Math.round(time * 100) / 100,
      stats: [
        { label: 'Circuito', value: this.track.name },
        { label: 'Vuelta rápida', value: formatTime(Math.min(...laps)) },
      ],
    });
  }

  hud() {
    const { time, laps, charge, boost } = this.sim.state;
    const goal = this.api.target ?? this.api.best;
    return [
      { label: 'Tiempo', value: formatTime(time) },
      { label: 'Vuelta', value: `${Math.min(laps.length + 1, LAPS)}/${LAPS}` },
      { label: 'Turbo', value: boost > 0 ? '¡Ya!' : `${Math.round(charge * 100)} %`, hot: boost > 0 || charge > 0.3 },
      ...(goal === null ? [] : [{ label: this.api.target === null ? 'Récord' : 'Reto', value: formatTime(goal) }]),
    ];
  }

  ghost() {
    return [Math.round(this.sim.state.x), Math.round(this.sim.state.y), Math.round(this.sim.state.heading * 100) / 100];
  }

  render(ctx: CanvasRenderingContext2D, view: View) {
    const { track, camera, zoom } = this;
    ctx.fillStyle = track.look.ground;
    ctx.fillRect(0, 0, view.width, view.height);
    ctx.save();
    ctx.translate(view.width / 2, view.height / 2 + view.top * 0.3);
    ctx.scale(zoom, zoom);
    ctx.translate(-camera.x, -camera.y);
    this.shake.apply(ctx);
    for (const { x, y, r } of this.scenery.patches) {
      ctx.fillStyle = track.look.patch;
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.5, r * 0.6, -0.3, 0, TAU);
      ctx.fill();
    }
    this.renderProps(ctx, view, false);
    this.renderRoad(ctx);
    ctx.fillStyle = 'rgba(8,8,14,.4)';
    for (const skid of this.skids) ctx.fillRect(skid.x - 3, skid.y - 3, 6, 6);
    this.particles.render(ctx);
    if (this.record) {
      const at = ghostAt(this.record, this.sim.state.time);
      ctx.globalAlpha = 0.4;
      this.renderCar(ctx, at.x, at.y, at.heading, CREAM);
      ctx.globalAlpha = 1;
    }
    for (const { name, color, pos: [x = 0, y = 0, heading = 0] } of this.api.rivals()) {
      ctx.globalAlpha = 0.6;
      this.renderCar(ctx, x, y, heading, color);
      ctx.globalAlpha = 1;
      rivalFace(ctx, { name, color }, x, y - 34, 11);
    }
    const car = this.sim.state;
    this.renderCar(ctx, car.x, car.y, car.heading, RED);
    this.renderProps(ctx, view, true);
    this.popups.render(ctx);
    ctx.restore();
    if (track.id === 'medianoche') this.renderNight(ctx, view);
    this.renderMap(ctx, view);
    if (this.countdown > 0) this.renderLights(ctx, view);
  }

  private renderRoad(ctx: CanvasRenderingContext2D) {
    const { line, width } = this.track;
    const { road } = this.scenery;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'butt';
    ctx.strokeStyle = INK;
    ctx.lineWidth = width + 26;
    ctx.stroke(road);
    ctx.strokeStyle = CREAM;
    ctx.lineWidth = width + 14;
    ctx.stroke(road);
    ctx.strokeStyle = this.track.look.curb;
    ctx.setLineDash([30, 30]);
    ctx.stroke(road);
    ctx.setLineDash([]);
    ctx.strokeStyle = this.track.look.road;
    ctx.lineWidth = width;
    ctx.stroke(road);
    ctx.strokeStyle = 'rgba(255,241,207,.55)';
    ctx.lineWidth = 5;
    ctx.setLineDash([30, 40]);
    ctx.stroke(road);
    ctx.setLineDash([]);

    const [a, b] = [line[0]!, line[1]!];
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x));
    const cell = width / 10;
    for (let row = 0; row < 10; row++) {
      for (let col = 0; col < 2; col++) {
        ctx.fillStyle = (row + col) % 2 ? CREAM : INK;
        ctx.fillRect(col * cell - cell + 26, row * cell - width / 2, cell, cell);
      }
    }
    ctx.restore();
  }

  /** Sombras y copas en dos pasadas: las copas tapan al coche si pasa por debajo. */
  private renderProps(ctx: CanvasRenderingContext2D, view: View, tops: boolean) {
    const reachX = view.width * 0.62 + 60;
    const reachY = view.height * 0.62 + 60;
    for (const prop of this.scenery.props) {
      if (Math.abs(prop.x - this.camera.x) > reachX || Math.abs(prop.y - this.camera.y) > reachY) continue;
      if (tops) this.renderProp(ctx, prop);
      else {
        ctx.fillStyle = 'rgba(31,36,48,.25)';
        ctx.beginPath();
        ctx.ellipse(prop.x + prop.r * 0.5, prop.y + prop.r * 0.5, prop.r * 1.15, prop.r * 0.9, 0.7, 0, TAU);
        ctx.fill();
      }
    }
  }

  private renderProp(ctx: CanvasRenderingContext2D, { x, y, r, tone }: Prop) {
    const { prop, light, dark } = this.track.look;
    const star = (points: number, outer: number, inner: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < points * 2; i++) {
        const radius = i % 2 ? inner : outer;
        const angle = (i / points) * Math.PI + tone * 6;
        ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
      }
      ctx.fill();
    };
    if (prop === 'tree' && tone > 0.88) {
      // Balas de paja entre los árboles.
      circle(ctx, x, y, r * 0.7, '#b98a2c');
      circle(ctx, x, y, r * 0.56, '#f0c755');
      circle(ctx, x, y, r * 0.24, '#d9a93b');
    } else if (prop === 'tree') {
      for (let i = 0; i < 5; i++) circle(ctx, x + Math.cos(i * 1.257 + tone) * r * 0.5, y + Math.sin(i * 1.257 + tone) * r * 0.5, r * 0.62, dark);
      for (let i = 0; i < 4; i++) circle(ctx, x - r * 0.14 + Math.cos(i * 1.57 + tone) * r * 0.32, y - r * 0.16 + Math.sin(i * 1.57 + tone) * r * 0.32, r * 0.42, light);
    } else if (prop === 'cactus' && tone > 0.45) {
      star(4, r * 0.95, r * 0.7, '#a8643c');
      star(4, r * 0.62, r * 0.45, '#cf8450');
    } else if (prop === 'cactus') {
      star(9, r, r * 0.72, dark);
      star(9, r * 0.72, r * 0.45, light);
      circle(ctx, x, y, r * 0.2, '#ff7fa8');
    } else if (prop === 'pine') {
      star(8, r * 1.15, r * 0.75, dark);
      star(8, r * 0.85, r * 0.5, light);
      star(8, r * 0.5, r * 0.28, '#f6fbfd');
    } else if (tone > 0.7) {
      glow(ctx, x, y, r * 4, light, 0.6);
      circle(ctx, x, y, r * 0.4, INK);
      circle(ctx, x, y, r * 0.26, light);
    } else {
      star(7, r, r * 0.78, dark);
      star(7, r * 0.66, r * 0.5, '#1d2748');
    }
  }

  private renderCar(ctx: CanvasRenderingContext2D, x: number, y: number, heading: number, color: string) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(heading);
    ctx.scale(1.15, 1.15);
    roundRect(ctx, -20, -9, 46, 28, 9, 'rgba(31,36,48,.35)');
    const steer = (Number(this.api.isHeld('right')) - Number(this.api.isHeld('left'))) * 0.35;
    for (const side of [-1, 1]) {
      roundRect(ctx, -18, side * 13 - 4, 12, 8, 2, INK);
      ctx.save();
      ctx.translate(12, side * 13);
      ctx.rotate(steer);
      roundRect(ctx, -6, -4, 12, 8, 2, INK);
      ctx.restore();
    }
    roundRect(ctx, -26, -15, 7, 30, 2, INK);
    roundRect(ctx, -23, -14, 48, 28, 10, INK);
    roundRect(ctx, -20, -11, 42, 22, 8, color);
    roundRect(ctx, -20, -3.5, 42, 7, 0, color === CREAM ? '#d8c694' : CREAM);
    roundRect(ctx, -11, -10, 20, 20, 5, INK);
    roundRect(ctx, 3, -8, 5, 16, 2, '#bfeaf5');
    roundRect(ctx, -9, -8, 10, 16, 4, color);
    circle(ctx, -4, 0, 5, CREAM);
    circle(ctx, 20, -8, 3, '#ffc233');
    circle(ctx, 20, 8, 3, '#ffc233');
    ctx.restore();
  }

  private renderNight(ctx: CanvasRenderingContext2D, view: View) {
    const car = this.sim.state;
    const x = view.width / 2 + (car.x - this.camera.x) * this.zoom;
    const y = view.height / 2 + view.top * 0.3 + (car.y - this.camera.y) * this.zoom;
    const frontX = x + Math.cos(car.heading) * 110;
    const frontY = y + Math.sin(car.heading) * 110;
    const dark = ctx.createRadialGradient(frontX, frontY, 60, frontX, frontY, 340);
    dark.addColorStop(0, 'rgba(5,8,20,0)');
    dark.addColorStop(1, 'rgba(5,8,20,.8)');
    ctx.fillStyle = dark;
    ctx.fillRect(0, 0, view.width, view.height);
    glow(ctx, x + Math.cos(car.heading) * 70, y + Math.sin(car.heading) * 70, 90, '#fff6cf', 0.35);
  }

  private renderMap(ctx: CanvasRenderingContext2D, view: View) {
    const { line } = this.track;
    const box = line.reduce(
      (b, p) => ({ x1: Math.min(b.x1, p.x), x2: Math.max(b.x2, p.x), y1: Math.min(b.y1, p.y), y2: Math.max(b.y2, p.y) }),
      { x1: Infinity, x2: -Infinity, y1: Infinity, y2: -Infinity },
    );
    const scale = 104 / Math.max(box.x2 - box.x1, box.y2 - box.y1);
    const left = view.width - (box.x2 - box.x1) * scale - 22;
    const place = (x: number, y: number) => [left + (x - box.x1) * scale, view.top + 14 + (y - box.y1) * scale] as const;
    ctx.beginPath();
    for (const point of line) ctx.lineTo(...place(point.x, point.y));
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 11;
    ctx.stroke();
    ctx.strokeStyle = CREAM;
    ctx.lineWidth = 5;
    ctx.stroke();
    if (this.record) {
      const at = ghostAt(this.record, this.sim.state.time);
      circle(ctx, ...place(at.x, at.y), 4, '#8d8468');
    }
    circle(ctx, ...place(this.sim.state.x, this.sim.state.y), 7, RED);
  }

  private renderLights(ctx: CanvasRenderingContext2D, view: View) {
    const lit = Math.floor((COUNTDOWN - this.countdown) / 0.8) + 1;
    const x = view.width / 2;
    const y = view.height * 0.27 + view.top * 0.5;
    roundRect(ctx, x - 95, y - 32, 190, 64, 12, INK);
    for (let i = 0; i < 3; i++) {
      const on = clamp(lit, 0, 3) > i;
      if (on) glow(ctx, x - 56 + i * 56, y, 44, '#ff6a3d', 0.7);
      circle(ctx, x - 56 + i * 56, y, 19, on ? RED : '#474e66');
    }
  }
}
