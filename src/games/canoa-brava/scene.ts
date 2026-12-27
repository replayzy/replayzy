import { BaseScene, clamp, damp, rivalFace, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { Canoe, LAND, MOODS, Valley } from './models';
import { PLACE, River } from './river';
import type { RiverEvent } from './river';

const PLACES = ['El valle', 'El cañón', 'La jungla', 'El glaciar'] as const;
const FLOWERS = ['#ff7a9a', '#ffd23f', '#c88aff', '#ffffff'] as const;
const hash = (n: number) => Math.abs(Math.sin(n * 97.3) * 43758.5) % 1;
const WHY: Record<string, string> = { rock: 'Mira lejos: las rocas se ven venir.', log: 'Los troncos rebotan de orilla a orilla.', croc: 'Los cocodrilos cruzan despacio: pásales por detrás.', bank: 'La orilla está más cerca de lo que parece.', swirl: 'Rema fuerte hacia fuera de los remolinos.' };

/** El río baja solo; tú remas a los lados para no comerte una roca. */
export class CanoaBravaScene extends BaseScene {
  readonly river: River;
  readonly world = new Valley();
  private readonly canoe: Canoe;
  private readonly sparks = new Sparks(this.world.scene, { max: 260 });
  private readonly show: boolean;
  private aim: number | null = null;
  private eye = { x: 0, y: 0 };
  private roll = 0;
  private stroke = 0;
  private place = 0;
  private wake = 0;
  private zoom = 0;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.river = new River(api.seed, Object.fromEntries(['paddle', 'hull', 'net', 'turbo', 'shield'].map((id) => [id, api.upgrade(id)])));
    this.canoe = new Canoe(api.skin);
    this.world.scene.add(this.canoe.group);
  }

  protected pointer({ type, x }: PointerInput) {
    if (type === 'down') this.aim = x;
    else if (type === 'move' && this.aim !== null) this.aim = x;
    else if (type !== 'move') this.aim = null;
  }
  protected action() {}

  protected step(dt: number) {
    const { river, api } = this;
    let turn = Number(api.isHeld('right')) - Number(api.isHeld('left'));
    if (this.show) turn = clamp((river.center(river.d + 4) - river.x) * 0.8, -1, 1);
    else if (this.aim !== null) {
      const spot = this.world.project(api.view, river.x, river.y, -river.d);
      turn = clamp((this.aim - spot.x) / 46, -1, 1);
    }
    if (this.show) river.lives = 3;
    river.step(dt, turn);
    this.score = river.score;
    this.roll = damp(this.roll, clamp(river.vx / 15, -1, 1), 7, dt);
    this.stroke += dt * (3 + Math.abs(turn) * 7 + (river.turbo > 0 ? 7 : 0));
    for (const event of river.events.splice(0)) this.react(event);
    this.wake -= dt;
    if (this.wake <= 0 && !river.over) {
      this.wake = 0.05;
      this.sparks.burst(river.x, river.y + 0.1, -river.d + 1.7, { count: 1, color: ['#fff', '#d8f4ff'], speed: 1.6, size: 0.17, up: 1.6 });
    }
    const place = Math.floor(river.d / PLACE);
    if (place > this.place) {
      this.place = place;
      this.popups.add(api.view.width / 2, api.view.height * 0.28, PLACES[place % 4]!, '#fff', 44);
      api.play('win', 1.1);
    }
  }

  private react({ type, x, d, by, streak = 0 }: RiverEvent) {
    const { api, sparks, river } = this;
    const y = river.level(d);
    const burst = (count: number, color: string[], speed = 4, up = 4) => sparks.burst(x, y + 0.4, -d, { count, color, speed, size: 0.2, up });
    const pop = (message: string, color = '#fff', size = 28) => {
      const spot = this.world.project(api.view, x, y + 2, -d);
      this.popups.add(clamp(spot.x, 80, api.view.width - 80), spot.y, message, color, size);
    };
    if (type === 'fish') { api.play('coin', 0.9 + (river.counts.fish % 7) * 0.07); burst(6, ['#fff', '#ff9a6a'], 3); }
    else if (type === 'gate') { api.play('catch', 0.9 + Math.min(streak, 8) * 0.07); pop(streak > 1 ? `¡Puerta x${Math.min(6, streak)}!` : '¡Puerta!', '#ffd23f'); }
    else if (type === 'turbo') { api.play('boost'); pop('¡A toda corriente!', '#ffe04a', 32); burst(20, ['#ffe04a', '#fff'], 6); }
    else if (type === 'ring') { api.play('win', 1.4); pop('¡Flotador!', '#fff', 30); }
    else if (type === 'jump') { api.play('jump', 0.7); pop('¡Cascada!', '#fff', 34); }
    else if (type === 'splash') { api.play('hit', 0.6); this.shake.add(7); burst(34, ['#fff', '#d8f4ff', LAND[this.place % 4]!.water], 6, 7); }
    else if (type === 'smash') { api.play('hit', 1.2); this.shake.add(8); burst(24, ['#a87a4a', '#8a94a0', '#fff'], 7, 7); pop('+5', '#fff'); }
    else if (type === 'saved') { api.play('bounce'); pop('¡Salvado!', '#ffb0a0', 32); burst(16, ['#ff4a3a', '#fff']); }
    else if (type === 'hit') { api.play('hit'); this.shake.add(13); burst(26, ['#fff', '#d8f4ff', '#c8a07a'], 5, 6); }
    else if (type === 'sunk') this.finale(by ?? 'rock');
  }

  private finale(by: string) {
    const { counts, metres, score } = this.river;
    this.end('¡Al agua!', {
      delay: 1.1, score, coins: counts.fish + Math.floor(metres / 15) + counts.gates, counts: { ...counts, metres, place: this.place }, detail: metres < 260 ? WHY[by] : undefined,
      stats: [{ label: 'Metros', value: String(metres) }, { label: 'Truchas', value: String(counts.fish) }, { label: 'Cascadas', value: String(counts.falls) }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    const { river, eye } = this;
    eye.x = damp(eye.x, river.x * 0.75 + river.center(river.d + 9) * 0.25, 5, dt);
    eye.y = damp(eye.y, river.y, 5, dt);
    this.zoom = damp(this.zoom, river.turbo > 0 ? 1 : 0, 4, dt);
  }

  override hud() {
    const { lives } = this.river;
    return [...this.scoreHud(), { label: 'Canoa', value: '●'.repeat(lives) || '–', hot: lives === 1 }];
  }

  ghost() {
    return [Math.round(this.river.d * 10) / 10, Math.round(this.river.x * 10) / 10];
  }

  private land(time: number) {
    const { bits } = this.world;
    const { river } = this;
    const start = Math.floor(river.d) - 11;
    for (let d = start; d < start + 88; d++) {
      const [c, half, y] = [river.center(d), river.half(d), river.level(d)];
      const zone = Math.max(0, Math.floor((d + hash(d) * 12) / PLACE)) % 4;
      const land = LAND[zone]!;
      const falling = river.falls.find((fall) => d > fall - 0.1 && d < fall + 2);
      bits.water.put(c, y, -d, { sx: half * 2 + 1.4, color: land.water });
      if (falling !== undefined && d - falling < 1) {
        const top = river.level(falling);
        bits.curtain.put(c, top - 1.35, -falling - 0.85, { sx: half * 2 + 1, sy: 2.7, rx: 0.45, color: '#e8faff' });
        bits.foam.put(c, top + 0.03, -falling - 0.1, { sx: half * 2 + 0.6, sz: 4, color: '#ffffff' });
        for (let i = 0; i < 14; i++) bits.streak.put(c - half + (i * half) / 6.5, top - 0.2 - ((time * 6 + i * 1.7) % 2.2), -falling - 0.3 - ((time * 6 + i * 1.7) % 2.2) * 0.45, { rx: 0.45, color: i % 2 ? land.water : '#ffffff' });
        for (let i = 0; i < 11; i++) bits.puff.put(c - half + (i * half) / 5, top - 2.5 + Math.sin(time * 6 + i) * 0.2, -falling - 2.4, { color: '#ffffff' });
      }
      for (let i = 0; i < 2; i++) {
        const h = hash(d * 3 + i);
        const flow = (time * 3 + h * 9) % 1;
        bits.foam.put(c + (h - 0.5) * half * 1.7, y + 0.02, -d - flow, { sx: 0.6 + h * 1.4, color: '#ffffff' });
      }
      for (const k of [-1, 1]) {
        const h = hash(d * 5 + k);
        const edge = c + k * (half + 0.35);
        bits.edge.put(edge - k * 0.25 + Math.sin(time * 3 + d) * 0.07, y + 0.03, -d, { color: '#ffffff' });
        if (d % 2 === 0) bits.lip.put(edge + k * 0.7, y + 0.1, -d, { ry: d + k, s: 0.85 + h * 0.35, color: d % 4 ? land.soil : land.rock });
        if (d % 2 === 0) bits.bank.put(edge + k * 0.8, y + 0.75, -d, { ry: k > 0 ? 0 : Math.PI, color: land.bank });
        const far = edge + k * (2 + h * 2.4);
        if (d % 3 === (k > 0 ? 0 : 1)) {
          const size = { ry: d, s: 0.85 + h * 0.6, color: land.tree };
          if (zone === 0) bits.pine.put(far, y + 0.7, -d, size);
          else if (zone === 1) bits.round.put(far, y + 0.7, -d, size);
          else if (zone === 2) (h > 0.4 ? bits.palm : bits.round).put(far, y + 0.7, -d, size);
          else bits.pine.put(far, y + 0.7, -d, { ...size, color: h > 0.5 ? '#ffffff' : '#7fa8c8' });
        } else if (d % 3 === 2) bits.pine.put(edge + k * (7 + h * 5), y + 0.7, -d, { ry: d, s: 1.1 + h * 0.6, color: land.tree });
        if (d % 9 === (k > 0 ? 2 : 6)) {
          if (zone === 1) bits.mesa.put(edge + k * (10 + h * 5), y, -d, { ry: d, s: 0.9 + h * 0.5, color: '#d8854a' });
          else if (zone === 3) bits.snow.put(edge + k * (11 + h * 5), y, -d, { ry: d, s: 1 + h * 0.5 });
        }
        bits.tuft.put(edge + k * (0.95 + h * 0.6), y + 0.75, -d + h, { s: 0.7 + h * 0.5, color: zone === 3 ? '#ffffff' : land.tree });
        if (d % 2 && zone !== 3) bits.flower.put(edge + k * (1.4 + h), y + 0.75, -d - h, { s: 1.1, color: FLOWERS[d % 4 < 0 ? 0 : d % 4]! });
      }
      if (d % 97 === 60 && d > river.d + 2) bits.bridge.put(c, y, -d);
      if (d % 53 === 30) bits.bear.put(c + (half + 2.4) * (d % 2 ? 1 : -1), y + 0.7, -d, { ry: d % 2 ? -0.7 : 0.7, rz: Math.sin(time * 4) * 0.08, color: '#ffffff' });
      if (d % 71 === 12) bits.tent.put(c + (half + 4) * (d % 2 ? -1 : 1), y + 0.7, -d, { ry: 0.4 });
    }
  }

  private props(time: number) {
    const { bits } = this.world;
    const { river } = this;
    for (const thing of river.things) {
      if (thing.d < river.d - 10 || thing.d > river.d + 74) continue;
      const { kind, x, phase } = thing;
      const [y, z] = [river.level(thing.d), -thing.d];
      const bob = Math.sin(time * 2.4 + phase) * 0.06;
      const land = LAND[Math.floor(thing.d / PLACE) % 4]!;
      if (kind === 'gate') {
        const color = thing.gone ? '#7ae88a' : '#ff5a3a';
        for (const k of [-1, 1]) bits.post.put(x + k * 1.6, y + bob, z, { color });
        bits.banner.put(x, y + bob, z, { color });
      } else if (kind === 'rock' && !thing.gone) {
        (land === LAND[3] ? bits.berg : bits.rock).put(x, y - 0.1, z, { s: thing.r, ry: phase, color: land === LAND[3] ? '#ffffff' : land.rock });
        bits.puff.put(x, y + 0.02, z + thing.r * 0.8, { sx: thing.r * 1.1, sy: 0.4, sz: 0.6, color: '#ffffff' });
      } else if (thing.gone) continue;
      else if (kind === 'log') bits.log.put(x, y + bob, z, { rx: time * 1.5 * Math.sign(thing.vx) });
      else if (kind === 'croc') bits.croc.put(x, y + bob, z, { ry: thing.vx > 0 ? Math.PI : 0, rz: Math.sin(time * 5) * 0.03 });
      else if (kind === 'swirl') { bits.swirl.put(x, y, z, { ry: time * 4, color: '#ffffff' }); bits.swirl.put(x, y, z, { ry: time * 3, s: 0.55, color: '#1f5a7a' }); }
      else if (kind === 'fish') { const hop = Math.abs(Math.sin(time * 2.6 + phase)); bits.fish.put(x, y + 0.35 + hop * 0.5, z, { rx: Math.cos(time * 2.6 + phase) * 0.5, s: 1.1 }); }
      else if (kind === 'turbo') bits.turbo.put(x, y + 0.06, z, { s: 1.2 + Math.sin(time * 8) * 0.08, color: '#ffe04a' });
      else bits.ring.put(x, y + bob, z, { ry: time, s: 1.05 });
    }
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, river, time, eye } = this;
    const part = river.d / PLACE;
    const zone = Math.floor(part);
    world.blend(MOODS[zone % 4]!, MOODS[(zone + 1) % 4]!, clamp((part - zone - 0.93) / 0.07, 0, 1));
    world.begin();
    this.land(time);
    this.props(time);
    const { group, rower, paddle } = this.canoe;
    const air = river.y > river.level(river.d) + 0.2;
    group.position.set(river.x, river.y + (river.over ? -0.4 : Math.sin(time * 4) * 0.05), -river.d);
    group.rotation.set(air ? clamp(river.vy * 0.07, -0.4, 0.3) : Math.sin(time * 3) * 0.03, -this.roll * 0.55, river.over ? 2.6 : -this.roll * 0.24);
    group.scale.setScalar(1.12);
    group.visible = river.over || this.show || river.safe <= 0 || Math.floor(time * 13) % 2 === 0;
    rower.rotation.z = Math.sin(this.stroke) * 0.09;
    paddle.rotation.set(0, Math.cos(this.stroke) * 0.5, Math.sin(this.stroke) * 0.55);
    if (river.shield) world.bits.ring.put(river.x, river.y - 0.15, -river.d, { s: 1.9, ry: time });
    if (river.turbo > 0) for (let i = 0; i < 6; i++) world.bits.puff.put(river.x + (i % 2 ? 0.8 : -0.8), river.y + 0.1, -river.d + 0.6 + (i >> 1) * 0.9, { s: 0.8 - (i >> 1) * 0.14 + Math.sin(time * 20 + i) * 0.1, color: '#ffffff' });
    world.flush();
    this.sparks.render();
    const jolt = this.shake.offset();
    const [x, y, z] = [eye.x + jolt.x * 0.02, eye.y + jolt.y * 0.02, -river.d];
    world.light(x, y, z - 9);
    const tall = view.height > view.width;
    if (this.show) {
      if (tall) world.aim(view, 44, [river.x + 3.4, river.y + 3.8, z + 7.4], [river.x, river.y + 0.2, z - 2]);
      else world.aim(view, 42, [river.x + 1.4, river.y + 3.1, z + 7.6], [river.x - 2, river.y + 1.3, z - 2]);
      return;
    }
    world.aim(view, (tall ? 50 : 46) + this.zoom * 9, [x, y + (tall ? 9.6 : 7.2), z + (tall ? 9.4 : 8.8)], [x * 0.7 + river.x * 0.3, y, z - (tall ? 6 : 6.5)]);
    for (const rival of this.api.rivals()) {
      const d = rival.pos[0] ?? 0;
      const spot = world.project(view, rival.pos[1] ?? 0, river.level(d) + 0.8, -d);
      if (spot.ahead && d > river.d - 8 && d < river.d + 70) rivalFace(ctx, rival, spot.x, spot.y, 16);
    }
    if (river.turbo > 0) {
      roundRect(ctx, 14, view.top + 10, 132, 24, 5, 'rgba(29,26,22,.85)');
      roundRect(ctx, 17, view.top + 13, Math.max(12, 126 * clamp(river.turbo / (2.6 + this.api.upgrade('turbo') * 0.5), 0, 1)), 18, 4, '#ffe04a');
      text(ctx, 'Turbo', 80, view.top + 22.5, 13, '#1d1a16');
    }
    if (river.started < 2.2) text(ctx, tall ? 'Mantén el dedo hacia donde quieras ir' : 'Rema con las flechas o el ratón', view.width / 2, view.height - 40, tall ? 20 : 25, '#fff');
    this.popups.render(ctx);
  }
}
