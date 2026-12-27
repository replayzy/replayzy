import { BaseScene, clamp, damp, rivalFace, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { Flight, PLACE } from './flight';
import type { FlightEvent } from './flight';
import { Bird, Fair, LAND, MOODS, SPACE } from './models';

const PLACES = ['El circo', 'La granja', 'La ciudad', 'La luna'] as const;
const PARTY = ['#ff5a4a', '#ffd23f', '#3fa8f0', '#5ad87a', '#c87aff'] as const;
const hash = (n: number) => Math.abs(Math.sin(n * 71.9) * 43758.5) % 1;

/** Ángulo, potencia y aleteos: la gallina tiene que llegar lo más lejos posible. */
export class GallinaBalaScene extends BaseScene {
  readonly flight: Flight;
  readonly world = new Fair();
  private readonly bird: Bird;
  private readonly sparks = new Sparks(this.world.scene, { max: 260 });
  private readonly show: boolean;
  private eye = { x: 4, y: 4, far: 15 };
  private flap = 0;
  private smoke = 0;
  private place = 0;
  private squash = 0;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.flight = new Flight(api.seed, Object.fromEntries(['cannon', 'wings', 'belly', 'air', 'luck'].map((id) => [id, api.upgrade(id)])));
    this.bird = new Bird(api.skin);
    this.world.scene.add(this.bird.group);
  }

  protected pointer({ type }: PointerInput) {
    if (type === 'down') this.flight.tap();
  }
  protected action(_: string, down: boolean) {
    if (down) this.flight.tap();
  }

  protected step(dt: number) {
    const { flight } = this;
    flight.step(dt);
    this.score = flight.metres;
    for (const event of flight.events.splice(0)) this.react(event);
    const place = Math.floor(flight.x / PLACE);
    if (place > this.place) {
      this.place = place;
      this.popups.add(this.api.view.width / 2, this.api.view.height * 0.26, PLACES[place % 4]!, '#fff', 44);
    }
  }

  private react({ type, x, y, force = 0 }: FlightEvent) {
    const { api, sparks, flight } = this;
    const burst = (count: number, color: string[], speed = 5, up = 4, size = 0.24) => sparks.burst(x, y + 0.3, 0.3, { count, color, speed, size, up });
    const pop = (message: string, color = '#fff', size = 30) => {
      const spot = this.world.project(api.view, x, y + 2, 0);
      this.popups.add(clamp(spot.x, 100, api.view.width - 100), clamp(spot.y, 110, api.view.height - 60), message, color, size);
    };
    if (type === 'angle') api.play('tap');
    else if (type === 'fire') { this.smoke = 1; this.shake.add(16); api.play('boost', 0.6); api.play('hit', 0.7); burst(30, ['#fff', '#ffd23f', '#ff7a2e'], 9, 5); }
    else if (type === 'perfect') { api.play('win', 1.2); pop('¡Cañonazo perfecto!', '#ffd23f', 38); }
    else if (type === 'flap') { this.flap = 1; api.play('jump', 1 + (flight.most - flight.flaps) * 0.08); burst(6, ['#fff', '#ffe8d0'], 3, 1, 0.2); }
    else if (type === 'bounce') { this.squash = 1; api.play('bounce', clamp(force / 18, 0.6, 1.4)); burst(8, ['#e8c890', '#fff'], 3, 3); }
    else if (type === 'balloon') { api.play('catch'); burst(16, [...PARTY], 5, 2); pop('¡Pum!', '#fff', 26); }
    else if (type === 'ring') { api.play('coin'); burst(16, ['#ffd23f', '#ff7a2e'], 6, 2); pop('+1 aleteo', '#ffd23f', 26); }
    else if (type === 'star') { api.play('coin', 1 + (flight.counts.stars % 7) * 0.07); burst(5, ['#ffe04a', '#fff'], 3, 1); }
    else if (type === 'ufo') { api.play('win', 0.8); pop('¡Abducida!', '#aaffd8', 38); }
    else if (type === 'storm') { api.play('hit', 0.6); this.shake.add(10); pop('¡Zas!', '#ffe04a', 34); burst(14, ['#ffe04a', '#5a6080']); }
    else if (type === 'net') { this.squash = 1; api.play('bounce', 1.3); pop('¡Boing!', '#8fe0ff'); }
    else if (type === 'cracker') { this.shake.add(12); api.play('boost'); burst(40, [...PARTY], 10, 9, 0.28); pop('¡Traca!', '#ffd23f', 36); }
    else if (type === 'cow') { this.squash = 1; api.play('bounce', 0.6); pop('¡Muuu!', '#fff', 32); }
    else if (type === 'hay') { api.play('hit'); burst(24, ['#e8b84a', '#ffd87a'], 5, 5); pop('Puf…', '#ffe6a0', 26); }
    else this.finale();
  }

  private finale() {
    const { flight } = this;
    const { metres, counts, top, flaps } = flight;
    this.end(metres > 400 ? '¡Vuelo histórico!' : metres > 120 ? '¡Bravo, artista!' : 'Aterrizaje con estilo', {
      score: metres, coins: Math.floor(metres / 6) + counts.stars * 2, counts: { ...counts, metres, height: Math.floor(top) },
      detail: flaps > 0 ? `Te sobraban ${flaps} aleteos.` : undefined,
      stats: [{ label: 'Altura', value: `${Math.floor(top)} m` }, { label: 'Estrellas', value: String(counts.stars) }, { label: 'Llegó a', value: PLACES[this.place % 4]! }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    this.flap = damp(this.flap, 0, 5, dt);
    this.smoke = damp(this.smoke, 0, 1.6, dt);
    this.squash = damp(this.squash, 0, 9, dt);
    const { flight, eye } = this;
    const flying = flight.phase === 'fly' || flight.phase === 'ufo';
    const tall = this.api.view.height > this.api.view.width;
    const speed = Math.hypot(flight.vx, flight.vy);
    eye.x = damp(eye.x, flying ? flight.x + (tall ? 2 : 4.5) : tall ? 1.6 : 4, 9, dt);
    eye.y = damp(eye.y, flying ? Math.max(3.6, flight.y + 0.6) : 3.4, 7, dt);
    eye.far = damp(eye.far, flying ? 19 + clamp(speed * 0.24, 0, 9) : 15, 2.5, dt);
  }

  override hud() {
    const { flaps, most } = this.flight;
    return [...this.scoreHud(), { label: 'Aleteos', value: '●'.repeat(flaps) + '○'.repeat(Math.max(0, most - flaps)), hot: flaps === 0 }];
  }

  ghost() {
    return [Math.round(this.flight.x * 10) / 10, Math.round(this.flight.y * 10) / 10];
  }

  private scenery(time: number, altitude: number) {
    const { bits } = this.world;
    const { x: cx, y: cy } = this.eye;
    const zoneAt = (x: number) => Math.max(0, Math.floor(x / PLACE)) % 4;
    if (cy < 40) for (let k = Math.floor((cx - 40) / 6); k * 6 < cx + 46; k++) {
      const x = k * 6;
      const h = hash(k);
      const zone = zoneAt(x);
      const land = LAND[zone]!;
      if (k % 2 === 0) { bits.grass.put(x + 3, 0, 0, { sx: 12.1 / 14, color: land.grass }); bits.path.put(x + 3, 0, 0, { sx: 12.1 / 14, color: land.path }); }
      if (k % 3 === 0) bits.hill.put(x * 1, -1.5, -30 - h * 5, { s: 0.9 + h * 0.6, color: land.bush });
      const z = -7 - h * 3;
      if (k < -1 && zone === 0) continue;
      if (zone === 0) {
        if (k > 1) { const n = ((k % 6) + 6) % 6; if (n === 2) bits.tent.put(x, 0, -11, { ry: h }); else if (n === 5) { bits.leg.put(x, 0, -12); bits.wheel.put(x, 4.8, -12, { rz: time * 0.4 }); for (let i = 0; i < 8; i++) bits.cab.put(x + Math.cos(time * 0.4 + i * 0.785) * 3.7, 4.8 + Math.sin(time * 0.4 + i * 0.785) * 3.7, -12, { s: 0.85, color: PARTY[i % 5]! }); } }
        bits.pole.put(x, 0, -4.6, { color: '#fff3dc' });
        for (let i = 0; i < 7; i++) bits.flag.put(x + 0.5 + i * 0.83, 4.9 - Math.sin((i + 0.6) * 0.46) * 0.9, -4.6, { rz: Math.sin(time * 3 + i + k) * 0.15, color: PARTY[(((i + k) % 5) + 5) % 5]! });
      } else if (zone === 1) {
        if (k % 7 === 0) bits.barn.put(x, 0, -11, { ry: 0.3, s: 1.3 });
        else if (k % 7 === 3) { bits.mill.put(x, 0, -12); bits.sail.put(x, 5, -10.5, { rz: time * 0.8, color: '#fff3dc' }); }
        else bits.tree.put(x, 0, z, { ry: k, s: 1 + h * 0.5, color: land.bush });
      } else if (zone === 2) {
        bits.house.put(x, 0, -7.6 - h, { s: 1.05 + h * 0.3, ry: (h - 0.5) * 0.3, color: ['#ffe0b0', '#ffb8a0', '#b8e0e8', '#f0c8e0'][((k % 4) + 4) % 4]! });
        if (k % 2) bits.tower.put(x + 2, 0, -17 - h * 4, { sy: 0.8 + h * 0.8, color: ['#c88a9a', '#a87aa8', '#d8a08a'][((k % 3) + 3) % 3]! });
      } else bits.crater.put(x + h * 3, 0, -5 - h * 8, { s: 0.6 + h * 0.9, color: '#6a78c8' });
      if (zone !== 3) bits.bush.put(x + 2.4, 0, -4 - h * 1.4, { ry: k, s: 0.6 + h * 0.6, color: land.bush });
      if (k % 2 === 0 && zone !== 3) bits.bush.put(x + h * 4, 0, 4.4 + h, { ry: k, s: 0.6 + h * 0.3, color: land.bush });
    }
    if (altitude < 0.9) for (let k = Math.floor((cx - 44) / 9); k * 9 < cx + 48; k++) for (let j = 0; j < 3; j++) {
      const y = 11 + j * 13 + hash(k * 3 + j) * 8;
      if (Math.abs(y - cy) < 24) bits.cloud.put(k * 9 + hash(k + j) * 7 + Math.sin(time * 0.2 + k) * 0.8, y, -9 - hash(k + j * 5) * 9, { s: 0.9 + hash(k + j) * 0.8, color: '#ffffff' });
    }
    const night = zoneAt(cx) === 3 ? 1 : altitude;
    if (night > 0.25) for (let i = 0; i < 80; i++) bits.dot.put(cx - 38 + ((i * 13.7) % 76), cy - 22 + ((i * 7.3) % 46), -34, { s: (0.8 + (i % 3) * 0.5) * night * (1 + Math.sin(time * 3 + i) * 0.3), color: '#ffffff' });
    if (night > 0.5) bits.moon.put(cx + 13, cy + 7, -40, { s: night, color: '#ffffff' });
    // Pista de salida, con su público.
    if (cx < 45) {
      bits.tent.put(-9, 0, -10, { s: 1.5 });
      for (let i = 0; i < 26; i++) bits.crowd.put(-13 + (i % 13) * 1.35, 0.1 + Math.abs(Math.sin(time * 5 + i * 1.7)) * (this.smoke > 0.05 ? 0.7 : 0.12), -4.4 - Math.floor(i / 13) * 1.1, { color: PARTY[i % 5]!, s: 1.05 });
    }
  }

  private props(time: number) {
    const { bits } = this.world;
    for (const prop of this.flight.props) {
      if (Math.abs(prop.x - this.eye.x) > 34 || Math.abs(prop.y - this.eye.y) > 24) continue;
      const { x, kind, used } = prop;
      const bob = Math.sin(time * 1.8 + x) * 0.2;
      if (kind === 'net') bits.net.put(x, 0, 0, { sy: used ? 0.8 : 1, s: 1 });
      else if (kind === 'cow') bits.cow.put(x, 0, 0.2, { ry: 0.2, s: 1.15, sy: used ? 1.02 : 1.15 });
      else if (kind === 'hay') bits.hay.put(x, 0, 0, { sy: used ? 0.5 : 1 });
      else if (used) continue;
      else if (kind === 'cracker') bits.cracker.put(x, 0, 0, { s: 1.1 + Math.sin(time * 8 + x) * 0.04 });
      else if (kind === 'balloon') { bits.balloon.put(x, prop.y + bob, 0, { s: 1.15, color: PARTY[Math.floor(hash(x) * 5)]! }); bits.string.put(x, prop.y + bob, 0, { color: '#ffffff' }); }
      else if (kind === 'ring') {
        bits.hoop.put(x, prop.y, 0, { ry: 0.5, s: 1.15 });
        for (let i = 0; i < 6; i++) bits.fire.put(x - Math.sin(i * 1.05) * 0.6, prop.y + Math.cos(i * 1.05) * 1.5, Math.sin(i * 1.05) * 1.1, { s: 0.9 + Math.sin(time * 14 + i * 2) * 0.35 });
      } else if (kind === 'star') bits.star.put(x, prop.y + bob * 0.6, 0, { ry: time * 2.4 + x, color: '#ffe04a' });
      else if (kind === 'storm') bits.storm.put(x, prop.y + bob, 0, { s: 1.1 });
      else { bits.ufo.put(x, prop.y + bob, 0, { ry: Math.sin(time + x) * 0.3, rz: Math.sin(time * 2 + x) * 0.1 }); bits.beam.put(x, prop.y + bob, 0); }
    }
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, flight, time, eye } = this;
    const { bits } = world;
    const part = Math.max(0, eye.x / PLACE);
    const zone = Math.floor(part);
    const altitude = clamp((eye.y - 26) / 34, 0, 1);
    const near = (part - zone) > 0.9 ? (part - zone - 0.9) / 0.1 : 0;
    if (altitude > 0) world.blend(MOODS[zone % 4]!, SPACE, altitude);
    else world.blend(MOODS[zone % 4]!, MOODS[(zone + 1) % 4]!, near);
    world.begin();
    this.scenery(time, altitude);
    this.props(time);
    const flying = flight.phase === 'fly' || flight.phase === 'ufo';
    if (eye.x < 45) {
      const kick = this.smoke * 0.7;
      const [dx, dy] = [Math.cos(flight.angle), Math.sin(flight.angle)];
      bits.base.put(0, 0, 0);
      bits.barrel.put(-dx * kick, 1.2 - dy * kick, 0, { rz: flight.angle - Math.PI / 2 });
      for (const k of [-1, 1]) bits.wood.put(-0.1, 1, k * 1.15, { rz: -kick });
      for (let i = 0; i < 12; i++) if (this.smoke > 0.03) bits.smoke.put(dx * (3 + (1 - this.smoke) * 5) + Math.sin(i * 2.4) * (1.6 - this.smoke), 1.2 + dy * (3 + (1 - this.smoke) * 5) + Math.cos(i * 2.4) * (1.6 - this.smoke), Math.sin(i) * 0.8, { s: this.smoke * 1.7, color: '#ffffff' });
    }
    const { group } = this.bird;
    if (flying || this.over) {
      const slow = this.flap > 0.15;
      group.position.set(flight.x, flight.y + 0.85, 0);
      group.rotation.set(0, -0.35, flight.phase === 'ufo' ? Math.sin(time * 6) * 0.3 : flight.y <= 0.01 && flight.vx < 3 ? 0 : slow ? 0.25 : flight.spin % (Math.PI * 2));
      group.scale.set(1.2 + this.squash * 0.25, 1.2 - this.squash * 0.35, 1.2);
      this.bird.flap(slow ? Math.sin(time * 40) * 0.9 : 0.25 + Math.sin(time * 10) * 0.2);
      if (flight.phase === 'ufo') { bits.ufo.put(flight.x, flight.y + 3.6, 0, { ry: time }); bits.beam.put(flight.x, flight.y + 3.6, 0, { s: 1.1 }); }
    } else {
      // Asoma la cabeza por la boca del cañón.
      const reach = 2.2 + Math.sin(time * 4) * 0.1;
      group.position.set(Math.cos(flight.angle) * reach, 1.2 + Math.sin(flight.angle) * reach, 0);
      group.rotation.set(0, -0.4, flight.angle - 1.1);
      group.scale.setScalar(0.92);
      this.bird.flap(0.1);
    }
    world.flush();
    this.sparks.render();
    const jolt = this.shake.offset();
    const [x, y] = [eye.x + jolt.x * 0.02, eye.y + jolt.y * 0.02];
    world.light(x, Math.max(0, y - 5), 0);
    const tall = view.height > view.width;
    if (this.show) {
      if (tall) world.aim(view, 42, [2.6, 3.4, 12], [1, 2, 0]);
      else world.aim(view, 40, [1.6 + Math.sin(time * 0.3) * 0.5, 3, 13], [-1.9, 2.9, 0]);
      return;
    }
    const far = eye.far * (tall ? 1.02 : 1);
    world.aim(view, 40, [x - 0.5, y + 1.5, far], [x, y + (tall ? 0.8 : 0.2), 0]);
    for (const rival of this.api.rivals()) {
      const spot = world.project(view, rival.pos[0] ?? 0, (rival.pos[1] ?? 0) + 0.8, 0);
      if (spot.ahead) rivalFace(ctx, rival, spot.x, spot.y, 17);
    }
    this.gauges(ctx, view, tall);
    this.popups.render(ctx);
  }

  private gauges(ctx: CanvasRenderingContext2D, view: View, tall: boolean) {
    const { flight, world } = this;
    const { width, height } = view;
    if (flight.phase === 'angle') {
      for (let i = 1; i < 9; i++) {
        const spot = world.project(view, Math.cos(flight.angle) * (3.2 + i * 0.75), 1.2 + Math.sin(flight.angle) * (3.2 + i * 0.75), 0);
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(spot.x, spot.y, 8 - i * 0.6, 0, 7);
        ctx.fill();
      }
      text(ctx, 'Toca para fijar el ángulo', width / 2, height - 44, tall ? 23 : 28, '#fff');
    } else if (flight.phase === 'power') {
      const w = Math.min(380, width - 60);
      const [bx, by] = [width / 2 - w / 2, height - 104];
      roundRect(ctx, bx - 5, by - 5, w + 10, 44, 8, '#2b1512');
      const paint = ctx.createLinearGradient(bx, 0, bx + w, 0);
      paint.addColorStop(0, '#5ad87a'); paint.addColorStop(0.6, '#ffd23f'); paint.addColorStop(0.92, '#ff5a2e'); paint.addColorStop(0.93, '#fff'); paint.addColorStop(1, '#fff');
      ctx.fillStyle = paint;
      ctx.fillRect(bx, by, w, 34);
      roundRect(ctx, bx + w * flight.power - 6, by - 11, 12, 56, 5, '#c62b2b');
      text(ctx, '¡Toca al llegar al blanco!', width / 2, height - 34, tall ? 22 : 26, '#fff');
    } else if (flight.y > 18) text(ctx, `${Math.floor(flight.y)} m de altura`, width / 2, view.top + 24 + (this.api.party ? 34 : 0), 19, '#fff');
  }
}
