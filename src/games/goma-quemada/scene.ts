import { circle, clamp, damp, glow, Particles, Popups, roundRect, Shake } from '@/game-kit';
import type { Scene, SceneApi, View } from '@/game-kit';
import { formatTime } from '@/platform/registry/score';
import { LAPS, RaceSim } from './sim';
import { getTrack } from './tracks';
import type { Track } from './tracks';
import { buildScenery } from './scenery';
import type { Scenery } from './scenery';
import { ghostAt, GhostRecorder, readGhosts } from './ghost';
import type { Ghost } from './ghost';

const COUNTDOWN = 2.4;
const MAX_SKIDS = 900;

export class RaceScene implements Scene {
  private readonly api: SceneApi;
  private readonly track: Track;
  private readonly sim: RaceSim;
  private readonly scenery: Scenery;
  private readonly ghosts: Record<string, Ghost>;
  private readonly ghost: Ghost | undefined;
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
    this.ghost = this.ghosts[this.track.id];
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
        this.popups.add(car.x, car.y - 40, event.power > 0.85 ? '¡Turbo máximo!' : '¡Turbo!', '#ffb52e', 24);
      } else if (event.type === 'lap') {
        this.api.play('lap');
        this.popups.add(car.x, car.y - 50, formatTime(event.time), '#fff', 30);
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
        const color = car.charge > 0.85 ? '#ff3b5c' : car.charge > 0.3 ? '#ffb52e' : '#cfd3e6';
        this.particles.burst(x, y, { count: 1, color, speed: 40, size: 8, life: 0.5 });
      }
      if (this.skids.length > MAX_SKIDS) this.skids.splice(0, this.skids.length - MAX_SKIDS);
    }
    if (car.boost > 0) {
      this.particles.burst(car.x - cos * 20, car.y - sin * 20, { count: 2, color: ['#1ad4f5', '#fff'], speed: 120, size: 5, life: 0.3, angle: car.heading + Math.PI, spread: 0.6 });
    }
    if (car.offroad) this.particles.burst(car.x, car.y, { count: 1, color: this.track.accent, speed: 70, size: 6 });
  }

  private finish() {
    const { time, laps } = this.sim.state;
    if (!this.ghost || time < this.ghost.time) {
      this.api.writeData({ ...this.ghosts, [this.track.id]: { time: Math.round(time * 100) / 100, samples: this.recorder.samples } });
    }
    const [gold, silver, bronze] = this.track.medals;
    const medal = time <= gold ? 'Medalla de oro' : time <= silver ? 'Medalla de plata' : time <= bronze ? 'Medalla de bronce' : 'Meta';
    const goal = time <= gold ? null : time <= silver ? gold : time <= bronze ? silver : bronze;
    this.api.finish({
      outcome: 'finished',
      headline: medal,
      detail: goal === null ? 'No queda medalla mejor: ahora ve a por tu fantasma.' : `Baja de ${formatTime(goal)} para la siguiente medalla.`,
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

  render(ctx: CanvasRenderingContext2D, view: View) {
    const { track, camera, zoom } = this;
    ctx.fillStyle = track.ground;
    ctx.fillRect(0, 0, view.width, view.height);
    ctx.save();
    ctx.translate(view.width / 2, view.height / 2 + view.top * 0.3);
    ctx.scale(zoom, zoom);
    ctx.translate(-camera.x, -camera.y);
    this.shake.apply(ctx);
    this.renderProps(ctx, view, false);
    this.renderRoad(ctx);
    ctx.fillStyle = 'rgba(8,8,14,.4)';
    for (const skid of this.skids) ctx.fillRect(skid.x - 3, skid.y - 3, 6, 6);
    this.particles.render(ctx);
    if (this.ghost) {
      const at = ghostAt(this.ghost, this.sim.state.time);
      ctx.globalAlpha = 0.4;
      this.renderCar(ctx, at.x, at.y, at.heading, '#cfd3e6');
      ctx.globalAlpha = 1;
    }
    const car = this.sim.state;
    this.renderCar(ctx, car.x, car.y, car.heading, '#ff3b5c');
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
    ctx.strokeStyle = 'rgba(0,0,0,.25)';
    ctx.lineWidth = width + 44;
    ctx.stroke(road);
    ctx.strokeStyle = '#f4f5fb';
    ctx.lineWidth = width + 14;
    ctx.stroke(road);
    ctx.strokeStyle = this.track.accent;
    ctx.setLineDash([26, 26]);
    ctx.stroke(road);
    ctx.setLineDash([]);
    ctx.strokeStyle = '#34384a';
    ctx.lineWidth = width;
    ctx.stroke(road);
    ctx.strokeStyle = 'rgba(255,255,255,.16)';
    ctx.lineWidth = 4;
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
        ctx.fillStyle = (row + col) % 2 ? '#fff' : '#14161f';
        ctx.fillRect(col * cell - cell + 26, row * cell - width / 2, cell, cell);
      }
    }
    ctx.restore();
  }

  /** Sombras y copas en dos pasadas: las copas tapan al coche si pasa por debajo. */
  private renderProps(ctx: CanvasRenderingContext2D, view: View, tops: boolean) {
    const reachX = view.width * 0.62 + 50;
    const reachY = view.height * 0.62 + 50;
    for (const prop of this.scenery.props) {
      if (Math.abs(prop.x - this.camera.x) > reachX || Math.abs(prop.y - this.camera.y) > reachY) continue;
      if (!tops) circle(ctx, prop.x + 7, prop.y + 9, prop.r, 'rgba(0,0,0,.22)');
      else {
        ctx.globalAlpha = 0.45 + prop.tone * 0.35;
        circle(ctx, prop.x, prop.y, prop.r, this.track.accent);
        circle(ctx, prop.x - prop.r * 0.25, prop.y - prop.r * 0.3, prop.r * 0.55, 'rgba(255,255,255,.16)');
        ctx.globalAlpha = 1;
      }
    }
  }

  private renderCar(ctx: CanvasRenderingContext2D, x: number, y: number, heading: number, color: string) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(heading);
    roundRect(ctx, -19, -10, 42, 26, 8, 'rgba(0,0,0,.28)');
    const steer = (Number(this.api.isHeld('right')) - Number(this.api.isHeld('left'))) * 0.35;
    for (const side of [-1, 1]) {
      roundRect(ctx, -17, side * 12 - 3, 10, 6, 2, '#11131b');
      ctx.save();
      ctx.translate(12, side * 12);
      ctx.rotate(steer);
      roundRect(ctx, -5, -3, 10, 6, 2, '#11131b');
      ctx.restore();
    }
    roundRect(ctx, -21, -12, 43, 24, 8, color);
    roundRect(ctx, -21, -4, 43, 8, 2, 'rgba(255,255,255,.85)');
    roundRect(ctx, -9, -9, 17, 18, 5, '#1b2033');
    roundRect(ctx, 3, -8, 5, 16, 3, '#8fe9ff');
    roundRect(ctx, -25, -13, 5, 26, 2, '#11131b');
    circle(ctx, 20, -8, 2.5, '#fff6cf');
    circle(ctx, 20, 8, 2.5, '#fff6cf');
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
    ctx.strokeStyle = 'rgba(8,10,18,.7)';
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.stroke();
    if (this.ghost) {
      const at = ghostAt(this.ghost, this.sim.state.time);
      circle(ctx, ...place(at.x, at.y), 4, '#9aa1bd');
    }
    circle(ctx, ...place(this.sim.state.x, this.sim.state.y), 5.5, '#ff3b5c');
  }

  private renderLights(ctx: CanvasRenderingContext2D, view: View) {
    const lit = Math.floor((COUNTDOWN - this.countdown) / 0.8) + 1;
    const x = view.width / 2;
    const y = view.height * 0.27 + view.top * 0.5;
    roundRect(ctx, x - 95, y - 32, 190, 64, 20, 'rgba(8,10,18,.85)');
    for (let i = 0; i < 3; i++) {
      const on = clamp(lit, 0, 3) > i;
      if (on) glow(ctx, x - 56 + i * 56, y, 44, '#ff3b5c', 0.7);
      circle(ctx, x - 56 + i * 56, y, 19, on ? '#ff3b5c' : '#2a2e3f');
    }
  }
}
