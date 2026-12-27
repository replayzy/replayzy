import { BaseScene, circle, clamp, damp, lerp, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { BAG } from './bag';
import { BLOCKS, LEVELS } from './levels';
import { BLIND, BLOCK, MOODS, Owl, Yard } from './models';
import { Patio, solve } from './patio';

const INK = '#141733';
const CREAM = '#f6efe0';
const [CW, CH] = [1.62, 1.72];
const TIPS: Record<string, string> = {
  1: 'Llama a una ventana: cambian ella y las de al lado', 2: 'Hay que dormir a todo el patio', 13: 'Persiana naranja: la cotilla despierta a toda su planta', 15: 'Tendedero: las dos ventanas unidas cambian a la vez',
  19: 'Persiana verde: las tuberías cambian toda la columna', 25: 'Persiana morada: cambia las cuatro diagonales', 27: 'Aspa: no molestar. Tendrás que dormirlo desde fuera', 29: 'Persiana beis: el abuelo sordo sólo se oye a sí mismo',
};

/** De noche, en un patio de luces. El búho sereno llama a las ventanas hasta que todos duermen. */
export class PatioDeVecinosScene extends BaseScene {
  readonly patio: Patio;
  readonly world = new Yard();
  private readonly level;
  private readonly show: boolean;
  private readonly sparks: Sparks;
  private readonly owl: Owl;
  private readonly glow: number[];
  private readonly at = { x: 0, y: 0, z: 1.6, flap: 0, knock: 0 };
  private target = -1;
  private held = -1;
  private cursor = -1;
  private hinted = -1;
  private hints: number;
  private helped = false;
  private odd = 0;
  private offs = 0;
  private plan: number[] = [];
  private wait = 1;
  /** Cuánto se queda el búho junto a la ventana antes de volver a su sitio. */
  private rest = 0;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.level = (show ? LEVELS[17] : LEVELS.find((item) => item.id === api.level)) ?? LEVELS[0]!;
    this.patio = new Patio(this.level);
    this.glow = this.patio.lights.map(Number);
    this.sparks = new Sparks(this.world.scene, { max: 300 });
    const skin = BAG.skins.find(({ id }) => id === api.skin) ?? BAG.skins[0]!;
    this.owl = new Owl(skin.id, ...skin.colors);
    this.world.scene.add(this.owl.group);
    this.hints = 2 + api.upgrade('hint');
    this.at.x = -this.patio.cols * CW * 0.5 - 0.6;
    this.at.y = 0.6;
  }

  private get zone() { return Math.floor(LEVELS.indexOf(this.level) / 6); }
  private get tall() { return this.api.view.height > this.api.view.width; }
  private spot(i: number) {
    const { cols, rows } = this.patio;
    return { x: ((i % cols) - (cols - 1) / 2) * CW, y: (rows - 1 - Math.floor(i / cols)) * CH + 2.9 };
  }
  private get buttons() {
    const { width, height, bottom, top } = this.api.view;
    return this.tall ? [{ id: 'undo', x: width / 2 - 66, y: height - bottom - 48 }, { id: 'hint', x: width / 2 + 66, y: height - bottom - 48 }] : [{ id: 'undo', x: width - 60, y: top + (height - top - bottom) / 2 - 58 }, { id: 'hint', x: width - 60, y: top + (height - top - bottom) / 2 + 58 }];
  }

  private pick(x: number, y: number) {
    let best = -1;
    let near = Infinity;
    for (let i = 0; i < this.patio.kinds.length; i++) {
      if (this.patio.kinds[i] === '.') continue;
      const spot = this.spot(i);
      const at = this.world.project(this.api.view, spot.x, spot.y, -0.2);
      const side = this.world.project(this.api.view, spot.x + CW / 2, spot.y, -0.2);
      const reach = Math.abs(side.x - at.x) * 1.15;
      const d = Math.max(Math.abs(at.x - x), Math.abs(at.y - y));
      if (d < reach && d < near) [near, best] = [d, i];
    }
    return best;
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (this.show) return;
    if (type === 'down') {
      const button = this.buttons.find((item) => Math.hypot(item.x - x, item.y - y) < 44);
      if (button) this.press(button.id);
      else this.held = this.pick(x, y);
      this.cursor = -1;
    } else if (type === 'move' && this.held >= 0) this.held = this.pick(x, y);
    else if (type === 'up' || type === 'cancel') {
      if (type === 'up' && this.held >= 0) this.ring(this.held);
      this.held = -1;
    }
  }

  protected action(action: string, down: boolean) {
    if (!down) return;
    const { cols, rows, kinds } = this.patio;
    const move = ({ left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] } as Record<string, [number, number]>)[action];
    if (move) {
      const from = this.cursor < 0 ? 0 : this.cursor;
      let [x, y] = [from % cols, Math.floor(from / cols)];
      do {
        x += move[0];
        y += move[1];
      } while (x >= 0 && y >= 0 && x < cols && y < rows && kinds[y * cols + x] === '.');
      this.cursor = x >= 0 && y >= 0 && x < cols && y < rows && this.cursor >= 0 ? y * cols + x : from;
    } else if (action === 'tap') this.ring(Math.max(0, this.cursor));
    else this.press(action);
  }

  private press(id: string) {
    const { patio, api } = this;
    if (id === 'undo') {
      const back = patio.undo();
      if (back < 0) return;
      this.target = back;
      this.rest = 0.7;
      api.play('jump', 0.7);
    } else if (id === 'hint' && this.hints > 0) {
      this.hinted = solve(patio)?.[0] ?? -1;
      this.hints -= 1;
      this.helped = true;
      api.play('coin');
    }
  }

  private ring(i: number) {
    const { patio, api } = this;
    const before = [...patio.lights];
    if (!patio.ring(i)) {
      if (patio.kinds[i] === 's') {
        api.play('hit', 1.5);
        this.shake.add(4);
      }
      return;
    }
    this.target = i;
    this.rest = 1.1;
    this.hinted = -1;
    this.at.knock = 1;
    if (patio.kinds[i] !== 'n') this.odd += 1;
    api.play('tap', 0.7);
    for (const j of patio.reach(i)) {
      const { x, y } = this.spot(j);
      if (before[j]) this.offs += 1;
      this.sparks.burst(x, y, 0.2, { count: before[j] ? 5 : 8, color: before[j] ? ['#8a9ae8', '#c8d0ff'] : ['#ffd76a', '#fff4c0'], speed: 2.4, size: 0.1, up: 1.5 });
    }
    api.play(patio.left < before.filter(Boolean).length ? 'catch' : 'bounce', 1.5 - (patio.left / patio.kinds.length) * 0.8);
    if (patio.solved && !this.show) this.sleep();
  }

  private sleep() {
    const { patio, level, api } = this;
    const moves = patio.history.length;
    const slack = api.upgrade('slack');
    const stars = moves <= level.par + slack ? 3 : moves <= level.par + 3 + slack ? 2 : 1;
    api.play('win');
    for (let i = 0; i < 6; i++) this.sparks.burst((i - 2.5) * 1.5, patio.rows * CH + 3, 0.5, { count: 14, color: ['#ffd76a', '#ffffff', '#a8b4ff'], speed: 5, size: 0.16, up: 4 });
    this.end('¡Silencio, por fin!', {
      delay: 1.9, outcome: 'won', stars, detail: stars < 3 ? `Se puede con ${level.par} ${level.par === 1 ? 'llamada' : 'llamadas'}.` : undefined,
      stats: [{ label: 'Llamadas', value: String(moves) }, { label: 'Mínimo', value: String(level.par) }, { label: 'Pistas', value: this.helped ? 'Sí' : 'Ninguna' }],
      coins: 5 + stars * 4 + Math.floor(Number(level.id) / 2) + api.upgrade('coin') * 4,
      counts: { wins: 1, off: this.offs, perfect: Number(stars === 3), solo: Number(!this.helped), odd: this.odd, block: Number(level.id) },
    });
  }

  protected step(dt: number) {
    if (!this.show || (this.wait -= dt) > 0) return;
    const { patio } = this;
    this.wait = 1.1;
    if (patio.solved) {
      this.wait = 2;
      const windows = patio.kinds.flatMap((_, i) => (patio.can(i) ? [i] : []));
      this.plan = windows.filter(() => this.rng() < 0.25);
      for (const i of this.plan) for (const j of patio.reach(i)) patio.lights[j] = !patio.lights[j];
    } else this.ring(solve(patio)![0]!);
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    const { at, patio } = this;
    for (const [i, on] of patio.lights.entries()) this.glow[i] = damp(this.glow[i]!, Number(on), 9, dt);
    const home = { x: -patio.cols * CW * 0.5 - (this.tall ? -0.4 : 0.95), y: this.tall ? 0.05 : 1.6, z: this.tall ? 2.2 : 1.9 };
    if ((this.rest -= dt) < 0) this.target = -1;
    const { target } = this;
    const spot = target >= 0 ? this.spot(target) : null;
    const goal = spot ? { x: spot.x + 0.62, y: spot.y - 0.85, z: 0.85 } : home;
    const far = Math.hypot(goal.x - at.x, goal.y - at.y);
    at.flap = damp(at.flap, clamp(far, 0, 1), 8, dt);
    at.x = damp(at.x, goal.x, 9, dt);
    at.y = damp(at.y, goal.y, 9, dt);
    at.z = damp(at.z, goal.z, 6, dt);
    at.knock = Math.max(0, at.knock - dt * 1.6);
  }

  override hud() {
    const { patio, level } = this;
    return [{ label: BLOCKS[this.zone]!, value: level.name }, { label: 'Despiertos', value: String(patio.left), hot: patio.left <= 2 }, { label: 'Llamadas', value: `${patio.history.length}/${level.par}` }];
  }

  private house(time: number) {
    const { patio, world: { bits, signs, heads }, zone } = this;
    const { cols, rows, kinds } = patio;
    const look = BLOCK[zone]!;
    const right = (cols * CW) / 2;
    const top = 2.9 + (rows - 0.5) * CH;
    bits.floor.put(0, 0, 0, { color: look.floor });
    for (let i = 0; i < 40; i++) if (i % 2 === (i >> 3) % 2) bits.tile.put((i % 8 - 3.5) * 1.6, 0, (i >> 3) * 1.6 + 0.6, { color: look.trim, sy: 0.4 });
    for (let x = 0; x < cols; x++) {
      bits.wall.put((x - (cols - 1) / 2) * CW, 1.18, 0, { color: look.wall[1], sy: 1.02 });
      bits.wall.put((x - (cols - 1) / 2) * CW, 0.4, 0, { color: look.trim, sy: 0.5, sz: 1.06 });
      bits.roof.put((x - (cols - 1) / 2) * CW, top, 0, { color: look.roof });
    }
    bits.door.put(cols % 2 ? 0 : CW / 2, 0.02, -0.32);
    bits.chimney.put(right - 0.9, top + 0.1, -0.9);
    for (let i = 0; i < 5; i++) {
      const t = (time * 0.25 + i / 5) % 1;
      bits.smoke.put(right - 0.9 + Math.sin(t * 5 + i) * 0.25, top + 1.4 + t * 2, -0.9, { s: 0.5 + t });
    }
    bits.cat.put(-right + 0.8 + Math.sin(time * 0.3) * 0.5, top + 0.42, 0, { ry: Math.cos(time * 0.3) > 0 ? 1.2 : -1.2 });
    const reached = new Set(this.held >= 0 && patio.can(this.held) ? patio.reach(this.held) : this.cursor >= 0 && patio.can(this.cursor) ? patio.reach(this.cursor) : []);
    for (const [i, kind] of kinds.entries()) {
      const { x, y } = this.spot(i);
      bits.wall.put(x, y, 0, { color: look.wall[((i % cols) + Math.floor(i / cols)) % 2] });
      if (kind === '.') {
        bits.brick.put(x, y, 0, { color: look.trim });
        continue;
      }
      const glow = this.glow[i]!;
      bits.dark.put(x, y, 0);
      if (glow > 0.04) bits.lit.put(x, y, 0, { color: '#ffd76a' });
      const wake = Math.sin(time * 3 + i * 2.1);
      if (glow > 0.45) heads[(i * 7 + zone) % heads.length]!.put(x + wake * 0.05, y - 0.12 + Math.abs(wake) * 0.05 - (1 - glow) * 0.6, -0.14, { rz: wake * 0.12, s: 1.05 * Math.min(1, glow * 1.4) });
      bits.frame.put(x, y, 0, { color: look.trim });
      bits.blind.put(x, y + 0.56, 0, { sy: 0.13 + (1 - glow) * 0.87, color: BLIND[kind]! });
      if (glow < 0.4) for (let k = 0; k < 2; k++) {
        const t = (time * 0.4 + k / 2 + i * 0.37) % 1;
        bits.z.put(x + 0.18 + t * 0.25, y - 0.1 + t * 0.6, 0.1, { s: Math.sin(t * Math.PI) * 0.7 * (1 - glow), color: '#c8d4ff' });
      }
      const sign = signs[kind >= '1' && kind <= '3' ? '1' : kind];
      if (sign) {
        bits.plate.put(x, y, 0, { color: BLIND[kind]! });
        sign.put(x, y - 0.72, 0.1);
      } else for (const k of [-1, 1]) if ((i + k) % 3) bits.pot.put(x + k * 0.36, y - 0.5, -0.04, { s: 0.95 });
      const hot = i === this.hinted;
      if (reached.has(i)) bits.ring.put(x, y, 0, { color: '#6affd0', s: i === this.held || i === this.cursor ? 1.04 : 0.96 });
      else if (hot) bits.ring.put(x, y, 0, { color: '#ffffff', s: 1 + Math.sin(time * 8) * 0.04 });
      else if (i === this.cursor) bits.ring.put(x, y, 0, { color: '#ff8a7a' });
    }
    for (const kind of ['1', '2', '3']) {
      const pair = kinds.flatMap((item, i) => (item === kind ? [this.spot(i)] : []));
      if (pair.length < 2) continue;
      const [a, b] = [pair[0]!, pair[1]!];
      const at = (t: number) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) - 0.72 - Math.sin(t * Math.PI) * 0.35, z: 0.2 + Math.sin(t * Math.PI) * 0.45 });
      for (let k = 0; k < 10; k++) {
        const [p, q] = [at(k / 10), at((k + 1) / 10)];
        const long = Math.hypot(q.x - p.x, q.y - p.y);
        bits.rope.put((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2, { sx: long * 1.06, rz: Math.atan2(q.y - p.y, q.x - p.x), color: BLIND[kind]! });
        if (k % 3 === 2) bits.cloth.put(q.x, q.y, q.z, { rz: Math.sin(time * 2 + k) * 0.12, s: 0.85, color: k % 2 ? '#ffffff' : BLIND[kind]! });
      }
    }
  }

  private city(time: number) {
    const { world: { bits }, zone } = this;
    for (let i = 0; i < 20; i++) {
      const mix = Math.abs(Math.sin(i * 91.7) * 4375.5) % 1;
      const [x, h, z] = [(i - 9.5) * 2.9, 5 + mix * 8, -9 - (i % 3) * 2];
      bits.far.put(x, 0, z, { sx: 2.7, sy: h, color: BLOCK[zone]!.floor });
      for (let k = 0; k < 5; k++) if ((i * 5 + k * 3) % 4) bits.farlit.put(x + (k % 2 ? 0.6 : -0.6), 2.4 + k * 1.05, z + 0.3, { color: h > 4 + k ? '#ffe08a' : BLOCK[zone]!.floor });
    }
    for (let i = 0; i < 60; i++) {
      const mix = Math.abs(Math.sin(i * 37.1) * 9375.5) % 1;
      bits.star.put((i / 59 - 0.5) * 62, 8 + mix * 18, -20, { s: 0.7 + Math.sin(time * 2 + i) * 0.4 });
    }
    const y = this.tall ? 17 : 14.5;
    bits.moon.put(this.tall ? 3.5 : 9, y, -16);
    bits.halo.put(this.tall ? 3.5 : 9, y, -16, { s: 1 + Math.sin(time) * 0.03 });
    const side = (this.patio.cols * CW) / 2 + 1.3;
    for (const k of [-1, 1]) bits.tree.put(k * side, 0, 0.8, { s: 1.15 });
    if (zone === 4) for (let i = 0; i < 80; i++) bits.flake.put(((i * 7.3) % 22) - 11 + Math.sin(time + i) * 0.4, 14 - ((time * 1.3 + i * 0.83) % 14), (i % 5) - 1);
    if (zone === 5) for (let i = 0; i < 18; i++) {
      const t = i / 17;
      bits.lamp.put((t - 0.5) * (side * 2 + 2), 2.05 - Math.sin(((t * 3) % 1) * Math.PI) * 0.35, 1.6, { color: ['#ff6a6a', '#ffd23f', '#6ae0a0', '#6ab8ff'][i % 4], s: 1 + Math.sin(time * 4 + i) * 0.06 });
    }
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, time, patio, at, api } = this;
    const mood = MOODS[this.zone]!;
    world.blend(mood, mood, 0);
    world.begin();
    this.city(time);
    this.house(time);
    world.flush();
    this.sparks.render();
    this.owl.group.position.set(at.x, at.y + Math.sin(time * 4) * 0.05, at.z);
    this.owl.group.rotation.y = this.target >= 0 && at.flap < 0.3 && this.at.knock > 0 ? -2.4 : clamp((this.target >= 0 ? this.spot(this.target).x - at.x : 0) * 0.4, -0.7, 0.7);
    this.owl.pose(time, at.flap, at.knock);
    this.owl.group.scale.setScalar(0.92);
    const half = (patio.cols * CW) / 2;
    const top = 2.9 + (patio.rows - 0.5) * CH;
    world.light(0, top / 2, 0);
    const jolt = this.shake.offset();
    const jx = jolt.x * 0.01;
    const free = { top: view.top + (api.party ? 42 : 10), low: view.height - view.bottom - (this.tall ? 96 : 14) };
    const mid = (top + 1.2) / 2;
    const points: [number, number, number][] = [[-half - 0.3, top + 0.8, 0], [half + 0.3, top + 0.8, 0], [-half - 0.3, 1.2, 0.6], [half + 0.3, 1.2, 0.6]];
    world.frame(view, 28, free, points, (d, s) => [[jx, mid + d * 0.1 - s, d], [jx, mid - s, 0]]);
    if (this.show) {
      const spin = Math.sin(time * 0.25) * 5;
      world.aim(view, this.tall ? 44 : 34, [spin, 5.5, 15.5], [0, 6, 0], true);
      return;
    }
    this.overlay(ctx, view);
  }

  private overlay(ctx: CanvasRenderingContext2D, view: View) {
    const { time, level, patio } = this;
    for (const { id, x, y } of this.buttons) {
      const live = id === 'undo' ? patio.history.length > 0 : this.hints > 0;
      ctx.save();
      ctx.globalAlpha = live ? 1 : 0.45;
      circle(ctx, x, y, 36, INK);
      circle(ctx, x, y, 32, id === 'undo' ? CREAM : '#ffd76a');
      ctx.strokeStyle = ctx.fillStyle = INK;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (id === 'undo') {
        ctx.arc(x, y + 1, 12, -2.6, 1.9);
        ctx.stroke();
        ctx.beginPath();
        for (const [dx, dy] of [[-18, -3], [-13, -15], [-4, -5]] as const) ctx.lineTo(x + dx, y + dy);
        ctx.fill();
      } else {
        ctx.arc(x, y - 5, 10, 0, Math.PI * 2);
        ctx.stroke();
        roundRect(ctx, x - 6, y + 8, 12, 9, 3, INK);
        circle(ctx, x + 25, y - 23, 12, INK);
        text(ctx, String(this.hints), x + 25, y - 22, 14, CREAM);
      }
      ctx.restore();
    }
    const tip = TIPS[level.id];
    if (!tip || time > 9 || patio.history.length > 3) return;
    const wide = Math.min(view.width - 16, tip.length * 9.4 + 36);
    const y = view.top + (this.api.party ? 60 : 26);
    ctx.save();
    ctx.globalAlpha = clamp((9 - time) * 3, 0, 1);
    roundRect(ctx, view.width / 2 - wide / 2, y - 20, wide, 40, 20, INK);
    roundRect(ctx, view.width / 2 - wide / 2 + 3, y - 17, wide - 6, 34, 17, CREAM);
    text(ctx, tip, view.width / 2, y + 1, Math.min(16, (wide - 26) / (tip.length * 0.58)), INK);
    ctx.restore();
  }
}
