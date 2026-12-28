import { BaseScene, clamp, damp, rivalFace } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Dust, label, meter, Notes } from '@/game-kit/studio';
import { FEET, Flight } from './flight';
import type { FlightEvent } from './flight';
import { LANDS, Lander, Moon, MOODS } from './models';
import { LEVELS, MOONS } from './levels';
import { fly } from './pilot';

const BONE = '#ece7da';
const AMBER = '#e8b04c';
const RED = '#e0553d';
const OK = '#a9c79a';
const TYPE = { family: "'Josefin Sans'", weight: 600 };
/** Color de las bandas del traje: distingue a cada astronauta. */
const SUITS = ['#b5402c', '#2f5f96', '#c9922e', '#4c7a4a', '#8c8f94', '#6a4a7c'] as const;
const hash = (n: number) => Math.abs(Math.sin(n * 91.7) * 43758.5) % 1;

/** Rescate espacial: recoge a la tripulación de cada plataforma y vuelve a la base. */
export class AlunizajeScene extends BaseScene {
  readonly sim: Flight;
  readonly world: Moon;
  private readonly ship: Lander;
  private readonly dust: Dust;
  private readonly embers: Dust;
  private readonly notes = new Notes();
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
    this.dust = new Dust(this.world.scene, 500, this.sim.level.gravity * 0.25, 1.1);
    this.embers = new Dust(this.world.scene, 260, this.sim.level.gravity, 0.2, true);
    this.world.scene.add(this.ship.group);
    this.strew();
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
        // Cerca del suelo, el chorro levanta el polvo a ras.
        const floor = sim.ground(sim.x);
        const close = 1 - (sim.y - floor) / 9;
        if (close > 0) this.dust.burst(sim.x, floor + 0.3, 0.4, { count: 7, color: LANDS[sim.level.moon]!.dust, speed: 5 + close * 9, size: 1.1, grow: 2.6, life: 1.1, up: 0.9, alpha: 0.3 * close + 0.06, spread: 1 });
      }
    }
    for (const event of sim.events.splice(0)) this.react(event);
  }

  private react({ type, x, y, value = 0 }: FlightEvent) {
    const { api, dust, embers, notes, sim } = this;
    const land = LANDS[sim.level.moon]!;
    const hot = ['#ffb066', '#ffe2b0'];
    if (type === 'land') {
      api.play('bounce', 0.7);
      dust.burst(x, y + 0.2, 0.4, { count: 34, color: land.dust, speed: 6, size: 1.2, grow: 2.4, life: 1.5, up: 0.8, alpha: 0.3, spread: 2 });
      const speed = value.toFixed(1).replace('.', ',');
      notes.say(value < 2.2 ? `Toma perfecta · ${speed} m/s` : value < 3.6 ? `Buena toma · ${speed} m/s` : `Toma brusca · ${speed} m/s`, value < 3.6 ? OK : AMBER);
      if (sim.rest?.waiting) this.runner = { x: x + (sim.rest.x + sim.rest.w * 0.32 > x + 1 ? sim.rest.w * 0.32 : -sim.rest.w * 0.32), y, t: 0, tone: sim.aboard };
    } else if (type === 'board') { api.play('catch'); notes.say('Tripulante a bordo · +45 combustible', OK); this.runner = null; }
    else if (type === 'gem') { api.play('coin', 1 + sim.counts.gems * 0.15); notes.say(`Cristal ${sim.counts.gems}/3`, BONE); embers.burst(x, y, 0, { count: 16, color: ['#7fd4e8', '#ffffff'], speed: 4, size: 0.35, grow: -0.2, life: 0.7, up: 2, alpha: 0.9 }); }
    else if (type === 'missing') { api.play('hit', 1.4); notes.say('Falta tripulación por recoger', AMBER); }
    else if (type === 'bump' || type === 'rock') {
      api.play('hit');
      this.shake.add(14);
      notes.say(type === 'rock' ? 'Impacto de meteorito' : 'Golpe en el casco', RED);
      embers.burst(x, y - 1, 0.5, { count: 20, color: hot, speed: 8, size: 0.24, grow: -0.1, life: 0.6, up: 4, alpha: 1 });
      dust.burst(x, y - 1.2, 0.5, { count: 16, color: land.dust, speed: 5, size: 1, grow: 2, life: 1.2, up: 2, alpha: 0.35 });
    } else if (type === 'burst') {
      api.play('hit', 0.6);
      dust.burst(x, y, 0.5, { count: 26, color: land.dust, speed: 5, size: 1.2, grow: 2.6, life: 1.6, up: 5, alpha: 0.45 });
      embers.burst(x, y, 0.5, { count: 10, color: hot, speed: 8, size: 0.26, grow: -0.1, life: 0.5, up: 6, alpha: 1 });
    } else if (type === 'crash') {
      api.play('hit', 0.6);
      this.shake.add(24);
      embers.burst(x, y, 0, { count: 70, color: hot, speed: 13, size: 0.5, grow: -0.1, life: 1.1, up: 8, alpha: 1 });
      embers.burst(x, y, 0, { count: 14, color: '#ff9a4a', speed: 2, size: 4, grow: 6, life: 0.45, up: 1, alpha: 0.7 });
      dust.burst(x, y, 0, { count: 60, color: [...land.dust, '#3a3633'], speed: 7, size: 2, grow: 3.4, life: 2.4, up: 5, alpha: 0.45 });
      this.finale(false);
    } else if (type === 'win') { api.play('win'); this.finale(true); }
  }

  private finale(won: boolean) {
    const { sim } = this;
    const { counts, level, armor, hull } = sim;
    const clean = hull === armor;
    const stars = won ? 1 + Number(counts.gems === 3) + Number(clean) : 0;
    const coins = counts.crew * (5 + this.api.upgrade('pay') * 2) + counts.gems * 3 + (won ? 10 + level.moon * 5 : 0);
    this.end(won ? 'Misión cumplida' : counts.crew > 0 ? 'Rescate fallido' : 'Nave perdida', {
      delay: 1.7, outcome: won ? 'won' : 'lost', stars, coins,
      counts: { ...counts, clean: Number(won && clean), perfect: Number(stars === 3), moon: level.moon + 1, final: Number(won && level.id === '16') },
      detail: won ? (stars === 3 ? undefined : counts.gems < 3 ? 'Los 3 cristales dan otra estrella.' : 'Vuelve sin ningún golpe para la tercera estrella.') : sim.fuel <= 0 ? 'Sin combustible: usa el motor a toques cortos.' : 'Frena a toques cortos: la guía cambia de rojo a blanco cuando la velocidad es segura.',
      stats: [{ label: 'Rescatados', value: `${counts.crew}/${level.crew}` }, { label: 'Cristales', value: `${counts.gems}/3` }, { label: 'Combustible', value: `${Math.round(sim.fuel)} %` }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.dust.update(dt);
    this.embers.update(dt);
    this.notes.update(dt);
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
    return [{ label: 'Tripulación', value: `${sim.aboard}/${sim.level.crew}` }, { label: 'Caída', value: fall.toFixed(1).replace('.', ','), hot: fall > sim.soft }, { label: 'Casco', value: `${sim.hull}/${sim.armor}`, hot: sim.hull === 1 }];
  }

  ghost() {
    return [Math.round(this.sim.x * 10), Math.round(this.sim.y * 10)];
  }

  /** Piedras sueltas, repartidas una vez al empezar. */
  private readonly stones: { x: number; y: number; z: number; pose: { s: number; sy: number; ry: number; rx: number; color: string } }[] = [];
  private strew() {
    const { relief } = this.world;
    const { sim } = this;
    const land = LANDS[sim.level.moon]!;
    for (let i = 0; i < 320; i++) {
      const x = i * ((sim.length + 90) / 320) - 45 + hash(i) * 3;
      const front = i % 3 === 0;
      const z = front ? 4.4 + hash(i + 7) * 7 : -4.2 - hash(i + 7) ** 2 * 22;
      if (Math.abs(z) < 7.5 && sim.pads.some((pad) => Math.abs(pad.x - x) < pad.w / 2 + 2.5)) continue;
      // Muchas piedras pequeñas y muy pocas grandes.
      const s = 0.1 + hash(i + 3) ** 5 * (front ? 0.9 : 1.9);
      this.stones.push({ x, y: relief.at(x, z) + s * 0.12, z, pose: { s, sy: 0.7 + hash(i + 11) * 0.4, ry: i * 2.4, rx: hash(i + 2) - 0.5, color: i % 2 ? land.high : land.low } });
    }
  }

  private ground(time: number) {
    const { bits } = this.world;
    const { sim } = this;
    for (const { x, y, z, pose } of this.stones) if (Math.abs(x - this.eye.x) < 46) bits.boulder.put(x, y, z, pose);
    sim.pads.forEach((pad, i) => {
      const next = pad === sim.goal && sim.state === 'fly';
      bits.pad.put(pad.x, pad.y, 0, { sx: pad.w });
      bits.mark.put(pad.x, pad.y + 0.035, 0, { color: pad.base ? '#e6e2d6' : '#d08a2e' });
      for (const k of [-1, 1]) for (const z of [-2.2, 2.2]) {
        const [x, on] = [pad.x + k * (pad.w / 2 - 0.25), next && time % 1.2 < 0.6];
        bits.post.put(x, pad.y, z);
        bits.lamp.put(x, pad.y, z, { color: on ? '#ffd9a0' : '#4a3620' });
      }
      if (pad.base) {
        bits.base.put(pad.x + 1.5, pad.y - 0.1, -7.2);
        bits.rover.put(pad.x - 7.4, sim.ground(pad.x - 7.4) - 0.05, -1.4, { ry: 0.5 });
      } else if (pad.waiting && !(this.runner && sim.rest === pad)) this.astronaut(pad.x + pad.w * 0.32, pad.y, i, time, next);
    });
    if (this.runner && this.runner.t < 0.95) {
      const { x, y, t, tone } = this.runner;
      const k = t / 0.95;
      this.astronaut(x + (sim.x - x) * k * 0.85, y + Math.abs(Math.sin(t * 7)) * 0.12, tone, time, false, Math.sign(sim.x - x) * 1.2);
    }
    for (const vent of sim.vents) {
      bits.vent.put(vent.x, vent.y - 0.75, 0);
      const phase = (sim.time + vent.phase) % 5.2;
      const blow = sim.erupting(vent);
      if ((blow || phase > 2.4) && Math.floor(time * 60) % (blow ? 1 : 3) === 0) this.dust.burst(vent.x, vent.y + 0.4, 0, { count: blow ? 2 : 1, color: ['#ffffff', '#d4dde2'], speed: blow ? 1.4 : 0.4, size: 0.9, grow: blow ? 3.4 : 1, life: blow ? 1.2 : 0.8, up: blow ? 30 : 3, alpha: blow ? 0.4 : 0.25 });
    }
  }

  private astronaut(x: number, y: number, i: number, time: number, wave: boolean, ry = 0) {
    const { bits } = this.world;
    const s = 1.18;
    bits.suit.put(x, y + 0.03, 0.6, { color: SUITS[i % SUITS.length]!, s, ry });
    for (const k of [-1, 1]) {
      const up = wave && k > 0;
      bits.arm.put(x + k * 0.3 * Math.cos(ry), y + 1.42, 0.6 - k * 0.3 * Math.sin(ry), { s, ry, rz: up ? -0.35 + Math.sin(time * 3.2) * 0.22 : -k * 2.9, rx: up ? 0 : ry ? Math.sin(time * 14 + k) * 0.4 : 0.12 });
    }
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, sim, time, eye } = this;
    const { bits } = world;
    const mood = MOODS[sim.level.moon]!;
    world.blend(mood, mood, 0);
    const { group } = this.ship;
    group.visible = sim.state !== 'lost' && !(sim.safe > 0 && Math.floor(time * 9) % 2);
    group.position.set(sim.x, sim.y + (sim.rest && sim.settle < 0.25 ? -Math.sin(sim.settle * 12.5) * 0.16 : 0), 0);
    group.rotation.set(0, clamp(sim.vx * 0.05, -0.4, 0.4) + 0.32, -sim.tilt);
    this.ship.burn(sim.state === 'fly' ? sim.thrust : 0, 0.92 + Math.sin(time * 70) * 0.05 + Math.sin(time * 113) * 0.04);
    world.begin();
    world.backdrop.position.x = eye.x;
    if (sim.level.wind !== 0 && Math.floor(time * 60) % 4 === 0) this.dust.burst(eye.x - Math.sign(sim.level.wind) * 26, eye.y + (hash(time) - 0.5) * 22, -2 + hash(time + 3) * 8, { count: 1, color: LANDS[sim.level.moon]!.dust, speed: 1, size: 5, grow: 1.4, life: 2.6, up: 0, alpha: 0.12, drift: [Math.sign(sim.level.wind) * (32 + Math.abs(sim.level.wind) * 20), 0, 0] });
    this.ground(time);
    for (const gem of sim.gems) if (!gem.taken) {
      bits.gem.put(gem.x, gem.y + Math.sin(time * 0.9 + gem.x) * 0.12, 0, { ry: time * 0.45 + gem.x, rz: 0.2, s: 1.05 });
    }
    for (const rock of sim.rocks) {
      bits.rock.put(rock.x, rock.y, 0, { s: rock.r, rx: time * 1.7, rz: time * 1.2 });
      if (Math.floor(time * 60) % 2 === 0) {
        this.dust.burst(rock.x, rock.y + rock.r, 0, { count: 1, color: '#5a5048', speed: 0.6, size: rock.r * 1.6, grow: 1.6, life: 1.1, up: 0, alpha: 0.3 });
        this.embers.burst(rock.x, rock.y + rock.r * 0.4, 0, { count: 1, color: '#ff9a52', speed: 0.8, size: rock.r * 1.5, grow: -1.4, life: 0.35, up: 0, alpha: 0.5 });
      }
      const t = clamp((rock.y - sim.ground(rock.x)) / -rock.vy, 0, 4);
      const x = rock.x + rock.vx * t;
      if (rock.y - sim.ground(x) < 34) bits.target.put(x, sim.ground(x) + 0.3, 0, { color: RED, s: 1 + (Math.sin(time * 9) + 1) * 0.08 });
    }
    world.flush();
    this.dust.render();
    this.embers.render();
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
    this.notes.render(ctx, view.width / 2, view.height * 0.24, 24, TYPE);
  }

  /** Línea de descenso: blanca si a esta velocidad se puede tocar suelo. */
  private guide(ctx: CanvasRenderingContext2D, view: View) {
    const { sim, world } = this;
    if (sim.rest || sim.state !== 'fly') return;
    const floor = sim.ground(sim.x);
    const high = sim.y - FEET - floor;
    if (high < 0.6) return;
    const [a, b] = [world.project(view, sim.x, sim.y - FEET - 0.3, 0), world.project(view, sim.x, floor, 0)];
    const ok = -sim.vy <= sim.soft && Math.abs(sim.vx) < 3.6;
    ctx.save();
    ctx.strokeStyle = ok ? 'rgb(255 255 255 / .75)' : RED;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 7]);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(b.x - 9, b.y);
    ctx.lineTo(b.x + 9, b.y);
    ctx.stroke();
    ctx.shadowColor = 'rgb(0 0 0 / .7)';
    ctx.shadowBlur = 5;
    if (high > 3) label(ctx, `${Math.round(high * 2)} m`, b.x + 14, b.y - 11, 14, ok ? BONE : RED, TYPE, 'left');
    ctx.restore();
  }

  private panel(ctx: CanvasRenderingContext2D, view: View) {
    const { sim, time } = this;
    const { width, height } = view;
    this.guide(ctx, view);
    const w = Math.min(230, width - 80);
    const y = height - view.bottom - 30;
    const low = sim.fuel < 25;
    ctx.save();
    ctx.shadowColor = 'rgb(0 0 0 / .8)';
    ctx.shadowBlur = 6;
    label(ctx, 'Combustible', width / 2 - w / 2, y - 13, 14, BONE, TYPE, 'left');
    label(ctx, `${Math.round(sim.fuel)} %`, width / 2 + w / 2, y - 13, 15, low ? RED : BONE, TYPE, 'right');
    ctx.restore();
    meter(ctx, width / 2 - w / 2, y, w, 4, sim.fuel / 100, low ? RED : BONE, 'rgb(255 255 255 / .25)', 0.25);
    if (sim.state !== 'fly') return;
    const { goal } = sim;
    const spot = this.world.project(view, goal.x, goal.y + 3, 0);
    ctx.save();
    ctx.shadowColor = 'rgb(0 0 0 / .8)';
    ctx.shadowBlur = 6;
    ctx.fillStyle = AMBER;
    ctx.beginPath();
    const away = Math.round(Math.abs(goal.x - sim.x) * 2);
    // Destino: una marca encima, o una flecha al borde si queda fuera de la pantalla.
    if (spot.x < 20 || spot.x > width - 20) {
      const k = spot.x < 20 ? -1 : 1;
      const [x, h] = [width / 2 + k * (width / 2 - 20), clamp(spot.y, height * 0.35, height - 120)];
      ctx.moveTo(x + k * 7, h);
      ctx.lineTo(x - k * 5, h - 9);
      ctx.lineTo(x - k * 5, h + 9);
      ctx.fill();
      label(ctx, goal.base ? 'Base' : 'Tripulante', x - k * 16, h - 8, 16, BONE, TYPE, k > 0 ? 'right' : 'left');
      label(ctx, `${away} m`, x - k * 16, h + 11, 15, AMBER, TYPE, k > 0 ? 'right' : 'left');
    } else if (!sim.rest) {
      const mark = this.world.project(view, goal.x, goal.y + 4.6, 0);
      ctx.moveTo(mark.x, mark.y + 7);
      ctx.lineTo(mark.x - 7, mark.y - 4);
      ctx.lineTo(mark.x + 7, mark.y - 4);
      ctx.fill();
    }
    ctx.restore();
    if (time > 4.2) return;
    ctx.save();
    ctx.globalAlpha = clamp(Math.min(time * 3, (4.2 - time) * 2), 0, 1);
    ctx.shadowColor = 'rgb(0 0 0 / .8)';
    ctx.shadowBlur = 12;
    const size = Math.min(38, width / 13);
    label(ctx, MOONS[sim.level.moon]!, width / 2, height * 0.66 - size, 17, AMBER, TYPE);
    label(ctx, sim.level.name, width / 2, height * 0.66, size, BONE, { family: TYPE.family, weight: 400 });
    label(ctx, sim.level.crew === 1 ? 'Recoge al astronauta y vuelve a la base' : `Recoge a ${sim.level.crew} astronautas y vuelve a la base`, width / 2, height * 0.66 + size * 0.95, Math.min(17, width / 25), BONE, { family: TYPE.family, weight: 400 });
    ctx.restore();
  }
}
