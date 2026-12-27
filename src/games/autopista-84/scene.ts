import { BaseScene, clamp, damp, poly, rivalFace, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { model, Sparks } from '@/game-kit/three';
import { Drive, PLACES, SEG, STAGE, STAGES } from './drive';
import type { DriveEvent } from './drive';
import { Highway, MOODS, playerCar, roadside } from './models';

const BLACK = '#17131c';
const CREAM = '#f7ead2';
const YELLOW = '#f9c632';
const PAINTS = ['#e8413c', '#2c7fb8', '#3fa66b', '#f7ead2', '#f58a2c', '#8a5fd0'] as const;
const STRIPES = ['#e8413c', '#f58a2c', '#f9c632', '#3fa66b', '#2c7fb8'] as const;

/** Paisaje, tráfico y peajes que se ven desde el coche. */
function paintRoad(world: Highway, drive: Drive, time: number, turn: number, since: number) {
  const { bits } = world;
  const { route, stage } = drive;
  const to = route.at(-1)!;
  const from = route.at(-2) ?? to;
  const mix = stage === 1 ? 1 : clamp(since / 1.6, 0, 1);
  world.blend(MOODS[from]!, MOODS[to]!, mix);
  world.shape(drive, from, to, mix);
  world.horizon(turn, from, to, mix, time);
  const base = Math.floor(drive.z / SEG);
  for (let n = Math.max(0, base - 3); n < base + 76; n++) {
    const z = n * SEG;
    const its = Math.floor(z / STAGE);
    // Más allá del peaje aún no se sabe qué viene.
    if (its >= route.length) break;
    const at = z % STAGE;
    if (its > 0 && at < 30) continue;
    const grow = its === stage - 1 && stage > 1 ? clamp((since - (z - drive.z) / 260) * 2.4, 0, 1) : 1;
    if (grow > 0) roadside(world, route[its]!, n, z - drive.z, drive.width(z), grow);
  }
  for (const k of [stage - 1, stage]) {
    const ahead = k * STAGE - drive.z;
    if (k === 0 || ahead < -18 || ahead > 380) continue;
    if (k === STAGES) {
      const p = world.at(ahead, 0);
      bits.flag.put(p.x, p.y, p.z, { ry: p.ry });
      for (const side of [-1, 1]) {
        const post = world.at(ahead, side * 11);
        bits.lamp.put(post.x, post.y, post.z, { sx: 0.01, s: 1.2 });
      }
      continue;
    }
    for (const x of [-11.4, 0, 11.4]) {
      const p = world.at(ahead, x);
      bits.booth.put(p.x, p.y, p.z, { ry: p.ry });
    }
    for (const side of [-1, 1]) {
      const p = world.at(ahead, side * 5.7);
      bits.gate.put(p.x, p.y, p.z, { ry: p.ry, color: side < 0 ? '#3fa66b' : '#e8413c' });
    }
  }
  for (const car of drive.cars) {
    const ahead = car.z - drive.z;
    if (ahead < -17 || ahead > 370) continue;
    const p = world.at(ahead, car.x);
    const lean = clamp((car.to - car.x) * 0.06, -0.15, 0.15);
    world.cars[car.kind].put(p.x, p.y + Math.abs(Math.sin(time * 11 + car.z * 0.1)) * 0.02, p.z, { ry: p.ry - lean, color: car.kind === 'police' || car.kind === 'taxi' || car.kind === 'ramp' ? '#ffffff' : car.kind === 'truck' ? ['#ffffff', '#ffe3c0', '#d8ecff'][car.color % 3]! : PAINTS[car.color]! });
    if (car.kind === 'police') bits.bulb.put(p.x + (Math.sin(time * 16) > 0 ? -0.32 : 0.32), p.y + 1.72, p.z + 0.2, { s: 0.75, color: Math.sin(time * 16) > 0 ? '#ff2020' : '#2060ff' });
  }
  for (const item of drive.loot) {
    const ahead = item.z - drive.z;
    if (ahead < -8 || ahead > 230) continue;
    const p = world.at(ahead, item.x);
    bits[item.kind === 'tape' ? 'tape' : 'can'].put(p.x, p.y + 1 + Math.sin(time * 4 + item.z) * 0.08, p.z, { ry: p.ry + Math.sin(time * 2.6 + item.z * 0.1) * 0.6, s: item.kind === 'tape' ? 0.9 : 1.2 });
  }
}

/** De peaje en peaje: esquiva, roza, suelta el nitro y elige camino. */
export class Autopista84Scene extends BaseScene {
  readonly world = new Highway();
  private readonly drive: Drive;
  private readonly car;
  private readonly sparks: Sparks;
  private aim: number | null = null;
  private turn = 0;
  private since = 9;
  private eye = { x: 0, fast: 0, y: 0 };
  private spin = 0;
  private card = { text: '', sub: '', time: 0 };
  private brakeHeld = false;

  constructor(api: SceneApi) {
    super(api);
    this.drive = new Drive(this.rng, { engine: api.upgrade('engine'), grip: api.upgrade('grip'), nitro: api.upgrade('nitro'), time: api.upgrade('time'), tapes: api.upgrade('tapes') });
    this.car = model(playerCar(api.skin));
    this.sparks = new Sparks(this.world.scene, { max: 240 });
    this.world.scene.add(this.car);
    this.card = { text: PLACES[0].name, sub: 'Etapa 1 de 5', time: 3 };
  }

  protected pointer({ type, x }: PointerInput) {
    if (type === 'down' || (type === 'move' && this.aim !== null)) this.aim = x / this.api.view.width - 0.5;
    else if (type !== 'move') this.aim = null;
  }
  protected action(action: string, down: boolean) {
    if (down && action === 'nitro' && !this.drive.fire()) this.api.play('tap', 0.5);
  }

  protected step(dt: number) {
    const { drive, api } = this;
    const keys = Number(api.isHeld('right')) - Number(api.isHeld('left'));
    drive.steer = keys || (this.aim === null ? 0 : clamp(this.aim * 3.4, -1, 1));
    drive.brake = this.brakeHeld = api.isHeld('brake');
    drive.step(dt);
    this.score = drive.score;
    this.turn += drive.segment(Math.floor(drive.z / SEG)).curve * drive.speed * dt;
    for (const event of drive.events) this.react(event);
    drive.events = [];
    const off = Math.abs(drive.x) > drive.width(drive.z) + 0.4 && drive.y === 0;
    if (off && drive.speed > 12 && Math.floor(this.time * 20) !== Math.floor((this.time - dt) * 20)) {
      this.shake.add(1.4);
      this.puff(2, ['#e0b070', '#f2d9a8'], 2.5, 0.28);
    }
  }

  private puff(count: number, color: readonly string[], speed: number, size: number) {
    this.sparks.burst(this.drive.x, this.drive.y + 0.3, 1.9, { count, color, speed, size, life: 0.5, up: speed * 0.6 });
  }
  private say(message: string, color: string, size: number, at = 0.32) {
    this.popups.add(this.api.view.width / 2, this.api.view.height * at, message, color, size);
  }

  private react(event: DriveEvent) {
    const { drive } = this;
    switch (event.type) {
      case 'pass':
        this.api.play('catch', event.close ? 1.1 + Math.min(6, drive.combo) * 0.07 : 0.8);
        if (event.close) this.say(drive.combo > 1 ? `¡Rozando ×${Math.min(6, drive.combo + 1)}! +${event.points}` : `¡Rozando! +${event.points}`, drive.combo > 2 ? YELLOW : CREAM, 26, 0.4);
        break;
      case 'bump':
        this.api.play('hit', event.hard ? 0.8 : 1.3);
        this.shake.add(event.hard ? 18 : 8);
        this.puff(event.hard ? 30 : 12, [YELLOW, '#ffffff', '#f58a2c'], 7, 0.2);
        if (event.hard) this.spin = 1;
        break;
      case 'tape':
        this.api.play('coin', 1 + (drive.tapes % 5) * 0.05);
        break;
      case 'can':
        this.api.play('boost', 1.2);
        this.say('¡Media bombona!', '#5fd8ff', 28);
        break;
      case 'nitro':
        this.api.play('boost', 0.7);
        this.shake.add(7);
        this.puff(24, ['#5fd8ff', '#ffffff'], 6, 0.2);
        break;
      case 'jump':
        this.api.play('jump', 0.8);
        this.say('¡A volar!', YELLOW, 38);
        break;
      case 'land':
        this.api.play('lap', 0.7);
        this.shake.add(9);
        this.puff(18, ['#ffffff', YELLOW], 5, 0.2);
        this.say(`¡Salto! +${event.points}`, YELLOW, 32);
        break;
      case 'police':
        this.api.play('win', 1.6);
        this.say('¡La policía! No la dejes pararte', '#8fb6ff', 26);
        break;
      case 'toll':
        this.since = 0;
        this.api.play('lap');
        this.card = { text: PLACES[event.place]!.name, sub: `Etapa ${drive.stage} de ${STAGES}   +${Math.round(event.extra)} s`, time: 3 };
        this.sparks.burst(drive.x, 1.5, -4, { count: 40, color: STRIPES, speed: 9, size: 0.26, life: 0.9, up: 7 });
        break;
      case 'goal':
      case 'late':
        this.finish(event.type === 'goal' ? event.bonus : 0);
    }
  }

  private finish(bonus: number) {
    const { drive } = this;
    const { counts, route, stage } = drive;
    const goal = drive.over === 'goal';
    this.api.play(goal ? 'win' : 'hit', goal ? 1 : 0.6);
    if (goal) for (let i = 0; i < 5; i++) this.sparks.burst(drive.x + (i - 2) * 3, 3, -8 - i * 2, { count: 34, color: STRIPES, speed: 9, size: 0.34, life: 1.6, up: 9 });
    this.end(goal ? `¡Has llegado a ${PLACES[route.at(-1)!]!.end}!` : 'Se acabó la cinta', {
      delay: goal ? 2.2 : 1.6, outcome: goal ? 'won' : 'finished', score: drive.score, coins: drive.tapes + (stage - 1) * 5 + (goal ? 40 : 0),
      counts: { ...counts, tapes: drive.tapes, goals: Number(goal), neon: Number(route.includes(5)), clean: Number(goal && counts.bumps <= 3) },
      detail: goal ? `Te sobraron segundos: +${bonus} puntos. Hay más caminos por probar.` : stage === 1 ? 'Métete en las curvas por dentro y guarda el nitro para las rectas.' : 'Pasar rozando a los coches llena el nitro.',
      stats: [{ label: 'Peajes', value: `${counts.tolls}/${STAGES}` }, { label: 'Rozando', value: String(counts.close) }, { label: 'Cintas', value: String(drive.tapes) }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    const { drive } = this;
    this.sparks.update(dt);
    this.since += dt;
    this.card.time -= dt;
    this.spin = Math.max(0, this.spin - dt * 1.5);
    if (this.over) {
      // Tras la meta sigue rodando; sin tiempo, se para.
      drive.speed = damp(drive.speed, drive.over === 'goal' ? 30 : 0, 1.4, dt);
      drive.z += drive.speed * dt;
      if (drive.over === 'goal') drive.x = damp(drive.x, 0, 1, dt);
    }
    this.eye.x = damp(this.eye.x, drive.x * 0.8, 7, dt);
    this.eye.y = damp(this.eye.y, drive.y, 5, dt);
    this.eye.fast = damp(this.eye.fast, drive.boost > 0 ? 1 : 0, 4, dt);
  }

  ghost() {
    return [Math.round(this.drive.z), Math.round(this.drive.x * 10) / 10];
  }
  override hud() {
    const { drive } = this;
    const goal = this.api.target ?? this.api.best;
    return [
      { label: 'Tiempo', value: drive.clock.toFixed(1).replace('.', ','), hot: drive.clock < 8 },
      { label: 'Puntos', value: String(this.score), hot: goal !== null && this.score > goal },
      { label: 'km/h', value: String(Math.round(drive.speed * 3.1)) },
    ];
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, drive, time } = this;
    world.begin();
    paintRoad(world, drive, time, this.turn, this.since);
    const own = world.at(0, drive.x);
    const shiver = Math.sin(time * 47) * 0.012 * Math.min(1, drive.speed / 30);
    this.car.position.set(own.x, own.y + drive.y + shiver, own.z);
    this.car.rotation.set(drive.y > 0 ? clamp(drive.vy * 0.03, -0.2, 0.25) : drive.boost > 0 ? 0.035 : this.brakeHeld ? -0.04 : 0, own.ry - drive.slide * 0.17 + Math.sin(this.spin * 9) * this.spin * 0.5, -drive.slide * 0.05, 'YXZ');
    if (drive.y > 0) world.bits.shadow.put(own.x, own.y + 0.05, own.z);
    if (drive.boost > 0) {
      for (const side of [-0.5, 0.5]) world.bits.flame.put(own.x + side, own.y + drive.y + 0.42, own.z + 2.2, { s: 1 + Math.sin(time * 60 + side) * 0.25, ry: own.ry });
      for (let i = 0; i < 26; i++) {
        const z = -((i * 17.3 - time * 160) % 90 + 90) % 90 + 4;
        world.bits.line.put(((i * 7.7) % 34) - 17, 0.6 + ((i * 3.1) % 9), z);
      }
    }
    world.flush();
    this.sparks.render();
    const jolt = this.shake.offset();
    const tall = view.height > view.width;
    world.light(own.x, 0, -8);
    const look = world.at(tall ? 17 : 20, this.eye.x * 0.75);
    world.aim(view, (tall ? 46 : 50) + this.eye.fast * 13, [this.eye.x + jolt.x * 0.03, (tall ? 5.1 : 4.1) + this.eye.y * 0.7 + jolt.y * 0.03, tall ? 11 : 9.2], [look.x * 0.75 + this.eye.x * 0.25, look.y * 0.8 + 1.5 + this.eye.y * 0.4, look.z]);
    for (const rival of this.api.rivals()) {
      const ahead = (rival.pos[0] ?? 0) - drive.z;
      if (ahead < -8 || ahead > 300) continue;
      const p = world.at(ahead, rival.pos[1] ?? 0);
      const spot = world.project(view, p.x, p.y + 2.2, p.z);
      if (spot.ahead) rivalFace(ctx, rival, spot.x, spot.y, 17);
    }
    this.overlay(ctx, view);
    this.popups.render(ctx);
  }

  private overlay(ctx: CanvasRenderingContext2D, view: View) {
    const { drive, time } = this;
    const { width, height } = view;
    const tall = height > width;
    // Mapa del viaje: en qué etapa vas.
    const w = Math.min(230, width * 0.42);
    const [mx, my] = [width / 2 - w / 2, view.top + (tall ? 16 : 6) + (this.api.party ? 34 : 0)];
    roundRect(ctx, mx - 8, my - 7, w + 16, 16, 8, 'rgba(23,19,28,.75)');
    for (let i = 0; i < STAGES; i++) {
      const done = clamp(drive.z / STAGE - i, 0, 1);
      roundRect(ctx, mx + (i * w) / STAGES + 1.5, my - 3, w / STAGES - 3, 8, 3, '#5a5068');
      if (done > 0) roundRect(ctx, mx + (i * w) / STAGES + 1.5, my - 3, Math.max(4, (w / STAGES - 3) * done), 8, 3, STRIPES[i]!);
    }
    // Nitro
    const [nw, ny] = [Math.min(210, width * 0.5), height - Math.max(26, view.bottom * 0.35)];
    const nx = tall ? 18 : width / 2 - nw / 2;
    const ready = drive.nitro >= 0.33;
    roundRect(ctx, nx - 5, ny - 14, nw + 10, 26, 7, ready && Math.sin(time * 9) > 0 ? '#5fd8ff' : BLACK);
    roundRect(ctx, nx, ny - 9, nw, 16, 3, '#3a3348');
    const fill = drive.boost > 0 ? drive.boost / 4 : drive.nitro;
    if (fill > 0.02) roundRect(ctx, nx, ny - 9, nw * clamp(fill, 0, 1), 16, 3, drive.boost > 0 ? '#ff8a3c' : '#28a8ff');
    text(ctx, ready ? '¡NITRO!' : 'NITRO', nx + nw / 2, ny, 13, CREAM);
    // Carteles del peaje
    const left = drive.stage * STAGE - drive.z;
    if (left < 330 && left > 12 && drive.stage < STAGES && !this.over) {
      const slide = clamp((330 - left) / 40, 0, 1);
      const cw = Math.min(210, width / 2 - 14);
      const y = height * 0.2 - (1 - slide) * 60;
      ctx.globalAlpha = slide;
      drive.choices.forEach((place, i) => {
        const chosen = drive.x > 0 === (i === 1);
        const cx = width / 2 + (i ? 1 : -1) * (cw / 2 + 5);
        roundRect(ctx, cx - cw / 2, y - 30, cw, 62, 8, chosen ? CREAM : BLACK);
        roundRect(ctx, cx - cw / 2 + 4, y - 26, cw - 8, 54, 5, i ? '#c9302c' : '#2f8a58');
        const dir = i ? 1 : -1;
        const ax = cx + dir * (cw / 2 - 22);
        poly(ctx, [[ax + dir * 11, y + 1], [ax - dir * 6, y - 13], [ax - dir * 6, y + 15]], CREAM);
        text(ctx, PLACES[place]!.name, cx - dir * 14, y - 5, Math.min(18, cw * 0.1), CREAM);
        text(ctx, i ? 'Difícil +600' : 'Tranquilo +300', cx - dir * 14, y + 16, 12, CREAM);
      });
      ctx.globalAlpha = 1;
    }
    if (this.card.time > 0) {
      const slide = clamp(Math.min(this.card.time, 3 - this.card.time) * 4, 0, 1);
      ctx.globalAlpha = slide;
      const y = height * 0.27;
      const size = Math.min(44, width / 11);
      STRIPES.forEach((color, i) => roundRect(ctx, width / 2 - (width * 0.32) * slide, y + size * 0.72 + i * 5, width * 0.64 * slide, 5, 0, color));
      text(ctx, this.card.text, width / 2 + 3, y + 3, size, BLACK);
      text(ctx, this.card.text, width / 2, y, size, CREAM);
      text(ctx, this.card.sub, width / 2, y - size * 0.95, 17, YELLOW);
      ctx.globalAlpha = 1;
    }
  }
}

/** Detrás del menú: el coche elegido rueda por la costa. */
export class GarageShowcase extends BaseScene {
  readonly world = new Highway();
  private readonly drive: Drive;
  private readonly car;

  constructor(api: SceneApi) {
    super(api);
    this.drive = new Drive(this.rng);
    this.car = model(playerCar(api.skin));
    this.world.scene.add(this.car);
  }

  protected step(dt: number) {
    this.drive.z = 60 + ((this.drive.z - 60 + dt * 22) % 900);
  }

  protected draw(_: CanvasRenderingContext2D, view: View) {
    const { world, drive, time } = this;
    drive.cars = [];
    drive.loot = [];
    world.begin();
    paintRoad(world, drive, time, 0, 9);
    const own = world.at(0, 0);
    this.car.position.set(own.x, own.y + Math.sin(time * 30) * 0.01, own.z);
    this.car.rotation.set(0, own.ry, 0);
    world.flush();
    world.light(0, 0, 0);
    // Se ve de tres cuartos, desde atrás.
    if (view.width > view.height) world.aim(view, 38, [-4.6, 2.1, 6.4], [-2.6, 1.15, 0]);
    else world.aim(view, 38, [-4.2, 2.6, 6.8], [0, -0.35, 0]);
  }
}
