import { angleDelta, BaseScene, between, circle, clamp, damp, rivalFace, roundRect, text } from '@/game-kit';
import type { SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { formatTime } from '@/platform/registry/score';
import { Arena, M } from './arena';
import { Car } from './cars';
import { drive, makeDrivers, pointAt, raceLength } from './rivals';
import type { Driver } from './rivals';
import { LAPS, MAX_SPEED, RaceSim } from './sim';
import { getTrack } from './tracks';
import type { Track } from './tracks';

const COUNTDOWN = 2.8;
const BEAT = 0.8;
const PRIZES = [120, 80, 55, 40, 30, 25];
const ITEMS = { nitro: { name: 'Nitro', color: '#1fd1ff' }, oil: { name: 'Aceite', color: '#8a63d6' }, rocket: { name: 'Cohete', color: '#ff3b5c' } } as const;
type Item = keyof typeof ITEMS;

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
  private readonly sparks: Sparks;
  private slicks: Slick[] = [];
  private rockets: Rocket[] = [];
  private skids: { x: number; y: number; heading: number }[] = [];
  private smoke: { x: number; y: number; z: number; age: number; color: string }[] = [];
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
  private lift = 9;
  private fov = 58;
  private turn = 0;

  constructor(api: SceneApi) {
    super(api);
    this.track = getTrack(api.level);
    this.world = new Arena(this.track);
    this.sparks = new Sparks(this.world.scene);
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
      this.say(place === 1 ? '¡En cabeza!' : `¡${place}.º!`, '#ffe14d', 34);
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
      this.sparks.burst(((car.x + driver.x) / 2) * M, 0.6, ((car.y + driver.y) / 2) * M, { count: 8, color: ['#ffd23f', '#ffffff'], speed: 5, size: 0.14, life: 0.4 });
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
      this.say('¡Cohete detrás!', '#ff5c6e', 30);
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
        this.sparks.burst(x, 0.8, z, { count: 5, color: '#ffe680', speed: 3, size: 0.14, life: 0.4 });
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
        this.sparks.burst(x, 1, z, { count: 14, color: ['#ff8a1f', '#fff1cf', '#ff3b5c'], speed: 5, size: 0.22 });
      }
    }
  }

  private updateHazards(dt: number) {
    const car = this.sim.state;
    for (const slick of this.slicks) {
      slick.life -= dt;
      if (Math.hypot(slick.x - car.x, slick.y - car.y) < 28 && !slick.mine && car.spin <= 0) {
        slick.life = 0;
        this.crash('¡Aceite!');
      }
      for (const driver of this.drivers) if (slick.mine && driver.spin <= 0 && Math.hypot(slick.x - driver.x, slick.y - driver.y) < 30) {
        driver.spin = 1.2;
        slick.life = 0;
        this.say(`¡${driver.name} patina!`, '#ffffff', 26);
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
      if (rocket.target === 'me') this.crash('¡Alcanzado!');
      else {
        rocket.target.spin = 1.3;
        this.api.play('hit');
        this.say(`¡Diana! Adiós, ${rocket.target.name}`, '#ffe14d', 26);
        this.sparks.burst(rocket.target.x * M, 0.8, rocket.target.y * M, { count: 24, color: ['#ff7a2b', '#ffe14d', '#ffffff'], speed: 8, size: 0.35, life: 0.8 });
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
    this.say(message, '#ff8a8a', 34);
    this.sparks.burst(car.x * M, 0.8, car.y * M, { count: 22, color: ['#ff7a2b', '#ffe14d', '#ffffff'], speed: 7, size: 0.3, life: 0.7 });
  }

  private say(message: string, color: string, size: number) {
    const { width, height } = this.api.view;
    this.popups.add(width / 2, height * 0.38, message, color, size);
  }

  private readEvents() {
    for (const event of this.sim.events.splice(0)) {
      if (event.type === 'boost') {
        this.boosts += 1;
        this.api.play('boost', 0.8 + event.power * 0.5);
        if (event.power > 0.85) this.say('¡Turbo máximo!', '#fff1cf', 28);
      } else if (event.type === 'lap') {
        this.api.play('lap');
        this.say(event.lap === LAPS - 1 ? '¡Última vuelta!' : formatTime(event.time), '#fff1cf', 36);
      } else if (event.type === 'reset') this.api.play('hit');
      else this.finish(event.time);
    }
  }

  private leaveMarks(dt: number) {
    const car = this.sim.state;
    this.puff -= dt;
    for (const puff of this.smoke) puff.age += dt * 1.7;
    this.smoke = this.smoke.filter((puff) => puff.age < 1);
    if (this.puff > 0) return;
    this.puff = 0.028;
    const [cos, sin] = [Math.cos(car.heading), Math.sin(car.heading)];
    if (car.drifting) for (const side of [-11, 11]) {
      const [x, y] = [car.x - cos * 15 - sin * side, car.y - sin * 15 + cos * side];
      this.skids.push({ x, y, heading: Math.atan2(car.vy, car.vx) });
      this.smoke.push({ x: x * M, y: 0.2, z: y * M, age: 0, color: car.charge > 0.85 ? '#ff6a3d' : car.charge > 0.3 ? '#ffc233' : '#ffffff' });
    }
    if (this.skids.length > 700) this.skids.splice(0, this.skids.length - 700);
    if (car.offroad && Math.hypot(car.vx, car.vy) > 60) this.smoke.push({ x: (car.x - cos * 18) * M, y: 0.2, z: (car.y - sin * 18) * M, age: 0.2, color: this.track.look.patch });
  }

  private finish(time: number) {
    const place = 1 + this.drivers.filter((driver) => driver.finished !== null).length;
    const [score, solo] = [Math.round(time * 100) / 100, this.drivers.length === 0];
    const prize = solo ? 20 : PRIZES[place - 1]! + Math.round(TRACK_BONUS(this.track));
    this.api.play(place === 1 ? 'win' : 'lap');
    if (place <= 3) for (let i = 0; i < 4; i++) this.sparks.burst(this.sim.state.x * M, 3, this.sim.state.y * M, { count: 22, color: ['#ff5c5c', '#ffd23f', '#3fa7ff', '#5ad17f'], speed: 6, size: 0.24, life: 1.6, up: 5 });
    this.end(solo ? '¡Meta!' : place === 1 ? '¡Victoria!' : `${place}.º puesto`, {
      delay: 2, outcome: 'finished', score, coins: prize + this.coins,
      ...(solo ? {} : { detail: place === 1 ? 'Has cruzado la meta en primer lugar.' : place <= 3 ? 'Al podio. Un poco más y es tuya.' : 'Mejora el coche en el garaje y derrapa para cargar turbo.' }),
      counts: { races: 1, wins: Number(place === 1 && !solo), podiums: Number(place <= 3 && !solo), drift: Math.round(this.drift), overtakes: this.overtakes, coins: this.coins, boosts: this.boosts, [`win-${this.track.id}`]: Number(place === 1 && !solo) },
      stats: [{ label: 'Circuito', value: this.track.name }, { label: 'Vuelta rápida', value: formatTime(Math.min(...this.sim.state.laps)) }, { label: 'Derrapando', value: `${Math.round(this.drift)} s` }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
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
    this.lift = damp(this.lift, this.countdown > 0 ? 4.6 : 3.1, 2, dt);
    this.fov = damp(this.fov, car.boost > 0 ? 74 : 58 + clamp(Math.hypot(car.vx, car.vy) / MAX_SPEED, 0, 1) * 5, 5, dt);
    this.turn += (Math.hypot(car.vx, car.vy) * M * dt) / 0.34;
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
    const { items } = world;
    for (const batch of Object.values(items)) batch.begin();
    const roll = clamp(this.steer * 0.12, -0.12, 0.12);
    this.ride.pose(car.x * M, car.y * M, car.heading, { steer: this.steer, roll, turn: this.turn, spin: car.spin > 0 ? (1 - car.spin / 0.9) * Math.PI * 4 : 0 });
    this.drivers.forEach((driver, i) => this.cars[i]!.pose(driver.x * M, driver.y * M, driver.heading, { turn: (driver.s * M) / 0.34, roll: clamp((driver.aim - driver.side) * 0.002, -0.1, 0.1), spin: driver.spin * 10 }));
    if (car.boost > 0) for (const side of [-0.3, 0.3]) {
      const [cos, sin] = [Math.cos(car.heading), Math.sin(car.heading)];
      items.flame.put(car.x * M - cos * 1.4 - sin * side, 0.5, car.y * M - sin * 1.4 + cos * side, { ry: -car.heading, sx: 0.9 + Math.random() * 0.9, color: Math.random() < 0.5 ? '#ffb02e' : '#4fdcff' });
    }
    for (const { kind, x, y, heading, back } of this.pickups) if (back <= 0 || kind === 'pad') {
      items[kind].put(x * M, kind === 'pad' ? 0.08 : 0.95 + Math.sin(time * 3 + x) * 0.12, y * M, { ry: kind === 'pad' ? -heading : time * 2.4 + x });
    }
    for (const { x, y } of this.slicks) items.oil.put(x * M, 0.075, y * M, { s: 1.4 });
    for (const { s, side } of this.rockets) {
      const at = pointAt(this.track, s, side);
      items.rocket.put(at.x * M, 0.7, at.y * M, { ry: -at.heading, s: 1.3 });
      items.flame.put(at.x * M - Math.cos(at.heading) * 0.8, 0.7, at.y * M - Math.sin(at.heading) * 0.8, { ry: -at.heading, color: '#ffb02e' });
    }
    for (const { x, y, heading } of this.skids) items.skid.put(x * M, 0.066, y * M, { ry: -heading });
    for (const { x, y, z, age, color } of this.smoke) items.smoke.put(x, y + age * 0.8, z, { s: (0.2 + age * 0.55) * (1 - age * 0.4), color });
    for (const batch of Object.values(items)) batch.flush();
    this.sparks.render();

    const [x, z] = [car.x * M, car.y * M];
    const [cos, sin] = [Math.cos(this.look), Math.sin(this.look)];
    const jolt = this.shake.offset();
    const back = this.over ? 6.4 : 6.8 + (this.countdown > 0 ? this.countdown * 1.4 : 0);
    world.light(x + cos * 8, 0, z + sin * 8);
    world.aim(view, this.fov, [x - cos * back + jolt.x * 0.015, this.lift + jolt.y * 0.015, z - sin * back], [x + cos * 5, 0.9, z + sin * 5]);

    for (const { id, name, color, pos: [rx = 0, ry = 0, heading = 0] } of this.api.rivals()) {
      let friend = this.friends.get(id);
      if (!friend) {
        friend = new Car(['mini', 'rayo', 'taxi', 'cometa', 'patrulla', 'muro', 'abuelo'][this.friends.size % 7]!);
        this.friends.set(id, friend);
        world.scene.add(friend.group);
      }
      friend.pose(rx * M, ry * M, heading);
      const at = world.project(view, rx * M, 2.2, ry * M);
      if (at.ahead) rivalFace(ctx, { name, color }, at.x, at.y, 11);
    }
    this.popups.render(ctx);
    this.panel(ctx, view);
    if (this.countdown > 0) this.lights(ctx, view);
  }

  /** Mapa, velocidad, carga del turbo y objeto guardado. */
  private panel(ctx: CanvasRenderingContext2D, view: View) {
    const { line } = this.track;
    const car = this.sim.state;
    const xs = line.map((point) => point.x);
    const ys = line.map((point) => point.y);
    const [x1, y1] = [Math.min(...xs), Math.min(...ys)];
    const [w, h] = [Math.max(...xs) - x1, Math.max(...ys) - y1];
    const scale = 112 / Math.max(w, h);
    const left = view.width - w * scale - 24;
    const place = (x: number, y: number) => [left + (x - x1) * scale, view.top + 18 + (y - y1) * scale] as const;
    ctx.lineJoin = 'round';
    for (const [color, size] of [['rgba(20,22,32,.75)', 12], ['#fff1cf', 5]] as const) {
      ctx.beginPath();
      for (const point of line) ctx.lineTo(...place(point.x, point.y));
      ctx.closePath();
      ctx.strokeStyle = color;
      ctx.lineWidth = size;
      ctx.stroke();
    }
    for (const driver of this.drivers) circle(ctx, ...place(driver.x, driver.y), 4.5, '#3fa7ff');
    circle(ctx, ...place(car.x, car.y), 7.5, '#20242f');
    circle(ctx, ...place(car.x, car.y), 5.5, '#ff3b2e');

    const [cx, y] = [view.width / 2, view.height - view.bottom * (view.width < 700 ? 1.25 : 0.4) - 30];
    roundRect(ctx, cx - 104, y - 11, 208, 22, 11, 'rgba(20,22,32,.7)');
    const level = car.boost > 0 ? 1 : car.charge;
    if (level > 0.05) roundRect(ctx, cx - 100, y - 7, 200 * level, 14, 7, car.boost > 0 ? '#1fd1ff' : level > 0.85 ? '#ff6a3d' : level > 0.3 ? '#ffc233' : '#fff1cf');
    text(ctx, `${Math.round(Math.hypot(car.vx, car.vy) * 0.5)} km/h`, cx, y - 28, 24, '#fff1cf');
    if (this.item) {
      const { name, color } = ITEMS[this.item];
      const top = view.top + 22;
      roundRect(ctx, cx - 74, top, 148, 46, 12, 'rgba(20,22,32,.8)');
      roundRect(ctx, cx - 69, top + 5, 138, 36, 9, color);
      text(ctx, name, cx, top + 24, 24, '#ffffff');
      if (view.bottom === 0) text(ctx, 'Espacio', cx, top + 60, 15, '#fff1cf');
    }
    text(ctx, `● ${this.coins}`, view.width - 40, view.top + 40 + h * scale, 22, '#ffd23f');
  }

  private lights(ctx: CanvasRenderingContext2D, view: View) {
    const lit = Math.floor((COUNTDOWN - this.countdown) / BEAT);
    const [x, y] = [view.width / 2, view.height * 0.3];
    roundRect(ctx, x - 100, y - 36, 200, 72, 14, '#20242f');
    for (let i = 0; i < 3; i++) circle(ctx, x - 60 + i * 60, y, 22, lit > i ? '#ff3b2e' : '#474e66');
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
    const { x, y, heading } = pointAt(this.track, 60, 0);
    this.car.pose(x * M, y * M, heading + this.time * 0.35 + 2.4);
    for (const batch of Object.values(this.world.items)) {
      batch.begin();
      batch.flush();
    }
    this.world.light(x * M, 0, y * M);
    const [cx, cz] = [x * M, y * M];
    if (view.width > view.height) this.world.aim(view, 38, [cx - 6.4, 2.6, cz + 5], [cx - 1.6, 0.6, cz - 1.1]);
    else this.world.aim(view, 38, [cx - 5, 2.8, cz + 4], [cx, -0.9, cz]);
  }
}
