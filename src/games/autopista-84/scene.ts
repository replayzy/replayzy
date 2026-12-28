import { BaseScene, clamp, damp, poly, rivalFace } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Dust, label, meter, Notes } from '@/game-kit/studio';
import { Ride } from '@/game-kit/studio/car';
import { PLAYERS } from './cars';
import { Drive, PLACES, SEG, STAGE, STAGES } from './drive';
import type { DriveEvent } from './drive';
import { Highway, roadside } from './models';

const BONE = '#f0ece2';
const YELLOW = '#f0b429';
const RED = '#e8543c';
const TYPE = { family: "'Barlow Condensed'", weight: 600 };
const BOLD = { family: "'Barlow Condensed'", weight: 700 };
/** Pinturas de catálogo de la época. */
const PAINTS = ['#8c1f1a', '#2b4a6b', '#3f4f3c', '#d6cfbf', '#8a8d8f', '#6b4a30'] as const;
const VANS = ['#d9d4c8', '#7a8a92', '#a8783c'] as const;
const LORRIES = ['#e2ded4', '#c9b48c', '#5f7486'] as const;
/** Sombra de contacto de cada coche: ancho y largo. */
const SHADES = { sedan: [2.5, 5.4], taxi: [2.5, 5.4], police: [2.5, 5.4], van: [2.7, 5.9], truck: [3.4, 12.4], ramp: [3.2, 10.4] } as const;

/** Paisaje, tráfico y peajes que se ven desde el coche. */
function paintRoad(world: Highway, drive: Drive, time: number, turn: number, since: number) {
  const { bits } = world;
  const { route, stage } = drive;
  const to = route.at(-1)!;
  const from = route.at(-2) ?? to;
  const mix = stage === 1 ? 1 : clamp(since / 1.6, 0, 1);
  world.mood(from, to, mix, turn, time);
  world.shape(drive, from, to, mix, time);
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
      continue;
    }
    for (const x of [-12.2, 0, 12.2]) {
      const p = world.at(ahead, x);
      bits.booth.put(p.x, p.y, p.z, { ry: p.ry });
    }
    for (const side of [-1, 1]) {
      const p = world.at(ahead, side * 6.1);
      bits.gate.put(p.x, p.y, p.z, { ry: p.ry, color: side < 0 ? '#2f7a4a' : '#b3372a' });
    }
  }
  for (const car of drive.cars) {
    const ahead = car.z - drive.z;
    if (ahead < -17 || ahead > 370) continue;
    const p = world.at(ahead, car.x);
    const lean = clamp((car.to - car.x) * 0.06, -0.15, 0.15);
    const color = car.kind === 'police' ? '#dfe1e0' : car.kind === 'taxi' ? '#d9a21c' : car.kind === 'truck' ? LORRIES[car.color % 3]! : car.kind === 'van' ? VANS[car.color % 3]! : PAINTS[car.color]!;
    world.cars[car.kind].put(p.x, p.y, p.z, { ry: p.ry - lean, color });
    const [sx, sz] = SHADES[car.kind];
    bits.shade.put(p.x, p.y + 0.015, p.z, { sx, sz, ry: p.ry - lean });
    if (car.kind === 'police') {
      const left = Math.sin(time * 14) > 0;
      bits.beacon.put(p.x + (left ? -0.3 : 0.3), p.y + 1.53, p.z + 0.3, { ry: p.ry, color: left ? '#3f7cff' : '#ff3a2a' });
    }
  }
  for (const item of drive.loot) {
    const ahead = item.z - drive.z;
    if (ahead < -8 || ahead > 230) continue;
    const p = world.at(ahead, item.x);
    bits[item.kind === 'tape' ? 'tape' : 'can'].put(p.x, p.y + 0.85, p.z, { ry: p.ry + (item.kind === 'tape' ? Math.sin(time * 1.4 + item.z * 0.06) * 0.35 : time * 1.2) });
  }
}

/** De peaje en peaje: esquiva, roza, suelta el nitro y elige camino. */
export class Autopista84Scene extends BaseScene {
  readonly world = new Highway();
  private readonly drive: Drive;
  private readonly car;
  private readonly dust: Dust;
  private readonly embers: Dust;
  private readonly notes = new Notes();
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
    this.car = new Ride(PLAYERS[api.skin] ?? PLAYERS.rayas!);
    this.dust = new Dust(this.world.scene, 320, -0.4, 1.6);
    this.embers = new Dust(this.world.scene, 160, 9, 0.6, true);
    this.world.scene.add(this.car.group);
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
    // Agua que levantan las ruedas.
    if (this.world.rainfall > 0.2 && drive.y === 0 && drive.speed > 22 && Math.floor(this.time * 50) !== Math.floor((this.time - dt) * 50)) this.puff(1, this.world.night > 0.5 ? '#6f7885' : '#c9d2d9', 0.13 * this.world.rainfall);
    const off = Math.abs(drive.x) > drive.width(drive.z) + 0.4 && drive.y === 0;
    const tick = Math.floor(this.time * 40) !== Math.floor((this.time - dt) * 40);
    if (off && drive.speed > 12) {
      if (tick) this.puff(2, drive.place === 4 ? '#e8eef4' : '#a68c68', 0.42);
      if (Math.floor(this.time * 20) !== Math.floor((this.time - dt) * 20)) this.shake.add(1.1);
    } else if (tick && drive.y === 0 && drive.speed > 30 && (drive.brake || Math.abs(drive.slide) > 0.93)) this.puff(1, '#c9c9c8', 0.2);
  }

  /** Polvo o humo de las ruedas de atrás, que se queda en la carretera. */
  private puff(count: number, color: string, alpha: number) {
    for (const side of [-0.75, 0.75]) this.dust.burst(this.drive.x + side, this.drive.y + 0.2, 1.7, { count, color, speed: 1, size: 0.7, grow: 2.6, life: 0.7, up: 1, alpha, spread: 0.3, drift: [0, 0, this.drive.speed * 0.35] });
  }
  private sparkle(count: number, x: number, z: number) {
    this.embers.burst(x, this.drive.y + 0.5, z, { count, color: ['#ffd08a', '#ff8a3c'], speed: 6, size: 0.11, grow: 0, life: 0.5, up: 3, alpha: 1, drift: [0, 0, 6] });
  }

  private react(event: DriveEvent) {
    const { drive } = this;
    switch (event.type) {
      case 'pass':
        this.api.play('catch', event.close ? 1.1 + Math.min(6, drive.combo) * 0.07 : 0.8);
        if (event.close) this.notes.say(drive.combo > 1 ? `Rozando ×${Math.min(6, drive.combo + 1)}   +${event.points}` : `Rozando   +${event.points}`, drive.combo > 2 ? YELLOW : BONE);
        break;
      case 'bump':
        this.api.play('hit', event.hard ? 0.8 : 1.3);
        this.shake.add(event.hard ? 13 : 6);
        this.sparkle(event.hard ? 46 : 20, drive.x, event.hard ? -2.1 : 0);
        this.puff(event.hard ? 7 : 2, '#bdbbb8', 0.4);
        if (event.hard) this.spin = 1;
        break;
      case 'tape':
        this.api.play('coin', 1 + (drive.tapes % 5) * 0.05);
        break;
      case 'can':
        this.api.play('boost', 1.2);
        this.notes.say('Media bombona', BONE);
        break;
      case 'nitro':
        this.api.play('boost', 0.7);
        this.shake.add(4);
        this.puff(5, '#d5d8da', 0.35);
        break;
      case 'jump':
        this.api.play('jump', 0.8);
        this.notes.say('Salto', BONE);
        break;
      case 'land':
        this.api.play('lap', 0.7);
        this.shake.add(8);
        this.puff(6, '#c4c2be', 0.42);
        this.sparkle(16, drive.x, 1.6);
        this.notes.say(`Buen aterrizaje   +${event.points}`, YELLOW);
        break;
      case 'police':
        this.api.play('win', 1.6);
        this.notes.say('Policía detrás: no dejes que te cierre', RED, 2.4);
        break;
      case 'toll':
        this.since = 0;
        this.api.play('lap');
        this.card = { text: PLACES[event.place]!.name, sub: `Etapa ${drive.stage} de ${STAGES}   +${Math.round(event.extra)} s`, time: 3 };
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
    this.end(goal ? `Has llegado a ${PLACES[route.at(-1)!]!.end}` : 'Se acabó el tiempo', {
      delay: goal ? 2.2 : 1.6, outcome: goal ? 'won' : 'finished', score: drive.score, coins: drive.tapes + (stage - 1) * 5 + (goal ? 40 : 0),
      counts: { ...counts, tapes: drive.tapes, goals: Number(goal), neon: Number(route.includes(5)), clean: Number(goal && counts.bumps <= 3) },
      detail: goal ? `Te sobraron segundos: +${bonus} puntos. Hay más caminos por probar.` : stage === 1 ? 'Métete en las curvas por dentro y guarda el nitro para las rectas.' : 'Pasar rozando a los coches llena el nitro.',
      stats: [{ label: 'Peajes', value: `${counts.tolls}/${STAGES}` }, { label: 'Rozando', value: String(counts.close) }, { label: 'Cintas', value: String(drive.tapes) }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    const { drive } = this;
    this.dust.update(dt);
    this.embers.update(dt);
    this.notes.update(dt);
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
    const { group } = this.car;
    group.position.set(own.x, own.y + drive.y + Math.sin(time * 47) * 0.004 * Math.min(1, drive.speed / 30), own.z);
    group.rotation.set(drive.y > 0 ? clamp(drive.vy * 0.03, -0.2, 0.25) : drive.boost > 0 ? 0.022 : this.brakeHeld ? -0.022 : 0, own.ry - drive.slide * 0.13 + Math.sin(this.spin * 9) * this.spin * 0.4, drive.slide * 0.028, 'YXZ');
    this.car.pose(drive.z, drive.slide, this.brakeHeld || this.over, world.night);
    world.headlights(own.x, own.y, -own.ry);
    world.bits.shade.put(own.x, own.y + 0.016, own.z, { sx: 2.6, sz: 5.4, ry: group.rotation.y });
    if (drive.boost > 0) for (const side of [-0.5, 0.5]) world.bits.flame.put(own.x + side, own.y + drive.y + 0.28, own.z + 2.25, { s: 1, sz: 0.8 + Math.sin(time * 70 + side) * 0.3, ry: own.ry });
    this.dust.render();
    this.embers.render();
    const jolt = this.shake.offset();
    const tall = view.height > view.width;
    world.light(own.x, 0, -8);
    const look = world.at(tall ? 17 : 20, this.eye.x * 0.75);
    world.aim(view, (tall ? 46 : 50) + this.eye.fast * 11, [this.eye.x + jolt.x * 0.03, (tall ? 4 : 2.75) + this.eye.y * 0.7 + jolt.y * 0.03, tall ? 10 : 7.6], [look.x * 0.75 + this.eye.x * 0.25, look.y * 0.8 + 1.15 + this.eye.y * 0.4, look.z]);
    world.weather(drive.z, drive.speed, time);
    world.flush();
    for (const rival of this.api.rivals()) {
      const ahead = (rival.pos[0] ?? 0) - drive.z;
      if (ahead < -8 || ahead > 300) continue;
      const p = world.at(ahead, rival.pos[1] ?? 0);
      const spot = world.project(view, p.x, p.y + 2.2, p.z);
      if (spot.ahead) rivalFace(ctx, rival, spot.x, spot.y, 17);
    }
    this.overlay(ctx, view);
  }

  private overlay(ctx: CanvasRenderingContext2D, view: View) {
    const { drive } = this;
    const { width, height } = view;
    const tall = height > width;
    const middle = width / 2;
    ctx.save();
    ctx.shadowColor = 'rgb(0 0 0 / .6)';
    ctx.shadowBlur = 8;
    // Viaje: cinco tramos y por dónde vas.
    const w = Math.min(220, width * 0.4);
    const y0 = view.top + (tall ? 14 : 4) + (this.api.party ? 34 : 0);
    for (let i = 0; i < STAGES; i++) meter(ctx, middle - w / 2 + (i * w) / STAGES, y0, w / STAGES - 4, 3, drive.z / STAGE - i, BONE, 'rgb(255 255 255 / .3)');
    // Nitro
    const nw = Math.min(230, width * 0.5);
    const [nx, ny] = [tall ? 18 : middle - nw / 2, height - Math.max(22, view.bottom * 0.35)];
    const ready = drive.nitro >= 0.33;
    const hot = drive.boost > 0;
    label(ctx, 'Nitro', nx, ny - 13, 16, hot || ready ? YELLOW : BONE, TYPE, 'left');
    if (hot || ready) label(ctx, hot ? 'En marcha' : 'Listo', nx + nw, ny - 13, 16, YELLOW, TYPE, 'right');
    meter(ctx, nx, ny, nw, 4, hot ? drive.boost / 4 : drive.nitro, hot || ready ? YELLOW : BONE, 'rgb(255 255 255 / .24)', hot ? undefined : 0.33);
    ctx.restore();
    this.fork(ctx, view);
    this.notes.render(ctx, middle, height * 0.36, 27, TYPE);
    if (this.card.time <= 0) return;
    ctx.save();
    ctx.globalAlpha = clamp(Math.min(this.card.time, 3 - this.card.time) * 4, 0, 1);
    ctx.shadowColor = 'rgb(0 0 0 / .7)';
    ctx.shadowBlur = 18;
    const size = Math.min(66, width / 7);
    const y = height * (tall ? 0.2 : 0.21);
    label(ctx, this.card.text, middle, y, size, BONE, BOLD);
    label(ctx, this.card.sub, middle, y + size * 0.72, 20, YELLOW, TYPE);
    ctx.restore();
  }

  /** Los dos carteles azules antes del peaje. */
  private fork(ctx: CanvasRenderingContext2D, view: View) {
    const { drive } = this;
    const left = drive.stage * STAGE - drive.z;
    if (left > 330 || left < 12 || drive.stage >= STAGES || this.over) return;
    const w = Math.min(220, view.width / 2 - 12);
    const h = 78;
    const y = view.height * 0.15;
    ctx.save();
    ctx.globalAlpha = clamp((330 - left) / 40, 0, 1);
    drive.choices.forEach((place, i) => {
      const chosen = drive.x > 0 === (i === 1);
      const x = view.width / 2 + (i ? 4 : -4 - w);
      ctx.fillStyle = chosen ? '#1d4f91' : '#23384f';
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 5);
      ctx.fill();
      ctx.strokeStyle = chosen ? '#ffffff' : 'rgb(255 255 255 / .45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x + 4, y + 4, w - 8, h - 8, 3);
      ctx.stroke();
      const ink = chosen ? '#ffffff' : 'rgb(255 255 255 / .6)';
      const dir = i ? 1 : -1;
      const ax = i ? x + w - 26 : x + 26;
      poly(ctx, [[ax + dir * 9, y + h / 2], [ax - dir * 3, y + h / 2 - 11], [ax - dir * 3, y + h / 2 + 11]], ink);
      const tx = i ? x + 16 : x + w - 16;
      const align = i ? 'left' : 'right';
      label(ctx, PLACES[place]!.name, tx, y + 29, Math.min(27, w * 0.135), ink, BOLD, align);
      label(ctx, i ? 'Difícil   +600' : 'Tranquilo   +300', tx, y + 54, 17, ink, TYPE, align);
    });
    ctx.restore();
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
    this.car = new Ride(PLAYERS[api.skin] ?? PLAYERS.rayas!);
    this.world.scene.add(this.car.group);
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
    this.car.group.position.set(own.x, own.y, own.z);
    this.car.group.rotation.set(0, own.ry, 0);
    this.car.pose(drive.z, 0, false, world.night);
    world.headlights(own.x, own.y, -own.ry);
    world.bits.shade.put(own.x, own.y + 0.016, own.z, { sx: 2.6, sz: 5.4, ry: own.ry });
    world.light(0, 0, 0);
    // Se ve de tres cuartos, desde atrás.
    if (view.width > view.height) world.aim(view, 36, [-5.4, 1.45, 7.2], [-1.75, 0.95, 0]);
    else world.aim(view, 38, [-4.2, 2.6, 6.8], [0, -0.35, 0]);
    world.weather(drive.z, 22, time);
    world.flush();
  }
}
