import type { GameResult, HudItem, PointerInput, Scene, SceneApi, Side, View } from './types';
import { createRng } from './math';
import type { Rng } from './math';
import { Particles, Popups, Shake } from './particles';

type Ending = Partial<GameResult> & { delay?: number };

/**
 * Lo que comparten casi todas las partidas: tiempo, puntos, efectos y final.
 * Cada juego escribe `step` (mover) y `draw` (dibujar).
 */
export abstract class BaseScene implements Scene {
  protected readonly api: SceneApi;
  protected readonly rng: Rng;
  protected readonly particles: Particles;
  protected readonly popups = new Popups();
  protected readonly shake: Shake;
  protected time = 0;
  protected score = 0;
  private ending: { result: GameResult; delay: number } | null = null;

  constructor(api: SceneApi, gravity = 0) {
    this.api = api;
    this.rng = createRng(api.seed);
    this.particles = new Particles(gravity);
    this.shake = new Shake(!api.reducedMotion);
  }

  protected abstract step(dt: number): void;
  protected abstract draw(ctx: CanvasRenderingContext2D, view: View): void;
  /** Reacción a los controles. No se llama cuando la partida ya ha terminado. */
  protected pointer?(input: PointerInput): void;
  protected action?(action: string, down: boolean): void;

  protected get over() {
    return this.ending !== null;
  }

  /** Termina la partida tras un instante, para que dé tiempo a ver qué ha pasado. */
  protected end(headline: string, { delay = 0.9, ...result }: Ending = {}) {
    this.ending ??= { delay, result: { outcome: 'finished', headline, ...result } };
  }

  update(dt: number) {
    this.time += dt;
    this.particles.update(dt);
    this.popups.update(dt);
    this.shake.update(dt);
    if (!this.ending) this.step(dt);
    else if (this.ending.delay > 0) {
      this.ending.delay -= dt;
      if (this.ending.delay <= 0) this.api.finish(this.ending.result);
    }
  }

  render(ctx: CanvasRenderingContext2D, view: View) {
    this.draw(ctx, view);
  }

  onPointer(input: PointerInput) {
    if (!this.ending) this.pointer?.(input);
  }

  onAction(action: string, down: boolean) {
    if (!this.ending) this.action?.(action, down);
  }

  /** Jugadas de un duelo que aún no se han aplicado, en orden. */
  private readonly inbox: unknown[] = [];
  private sending = false;
  onMove(move: unknown) {
    this.inbox.push(move);
  }

  /** ¿Se juega a este modo propio del juego? */
  protected mode(id: string): boolean {
    return this.api.variant === id;
  }

  /** ¿Puede mover este bando quien está delante de la pantalla? Contra la máquina, siempre es el 1. */
  protected mine(side: Side): boolean {
    const { versus } = this.api;
    return versus ? versus.controls(side) && !this.sending && this.inbox.length === 0 : side === 1;
  }

  /** En un duelo manda la jugada y devuelve `true`: se aplicará cuando vuelva por `nextMove`. */
  protected sendMove(move: unknown): boolean {
    if (!this.api.versus) return false;
    this.sending = true;
    this.api.versus.send(move);
    return true;
  }

  /** Siguiente jugada que toca aplicar. Pídela solo cuando el tablero esté quieto. */
  protected nextMove(): unknown {
    if (this.inbox.length > 0) this.sending = false;
    return this.inbox.shift();
  }

  /** Marcador de un duelo: los dos nombres, con el turno encendido. */
  protected versusHud(turn: Side, value: (side: Side) => string): HudItem[] {
    const { names } = this.api.versus!;
    return ([1, 2] as const).map((side) => ({ label: names[side], value: value(side), hot: side === turn && !this.over }));
  }

  live(): number | null {
    return this.score;
  }

  hud(): HudItem[] {
    return this.scoreHud();
  }

  /** Puntos y marca a batir. */
  protected scoreHud(label = 'Puntos', format: (value: number) => string = String): HudItem[] {
    const { target, best } = this.api;
    const goal = target ?? best;
    return [
      { label, value: format(this.score), hot: goal !== null && this.score > goal },
      ...(goal === null ? [] : [{ label: target === null ? 'Récord' : 'Reto', value: format(goal) }]),
    ];
  }
}
