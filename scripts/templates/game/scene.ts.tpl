import { between, circle, createRng, glow, Particles } from '@/game-kit';
import type { PointerInput, Rng, Scene, SceneApi, View } from '@/game-kit';

const LIVES = 3;

/** Ejemplo mínimo pero completo. Sustitúyelo por tu juego. */
export class GameScene implements Scene {
  private readonly api: SceneApi;
  private readonly rng: Rng;
  private readonly particles = new Particles();
  private target = { x: 0, y: 0, life: 1 };
  private score = 0;
  private misses = 0;

  constructor(api: SceneApi) {
    this.api = api;
    this.rng = createRng(api.seed);
    this.spawn();
  }

  private spawn() {
    const { width, height, top } = this.api.view;
    this.target = { x: between(this.rng, 50, width - 50), y: between(this.rng, top + 50, height - 50), life: 1 };
  }

  onPointer({ type, x, y }: PointerInput) {
    if (type !== 'down') return;
    const { target } = this;
    if (Math.hypot(target.x - x, target.y - y) > 48) return;
    this.score += 1;
    this.api.play('coin');
    this.particles.burst(target.x, target.y, { count: 16, color: '#ffb52e' });
    this.spawn();
  }

  update(dt: number) {
    this.particles.update(dt);
    this.target.life -= dt * (0.6 + this.score * 0.02);
    if (this.target.life > 0) return;
    this.misses += 1;
    this.api.play('hit');
    if (this.misses >= LIVES) this.api.finish({ outcome: 'finished', headline: '¡Buen intento!', score: this.score });
    else this.spawn();
  }

  hud() {
    return [
      { label: 'Puntos', value: String(this.score) },
      { label: 'Vidas', value: String(LIVES - this.misses) },
    ];
  }

  render(ctx: CanvasRenderingContext2D, _view: View) {
    const { x, y, life } = this.target;
    glow(ctx, x, y, 90, '#ffb52e', 0.6);
    circle(ctx, x, y, 14 + 30 * Math.max(0, life), '#ffb52e');
    this.particles.render(ctx);
  }
}
