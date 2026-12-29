import { BaseScene, clamp, damp, lerp } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Dust, label, Notes } from '@/game-kit/studio';
import { BAG } from './bag';
import { Comet, FACE, MOODS, Space, TONES, ZONES } from './models';
import { moonAt, orbitSpeed, OrbitSim, quickTime, ZONE } from './sim';
import type { OrbitEvent, Planet } from './sim';

const TYPE = { family: "'Barlow Condensed'" };
const GOOD = '#8fe0a4';
/** De unidades del simulador a metros. */
const K = 1 / 58;

/** Eres un cometa: das vueltas a un planeta y te sueltas en el momento justo para caer en el siguiente. */
export class OrbitScene extends BaseScene {
  readonly sim: OrbitSim;
  readonly world: Space;
  private readonly show: boolean;
  private readonly sparks: Dust;
  private readonly notes = new Notes();
  private readonly comet: Comet;
  private readonly skin;
  private readonly trail: { x: number; y: number }[] = [];
  private readonly eye = { x: 0, y: -110 };
  private readonly counts = { gifts: 0, lavas: 0, skips: 0 };
  private streak = 0;
  private wave = { x: 0, y: 0, t: 1 };
  private banner = 2.4;
  private zone = 0;
  private mix = 1;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.sim = new OrbitSim(api.seed, { shield: show ? 3 : api.upgrade('shield'), life: api.upgrade('life'), magnet: api.upgrade('magnet') });
    this.skin = BAG.skins.find(({ id }) => id === api.skin) ?? BAG.skins[0]!;
    this.comet = new Comet(this.skin.id, ...this.skin.colors);
    this.world = new Space(this.comet);
    this.sparks = new Dust(this.world.scene, 420, 0, 1.4, true);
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
    const burst = (x: number, y: number, count: number, color: string[], speed: number) => this.sparks.burst(x * K, 0.2, y * K, { count, color, speed: speed * 0.45, size: 0.13, grow: -0.05, life: 0.9, up: 0.4, alpha: 0.9 });
    if (event.type === 'launch') {
      api.play('jump', 1.1);
      burst(state.x, state.y, 8, [...this.skin.colors], 3);
    } else if (event.type === 'dust') {
      api.play('coin', 1 + (state.dusts % 5) * 0.07);
      burst(event.x, event.y, 6, ['#ffe0a8', '#ffffff'], 3);
    } else if (event.type === 'gift') {
      this.counts.gifts += 1;
      api.play('catch');
      this.notes.say(event.gift.kind === 'shield' ? 'Escudo listo' : 'Tiempo parado', '#a8dcf4');
      burst(event.gift.x, event.gift.y, 18, ['#7cc8f0', '#ffffff'], 5);
    } else if (event.type === 'saved') {
      api.play('bounce', 0.8);
      this.shake.add(8);
      this.trail.length = 0;
      this.notes.say('El escudo te ha salvado', '#a8dcf4');
    } else if (event.type === 'capture') {
      const { planet, points, quick, skipped } = event;
      if (quick) this.streak = Math.max(this.streak, state.streak);
      if (planet.kind === 'lava') this.counts.lavas += 1;
      this.counts.skips += skipped;
      this.wave = { x: planet.x, y: planet.y, t: 0 };
      this.notes.say(skipped ? `Te saltas ${skipped}  +${points}` : quick ? `Rápido ×${state.streak + 1}  +${points}` : `+${points}`, skipped ? '#f4b078' : quick ? '#f4dca0' : '#ffffff', 1);
      api.play(quick ? 'boost' : 'catch', 1 + Math.min(state.streak, 6) * 0.08);
      burst(state.x, state.y, quick ? 20 : 10, [this.tone(planet), '#ffffff'], quick ? 6 : 4);
    } else this.lose(event.reason);
  }

  private lose(reason: 'void' | 'collapse' | 'rock') {
    const { api, sim: { state }, streak } = this;
    api.play('lose');
    this.shake.add(14);
    this.sparks.burst(state.x * K, 0.2, state.y * K, { count: 40, color: [...this.skin.colors, '#ffffff'], speed: 3, size: 0.2, grow: 0.1, life: 1.3, up: 0.8, alpha: 0.9 });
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
    this.notes.update(dt);
    const { sim: { state }, eye, trail } = this;
    if (state.lost) trail.shift();
    else trail.push({ x: state.x, y: state.y });
    if (trail.length > 46) trail.shift();
    const [planet, next] = [state.planets[state.current]!, state.planets[state.current + 1]!];
    eye.x = damp(eye.x, (planet.x + next.x) * 0.24, 3, dt);
    eye.y = damp(eye.y, lerp(planet.y, next.y, 0.5), 3.4, dt);
    this.wave.t = Math.min(1, this.wave.t + dt * 2);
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
    if (planet.kind === 'lava') return '#ff8a4a';
    if (planet.kind === 'star') return '#ffd890';
    const tones = TONES[Math.floor(this.sim.state.planets.indexOf(planet) / ZONE) % 6]!;
    return tones[planet.look % tones.length]!;
  }

  private planets(time: number) {
    const { sim: { state }, world, world: { bits } } = this;
    const lined = !state.flying && !state.lost && this.lined();
    for (const [i, planet] of state.planets.entries()) {
      if (i < state.current - 3 || i > state.current + 6) continue;
      const here = i === state.current;
      const [x, z] = [planet.x * K, planet.y * K];
      const s = planet.body * K * (planet.kind === 'gas' ? 1 : 1.2);
      // Lo que queda atrás se apaga, y el planeta en el que estás también, según se acaba su tiempo.
      const lit = i < state.current ? 0.3 : here ? (state.lost ? 0.25 : clamp(0.35 + planet.life * 1.4, 0, 1)) : 1;
      const dim = (color: string) => this.shade(color, lit);
      const tilt = { rx: 0.34 + (planet.look % 7) * 0.07, ry: ((planet.look % 11) - 5) * 0.09, rz: -time * 0.12 - planet.phase };
      if (planet.kind === 'gas') {
        const lean = { rx: 1.02, ry: planet.look % 2 ? 0.42 : -0.34 };
        bits.gas.put(x, 0, z, { s, ...lean, color: dim(this.tone(planet)) });
        bits.ring.put(x, 0, z, { s, ...lean, color: dim('#ffffff') });
        bits.air.put(x, 0, z, { s, color: dim(this.shade(this.tone(planet), 0.5)) });
      } else if (planet.kind === 'lava' && lit > 0.3) {
        bits.lava.put(x, 0, z, { s, ...tilt });
        bits.glow.put(x, -0.2, z, { s: s * 2, rx: FACE, color: '#5c1c08' });
      } else if (planet.kind === 'star') {
        bits.star.put(x, 0, z, { s, ...tilt, color: dim('#ffffff') });
        bits.glow.put(x, 0.1, z, { s: s * (3.4 + Math.sin(time * 1.7 + i) * 0.12), rx: FACE, color: dim('#c86a24') });
      } else {
        const kind = planet.kind === 'lava' ? 'bare' : i === 0 ? 'ocean' : (['bare', 'desert', 'ocean', 'desert', 'ice', 'bare'] as const)[planet.look % 6]!;
        bits[kind].put(x, 0, z, { s, ...tilt, color: dim(kind === 'ocean' ? '#ffffff' : kind === 'ice' ? '#e8f0f4' : planet.kind === 'lava' ? '#584c48' : this.tone(planet)) });
        if (kind === 'ocean' && lit > 0.3) bits.weather.put(x, 0, z, { s, ...tilt, rz: tilt.rz - time * 0.05 });
        if (kind !== 'bare') bits.air.put(x, 0, z, { s, color: dim(kind === 'desert' ? '#7a5038' : '#4c8cc4') });
      }
      if (planet.kind === 'moon' && !planet.visited) {
        const moon = moonAt(planet, state.time);
        bits.moon.put(moon.x * K, 0, moon.y * K, { rx: 0.5, rz: -time * 0.4 });
      }
      const ring = planet.ring * K;
      if (here && !state.lost) world.circle(x, z, ring, state.clock > 0 ? '#8cd0f0' : planet.life < 0.3 ? '#f0604c' : planet.life < 0.6 ? '#f0b458' : '#f4f1ea', { life: planet.life, thick: 0.028 });
      else if (i > state.current) world.circle(x, z, ring, i === state.current + 1 && lined ? GOOD : '#dfe6ea', { alpha: i === state.current + 1 ? 0.85 : 0.32, dashes: 40, spin: time * 0.012, thick: 0.016 });
    }
    if (!state.flying && !state.lost) {
      const [dx, dy] = [-Math.sin(state.angle) * state.spin, Math.cos(state.angle) * state.spin];
      for (let k = 2; k < 13; k++) bits.dot.put((state.x + dx * k * 16) * K, 0, (state.y + dy * k * 16) * K, { s: 1.15 - k * 0.055, color: this.shade(lined ? GOOD : '#ffffff', 1.1 - k * 0.06) });
    }
    // Onda al entrar en órbita.
    if (this.wave.t < 1) world.circle(this.wave.x * K, this.wave.y * K, 1.1 + (1 - (1 - this.wave.t) ** 3) * 1.5, '#ffffff', { alpha: (1 - this.wave.t) * 0.6, thick: 0.02 });
  }

  /** Color más o menos iluminado. */
  private shade(color: string, k: number) {
    const n = Number.parseInt(color.slice(1), 16);
    return `#${[n >> 16, (n >> 8) & 255, n & 255].map((c) => Math.round(clamp(c * k, 0, 255)).toString(16).padStart(2, '0')).join('')}`;
  }

  private sky(time: number) {
    const { sim: { state }, world: { bits }, eye } = this;
    const near = (y: number) => Math.abs(y - eye.y) < 900;
    for (const { x, y, taken } of state.dust) if (!taken && near(y)) bits.glint.put(x * K, 0, y * K, { rx: FACE, s: 0.3 + Math.sin(time * 2.4 + x) * 0.03, color: '#ffdc9c' });
    for (const { x, y, taken, kind } of state.gifts) {
      if (taken || !near(y)) continue;
      bits[kind].put(x * K, 0, y * K, { rx: FACE, rz: Math.sin(time * 0.8 + x) * 0.16 });
      bits.glow.put(x * K, -0.2, y * K, { rx: FACE, s: 0.95, color: kind === 'shield' ? '#1c4c68' : '#684414' });
    }
    for (const { x, y, size, gone } of state.rocks) if (!gone && near(y)) bits.rockA.put(x * K, 0, y * K, { s: size * K * 1.15, ry: time * 0.4 + x, rx: time * 0.3 });
    // Escombros lejanos, muy por debajo del camino.
    const cz = eye.y * K;
    for (let i = 0; i < 34; i++) {
      const span = 44;
      const z = cz - 6 + (((((i * 5.17 - cz) % span) + span) % span) - span / 2);
      bits[i % 2 ? 'rockA' : 'rockB'].put(((Math.sin(i * 57.3) * 3758.5) % 1) * 18, -5 - (i % 6) * 1.7, z, { s: 0.05 + ((i * 7) % 11) ** 2 * 0.0026, ry: time * 0.1 + i, rx: time * 0.07 + i * 2, color: '#4c5054' });
    }
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, time, sim: { state }, eye, comet } = this;
    const from = Math.max(0, this.zone - 1) % 6;
    world.blend(MOODS[from]!, MOODS[this.zone % 6]!, this.mix);
    world.tint(from, this.zone % 6, this.mix);
    world.begin(eye.x * K, eye.y * K, time);
    this.planets(time);
    this.sky(time);
    const [cx, cz] = [state.x * K, state.y * K];
    if (!state.lost) {
      const [a, b] = this.skin.colors;
      world.bits.glow.put(cx, 0.12, cz, { rx: FACE, s: 1 + Math.sin(time * 5) * 0.03, color: this.shade(b, 1) });
      world.bits.glow.put(cx, 0.14, cz, { rx: FACE, s: 0.55, color: this.shade(a, 1.1) });
      if (state.shield > 0) world.bits.bubble.put(cx, 0.05, cz, { color: '#6cb8e4' });
    }
    world.flush();
    this.sparks.render();
    comet.group.visible = !state.lost;
    comet.group.position.set(cx, 0.05, cz);
    comet.group.rotation.set(time * 0.5, time * 0.8, 0);
    comet.tail.draw(this.trail, K, time);
    const [x, z] = [eye.x * K, eye.y * K];
    world.light(x, 0, z);
    const jolt = this.shake.offset();
    const jx = jolt.x * 0.01;
    if (this.show) {
      const a = Math.sin(time * 0.2) * 0.4;
      world.aim(view, 40, [x - (this.tall ? 0 : 2) + Math.sin(a) * 2, this.tall ? 13 : 8.4, z + (this.tall ? 7.4 : 5.4)], [x - (this.tall ? 0 : 2), 0, z], true);
      return;
    }
    const far = this.tall ? 1.42 : 1;
    world.aim(view, 46, [x + jx, 9.6 * far + jolt.y * 0.01, z + 5.8 * far], [x + jx, 0, z - (this.tall ? 0.5 : 0.35)], true);
    this.overlay(ctx, view);
  }

  private overlay(ctx: CanvasRenderingContext2D, view: View) {
    const { sim: { state }, world, banner, time } = this;
    const print = (value: string, x: number, y: number, size: number, color: string, alpha = 1) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.shadowColor = 'rgb(0 0 0 / .8)';
      ctx.shadowBlur = size * 0.5;
      label(ctx, value, x, y, size, color, TYPE);
      ctx.restore();
    };
    const at = world.project(view, state.x * K, 0.6, state.y * K);
    this.notes.render(ctx, clamp(at.x, 90, view.width - 90), Math.max(view.top + 70, at.y - 52), 23, TYPE);
    if (banner > 0 && this.zone > 0) print(ZONES[this.zone % 6]!, view.width / 2, view.height * 0.3, 42, '#ffffff', clamp(banner * 2, 0, 1));
    for (let i = 0; i < state.shield; i++) {
      const [x, y] = [28 + i * 24, view.top + (this.api.party ? 58 : 26)];
      ctx.beginPath();
      ctx.moveTo(x, y - 10);
      ctx.lineTo(x + 8, y - 7);
      ctx.quadraticCurveTo(x + 8, y + 5, x, y + 10);
      ctx.quadraticCurveTo(x - 8, y + 5, x - 8, y - 7);
      ctx.closePath();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = '#a8dcf4';
      ctx.stroke();
    }
    const slow = state.jumps > 0 && !state.flying && state.orbitTime < quickTime(state);
    if (slow && state.jumps < 12) print('Salta ya: cuenta como rápido', view.width / 2, view.height - view.bottom - 34, 20, '#f4dca0');
    const kind = state.planets[state.current + 1]!.kind;
    const tip = state.jumps < 2 ? 'Toca cuando los puntos se pongan verdes' : state.jumps < 26 && kind === 'lava' ? 'Lava: vale más, pero se apaga antes' : state.jumps < 26 && kind === 'star' ? 'Estrella: te lanza más deprisa' : state.jumps < 40 && kind === 'moon' ? 'Cuidado con su luna' : '';
    if (!tip || time < 0.3) return;
    print(tip, view.width / 2, view.top + (this.api.party ? 92 : 32), Math.min(21, view.width / 17), '#f4f1ea');
  }
}
