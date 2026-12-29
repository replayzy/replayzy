import { BaseScene, clamp, damp, rivalFace } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Dust, label, meter, Notes } from '@/game-kit/studio';
import { MOODS, Mountain, snowAt } from './models';
import { linked } from './motion';
import { Skier } from './riders';
import { EDGE, LEAD, Run, ZONE } from './run';
import type { Power } from './run';

const TYPE = { family: "'Barlow Condensed'" };
const GATES = ['#b3261d', '#24508c'] as const;
const ZONES = ['El valle', 'El pueblo', 'El glaciar', 'Noche de auroras'] as const;
const POWERS: Record<Power, { name: string; color: string }> = {
  magnet: { name: 'Imán', color: '#c8503c' }, rocket: { name: 'Cohete', color: '#d8843c' }, helmet: { name: 'Casco', color: '#d8a43c' }, double: { name: 'Puntos dobles', color: '#d8a43c' },
};

/** Lo que se ve de la montaña desde `d`. */
function paintMountain(world: Mountain, run: Run, d: number, time: number) {
  const { bits } = world;
  const part = d / ZONE;
  const zone = Math.max(0, Math.floor(part));
  const mix = clamp((part - zone - 0.9) / 0.1, 0, 1);
  world.blend(MOODS[zone % 4]!, MOODS[(zone + 1) % 4]!, mix);
  const base = world.shape(d, zone, mix, time);
  const high = (at: number, x: number) => snowAt(at, x) - base;
  const slope = Math.atan2(snowAt(d + 1, 0) - snowAt(d - 1, 0), 2);
  for (const item of run.items) {
    const ahead = item.d - d;
    if (ahead > 122 || ahead < -14 || item.gone) continue;
    const y = high(item.d, item.x);
    const place = Math.floor(item.d / ZONE) % 4;
    if (item.kind === 'tree') {
      if (place === 2 && Math.abs(item.x) < EDGE + 2) bits.ice.put(item.x, y - 0.1, -ahead, { s: item.s * 0.8, ry: item.x * 3 });
      else bits[(item.d * 3) % 5 < (place === 1 ? 2 : 3) ? 'fir' : 'pine'].put(item.x, y - 0.25, -ahead, { s: item.s * (Math.abs(item.x) < EDGE ? 0.4 : 0.62), ry: item.x * 5, color: '#dce8e4' });
    } else if (item.kind === 'rock') bits.rock.put(item.x, y - 0.1, -ahead, { s: item.s, ry: item.x * 4 });
    else if (item.kind === 'log') bits.log.put(item.x, y, -ahead);
    else if (item.kind === 'snowman') bits.snowman.put(item.x, y, -ahead, { ry: item.d });
    else if (item.kind === 'skier') world.person(item.x, y, -ahead, item.s, linked(time, item.s + item.x) * 0.7, slope, time);
    else if (item.kind === 'ramp') bits.ramp.put(item.x, y - 0.05, -ahead + 0.6, { rx: slope });
    else if (item.kind === 'flake' || item.kind === 'big') bits.flake.put(item.x, y + 0.75 + item.y + Math.sin(time * 4 + item.d) * 0.06, -ahead, { ry: time * 2.4 + item.d * 0.2, s: item.kind === 'big' ? 2.1 : 1 });
    else {
      bits.halo.put(item.x, y + 0.15, -ahead, { color: POWERS[item.kind].color, rx: slope });
      bits[item.kind].put(item.x, y + 1.2 + Math.sin(time * 4) * 0.12, -ahead, { ry: time * 1.6, s: 1.25 });
    }
  }
  for (const gate of run.gates) {
    const ahead = gate.d - d;
    if (ahead > 110 || ahead < -10) continue;
    const color = gate.state === 'done' ? '#3c8c54' : gate.state === 'missed' ? '#8c9499' : GATES[Math.floor(gate.d / 7) % 2]!;
    for (const side of [-1, 1]) {
      const x = gate.x + side * gate.half;
      const y = high(gate.d, x);
      const pose = { ry: side > 0 ? 0 : Math.PI, rz: Math.sin(time * 5 + gate.d) * 0.012, color };
      bits.pole.put(x, y, -ahead, pose);
      bits.flag.put(x, y + 1.9, -ahead, pose);
    }
  }
  // Decorado de cada zona, a los lados de la pista.
  for (let i = Math.floor((d - 14) / 26); i * 26 < d + 120; i++) {
    const at = i * 26;
    if (at < 0) continue;
    const place = Math.floor(at / ZONE) % 4;
    const side = i % 2 ? 1 : -1;
    const x = side * (EDGE + 7.5);
    const y = high(at, x);
    if (place === 1 || i % 7 === 3) {
      bits.house.put(x, y - 0.3, -(at - d), { ry: side * -1.2, s: 1.05 });
    } else if (place === 2) bits.ice.put(x, y - 0.4, -(at - d), { s: 2 + (i % 3) * 0.6, ry: i });
    else if (place === 3 && i % 3 === 0) bits.tent.put(x, y, -(at - d), { ry: i });
  }
  // Telesilla.
  const line = -EDGE - 5.5;
  for (let i = Math.floor((d - 20) / 40); i < Math.floor(d / 40) + 4; i++) {
    const at = i * 40;
    const [y, next] = [high(at, line) + 7, high(at + 40, line) + 7];
    bits.pylon.put(line, y - 7, -(at - d));
    bits.cable.put(line, y, -(at + 40 - d), { sz: Math.hypot(40, next - y), rx: Math.atan2(next - y, 40) });
    const t = (time * 0.09 + i * 0.37) % 1;
    for (const k of [-1, 1]) {
      const at0 = k < 0 ? t : 1 - t;
      bits.chair.put(line + k * 1.6, y + (next - y) * at0, -(at - d) - 40 * at0, { ry: k < 0 ? Math.PI : 0, rz: Math.sin(time * 1.3 + i) * 0.04 });
    }
  }
  return { base, high };
}

/** Baja, salta, haz piruetas y no dejes que te alcance el alud. */
export class BajadaBlancaScene extends BaseScene {
  readonly world = new Mountain();
  private readonly run: Run;
  private readonly skier: Skier;
  private readonly spray: Dust;
  private readonly cloud: Dust;
  private readonly notes = new Notes();
  private finger: number | null = null;
  private down = { x: 0, y: 0, at: 0, moved: false };
  private screenX = 0;
  private eye = { x: 0, y: 0, fast: 0 };
  private lean = 0;
  private tuck = 0;
  private floor = 0;
  private trail: { d: number; x: number; a: number }[] = [];
  private carve = 0;

  constructor(api: SceneApi) {
    super(api);
    this.run = new Run(this.rng, { helmet: api.upgrade('helmet'), speed: api.upgrade('speed'), magnet: api.upgrade('magnet'), rocket: api.upgrade('rocket'), double: api.upgrade('double'), flakes: api.upgrade('flakes') });
    this.skier = new Skier(api.skin);
    this.spray = new Dust(this.world.scene, 700, 6, 0.8);
    this.cloud = new Dust(this.world.scene, 420, -0.2, 0.6);
    this.world.scene.add(this.skier.group);
  }

  /** El dedo marca hacia dónde ir. Un toque rápido, o deslizar arriba, salta. */
  protected pointer({ type, x, y }: PointerInput) {
    if (type === 'down') {
      this.down = { x, y, at: this.time, moved: false };
      this.finger = x;
      if (this.run.y > 0.3) this.jump();
    } else if (type === 'move' && this.finger !== null) {
      this.finger = x;
      if (!this.down.moved && this.down.y - y > 42 && this.down.y - y > Math.abs(x - this.down.x)) {
        this.down.moved = true;
        this.jump();
      }
    } else if (type === 'up' || type === 'cancel') {
      if (type === 'up' && !this.down.moved && this.time - this.down.at < 0.17 && Math.hypot(x - this.down.x, y - this.down.y) < 16 && this.run.y <= 0) this.jump();
      this.finger = null;
    }
  }
  protected action(action: string, down: boolean) {
    if (down && (action === 'jump' || action === 'tap')) this.jump();
  }
  private jump() {
    const air = this.run.y > 0.05;
    if (this.run.jump()) this.api.play('jump', air ? 1.5 : 1);
  }

  protected step(dt: number) {
    const keys = Number(this.api.isHeld('right')) - Number(this.api.isHeld('left'));
    this.run.steer = keys || (this.finger === null ? 0 : clamp((this.finger - this.screenX) / (this.api.view.width * 0.16), -1, 1));
    this.run.step(dt);
    this.score = this.run.score;
    for (const event of this.run.events) this.react(event);
    this.run.events = [];
    const { run } = this;
    if (run.y <= 0 && run.d - (this.trail.at(-1)?.d ?? -9) > 0.9) this.trail.push({ d: run.d, x: run.x, a: run.angle });
    if (this.trail.length > 60) this.trail.shift();
    // La nieve salta por el canto de fuera al girar.
    this.carve += (0.12 + Math.abs(run.angle)) * run.speed * dt;
    while (run.y <= 0 && this.carve > 0.35) {
      this.carve -= 0.35;
      const side = -Math.sign(run.angle || 1);
      this.spray.burst(run.x + side * 0.2, this.floor + 0.08, 0.5, { count: 1 + Math.round(Math.abs(run.angle) * 5), color: ['#f4f8fa', '#d4e0ea'], speed: 0.8, size: 0.16, grow: 0.8, life: 0.65, up: 0.7 + Math.abs(run.angle) * 2.6, alpha: 0.65, drift: [side * Math.abs(run.angle) * 4, 0, run.speed * 0.55], spread: 0.3 });
    }
    if (run.y > 0) this.carve = 0;
    if (run.rocket > 0) this.cloud.burst(run.x, this.floor + run.y + 0.5, 0.5, { count: 2, color: ['#ffb868', '#c8c4c0'], speed: 0.4, size: 0.35, grow: 1.4, life: 0.5, up: 0.1, alpha: 0.4, drift: [0, 0, run.speed * 0.6] });
  }

  private react(event: Run['events'][number]) {
    const say = (message: string, color = '#ffffff') => this.notes.say(message, color);
    switch (event.type) {
      case 'flake':
        this.api.play('coin', event.item.kind === 'big' ? 0.8 : 1 + (this.run.flakes % 6) * 0.05);
        this.puff(event.item.kind === 'big' ? 14 : 4, 1.6);
        break;
      case 'gate':
        this.api.play('lap', 0.9 + Math.min(8, this.run.combo) * 0.05);
        say(event.clean ? `Por el centro +${event.points}` : `+${event.points}`, event.clean ? '#f0cc84' : '#ffffff');
        break;
      case 'miss':
        this.api.play('tap', 0.5);
        break;
      case 'trick':
        this.api.play('boost', 1.3);
        say(`${event.name} +${event.points}`, '#f0cc84');
        break;
      case 'smash':
        this.api.play('catch', 0.7);
        this.shake.add(5);
        this.puff(60, 4);
        say(`+${event.points}`);
        break;
      case 'power':
        this.api.play('boost');
        say(POWERS[event.kind].name, '#f0cc84');
        this.puff(14, 2.4);
        break;
      case 'ramp':
        this.api.play('jump', 0.7);
        this.puff(20, 2.4);
        break;
      case 'land':
        this.api.play('tap', 0.6);
        this.shake.add(3);
        this.puff(36, 3);
        break;
      case 'crash':
      case 'saved':
        this.api.play('hit', event.type === 'saved' ? 1.3 : 0.9);
        this.shake.add(event.type === 'saved' ? 7 : 14);
        this.puff(70, 4);
        say(event.type === 'saved' ? 'El casco ha aguantado' : 'El alud se acerca', event.type === 'saved' ? '#f0cc84' : '#f0a088');
        break;
      case 'zone':
        this.api.play('win', 1.1);
        this.notes.say(ZONES[event.zone % 4]!, '#f0e4cc', 2.2);
        break;
      case 'caught':
        this.finish();
        break;
      default:
    }
  }
  private puff(count: number, power: number) {
    const [x, y, back] = [this.run.x, this.floor + this.run.y + 0.35, this.run.speed * 0.6];
    this.spray.burst(x, y, 0, { count, color: ['#f8fafc', '#d8e4ee'], speed: power, size: 0.24, grow: 0.8, life: 0.9, up: power, alpha: 0.8, spread: 0.6, drift: [0, 0, back] });
    this.cloud.burst(x, y, 0, { count: Math.ceil(count / 6), color: '#eef4f8', speed: power * 0.5, size: 0.9, grow: 1.6, life: 1, up: 0.6, alpha: 0.35, spread: 0.8, drift: [0, 0, back] });
  }

  private finish() {
    const { run } = this;
    this.shake.add(22);
    this.api.play('hit', 0.5);
    this.puff(160, 7);
    const zone = Math.floor(run.d / ZONE);
    this.end('Te ha alcanzado el alud', {
      delay: 1.5, score: run.score, coins: run.flakes, counts: { ...run.counts, flakes: run.flakes, meters: Math.floor(run.d), zone },
      detail: run.counts.tricks === 0 ? 'En una rampa, toca otra vez en el aire: pirueta y más puntos.' : run.counts.gates < 4 ? 'Las puertas seguidas multiplican los puntos.' : undefined,
      stats: [{ label: 'Metros', value: String(Math.floor(run.d)) }, { label: 'Copos', value: String(run.flakes) }, { label: 'Piruetas', value: String(run.counts.tricks) }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    const { run } = this;
    this.spray.update(dt);
    this.cloud.update(dt);
    this.notes.update(dt);
    this.eye.x = damp(this.eye.x, run.x * 0.72, 6, dt);
    this.eye.y = damp(this.eye.y, run.y, 5, dt);
    this.eye.fast = damp(this.eye.fast, run.rocket > 0 ? 1 : 0, 4, dt);
    this.lean = damp(this.lean, run.angle, 12, dt);
    this.tuck = damp(this.tuck, run.y > 0.2 ? 0 : clamp((run.speed - 14) / 14, 0.15, 1), 6, dt);
  }

  ghost() {
    return [Math.round(this.run.d), Math.round(this.run.x * 10) / 10];
  }
  override hud() {
    const { run } = this;
    return [...this.scoreHud(), { label: 'Copos', value: String(run.flakes) }, ...(run.multiplier > 1 ? [{ label: 'Racha', value: `×${run.multiplier}`, hot: true }] : [])];
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, run, time } = this;
    const { bits } = world;
    world.begin();
    const { high } = paintMountain(world, run, run.d, time);
    this.trail.forEach((spot, i) => {
      const next = this.trail[i + 1] ?? { d: run.d, x: run.x };
      const [long, wide] = [next.d - spot.d, next.x - spot.x];
      const z = -((spot.d + next.d) / 2 - run.d);
      if (z > 11 || long <= 0.05 || long > 2.5) return;
      const [d, x] = [(spot.d + next.d) / 2, (spot.x + next.x) / 2];
      const pitch = Math.atan2(snowAt(d + 0.5, x) - snowAt(d - 0.5, x), 1);
      for (const side of [-0.16, 0.16]) bits.print.put(x + side, high(d, x + side) + 0.02, z, { ry: -Math.atan2(wide, long), rx: pitch, sz: Math.hypot(long, wide) / Math.cos(pitch) });
    });
    const floor = high(run.d, run.x);
    this.floor = floor;
    const { group } = this.skier;
    const slope = Math.atan2(high(run.d + 0.8, run.x) - high(run.d - 0.8, run.x), 1.6);
    group.visible = !run.over && (run.safe <= 0 || run.stun > 0 || Math.sin(time * 34) > -0.75);
    group.position.set(run.x, floor + run.y, 0);
    group.rotation.set(slope * (run.y > 0.3 ? 0.4 : 1), -this.lean, 0, 'YXZ');
    this.skier.helmet.visible = run.helmet;
    this.skier.jet.visible = run.rocket > 0;
    this.skier.pose({ lean: -this.lean, tuck: this.tuck, time, slope, travel: run.d, speed: run.speed, y: run.y, vy: run.vy, trick: run.trick?.t ?? 0, kind: run.trick?.kind ?? -1, fallen: run.stun > 0 ? run.stun / 0.95 : 0, chased: clamp(1 - run.lead / LEAD, 0, 1) });
    if (run.magnet > 0) bits.halo.put(run.x, floor + 0.12, 0, { color: '#c8503c', s: 1.5, rx: slope });
    this.avalanche(high);
    world.flush();
    this.spray.render();
    this.cloud.render();

    const jolt = this.shake.offset();
    const tall = view.height > view.width;
    world.light(run.x, 0, -9);
    const eyeY = high(run.d, 0) + (tall ? 4.9 : 4.1) + this.eye.y * 0.55;
    // Con el alud encima, la cámara se aleja y se le ve venir.
    const scare = clamp(1 - run.lead / 16, 0, 1);
    world.aim(view, (tall ? 47 : 51) + this.eye.fast * 9 + scare * 5, [this.eye.x + jolt.x * 0.03, eyeY + scare * 0.8 + jolt.y * 0.03, (tall ? 8 : 7) + scare * 0.8], [this.eye.x * 1.05, high(run.d + 9, 0) + 0.8 + this.eye.y * 0.5, -9]);
    this.screenX = world.project(view, run.x, floor + 1, 0).x;
    for (const rival of this.api.rivals()) {
      const ahead = (rival.pos[0] ?? 0) - run.d;
      if (ahead < -5 || ahead > 110) continue;
      const spot = world.project(view, rival.pos[1] ?? 0, high(run.d + ahead, rival.pos[1] ?? 0) + 1, -ahead);
      if (spot.ahead) rivalFace(ctx, rival, spot.x, spot.y, 17);
    }
    this.overlay(ctx, view);
    this.notes.render(ctx, view.width / 2, view.top + view.height * 0.16, tall ? 26 : 30, TYPE, true);
  }

  /** El alud asoma por los lados y se va cerrando; al alcanzarte, lo tapa todo. */
  private avalanche(high: (d: number, x: number) => number) {
    const { run, time } = this;
    const close = run.over ? 1 : clamp(1 - run.lead / 26, 0, 1);
    if (close === 0) return;
    for (let i = 0; i < 90; i++) {
      const side = i % 2 ? 1 : -1;
      const depth = (i % 6) * 1.1;
      const x = run.over ? ((i * 7.3) % 24) - 12 : this.eye.x + side * (2.7 + (1 - close) * 4.5 + (6 - depth) * 0.3 + ((i * 3.7) % 4));
      const z = (run.over ? 1 : 4.2 - close * 3) + (run.over ? depth * 0.5 : 5 - depth);
      const size = (0.2 + ((i * 7) % 5) * 0.11) * (0.7 + close * 0.6);
      if (i % 5 === 0) this.cloud.burst(x, high(run.d - z, x) + 0.6, z, { count: 1, color: i % 2 ? '#f0f4f8' : '#d4e0ea', speed: 1, size: 2.4, grow: 2.4, life: 0.6, up: 1.4, alpha: 0.5 + close * 0.35, spread: 1.2 });
      this.world.bits.chunk.put(x, high(run.d - z, x) + 0.3 + Math.abs(Math.sin(time * 6 + i * 1.7)) * (0.4 + close), z, { s: size, rx: time * -6 + i, ry: i });
    }
  }

  private overlay(ctx: CanvasRenderingContext2D, view: View) {
    const { run } = this;
    // Cuánto falta para que llegue el alud.
    const danger = clamp(1 - run.lead / LEAD, 0, 1);
    const [w, h] = [5, Math.min(170, view.height * 0.28)];
    const [x, y] = [view.width - 26, view.height * 0.5 - h / 2];
    ctx.fillStyle = 'rgb(10 16 22 / .45)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = danger > 0.6 ? '#d8563c' : '#f0f4f4';
    ctx.fillRect(x, y + h * (1 - danger), w, h * danger);
    label(ctx, 'Alud', x + w, y - 14, 14, danger > 0.6 ? '#f0a088' : '#f0f4f4', TYPE, 'right');
    let top = view.top + 14;
    for (const [left, full, name] of [[run.magnet, run.magnetTime(), 'Imán'], [run.double, run.doubleTime(), 'Puntos dobles'], [run.rocket, run.rocketTime(), 'Cohete']] as const) {
      if (left <= 0) continue;
      label(ctx, name, 18, top, 15, '#f0f4f4', TYPE, 'left');
      meter(ctx, 18, top + 12, 120, 3, left / full, '#e0a44c');
      top += 34;
    }
    if (run.y > 1.6 && !run.trick && run.rocket <= 0 && run.counts.tricks < 3 && !this.over) label(ctx, 'Toca otra vez: pirueta', view.width / 2, view.height * 0.7, 23, '#f4f0e4', TYPE);
  }
}

/** Detrás del menú: baja sin prisa por el valle. */
export class SkiShowcase extends BaseScene {
  readonly world = new Mountain();
  private readonly skier: Skier;
  private readonly run: Run;
  private x = 0;
  private last = 0;

  constructor(api: SceneApi) {
    super(api);
    this.skier = new Skier(api.skin);
    this.world.scene.add(this.skier.group);
    this.run = new Run(this.rng);
    this.run.items = this.run.items.filter((item) => Math.abs(item.x) > 6 || item.kind === 'flake');
  }

  protected step() {}

  protected draw(_: CanvasRenderingContext2D, view: View) {
    const { world, time } = this;
    world.begin();
    const d = 40;
    const { high } = paintMountain(world, this.run, d, time);
    for (let i = 0; i < 16; i++) {
      const [px, away] = [((i * 5.3) % 26) - 14, 5 + ((i * 3.1) % 12)];
      world.bits[i % 2 ? 'fir' : 'pine'].put(px, high(d - away, px) - 0.2, away, { s: 0.65 + (i % 4) * 0.12, ry: i, color: '#dce8e4' });
    }
    const lean = linked(time, 3) * 0.6;
    const dt = clamp(time - this.last, 0, 0.05);
    this.last = time;
    this.x += (lean * -1.1 - this.x * 0.7) * dt;
    const { group } = this.skier;
    group.position.set(this.x, high(d, this.x), 0);
    // Mira a la cámara, que está más abajo en la ladera.
    group.rotation.set(-0.2, 0.25 + lean * 0.5, 0, 'YXZ');
    this.skier.pose({ lean, tuck: 0.35, time, travel: time * 9, speed: 14, idle: true });
    world.flush();
    world.light(0, 0, 0);
    const y = high(d, 0);
    if (view.width > view.height) world.aim(view, 36, [-0.6, y + 0.9, -5], [0.95, y + 0.95, 0]);
    else world.aim(view, 36, [-0.7, y + 1.1, -5.6], [0, y + 1.25, 0]);
  }
}
