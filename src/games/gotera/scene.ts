import { Color } from 'three';
import { BaseScene, clamp, damp, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { BAG } from './bag';
import { LEVELS, ZONES } from './levels';
import { COLD, Drop, HOT, House, MIXED, MOODS, ROOMS } from './models';
import { Plumbing, SIDES } from './plumbing';

const INK = '#16305c';
const CHALK = '#f2f8ff';
const GOLD = '#ffd84a';
const TINT = ['#c4cedc', COLD, HOT, MIXED];
const shade = new Color();
const metal = new Color(TINT[0]);
const waters = TINT.map((color) => new Color(color));
interface Look { angle: number; flow: number; water: number; joy: number }

/** Fontanería en 3D: gira los tubos hasta que cada cliente tenga su agua, fría o caliente. */
export class GoteraScene extends BaseScene {
  readonly level;
  job: Plumbing;
  readonly world: House;
  private readonly sparks: Sparks;
  private readonly hero: Drop;
  private readonly show: boolean;
  private looks: Look[];
  private cursor: number | null = null;
  private keys: number;
  private used = 0;
  private gears = 0;
  private note = { text: '', t: 0 };
  private hop = 0;
  private done = 0;
  private wait = 1;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.level = (show ? LEVELS[7] : LEVELS.find((item) => item.id === api.level)) ?? LEVELS[0]!;
    this.job = new Plumbing(this.level);
    this.world = new House();
    this.sparks = new Sparks(this.world.scene, { max: 300 });
    const skin = BAG.skins.find(({ id }) => id === api.skin) ?? BAG.skins[0]!;
    this.hero = new Drop(skin.id, skin.colors[0]);
    this.world.scene.add(this.hero.group);
    this.keys = 1 + api.upgrade('key');
    for (let i = api.upgrade('torch'); i > 0 && this.job.par > 5; i--) this.weld();
    this.looks = this.job.pipes.map(() => ({ angle: 0, flow: 0, water: 1, joy: 0 }));
    this.job.pipes.forEach((pipe, i) => { this.looks[i]!.angle = pipe?.turns ?? 0; });
  }

  private get tall() { return this.api.view.height > this.api.view.width; }
  private spot(index: number) { return { x: (index % this.job.cols) - (this.job.cols - 1) / 2, z: Math.floor(index / this.job.cols) - (this.job.rows - 1) / 2 }; }

  private weld() {
    const index = this.job.fix(this.rng);
    if (index >= 0 && this.job.pipes[index]!.link < 0) this.job.pipes[index]!.rusty = true;
    return index;
  }

  private get button() {
    const { width, height, bottom } = this.api.view;
    return this.tall ? { x: width / 2, y: height - bottom - 32, w: 210 } : { x: width - 92, y: height - bottom - 40, w: 164 };
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type !== 'down' || this.show) return;
    this.cursor = null;
    const { button } = this;
    if (Math.abs(x - button.x) < button.w / 2 && Math.abs(y - button.y) < 27) {
      this.key();
      return;
    }
    const at = this.world.floorAt(this.api.view, x, y, 0.15);
    if (!at) return;
    const [col, row] = [Math.round(at.x + (this.job.cols - 1) / 2), Math.round(at.z + (this.job.rows - 1) / 2)];
    if (col >= 0 && row >= 0 && col < this.job.cols && row < this.job.rows) this.turn(row * this.job.cols + col);
  }

  protected action(action: string, down: boolean) {
    if (!down) return;
    const side = ['up', 'right', 'down', 'left'].indexOf(action);
    if (side >= 0) this.cursor = this.job.neighbour(this.cursor ?? this.job.sources[0]!, side) ?? this.cursor;
    else if (action === 'key') this.key();
    else this.turn(this.cursor ?? this.job.sources[0]!);
  }

  private say(message: string) { this.note = { text: message, t: 2 }; }

  private key() {
    if (this.over || this.done) return;
    if (this.keys < 1) {
      this.api.play('hit', 1.4);
      this.say('No te quedan llaves en este plano');
      return;
    }
    const before = this.job.wet;
    const index = this.weld();
    if (index < 0) return;
    this.keys -= 1;
    this.used += 1;
    const { x, z } = this.spot(index);
    this.sparks.burst(x, 0.5, z, { count: 24, color: [GOLD, '#ffffff'], speed: 5, size: 0.14, up: 4 });
    this.api.play('boost');
    this.after(before);
  }

  private turn(index: number) {
    const { job, api } = this;
    if (this.over || this.done || !job.pipes[index]) return;
    const before = job.wet;
    if (!job.turn(index)) {
      api.play('hit', 1.5);
      this.say('Está fijo: no se puede girar');
      const { x, z } = this.spot(index);
      this.sparks.burst(x, 0.4, z, { count: 6, color: ['#c87a4a', '#8a4a2a'], speed: 2.5, size: 0.1, up: 2 });
      return;
    }
    if (job.pipes[index]!.link >= 0) this.gears += 1;
    this.after(before);
  }

  private after(before: number) {
    const { job, api } = this;
    this.api.play(job.wet > before ? 'catch' : 'tap', job.wet > before ? 0.8 + (job.wet / job.total) * 0.8 : 1);
    if (job.wet > before) this.hop = 0.5;
    if (job.pipes.some((pipe) => pipe?.wet === 3)) this.say('¡Puaj! Se han mezclado la fría y la caliente');
    if (!job.solved) return;
    this.done = 0.001;
    this.hop = 99;
    const care = api.upgrade('care');
    const stars = job.moves <= job.par + 2 + care ? 3 : job.moves <= job.par * 1.5 + 4 + care ? 2 : 1;
    const guests = job.pipes.filter((pipe, i) => pipe && job.isEnd(i)).length;
    api.play('win');
    if (this.show) return;
    this.end('¡Ni una gota!', {
      delay: 2.2, outcome: 'won', stars, stats: [{ label: 'Giros', value: String(job.moves) }, { label: 'Ideal', value: String(job.par) }],
      coins: 5 + stars * 4 + Math.floor(Number(this.level.id) / 2) + api.upgrade('coin') * 4,
      counts: { wins: 1, guests, perfect: Number(stars === 3), plan: Number(this.level.id), clean: Number(this.used === 0), gears: this.gears },
    });
  }

  protected step(dt: number) {
    if (!this.show) return;
    this.wait -= dt;
    if (this.wait > 0) return;
    if (this.done) {
      this.done = 0;
      this.hop = 0;
      this.job = new Plumbing(this.level);
      this.looks = this.job.pipes.map(() => ({ angle: 0, flow: 0, water: 1, joy: 0 }));
      this.wait = 1;
      return;
    }
    const wrong = this.job.pipes.findIndex((pipe, i) => pipe && !pipe.rusty && this.job.turnsFor(i) > 0);
    if (wrong >= 0) this.turn(wrong);
    this.wait = this.done ? 3 : 0.4;
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    this.note.t -= dt;
    this.hop = Math.max(0, this.hop - dt);
    if (this.done) this.done += dt;
    this.job.pipes.forEach((pipe, i) => {
      const look = this.looks[i]!;
      if (!pipe) return;
      look.angle = damp(look.angle, pipe.turns, 16, dt);
      // El agua tarda en llegar según lo lejos que esté la llave.
      if (pipe.wet) look.water = pipe.wet;
      look.flow = damp(look.flow, pipe.wet ? 1 : 0, pipe.wet ? 14 / (1 + pipe.far * 0.55) : 9, dt);
      const happy = this.job.isEnd(i) && this.job.served(i) && look.flow > 0.6;
      if (happy && look.joy === 0) {
        const { x, z } = this.spot(i);
        this.sparks.burst(x, 0.7, z, { count: 12, color: [TINT[pipe.water]!, '#ffffff'], speed: 3, size: 0.12, up: 3 });
      }
      look.joy = happy ? look.joy + dt : 0;
    });
  }

  override hud() {
    return [{ label: ZONES[this.level.zone]!, value: this.level.name }, { label: 'Con agua', value: `${this.job.wet}/${this.job.total}`, hot: this.job.solved }, { label: 'Giros', value: `${this.job.moves} / ${this.job.par}` }];
  }

  private room(time: number) {
    const { world, job } = this;
    const { bits } = world;
    const { floor, bed, rim, thing } = ROOMS[this.level.zone]!;
    const [w, h] = [job.cols, job.rows];
    for (let i = 0; i < 15 * 14; i++) {
      const [col, row] = [(i % 15) - 7, Math.floor(i / 15) - 7];
      const [x, z] = [col * 2, row * 2];
      if (Math.abs(x) + 1 < w / 2 + 0.2 && Math.abs(z) + 1 < h / 2 + 0.2) continue;
      bits.tile.put(x, -0.5, z, { color: floor[(col + row + 20) % 2] });
    }
    bits.slab.put(0, -0.42, 0, { sx: w + 0.7, sy: 0.55, sz: h + 0.7, color: rim });
    bits.slab.put(0, -0.28, 0, { sx: w + 0.3, sy: 0.5, sz: h + 0.3, color: bed });
    const prop = world.things[thing]!;
    const [px, pz] = [w / 2 + 2.5, h / 2 + 1.9];
    prop.put(this.tall ? 1.6 : px + 0.4, -0.5, this.tall ? -pz - 0.5 : -pz + 1.6, { ry: -0.35 });
    prop.put(-px - 0.5, -0.5, this.tall ? pz + 1 : pz - 2, { ry: 0.5 });
    prop.put(-px * 0.7, -0.5, -pz - 3.2, { ry: 0.3 });
    if (this.level.zone === 4 || this.level.zone === 1) for (let i = 0; i < 24; i++) {
      const t = (time * 0.2 + i / 24) % 1;
      bits.steam.put(((i * 5.3) % 14) - 7 + Math.sin(time + i) * 0.3, t * 4, -pz - (i % 4), { s: 0.8 + t * 2 });
    }
  }

  private plumbing(time: number) {
    const { job, looks } = this;
    const { bits, guests } = this.world;
    const { plate } = ROOMS[this.level.zone]!;
    job.pipes.forEach((pipe, i) => {
      const { x, z } = this.spot(i);
      if (!pipe) {
        bits.stone.put(x, 0, z, { ry: i, color: this.level.zone === 2 ? '#a8b0a0' : '#b8c4d4' });
        return;
      }
      const look = looks[i]!;
      const source = job.sources.indexOf(i);
      bits.plate.put(x, 0, z, { color: pipe.rusty ? '#8a5a44' : plate });
      const twist = (look.angle - pipe.turns) * -(Math.PI / 2);
      const lift = Math.min(0.2, Math.abs(look.angle - pipe.turns) * 0.3);
      shade.copy(metal).lerp(waters[look.water]!, look.flow);
      const color = `#${shade.getHexString()}`;
      pipe.open.forEach((open, side) => {
        if (!open) return;
        const [dx, dz] = SIDES[side]!;
        const ry = Math.atan2(dx, dz) + twist;
        bits.arm.put(x, lift, z, { ry, color });
        bits.flange.put(x, lift, z, { ry, color: pipe.rusty ? '#a8623a' : '#e8c060' });
        // Burbujas que corren por dentro.
        if (look.flow > 0.8 && source < 0) {
          const t = (time * 1.6 + side * 0.3 + i * 0.17) % 1;
          bits.bead.put(x + Math.sin(ry) * t * 0.5, 0.35 + lift, z + Math.cos(ry) * t * 0.5, { color: '#ffffff', s: 0.75 });
        }
      });
      if (source >= 0) bits.wheel.put(x, 0, z, { ry: time * 0.8, color: source ? '#ff3a3a' : '#2a8ae8' });
      else if (!job.isEnd(i)) bits.hub.put(x, lift, z, { color });
      if (pipe.rusty && source < 0 && !job.isEnd(i)) bits.bolt.put(x, 0, z);
      if (pipe.link >= 0) bits.gear.put(x, lift + (job.isEnd(i) ? -0.28 : 0), z, { ry: look.angle * 0.785 + time * 0.2, s: job.isEnd(i) ? 1.7 : 1, sy: 1, color: ['#ff9ad0', '#9af07a', '#ffd84a', '#c8a0ff', '#ff9a4a', '#7af0e0'][Math.min(i, pipe.link) % 6] });
      if (!job.isEnd(i)) return;
      const happy = look.joy > 0;
      const hop = happy ? Math.abs(Math.sin(look.joy * (this.done ? 8 : 4))) * (this.done ? 0.35 : 0.1) : 0;
      bits.base.put(x, 0.1, z, { color: pipe.water === 2 ? HOT : COLD, s: 0.95 });
      guests[(pipe.water === 2 ? 4 : 0) + ((i * 7 + this.level.seed) % 4)]!.put(x, 0.12 + hop, z, { ry: Math.sin(time * 1.5 + i) * 0.2, rx: -0.2, rz: happy ? Math.sin(time * 6 + i) * 0.08 : 0, sy: happy ? 1 : 0.94, s: 0.98 });
      if (happy && look.joy < 1.3) bits.heart.put(x, 0.95 + look.joy * 0.35, z, { s: Math.min(1, look.joy * 5), rx: -0.6 });
      if (look.water === 3 && look.flow > 0.6) bits.drip.put(x + 0.2, 0.75, z + 0.1, { color: MIXED, s: 1.2 });
    });
    job.leaks().slice(0, 24).forEach(({ index, side, water }) => {
      const look = looks[index]!;
      if (look.flow < 0.7) return;
      const { x, z } = this.spot(index);
      const [dx, dz] = SIDES[side]!;
      const color = TINT[water]!;
      bits.puddle.put(x + dx * 0.62, 0.03, z + dz * 0.62, { color, s: 0.9 + Math.sin(time * 2 + index) * 0.08, sy: 1 });
      for (let k = 0; k < 3; k++) {
        const t = (time * 1.8 + k / 3 + index * 0.21) % 1;
        bits.drip.put(x + dx * (0.5 + t * 0.25) + Math.sin(k * 9) * 0.05, 0.25 + Math.sin(t * 2.6) * 0.18 - t * 0.2, z + dz * (0.5 + t * 0.25), { color, s: 1 - t * 0.4 });
      }
    });
    if (this.cursor !== null) {
      const { x, z } = this.spot(this.cursor);
      bits.ring.put(x, 0.06, z, { color: GOLD, s: 1 + Math.sin(time * 6) * 0.03 });
      const link = job.pipes[this.cursor]?.link ?? -1;
      if (link >= 0) bits.ring.put(this.spot(link).x, 0.06, this.spot(link).z, { color: '#ffffff' });
    }
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, time, tall, job, api } = this;
    const mood = MOODS[this.level.zone]!;
    world.blend(mood, mood, 0);
    world.begin();
    this.room(time);
    this.plumbing(time);
    world.flush();
    const { group } = this.hero;
    const [w, h] = [job.cols / 2, job.rows / 2];
    const jump = this.hop > 0 ? Math.abs(Math.sin(time * 9)) * 0.45 : 0;
    if (tall) group.position.set(-w * 0.45, -0.5 + jump, -h - 1.25);
    else group.position.set(-w - 1.5, -0.5 + jump, 0.4);
    group.rotation.set(-0.4, (tall ? 0.25 : 0.5) + Math.sin(time * 0.9) * 0.15, Math.sin(time * 2) * 0.03);
    const s = tall ? 1.05 : 1.35;
    group.scale.set(s, s * (1 + Math.sin(time * 3) * 0.02 - (jump > 0 ? 0 : 0.01)), s);
    this.sparks.render();
    world.light(0, 0, 0);
    if (this.show) {
      if (tall) world.aim(view, 34, [-1.5, 8.4, 9], [-0.2, 0, -0.4], true);
      else world.aim(view, 32, [-4.2, 5.4, 7.4], [-1, 0.1, 0], true);
      return;
    }
    const free = { top: view.top + (api.party ? 40 : 6), low: view.height - view.bottom - (tall ? 64 : 10) };
    const points = tall ? [[-w - 0.3, 0, h + 0.3], [w + 0.3, 0, h + 0.3], [-w - 0.3, 0, -h - 0.3], [w + 0.3, 0, -h - 0.3], [-w * 0.45, 1.3, -h - 1.25]] : [[-w - 2.2, 0, h + 0.3], [w + 2.2, 0, h + 0.3], [-w - 0.3, 0.2, -h - 0.4], [w + 0.3, 0.2, -h - 0.4]];
    world.frame(view, 30, free, points as [number, number, number][], (d, shift) => [[0, d * 0.84, d * 0.54 + shift], [0, 0, shift]]);
    this.overlay(ctx, view);
  }

  private overlay(ctx: CanvasRenderingContext2D, view: View) {
    const { button, keys, time } = this;
    const live = keys > 0 && !this.done;
    roundRect(ctx, button.x - button.w / 2, button.y - 25, button.w, 50, 10, INK);
    roundRect(ctx, button.x - button.w / 2 + 3, button.y - 22, button.w - 6, 44, 8, live ? GOLD : '#8a9ab4');
    text(ctx, `Llave maestra · ${keys}`, button.x, button.y + 1, 16, INK);
    const tips: Record<string, string> = { 1: 'Toca los tubos para girarlos', 4: 'Los tubos oxidados no giran', 7: 'Base azul: agua fría. Base roja: caliente', 13: 'Los engranajes del mismo color giran a la vez' };
    const intro = tips[this.level.id];
    const message = this.note.t > 0 ? this.note.text : intro && time < 5 ? intro : '';
    if (!message) return;
    const wide = Math.min(view.width - 16, message.length * 9.4 + 40);
    const y = view.top + (this.api.party ? 58 : 24);
    ctx.save();
    ctx.globalAlpha = clamp((this.note.t > 0 ? this.note.t : 5 - time) * 4, 0, 1);
    roundRect(ctx, view.width / 2 - wide / 2, y - 20, wide, 40, 8, INK);
    roundRect(ctx, view.width / 2 - wide / 2 + 3, y - 17, wide - 6, 34, 6, CHALK);
    text(ctx, message, view.width / 2, y + 1, Math.min(17, (wide - 24) / (message.length * 0.53)), INK);
    ctx.restore();
  }
}
