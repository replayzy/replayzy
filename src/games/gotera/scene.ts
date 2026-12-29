import { BaseScene, clamp, damp } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Dust, label } from '@/game-kit/studio';
import { LEVELS, ZONES } from './levels';
import { COLD, FILLS, HOT, House, MIXED, MOODS, ROOMS } from './models';
import { Plumbing, SIDES } from './plumbing';

const TYPE = { family: "'Barlow Condensed'" };
const GOLD = '#e0b050';
const TINT = ['#c4cedc', COLD, HOT, MIXED];
/** Cada pareja de engranajes lleva su color y su número. */
const PAIRS = ['#b08828', '#4c7450', '#a04c30', '#446c8c', '#b8b0a0', '#6c5038'];
interface Look { angle: number; flow: number; water: number; joy: number }

/** Fontanería en 3D: gira los tubos hasta que cada cliente tenga su agua, fría o caliente. */
export class GoteraScene extends BaseScene {
  readonly level;
  job: Plumbing;
  readonly world: House;
  private readonly dust: Dust;
  private readonly show: boolean;
  private looks: Look[];
  private cursor: number | null = null;
  private keys: number;
  private used = 0;
  private gears = 0;
  private note = { text: '', t: 0 };
  private done = 0;
  private wait = 1;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.level = (show ? LEVELS[7] : LEVELS.find((item) => item.id === api.level)) ?? LEVELS[0]!;
    this.job = new Plumbing(this.level);
    this.world = new House(this.level.zone, api.skin);
    this.dust = new Dust(this.world.scene, 300, 6, 0.6);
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
    this.dust.burst(x, 0.4, z, { count: 14, color: ['#ffc060', '#ffe4a8'], speed: 2.6, size: 0.035, grow: 0, life: 0.5, up: 2, alpha: 1 });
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
      this.dust.burst(x, 0.4, z, { count: 9, color: ['#a8643c', '#6c3c24'], speed: 1.2, size: 0.05, grow: 0.12, life: 0.6, up: 1, alpha: 0.8 });
      return;
    }
    if (job.pipes[index]!.link >= 0) this.gears += 1;
    this.after(before);
  }

  private after(before: number) {
    const { job, api } = this;
    this.api.play(job.wet > before ? 'catch' : 'tap', job.wet > before ? 0.8 + (job.wet / job.total) * 0.8 : 1);
    if (job.pipes.some((pipe) => pipe?.wet === 3)) this.say('Se han mezclado la fría y la caliente');
    if (!job.solved) return;
    this.done = 0.001;
    const care = api.upgrade('care');
    const stars = job.moves <= job.par + 2 + care ? 3 : job.moves <= job.par * 1.5 + 4 + care ? 2 : 1;
    const guests = job.pipes.filter((pipe, i) => pipe && job.isEnd(i)).length;
    api.play('win');
    if (this.show) return;
    this.end('Ni una gota', {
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
    this.dust.update(dt);
    this.note.t -= dt;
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
        this.dust.burst(x, 0.45, z, { count: 8, color: [TINT[pipe.water]!, '#e4f0f4'], speed: 1.1, size: 0.035, grow: 0, life: 0.45, up: 1.6, alpha: 0.9 });
      }
      look.joy = happy ? look.joy + dt : 0;
    });
  }

  override hud() {
    return [{ label: ZONES[this.level.zone]!, value: this.level.name }, { label: 'Con agua', value: `${this.job.wet}/${this.job.total}`, hot: this.job.solved }, { label: 'Giros', value: `${this.job.moves} / ${this.job.par}` }];
  }

  private room(time: number) {
    const { world, job, tall } = this;
    const { bits, corner } = world;
    const { bed, rim } = ROOMS[this.level.zone]!;
    const [w, h] = [job.cols, job.rows];
    bits.floor.put(0, -0.5, 0);
    bits.slab.put(0, -0.46, 0, { sx: w + 0.5, sy: 0.3, sz: h + 0.5, color: bed });
    bits.slab.put(0, -0.2, 0, { sx: w + 0.3, sy: 0.3, sz: h + 0.3, color: bed });
    // Bastidor de perfil alrededor del tablero.
    for (const k of [-1, 1]) {
      bits.slab.put(0, -0.12, k * (h / 2 + 0.2), { sx: w + 0.64, sy: 0.42, sz: 0.24, color: rim });
      bits.slab.put(k * (w / 2 + 0.2), -0.12, 0, { sx: 0.24, sy: 0.415, sz: h + 0.16, color: rim });
    }
    const [px, pz] = [w / 2 + 2.5, h / 2 + 1.9];
    const [big, small, extra] = corner;
    big!.put(tall ? 0.9 : px + 0.7, -0.5, tall ? -pz - 0.7 : -pz + 1.4, { ry: -0.35 });
    big!.put(-px * 0.95, -0.5, -pz - 2.6, { ry: 0.3 });
    small!.put(tall ? 0.7 : px + 0.3, -0.5, tall ? pz + 0.6 : pz - 2.6, { ry: -0.5 });
    if (extra) for (let i = 0; i < 46; i++) {
      const a = i * 2.4;
      const r = 1.15 + (i % 7) * 0.16;
      extra.put(Math.cos(a) * (w / 2 + 0.6) * r * 1.15, -0.55, Math.sin(a) * (h / 2 + 0.6) * r * 1.2, { ry: a, s: 0.5 + (i % 5) * 0.1, color: '#7c8c48' });
    }
    bits.toolbox.put(tall ? -w / 2 + 0.6 : -w / 2 - 2.1, -0.5, tall ? -pz - 0.1 : -h / 2 + 0.7, { ry: 0.35 });
    bits.wrench.put(tall ? -w / 2 + 0.7 : -w / 2 - 1.35, -0.44, tall ? pz : h / 2 - 1.2, { ry: tall ? 1.2 : 0.5 });
    if (this.level.zone === 4) for (let i = 0; i < 16; i++) {
      const t = (time * 0.07 + i / 16) % 1;
      const glow = Math.round(Math.sin(t * Math.PI) * 26);
      bits.steam.put(((i * 5.3) % 16) - 8 + Math.sin(time * 0.3 + i) * 0.5, t * 3, -pz - 0.5 - (i % 4), { s: 1.4 + t * 1.6, color: `rgb(${glow}, ${glow}, ${glow})` });
    }
  }

  private plumbing(time: number) {
    const { job, looks } = this;
    const { bits, ends } = this.world;
    const { plate, rim } = ROOMS[this.level.zone]!;
    const pairs = this.pairs();
    job.pipes.forEach((pipe, i) => {
      const { x, z } = this.spot(i);
      if (!pipe) {
        bits.blank.put(x, -0.03, z, { color: rim });
        return;
      }
      const look = looks[i]!;
      const source = job.sources.indexOf(i);
      const end = job.isEnd(i);
      bits.plate.put(x, 0, z, { color: plate });
      const twist = (look.angle - pipe.turns) * -(Math.PI / 2);
      const lift = 0.2 + Math.min(0.16, Math.abs(look.angle - pipe.turns) * 0.25);
      const color = TINT[look.water]!;
      const full = look.flow > 0.04 ? 0.35 + look.flow * 0.65 : 0;
      pipe.open.forEach((open, side) => {
        if (!open) return;
        const [dx, dz] = SIDES[side]!;
        const ry = Math.atan2(dx, dz) + twist;
        bits.glass.put(x, lift, z, { ry });
        if (full) bits.water.put(x, lift, z, { ry, sx: full, sy: full, sz: 1, color });
        (pipe.rusty ? bits.crusty : bits.flange).put(x, lift, z, { ry });
        // Burbujas que corren por dentro.
        if (look.flow > 0.8 && source < 0) for (let k = 0; k < 2; k++) {
          const t = (time * 0.8 + side * 0.3 + i * 0.17 + k * 0.45) % 1;
          bits.bead.put(x + Math.sin(ry) * t * 0.36, lift + 0.115, z + Math.cos(ry) * t * 0.36, { s: 0.5 + ((i + k) % 3) * 0.25 });
        }
      });
      if (source >= 0) {
        bits.valve.put(x, 0, z);
        bits.wheel.put(x, 0, z, { ry: 0.4 + (this.done ? time * 0.8 : 0), color: source ? '#a83420' : '#1c6c9c' });
      } else if (!end) {
        bits.hub.put(x, lift, z);
        if (full) bits.core.put(x, lift, z, { s: full, color });
      }
      if (pipe.rusty && source < 0 && !end) bits.clamp.put(x, 0, z, { ry: pipe.open[1] && pipe.open[3] ? Math.PI / 2 : 0 });
      if (pipe.link >= 0) bits.gear.put(x, end ? 0.06 : lift + 0.2, z, { ry: look.angle * -(Math.PI / 2), s: end ? 1.62 : 1, sy: 1, color: PAIRS[pairs.get(i)! % 6] });
      if (!end) return;
      const hot = pipe.water === 2;
      const kind = (hot ? 4 : 0) + ((i * 7 + this.level.seed) % 4);
      const raise = pipe.link >= 0 ? 0.11 : 0;
      bits.base.put(x, raise, z, { color: hot ? '#8c3828' : '#24648c' });
      const [tx, tz] = this.free(pipe.open);
      (hot ? bits.hot : bits.cold).put(x + tx * 0.33, 0.01, z + tz * 0.33);
      ends[kind]!.put(x, raise + 0.05, z, { ry: ((i * 5) % 7) * 0.09 - 0.3, s: 1.02 });
      const fill = FILLS[kind];
      if (fill && look.flow > 0.1) bits.fill.put(x, raise + 0.05 + fill.low, z, { ry: ((i * 5) % 7) * 0.09 - 0.3, sx: fill.r * (fill.long ?? 1), sz: fill.r, sy: Math.max(0.01, (fill.high - fill.low) * look.flow), color });
      if (look.joy > 0) bits.lit.put(x, raise + 0.075, z, { color: hot ? '#ff8c60' : '#74d0ff' });
      if (look.joy > 0 && hot) for (let k = 0; k < 4; k++) {
        const t = (time * 0.4 + k / 4 + i * 0.13) % 1;
        const glow = Math.round(Math.sin(t * Math.PI) * 44);
        bits.steam.put(x + Math.sin(t * 5 + k * 2 + i) * 0.06, 0.5 + t * 0.6, z, { s: 0.1 + t * 0.2, color: `rgb(${glow}, ${glow}, ${glow})` });
      }
    });
    job.leaks().slice(0, 24).forEach(({ index, side, water }) => {
      const look = looks[index]!;
      if (look.flow < 0.7) return;
      const { x, z } = this.spot(index);
      const [dx, dz] = SIDES[side]!;
      const color = TINT[water]!;
      bits.puddle.put(x + dx * 0.64, 0.025, z + dz * 0.64, { color, s: 0.95 + Math.sin(time * 1.5 + index) * 0.06, sy: 1, ry: index });
      for (let k = 0; k < 3; k++) {
        const t = (time * 1.5 + k / 3 + index * 0.21) % 1;
        bits.drip.put(x + dx * (0.5 + t * 0.14) + Math.sin(k * 9) * 0.03, 0.16 - t * t * 0.14, z + dz * (0.5 + t * 0.14) + Math.cos(k * 9) * 0.03, { color, s: 0.95 - t * 0.35 });
      }
    });
    if (this.cursor !== null) {
      const { x, z } = this.spot(this.cursor);
      bits.mark.put(x, 0.05, z, { color: GOLD, s: 1 + Math.sin(time * 5) * 0.015 });
      const link = job.pipes[this.cursor]?.link ?? -1;
      if (link >= 0) bits.mark.put(this.spot(link).x, 0.05, this.spot(link).z, { color: '#ffffff' });
    }
  }

  /** Esquina libre de la casilla para la chapita, lejos de la boca del tubo. */
  private free(open: readonly boolean[]) { return [open[1] ? -1 : 1, open[2] ? -1 : 1] as const; }

  /** Número de pareja de cada engranaje. */
  private pairs() {
    const found = new Map<number, number>();
    this.job.pipes.forEach((pipe, i) => { if (pipe && pipe.link > i) { const n = found.size / 2; found.set(i, n).set(pipe.link, n); } });
    return found;
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, time, tall, job, api } = this;
    const mood = MOODS[this.level.zone]!;
    world.blend(mood, mood, 0);
    world.begin();
    this.room(time);
    this.plumbing(time);
    world.flush();
    const [w, h] = [job.cols / 2, job.rows / 2];
    this.dust.render();
    world.light(0, 0, 0);
    if (this.show) {
      if (tall) world.aim(view, 34, [-1.5, 8.4, 9], [-0.2, 0, -0.4], true);
      else world.aim(view, 32, [-4.2, 5.4, 7.4], [-1, 0.1, 0], true);
      return;
    }
    const free = { top: view.top + (api.party ? 40 : 6), low: view.height - view.bottom - (tall ? 64 : 10) };
    const side = tall ? 0.35 : 1;
    const points: [number, number, number][] = [[-w - side, 0, h + 0.35], [w + side, 0, h + 0.35], [-w - 0.35, 0.2, -h - 0.35], [w + 0.35, 0.2, -h - 0.35]];
    world.frame(view, 30, free, points, (d, shift) => [[0, d * 0.86, d * 0.5 + shift], [0, 0, shift]]);
    // El número dice qué engranajes van juntos sin depender del color.
    for (const [i, n] of this.pairs()) {
      const { x, z } = this.spot(i);
      const end = job.isEnd(i);
      const at = end ? world.project(view, x + this.free(job.pipes[i]!.open)[0] * 0.38, 0.12, z - this.free(job.pipes[i]!.open)[1] * 0.38) : world.project(view, x, 0.5, z);
      const size = clamp((view.width / job.cols) * 0.14, 12, 17);
      ctx.fillStyle = 'rgb(14 22 26 / .85)';
      ctx.beginPath();
      ctx.arc(at.x, at.y, size * 0.62, 0, Math.PI * 2);
      ctx.fill();
      label(ctx, String(n + 1), at.x, at.y + 1, size, '#ffffff', TYPE);
    }
    this.overlay(ctx, view);
  }

  private overlay(ctx: CanvasRenderingContext2D, view: View) {
    const { button, keys, time } = this;
    const live = keys > 0 && !this.done;
    ctx.fillStyle = 'rgb(12 20 24 / .86)';
    ctx.fillRect(button.x - button.w / 2, button.y - 23, button.w, 46);
    ctx.fillStyle = live ? GOLD : '#647074';
    ctx.fillRect(button.x - button.w / 2, button.y - 23, 4, 46);
    label(ctx, `Llave maestra · ${keys}`, button.x + 2, button.y + 1, 19, live ? '#ffffff' : '#a8b4b8', TYPE);
    const tips: Record<string, string> = { 1: 'Toca los tubos para girarlos', 4: 'Los tubos oxidados no giran', 7: 'Placa azul: agua fría. Placa roja: caliente', 13: 'Los engranajes con el mismo número giran a la vez' };
    const intro = tips[this.level.id];
    const message = this.note.t > 0 ? this.note.text : intro && time < 5 ? intro : '';
    if (!message) return;
    const size = this.tall ? 18 : 21;
    const y = view.top + (this.api.party ? 58 : 24);
    ctx.save();
    ctx.globalAlpha = clamp((this.note.t > 0 ? this.note.t : 5 - time) * 4, 0, 1);
    ctx.font = `600 ${size}px ${TYPE.family}, system-ui, sans-serif`;
    const wide = ctx.measureText(message).width + 32;
    ctx.fillStyle = 'rgb(12 20 24 / .86)';
    ctx.fillRect(view.width / 2 - wide / 2, y - 18, wide, 36);
    label(ctx, message, view.width / 2, y + 1, size, '#ffffff', TYPE);
    ctx.restore();
  }
}
