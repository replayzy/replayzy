import { BaseScene, clamp, damp, rivalFace, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { Cat } from './cat';
import { City, QUARTER } from './city';
import { Course, HEIGHT, LANE, speedAt } from './course';
import type { Block, PowerKind } from './course';

const GRAVITY = 30;
const JUMP = 10.6;
const SLIDE = 0.62;
const FLIGHT = 6.4;
const SWIPE = 26;
const POWERS: Record<PowerKind, { name: string; color: string }> = {
  magnet: { name: 'Imán', color: '#ff3b5c' }, wings: { name: 'Alas', color: '#58b9ff' }, double: { name: 'Doble', color: '#a259ff' }, spring: { name: 'Muelles', color: '#2ee6a8' },
};
const BASE_TIME: Record<PowerKind, number> = { magnet: 7, wings: 5, double: 9, spring: 8 };
const LESSONS = [[14, 29, '← →  Cambia de carril'], [34, 45, '↑  Salta'], [50, 60, '↓  Agáchate']] as const;

/** Carrera en 3D por los tejados: tres carriles, saltar, agacharse y subirse a las casetas. */
export class GatoDeAzoteaScene extends BaseScene {
  readonly world = new City();
  private readonly course: Course;
  private readonly cat: Cat;
  private readonly sparks: Sparks;
  private d = 0;
  private x = 0;
  private y = 0;
  private vy = 0;
  private lane = 0;
  private from = 0;
  private grounded = true;
  private slide = 0;
  private want = 0;
  private stumble = 0;
  private safe = 0;
  private lives: number;
  private run = 0;
  private spin = 0;
  private coins = 0;
  private jumps = 0;
  private slides = 0;
  private taken = 0;
  private roofs = 0;
  private quarter = 0;
  private readonly powers: Record<PowerKind, number> = { magnet: 0, wings: 0, double: 0, spring: 0 };
  private swipe: { x: number; y: number } | null = null;
  private eye = { x: 0, y: 4.4 };

  constructor(api: SceneApi) {
    super(api);
    this.course = new Course(this.rng);
    this.course.grow(160);
    this.cat = new Cat(api.skin);
    this.sparks = new Sparks(this.world.scene);
    this.world.scene.add(this.cat.group);
    this.lives = api.upgrade('lives');
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type === 'down') this.swipe = { x, y };
    else if (type === 'up' || type === 'cancel') this.swipe = null;
    else if (this.swipe) {
      const [dx, dy] = [x - this.swipe.x, y - this.swipe.y];
      if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE) return;
      // Se puede encadenar otro gesto sin levantar el dedo.
      this.swipe = { x, y };
      this.move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
    }
  }

  protected action(action: string, down: boolean) {
    if (down) this.move(action);
  }

  private move(action: string) {
    if (action === 'left' || action === 'right') {
      const next = clamp(this.lane + (action === 'left' ? -1 : 1), -1, 1);
      if (next === this.lane) return;
      this.from = this.lane;
      this.lane = next;
      this.api.play('tap', 0.8);
    } else if (action === 'up') this.want = 0.16;
    else if (action === 'down' && this.powers.wings <= 0) {
      if (!this.grounded) this.vy = -20;
      this.slide = SLIDE;
      this.slides += 1;
      this.api.play('tap', 0.55);
    }
  }

  protected step(dt: number) {
    const speed = speedAt(this.d) * (1 - this.stumble * 0.3) * (this.powers.wings > 0 ? 1.35 : 1);
    this.d += speed * dt;
    this.score += speed * dt * (this.powers.double > 0 ? 2 : 1);
    this.run += dt * (8 + speed * 0.42);
    this.stumble = Math.max(0, this.stumble - dt * 0.3);
    this.safe = Math.max(0, this.safe - dt);
    this.want -= dt;
    this.slide = Math.max(0, this.slide - dt);
    this.x = damp(this.x, this.lane * LANE, 15, dt);
    this.updatePowers(dt);

    const floor = this.course.floor(this.x, this.d);
    if (this.powers.wings > 0) {
      this.y = damp(this.y, FLIGHT, 4, dt);
      this.vy = 0;
      this.grounded = false;
    } else this.fall(dt, floor);
    this.bump(dt);
    this.collect(dt);
    this.course.grow(this.d + 160);
    this.course.forget(this.d - 14);

    const quarter = Math.floor(this.d / QUARTER);
    if (quarter > this.quarter) {
      this.quarter = quarter;
      this.api.play('lap');
      this.say(['¡Atardecer!', '¡De noche!', '¡Nieve!', '¡Mediodía!'][quarter % 4]!, '#fff3c4');
    }
  }

  private fall(dt: number, floor: number | null) {
    if (this.want > 0 && this.grounded) {
      this.want = 0;
      this.vy = JUMP * (this.powers.spring > 0 ? 1.4 : 1);
      this.grounded = false;
      this.slide = 0;
      this.jumps += 1;
      this.spin = this.powers.spring > 0 ? Math.PI * 2 : 0;
      this.api.play('jump');
    }
    const before = this.y;
    this.vy -= GRAVITY * dt;
    this.y += this.vy * dt;
    if (floor !== null && this.vy <= 0 && this.y <= floor && before >= floor - 0.75) {
      if (!this.grounded && this.vy < -7) {
        this.sparks.burst(this.x, floor, -this.d, { count: 5, color: '#fff3dc', speed: 3, size: 0.16, up: 1.5 });
        this.api.play('tap', 0.45);
      }
      this.y = floor;
      this.vy = 0;
      if (!this.grounded && this.course.roofs.some((roof) => this.d - roof.d < 6 && this.d > roof.d && roof.d > 0)) this.roofs += 1;
      this.grounded = true;
    } else if (this.y > (floor ?? -99) + 0.05) this.grounded = false;
    if (this.y < -2.2) {
      if (this.rescue()) {
        this.y = 0.2;
        this.vy = JUMP * 1.25;
      } else if (this.y < -7) this.finish('Cayó en un toldo, de pie');
    }
  }

  private updatePowers(dt: number) {
    for (const kind of Object.keys(this.powers) as PowerKind[]) {
      const before = this.powers[kind];
      this.powers[kind] = Math.max(0, before - dt);
      if (kind === 'wings' && before > 0 && this.powers.wings === 0) this.safe = Math.max(this.safe, 1.6);
    }
  }

  private bump(dt: number) {
    for (const block of this.course.blocks) {
      if (block.kind === 'robot' && block.d - this.d < 48 && block.d > this.d - 6) block.d -= dt * 5;
      if (block.hit || this.powers.wings > 0) continue;
      const near = this.d + 0.45 > block.d && this.d - 0.35 < block.d + block.len;
      if (!near || Math.abs(block.lane * LANE - this.x) > LANE * 0.62) continue;
      if (this.clears(block)) continue;
      if (this.safe > 0) {
        this.smash(block);
        continue;
      }
      // De lado se rebota al carril de antes; de frente se acabó.
      const side = this.d - block.d > 0.9 && this.lane === block.lane && this.from !== block.lane;
      if (side && this.stumble < 0.35) {
        [this.lane, this.from] = [this.from, this.lane];
        this.stumble = 1;
        this.shake.add(8);
        this.api.play('hit', 1.2);
        this.say('¡Cuidado!', '#ffd23f');
        return;
      }
      if (this.rescue()) this.smash(block);
      else {
        this.sparks.burst(this.x, this.y + 0.8, -this.d - 0.5, { count: 26, color: ['#ffffff', '#ffd23f', '#ff5d73'], speed: 7, size: 0.28, life: 0.9 });
        this.shake.add(18);
        this.finish(side ? 'Dos tropiezos seguidos' : { chimney: 'Chimenea a la vista', washing: 'Envuelto en la colada', tank: 'Agua va', shed: 'Eso era una pared', robot: 'Atropello doméstico' }[block.kind]);
      }
      return;
    }
  }

  private clears(block: Block): boolean {
    if (block.kind === 'washing') return this.slide > 0 && this.y < 0.5 ? true : this.y > HEIGHT.washing;
    if (block.kind === 'shed') return this.y > HEIGHT.shed - 0.6 || (block.ramp > 0 && this.d < block.d + block.ramp + 0.3 && this.y > ((this.d - block.d) / block.ramp) * HEIGHT.shed - 0.8);
    return this.y > HEIGHT[block.kind] - 0.18;
  }

  private smash(block: Block) {
    if (block.kind === 'shed') return;
    block.hit = true;
    this.course.blocks = this.course.blocks.filter((item) => item !== block);
    this.sparks.burst(block.lane * LANE, 1, -block.d, { count: 16, color: ['#b5533c', '#f0a35e', '#ffffff'], speed: 6, size: 0.35, life: 0.8 });
    this.api.play('hit', 0.8);
  }

  /** Gasta una vida extra, si queda. */
  private rescue(): boolean {
    if (this.lives <= 0) return false;
    this.lives -= 1;
    this.safe = 2.4;
    this.shake.add(12);
    this.api.play('boost');
    this.say(this.lives ? `¡Salvado! Quedan ${this.lives}` : '¡Salvado por los pelos!', '#ffffff');
    return true;
  }

  private collect(dt: number) {
    const reach = this.powers.magnet > 0;
    for (const fish of this.course.fish) {
      if (fish.taken || fish.d > this.d + 11) continue;
      if (reach && fish.d < this.d + 10) {
        fish.lane = damp(fish.lane, this.x / LANE, 11, dt);
        fish.y = damp(fish.y, this.y + 0.8, 9, dt);
        fish.d = damp(fish.d + speedAt(this.d) * dt, this.d + 0.3, 9, dt);
      }
      if (Math.abs(fish.d - this.d) > 0.9 || Math.abs(fish.lane * LANE - this.x) > 1 || Math.abs(fish.y - this.y - 0.7) > 1.15) continue;
      fish.taken = true;
      this.coins += this.powers.double > 0 ? 2 : 1;
      this.api.play('coin', 0.9 + (this.coins % 8) * 0.06);
      this.sparks.burst(this.x, fish.y, -fish.d, { count: 3, color: '#ffe680', speed: 2.5, size: 0.14, life: 0.35 });
    }
    for (const power of this.course.powers) {
      if (power.taken || Math.abs(power.d - this.d) > 1.1 || Math.abs(power.lane * LANE - this.x) > 1.2 || this.y > 2.4) continue;
      power.taken = true;
      this.taken += 1;
      const { name, color } = POWERS[power.kind];
      this.powers[power.kind] = BASE_TIME[power.kind] * (1 + this.api.upgrade(power.kind) * 0.3);
      if (power.kind === 'wings') this.course.sky(this.d, this.powers.wings * speedAt(this.d) * 1.3);
      this.api.play('boost', 1.2);
      this.say(`¡${name}!`, color);
      this.sparks.burst(this.x, this.y + 1, -this.d, { count: 20, color: [color, '#ffffff'], speed: 5, size: 0.22 });
    }
  }

  private say(message: string, color: string) {
    const { width, height } = this.api.view;
    this.popups.add(width / 2, height * 0.3, message, color, 38);
  }

  private finish(title: string) {
    this.api.play('hit');
    const meters = Math.floor(this.d);
    this.end(title, {
      delay: 1.1, score: Math.floor(this.score), coins: this.coins,
      counts: { fish: this.coins, meters, jumps: this.jumps, slides: this.slides, powers: this.taken, roofs: this.roofs, runs: 1, score: Math.floor(this.score) },
      stats: [{ label: 'Distancia', value: `${meters} m` }, { label: 'Tejados', value: String(this.roofs) }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    this.spin = Math.max(0, this.spin - dt * 9);
    this.eye.x = damp(this.eye.x, this.x * 0.72, 9, dt);
    this.eye.y = damp(this.eye.y, 4.3 + Math.max(0, this.y) * 0.72, 5, dt);
    if (this.over && this.y > -30 && this.course.floor(this.x, this.d) === null) this.y -= dt * 14;
  }

  override live() {
    return Math.floor(this.score);
  }

  ghost() {
    return [Math.round(this.d * 10) / 10, Math.round(this.x * 10) / 10, Math.round(this.y * 10) / 10];
  }

  override hud() {
    const score = Math.floor(this.score);
    const goal = this.api.target ?? this.api.best;
    return [
      { label: 'Puntos', value: String(score), hot: goal !== null && score > goal },
      { label: 'Sardinas', value: String(this.coins) },
      ...(this.lives > 0 ? [{ label: 'Vidas', value: String(this.lives) }] : []),
      ...(goal === null ? [] : [{ label: this.api.target === null ? 'Récord' : 'Reto', value: String(goal) }]),
    ];
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, cat, d, time } = this;
    const z = -d;
    const blink = this.safe > 0 && this.powers.wings <= 0 && Math.sin(time * 30) > 0.4;
    cat.group.visible = !blink || this.over;
    cat.group.position.set(this.x, this.y, z);
    cat.group.rotation.set(this.over ? -0.6 : -this.spin, 0, this.over ? 0.8 : 0);
    cat.pose({ run: this.over ? 0 : this.run, air: this.grounded || this.over ? 0 : 1, slide: this.slide, lean: clamp((this.lane * LANE - this.x) / LANE, -1, 1), time });
    world.show(this.course, d, time);
    if (this.powers.wings > 0) world.wear('wings', this.x, this.y + 1.1, z + 0.1, time);
    if (this.powers.magnet > 0) world.wear('magnet', this.x, this.y + 2.1, z, time);
    world.flush();
    this.sparks.render();
    const jolt = this.shake.offset();
    world.light(this.x, 0, z - 8);
    world.aim(view, 56, [this.eye.x + jolt.x * 0.02, this.eye.y + jolt.y * 0.02, z + 6.6], [this.x * 0.82, 1.5 + Math.max(0, this.y) * 0.6, z - 7]);

    for (const rival of this.api.rivals()) {
      const [rd = 0, rx = 0, ry = 0] = rival.pos;
      const at = world.project(view, rx, ry + 1.6, -rd);
      if (at.ahead && rd > d - 5 && rd < d + 70) rivalFace(ctx, rival, at.x, at.y, clamp(120 / (rd - d + 7), 7, 17));
    }
    this.popups.render(ctx);
    let top = view.top + 12;
    for (const [kind, { name, color }] of Object.entries(POWERS) as [PowerKind, { name: string; color: string }][]) {
      const left = this.powers[kind];
      if (left <= 0) continue;
      const full = BASE_TIME[kind] * (1 + this.api.upgrade(kind) * 0.3);
      roundRect(ctx, 14, top, 128, 28, 14, 'rgba(20,12,36,.72)');
      roundRect(ctx, 17, top + 3, Math.max(22, 122 * (left / full)), 22, 11, color);
      text(ctx, name, 78, top + 15, 16, '#ffffff');
      top += 34;
    }
    if (this.api.best === null) for (const [from, to, message] of LESSONS) if (d > from && d < to) {
      const w = message.length * 15 + 40;
      roundRect(ctx, view.width / 2 - w / 2, view.height * 0.2, w, 54, 27, 'rgba(20,12,36,.82)');
      text(ctx, message, view.width / 2, view.height * 0.2 + 28, 26, '#ffffff');
    }
  }
}

/** Detrás del menú: el gato sentado al borde del tejado, mirando a quien juega. */
export class CatShowcase extends BaseScene {
  readonly world = new City();
  private readonly cat: Cat;
  private readonly course: Course;

  constructor(api: SceneApi) {
    super(api);
    this.course = new Course(this.rng);
    this.course.grow(150);
    this.course.blocks = this.course.blocks.filter((block) => block.d > 24);
    this.cat = new Cat(api.skin);
    this.world.scene.add(this.cat.group);
  }

  protected step() {}

  protected draw(_: CanvasRenderingContext2D, view: View) {
    const wide = view.width > view.height;
    this.cat.group.position.set(0, 0, -8);
    this.cat.group.rotation.y = Math.PI + 0.35 + Math.sin(this.time * 0.4) * 0.35;
    this.cat.pose({ run: 0, air: 0, slide: 0, lean: 0, sit: true, time: this.time });
    this.world.show(this.course, 8, this.time);
    this.world.flush();
    this.world.light(0, 0, -10);
    // En apaisado el menú va a la izquierda: el gato, a la derecha.
    if (wide) this.world.aim(view, 40, [-1.4, 1.7, -2.8], [-1.75, 1.05, -8]);
    else this.world.aim(view, 40, [0.4, 1.9, -1.9], [0, -0.05, -8]);
  }
}
