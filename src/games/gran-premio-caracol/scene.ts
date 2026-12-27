import { BaseScene, circle, clamp, damp, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { BAG } from './bag';
import { GARDENS, LEVELS } from './levels';
import { GARDEN, Lane, MOODS, Snail } from './models';
import { HALF, Race, START, SWEET } from './race';
import type { Item, RaceEvent, Racer } from './race';

const INK = '#2c2030';
const CREAM = '#fff8e4';
const ITEMS: Record<Item, string> = { chili: 'PICANTE', salt: 'SAL', bubble: 'BURBUJA', thunder: 'TRUENO', leaf: 'ALA' };
const COLORS: Record<Item, string> = { chili: '#ff5a3a', salt: '#dce8f4', bubble: '#6ad8ff', thunder: '#ffd23f', leaf: '#8ae05a' };

/** Texto grande con borde. */
const stamp = (ctx: CanvasRenderingContext2D, value: string, x: number, y: number, size: number, color: string) => {
  const edge = size * 0.06;
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1.6], [-1, 1], [1, 1], [1, -1], [-1, -1]] as const) text(ctx, value, x + dx * edge, y + dy * edge, size, INK);
  text(ctx, value, x, y, size, color);
};

/** Carreras de caracoles: conduce arrastrando, estírate manteniendo pulsado y suelta en lo verde. */
export class GranPremioCaracolScene extends BaseScene {
  readonly race: Race;
  readonly world = new Lane();
  private readonly level;
  private readonly sparks: Sparks;
  private readonly show: boolean;
  private readonly snails = new Map<Racer, Snail>();
  private readonly trail: { x: number; y: number; z: number; yaw: number }[] = [];
  private readonly eye = { d: 0, x: 0, kick: 0 };
  private from: number | null = null;
  private counts = { perfect: 0, items: 0, jumps: 0 };
  private coins = 0;
  private beep = 4;
  private verdict = { text: '', color: '', t: 0 };
  private wait = 0;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.level = (show ? LEVELS[2] : LEVELS.find((item) => item.id === api.level)) ?? LEVELS[0]!;
    this.race = new Race(this.level, api.seed, { speed: api.upgrade('speed'), pull: api.upgrade('pull'), luck: api.upgrade('luck') });
    this.sparks = new Sparks(this.world.scene, { max: 360 });
    const skin = BAG.skins.find(({ id }) => id === api.skin) ?? BAG.skins[0]!;
    for (const racer of this.race.racers) {
      const snail = racer.me ? new Snail(skin.id, ...skin.colors, true) : new Snail('rayada', racer.color, CREAM, false);
      this.snails.set(racer, snail);
      this.world.scene.add(snail.group);
    }
    if (show) this.race.time = -0.5;
  }

  private get tall() { return this.api.view.height > this.api.view.width; }
  private get zone() { return Math.floor(LEVELS.indexOf(this.level) / 4); }
  private get button() {
    const { width, height, bottom } = this.api.view;
    return { x: width - 66, y: height - bottom - 74 };
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (this.show) return;
    if (type === 'down') {
      if (Math.hypot(x - this.button.x, y - this.button.y) < 52 && this.race.me.item) {
        this.race.fire();
        return;
      }
      this.from = x;
      this.race.hold(true);
    } else if (type === 'move' && this.from !== null) {
      const { me } = this.race;
      me.aim = clamp(me.aim - ((x - this.from) / Math.min(520, this.api.view.width)) * 13, -HALF - 1, HALF + 1);
      this.from = x;
    } else if (type === 'up' || type === 'cancel') {
      if (this.from !== null) this.race.hold(false);
      this.from = null;
    }
  }

  protected action(action: string, down: boolean) {
    if (action === 'tap') this.race.hold(down);
    else if (action === 'item' && down) this.race.fire();
  }

  protected step(dt: number) {
    const { race, api } = this;
    const { me } = race;
    if (!this.show) {
      const turn = Number(api.isHeld('left')) - Number(api.isHeld('right'));
      if (turn) me.aim = clamp(me.x + turn * 1.6, -HALF - 1, HALF + 1);
      else if (this.from === null && Math.abs(me.aim - me.x) > 0.2 && (api.isHeld('tap') || this.beep < 0)) me.aim += (me.x - me.aim) * Math.min(1, dt * 3);
    } else {
      race.drive(me, dt);
      this.wait -= dt;
      if (race.holding && race.charge > SWEET + 0.1) {
        race.hold(false);
        this.wait = 0.4;
      } else if (this.wait < 0) race.hold(true);
      if (me.finished && race.time > me.finished + 2) this.restart();
    }
    race.update(dt);
    const left = Math.ceil(-race.time);
    if (left < this.beep && left >= 0) {
      this.beep = left;
      api.play(left === 0 ? 'boost' : 'tap', left === 0 ? 1 : 0.7);
    }
    for (const event of race.events.splice(0)) this.react(event);
  }

  private restart() {
    const { race } = this;
    for (const racer of race.racers) Object.assign(racer, { d: racer.d - this.level.length + START, finished: 0 });
    race.time = 0;
    for (const prop of race.track.props) prop.gone = 0;
  }

  private react(event: RaceEvent) {
    const { api, race } = this;
    const { racer, type } = event;
    const { x, y, z } = race.track.spot(racer.d, racer.x);
    const burst = (count: number, color: string[], speed: number, up = 4) => this.sparks.burst(x, y + 0.7 + racer.y, z, { count, color, speed, size: 0.2, up });
    if (type === 'item') {
      burst(18, [COLORS[event.item], '#ffffff'], 5);
      if (event.item === 'thunder' && !racer.me) this.shake.add(4);
    }
    if (type === 'bump') burst(14, ['#ffffff', '#c8ccd8'], 5);
    if (!racer.me) return;
    if (type === 'pull') {
      const perfect = event.quality === 1;
      if (perfect) this.counts.perfect += 1;
      this.eye.kick = perfect ? 1 : 0.3;
      this.verdict = perfect ? { text: '¡Perfecto!', color: '#6af05a', t: 0.8 } : { text: event.quality < 0.41 && event.quality !== 0.4 ? 'Pronto' : 'Casi', color: '#ffe88a', t: 0.6 };
      api.play(perfect ? 'boost' : 'jump', perfect ? 1.1 : 0.8);
      if (perfect) burst(20, ['#b8ff8a', '#ffffff'], 5, 2);
    } else if (type === 'overstretch') {
      this.verdict = { text: '¡Te pasaste!', color: '#ff8a7a', t: 0.8 };
      api.play('hit', 1.4);
    } else if (type === 'bump') {
      this.shake.add(9);
      api.play('hit');
    } else if (type === 'coin') {
      this.coins += 1;
      this.score = this.coins;
      burst(6, ['#ff5a6a', '#ffe88a'], 3);
      api.play('coin', 1 + (this.coins % 5) * 0.06);
    } else if (type === 'box') {
      burst(16, ['#ffb82a', '#ff5a7a', '#ffffff'], 6);
      api.play('catch');
    } else if (type === 'item') {
      this.counts.items += 1;
      api.play('boost', 0.8);
    } else if (type === 'boost') {
      this.eye.kick = 1;
      burst(16, ['#a8ff9a', '#ffffff'], 5, 3);
      api.play('boost');
    } else if (type === 'ramp') {
      this.counts.jumps += 1;
      api.play('jump');
    } else if (type === 'land') burst(8, ['#e8d0a0'], 3, 1.5);
    else if (type === 'popped') api.play('bounce', 1.4);
    else if (type === 'finish' && !this.show) this.finale();
  }

  private finale() {
    const { api, race, level, coins } = this;
    const { place } = race;
    const stars = Math.max(0, 4 - place);
    api.play(stars > 0 ? 'win' : 'lose');
    const { x, y, z } = race.track.spot(level.length + 6, 0);
    if (stars > 0) this.sparks.burst(x, y + 3, z, { count: 90, color: ['#ffd23f', '#ff5a7a', '#5ac8ff', '#8af05a'], speed: 9, size: 0.24, up: 7 });
    this.end(place === 1 ? '¡Primer puesto!' : stars > 0 ? '¡Al podio!' : 'Esta vez no hubo podio', {
      delay: 2.2, outcome: stars > 0 ? 'won' : 'lost', stars, detail: stars < 3 ? 'Suelta el estirón en lo verde y pasa por los charcos.' : undefined,
      stats: [{ label: 'Puesto', value: `${place}.º de 6` }, { label: 'Tiempo', value: `${race.me.finished.toFixed(1)} s` }, { label: 'Perfectos', value: String(this.counts.perfect) }],
      coins: 4 + stars * 5 + Math.floor(coins / 2) + (stars > 0 ? Math.floor(Number(level.id) * 0.6) : 0) + api.upgrade('coin') * 4,
      counts: { ...this.counts, races: 1, gold: Number(place === 1), garden: stars > 0 ? Number(level.id) : 0 },
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    this.verdict.t -= dt;
    const { me, track } = this.race;
    this.eye.d = me.d;
    this.eye.x = damp(this.eye.x, me.x * 0.72, 6, dt);
    this.eye.kick = damp(this.eye.kick, 0, 2.5, dt);
    const last = this.trail.at(-1);
    const spot = track.spot(me.d - 0.8, me.x);
    if (me.y <= 0 && (!last || Math.hypot(spot.x - last.x, spot.z - last.z) > 0.8)) this.trail.push(spot);
    if (this.trail.length > 55) this.trail.shift();
    if (me.boost > 5 && this.rng() < 0.5) this.sparks.burst(spot.x, spot.y + 0.3 + me.y, spot.z, { count: 1, color: ['#d8ffb0', '#ffffff'], speed: 2, size: 0.16, up: 1.5 });
  }

  override hud() {
    const { race, level } = this;
    return [{ label: GARDENS[this.zone]!, value: level.name }, { label: 'Puesto', value: `${race.place}.º`, hot: race.place === 1 }, { label: 'Fresitas', value: String(this.coins) }];
  }

  private garden(time: number) {
    const { race: { track, me }, world: { bits, deco }, zone, level } = this;
    const look = GARDEN[zone]!;
    const start = Math.floor(me.d / 2) * 2 - (this.show ? 34 : 14);
    for (let d = start; d < start + 104; d += 2) {
      const { x, y, z, yaw } = track.at(d + 1);
      const slice = d / 2;
      bits.ground.put(x, y, z, { ry: yaw, sz: 3.2, color: look.ground });
      bits.road.put(x, y, z, { ry: yaw, sz: 2.12, color: look.road[((slice >> 1) + 1000) % 2] });
      for (const side of [-1, 1]) {
        const edge = track.spot(d + 1, side * 4.85);
        bits.edge.put(edge.x, edge.y, edge.z, { ry: yaw, sz: 2.06, color: look.edge[((slice >> 1) + 1000) % 2] });
        const mix = Math.abs(Math.sin(slice * 12.9898 + side * 4.1) * 43758.5) % 1;
        const tuft = track.spot(d, side * (5.8 + mix * 5));
        bits.tuft.put(tuft.x, tuft.y - 0.05, tuft.z, { ry: mix * 6, s: 0.7 + mix * 0.5, color: zone === 4 ? '#a8c8e8' : zone === 2 ? '#e8c878' : look.ground === '#7cc850' ? '#5aa83a' : zone === 3 ? '#b8702a' : '#4a9a4a' });
        if (slice % 3 === 0 && mix > 0.15) {
          const spot = track.spot(d, side * (8 + mix * 6));
          deco[zone * 2 + Number(mix > 0.58)]!.put(spot.x, spot.y - 0.08, spot.z, { ry: mix * 9, s: 1 + mix * 0.5 });
        }
      }
    }
    for (const [i, { x, y, z, yaw }] of this.trail.entries()) bits.slime.put(x, y, z, { ry: yaw, s: 0.5 + (i / this.trail.length) * 0.5, color: '#d8ffc0' });
    for (const d of [START, level.length]) {
      if (Math.abs(d + 40 - me.d) > 64) continue;
      const { x, y, z, yaw } = track.at(d);
      bits.check.put(x, y, z, { ry: yaw });
      bits.arch.put(x, y, z, { ry: yaw });
    }
    for (const { kind, d, x, gone } of track.props) {
      if (gone > 0 && kind !== 'stone') continue;
      if (d < me.d - 9 || d > me.d + 84) continue;
      const { yaw, ...at } = track.spot(d, x);
      if (kind === 'box') bits.box.put(at.x, at.y + Math.sin(time * 3 + d + x) * 0.12, at.z, { ry: time * 1.5 + x });
      else if (kind === 'coin') bits.coin.put(at.x, at.y + Math.sin(time * 4 + d) * 0.08, at.z, { ry: time * 2.4 + d });
      else if (kind === 'puddle') bits.puddle.put(at.x, at.y, at.z, { ry: yaw + Math.PI, color: '#6ae05a', s: 1 + Math.sin(time * 4 + d) * 0.03 });
      else if (kind === 'ramp') bits.ramp.put(at.x, at.y, at.z, { ry: yaw });
      else bits[kind].put(at.x, at.y, at.z, { ry: yaw });
    }
  }

  private runners(time: number) {
    const { race, world: { bits } } = this;
    for (const [racer, snail] of this.snails) {
      const { x, y, z, yaw } = race.track.spot(racer.d, racer.x);
      const { group } = snail;
      group.visible = Math.abs(racer.d - race.me.d) < 90;
      const hop = racer.leaf > 0 ? 0.6 + Math.sin(time * 6) * 0.1 : 0;
      group.position.set(x, y + racer.y + hop, z);
      const lean = clamp((racer.aim - racer.x) * 0.2, -0.45, 0.45);
      group.rotation.set(racer.y > 0 ? -racer.vy * 0.04 : 0, yaw - lean + (racer.stun > 0 ? racer.stun * 10.5 : 0) + (racer.finished && racer.me ? Math.sin(time * 5) * 0.4 : 0), lean * 0.3, 'YXZ');
      const pull = racer.me ? race.charge : racer.boost > 3 ? 0.4 : (Math.sin(time * 3 + racer.pace * 7) + 1) * 0.15;
      snail.pose(time + racer.pace, racer.v, pull, racer.stun);
      if (racer.shield > 0) bits.bubble.put(x, y + racer.y, z, { color: '#7ae0ff', s: 1 + Math.sin(time * 5) * 0.03 });
      if (racer.leaf > 0) bits.wing.put(x, y + racer.y + hop, z, { ry: yaw, rz: Math.sin(time * 9) * 0.12 });
      if (racer.slow > 0) bits.cloud.put(x, y, z, { ry: yaw });
    }
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, time, race, eye } = this;
    const mood = MOODS[this.zone]!;
    world.blend(mood, mood, 0);
    world.begin();
    this.garden(time);
    this.runners(time);
    world.flush();
    this.sparks.render();
    const { track, me } = race;
    const here = track.spot(me.d, me.x);
    world.light(here.x, here.y, here.z);
    const jolt = this.shake.offset();
    if (this.show) {
      const cam = track.spot(me.d + 8, 5.5);
      world.aim(view, this.tall ? 48 : 38, [cam.x, cam.y + 3.4, cam.z], [here.x, here.y + 0.9, here.z], true);
      return;
    }
    const back = track.spot(eye.d - (this.tall ? 9.6 : 7.8) + eye.kick * 0.9, eye.x);
    const look = track.spot(eye.d + 8, eye.x * 0.8);
    world.aim(view, (this.tall ? 56 : 48) + eye.kick * 5, [back.x + jolt.x * 0.01, back.y + (this.tall ? 5.6 : 4.4) + me.y * 0.4 + jolt.y * 0.01, back.z], [look.x, look.y + (this.tall ? 0.2 : 1.1), look.z], true);
    this.overlay(ctx, view);
  }

  private overlay(ctx: CanvasRenderingContext2D, view: View) {
    const { race, world, time, level } = this;
    const { me, track } = race;
    // Aguja del estirón: un arco sobre el caracol.
    const at = track.spot(me.d, me.x);
    const spot = world.project(view, at.x, at.y + me.y + 2.5, at.z);
    if (race.time > -3 && !me.finished) {
      const [a0, a1] = [Math.PI * 1.12, Math.PI * 1.88];
      const arc = (from: number, to: number, width: number, color: string) => {
        ctx.beginPath();
        ctx.arc(spot.x, spot.y + 34, 62, a0 + (a1 - a0) * from, a0 + (a1 - a0) * to);
        ctx.lineWidth = width;
        ctx.strokeStyle = color;
        ctx.stroke();
      };
      ctx.save();
      ctx.lineCap = 'round';
      ctx.globalAlpha = race.holding ? 1 : 0.55;
      arc(0, 1, 20, INK);
      arc(0, 1, 13, CREAM);
      ctx.lineCap = 'butt';
      arc(SWEET, SWEET + level.zone, 13, '#5ad83a');
      arc(SWEET + level.zone, 1, 13, '#ff6a5a');
      ctx.restore();
      if (race.holding) {
        const angle = a0 + (a1 - a0) * Math.min(1, race.charge);
        circle(ctx, spot.x + Math.cos(angle) * 62, spot.y + 34 + Math.sin(angle) * 62, 13, INK);
        circle(ctx, spot.x + Math.cos(angle) * 62, spot.y + 34 + Math.sin(angle) * 62, 9, '#ffffff');
      }
    }
    if (this.verdict.t > 0) stamp(ctx, this.verdict.text, spot.x, spot.y - 50 - (0.8 - this.verdict.t) * 30, 30, this.verdict.color);
    // Mapa de la carrera.
    const wide = Math.min(340, view.width - 60);
    const y = view.top + (this.api.party ? 48 : 14);
    const left = view.width / 2 - wide / 2;
    roundRect(ctx, left - 4, y - 6, wide + 8, 12, 6, INK);
    roundRect(ctx, left - 2, y - 4, wide + 4, 8, 4, CREAM);
    for (const racer of race.racers) {
      const x = left + clamp((racer.d - START) / (level.length - START), 0, 1) * wide;
      circle(ctx, x, y, racer.me ? 11 : 7, INK);
      circle(ctx, x, y, racer.me ? 8 : 5, racer.me ? '#ff7a3a' : racer.color);
    }
    const { x: bx, y: by } = this.button;
    circle(ctx, bx, by, 46, INK);
    circle(ctx, bx, by, 41, me.item ? COLORS[me.item] : 'rgba(255,248,228,.45)');
    if (me.item) this.icon(ctx, me.item, bx, by - 7);
    text(ctx, me.item ? ITEMS[me.item] : 'AYUDA', bx, by + 25, 13, INK);
    if (race.time < 0.8) {
      const label = race.time < 0 ? String(Math.ceil(-race.time)) : '¡Ya!';
      const beat = 1 - ((race.time + 3) % 1);
      stamp(ctx, label, view.width / 2, view.height * 0.4, 90 + beat * 30, '#ffd23f');
    }
    const tips: Record<string, string> = { 1: 'Mantén pulsado y suelta en lo verde. Arrastra para girar', 2: 'Los charcos verdes te lanzan', 3: 'Las cajas dan ayudas: úsalas con el botón', 5: 'Las hojas son rampas: salta los baches' };
    const tip = tips[level.id];
    if (!tip || time > 8) return;
    const span = Math.min(view.width - 16, tip.length * 8.4 + 36);
    const ty = y + 42;
    ctx.save();
    ctx.globalAlpha = clamp((8 - time) * 3, 0, 1);
    roundRect(ctx, view.width / 2 - span / 2, ty - 20, span, 40, 20, INK);
    roundRect(ctx, view.width / 2 - span / 2 + 3, ty - 17, span - 6, 34, 17, CREAM);
    text(ctx, tip, view.width / 2, ty + 1, Math.min(18, (span - 26) / (tip.length * 0.44)), INK);
    ctx.restore();
  }

  private icon(ctx: CanvasRenderingContext2D, item: Item, x: number, y: number) {
    ctx.fillStyle = INK;
    ctx.beginPath();
    if (item === 'thunder') for (const [dx, dy] of [[5, -24], [-14, 2], [-2, 2], [-6, 18], [14, -8], [2, -8]] as const) ctx.lineTo(x + dx, y + dy);
    else if (item === 'salt') {
      ctx.moveTo(x - 20, y + 14);
      ctx.quadraticCurveTo(x, y - 42, x + 20, y + 14);
    } else if (item === 'bubble') ctx.arc(x, y - 3, 17, 0, Math.PI * 2);
    else if (item === 'leaf') {
      ctx.moveTo(x - 24, y + 4);
      ctx.quadraticCurveTo(x, y - 34, x + 24, y + 4);
      ctx.quadraticCurveTo(x, y + 14, x - 24, y + 4);
    } else {
      ctx.moveTo(x - 6, y - 14);
      ctx.bezierCurveTo(x + 26, y - 20, x + 22, y + 14, x - 14, y + 18);
      ctx.bezierCurveTo(x + 2, y + 8, x + 2, y - 4, x - 6, y - 14);
    }
    ctx.fill();
    if (item === 'bubble') circle(ctx, x - 6, y - 9, 5, '#ffffff');
  }
}
