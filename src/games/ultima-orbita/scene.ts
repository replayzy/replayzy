import { circle, clamp, createRng, damp, glow, lerp, Particles, Popups, Shake, TAU } from '@/game-kit';
import type { Scene, SceneApi, View } from '@/game-kit';
import { OrbitSim, quickTime } from './sim';
import type { Planet } from './sim';

const COMET = '#fff4d6';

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
    this.sim = new OrbitSim(api.seed);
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
        particles.burst(event.x, event.y, { count: 10, color: '#ffe08a', speed: 120 });
        popups.add(event.x, event.y - 14, '+1', '#ffe08a', 20);
      } else if (event.type === 'capture') {
        this.bestStreak = Math.max(this.bestStreak, s.streak);
        api.play('catch', 1 + Math.min(s.streak, 8) * 0.09);
        this.shake.add(2 + event.skipped * 4);
        particles.burst(s.x, s.y, { count: 16, color: event.planet.color, speed: 170 });
        const label = event.skipped > 0 ? `¡Atajo! +${event.points}` : `+${event.points}`;
        popups.add(event.planet.x, event.planet.y - event.planet.ring - 8, label, event.quick ? '#ffe08a' : '#fff', event.points > 1 ? 28 : 22);
      } else {
        api.play('hit');
        this.shake.add(12);
        particles.burst(s.x, s.y, { count: 40, color: [COMET, '#ff3b5c', '#ffb52e'], speed: 260, size: 6, life: 0.9 });
      }
    }
  }

  private finish() {
    const s = this.sim.state;
    const collapsed = !s.flying;
    this.api.finish({
      outcome: 'finished',
      headline: collapsed ? 'El planeta colapsó' : 'Perdido en el vacío',
      detail: collapsed ? 'El anillo marca el tiempo que te queda: salta antes de que se cierre.' : undefined,
      score: s.score,
      stats: [
        { label: 'Saltos', value: String(s.jumps) },
        { label: 'Mejor racha', value: String(this.bestStreak) },
      ],
    });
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
      glow(ctx, grain.x, grain.y, 20, '#ffe08a', 0.7);
      circle(ctx, grain.x, grain.y, 5 + Math.sin(s.time * 5 + grain.x) * 1.2, '#ffe08a');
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
    const height = clamp(this.sim.state.jumps / 40, 0, 1);
    const sky = ctx.createLinearGradient(0, 0, 0, view.height);
    sky.addColorStop(0, height > 0.5 ? '#2a0f33' : '#131a42');
    sky.addColorStop(1, '#0b0d18');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, view.width, view.height);
    for (const star of this.stars) {
      const y = (((star.y * view.height - this.cameraY * star.depth) % view.height) + view.height) % view.height;
      ctx.globalAlpha = 0.3 + star.depth;
      circle(ctx, star.x * view.width, y, star.r, '#cfd8ff');
    }
    ctx.globalAlpha = 1;
  }

  private renderPlanet(ctx: CanvasRenderingContext2D, planet: Planet, index: number) {
    const { x, y, body, ring, color } = planet;
    const current = index === this.sim.state.current;
    glow(ctx, x, y, ring * 1.35, color, current ? 0.55 : 0.35);
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 9]);
    ctx.beginPath();
    ctx.arc(x, y, ring, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, body, 0, TAU);
    ctx.clip();
    ctx.fillStyle = color;
    ctx.fillRect(x - body, y - body, body * 2, body * 2);
    ctx.fillStyle = 'rgba(255,255,255,.22)';
    if (index % 3 === 0) {
      for (let band = -1; band <= 1; band++) ctx.fillRect(x - body, y + band * body * 0.6 - body * 0.12, body * 2, body * 0.22);
    } else {
      circle(ctx, x - body * 0.35, y - body * 0.25, body * 0.28, 'rgba(255,255,255,.2)');
      circle(ctx, x + body * 0.3, y + body * 0.35, body * 0.2, 'rgba(255,255,255,.2)');
    }
    circle(ctx, x + body * 0.55, y + body * 0.5, body * 1.05, 'rgba(8,8,30,.35)');
    ctx.restore();
    if (index % 3 === 1) {
      ctx.strokeStyle = 'rgba(255,255,255,.65)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x, y, body * 1.5, body * 0.4, -0.4, -0.35, Math.PI + 0.35);
      ctx.stroke();
    }
    if (current && this.sim.state.jumps > 0 && !this.sim.state.flying) this.renderLife(ctx, planet);
  }

  private renderLife(ctx: CanvasRenderingContext2D, planet: Planet) {
    const s = this.sim.state;
    const life = clamp(planet.life, 0, 1);
    const urgent = life < 0.35 && Math.sin(s.time * 22) > 0;
    ctx.lineCap = 'round';
    ctx.lineWidth = 5;
    ctx.strokeStyle = urgent ? '#fff' : life < 0.35 ? '#ff3b5c' : planet.color;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.ring, -Math.PI / 2, -Math.PI / 2 + TAU * life);
    ctx.stroke();
    const quick = 1 - s.orbitTime / quickTime(s);
    if (quick > 0) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ffe08a';
      ctx.beginPath();
      ctx.arc(planet.x, planet.y, planet.ring + 8, -Math.PI / 2, -Math.PI / 2 + TAU * quick);
      ctx.stroke();
    }
  }

  private renderComet(ctx: CanvasRenderingContext2D) {
    const s = this.sim.state;
    this.trail.forEach((point, i) => {
      const t = i / this.trail.length;
      ctx.globalAlpha = t * 0.5;
      circle(ctx, point.x, point.y, 8 * t, s.streak > 0 ? '#ffb52e' : '#8fe9ff');
    });
    ctx.globalAlpha = 1;
    if (s.lost) return;
    if (!s.flying) {
      // Guía corta: enseña hacia dónde se sale sin resolver el salto.
      const dx = -Math.sin(s.angle) * s.spin;
      const dy = Math.cos(s.angle) * s.spin;
      for (let i = 1; i <= 5; i++) {
        ctx.globalAlpha = 0.6 - i * 0.1;
        circle(ctx, s.x + dx * i * 17, s.y + dy * i * 17, 2.6, '#fff');
      }
      ctx.globalAlpha = 1;
    }
    glow(ctx, s.x, s.y, 34, COMET);
    circle(ctx, s.x, s.y, 9.5, COMET);
  }
}
