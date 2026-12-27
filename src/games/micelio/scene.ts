import { BaseScene, circle, clamp, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { BAG } from './bag';
import { getLevel, LEVELS, MAP, WOODS } from './levels';
import type { MicelioLevel } from './levels';
import { FLOOR, Forest, lighter, MOODS, RIVAL, SIZE, Snail } from './models';
import { KINDS, MicelioSim, POWERS, TOWER_RANGE } from './sim';
import type { MicelioEvent, MushroomNode, Owner, Power } from './sim';

const INK = '#2c2030';
const CREAM = '#fff6e4';
const UNIT = 60;
const ORDER: readonly Power[] = ['rain', 'rush', 'armor'];
const NAMES: Record<Power, string> = { rain: 'LLUVIA', rush: 'PRISA', armor: 'CORAZA' };

/** Conquista el bosque: arrastra de tus setas a las demás para enviar esporas. */
export class MicelioScene extends BaseScene {
  readonly sim: MicelioSim;
  readonly level: MicelioLevel;
  readonly world = new Forest();
  private readonly sparks: Sparks;
  private readonly snail: Snail;
  private readonly show: boolean;
  private readonly colors: Record<Owner, readonly [string, string]>;
  private readonly selected = new Set<number>();
  private finger: { x: number; z: number } | null = null;
  private hover: number | null = null;
  private dragging = false;
  private tapTarget: number | null = null;
  private counts = { captures: 0, powers: 0, mothers: 0, towers: 0 };
  private think = 1;
  private flash: Partial<Record<Power, number>> = {};
  private note = { text: '', t: 0 };

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.level = show ? LEVELS[5]! : getLevel(api.level);
    this.sim = new MicelioSim(this.level, api.seed, { growth: 1 + api.upgrade('growth') * 0.07, speed: 1 + api.upgrade('speed') * 0.1, energy: 1 + api.upgrade('energy') * 0.25 });
    const skin = BAG.skins.find(({ id }) => id === api.skin) ?? BAG.skins[0]!;
    this.colors = { ...RIVAL, 1: skin.colors };
    this.sparks = new Sparks(this.world.scene, { max: 360 });
    this.snail = new Snail(skin.colors[0]);
    this.world.scene.add(this.snail.group);
  }

  private get tall() { return this.api.view.height > this.api.view.width; }
  private get zone() { return Math.floor(LEVELS.indexOf(this.level) / 6); }
  /** En vertical el mapa se gira 90° para aprovechar la pantalla. */
  private place(x: number, y: number) {
    const [a, b] = [(x - MAP.width / 2) / UNIT, (y - MAP.height / 2) / UNIT];
    return this.tall ? { x: b, z: -a } : { x: a, z: b };
  }

  private nodeAt(x: number, y: number, touch: boolean): MushroomNode | null {
    const { view } = this.api;
    const unit = this.world.project(view, 0.5, 0, 0).x - this.world.project(view, -0.5, 0, 0).x;
    let found: MushroomNode | null = null;
    let nearest = Infinity;
    for (const node of this.sim.nodes) {
      const { x: px, z } = this.place(node.x, node.y);
      const at = this.world.project(view, px, SIZE[node.kind] * 0.75, z);
      const d = Math.hypot(at.x - x, at.y - y);
      if (d < (SIZE[node.kind] * 0.95 + (touch ? 0.35 : 0.15)) * unit && d < nearest) [found, nearest] = [node, d];
    }
    return found;
  }

  private tool(i: number) {
    const { width, height, bottom } = this.api.view;
    return this.tall ? { x: width / 2 + (i - 1) * 112, y: height - bottom - 52 } : { x: width - 56, y: height / 2 + (i - 1) * 96 + 14 };
  }

  protected pointer({ type, x, y, touch }: PointerInput) {
    if (this.show) return;
    if (type === 'down') {
      const index = ORDER.findIndex((_, i) => Math.hypot(x - this.tool(i).x, y - this.tool(i).y) < 44);
      if (index >= 0) {
        this.cast(ORDER[index]!);
        return;
      }
    }
    const node = this.nodeAt(x, y, touch);
    this.finger = this.world.floorAt(this.api.view, x, y, 0.1);
    this.hover = node?.id ?? null;
    if (type === 'down') this.press(node);
    else if (type === 'move' && this.dragging && node?.owner === 1) this.selected.add(node.id);
    else if (type === 'up') this.release(node);
    else if (type === 'cancel') this.clear();
  }

  protected action(action: string, down: boolean) { if (down && action in POWERS) this.cast(action as Power); }

  private cast(power: Power) {
    if (!this.sim.power(power)) return;
    this.counts.powers += 1;
    this.flash[power] = 1;
    this.api.play('boost');
    for (const node of this.sim.nodes) if (node.owner === 1) {
      const { x, z } = this.place(node.x, node.y);
      this.sparks.burst(x, 1.5, z, { count: 14, color: power === 'rain' ? ['#6ad0ff', '#ffffff'] : power === 'rush' ? ['#ffd23f', '#ffffff'] : ['#b8c8e8', '#ffffff'], speed: 4, size: 0.14, up: 4 });
    }
  }

  private press(node: MushroomNode | null) {
    this.dragging = true;
    if (this.selected.size > 0 && node && !this.selected.has(node.id)) {
      this.tapTarget = node.id; // segundo toque: destino
      return;
    }
    this.clear();
    this.dragging = true;
    if (node?.owner === 1) {
      this.selected.add(node.id);
      this.api.play('tap');
    }
  }

  private release(node: MushroomNode | null) {
    this.dragging = false;
    if (!node) {
      this.clear();
      return;
    }
    // Soltar sobre la misma seta la deja elegida para el segundo toque.
    if (this.tapTarget !== node.id && this.selected.has(node.id) && this.selected.size === 1) return;
    const senders = [...this.selected].filter((from) => from !== node.id);
    const sent = senders.filter((from) => this.sim.send(from, node.id));
    if (senders.length > 0 && sent.length === 0 && senders.some((from) => !this.sim.reach(this.sim.nodes[from]!, node))) {
      this.note = { text: 'Hay un tronco en medio: da un rodeo', t: 2 };
      this.api.play('hit', 1.4);
    }
    this.clear();
  }

  private clear() {
    this.selected.clear();
    this.dragging = false;
    this.tapTarget = null;
  }

  protected step(dt: number) {
    const { sim } = this;
    if (this.over) return;
    sim.update(dt);
    if (this.show) {
      this.think -= dt;
      if (this.think < 0) {
        this.think = 1.4;
        sim.playTurn(1, 0.6);
      }
    }
    for (const id of this.selected) if (sim.nodes[id]?.owner !== 1) this.selected.delete(id);
    for (const event of sim.events.splice(0)) this.react(event);
    if (sim.winner !== null && !this.show) this.finale();
  }

  private react(event: MicelioEvent) {
    const { api, sim, colors } = this;
    const node = sim.nodes[event.node]!;
    const { x, z } = this.place(node.x, node.y);
    if (event.type === 'send' && event.owner === 1) api.play('jump', node.kind === 'swift' ? 1.2 : 0.8);
    if (event.type === 'hit' && this.rng() < 0.3) this.sparks.burst(x, 0.6, z, { count: 2, color: colors[event.owner][0], speed: 3, size: 0.1, up: 2 });
    if (event.type === 'shot') {
      const at = this.place(event.x, event.y);
      this.sparks.burst(at.x, 0.7, at.z, { count: 6, color: ['#ffffff', '#ffd23f'], speed: 3.5, size: 0.11, up: 1 });
      if (event.owner === 1) api.play('tap', 1.6);
    }
    if (event.type !== 'capture') return;
    this.sparks.burst(x, 1, z, { count: 30, color: [colors[event.owner][0], CREAM], speed: 6, size: 0.18, up: 6 });
    if (event.owner === 1) {
      api.play('catch');
      this.counts.captures += 1;
      if (node.kind === 'mother') this.counts.mothers += 1;
      if (node.kind === 'tower') this.counts.towers += 1;
    } else if (event.previous === 1) {
      api.play('hit');
      this.shake.add(7);
    }
  }

  private finale() {
    const { api, sim, level, counts } = this;
    const won = sim.winner === 1;
    const seconds = Math.round(sim.time);
    const [three, two] = level.times;
    const stars = seconds <= three ? 3 : seconds <= two ? 2 : 1;
    api.play(won ? 'win' : 'lose');
    this.end(won ? (level.id === String(LEVELS.length) ? '¡Todo el bosque es tuyo!' : '¡Bosque conquistado!') : 'Te han echado del bosque', {
      delay: 1.6, outcome: won ? 'won' : 'lost', stars: won ? stars : 0, detail: won && stars < 3 ? `Gana en ${three} segundos para lograr las tres estrellas.` : undefined,
      stats: [{ label: 'Tiempo', value: `${seconds} s` }, { label: 'Conquistas', value: String(counts.captures) }],
      coins: won ? 8 + stars * 5 + Math.floor(Number(level.id) * 0.8) + api.upgrade('coin') * 5 : 3 + Math.min(6, counts.captures),
      counts: { ...counts, wins: Number(won), clean: Number(won && stars === 3), plain: Number(won && counts.powers === 0), wood: won ? Number(level.id) : 0 },
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    this.note.t -= dt;
    for (const power of ORDER) this.flash[power] = Math.max(0, (this.flash[power] ?? 0) - dt * 1.5);
  }

  override hud() {
    const mine = this.sim.nodes.filter(({ owner }) => owner === 1).length;
    const seconds = Math.floor(this.sim.time);
    return [{ label: WOODS[this.zone]!, value: `N.º ${this.level.id}` }, { label: 'Setas', value: `${mine}/${this.sim.nodes.length}` }, { label: 'Tiempo', value: `${seconds} s`, hot: seconds > this.level.times[0] }];
  }

  private woods() {
    const { bits } = this.world;
    const look = FLOOR[this.zone]!;
    bits.slab.put(0, -0.5, 0, { sx: 90, sy: 1, sz: 90, color: look.ground });
    const [w, h] = this.tall ? [5, 8.4] : [8.4, 5];
    for (let i = 0; i < 26; i++) bits.patch.put(Math.sin(i * 12.9) * (w + 3), 0.01 + (i % 5) * 0.002, Math.cos(i * 7.7) * (h + 3), { sx: 0.9 + (i % 4) * 0.45, sz: 0.6 + (i % 3) * 0.4, color: look.patch });
    const clear = (x: number, z: number) => this.sim.nodes.every((node) => {
      const at = this.place(node.x, node.y);
      return Math.hypot(at.x - x, at.z - z) > SIZE[node.kind] + 0.35;
    });
    for (let i = 0; i < 74; i++) {
      const [x, z] = [Math.sin(i * 5.3) * (w + 2.5), Math.sin(i * 9.1 + 2) * (h + 2)];
      if (!clear(x, z)) continue;
      if (i % 3 === 0) bits.flower.put(x, 0, z, { ry: i, color: look.bloom });
      else bits.grass.put(x, 0, z, { ry: i, color: look.leaf });
    }
    for (let i = 0; i < 10; i++) {
      const [x, z] = [Math.sin(i * 3.7 + 1) * w, Math.cos(i * 8.3) * h];
      if (clear(x, z)) bits.stone.put(x, 0, z, { ry: i * 2, s: 0.6 + (i % 3) * 0.2, color: look.stone });
    }
    for (let i = 0; i < 24; i++) {
      const side = i % 2 ? 1 : -1;
      if (i < 14) bits.tree.put((i - 6.5) * 1.9, 0, -h - 2.4 - (i % 3) * 1.1, { s: 0.9 + (i % 4) * 0.15, color: look.leaf });
      else bits.tree.put(side * (w + 3.4 + (i % 3)), 0, (i - 19) * 1.6, { s: 0.85 + (i % 4) * 0.12, color: look.leaf });
    }
    for (const [x1, y1, x2, y2] of this.level.walls ?? []) {
      const [a, b] = [this.place(x1, y1), this.place(x2, y2)];
      const length = Math.hypot(b.x - a.x, b.z - a.z);
      const ry = Math.atan2(b.x - a.x, b.z - a.z);
      bits.log.put((a.x + b.x) / 2, 0, (a.z + b.z) / 2, { ry, sz: length, color: look.log });
      for (let i = 0; i < 2; i++) bits.moss.put(a.x + (b.x - a.x) * (0.3 + i * 0.4), 0, a.z + (b.z - a.z) * (0.3 + i * 0.4), { ry, color: this.zone === 3 ? '#ffffff' : look.leaf });
    }
  }

  private mushrooms(time: number) {
    const { bits } = this.world;
    const { sim, colors } = this;
    const top = Math.max(...sim.nodes.map((node) => (node.owner === 1 ? node.units : 0)));
    for (const node of sim.nodes) {
      const { x, z } = this.place(node.x, node.y);
      const fill = clamp(node.units / KINDS[node.kind].cap, 0, 1.4);
      const size = SIZE[node.kind] * (0.84 + fill * 0.16);
      const breath = Math.sin(time * 2.6 + node.id) * 0.03;
      const [squash, wide] = [1 + breath - node.pulse * 0.16, 1 - breath * 0.5 + node.pulse * 0.1];
      const ry = Math.sin(time * 0.7 + node.id * 2) * 0.25;
      const pose = { sx: size * wide, sz: size * wide, sy: size * squash, ry };
      const [cap, dot] = colors[node.owner];
      bits.stem.put(x, 0, z, pose);
      bits.cap.put(x, 0, z, { ...pose, color: cap });
      if (node.kind === 'tower') bits.tower.put(x, 0, z, { ...pose, color: cap });
      else bits.dots.put(x, 0, z, { ...pose, color: dot });
      if (node.kind === 'shield' || (node.owner === 1 && sim.armor > 0)) bits.shield.put(x, 0, z, { s: size, ry: time * 0.3 });
      if (node.kind === 'swift') bits.wings.put(x, Math.sin(time * 5) * 0.05, z, pose);
      if (node.kind === 'mother' || (this.show && node.owner === 1 && node.units === top)) bits.crown.put(x, 0, z, pose);
      if (node.owner === 1 && node.units >= 4) bits.ring.put(x, -0.03, z, { s: SIZE[node.kind] * 0.92, color: lighter(cap) });
      if (node.kind === 'tower' && node.owner !== 0) bits.range.put(x, 0, z, { sx: TOWER_RANGE / UNIT, sz: TOWER_RANGE / UNIT, color: cap });
      if (this.selected.has(node.id) || (this.hover === node.id && this.selected.size > 0)) bits.ring.put(x, 0.04, z, { s: SIZE[node.kind] * (1.12 + Math.sin(time * 7) * 0.04), ry: time, color: '#ffffff' });
    }
  }

  private spores(time: number) {
    const { bits } = this.world;
    const { sim, colors } = this;
    for (const spore of sim.spores) {
      if (spore.t <= 0) continue;
      const [a, b] = [sim.nodes[spore.from]!, sim.nodes[spore.to]!];
      const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const spread = Math.sin(Math.min(1, spore.t * 1.2) * Math.PI) * 11 + 3;
      const at = sim.where(spore);
      const { x, z } = this.place(at.x - ((b.y - a.y) / length) * spore.lane * spread, at.y + ((b.x - a.x) / length) * spore.lane * spread);
      bits.spore.put(x, 0.45 + Math.sin(spore.t * Math.PI) * 0.7 + Math.sin(time * 9 + spore.lane * 3) * 0.05, z, { s: spore.owner === 1 && sim.rush > 0 ? 1.25 : 1, color: lighter(colors[spore.owner][0]) });
    }
    if (this.selected.size === 0 || !this.finger) return;
    const goal = this.hover !== null && !this.selected.has(this.hover) ? sim.nodes[this.hover]! : null;
    const to = goal ? this.place(goal.x, goal.y) : this.finger;
    for (const id of this.selected) {
      const node = sim.nodes[id]!;
      const from = this.place(node.x, node.y);
      const length = Math.hypot(to.x - from.x, to.z - from.z);
      const free = !goal || sim.reach(node, goal);
      for (let d = 0.9 + ((time * 2) % 0.4); d < length - (goal ? SIZE[goal.kind] : 0); d += 0.4) bits.step.put(from.x + ((to.x - from.x) * d) / length, 0.1, from.z + ((to.z - from.z) * d) / length, { color: free ? '#ffffff' : '#ff3a3a' });
    }
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, time, tall, api } = this;
    const mood = MOODS[this.zone]!;
    world.blend(mood, mood, 0);
    world.begin();
    this.woods();
    this.mushrooms(time);
    this.spores(time);
    world.flush();
    const { group } = this.snail;
    group.position.set(tall ? -3.6 : -5 + ((time * 0.06) % 2), 0, tall ? 8.6 : 5.2);
    group.rotation.y = 0.9 + Math.sin(time * 0.8) * 0.2;
    this.sparks.render();
    world.light(0, 0, 0);
    const jolt = this.shake.offset();
    const [jx, jy] = [jolt.x * 0.012, jolt.y * 0.012];
    if (this.show) {
      if (tall) world.aim(view, 34, [3, 15, 15], [0, 0, 1], true);
      else world.aim(view, 32, [-6, 10, 13], [-1.6, 0, 0.4], true);
      return;
    }
    const free = { top: view.top + (api.party ? 44 : 14), low: view.height - view.bottom - (tall ? 108 : 8) };
    const points: [number, number, number][] = tall ? [[-5, 0, 7.6], [5, 0, 7.6], [-5, 1, -7.6], [5, 1, -7.6]] : [[-7.8, 0, 4.4], [9.1, 0, 4.4], [-7.8, 1, -4.4], [9.1, 1, -4.4]];
    const cx = tall ? 0 : 0.65;
    world.frame(view, 28, free, points, (d, s) => [[cx + jx, d * 0.7 + jy, d * 0.714 + s], [cx + jx, jy, s]]);
    this.overlay(ctx, view);
  }

  private overlay(ctx: CanvasRenderingContext2D, view: View) {
    const { sim, world, time, colors } = this;
    for (const node of sim.nodes) {
      const { x, z } = this.place(node.x, node.y);
      const at = world.project(view, x, -0.05, z + SIZE[node.kind] * 0.62);
      const value = String(Math.floor(Math.max(0, node.units)));
      const wide = 18 + value.length * 11;
      roundRect(ctx, at.x - wide / 2 - 2.5, at.y - 13.5, wide + 5, 27, 13.5, INK);
      roundRect(ctx, at.x - wide / 2, at.y - 11, wide, 22, 11, node.owner === 0 ? CREAM : colors[node.owner][0]);
      text(ctx, value, at.x, at.y + 1, 17, node.owner === 0 || node.owner === 3 ? INK : '#ffffff');
    }
    // Barra de dominio.
    const shares = sim.shares();
    const wide = Math.min(300, view.width - 60);
    const y = view.top + (this.api.party ? 44 : 6);
    let left = view.width / 2 - wide / 2;
    roundRect(ctx, left - 3, y - 3, wide + 6, 16, 8, INK);
    for (const owner of [1, 2, 3] as const) {
      const part = shares[owner] * wide;
      if (part > 1) roundRect(ctx, left, y, part, 10, 5, colors[owner][0]);
      left += part;
    }
    ORDER.forEach((power, i) => {
      const { x, y: py } = this.tool(i);
      const ready = sim.energy >= POWERS[power];
      const on = (power === 'rush' && sim.rush > 0) || (power === 'armor' && sim.armor > 0);
      const r = 38 + (this.flash[power] ?? 0) * 8 + (ready ? Math.sin(time * 4 + i) * 1.2 : 0);
      circle(ctx, x, py, r, INK);
      circle(ctx, x, py, r - 4, ready || on ? ['#6ad0ff', '#ffd23f', '#c0cce8'][i]! : '#8a8478');
      if (!ready) {
        ctx.beginPath();
        ctx.arc(x, py, r - 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (sim.energy / POWERS[power]));
        ctx.lineWidth = 5;
        ctx.strokeStyle = CREAM;
        ctx.stroke();
      }
      ctx.fillStyle = INK;
      ctx.beginPath();
      if (power === 'rain') {
        ctx.moveTo(x, py - 24);
        ctx.bezierCurveTo(x + 18, py - 6, x + 12, py + 6, x, py + 6);
        ctx.bezierCurveTo(x - 12, py + 6, x - 18, py - 6, x, py - 24);
      } else if (power === 'rush') for (const [dx, dy] of [[4, -24], [-11, -7], [-1, -7], [-5, 7], [11, -11], [1, -11]] as const) ctx.lineTo(x + dx, py + dy);
      else for (const [dx, dy] of [[-13, -21], [0, -25], [13, -21], [12, -6], [0, 7], [-12, -6]] as const) ctx.lineTo(x + dx, py + dy);
      ctx.fill();
      text(ctx, NAMES[power], x, py + 18, 11, INK);
    });
    const message = this.note.t > 0 ? this.note.text : time < 6 ? this.level.hint : '';
    if (!message) return;
    const span = Math.min(view.width - 20, message.length * 10.5 + 40);
    const my = y + 40;
    ctx.save();
    ctx.globalAlpha = clamp((this.note.t > 0 ? this.note.t : 6 - time) * 4, 0, 1);
    roundRect(ctx, view.width / 2 - span / 2, my - 20, span, 40, 20, INK);
    roundRect(ctx, view.width / 2 - span / 2 + 3, my - 17, span - 6, 34, 17, CREAM);
    text(ctx, message, view.width / 2, my + 1, Math.min(18, (span - 26) / (message.length * 0.56)), INK);
    ctx.restore();
  }
}
