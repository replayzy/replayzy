import { BaseScene, clamp, damp, rivalFace, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { FEET, Flight } from './flight';
import type { FlightEvent } from './flight';
import { LANDS, Lander, Moon, MOODS } from './models';
import { LEVELS, MOONS } from './levels';
import { fly } from './pilot';

const GREEN = '#5dff8f';
const BLACK = '#04140a';
const RED = '#ff6a5a';
const SUITS = ['#ff9ad0', '#8ad8ff', '#ffe04a', '#a0f0a0', '#ffb06a', '#d0b0ff'] as const;
const hash = (n: number) => Math.abs(Math.sin(n * 91.7) * 43758.5) % 1;

/** Rescate espacial: recoge a la tripulación de cada plataforma y vuelve a la base. */
export class AlunizajeScene extends BaseScene {
  readonly sim: Flight;
  readonly world: Moon;
  private readonly ship: Lander;
  private readonly sparks: Sparks;
  private readonly show: boolean;
  private aim = { x: 0, on: false };
  private eye = { x: 10, y: 30, far: 40 };
  private hum = 0;
  private runner: { x: number; y: number; t: number; tone: number } | null = null;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    const level = LEVELS.find((item) => item.id === api.level) ?? LEVELS[0]!;
    this.sim = new Flight(show ? LEVELS[2]! : level, Object.fromEntries(['fuel', 'power', 'legs', 'hull'].map((id) => [id, api.upgrade(id)])));
    this.world = new Moon(this.sim);
    this.ship = new Lander(api.skin);
    this.sparks = new Sparks(this.world.scene, { max: 360, gravity: this.sim.level.gravity });
    this.world.scene.add(this.ship.group);
  }

  /** Mantener pulsado enciende el motor y la nave se inclina hacia el dedo. */
  protected pointer({ type, x }: PointerInput) {
    if (type === 'down') this.aim = { x, on: true };
    else if (type === 'move') this.aim.x = x;
    else this.aim.on = false;
  }

  protected step(dt: number) {
    const { api, sim } = this;
    if (this.show) {
      fly(sim);
      sim.hull = 3;
    } else {
      sim.turn = Number(api.isHeld('right')) - Number(api.isHeld('left'));
      sim.burn = api.isHeld('up') || this.aim.on;
      if (this.aim.on) sim.turn = clamp((clamp((this.aim.x / api.view.width - 0.5) * 1.7, -0.6, 0.6) - sim.tilt) * 8, -1, 1);
    }
    sim.step(dt);
    if (sim.thrust > 0.2 && sim.state === 'fly') {
      this.hum -= dt;
      if (this.hum <= 0) {
        api.play('tap', 0.35);
        this.hum = 0.1;
        const [x, y] = [sim.x - Math.sin(sim.tilt) * 2, sim.y - Math.cos(sim.tilt) * 2];
        this.sparks.burst(x, y, 0, { count: 2, color: ['#ffe08a', '#ff8a2a'], speed: 1.6, size: 0.3, up: -5 });
        // Cerca del suelo levanta polvo.
        const floor = sim.ground(sim.x);
        if (sim.y - floor < 6) this.sparks.burst(sim.x, floor + 0.2, 0.5, { count: 4, color: [...LANDS[sim.level.moon]!.ground], speed: 5, size: 0.34, up: 1.5 });
      }
    }
    for (const event of sim.events.splice(0)) this.react(event);
  }

  private react({ type, x, y, value = 0 }: FlightEvent) {
    const { api, sparks, sim } = this;
    const { view } = api;
    const pop = (message: string, color: string, size: number) => {
      const spot = this.world.project(view, x, y + 3.4, 0);
      this.popups.add(clamp(spot.x, 150, view.width - 150), clamp(spot.y, 90, view.height - 60), message, color, size);
    };
    const land = LANDS[sim.level.moon]!;
    if (type === 'land') {
      api.play('bounce', 0.7);
      sparks.burst(x, y, 0.4, { count: 14, color: [...land.ground], speed: 5, size: 0.36, up: 2 });
      pop(value < 2.2 ? '¡Como una pluma!' : value < 3.6 ? 'Buena toma' : 'Un poco brusco', value < 3.6 ? GREEN : '#ffe08a', 30);
      if (sim.rest?.waiting) this.runner = { x: x + (sim.rest.x + sim.rest.w * 0.32 > x + 1 ? sim.rest.w * 0.32 : -sim.rest.w * 0.32), y, t: 0, tone: sim.aboard };
    } else if (type === 'board') { api.play('catch'); pop('¡A bordo! +45', GREEN, 30); this.runner = null; }
    else if (type === 'gem') { api.play('coin', 1 + sim.counts.gems * 0.15); pop(`Cristal ${sim.counts.gems}/3`, '#8af0ff', 30); sparks.burst(x, y, 0, { count: 22, color: ['#8af0ff', '#ffffff'], speed: 7, size: 0.28, up: 3 }); }
    else if (type === 'missing') { api.play('hit', 1.4); pop('¡Aún falta gente por recoger!', '#ffe08a', 28); }
    else if (type === 'bump' || type === 'rock') { api.play('hit'); this.shake.add(14); pop(type === 'rock' ? '¡Meteorito!' : '¡Clonc!', RED, 34); sparks.burst(x, y - 1, 0.5, { count: 18, color: ['#ffe08a', '#c8d0e4'], speed: 8, size: 0.26, up: 4 }); }
    else if (type === 'burst') { api.play('hit', 0.6); sparks.burst(x, y, 0.5, { count: 14, color: ['#ff8a2a', '#8a6a5a'], speed: 7, size: 0.4, up: 5 }); }
    else if (type === 'crash') {
      api.play('hit', 0.6);
      this.shake.add(24);
      sparks.burst(x, y, 0, { count: 80, color: ['#ff8a2a', '#ffe08a', '#c8d0e4', '#ffffff'], speed: 14, size: 0.5, up: 8 });
      this.finale(false);
    } else if (type === 'win') { api.play('win'); sparks.burst(x, y + 3, 0, { count: 70, color: ['#ff9ad0', '#8ad8ff', '#ffe04a', GREEN], speed: 12, size: 0.36, up: 9 }); this.finale(true); }
  }

  private finale(won: boolean) {
    const { sim } = this;
    const { counts, level, armor, hull } = sim;
    const clean = hull === armor;
    const stars = won ? 1 + Number(counts.gems === 3) + Number(clean) : 0;
    const coins = counts.crew * (5 + this.api.upgrade('pay') * 2) + counts.gems * 3 + (won ? 10 + level.moon * 5 : 0);
    this.end(won ? '¡Todos en casa!' : counts.crew > 0 ? 'Rescate fallido' : 'Contacto… demasiado contacto', {
      delay: 1.7, outcome: won ? 'won' : 'lost', stars, coins,
      counts: { ...counts, clean: Number(won && clean), perfect: Number(stars === 3), moon: level.moon + 1, final: Number(won && level.id === '16') },
      detail: won ? (stars === 3 ? undefined : counts.gems < 3 ? 'Los 3 cristales dan otra estrella.' : 'Vuelve sin ningún golpe para la tercera estrella.') : sim.fuel <= 0 ? 'Sin combustible: usa el motor a toques cortos.' : 'Baja a toques: la guía se pone verde cuando vas a buena velocidad.',
      stats: [{ label: 'Rescatados', value: `${counts.crew}/${level.crew}` }, { label: 'Cristales', value: `${counts.gems}/3` }, { label: 'Combustible', value: `${Math.round(sim.fuel)} %` }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    const { sim, eye } = this;
    if (this.runner) this.runner.t += dt;
    const high = sim.y - sim.ground(sim.x);
    eye.x = damp(eye.x, sim.x + clamp(sim.vx, -7, 7) * 0.5, 3.5, dt);
    eye.y = damp(eye.y, sim.y - Math.min(high * 0.34, 6), 3.5, dt);
    // Se acerca al bajar para que la toma se vea bien.
    eye.far = damp(eye.far, 33 + clamp(high - 5, 0, 20) * 0.75, 2, dt);
  }

  override hud() {
    const { sim } = this;
    const fall = Math.max(0, -sim.vy);
    return [{ label: 'Tripulación', value: `${sim.aboard}/${sim.level.crew}`, hot: sim.aboard === sim.level.crew }, { label: 'Caída', value: fall.toFixed(1).replace('.', ','), hot: fall > sim.soft }, { label: 'Casco', value: '●'.repeat(sim.hull) + '○'.repeat(sim.armor - sim.hull) }];
  }

  ghost() {
    return [Math.round(this.sim.x * 10), Math.round(this.sim.y * 10)];
  }

  private sky(time: number) {
    const { bits } = this.world;
    const { eye } = this;
    const { moon } = this.sim.level;
    const cx = eye.x;
    if (moon % 2 === 0) for (let i = 0; i < 150; i++) bits.star.put(cx * 0.96 + (((i * 47.3) % 190) - 95), 12 + ((i * 29.7) % 78), -88, { s: 0.35 + hash(i) * 0.7 * (0.8 + Math.sin(time * 2 + i) * 0.2), rz: 0.785, color: i % 9 ? '#ffffff' : '#ffe08a' });
    if (moon === 0) bits.earth.put(cx * 0.93 + 24, 47, -80, { rz: -0.3, s: 0.8 });
    if (moon === 1) { bits.sunny.put(cx * 0.93 + 22, 45, -80); for (let i = 0; i < 8; i++) bits.puff.put(((i * 31 + time * 1.5 * Math.sign(this.sim.level.wind || 1)) % 180 + 180) % 180 - 90 + cx * 0.9, 30 + (i * 13) % 26, -70, { s: 7, color: '#ffd8bc' }); }
    if (moon === 2) bits.giant.put(cx * 0.94 + 26, 50, -86, { rz: 0.35, s: 0.95 });
    if (moon === 3) { bits.ringed.put(cx * 0.93 + 24, 48, -80, { rx: 0.35, rz: 0.4 }); for (let i = 0; i < 8; i++) bits.puff.put(((i * 31 + time) % 180) - 90 + cx * 0.9, 26 + (i * 13) % 30, -70, { s: 9, color: '#fff0b0' }); }
    // Montañas lejanas en dos capas.
    const { far } = LANDS[moon]!;
    for (let i = 0; i < 34; i++) {
      const back = i % 2;
      const span = 210;
      const x = ((((i * 6.2 - cx * (0.25 + back * 0.4)) % span) + span) % span) - span / 2 + cx;
      bits.peak.put(x, -8, -38 - back * 22, { sx: 9 + hash(i) * 8, sy: 20 + hash(i + 9) * 16 + back * 8, sz: 8, color: far });
    }
    if (this.sim.level.wind !== 0) for (let i = 0; i < 16; i++) bits.puff.put(((((i * 9.7 + time * this.sim.level.wind * 26) % 84) + 84) % 84) - 42 + cx, eye.y - 15 + ((i * 7.3) % 30), 3, { sx: 1.8, sy: 0.12, sz: 0.2, color: '#ffffff' });
  }

  private ground(time: number) {
    const { bits } = this.world;
    const { sim } = this;
    const land = LANDS[sim.level.moon]!;
    for (let i = 0; i < 80; i++) {
      const x = i * ((sim.length + 40) / 80) - 20 + hash(i) * 2;
      if (Math.abs(x - this.eye.x) > 48) continue;
      if (sim.pads.some((pad) => Math.abs(pad.x - x) < pad.w / 2 + 2)) continue;
      const front = i % 3 === 0;
      if (front || i % 5 === 1) bits.boulder.put(x, sim.ground(x) - (front ? 2.4 : 0.4), front ? 5.2 : -4.4, { s: 0.5 + hash(i + 3) * 0.7, ry: i, color: land.prop });
      else if (i % 2) bits.prop.put(x, sim.ground(x) * 0.94 - 0.4, -6 - hash(i) * 4, { s: 0.8 + hash(i + 5) * 0.7, ry: i });
    }
    sim.pads.forEach((pad, i) => {
      const next = pad === sim.goal && sim.state === 'fly';
      bits.pad.put(pad.x, pad.y, 0, { sx: pad.w });
      bits.mark.put(pad.x, pad.y, 0, { color: pad.base ? GREEN : '#ff8a2a' });
      for (const k of [-1, 1]) for (const z of [-2.2, 2.2]) {
        const on = next && Math.floor(time * 5 + (k + 1) / 2) % 2 === 0;
        bits.lamp.put(pad.x + k * (pad.w / 2 - 0.2), pad.y + 0.2, z, { color: next ? (on ? GREEN : '#1f7a42') : '#5a6280', s: on ? 1.2 : 0.8 });
      }
      if (next && !sim.rest) bits.arrow.put(pad.x, pad.y + 6 + Math.sin(time * 5) * 0.6, 0, { ry: time * 2, color: GREEN });
      if (pad.base) {
        bits.dome.put(pad.x + 1, pad.y - 0.4, -7.4);
        bits.rover.put(pad.x - 7.5, pad.y - 0.3, -4.6, { ry: 0.5 });
      } else if (pad.waiting && !(this.runner && sim.rest === pad)) this.astronaut(pad.x + pad.w * 0.32, pad.y, i, Math.abs(Math.sin(time * 6 + i)) * (next ? 0.35 : 0), time, true);
    });
    if (this.runner) {
      const { x, y, t, tone } = this.runner;
      const k = clamp(t / 1, 0, 1);
      this.astronaut(x + (sim.x - x) * k, y + (k > 0.8 ? (k - 0.8) * 5 : Math.abs(Math.sin(t * 14)) * 0.2), tone, 0, time, false, 1 - Math.max(0, k - 0.75) * 3);
    }
    for (const vent of sim.vents) {
      bits.vent.put(vent.x, vent.y - 0.7, 0, { color: land.trim });
      const phase = (sim.time + vent.phase) % 5.2;
      if (phase > 2.4 && phase < 3.4) bits.jet.put(vent.x, vent.y + 1 + Math.sin(time * 30) * 0.15, 0, { s: 0.7, color: '#ffffff' });
      if (sim.erupting(vent)) for (let i = 0; i < 15; i++) {
        const k = ((time * 1.6 + i / 15) % 1);
        bits.jet.put(vent.x + Math.sin(i * 5 + time * 8) * k * 1.3, vent.y + 1 + k * 22, Math.cos(i * 3) * k, { s: 0.7 + k * 1.7, color: i % 3 ? '#ffffff' : '#8ad8ff' });
      }
    }
  }

  private astronaut(x: number, y: number, i: number, hop: number, time: number, wave: boolean, s = 1) {
    const { bits } = this.world;
    const color = SUITS[i % SUITS.length]!;
    bits.suit.put(x, y + hop, 0.6, { color, s: s * 1.25 });
    bits.face.put(x, y + hop, 0.6, { s: s * 1.25 });
    for (const k of [-1, 1]) bits.arm.put(x + k * 0.36 * s, y + hop + 1.15 * s, 0.6, { color, s: s * 1.25, rz: wave && k > 0 ? -0.5 + Math.sin(time * 9) * 0.4 : -k * 2.5 });
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, sim, time, eye } = this;
    const { bits } = world;
    const mood = MOODS[sim.level.moon]!;
    world.blend(mood, mood, 0);
    const { group, flame } = this.ship;
    group.visible = sim.state !== 'lost' && !(sim.safe > 0 && Math.floor(time * 12) % 2);
    group.position.set(sim.x, sim.y + (sim.rest && sim.settle < 0.25 ? -Math.sin(sim.settle * 12.5) * 0.16 : 0), 0);
    group.rotation.set(0, clamp(sim.vx * 0.05, -0.4, 0.4) + 0.12, -sim.tilt);
    flame.visible = sim.thrust > 0.05;
    flame.scale.set(1, sim.thrust * (0.85 + Math.sin(time * 70) * 0.2), 1);
    world.begin();
    this.sky(time);
    this.ground(time);
    for (const gem of sim.gems) if (!gem.taken) {
      const y = gem.y + Math.sin(time * 2.4 + gem.x) * 0.35;
      bits.gem.put(gem.x, y, 0, { ry: time * 2, color: '#5ae8ff', s: 1.1 });
      bits.halo.put(gem.x, y, 0, { color: '#8af0ff', s: 1.1 + Math.sin(time * 5) * 0.08 });
    }
    for (const rock of sim.rocks) {
      bits.rock.put(rock.x, rock.y, 0, { s: rock.r, rx: time * 4, rz: time * 3 });
      bits.fire.put(rock.x, rock.y, -0.2, { s: rock.r, rz: Math.atan2(rock.vx, -rock.vy), color: '#ff9a3a' });
      const t = clamp((rock.y - sim.ground(rock.x)) / -rock.vy, 0, 4);
      const x = rock.x + rock.vx * t;
      if (rock.y - sim.ground(x) < 34) bits.target.put(x, sim.ground(x) + 0.3, 0, { color: RED, s: 0.7 + (Math.sin(time * 14) + 1) * 0.2 });
    }
    // Guía de bajada: verde si a esta velocidad se puede tocar suelo.
    if (!sim.rest && sim.state === 'fly' && !this.show) {
      const floor = sim.ground(sim.x);
      const ok = -sim.vy <= sim.soft && Math.abs(sim.vx) < 3.6;
      const n = Math.min(22, Math.floor((sim.y - FEET - floor) / 1.1));
      for (let i = 0; i < n; i++) bits.dot.put(sim.x, floor + 0.5 + i * 1.1, 0, { color: ok ? GREEN : RED });
    }
    world.flush();
    this.sparks.render();
    const jolt = this.shake.offset();
    const [jx, jy] = [jolt.x * 0.03, jolt.y * 0.03];
    world.light(eye.x, sim.ground(eye.x), 0);
    const tall = view.height > view.width;
    if (this.show) {
      const y = Math.max(eye.y, sim.ground(eye.x) + 3);
      if (tall) world.aim(view, 40, [eye.x - 4, y + 3, 27], [eye.x, y + 0.5, 0]);
      else world.aim(view, 40, [eye.x - 9, y + 2.5, 18], [eye.x - 4, y + 0.6, 0]);
      return;
    }
    const far = eye.far * (tall ? 1.3 : 1);
    world.aim(view, 36, [eye.x + jx, eye.y + jy + far * 0.13, far], [eye.x + jx, eye.y + jy - (tall ? 1.5 : 0), 0]);
    for (const rival of this.api.rivals()) {
      const spot = world.project(view, rival.pos[0]! / 10, rival.pos[1]! / 10, 0);
      rivalFace(ctx, rival, spot.x, spot.y, 16);
    }
    this.panel(ctx, view);
    this.popups.render(ctx);
  }

  private panel(ctx: CanvasRenderingContext2D, view: View) {
    const { sim, time } = this;
    const { width, height } = view;
    const top = view.top + 12 + (this.api.party ? 34 : 0);
    const w = Math.min(260, width - 60);
    const low = sim.fuel < 25;
    roundRect(ctx, width / 2 - w / 2, top, w, 24, 4, BLACK);
    roundRect(ctx, width / 2 - w / 2 + 4, top + 4, Math.max(4, ((w - 8) * sim.fuel) / 100), 16, 2, low ? (Math.floor(time * 6) % 2 ? RED : '#8a2a2a') : '#2fae5c');
    text(ctx, 'Combustible', width / 2, top + 13, 17, '#ffffff');
    if (sim.state !== 'fly') return;
    // Flecha al borde cuando el destino queda fuera de la pantalla.
    const { goal } = sim;
    const spot = this.world.project(view, goal.x, goal.y + 3, 0);
    if (spot.x < 20 || spot.x > width - 20) {
      const k = spot.x < 20 ? -1 : 1;
      const x = width / 2 + k * (width / 2 - 62) + Math.sin(time * 6) * 4 * k;
      const y = clamp(spot.y, height * 0.4, height - 80);
      roundRect(ctx, x - 52, y - 28, 104, 56, 8, BLACK);
      text(ctx, k > 0 ? (goal.base ? 'Base ▶' : 'S.O.S. ▶') : goal.base ? '◀ Base' : '◀ S.O.S.', x, y - 10, 22, goal.base ? GREEN : '#ffb06a');
      text(ctx, `${Math.round(Math.abs(goal.x - sim.x) * 2)} m`, x, y + 13, 20, '#ffffff');
    }
    if (time > 4.2) return;
    const k = clamp(Math.min(time * 4, (4.2 - time) * 3), 0, 1);
    const card = Math.min(400, width - 40);
    ctx.globalAlpha = k;
    roundRect(ctx, width / 2 - card / 2, height * 0.7, card, 92, 6, BLACK);
    ctx.strokeStyle = GREEN;
    ctx.lineWidth = 2;
    ctx.strokeRect(width / 2 - card / 2 + 6, height * 0.7 + 6, card - 12, 80);
    text(ctx, `${MOONS[sim.level.moon]} · ${sim.level.name}`, width / 2, height * 0.7 + 31, Math.min(29, card / 13), GREEN);
    text(ctx, sim.level.crew === 1 ? 'Recoge al astronauta y vuelve a la base' : `Recoge a ${sim.level.crew} astronautas y vuelve a la base`, width / 2, height * 0.7 + 62, Math.min(20, card / 18.5), '#ffffff');
    ctx.globalAlpha = 1;
  }
}
