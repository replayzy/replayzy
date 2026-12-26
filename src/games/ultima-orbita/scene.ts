import { circle, clamp, createRng, damp, lerp, Particles, Popups, Shake, TAU } from '@/game-kit';
import type { Scene, SceneApi, View } from '@/game-kit';
import { OrbitSim, quickTime } from './sim';
import type { Planet } from './sim';

const COMET = '#ffefcf';
const PLUM = '#28133a';
const TAIL = ['#fbd28b', '#f79a3e', '#f0693c', '#1fa59a'] as const;

export class OrbitScene implements Scene {
  private readonly api: SceneApi;
  private readonly sim: OrbitSim;
  private readonly particles = new Particles();
  private readonly popups = new Popups();
  private readonly shake: Shake;
  private readonly stars: { x: number; y: number; r: number; depth: number }[];
  private trail: { x: number; y: number }[] = [];
  private cameraX = 0;
  private cameraY = -110;
  private bestStreak = 0;
  private endTimer = 0;

  constructor(api: SceneApi) {
    this.api = api;
    this.sim = new OrbitSim(api.seed, api.variant === 'errantes');
    this.shake = new Shake(!api.reducedMotion);
    const rng = createRng(api.seed + 1);
    this.stars = Array.from({ length: 90 }, () => ({ x: rng(), y: rng(), r: 0.6 + rng() * 1.6, depth: 0.1 + rng() * 0.35 }));
  }

  onPointer({ type }: { type: string }) {
    if (type === 'down') this.sim.launch();
  }

  onAction(action: string, down: boolean) {
    if (action === 'launch' && down) this.sim.launch();
  }

  update(dt: number) {
    const s = this.sim.state;
    this.sim.update(dt);
    this.readEvents();
    this.particles.update(dt);
    this.popups.update(dt);
    this.shake.update(dt);
    if (!s.lost) {
      this.trail.push({ x: s.x, y: s.y });
      if (this.trail.length > 70) this.trail.shift();
    } else {
      this.trail.shift();
      this.endTimer += dt;
      if (this.endTimer > 0.9) this.finish();
    }
    const planet = s.planets[s.current] as Planet;
    const next = s.planets[s.current + 1] as Planet;
    this.cameraX = damp(this.cameraX, (planet.x + next.x) * 0.2, 3, dt);
    this.cameraY = damp(this.cameraY, lerp(planet.y, next.y, 0.55), 3.2, dt);
  }

  private readEvents() {
    const { api, particles, popups } = this;
    const s = this.sim.state;
    for (const event of this.sim.events.splice(0)) {
      if (event.type === 'launch') {
        api.play('tap', 1.3);
        particles.burst(s.x, s.y, { count: 8, color: COMET, speed: 90, size: 3, life: 0.4 });
      } else if (event.type === 'dust') {
        api.play('coin');
        particles.burst(event.x, event.y, { count: 10, color: '#fbd28b', speed: 120 });
        popups.add(event.x, event.y - 14, '+1', '#fbd28b', 20);
      } else if (event.type === 'capture') {
        this.bestStreak = Math.max(this.bestStreak, s.streak);
        api.play('catch', 1 + Math.min(s.streak, 8) * 0.09);
        this.shake.add(2 + event.skipped * 4);
        particles.burst(s.x, s.y, { count: 16, color: event.planet.color, speed: 170 });
        const label = event.skipped > 0 ? `¡Atajo! +${event.points}` : `+${event.points}`;
        popups.add(event.planet.x, event.planet.y - event.planet.ring - 8, label, event.quick ? '#fbd28b' : '#fff', event.points > 1 ? 28 : 22);
      } else {
        api.play('hit');
        this.shake.add(12);
        particles.burst(s.x, s.y, { count: 40, color: [COMET, '#f0693c', '#f79a3e'], speed: 260, size: 6, life: 0.9 });
      }
    }
  }

  private finish() {
    const s = this.sim.state;
    const collapsed = !s.flying;
    this.api.finish({
      outcome: 'finished',
      headline: collapsed ? '¡El planeta se apagó!' : '¡A la deriva!',
      detail: collapsed ? 'El anillo marca el tiempo que te queda: salta antes de que se cierre.' : undefined,
      score: s.score,
      stats: [
        { label: 'Saltos', value: String(s.jumps) },
        { label: 'Mejor racha', value: String(this.bestStreak) },
      ],
    });
  }

  live() {
    return this.sim.state.score;
  }

  hud() {
    const { score, streak } = this.sim.state;
    const { target, best } = this.api;
    const goal = target ?? best;
    return [
      { label: 'Puntos', value: String(score), hot: goal !== null && score > goal },
      { label: 'Racha', value: `×${1 + Math.min(streak, 4)}`, hot: streak > 0 },
      ...(goal === null ? [] : [{ label: target === null ? 'Récord' : 'Reto', value: String(goal) }]),
    ];
  }

  render(ctx: CanvasRenderingContext2D, view: View) {
    const s = this.sim.state;
    this.renderSky(ctx, view);
    ctx.translate(view.width / 2 - this.cameraX, view.height * 0.5 + view.top * 0.4 - this.cameraY);
    this.shake.apply(ctx);
    for (const grain of s.dust) {
      if (grain.taken) continue;
      circle(ctx, grain.x, grain.y, 5 + Math.sin(s.time * 5 + grain.x) * 1.2, '#fbd28b');
    }
    s.planets.forEach((planet, i) => {
      const onScreen = Math.abs(planet.y - this.cameraY) < view.height;
      if (onScreen && (i >= s.current || !planet.visited)) this.renderPlanet(ctx, planet, i);
      else if (onScreen) {
        ctx.globalAlpha = 0.25;
        circle(ctx, planet.x, planet.y, planet.body * 0.8, planet.color);
        ctx.globalAlpha = 1;
      }
    });
    this.renderComet(ctx);
    this.particles.render(ctx);
    this.popups.render(ctx);
  }

  private renderSky(ctx: CanvasRenderingContext2D, view: View) {
    ctx.fillStyle = PLUM;
    ctx.fillRect(0, 0, view.width, view.height);
    // Arcos de color que se quedan abajo al subir, como en un póster antiguo.
    const y = view.height * 1.12 - Math.min(0, this.cameraY) * 0.12;
    if (y < view.height * 2.2) {
      ['#331a49', '#4a2150', '#6b284f', '#8f3547'].forEach((color, i) => circle(ctx, view.width / 2, y, view.height * (0.92 - i * 0.17), color));
    }
    for (const star of this.stars) {
      const at = (((star.y * view.height - this.cameraY * star.depth) % view.height) + view.height) % view.height;
      ctx.globalAlpha = 0.35 + star.depth;
      circle(ctx, star.x * view.width, at, star.r, '#fbd28b');
    }
    ctx.globalAlpha = 1;
  }

  private renderPlanet(ctx: CanvasRenderingContext2D, planet: Planet, index: number) {
    const { x, y, body, ring, color } = planet;
    const current = index === this.sim.state.current;
    const kind = index % 3;
    circle(ctx, x, y, ring, `${color}26`);
    ctx.strokeStyle = COMET;
    ctx.globalAlpha = current ? 0.3 : 0.65;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, ring, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 1;

    const hoop = (from: number, to: number) => {
      ctx.strokeStyle = COMET;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(x, y, body * 1.55, body * 0.36, -0.3, from, to);
      ctx.stroke();
    };
    if (kind === 1) hoop(Math.PI, TAU);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, body, 0, TAU);
    ctx.clip();
    ctx.fillStyle = color;
    ctx.fillRect(x - body, y - body, body * 2, body * 2);
    const shade = 'rgba(40,19,58,.32)';
    if (kind === 0) {
      ctx.fillStyle = shade;
      for (const band of [-0.62, -0.1, 0.42]) ctx.fillRect(x - body, y + band * body, body * 2, body * 0.24);
    } else if (kind === 2) {
      circle(ctx, x - body * 0.4, y - body * 0.3, body * 0.26, shade);
      circle(ctx, x + body * 0.35, y + body * 0.1, body * 0.18, shade);
      circle(ctx, x - body * 0.1, y + body * 0.55, body * 0.2, shade);
    }
    // Sombra dura en forma de luna.
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(x, y, body, -0.9, 2.3);
    ctx.arc(x - body * 0.55, y - body * 0.45, body * 1.25, 1.75, -0.35, true);
    ctx.fill();
    ctx.restore();
    if (kind === 1) hoop(0, Math.PI);
    if (current && this.sim.state.jumps > 0 && !this.sim.state.flying) this.renderLife(ctx, planet);
  }

  private renderLife(ctx: CanvasRenderingContext2D, planet: Planet) {
    const s = this.sim.state;
    const life = clamp(planet.life, 0, 1);
    const urgent = life < 0.35 && Math.sin(s.time * 22) > 0;
    ctx.lineCap = 'round';
    ctx.lineWidth = 8;
    ctx.strokeStyle = urgent ? '#fff' : life < 0.35 ? '#f0693c' : planet.color;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.ring, -Math.PI / 2, -Math.PI / 2 + TAU * life);
    ctx.stroke();
    const quick = 1 - s.orbitTime / quickTime(s);
    if (quick > 0) {
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#fbd28b';
      ctx.beginPath();
      ctx.arc(planet.x, planet.y, planet.ring + 10, -Math.PI / 2, -Math.PI / 2 + TAU * quick);
      ctx.stroke();
    }
  }

  private renderComet(ctx: CanvasRenderingContext2D) {
    const s = this.sim.state;
    // Cuatro cintas paralelas que siguen el recorrido.
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 5;
    TAIL.forEach((color, band) => {
      ctx.strokeStyle = color;
      ctx.beginPath();
      this.trail.forEach((point, i) => {
        const next = this.trail[i + 1] ?? { x: s.x, y: s.y };
        const length = Math.hypot(next.x - point.x, next.y - point.y) || 1;
        const side = (band - 1.5) * 4.6 * Math.min(1, i / 25);
        ctx.lineTo(point.x - ((next.y - point.y) / length) * side, point.y + ((next.x - point.x) / length) * side);
      });
      ctx.stroke();
    });
    if (s.lost) return;
    if (!s.flying) {
      // Guía corta: enseña hacia dónde se sale sin resolver el salto.
      const dx = -Math.sin(s.angle) * s.spin;
      const dy = Math.cos(s.angle) * s.spin;
      for (let i = 1; i <= 5; i++) {
        ctx.globalAlpha = 1 - i * 0.14;
        circle(ctx, s.x + dx * (8 + i * 17), s.y + dy * (8 + i * 17), 3.4, '#fff');
      }
      ctx.globalAlpha = 1;
    }
    circle(ctx, s.x, s.y, 14, COMET);
    circle(ctx, s.x - 4.5, s.y - 2, 2.2, PLUM);
    circle(ctx, s.x + 4.5, s.y - 2, 2.2, PLUM);
    ctx.strokeStyle = PLUM;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.x, s.y + 1, 5, 0.4, Math.PI - 0.4);
    ctx.stroke();
  }
}
