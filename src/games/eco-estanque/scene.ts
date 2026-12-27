import { BaseScene, circle, clamp, damp, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { BAG } from './bag';
import { Choir, PITCH } from './choir';
import type { ChoirEvent, Twist } from './choir';
import { FROGS, Maestro, MOODS, Pond, WATER } from './models';

const INK = '#1c2030';
const CREAM = '#fffbe4';
const WIDE = [[-0.78, -0.12], [-0.28, 0.62], [0.28, 0.62], [0.78, -0.12], [0, -0.2], [-0.42, -0.72], [0.42, -0.72]] as const;
const TALL = [[-0.6, -0.4], [0.6, -0.4], [-0.6, 0.28], [0.6, 0.28], [0, -0.05], [-0.42, 0.86], [0.42, 0.86]] as const;
const RULE: Record<Twist, string> = { eco: 'Repite la melodía', reves: 'Repítela al revés', niebla: 'Fíjate en el color de las notas', baile: 'Ojo: se cambian de sitio', eco2: 'Repítela dos veces seguidas' };

/** Un coro de ranas canta y tú repites. Cada estanque le da una vuelta de tuerca. */
export class EcoEstanqueScene extends BaseScene {
  readonly choir: Choir;
  readonly world = new Pond();
  private readonly show: boolean;
  private readonly sparks: Sparks;
  private readonly maestro: Maestro;
  private readonly puff = FROGS.map(() => 0);
  private readonly hop = FROGS.map(() => 0);
  private readonly sad = FROGS.map(() => 0);
  private readonly at = FROGS.map(() => ({ x: 0, z: 0 }));
  private readonly notes: { frog: number; x: number; z: number; y: number; t: number }[] = [];
  private readonly ripples: { x: number; z: number; t: number; color: string }[] = [];
  private tongue: { frog: number; x: number; y: number; z: number; t: number } | null = null;
  private placed = false;
  private beat = 0;
  private joy = 0;
  private mix = 1;
  private hint = -1;
  private message = { text: '', color: '', t: 0 };
  private clean = 0;
  private slip = false;
  private wait = 0;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.choir = new Choir(api.seed, { life: api.upgrade('life'), repeat: api.upgrade('repeat'), slow: api.upgrade('slow') });
    this.sparks = new Sparks(this.world.scene, { max: 260 });
    const skin = BAG.skins.find(({ id }) => id === api.skin) ?? BAG.skins[0]!;
    this.maestro = new Maestro(skin.id, ...skin.colors);
    this.world.scene.add(this.maestro.group);
  }

  private get tall() { return this.api.view.height > this.api.view.width; }
  private seat(index: number) {
    const [x, y] = (this.tall ? TALL : WIDE)[index]!;
    return this.tall ? { x: x * 2.5, z: y * 5 } : { x: x * 5.2, z: y * 2.9 + 0.3 };
  }
  private get button() {
    const { width, height, bottom } = this.api.view;
    return { x: width - 52, y: height - bottom - 50 };
  }
  private flyAt(x: number, y: number) { return this.tall ? { x: x * 2.6, y: 1.8, z: y * 5 } : { x: x * 5.6, y: 1.8, z: y * 3 }; }

  protected pointer({ type, x, y }: PointerInput) {
    if (type !== 'down' || this.show) return;
    const { choir, api: { view } } = this;
    if (choir.phase === 'snack') {
      const near = choir.flies.filter(({ eaten }) => !eaten).map((fly) => {
        const at = this.flyAt(fly.x, fly.y);
        const spot = this.world.project(view, at.x, at.y, at.z);
        return { fly, d: Math.hypot(spot.x - x, spot.y - y) };
      }).toSorted((a, b) => a.d - b.d)[0];
      if (near && near.d < 62) choir.snap(near.fly.id);
      return;
    }
    if (choir.repeats > 0 && Math.hypot(x - this.button.x, y - this.button.y) < 44) {
      choir.repeat();
      return;
    }
    let best = { frog: -1, d: 95 };
    for (let frog = 0; frog < choir.frogs; frog++) {
      const spot = this.world.project(view, this.at[frog]!.x, 0.8, this.at[frog]!.z);
      const d = Math.hypot(spot.x - x, spot.y - y);
      if (d < best.d) best = { frog, d };
    }
    if (best.frog >= 0) choir.sing(best.frog);
  }

  protected action(action: string, down: boolean) {
    if (!down) return;
    if (action === 'repeat') this.choir.repeat();
    else {
      // El teclado va por sitios, no por ranas.
      const seat = Number(action.slice(1)) - 1;
      this.choir.sing(this.choir.seats.findIndex((item, frog) => item === seat && frog < this.choir.frogs));
    }
  }

  protected step(dt: number) {
    const { choir } = this;
    if (this.show) {
      this.wait -= dt;
      if (this.wait < 0 && choir.phase === 'sing') {
        choir.sing(choir.answer[choir.cursor]!);
        this.wait = 0.36;
      } else if (this.wait < 0 && choir.phase === 'snack') {
        const fly = choir.flies.find(({ eaten }) => !eaten);
        if (fly) choir.snap(fly.id);
        this.wait = 0.5;
      }
    }
    choir.update(dt);
    this.score = choir.round;
    for (const event of choir.events.splice(0)) this.react(event);
  }

  private say(value: string, color = '#ffffff', t = 1.3) { this.message = { text: value, color, t }; }

  private react(event: ChoirEvent) {
    const { api, choir, at } = this;
    if (event.type === 'croak') {
      const { frog, quiet } = event;
      const { x, z } = at[frog]!;
      this.beat = 1;
      this.hint = -1;
      api.play('catch', PITCH[frog]!);
      if (quiet) this.notes.push({ frog, x: 0, z: this.tall ? -0.6 : 0.4, y: 2.2, t: 0 });
      else {
        this.puff[frog] = this.hop[frog] = 1;
        this.notes.push({ frog, x, z, y: 1.6, t: 0 });
        this.ripples.push({ x, z, t: 0, color: FROGS[frog]! });
      }
    } else if (event.type === 'turn') {
      api.play('tap', 1.6);
      this.say('¡Te toca!', '#d8ff8a', 0.9);
    } else if (event.type === 'swap') api.play('jump', 0.8);
    else if (event.type === 'wrong') {
      this.sad[event.frog] = 1;
      this.hint = event.right;
      this.slip = true;
      api.play('hit', 0.8);
      this.shake.add(7);
      if (choir.lives > 1) this.say('¡Casi! Escucha otra vez', '#ffd0a0', 1.6);
    } else if (event.type === 'bored') {
      this.slip = true;
      api.play('lose');
      this.say('Se aburren…', '#ffd0a0', 1.4);
    } else if (event.type === 'round') {
      this.joy = 1;
      api.play('coin', 1.2);
      this.say(['¡Bien!', '¡Muy bien!', '¡Qué oído!', '¡Bravo!', '¡Coro perfecto!'][(choir.round - 1) % 5]!, '#fff3a8');
      for (let i = 0; i < choir.frogs; i++) this.sparks.burst(at[i]!.x, 1.4, at[i]!.z, { count: 8, color: [FROGS[i]!, '#fff3a8'], speed: 4, size: 0.14, up: 4 });
    } else if (event.type === 'snack') {
      if (!this.slip) this.clean += 1;
      this.slip = false;
      api.play('lap');
      this.say('¡Merienda! Toca las moscas', '#d8ff8a', 2);
    } else if (event.type === 'fly') {
      const spot = this.flyAt(event.x, event.y);
      let frog = 0;
      for (let i = 1; i < choir.frogs; i++) if (Math.hypot(at[i]!.x - spot.x, at[i]!.z - spot.z) < Math.hypot(at[frog]!.x - spot.x, at[frog]!.z - spot.z)) frog = i;
      this.tongue = { frog, ...spot, t: 0 };
      this.sparks.burst(spot.x, spot.y, spot.z, { count: 8, color: ['#c8f06a', '#ffffff'], speed: 4, size: 0.13, up: 2 });
      api.play('bounce', 1.3 + (choir.eaten % 6) * 0.1);
    } else if (event.type === 'pond') {
      this.mix = 0;
      api.play('win');
      this.say(choir.pond.name, '#ffffff', 2.4);
    } else if (event.type === 'over') this.lose();
  }

  private lose() {
    const { api, choir } = this;
    api.play('lose');
    this.end('Se durmió el estanque', {
      delay: 1.5, score: choir.round, detail: choir.round < 4 ? 'Tararear la melodía ayuda a recordarla.' : undefined,
      stats: [{ label: 'Estanque', value: choir.pond.name }, { label: 'Notas cantadas', value: String(choir.notes) }, { label: 'Moscas', value: String(choir.eaten) }],
      coins: 2 + choir.round * 3 + choir.eaten + api.upgrade('coin') * 4,
      counts: { rounds: choir.round, notes: choir.notes, flies: choir.eaten, best: choir.round, clean: this.clean },
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    const { choir, at } = this;
    for (const i of FROGS.keys()) {
      const goal = this.seat(choir.seats[i]!);
      const far = Math.hypot(goal.x - at[i]!.x, goal.z - at[i]!.z);
      if (!this.placed) Object.assign(at[i]!, goal);
      else if (far > 0.02) {
        at[i]!.x = damp(at[i]!.x, goal.x, 5, dt);
        at[i]!.z = damp(at[i]!.z, goal.z, 5, dt);
        this.hop[i] = Math.max(this.hop[i]!, Math.min(1, far * 0.6));
      }
      this.puff[i] = damp(this.puff[i]!, 0, 5, dt);
      this.hop[i] = damp(this.hop[i]!, 0, 7, dt);
      this.sad[i] = Math.max(0, this.sad[i]! - dt * 0.9);
    }
    this.placed = true;
    this.beat = damp(this.beat, 0, 6, dt);
    this.joy = Math.max(0, this.joy - dt * 0.8);
    this.mix = Math.min(1, this.mix + dt * 0.7);
    this.message.t -= dt;
    for (const note of this.notes) note.t += dt * 0.8;
    while (this.notes[0] && this.notes[0].t > 1) this.notes.shift();
    for (const ripple of this.ripples) ripple.t += dt * 1.1;
    while (this.ripples[0] && this.ripples[0].t > 1) this.ripples.shift();
    if (this.tongue && (this.tongue.t += dt * 4.5) > 1) this.tongue = null;
  }

  override hud() {
    const { choir } = this;
    return [{ label: 'Rondas', value: String(choir.round) }, { label: choir.pond.name, value: choir.phase === 'sing' ? 'Te toca' : choir.phase === 'snack' ? 'Merienda' : 'Escucha', hot: choir.phase === 'sing' }, { label: 'Vidas', value: '●'.repeat(Math.max(0, choir.lives)) + '○'.repeat(choir.most - Math.max(0, choir.lives)), hot: choir.lives === 1 }];
  }

  private scenery(time: number) {
    const { world: { bits }, choir, tall } = this;
    const zone = choir.stage % 6;
    const look = WATER[zone]!;
    bits.water.put(0, 0, 0, { color: look.water });
    bits.deep.put(0, 0, 0.4, { color: look.deep, sx: tall ? 5 : 9, sz: tall ? 8 : 5.6 });
    const [rx, rz] = tall ? [7.2, 11] : [12, 8.6];
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      const [x, z] = [Math.sin(a) * rx, Math.cos(a) * rz];
      if (z > (tall ? 9 : 6.5)) continue;
      bits.bank.put(x * 1.08, 0, z * 1.08, { color: look.bank, ry: a, s: 1 + (i % 3) * 0.16 });
      for (let k = 0; k < 2; k++) bits.reed.put(x * (0.87 + k * 0.05) + Math.sin(i * 7 + k) * 0.7, -0.1, z * 0.88 + Math.cos(i * 5 + k) * 0.6, { s: 0.75 + ((i + k) % 3) * 0.2, rz: Math.sin(time * 1.2 + i) * 0.06, ry: i });
      if (z < 0 && i % 2) bits.tree.put(x * 1.3, 0.4, z * 1.3 - 1, { color: look.pad, s: 1.1 + (i % 3) * 0.25, ry: i });
    }
    for (let i = 0; i < 7; i++) bits.hill.put((i - 3) * 9, -1, -27 - (i % 2) * 4, { color: look.bank, s: 1 + (i % 3) * 0.3 });
    bits.moon.put(tall ? -3 : -9, tall ? 11 : 8.5, -32);
    // Nenúfares de adorno, entre las ranas y la orilla.
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4;
      const [x, z] = [Math.sin(a) * rx * (0.66 + (i % 3) * 0.06), Math.cos(a) * rz * (0.66 + (i % 3) * 0.06)];
      bits.pad.put(x, Math.sin(time + i) * 0.03 - 0.04, z, { color: look.pad, s: 0.4 + (i % 3) * 0.12, ry: i });
      if (i % 3 === 0) bits.bloom.put(x, 0.02, z, { s: 1.2, ry: i });
    }
    for (let i = 0; i < 34; i++) bits.glowfly.put(Math.sin(i * 9.1 + time * 0.3) * rx * 0.9, 1 + Math.sin(time * 0.7 + i) * 0.8 + (i % 4) * 0.5, Math.cos(i * 5.3 + time * 0.2) * rz * 0.8, { s: 0.6 + Math.max(0, Math.sin(time * 2 + i * 1.7)) * 0.9 });
    if (zone === 5) for (let i = 0; i < 26; i++) {
      const t = i / 25;
      bits.lamp.put((t - 0.5) * rx * 2, 3.6 - Math.sin(((t * 4) % 1) * Math.PI) * 0.6, -rz * 0.72, { color: FROGS[i % 7]!, s: 1 + Math.sin(time * 4 + i) * 0.08 });
    }
  }

  private choirists(time: number) {
    const { world: { bits, props }, choir, at, tongue } = this;
    const look = WATER[choir.stage % 6]!;
    const foggy = choir.twist === 'niebla' && choir.phase === 'listen';
    for (let i = 0; i < choir.frogs; i++) {
      const { x, z } = at[i]!;
      const [puff, hop, sad] = [this.puff[i]!, this.hop[i]!, this.sad[i]!];
      const y = 0.06 + Math.sin(time * 1.4 + i) * 0.03 + Math.sin(Math.min(1, hop) * Math.PI) * 0.3 + Math.abs(Math.sin(time * 7 + i)) * this.joy * 0.45;
      const spin = { ry: -x * 0.06, rz: sad > 0 ? Math.sin(time * 26) * sad * 0.12 : Math.sin(time * 1.7 + i) * 0.03 };
      const s = 1.02 + Math.sin(time * 2.2 + i) * 0.012;
      bits.pad.put(x, -0.02 + Math.sin(time * 1.4 + i) * 0.03, z, { color: look.pad, s: 1.12, ry: i * 1.9 });
      if (puff > 0.1) bits.halo.put(x, 0.1, z, { color: FROGS[i]!, s: 0.8 + puff * 0.35 });
      if (this.hint === i && choir.phase === 'listen' && Math.sin(time * 14) > 0) bits.halo.put(x, 0.1, z, { color: '#ffffff', s: 1.1 });
      bits.frog.put(x, y, z, { ...spin, s, sy: s * (1 + puff * 0.1), color: FROGS[i]! });
      bits.face.put(x, y, z, { ...spin, s });
      props[i]!.put(x, y, z, { ...spin, s });
      if (puff > 0.18) {
        bits.mouth.put(x, y, z, { ...spin, s });
        bits.pouch.put(x, y + 0.52, z + 0.5, { s: 0.16 + puff * 0.3, color: '#fff8d8' });
      } else bits.smile.put(x, y, z, { ...spin, s });
      if (foggy) bits.fog.put(x + Math.sin(time + i) * 0.1, 0.1, z + 0.25, { s: 1.05 + Math.sin(time * 1.4 + i) * 0.05, color: i % 2 ? '#f4fafa' : '#e4eef0' });
    }
    if (tongue) {
      const from = at[tongue.frog]!;
      const reach = Math.sin(tongue.t * Math.PI);
      const [dx, dy, dz] = [tongue.x - from.x, tongue.y - 0.85, tongue.z - from.z];
      const flat = Math.hypot(dx, dz);
      bits.tongue.put(from.x, 0.85, from.z + 0.3, { ry: Math.atan2(dx, dz), rx: -Math.atan2(dy, flat), sz: Math.hypot(flat, dy) * reach });
      this.puff[tongue.frog] = 0.5;
    }
    for (const fly of choir.flies) {
      if (fly.eaten) continue;
      const { x, y, z } = this.flyAt(fly.x, fly.y);
      bits.fly.put(x, y + Math.sin(time * 9 + fly.id) * 0.1, z, { ry: Math.sin(fly.t) * 2, rz: Math.sin(time * 40 + fly.id) * 0.2, s: 1.35 });
      bits.aura.put(x, y, z, { s: 1 + Math.sin(time * 6 + fly.id) * 0.1 });
    }
    for (const { frog, x, y, z, t } of this.notes) {
      const big = choir.twist === 'niebla' && y > 2 ? 2.4 : 1.15;
      bits.note.put(x + Math.sin(t * 7) * 0.25, y + t * 1.5, z, { s: big * Math.sin(Math.min(1, t * 4 + 0.2) * 1.571) * (1 - t * 0.5), color: FROGS[frog]!, rz: Math.sin(t * 9) * 0.2 });
    }
    for (const { x, z, t, color } of this.ripples) bits.ripple.put(x, -0.04, z, { sx: 1.1 + t * 1.2, sz: 1.1 + t * 1.2, sy: 1, color: t < 0.5 ? color : '#ffffff' });
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, time, choir, tall } = this;
    world.blend(MOODS[Math.max(0, choir.stage - 1) % 6]!, MOODS[choir.stage % 6]!, this.mix);
    world.begin();
    this.scenery(time);
    this.choirists(time);
    const [mx, mz] = tall ? [0, -4] : [0, -4.1];
    world.bits.stump.put(mx, 0, mz);
    world.flush();
    this.sparks.render();
    this.maestro.group.position.set(mx, 0.62, mz);
    this.maestro.pose(time, this.beat, this.joy);
    world.light(0, 0, 0);
    const jolt = this.shake.offset();
    const jx = jolt.x * 0.01;
    if (this.show) {
      const a = Math.sin(time * 0.25) * 2.4;
      world.aim(view, tall ? 50 : 40, [a, 4.4, 10], [0, 0.9, 0], true);
      return;
    }
    const free = { top: view.top + (this.api.party ? 88 : 58), low: view.height - view.bottom - (tall ? 92 : 40) };
    const points: [number, number, number][] = tall ? [[-2.5, 0, 2.4], [2.5, 0, 2.4], [0, 2.7, mz], [-1.9, 0, 5.2], [1.9, 0, 5.2]] : [[-5.2, 0, 0], [5.2, 0, 0], [0, 2.7, mz], [-1.6, 0, 3], [1.6, 0, 3]];
    world.frame(view, 30, free, points, (d, s) => [[jx, d * 0.6, d * 0.8 + s], [jx, 0.4, s]]);
    this.overlay(ctx, view);
  }

  private overlay(ctx: CanvasRenderingContext2D, view: View) {
    const { choir, message, time } = this;
    const stamp = (value: string, x: number, y: number, size: number, color: string) => {
      ctx.lineJoin = 'round';
      ctx.lineWidth = size * 0.2;
      ctx.strokeStyle = INK;
      // Pintarlo antes deja puesta la fuente del juego para el borde.
      text(ctx, value, x, y, size, color);
      ctx.strokeText(value, x, y);
      text(ctx, value, x, y, size, color);
    };
    const pill = (value: string, y: number, back: string) => {
      const span = Math.min(view.width - 16, value.length * 10 + 40);
      roundRect(ctx, view.width / 2 - span / 2, y - 19, span, 38, 19, INK);
      roundRect(ctx, view.width / 2 - span / 2 + 3, y - 16, span - 6, 32, 16, back);
      text(ctx, value, view.width / 2, y + 1, Math.min(18, (span - 26) / (value.length * 0.54)), INK);
    };
    const top = view.top + (this.api.party ? 58 : 26);
    if (choir.phase !== 'over' && choir.phase !== 'snack') pill(choir.phase === 'swap' ? '¡Se cambian de sitio!' : RULE[choir.twist], top, choir.phase === 'sing' ? '#d8ff8a' : CREAM);
    // Cuántas notas quedan por repetir.
    if (choir.phase === 'sing' || choir.phase === 'cheer') {
      const n = choir.answer.length;
      const gap = Math.min(24, (view.width - 150) / n);
      const y = view.height - view.bottom - 26;
      for (let i = 0; i < n; i++) {
        const x = view.width / 2 + (i - (n - 1) / 2) * gap;
        circle(ctx, x, y, gap * 0.4, INK);
        circle(ctx, x, y, gap * 0.28, i < choir.cursor ? FROGS[choir.answer[i]!]! : '#5a6a7a');
      }
    }
    if (choir.phase === 'sing' && choir.clock > 4) {
      const left = 1 - (choir.clock - 4) / 5;
      roundRect(ctx, view.width / 2 - 80, view.height - view.bottom - 58, 160, 12, 6, INK);
      if (left > 0.04) roundRect(ctx, view.width / 2 - 78, view.height - view.bottom - 56, 156 * left, 8, 4, left < 0.4 ? '#ff7a6a' : '#ffd23f');
    }
    const { x, y } = this.button;
    ctx.save();
    ctx.globalAlpha = choir.phase === 'sing' && choir.repeats > 0 ? 1 : 0.4;
    circle(ctx, x, y, 34, INK);
    circle(ctx, x, y, 30, CREAM);
    ctx.strokeStyle = ctx.fillStyle = INK;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, y, 12, -0.6, 4.2);
    ctx.stroke();
    ctx.beginPath();
    for (const [dx, dy] of [[19, -3], [13, -17], [2, -6]] as const) ctx.lineTo(x + dx, y + dy);
    ctx.fill();
    circle(ctx, x + 23, y - 22, 12, INK);
    text(ctx, String(choir.repeats), x + 23, y - 21, 14, CREAM);
    ctx.restore();
    if (choir.phase === 'snack') {
      const left = clamp(1 - choir.clock / 7, 0, 1);
      roundRect(ctx, view.width / 2 - 100, top - 8, 200, 16, 8, INK);
      if (left > 0.05) roundRect(ctx, view.width / 2 - 97, top - 5, 194 * left, 10, 5, '#c8f06a');
    }
    if (message.t > 0) {
      ctx.save();
      ctx.globalAlpha = clamp(message.t * 3, 0, 1);
      stamp(message.text, view.width / 2, view.height * (this.tall ? 0.8 : 0.43) + Math.sin(time * 5) * 2, Math.min(42, view.width / (message.text.length * 0.62)), message.color);
      ctx.restore();
    }
    if (choir.round === 0 && choir.phase === 'listen' && time < 4) stamp('Escucha…', view.width / 2, view.height - view.bottom - 30, 24, CREAM);
  }
}
