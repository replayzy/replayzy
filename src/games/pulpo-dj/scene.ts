import { BaseScene, circle, clamp, damp, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { BAG } from './bag';
import { Club, HALL, LANES, MOODS, Octopus } from './models';
import { Session, TRACKS } from './session';
import type { SessionEvent } from './session';

const DEEP = '#140f30';
const CREAM = '#fff4ff';
const WIDE = 1.7;
const RING = 2.6;
const SPEED = 9.5;
const laneX = (lane: number) => (lane - 1.5) * WIDE;

/** La melodía la tocas tú: cada burbuja acertada suena. Si fallas, el club se queda sin luz. */
export class PulpoDjScene extends BaseScene {
  readonly session: Session;
  readonly world = new Club();
  private readonly show: boolean;
  private readonly sparks: Sparks;
  private readonly dj: Octopus;
  private readonly glow = [0, 0, 0, 0];
  private readonly rings: { lane: number; t: number }[] = [];
  private readonly fingers = new Map<number, number>();
  private pulse = 0;
  private wild = 0;
  private mix = 1;
  private from = 0;
  private spin = 0;
  private label = { text: '', color: '', t: 0, lane: 0 };
  private banner = { text: '', t: 0 };
  private counts = { holds: 0, golds: 0 };

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.session = new Session(api.seed, { window: api.upgrade('window'), energy: api.upgrade('energy'), fever: api.upgrade('fever') });
    this.sparks = new Sparks(this.world.scene, { max: 420 });
    const skin = BAG.skins.find(({ id }) => id === api.skin) ?? BAG.skins[0]!;
    this.dj = new Octopus(skin.id, ...skin.colors);
    this.dj.group.position.set(0, 1.1, -13.4);
    this.dj.group.scale.setScalar(1.5);
    this.world.scene.add(this.dj.group);
  }

  private get tall() { return this.api.view.height > this.api.view.width; }
  private get button() {
    const { width, height, bottom, top } = this.api.view;
    return this.tall ? { x: width - 52, y: top + (height - top - bottom) * 0.3 } : { x: width - 74, y: height - bottom - 90 };
  }

  protected pointer({ type, x, y, id = 0 }: PointerInput) {
    if (this.show) return;
    if (type === 'down') {
      if (this.session.charge >= 1 && Math.hypot(x - this.button.x, y - this.button.y) < 50) {
        this.session.burst();
        return;
      }
      const { view } = this.api;
      const left = this.world.project(view, laneX(-0.5), 0.1, RING).x;
      const right = this.world.project(view, laneX(3.5), 0.1, RING).x;
      const lane = clamp(Math.floor(((x - left) / (right - left)) * 4), 0, 3);
      this.fingers.set(id, lane);
      this.press(lane);
    } else if (type === 'up' || type === 'cancel') {
      const lane = this.fingers.get(id);
      this.fingers.delete(id);
      if (lane !== undefined) this.session.release(lane);
    }
  }

  protected action(action: string, down: boolean) {
    const lane = ['a', 'b', 'c', 'd'].indexOf(action);
    if (lane < 0) {
      if (down) this.session.burst();
    } else if (down) this.press(lane);
    else this.session.release(lane);
  }

  private press(lane: number) {
    this.glow[lane] = 1;
    this.session.press(lane);
  }

  protected step(dt: number) {
    const { session } = this;
    if (this.show) {
      for (const note of session.notes) if (note.state === 0 && note.kind !== 'jelly' && session.song >= note.at) this.press(note.lane);
      session.burst();
      session.energy = 1;
    }
    session.update(dt);
    this.score = session.score;
    for (const event of session.events.splice(0)) this.react(event);
  }

  private react(event: SessionEvent) {
    const { api, session } = this;
    const burst = (lane: number, count: number, color: string[], speed: number) => this.sparks.burst(laneX(lane), 0.5, RING, { count, color, speed, size: 0.18, up: 5 });
    if (event.type === 'beat') {
      this.pulse = 1;
      api.play('bounce', 0.36 * event.bass);
      if (event.beat % 2) api.play('tap', 2);
      return;
    }
    if (event.type === 'track') {
      this.from = Math.max(0, event.index - 1);
      this.mix = event.index ? 0 : 1;
      this.banner = { text: TRACKS[event.index % TRACKS.length]!.name, t: 2.6 };
      if (event.index) api.play('lap');
    } else if (event.type === 'hit') {
      const { note, quality } = event;
      const color = LANES[note.lane]!;
      const perfect = quality === 'perfect';
      this.rings.push({ lane: note.lane, t: 0 });
      if (note.kind === 'gold') this.counts.golds += 1;
      this.label = { text: note.kind === 'gold' ? '¡Dorada!' : perfect ? '¡Perfecto!' : 'Bien', color: note.kind === 'gold' ? '#ffe04a' : perfect ? '#ffffff' : '#c8c0f0', t: 0.5, lane: note.lane };
      burst(note.lane, perfect ? 14 : 7, [color, '#ffffff'], perfect ? 6 : 4);
      api.play('catch', note.pitch * 1.1);
      if (session.combo % 24 === 0) {
        this.banner = { text: `Racha ×${session.combo}`, t: 1.2 };
        api.play('coin', 1.3);
      }
    } else if (event.type === 'held') {
      this.counts.holds += 1;
      burst(event.note.lane, 12, [LANES[event.note.lane]!, '#ffffff'], 6);
      api.play('coin', event.note.pitch);
    } else if (event.type === 'miss' || event.type === 'dropped') {
      this.label = { text: event.type === 'miss' ? 'Se escapó' : '¡Mantén!', color: '#ff9ab0', t: 0.5, lane: event.note.lane };
    } else if (event.type === 'sting') {
      this.shake.add(9);
      burst(event.note.lane, 18, ['#c86aff', '#ffe04a'], 6);
      this.label = { text: '¡Medusa!', color: '#e0a0ff', t: 0.7, lane: event.note.lane };
      api.play('hit');
    } else if (event.type === 'empty') api.play('tap', 0.5);
    else if (event.type === 'fever') {
      this.banner = { text: '¡FIEBRE!', t: 1.8 };
      for (const lane of [0, 1, 2, 3]) burst(lane, 26, [...LANES], 9);
      api.play('boost');
    } else if (event.type === 'dead') this.close();
  }

  private close() {
    const { api, session } = this;
    api.play('lose');
    this.end('Se fue la luz', {
      delay: 1.6, score: session.score, detail: session.index === 0 ? 'Toca cada carril cuando la burbuja llegue a su aro.' : undefined,
      stats: [{ label: 'Tema', value: session.track.name }, { label: 'Mejor racha', value: String(session.best) }, { label: 'Perfectas', value: String(session.perfects) }],
      coins: 2 + Math.floor(session.score / 260) + session.index * 5 + api.upgrade('coin') * 4,
      counts: { ...this.counts, hits: session.hits, perfects: session.perfects, fevers: session.fevers, streak: session.best, track: session.index + 1 },
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    const { session } = this;
    this.pulse = Math.max(0, this.pulse - dt * 3.4);
    this.mix = Math.min(1, this.mix + dt * 0.7);
    this.wild = damp(this.wild, Number(session.fever > 0), 4, dt);
    this.spin += dt * (0.5 + this.wild * 2.5);
    this.label.t -= dt;
    this.banner.t -= dt;
    for (const ring of this.rings) ring.t += dt * 3;
    while (this.rings[0] && this.rings[0].t > 1) this.rings.shift();
    for (const lane of [0, 1, 2, 3]) {
      const holding = session.notes.some((note) => note.state === 3 && note.lane === lane);
      this.glow[lane] = holding ? 1 : damp(this.glow[lane]!, 0, 7, dt);
      if (holding && this.rng() < 0.35) this.sparks.burst(laneX(lane), 0.4, RING, { count: 1, color: [LANES[lane]!, '#ffffff'], speed: 4, size: 0.16, up: 5 });
    }
  }

  override hud() {
    const { session } = this;
    return [{ label: 'Puntos', value: String(session.score) }, { label: 'Racha', value: `${session.combo} · ×${session.multiplier}`, hot: session.multiplier > 1 }, { label: 'Tema', value: session.track.name }];
  }

  private track() {
    const { session, world: { bits }, pulse, wild, spin } = this;
    const { song } = session;
    bits.deck.put(0, 0, 0);
    for (const lane of [0, 1, 2, 3]) {
      const x = laneX(lane);
      const color = LANES[lane]!;
      bits.lane.put(x, 0, 0, { color });
      bits.pad.put(x, 0, RING, { color, s: 1 + pulse * 0.05 });
      const glow = this.glow[lane]!;
      if (glow > 0.05) {
        bits.core.put(x, 0, RING, { color, s: 0.4 + glow * 0.6 });
        bits.flare.put(x, 0, RING, { color, sy: glow, sx: 0.7 + glow * 0.3, sz: 0.7 + glow * 0.3 });
      }
    }
    for (let i = 0; i <= 4; i++) bits.rail.put(laneX(i - 0.5), 0, 0, { color: i % 4 ? '#5a4ab0' : wild > 0.5 ? LANES[Math.floor(spin * 4 + i) % 4]! : HALL[session.index % 6]!.trim, sx: i % 4 ? 0.4 : 1.2, sy: i % 4 ? 0.3 : 1 });
    const gap = 60 / session.track.bpm;
    for (let i = 0; i < 9; i++) {
      const z = RING - ((i + 1) * gap - ((song - 2.4 + 100 * gap) % gap)) * SPEED;
      if (z > -28) bits.bar.put(0, 0, z, { color: '#8a7ae0' });
    }
    for (const { lane, t } of this.rings) bits.wave.put(laneX(lane), 0, RING, { s: 0.8 + t * 1.2, sy: 1 - t, color: LANES[lane]! });
    for (const note of session.notes) {
      if (note.state === 1) continue;
      const z = note.state === 3 ? RING : RING - (note.at - song) * SPEED;
      if (z < -27) continue;
      const x = laneX(note.lane);
      const color = note.state === 2 ? '#5a5080' : LANES[note.lane]!;
      const appear = clamp((z + 27) / 5, 0, 1);
      if (note.kind === 'hold') {
        const far = RING - (note.at + note.len - song) * SPEED;
        if (z > far) bits.tail.put(x, 0, (z + far) / 2, { sz: z - far, color });
      }
      if (note.state === 2 && z > RING + 2.4) continue;
      if (note.kind === 'jelly') bits.jelly.put(x, 0.1 + Math.sin(song * 6 + note.at) * 0.1, z, { s: appear * 1.05, rz: Math.sin(song * 4) * 0.12 });
      else if (note.kind === 'gold') bits.gold.put(x, 0.12, z, { s: appear * 1.2, ry: Math.sin(song * 4 + note.at) * 0.5 });
      else bits.note.put(x, 0, z, { s: appear * (1 + pulse * 0.06), color });
    }
  }

  private hall(time: number) {
    const { session, world: { bits, fans }, pulse, wild, spin } = this;
    const look = HALL[session.index % 6]!;
    bits.floor.put(0, 0, 0, { color: look.floor });
    bits.booth.put(0, 0, -11.6);
    for (let i = 0; i < 14; i++) bits.eq.put((i - 6.5) * 0.49, 0.18, -10.66, { sy: 0.15 + Math.abs(Math.sin(time * (3 + (i % 4)) + i * 2)) * (0.35 + pulse * 0.75), color: LANES[i % 4]! });
    for (const k of [-1, 1]) {
      bits.speaker.put(k * 5.4, -0.4, -11.6, { ry: -k * 0.25 });
      for (const [y, s] of [[0.7, 1], [2.3, 0.7]] as const) bits.cone.put(k * 5.4 - k * 0.2, y, -10.75, { s: s * (0.85 + pulse * 0.35), color: look.trim, ry: -k * 0.25 });
    }
    bits.disco.put(0, this.tall ? 9.5 : 8.2, -11, { ry: spin, s: 1.05 });
    for (let i = 0; i < 6; i++) bits.beam.put((i - 2.5) * 2.4, 13, -13, { rz: Math.sin(spin * 1.1 + i * 1.3) * (0.4 + wild * 0.3), rx: -0.22 + Math.cos(spin + i) * 0.16, color: LANES[(i + Math.floor(spin)) % 4]!, sx: 0.6 + pulse * 0.4 + wild * 0.3, sz: 0.7 });
    for (let i = 0; i < 26; i++) {
      const side = i % 2 ? 1 : -1;
      const row = i >> 1;
      const x = side * (5.6 + (row % 3) * 1.7);
      const z = -8.6 + Math.floor(row / 3) * 2.6 + (row % 3) * 0.5;
      const hop = Math.abs(Math.sin((session.song / (60 / session.track.bpm)) * Math.PI + (row % 2) * 0.6)) * (0.25 + wild * 0.75) * (0.4 + session.energy * 0.6);
      fans[(i * 3 + row) % fans.length]!.put(x, -0.4 + hop, z, { ry: -side * 0.75 + Math.sin(time * 2 + i) * 0.15, rz: Math.sin(time * 4 + i) * 0.12 * (1 + wild), s: 1.15 });
    }
    for (let i = 0; i < 16; i++) {
      const side = i % 2 ? 1 : -1;
      const row = i >> 1;
      const [x, z] = [side * (10.5 + (row % 3) * 2.2), -19 + row * 2.7];
      if (row % 3 === 1) bits.coral.put(x, -0.4, z, { s: 1.5, color: look.trim });
      else bits.weed.put(x, -0.4, z, { rz: Math.sin(time * 1.3 + i) * 0.1, s: 1.25, color: look.weed });
    }
    for (let i = 0; i < 40; i++) bits.bubble.put(((i * 5.7) % 30) - 15 + Math.sin(time + i) * 0.4, (time * (0.8 + (i % 3) * 0.3) + i * 0.71) % 13, -22 + ((i * 3.3) % 22), { s: 0.5 + (i % 4) * 0.3 });
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, time, session, wild } = this;
    world.blend(MOODS[this.from % 6]!, MOODS[session.index % 6]!, this.mix);
    world.begin();
    this.hall(time);
    this.track();
    world.flush();
    this.sparks.render();
    this.dj.pose(time, this.pulse, wild);
    world.light(0, 0, -5);
    const jolt = this.shake.offset();
    const jx = jolt.x * 0.01;
    if (this.show) {
      const a = Math.sin(time * 0.3) * 5;
      world.aim(view, this.tall ? 52 : 42, [a, 5, 4.5], [0, 2.4, -9], true);
      return;
    }
    // Los cuatro carriles ocupan todo el ancho del móvil.
    if (this.tall) world.aim(view, 66, [jx, 8.4 + jolt.y * 0.01, 10.6], [jx, 0.6, -3.4], true);
    else world.aim(view, 46, [jx, 7 + jolt.y * 0.01, 11.6], [jx, 1.75, -4.2], true);
    this.overlay(ctx, view);
  }

  private overlay(ctx: CanvasRenderingContext2D, view: View) {
    const { session, world, time, label, banner } = this;
    const stamp = (value: string, x: number, y: number, size: number, color: string) => {
      ctx.lineJoin = 'round';
      ctx.lineWidth = size * 0.22;
      ctx.strokeStyle = DEEP;
      ctx.font = `${size}px 'Tilt Neon', system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeText(value, x, y);
      text(ctx, value, x, y, size, color);
    };
    // La luz del club: si se vacía, se acaba la sesión.
    const wide = Math.min(320, view.width - 48);
    const y = view.top + (this.api.party ? 50 : 16);
    const left = view.width / 2 - wide / 2;
    roundRect(ctx, left - 4, y - 10, wide + 8, 20, 10, DEEP);
    roundRect(ctx, left, y - 6, wide, 12, 6, '#3a3070');
    const energy = clamp(session.energy, 0, 1);
    if (energy > 0.03) roundRect(ctx, left, y - 6, wide * energy, 12, 6, session.fever > 0 ? LANES[Math.floor(time * 8) % 4]! : energy < 0.35 ? (time % 0.4 < 0.2 ? '#ff5a7a' : '#ffffff') : '#3de0c8');
    ctx.fillStyle = CREAM;
    ctx.beginPath();
    for (const [dx, dy] of [[4, -11], [-7, 2], [-1, 2], [-4, 11], [7, -2], [1, -2]] as const) ctx.lineTo(left - 14 + dx, y + dy);
    ctx.fill();
    // Botón de la fiebre, que se va llenando.
    const { x: bx, y: by } = this.button;
    const ready = session.charge >= 1;
    const beat = ready ? 1 + Math.sin(time * 9) * 0.06 : 1;
    circle(ctx, bx, by, 38 * beat, DEEP);
    circle(ctx, bx, by, 33 * beat, ready ? '#ff3d8b' : '#3a3070');
    const full = session.fever > 0 ? clamp(session.fever / 9, 0, 1) : session.charge;
    ctx.beginPath();
    ctx.arc(bx, by, 33 * beat, -Math.PI / 2, -Math.PI / 2 + full * Math.PI * 2);
    ctx.lineWidth = 7;
    ctx.strokeStyle = session.fever > 0 ? '#ffd23f' : ready ? '#ffffff' : '#ff3d8b';
    ctx.stroke();
    text(ctx, session.fever > 0 ? '×2' : 'FIEBRE', bx, by + 1, session.fever > 0 ? 24 : 14, CREAM);
    if (label.t > 0) {
      const at = world.project(view, laneX(label.lane), 1.6, RING);
      stamp(label.text, clamp(at.x, 62, view.width - 62), at.y - 26 - (0.5 - label.t) * 50, 24, label.color);
    }
    if (banner.t > 0) {
      ctx.save();
      ctx.globalAlpha = clamp(banner.t * 2.5, 0, 1);
      stamp(banner.text, view.width / 2, view.height * 0.4, Math.min(50, view.width / (banner.text.length * 0.62)), '#ffffff');
      ctx.restore();
    }
    const tip = session.index === 0 && time < 6 ? 'Toca el carril cuando la burbuja llegue a su aro' : session.index === 1 && this.mix < 1 ? 'Las burbujas con cola: mantén pulsado' : session.index === 2 && this.mix < 1 ? 'No toques las medusas moradas' : ready ? '¡Fiebre lista! Pulsa el botón o Espacio' : '';
    if (!tip) return;
    const span = Math.min(view.width - 16, tip.length * 9 + 36);
    const ty = y + 38;
    roundRect(ctx, view.width / 2 - span / 2, ty - 18, span, 36, 18, DEEP);
    roundRect(ctx, view.width / 2 - span / 2 + 3, ty - 15, span - 6, 30, 15, CREAM);
    text(ctx, tip, view.width / 2, ty + 1, Math.min(17, (span - 26) / (tip.length * 0.5)), DEEP);
  }
}
