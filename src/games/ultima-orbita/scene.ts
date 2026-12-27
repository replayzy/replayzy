import { BaseScene, clamp, damp, lerp, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { BAG } from './bag';
import { Comet, MOODS, Space, TONES, ZONES } from './models';
import { moonAt, orbitSpeed, OrbitSim, quickTime, ZONE } from './sim';
import type { OrbitEvent, Planet } from './sim';

const INK = '#1a1030';
const CREAM = '#fff4e0';
/** De unidades del simulador a metros. */
const K = 1 / 58;
const TAU = Math.PI * 2;

/** Eres un cometa: das vueltas a un planeta y te sueltas en el momento justo para caer en el siguiente. */
export class OrbitScene extends BaseScene {
  readonly sim: OrbitSim;
  readonly world = new Space();
  private readonly show: boolean;
  private readonly sparks: Sparks;
  private readonly comet: Comet;
  private readonly skin;
  private readonly trail: { x: number; y: number }[] = [];
  private readonly eye = { x: 0, y: -110 };
  private readonly counts = { gifts: 0, lavas: 0, skips: 0 };
  private streak = 0;
  private wave = { x: 0, y: 0, t: 1 };
  private note = { text: '', color: '', t: 0 };
  private banner = 2.4;
  private zone = 0;
  private mix = 1;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.sim = new OrbitSim(api.seed, { shield: show ? 3 : api.upgrade('shield'), life: api.upgrade('life'), magnet: api.upgrade('magnet') });
    this.sparks = new Sparks(this.world.scene, { max: 360 });
    this.skin = BAG.skins.find(({ id }) => id === api.skin) ?? BAG.skins[0]!;
    this.comet = new Comet(this.skin.id, ...this.skin.colors);
    this.world.scene.add(this.comet.group);
  }

  private get tall() { return this.api.view.height > this.api.view.width; }

  protected pointer({ type }: PointerInput) {
    if (type === 'down' && !this.show) this.sim.launch();
  }

  protected action(action: string, down: boolean) {
    if (action === 'launch' && down) this.sim.launch();
  }

  /** Si se soltara ahora, ¿llegaría al siguiente planeta? */
  private lined() {
    const { state } = this.sim;
    const next = state.planets[state.current + 1]!;
    const [dx, dy] = [-Math.sin(state.angle) * state.spin, Math.cos(state.angle) * state.spin];
    const eta = state.time + Math.hypot(next.x - state.x, next.y - state.y) / orbitSpeed(state.jumps);
    const [x, y] = [next.baseX + Math.sin(eta * next.swaySpeed + next.phase) * next.sway - state.x, next.y - state.y];
    return x * dx + y * dy > 0 && Math.abs(x * dy - y * dx) < next.ring * 0.72;
  }

  protected step(dt: number) {
    const { sim } = this;
    if (this.show && !sim.state.flying && sim.state.orbitTime > 0.4 && this.lined()) sim.launch();
    sim.update(dt);
    this.score = sim.state.score;
    for (const event of sim.events.splice(0)) this.react(event);
    if (this.show) sim.state.shield = 3;
  }

  private react(event: OrbitEvent) {
    const { api, sim: { state } } = this;
    const burst = (x: number, y: number, count: number, color: string[], speed: number) => this.sparks.burst(x * K, 0.2, y * K, { count, color, speed, size: 0.16, up: 2 });
    if (event.type === 'launch') {
      api.play('jump', 1.1);
      burst(state.x, state.y, 8, [...this.skin.colors], 3);
    } else if (event.type === 'dust') {
      api.play('coin', 1 + (state.dusts % 5) * 0.07);
      burst(event.x, event.y, 6, ['#ffe45a', '#ffffff'], 3);
    } else if (event.type === 'gift') {
      this.counts.gifts += 1;
      api.play('catch');
      this.note = { text: event.gift.kind === 'shield' ? '¡Escudo!' : '¡Tiempo parado!', color: '#8af0ff', t: 1.2 };
      burst(event.gift.x, event.gift.y, 18, ['#5ad8ff', '#ffffff'], 5);
    } else if (event.type === 'saved') {
      api.play('bounce', 0.8);
      this.shake.add(8);
      this.trail.length = 0;
      this.note = { text: '¡Salvado!', color: '#8af0ff', t: 1.2 };
    } else if (event.type === 'capture') {
      const { planet, points, quick, skipped } = event;
      if (quick) this.streak = Math.max(this.streak, state.streak);
      if (planet.kind === 'lava') this.counts.lavas += 1;
      this.counts.skips += skipped;
      this.wave = { x: planet.x, y: planet.y, t: 0 };
      this.note = { text: skipped ? `¡Te saltas ${skipped}! +${points}` : quick ? `Rápido ×${state.streak + 1}  +${points}` : `+${points}`, color: skipped ? '#ff9aff' : quick ? '#ffe45a' : '#ffffff', t: 0.9 };
      api.play(quick ? 'boost' : 'catch', 1 + Math.min(state.streak, 6) * 0.08);
      burst(state.x, state.y, quick ? 20 : 10, [this.tone(planet), '#ffffff'], quick ? 6 : 4);
    } else this.lose(event.reason);
  }

  private lose(reason: 'void' | 'collapse' | 'rock') {
    const { api, sim: { state }, streak } = this;
    api.play('lose');
    this.shake.add(14);
    this.sparks.burst(state.x * K, 0.2, state.y * K, { count: 40, color: [...this.skin.colors, '#ffffff'], speed: 7, size: 0.2, up: 4 });
    this.end(reason === 'collapse' ? 'El planeta se apagó' : reason === 'rock' ? 'Choque estelar' : 'Perdido en el espacio', {
      delay: 1.3, score: state.score, detail: state.jumps < 4 ? 'Suéltate cuando los puntos se pongan verdes.' : undefined,
      stats: [{ label: 'Planetas', value: String(state.jumps) }, { label: 'Zona', value: ZONES[this.zone % 6]! }, { label: 'Mejor racha', value: String(streak) }],
      coins: 2 + Math.floor(state.jumps * 0.7) + Math.floor(state.dusts / 3) + api.upgrade('coin') * 4,
      counts: { ...this.counts, jumps: state.jumps, dusts: state.dusts, far: state.current, streak },
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    const { sim: { state }, eye, trail } = this;
    if (state.lost) trail.shift();
    else trail.push({ x: state.x, y: state.y });
    if (trail.length > 46) trail.shift();
    const [planet, next] = [state.planets[state.current]!, state.planets[state.current + 1]!];
    eye.x = damp(eye.x, (planet.x + next.x) * 0.24, 3, dt);
    eye.y = damp(eye.y, lerp(planet.y, next.y, 0.5), 3.4, dt);
    this.wave.t = Math.min(1, this.wave.t + dt * 2);
    this.note.t -= dt;
    this.banner -= dt;
    this.mix = Math.min(1, this.mix + dt * 0.6);
    const zone = Math.floor(state.current / ZONE);
    if (zone !== this.zone) {
      this.zone = zone;
      this.mix = 0;
      this.banner = 2.4;
      this.api.play('lap');
    }
  }

  override hud() {
    const { sim: { state } } = this;
    return [{ label: 'Puntos', value: String(state.score) }, { label: ZONES[this.zone % 6]!, value: `Planeta ${state.current + 1}` }, { label: 'Racha', value: state.streak ? `×${state.streak + 1}` : '–', hot: state.streak > 1 }];
  }

  private tone(planet: Planet) {
    if (planet.kind === 'lava') return '#6a2434';
    if (planet.kind === 'star') return '#ffc62a';
    const tones = TONES[Math.floor(this.sim.state.planets.indexOf(planet) / ZONE) % 6]!;
    return tones[planet.look % tones.length]!;
  }

  private planets(time: number) {
    const { sim: { state }, world: { bits } } = this;
    const lined = !state.flying && !state.lost && this.lined();
    for (const [i, planet] of state.planets.entries()) {
      if (i < state.current - 3 || i > state.current + 6) continue;
      const here = i === state.current;
      const faded = i < state.current ? Math.max(0, 1 - (state.current - i) * 0.25) : 1;
      const [x, z] = [planet.x * K, planet.y * K];
      const s = planet.body * K * (here ? 1 + Math.sin(time * 5) * 0.02 : 1) * (here && planet.life < 0.3 ? 0.94 + Math.sin(time * 30) * 0.05 : 1) * (0.6 + faded * 0.4) * (state.lost && here ? 0.5 : 1);
      const color = i < state.current ? '#5a5070' : this.tone(planet);
      const spin = { ry: time * 0.35 + planet.phase, rz: 0.3 };
      bits.globe.put(x, 0, z, { s, color });
      if (planet.kind === 'gas') {
        bits.bands.put(x, 0, z, { s, rz: 0.3, color: '#ffffff' });
        bits.ring.put(x, 0, z, { s: s * 0.98, rx: 0.45, rz: 0.25, color });
      } else if (planet.kind === 'lava') bits.cracks.put(x, 0, z, { s: s * (1 + Math.sin(time * 5) * 0.015), ...spin });
      else if (planet.kind === 'star') bits.spikes.put(x, 0, z, { s: s * (1 + Math.sin(time * 6 + i) * 0.04), ...spin });
      else (planet.look % 2 ? bits.crater : bits.land).put(x, 0, z, { s, ...spin, color: planet.look % 2 ? '#fff4e0' : ['#ffffff', '#ffe8a0', '#a8ffb8'][planet.look % 3]! });
      // La cara mira siempre a la cámara, que está arriba y delante.
      (planet.visited && i >= state.current ? bits.awake : bits.asleep).put(x, 0, z, { s: s * 1.04, rx: -0.98 });
      if (planet.kind === 'moon') {
        const moon = moonAt(planet, state.time);
        if (!planet.visited) bits.moon.put(moon.x * K, 0, moon.y * K, { ry: time });
      }
      const ring = planet.ring * K;
      if (here && !state.lost) {
        const live = Math.ceil(planet.life * 48);
        for (let k = 0; k < live; k++) {
          const a = (k / 48) * TAU - Math.PI / 2;
          bits.life.put(x + Math.cos(a) * ring, -0.05, z + Math.sin(a) * ring, { ry: -a + Math.PI / 2, sx: ring / 1.7, color: state.clock > 0 ? '#8af0ff' : planet.life < 0.3 ? '#ff5a5a' : planet.life < 0.6 ? '#ffc62a' : '#7af08a' });
        }
      } else if (i > state.current) for (let k = 0; k < 36; k++) {
        const a = (k / 36) * TAU + time * 0.2;
        bits.dot.put(x + Math.cos(a) * ring, -0.05, z + Math.sin(a) * ring, { s: i === state.current + 1 ? 1 : 0.6, color: i === state.current + 1 ? (lined ? '#8aff9a' : '#ffffff') : '#a898d8' });
      }
    }
    if (!state.flying && !state.lost) {
      const [dx, dy] = [-Math.sin(state.angle) * state.spin, Math.cos(state.angle) * state.spin];
      for (let k = 1; k < 12; k++) bits.dot.put((state.x + dx * k * 17) * K, 0, (state.y + dy * k * 17) * K, { s: 1.5 - k * 0.09, color: lined ? '#8aff9a' : '#ffe08a' });
    }
    if (this.wave.t < 1) for (let k = 0; k < 28; k++) {
      const a = (k / 28) * TAU;
      const r = (0.8 + this.wave.t * 1.6) * 1.4;
      bits.dot.put(this.wave.x * K + Math.cos(a) * r, 0, this.wave.y * K + Math.sin(a) * r, { s: 1.8 * (1 - this.wave.t), color: '#ffffff' });
    }
  }

  private sky(time: number) {
    const { sim: { state }, world: { bits }, eye, skin, trail } = this;
    const near = (y: number) => Math.abs(y - eye.y) < 900;
    for (const { x, y, taken } of state.dust) if (!taken && near(y)) bits.star.put(x * K, Math.sin(time * 3 + x) * 0.08, y * K, { ry: time * 1.5 + x, s: 0.62 });
    for (const { x, y, taken, kind } of state.gifts) {
      if (taken || !near(y)) continue;
      const bob = Math.sin(time * 3) * 0.1;
      bits.orb.put(x * K, bob, y * K, { color: kind === 'shield' ? '#5ad8ff' : '#ffd23f', s: 1.15 + Math.sin(time * 5) * 0.05 });
      bits[kind].put(x * K, bob, y * K, { rx: -0.9, rz: Math.sin(time * 2) * 0.15, s: 1.1 });
    }
    for (const { x, y, size, gone } of state.rocks) if (!gone && near(y)) bits.rock.put(x * K, 0, y * K, { s: size * K * 1.15, ry: time * 0.7 + x, rx: time * 0.5 });
    for (const [i, { x, y }] of trail.entries()) {
      const t = i / trail.length;
      bits.tail.put(x * K, -0.03, y * K, { s: 0.04 + t * t * 0.24, color: skin.colors[skin.id === 'nova' ? (i >> 2) % 2 : t > 0.6 ? 0 : 1] });
    }
    // Estrellas y nubes de fondo, con distinta profundidad.
    const cz = eye.y * K;
    for (let i = 0; i < 150; i++) {
      const mix = Math.abs(Math.sin(i * 57.3) * 3758.5) % 1;
      const deep = 4 + (i % 4) * 2.5;
      const span = 46;
      const z = cz - 6 + (((((i * 3.71 - cz * (1 - deep * 0.06)) % span) + span) % span) - span / 2);
      bits.far.put((mix - 0.5) * 52, -deep, z, { s: 0.6 + (i % 5) * 0.3 + Math.sin(time * 2 + i) * 0.2, color: i % 7 ? '#ffffff' : '#ffd8a0' });
    }
    const tones = TONES[this.zone % 6]!;
    for (let i = 0; i < 9; i++) {
      const span = 45;
      const z = cz - 6 + (((((i * 5.3 - cz * 0.4) % span) + span) % span) - span / 2);
      bits.cloud.put(Math.sin(i * 2.7) * 10, -9, z, { color: tones[i % 5]!, s: 1.2 + (i % 3) * 0.4, ry: i });
    }
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, time, sim: { state }, eye, comet } = this;
    world.blend(MOODS[Math.max(0, this.zone - 1) % 6]!, MOODS[this.zone % 6]!, this.mix);
    world.begin();
    this.planets(time);
    this.sky(time);
    if (state.shield > 0 && !state.lost) world.bits.bubble.put(state.x * K, 0.05, state.y * K, { s: 1 + Math.sin(time * 4) * 0.04 });
    world.flush();
    this.sparks.render();
    comet.group.visible = !state.lost;
    comet.group.position.set(state.x * K, 0.05, state.y * K);
    comet.group.rotation.set(-0.98, 0, state.flying ? -Math.atan2(state.vx, -state.vy) * 0.35 : Math.sin(time * 6) * 0.12);
    comet.group.scale.setScalar(state.flying ? 1.05 : 0.95);
    const [x, z] = [eye.x * K, eye.y * K];
    world.light(x, 0, z);
    const jolt = this.shake.offset();
    const jx = jolt.x * 0.01;
    if (this.show) {
      const a = Math.sin(time * 0.2) * 0.4;
      world.aim(view, 40, [x + Math.sin(a) * 6, this.tall ? 11 : 7.5, z + (this.tall ? 8 : 7)], [x, 0, z], true);
      return;
    }
    const far = this.tall ? 1.42 : 1;
    world.aim(view, 46, [x + jx, 9.6 * far + jolt.y * 0.01, z + 5.8 * far], [x + jx, 0, z - (this.tall ? 0.5 : 0.35)], true);
    this.overlay(ctx, view);
  }

  private overlay(ctx: CanvasRenderingContext2D, view: View) {
    const { sim: { state }, world, note, banner, time } = this;
    const stamp = (value: string, x: number, y: number, size: number, color: string) => {
      ctx.lineJoin = 'round';
      ctx.lineWidth = size * 0.2;
      ctx.strokeStyle = INK;
      ctx.font = `${size}px 'Righteous', system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeText(value, x, y);
      text(ctx, value, x, y, size, color);
    };
    if (note.t > 0) {
      const at = world.project(view, state.x * K, 0.6, state.y * K);
      stamp(note.text, clamp(at.x, 90, view.width - 90), at.y - 34 + note.t * 20, 25, note.color);
    }
    if (banner > 0 && this.zone > 0) {
      ctx.save();
      ctx.globalAlpha = clamp(banner * 2, 0, 1);
      stamp(ZONES[this.zone % 6]!, view.width / 2, view.height * 0.3, 44, '#ffffff');
      ctx.restore();
    }
    for (let i = 0; i < state.shield; i++) {
      const [x, y] = [30 + i * 30, view.top + (this.api.party ? 58 : 26)];
      ctx.beginPath();
      ctx.moveTo(x - 11, y - 11);
      ctx.lineTo(x + 11, y - 11);
      ctx.quadraticCurveTo(x + 11, y + 6, x, y + 13);
      ctx.quadraticCurveTo(x - 11, y + 6, x - 11, y - 11);
      ctx.fillStyle = '#5ad8ff';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
    const slow = state.jumps > 0 && !state.flying && state.orbitTime < quickTime(state);
    if (slow && state.jumps < 12) stamp('¡Rápido!', view.width / 2, view.height - view.bottom - 34, 22, '#ffe45a');
    const kind = state.planets[state.current + 1]!.kind;
    const tip = state.jumps < 2 ? 'Toca cuando los puntos se pongan verdes' : state.jumps < 26 && kind === 'lava' ? 'Lava: vale más, pero se apaga antes' : state.jumps < 26 && kind === 'star' ? 'Estrella: te lanza más deprisa' : state.jumps < 40 && kind === 'moon' ? 'Cuidado con su luna' : '';
    if (!tip || time < 0.3) return;
    const span = Math.min(view.width - 16, tip.length * 9.6 + 36);
    const y = view.top + (this.api.party ? 92 : 32);
    roundRect(ctx, view.width / 2 - span / 2, y - 19, span, 38, 19, INK);
    roundRect(ctx, view.width / 2 - span / 2 + 3, y - 16, span - 6, 32, 16, CREAM);
    text(ctx, tip, view.width / 2, y + 1, Math.min(18, (span - 26) / (tip.length * 0.5)), INK);
  }
}
