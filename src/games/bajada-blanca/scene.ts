import { BaseScene, clamp, damp, rivalFace, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { MOODS, Mountain, Skier } from './models';
import { EDGE, ground, LEAD, Run, ZONE } from './run';
import type { Power } from './run';

const NAVY = '#17375e';
const CREAM = '#fbf6ea';
const RED = '#d5372c';
const YELLOW = '#ffcf33';
const ZONES = ['El valle', 'El pueblo', 'El glaciar', 'Noche de auroras'] as const;
const POWERS: Record<Power, { name: string; color: string }> = {
  magnet: { name: '¡Imán!', color: '#ff7a6b' }, rocket: { name: '¡Cohete!', color: '#ffb01f' }, helmet: { name: '¡Casco!', color: YELLOW }, double: { name: '¡Puntos dobles!', color: '#ff9a1f' },
};
const COATS = ['#2f9e6a', '#9a56d8', '#2f7de0', '#ff7ac8'] as const;

/** Lo que se ve de la montaña desde `d`. */
function paintMountain(world: Mountain, run: Run, d: number, time: number) {
  const { bits } = world;
  const part = d / ZONE;
  const zone = Math.max(0, Math.floor(part));
  const mix = clamp((part - zone - 0.9) / 0.1, 0, 1);
  world.blend(MOODS[zone % 4]!, MOODS[(zone + 1) % 4]!, mix);
  const base = world.shape(d, zone, mix);
  const high = (at: number, x: number) => ground(at, x) - base;
  for (const item of run.items) {
    const ahead = item.d - d;
    if (ahead > 122 || ahead < -14 || item.gone) continue;
    const y = high(item.d, item.x);
    const place = Math.floor(item.d / ZONE) % 4;
    if (item.kind === 'tree') {
      if (place === 2 && Math.abs(item.x) < EDGE + 2) bits.ice.put(item.x, y - 0.1, -ahead, { s: item.s * 0.8, ry: item.x * 3 });
      else bits[place === 1 && (item.d * 3) % 5 < 2 ? 'fir' : 'pine'].put(item.x, y - 0.12, -ahead, { s: item.s * 1.12, ry: item.x * 5 });
    } else if (item.kind === 'rock') bits.rock.put(item.x, y - 0.1, -ahead, { s: item.s, ry: item.x * 4 });
    else if (item.kind === 'log') bits.log.put(item.x, y, -ahead);
    else if (item.kind === 'snowman') bits.snowman.put(item.x, y, -ahead, { ry: Math.sin(time * 2 + item.d) * 0.15, rz: Math.sin(time * 3 + item.d) * 0.05 });
    else if (item.kind === 'skier') bits.person.put(item.x, y, -ahead, { ry: Math.sin(time * 1.6 + item.s) * 0.4, rz: Math.sin(time * 1.6 + item.s) * 0.14, color: COATS[item.s]! });
    else if (item.kind === 'ramp') bits.ramp.put(item.x, y - 0.2, -ahead + 0.6, { rx: -0.2 });
    else if (item.kind === 'flake' || item.kind === 'big') bits.flake.put(item.x, y + 0.75 + item.y + Math.sin(time * 4 + item.d) * 0.06, -ahead, { ry: time * 2.4 + item.d * 0.2, s: item.kind === 'big' ? 2.1 : 1 });
    else {
      bits.halo.put(item.x, y + 0.15, -ahead, { color: POWERS[item.kind].color, s: 1 + Math.sin(time * 5) * 0.12, sy: 1 });
      bits[item.kind].put(item.x, y + 1.2 + Math.sin(time * 4) * 0.12, -ahead, { ry: time * 1.6, s: 1.25 });
    }
  }
  for (const gate of run.gates) {
    const ahead = gate.d - d;
    if (ahead > 110 || ahead < -10) continue;
    const color = gate.state === 'done' ? '#5fd07a' : gate.state === 'missed' ? '#a9b4c2' : RED;
    for (const side of [-1, 1]) {
      const x = gate.x + side * gate.half;
      const y = high(gate.d, x);
      bits.pole.put(x, y, -ahead);
      bits.flag.put(x, y + 1.75, -ahead, { ry: (side > 0 ? 0 : Math.PI) + Math.sin(time * 7 + gate.d) * 0.22, color });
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
      for (const k of [-0.75, 0.75]) bits.light.put(x - side * 2.05, y + 1.35, -(at - d) + k * 1.9 + side * 0.2, { ry: side * -1.2, s: 0.9 });
    } else if (place === 2) bits.ice.put(x, y - 0.4, -(at - d), { s: 2 + (i % 3) * 0.6, ry: i });
    else if (place === 3 && i % 3 === 0) bits.tent.put(x, y, -(at - d), { ry: i });
  }
  // Telesilla.
  const line = -EDGE - 5;
  for (let i = Math.floor((d - 20) / 40); i < Math.floor(d / 40) + 4; i++) {
    const at = i * 40;
    const [y, next] = [high(at, line) + 7, high(at + 40, line) + 7];
    bits.pole.put(line, y - 7, -(at - d), { sx: 2.6, sz: 2.6, sy: 3.35 });
    bits.cable.put(line, y, -(at + 40 - d), { sz: Math.hypot(40, next - y), rx: Math.atan2(next - y, 40) });
    const t = (time * 0.09 + i * 0.37) % 1;
    bits.chair.put(line, y + (next - y) * (1 - t), -(at - d) - 40 * (1 - t));
  }
  for (let i = 0; i < 9; i++) bits.peak.put((i - 4) * 26 + Math.sin(i * 5) * 8, -48, -128 - (i % 3) * 5, { sx: 26, sz: 14, sy: 44 + ((i * 7) % 5) * 7, color: ['#e3f2ff', '#ffc4b0', '#c4e6f8', '#34509a'][(zone + Math.round(mix)) % 4]! });
  if (zone % 4 === 3 || (zone % 4 === 2 && mix > 0.4)) {
    for (let i = 0; i < 44; i++) bits.star.put(((i * 37) % 150) - 75, 14 + ((i * 23) % 34), -130, { s: 0.5 + Math.abs(Math.sin(time * 2 + i)) * 0.6 });
    for (let i = 0; i < 52; i++) bits.aurora.put((i - 26) * 2.9, 25 + Math.sin(i * 0.22 + time * 0.5) * 5, -126, { sx: 3, sy: 15 + Math.sin(i * 0.5 + time) * 5, color: i % 3 ? '#5cffb0' : '#8f9bff' });
  }
  return { base, high };
}

/** Baja, salta, haz piruetas y no dejes que te alcance el alud. */
export class BajadaBlancaScene extends BaseScene {
  readonly world = new Mountain();
  private readonly run: Run;
  private readonly skier: Skier;
  private readonly sparks: Sparks;
  private finger: number | null = null;
  private down = { x: 0, y: 0, at: 0, moved: false };
  private screenX = 0;
  private eye = { x: 0, y: 0, fast: 0 };
  private lean = 0;
  private tuck = 0;
  private trail: { d: number; x: number; a: number }[] = [];
  private spray = 0;

  constructor(api: SceneApi) {
    super(api);
    this.run = new Run(this.rng, { helmet: api.upgrade('helmet'), speed: api.upgrade('speed'), magnet: api.upgrade('magnet'), rocket: api.upgrade('rocket'), double: api.upgrade('double'), flakes: api.upgrade('flakes') });
    this.skier = new Skier(api.skin);
    this.sparks = new Sparks(this.world.scene, { max: 260 });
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
    this.spray += Math.abs(run.angle) * run.speed * dt;
    if (run.y <= 0 && this.spray > 1.2) {
      this.spray = 0;
      this.puff(4, ['#ffffff', '#dcecf8'], 2.6, 0.16);
    }
  }

  private react(event: Run['events'][number]) {
    const { view } = this.api;
    const say = (message: string, color: string, size = 32, at = 0.27) => this.popups.add(view.width / 2, view.height * at, message, color, size);
    switch (event.type) {
      case 'flake':
        this.api.play('coin', event.item.kind === 'big' ? 0.8 : 1 + (this.run.flakes % 6) * 0.05);
        this.puff(event.item.kind === 'big' ? 16 : 5, ['#8fdcff', '#ffffff'], 3, 0.13);
        break;
      case 'gate':
        this.api.play('lap', 0.9 + Math.min(8, this.run.combo) * 0.05);
        say(event.clean ? `¡Por el centro! +${event.points}` : `+${event.points}`, event.clean ? YELLOW : '#ffffff', event.clean ? 28 : 26, 0.36);
        break;
      case 'miss':
        this.api.play('tap', 0.5);
        break;
      case 'trick':
        this.api.play('boost', 1.3);
        say(`¡${event.name}! +${event.points}`, YELLOW, 34);
        break;
      case 'smash':
        this.api.play('catch', 0.7);
        this.shake.add(5);
        this.puff(34, ['#ffffff', '#ffffff', '#22262f', '#ff8a1f'], 6, 0.3);
        say(`¡Pum! +${event.points}`, '#ffffff', 26, 0.36);
        break;
      case 'power':
        this.api.play('boost');
        say(POWERS[event.kind].name, POWERS[event.kind].color, 34);
        this.puff(20, [POWERS[event.kind].color, '#ffffff'], 5, 0.18);
        break;
      case 'ramp':
        this.api.play('jump', 0.7);
        this.puff(14, ['#ffffff', '#7fd4f5'], 4, 0.2);
        break;
      case 'land':
        this.api.play('tap', 0.6);
        this.shake.add(3);
        this.puff(14, ['#ffffff', '#dcecf8'], 4, 0.2);
        break;
      case 'crash':
      case 'saved':
        this.api.play('hit', event.type === 'saved' ? 1.3 : 0.9);
        this.shake.add(event.type === 'saved' ? 7 : 14);
        this.puff(30, ['#ffffff', '#cfe3f3'], 6, 0.3);
        say(event.type === 'saved' ? '¡Menos mal el casco!' : '¡Corre, que viene!', event.type === 'saved' ? YELLOW : '#ff8f7d', 28);
        break;
      case 'zone':
        this.api.play('win', 1.1);
        say(ZONES[event.zone % 4]!, YELLOW, 38);
        break;
      case 'caught':
        this.finish();
        break;
      default:
    }
  }
  private puff(count: number, color: readonly string[], speed: number, size: number) {
    this.sparks.burst(this.run.x, this.run.y + 0.35, 0, { count, color, speed, size, life: 0.6, up: speed * 0.7 });
  }

  private finish() {
    const { run } = this;
    this.shake.add(22);
    this.api.play('hit', 0.5);
    this.sparks.burst(run.x, 0.6, 0, { count: 90, color: ['#ffffff', '#dcecf8'], speed: 9, size: 0.6, life: 1.2, up: 6 });
    const zone = Math.floor(run.d / ZONE);
    this.end('¡Bola de nieve!', {
      delay: 1.5, score: run.score, coins: run.flakes, counts: { ...run.counts, flakes: run.flakes, meters: Math.floor(run.d), zone },
      detail: run.counts.tricks === 0 ? 'En una rampa, toca otra vez en el aire: pirueta y más puntos.' : run.counts.gates < 4 ? 'Las puertas seguidas multiplican los puntos.' : undefined,
      stats: [{ label: 'Metros', value: String(Math.floor(run.d)) }, { label: 'Copos', value: String(run.flakes) }, { label: 'Piruetas', value: String(run.counts.tricks) }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    const { run } = this;
    this.sparks.update(dt);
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
    for (const spot of this.trail) for (const side of [-0.17, 0.17]) {
      const z = -(spot.d - run.d);
      if (z < 11) bits.print.put(spot.x + side, high(spot.d, spot.x) + 0.05, z, { ry: -spot.a, rx: -0.26, s: 1.05 });
    }
    const floor = high(run.d, run.x);
    const { group } = this.skier;
    const slope = Math.atan2(high(run.d + 0.8, run.x) - high(run.d - 0.8, run.x), 1.6);
    group.visible = !run.over && (run.safe <= 0 || run.stun > 0 || Math.sin(time * 34) > -0.3);
    group.position.set(run.x, floor + run.y, 0);
    group.rotation.set(slope * (run.y > 0.3 ? 0.4 : 1), -this.lean, 0, 'YXZ');
    this.skier.helmet.visible = run.helmet;
    this.skier.jet.visible = run.rocket > 0;
    this.skier.pose({ lean: -this.lean, air: clamp(run.y / 1.2, 0, 1), tuck: this.tuck, trick: run.trick?.t ?? 0, kind: run.trick?.kind ?? -1, time, fallen: run.stun > 0 ? run.stun / 0.95 : 0 });
    if (run.magnet > 0) bits.halo.put(run.x, floor + 0.12, 0, { color: '#ff7a6b', s: 1.6 + Math.sin(time * 8) * 0.2, sy: 1 });
    if (run.y > 0.4) bits.halo.put(run.x, floor + 0.08, 0, { color: '#7f9fc4', s: 0.65, sy: 1 });
    this.avalanche(high);
    world.flush();
    this.sparks.render();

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
    this.popups.render(ctx);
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
      const size = (0.7 + (i % 5) * 0.2) * (0.7 + close * 0.6);
      this.world.bits.puff.put(x, high(run.d - z, x) + 0.3 + Math.abs(Math.sin(time * 6 + i * 1.7)) * (0.4 + close), z, { s: size, rx: time * -6 + i, ry: i, color: i % 3 ? '#ffffff' : '#dbe9f6' });
    }
  }

  private overlay(ctx: CanvasRenderingContext2D, view: View) {
    const { run, time } = this;
    // Cuánto falta para que llegue el alud.
    const danger = clamp(1 - run.lead / LEAD, 0, 1);
    const [w, h] = [22, Math.min(190, view.height * 0.3)];
    const [x, y] = [view.width - w - 14, view.height * 0.5 - h / 2];
    const beat = danger > 0.6 ? Math.sin(time * 14) * 2 : 0;
    roundRect(ctx, x - 4 - beat, y - 4 - beat, w + 8 + beat * 2, h + 8 + beat * 2, 15, danger > 0.6 ? RED : NAVY);
    roundRect(ctx, x, y, w, h, 11, '#5d7fa8');
    const fill = Math.max(w, h * danger);
    roundRect(ctx, x, y + h - fill, w, fill, 11, '#ffffff');
    ctx.fillStyle = RED;
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 11, 8, 0, 7);
    ctx.fill();
    let top = view.top + 10;
    for (const [left, full, name, color] of [[run.magnet, run.magnetTime(), 'Imán', '#ff7a6b'], [run.double, run.doubleTime(), 'Dobles', '#ff9a1f'], [run.rocket, run.rocketTime(), 'Cohete', YELLOW]] as const) {
      if (left <= 0) continue;
      roundRect(ctx, 14, top, 132, 24, 12, 'rgba(23,55,94,.85)');
      roundRect(ctx, 17, top + 3, Math.max(18, 126 * (left / full)), 18, 9, color);
      text(ctx, name, 80, top + 12.5, 13, NAVY);
      top += 30;
    }
    if (run.y > 1.6 && !run.trick && run.rocket <= 0 && run.counts.tricks < 3 && !this.over) {
      const label = '¡Toca: pirueta!';
      roundRect(ctx, view.width / 2 - 92, view.height * 0.7 - 20, 184, 40, 20, NAVY);
      text(ctx, label, view.width / 2, view.height * 0.7 + 1, 20, CREAM);
    }
  }
}

/** Detrás del menú: baja sin prisa por el valle. */
export class SkiShowcase extends BaseScene {
  readonly world = new Mountain();
  private readonly skier: Skier;
  private readonly run: Run;

  constructor(api: SceneApi) {
    super(api);
    this.skier = new Skier(api.skin);
    this.skier.helmet.visible = this.skier.jet.visible = false;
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
      world.bits.pine.put(px, high(d - away, px) - 0.1, away, { s: 1.1 + (i % 4) * 0.2, ry: i });
    }
    const swing = Math.sin(time * 1.5);
    const x = swing * 0.35;
    const { group } = this.skier;
    group.position.set(x, high(d, x), 0);
    // Mira a la cámara, que está más abajo en la ladera.
    group.rotation.set(-0.2, 0.25 - swing * 0.35, 0, 'YXZ');
    this.skier.pose({ lean: swing * 0.5, air: 0, tuck: 0.35, trick: 0, kind: -1, time, fallen: 0 });
    world.flush();
    world.light(0, 0, 0);
    const y = high(d, 0);
    if (view.width > view.height) world.aim(view, 36, [-0.6, y + 0.9, -5], [0.95, y + 0.95, 0]);
    else world.aim(view, 36, [-0.7, y + 0.9, -5], [0, y + 0.15, 0]);
  }
}
