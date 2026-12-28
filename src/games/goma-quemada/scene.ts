import { angleDelta, BaseScene, between, circle, clamp, damp, rivalFace } from '@/game-kit';
import type { SceneApi, View } from '@/game-kit';
import { Dust, label, meter, Notes } from '@/game-kit/studio';
import { formatTime } from '@/platform/registry/score';
import { Arena } from './arena';
import { Car, face, M } from './cars';
import { drive, makeDrivers, pointAt, raceLength } from './rivals';
import type { Driver } from './rivals';
import { LAPS, MAX_SPEED, RaceSim } from './sim';
import { getTrack } from './tracks';
import type { Track } from './tracks';

const COUNTDOWN = 2.8;
const BEAT = 0.8;
const PRIZES = [120, 80, 55, 40, 30, 25];
const ITEMS = { nitro: 'Nitro', oil: 'Aceite', rocket: 'Cohete' } as const;
type Item = keyof typeof ITEMS;
const BONE = '#f0ece2';
const AMBER = '#f0b429';
const RED = '#e8543c';
const TYPE = { family: "'Barlow Condensed'", weight: 600 };
const BOLD = { family: "'Barlow Condensed'", weight: 700 };
/** Chispas de roce, y las del impacto de un cohete. */
const METAL = ['#ffd08a', '#ff8a3c'];

interface Pickup { kind: 'coin' | 'box' | 'pad'; x: number; y: number; heading: number; back: number }
interface Slick { x: number; y: number; life: number; mine: boolean }
interface Rocket { s: number; side: number; target: Driver | 'me'; life: number }

/** Carrera a tres vueltas contra cinco rivales, con derrapes, turbos y cajas sorpresa. */
export class RaceScene extends BaseScene {
  readonly world: Arena;
  private readonly track: Track;
  private readonly sim: RaceSim;
  private readonly drivers: Driver[];
  private readonly cars: Car[];
  private readonly ride: Car;
  private readonly friends = new Map<string, Car>();
  private readonly pickups: Pickup[] = [];
  private readonly sparks: Dust;
  private readonly dust: Dust;
  private readonly notes = new Notes();
  private slicks: Slick[] = [];
  private rockets: Rocket[] = [];
  private skids: { x: number; y: number; heading: number }[] = [];
  private countdown = COUNTDOWN;
  private steer = 0;
  private item: Item | null = null;
  private coins = 0;
  private drift = 0;
  private overtakes = 0;
  private boosts = 0;
  private place = 6;
  private puff = 0;
  private look: number;
  private lift = 5;
  private fov = 50;
  private turn = 0;

  constructor(api: SceneApi) {
    super(api);
    this.track = getTrack(api.level);
    this.world = new Arena(this.track);
    this.sparks = new Dust(this.world.scene, 260, 9, 0.6, true);
    this.dust = new Dust(this.world.scene, 460, -0.3, 1.5);
    this.sim = new RaceSim(this.track, {
      speed: 1 + api.upgrade('engine') * 0.022, accel: 1 + api.upgrade('accel') * 0.12, turbo: 1 + api.upgrade('turbo') * 0.14, grip: 1 + api.upgrade('tyres') * 0.16,
    });
    // En una Party los rivales son las demás personas.
    this.drivers = api.party ? [] : makeDrivers(this.track, this.rng);
    this.cars = this.drivers.map(({ car }) => new Car(car === (api.skin || 'chispa') ? 'chispa' : car));
    this.ride = new Car(api.skin || 'chispa');
    this.world.scene.add(this.ride.group, ...this.cars.map((car) => car.group));
    this.place = this.drivers.length + 1;
    this.look = this.sim.state.heading;
    this.layPickups();
  }

  private layPickups() {
    const { track, rng } = this;
    const { length, width } = track;
    const put = (kind: Pickup['kind'], s: number, side: number) => this.pickups.push({ kind, ...pointAt(track, s, side), back: 0 });
    for (let i = 0; i < 3; i++) for (const side of [-0.33, -0.11, 0.11, 0.33]) put('box', length * (0.18 + i * 0.31), side * width);
    for (let i = 0; i < 3; i++) put('pad', length * (0.34 + i * 0.3), between(rng, -0.25, 0.25) * width);
    for (let i = 0; i < 8; i++) {
      const [from, side, drift] = [length * (0.07 + i * 0.118), between(rng, -0.3, 0.3) * width, between(rng, -8, 8)];
      for (let k = 0; k < 5; k++) put('coin', from + k * 42, clamp(side + drift * k, -width * 0.38, width * 0.38));
    }
  }

  private get s() {
    const { progress } = this.sim.state;
    return (progress / this.track.line.length) * this.track.length;
  }

  protected action(action: string, down: boolean) {
    if (action === 'fire' && down && this.countdown <= 0) this.useItem();
  }

  private useItem() {
    const { item, sim: { state } } = this;
    if (!item || state.spin > 0) return;
    this.item = null;
    if (item === 'nitro') {
      this.sim.push(1.7);
      this.api.play('boost', 1.2);
    } else if (item === 'oil') {
      this.slicks.push({ x: state.x - Math.cos(state.heading) * 55, y: state.y - Math.sin(state.heading) * 55, life: 25, mine: true });
      this.api.play('tap', 0.5);
    } else {
      const target = this.drivers.filter((driver) => driver.s > this.s && driver.finished === null).toSorted((a, b) => a.s - b.s)[0];
      if (target) this.rockets.push({ s: this.s + 30, side: this.sideOf(state), target, life: 4 });
      else this.sim.push(1.7);
      this.api.play('boost', 0.7);
    }
  }

  private sideOf({ x, y, index }: { x: number; y: number; index: number }) {
    const { line } = this.track;
    const [a, b] = [line[index]!, line[(index + 1) % line.length]!];
    const heading = Math.atan2(b.y - a.y, b.x - a.x);
    return -(x - a.x) * Math.sin(heading) + (y - a.y) * Math.cos(heading);
  }

  protected step(dt: number) {
    if (this.countdown > 0) {
      const before = Math.ceil(this.countdown / BEAT);
      this.countdown -= dt;
      if (Math.ceil(this.countdown / BEAT) !== before) this.api.play(this.countdown <= 0 ? 'lap' : 'tap');
      return;
    }
    const car = this.sim.state;
    const held = Number(this.api.isHeld('right')) - Number(this.api.isHeld('left'));
    this.steer = damp(this.steer, held, held === 0 ? 14 : 9, dt);
    if (Math.abs(this.steer) < 0.02) this.steer = 0;
    this.sim.update(dt, this.steer, this.api.isHeld('brake'));
    if (car.drifting) this.drift += dt;

    const field = this.drivers.map(({ s, side }) => ({ s, side }));
    field.push({ s: this.s, side: this.sideOf(car) });
    this.drivers.forEach((driver, i) => {
      drive(driver, this.track, field.filter((_, k) => k !== i), this.s, dt, this.rng);
      this.touch(driver);
      this.think(driver, dt);
      if (driver.finished === null && driver.s >= raceLength(this.track)) driver.finished = car.time;
    });
    this.updatePickups(dt);
    this.updateHazards(dt);
    this.readEvents();
    this.leaveMarks(dt);

    const place = 1 + this.drivers.filter((driver) => driver.finished !== null || driver.s > this.s).length;
    if (place < this.place && car.time > 1) {
      this.overtakes += this.place - place;
      this.notes.say(place === 1 ? 'En cabeza' : `${place}.º`, place === 1 ? AMBER : BONE);
      this.api.play('catch', 1.2);
    }
    this.place = place;
  }

  /** Los coches se empujan: gana quien viene más rápido. */
  private touch(driver: Driver) {
    const car = this.sim.state;
    const [dx, dy] = [driver.x - car.x, driver.y - car.y];
    const gap = Math.hypot(dx, dy);
    if (gap > 36 || gap === 0) return;
    const [nx, ny] = [dx / gap, dy / gap];
    const push = 36 - gap;
    car.x -= nx * push * 0.5;
    car.y -= ny * push * 0.5;
    const cross = -nx * Math.sin(driver.heading) + ny * Math.cos(driver.heading);
    const room = this.track.width / 2 - 14;
    driver.side = clamp(driver.side + cross * push * 0.7, -room, room);
    driver.aim = driver.side;
    const ahead = nx * Math.cos(car.heading) + ny * Math.sin(car.heading);
    if (ahead > 0.6 && Math.hypot(car.vx, car.vy) > driver.speed) {
      driver.speed += 40;
      car.vx *= 0.94;
      car.vy *= 0.94;
      this.shake.add(4);
      this.api.play('hit', 1.4);
      this.sparkle(26, (car.x + driver.x) / 2, (car.y + driver.y) / 2);
    }
  }

  /** De vez en cuando, los rivales también usan lo que han cogido. */
  private think(driver: Driver, dt: number) {
    driver.item -= dt;
    if (driver.item > 0 || driver.spin > 0 || this.sim.state.done) return;
    driver.item = between(this.rng, 14, 26);
    const gap = driver.s - this.s;
    if (gap > 60 && gap < 700 && this.rng() < 0.6) this.slicks.push({ ...pointAt(this.track, driver.s - 50, driver.side), life: 14, mine: false });
    else if (gap < -80 && gap > -900 && this.place === 1) {
      this.rockets.push({ s: driver.s, side: driver.side, target: 'me', life: 5 });
      this.notes.say('Cohete detrás', RED, 2);
      this.api.play('lose', 1.6);
    } else driver.speed += 130;
  }

  private updatePickups(dt: number) {
    const car = this.sim.state;
    for (const pickup of this.pickups) {
      if (pickup.back > 0) {
        pickup.back -= dt;
        continue;
      }
      if (Math.hypot(pickup.x - car.x, pickup.y - car.y) > (pickup.kind === 'pad' ? 30 : 27)) continue;
      const [x, z] = [pickup.x * M, pickup.y * M];
      if (pickup.kind === 'coin') {
        pickup.back = 14;
        this.coins += 1;
        this.api.play('coin', 0.95 + (this.coins % 6) * 0.06);
      } else if (pickup.kind === 'pad') {
        pickup.back = 1;
        this.sim.push(0.9);
        this.api.play('boost', 1.4);
      } else {
        pickup.back = 5;
        const lead = this.place === 1;
        const roll = this.rng();
        if (!this.item) this.item = lead ? (roll < 0.65 ? 'oil' : 'nitro') : this.drivers.length === 0 ? 'nitro' : roll < 0.42 ? 'nitro' : roll < 0.8 ? 'rocket' : 'oil';
        this.api.play('catch');
        this.dust.burst(x, 0.9, z, { count: 8, color: '#b9b6ae', speed: 2, size: 0.5, grow: 1.6, life: 0.5, alpha: 0.35 });
      }
    }
  }

  private updateHazards(dt: number) {
    const car = this.sim.state;
    for (const slick of this.slicks) {
      slick.life -= dt;
      if (Math.hypot(slick.x - car.x, slick.y - car.y) < 28 && !slick.mine && car.spin <= 0) {
        slick.life = 0;
        this.crash('Aceite');
      }
      for (const driver of this.drivers) if (slick.mine && driver.spin <= 0 && Math.hypot(slick.x - driver.x, slick.y - driver.y) < 30) {
        driver.spin = 1.2;
        slick.life = 0;
        this.notes.say(`${driver.name} patina`, BONE);
      }
    }
    this.slicks = this.slicks.filter((slick) => slick.life > 0);
    for (const rocket of this.rockets) {
      rocket.life -= dt;
      rocket.s += 820 * dt;
      const goal = rocket.target === 'me' ? { s: this.s, side: this.sideOf(car) } : rocket.target;
      rocket.side = damp(rocket.side, goal.side, 5, dt);
      if (rocket.s < goal.s - 10) continue;
      rocket.life = 0;
      if (rocket.target === 'me') this.crash('Te han alcanzado');
      else {
        rocket.target.spin = 1.3;
        this.api.play('hit');
        this.notes.say(`Alcanzas a ${rocket.target.name}`, AMBER);
        this.blast(rocket.target.x, rocket.target.y);
      }
    }
    this.rockets = this.rockets.filter((rocket) => rocket.life > 0);
  }

  private crash(message: string) {
    const car = this.sim.state;
    if (car.done) return;
    this.sim.hit();
    this.shake.add(16);
    this.api.play('hit', 0.7);
    this.notes.say(message, RED);
    if (message !== 'Aceite') this.blast(car.x, car.y);
  }

  private sparkle(count: number, x: number, y: number) {
    this.sparks.burst(x * M, 0.5, y * M, { count, color: METAL, speed: 6, size: 0.1, grow: 0, life: 0.5, up: 3, alpha: 1 });
  }
  /** Explosión: chispas y una bola de humo. */
  private blast(x: number, y: number) {
    this.sparkle(60, x, y);
    this.sparks.burst(x * M, 0.7, y * M, { count: 10, color: ['#ff9a4a', '#ff5a1c'], speed: 2, size: 1.1, grow: 3, life: 0.28, up: 2, alpha: 0.9 });
    this.dust.burst(x * M, 0.8, y * M, { count: 16, color: ['#3a3735', '#5c5854'], speed: 3, size: 0.9, grow: 3, life: 1.3, up: 2.4, alpha: 0.55, spread: 0.8 });
  }

  private readEvents() {
    for (const event of this.sim.events.splice(0)) {
      if (event.type === 'boost') {
        this.boosts += 1;
        this.api.play('boost', 0.8 + event.power * 0.5);
        if (event.power > 0.85) this.notes.say('Turbo máximo', AMBER);
      } else if (event.type === 'lap') {
        this.api.play('lap');
        this.notes.say(event.lap === LAPS - 1 ? 'Última vuelta' : formatTime(event.time), BONE, 2);
      } else if (event.type === 'reset') this.api.play('hit');
      else this.finish(event.time);
    }
  }

  private leaveMarks(dt: number) {
    const car = this.sim.state;
    this.puff -= dt;
    if (this.puff > 0) return;
    this.puff = 0.028;
    const speed = Math.hypot(car.vx, car.vy);
    const { look } = this.track;
    const wet = this.world.rainfall > 0.2 || look.wet > 0.6;
    /** Humo, agua o tierra que sale de las ruedas de atrás. */
    const kick = (at: { x: number; y: number; heading: number; vx: number; vy: number }, color: string, alpha: number, size: number) => {
      const [cos, sin] = [Math.cos(at.heading), Math.sin(at.heading)];
      for (const side of [-9, 9]) this.dust.burst((at.x - cos * 17 - sin * side) * M, 0.2, (at.y - sin * 17 + cos * side) * M, { count: 1, color, speed: 0.9, size, grow: 2.8, life: 0.75, up: 1, alpha, spread: 0.25, drift: [at.vx * M * 0.3, 0, at.vy * M * 0.3] });
    };
    const spray = this.world.night > 0.5 ? '#6f7885' : '#ccd4da';
    if (car.drifting) {
      const [cos, sin] = [Math.cos(car.heading), Math.sin(car.heading)];
      for (const side of [-9, 9]) this.skids.push({ x: car.x - cos * 15 - sin * side, y: car.y - sin * 15 + cos * side, heading: Math.atan2(car.vy, car.vx) });
      kick(car, wet ? spray : '#cfcdc9', 0.4, 0.8);
      if (car.charge > 0.85) this.sparkle(1, car.x - cos * 22, car.y - sin * 22);
    } else if (car.offroad && speed > 60) kick(car, look.b, 0.42, 0.8);
    else if (wet && speed > 180) kick(car, spray, 0.1 + this.world.rainfall * 0.07, 0.7);
    if (this.world.rainfall > 0.2) for (const { x, y, heading, speed: fast } of this.drivers) if (Math.random() < 0.5 && fast > 180 && Math.hypot(x - car.x, y - car.y) < 700) kick({ x, y, heading, vx: Math.cos(heading) * fast, vy: Math.sin(heading) * fast }, spray, 0.13, 0.8);
    if (this.skids.length > 700) this.skids.splice(0, this.skids.length - 700);
  }

  private finish(time: number) {
    const place = 1 + this.drivers.filter((driver) => driver.finished !== null).length;
    const [score, solo] = [Math.round(time * 100) / 100, this.drivers.length === 0];
    const prize = solo ? 20 : PRIZES[place - 1]! + Math.round(TRACK_BONUS(this.track));
    this.api.play(place === 1 ? 'win' : 'lap');
    this.end(solo ? 'Meta' : place === 1 ? 'Victoria' : `${place}.º puesto`, {
      delay: 2, outcome: 'finished', score, coins: prize + this.coins,
      ...(solo ? {} : { detail: place === 1 ? 'Has cruzado la meta en primer lugar.' : place <= 3 ? 'Al podio. Un poco más y es tuya.' : 'Mejora el coche en el garaje y derrapa para cargar turbo.' }),
      counts: { races: 1, wins: Number(place === 1 && !solo), podiums: Number(place <= 3 && !solo), drift: Math.round(this.drift), overtakes: this.overtakes, coins: this.coins, boosts: this.boosts, [`win-${this.track.id}`]: Number(place === 1 && !solo) },
      stats: [{ label: 'Circuito', value: this.track.name }, { label: 'Vuelta rápida', value: formatTime(Math.min(...this.sim.state.laps)) }, { label: 'Derrapando', value: `${Math.round(this.drift)} s` }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    this.dust.update(dt);
    this.notes.update(dt);
    const car = this.sim.state;
    if (this.over) {
      // Tras la meta el coche sigue solo mientras la cámara lo rodea.
      const at = pointAt(this.track, this.s + 60, 0);
      const speed = Math.hypot(car.vx, car.vy) * (1 - dt * 0.6);
      car.heading += angleDelta(car.heading, Math.atan2(at.y - car.y, at.x - car.x)) * dt * 3;
      car.vx = Math.cos(car.heading) * speed;
      car.vy = Math.sin(car.heading) * speed;
      car.x += car.vx * dt;
      car.y += car.vy * dt;
      this.look += dt * 1.5;
      for (const driver of this.drivers) drive(driver, this.track, [], this.s, dt, this.rng);
    } else this.look += angleDelta(this.look, car.heading + clamp(angleDelta(car.heading, Math.atan2(car.vy, car.vx || 1e-6)), -0.5, 0.5) * (Math.hypot(car.vx, car.vy) > 40 ? 0.4 : 0)) * Math.min(1, dt * 6);
    this.lift = damp(this.lift, this.countdown > 0 ? 3.6 : 2.7, 2, dt);
    this.fov = damp(this.fov, car.boost > 0 ? 63 : 50 + clamp(Math.hypot(car.vx, car.vy) / MAX_SPEED, 0, 1) * 5, 5, dt);
    this.turn += Math.hypot(car.vx, car.vy) * M * dt;
  }

  override live() {
    return null;
  }

  ghost() {
    const { x, y, heading } = this.sim.state;
    return [Math.round(x), Math.round(y), Math.round(heading * 100) / 100];
  }

  override hud() {
    const { time, laps } = this.sim.state;
    const goal = this.api.target ?? this.api.best;
    return [
      ...(this.drivers.length ? [{ label: 'Puesto', value: `${this.place}.º de ${this.drivers.length + 1}`, hot: this.place === 1 }] : []),
      { label: 'Vuelta', value: `${Math.min(laps.length + 1, LAPS)}/${LAPS}` },
      { label: 'Tiempo', value: formatTime(time) },
      ...(goal === null || this.api.view.width < 700 ? [] : [{ label: this.api.target === null ? 'Récord' : 'Reto', value: formatTime(goal) }]),
    ];
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, sim: { state: car }, time } = this;
    const { items, night } = world;
    world.begin();
    const speed = Math.hypot(car.vx, car.vy);
    const braking = this.countdown > 0 || this.over || this.api.isHeld('brake') || car.spin > 0;
    this.ride.pose(car.x * M, car.y * M, car.heading, { steer: this.steer, roll: clamp(this.steer * 0.035, -0.035, 0.035), turn: this.turn, spin: car.spin > 0 ? (1 - car.spin / 0.9) * Math.PI * 4 : 0, brake: braking, night });
    items.shade.put(car.x * M, 0.055, car.y * M, { sx: 2.4, sz: 4.9, ry: face(car.heading) });
    this.drivers.forEach((driver, i) => {
      this.cars[i]!.pose(driver.x * M, driver.y * M, driver.heading, { turn: driver.s * M, roll: clamp((driver.aim - driver.side) * 0.0006, -0.03, 0.03), steer: clamp((driver.aim - driver.side) * 0.01, -0.6, 0.6), spin: driver.spin * 10, brake: this.countdown > 0 || driver.spin > 0, night });
      items.shade.put(driver.x * M, 0.055, driver.y * M, { sx: 2.4, sz: 4.9, ry: face(driver.heading) });
    });
    if (car.boost > 0) for (const side of [-0.42, 0.42]) {
      const [cos, sin] = [Math.cos(car.heading), Math.sin(car.heading)];
      items.flame.put(car.x * M - cos * 1.95 - sin * side, 0.3, car.y * M - sin * 1.95 + cos * side, { ry: face(car.heading), sz: 0.8 + Math.random() * 0.5 });
    }
    for (const { kind, x, y, heading, back } of this.pickups) if (back <= 0 || kind === 'pad') {
      items[kind].put(x * M, kind === 'pad' ? 0.05 : 0.8 + Math.sin(time * 2 + x) * 0.05, y * M, { ry: kind === 'pad' ? face(heading) : time * 1.5 + x });
    }
    for (const { x, y } of this.slicks) items.oil.put(x * M, 0.045, y * M, { s: 1.5, ry: x });
    for (const { s, side } of this.rockets) {
      const at = pointAt(this.track, s, side);
      items.rocket.put(at.x * M, 0.6, at.y * M, { ry: face(at.heading) });
      items.flame.put(at.x * M - Math.cos(at.heading) * 0.6, 0.6, at.y * M - Math.sin(at.heading) * 0.6, { ry: face(at.heading), s: 1.5 });
      if (Math.random() < 0.7) this.dust.burst(at.x * M, 0.6, at.y * M, { count: 1, color: '#b8b5b0', speed: 0.3, size: 0.35, grow: 1.4, life: 0.7, up: 0.3, alpha: 0.4 });
    }
    for (const { x, y, heading } of this.skids) items.skid.put(x * M, 0.052, y * M, { ry: face(heading) });
    this.sparks.render();
    this.dust.render();

    const [x, z] = [car.x * M, car.y * M];
    const [cos, sin] = [Math.cos(this.look), Math.sin(this.look)];
    const jolt = this.shake.offset();
    const tall = view.height > view.width;
    const back = (tall ? 8.4 : 7) + (this.countdown > 0 ? this.countdown * 0.9 : 0);
    world.light(x + cos * 12, 0, z + sin * 12);
    world.aim(view, this.fov, [x - cos * back + jolt.x * 0.012, this.lift + (tall ? 0.9 : 0) + jolt.y * 0.012, z - sin * back], [x + cos * 9, 1.0, z + sin * 9]);
    world.signal(this.countdown > 0 ? Math.floor((COUNTDOWN - this.countdown) / BEAT) : 0);
    world.weather(time, x, z, car.heading, Math.cos(car.heading) * speed * M, Math.sin(car.heading) * speed * M);

    for (const { id, name, color, pos: [rx = 0, ry = 0, heading = 0] } of this.api.rivals()) {
      let friend = this.friends.get(id);
      if (!friend) {
        friend = new Car(['mini', 'rayo', 'taxi', 'cometa', 'patrulla', 'muro', 'abuelo'][this.friends.size % 7]!);
        this.friends.set(id, friend);
        world.scene.add(friend.group);
      }
      friend.pose(rx * M, ry * M, heading, { night });
      const at = world.project(view, rx * M, 2, ry * M);
      if (at.ahead) rivalFace(ctx, { name, color }, at.x, at.y, 11);
    }
    this.panel(ctx, view);
    if (this.countdown > 0) this.lights(ctx, view);
    this.notes.render(ctx, view.width / 2, view.height * 0.35, 30, TYPE);
  }

  /** Mapa, velocidad, carga del turbo y objeto guardado. */
  private panel(ctx: CanvasRenderingContext2D, view: View) {
    const { line } = this.track;
    const car = this.sim.state;
    const xs = line.map((point) => point.x);
    const ys = line.map((point) => point.y);
    const [x1, y1] = [Math.min(...xs), Math.min(...ys)];
    const [w, h] = [Math.max(...xs) - x1, Math.max(...ys) - y1];
    const scale = 116 / Math.max(w, h);
    const left = view.width - w * scale - 26;
    const top = view.top + 16;
    const place = (x: number, y: number) => [left + (x - x1) * scale, top + (y - y1) * scale] as const;
    ctx.save();
    ctx.shadowColor = 'rgb(0 0 0 / .6)';
    ctx.shadowBlur = 8;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (const point of line) ctx.lineTo(...place(point.x, point.y));
    ctx.closePath();
    ctx.strokeStyle = 'rgb(240 236 226 / .85)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    for (const driver of this.drivers) circle(ctx, ...place(driver.x, driver.y), 3.5, '#a9b4bd');
    circle(ctx, ...place(car.x, car.y), 5, RED);
    label(ctx, `Tuercas ${this.coins}`, view.width - 26, top + h * scale + 24, 16, BONE, TYPE, 'right');

    const tall = view.width < 700;
    const wide = Math.min(230, view.width * 0.42);
    const [cx, y] = [view.width / 2, view.height - view.bottom * (tall ? 1.25 : 0.4) - 24];
    const from = cx - wide / 2;
    const boost = car.boost > 0;
    const ready = boost || car.charge > 0.3;
    meter(ctx, from, y, wide, 4, boost ? Math.min(1, car.boost / 1.2) : car.charge, ready ? AMBER : BONE, 'rgb(255 255 255 / .26)', boost ? undefined : 0.3);
    label(ctx, 'Turbo', from, y - 14, 16, ready ? AMBER : BONE, TYPE, 'left');
    label(ctx, 'km/h', from + wide, y - 14, 16, BONE, TYPE, 'right');
    label(ctx, String(Math.round(Math.hypot(car.vx, car.vy) * 0.5)), from + wide - 34, y - 21, 40, BONE, BOLD, 'right');
    ctx.restore();
    if (!this.item) return;
    const [bw, by] = [150, view.top + (tall ? 64 : 14)];
    ctx.fillStyle = 'rgb(17 18 21 / .82)';
    ctx.fillRect(cx - bw / 2, by, bw, 38);
    ctx.fillStyle = AMBER;
    ctx.fillRect(cx - bw / 2, by, 3, 38);
    const keys = view.bottom === 0;
    label(ctx, ITEMS[this.item], keys ? cx - bw / 2 + 16 : cx, by + 20, 23, BONE, BOLD, keys ? 'left' : 'center');
    if (keys) label(ctx, 'Espacio', cx + bw / 2 - 12, by + 20, 15, '#a9a69c', TYPE, 'right');
  }

  private lights(ctx: CanvasRenderingContext2D, view: View) {
    const lit = Math.floor((COUNTDOWN - this.countdown) / BEAT);
    const [x, y] = [view.width / 2, view.height * 0.2];
    ctx.fillStyle = 'rgb(17 18 21 / .88)';
    ctx.fillRect(x - 78, y - 27, 156, 54);
    for (let i = 0; i < 3; i++) circle(ctx, x - 48 + i * 48, y, 15, lit > i ? '#e2331f' : '#2c2f35');
  }
}

/** Los circuitos difíciles pagan más. */
const TRACK_BONUS = ({ pace }: Track) => Math.max(0, pace - 0.86) * 260;

/** Detrás del menú: el coche elegido, en la parrilla. */
export class CarShowcase extends BaseScene {
  readonly world: Arena;
  private readonly car: Car;
  private readonly track = getTrack('herradura');

  constructor(api: SceneApi) {
    super(api);
    this.world = new Arena(this.track);
    this.car = new Car(api.skin);
    this.world.scene.add(this.car.group);
  }

  protected step() {}

  protected draw(_: CanvasRenderingContext2D, view: View) {
    const { world, time } = this;
    const { x, y, heading } = pointAt(this.track, 60, 0);
    const [cx, cz] = [x * M, y * M];
    const [cos, sin] = [Math.cos(heading), Math.sin(heading)];
    /** Delante y a la derecha del coche, en metros. */
    const at = (ahead: number, side: number, high: number) => [cx + cos * ahead - sin * side, high, cz + sin * ahead + cos * side] as const;
    world.begin();
    this.car.pose(cx, cz, heading, { steer: 0.55, night: world.night });
    world.items.shade.put(cx, 0.055, cz, { sx: 2.4, sz: 4.9, ry: face(heading) });
    world.light(cx, 0, cz);
    const sway = Math.sin(time * 0.16) * 0.7;
    if (view.width > view.height) world.aim(view, 36, at(6.6, 5.2 + sway, 1.35), at(-0.1, 1.9, 0.75));
    else world.aim(view, 40, at(6.4, 3.4 + sway, 2), at(0, 0, -0.5));
    world.weather(time, cx, cz, heading);
  }
}
