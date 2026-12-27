import { Group, Vector3 } from 'three';
import { BaseScene, clamp, damp, lerp, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { MOODS, PLACES, Postie, TINT, Town } from './models';
import { FAST, Office } from './office';
import type { Letter, LetterKind, OfficeEvent, Side } from './office';

const INK = '#23304a';
const RED = '#d8412f';
const CREAM = '#fdf3dc';
const TONES = ['#fffaf0', '#ffe4c0', '#e0ecff', '#ffdcd8'] as const;
const NEWS: Partial<Record<LetterKind, readonly [string, string]>> = {
  junk: ['¡Folletos!', 'Lo que lleva una cruz va abajo, a la papelera'],
  urgent: ['¡Carta urgente!', 'La de cinta roja vale triple si vas rápido'],
  gift: ['¡Carta con lazo!', 'Alegra al chófer: el camión espera más'],
  muddy: ['¡Sello con barro!', 'Toca la carta para limpiarlo'],
  heavy: ['¡Paquete pesado!', 'Empújalo dos veces'],
};
interface Flying { letter: Letter; side: Side; t: number; x: number; y: number }

/** Clasificación en 3D: mira el sello y lanza cada carta a su buzón antes de que arranque el camión. */
export class BuzonExpressScene extends BaseScene {
  readonly sim: Office;
  readonly world = new Town();
  private readonly postie: Postie;
  private readonly sparks = new Sparks(this.world.scene, { max: 300 });
  private readonly show: boolean;
  private flying: Flying[] = [];
  private drag: { x: number; y: number } | null = null;
  private offset = { x: 0, y: 0 };
  private slot = 0;
  private wobble: Record<Side, number> = { left: 0, right: 0, up: 0, down: 0 };
  private grow = 1;
  private joy = 0;
  private truck = 0;
  private banner: { title: string; line: string; left: number } | null;
  private wait = 0;
  private readonly spot = new Vector3();
  private readonly frame = new Group();

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.sim = new Office(api.seed, { fuel: api.upgrade('fuel'), glass: api.upgrade('glass'), help: api.upgrade('help') });
    this.postie = new Postie(api.skin);
    this.world.scene.add(this.postie.group);
    this.banner = { title: PLACES[0].name, line: 'Cada carta, al buzón con su mismo dibujo', left: 2.8 };
  }

  private get tall() { return this.api.view.height > this.api.view.width; }

  protected pointer({ type, x, y }: PointerInput) {
    if (type === 'down') this.drag = { x, y };
    else if (type === 'move' && this.drag) this.offset = { x: x - this.drag.x, y: y - this.drag.y };
    else if (type === 'up' && this.drag) {
      const { x: dx, y: dy } = this.offset;
      const { sim } = this;
      if (Math.max(Math.abs(dx), Math.abs(dy)) > 38) this.send(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down');
      else {
        // Tocar un buzón o la papelera también vale; tocar la carta la limpia.
        const side = (Object.keys({ ...sim.boxes, down: 0 }) as Side[]).find((item) => {
          const [bx, by, bz] = this.place(item);
          const at = this.world.project(this.api.view, bx, by, bz);
          return Math.hypot(at.x - x, (at.y - y) * 0.75) < (item === 'down' ? 55 : 85);
        });
        if (side) this.send(side);
        else sim.clean();
      }
    }
    if (type === 'up' || type === 'cancel') {
      this.drag = null;
      this.offset = { x: 0, y: 0 };
    }
  }

  protected action(action: string, down: boolean) {
    if (!down) return;
    if (action === 'tap') this.sim.clean();
    else if (action === 'left' || action === 'right' || action === 'up' || action === 'down') this.send(action);
  }

  private send(side: Side) {
    if (this.sim.help === 0) this.sim.send(side);
  }

  protected step(dt: number) {
    const { sim } = this;
    if (this.show) {
      this.wait -= dt;
      sim.fuel = Math.max(sim.fuel, 0.7);
      if (this.wait <= 0) {
        this.wait = 0.5;
        this.send(sim.goal(sim.letters[0]!));
      }
    }
    sim.step(dt);
    this.score = sim.score;
    this.slot = damp(this.slot, 0, 12, dt);
    this.truck = damp(this.truck, 1 - clamp(sim.fuel, 0, 1), 4, dt);
    for (const side of ['left', 'right', 'up', 'down'] as const) this.wobble[side] = damp(this.wobble[side], 0, 5, dt);
    for (const item of this.flying) item.t += dt * 3.6;
    this.flying = this.flying.filter((item) => item.t < 1);
    for (const event of sim.events.splice(0)) this.react(event);
  }

  private pop(message: string, color: string, size = 34, y = 0.4) { this.popups.add(this.api.view.width / 2, this.api.view.height * y, message, color, size); }

  private react({ type, side = 'left', letter, value = 0, kind }: OfficeEvent) {
    const { api, sim, sparks } = this;
    const throwIt = () => {
      this.flying.push({ letter: letter!, side, t: 0, x: this.offset.x, y: this.offset.y });
      this.wobble[side] = 1;
      this.slot = 1;
      const [x, y, z] = this.place(side);
      sparks.burst(x, y + 1, z + 1, { count: type === 'ok' ? 9 : 20, color: type === 'ok' ? ['#ffffff', TINT[letter!.stamp], '#ffe08a'] : ['#8a94a8', '#ff5a4a'], speed: 5, size: 0.24, up: 4 });
    };
    if (type === 'ok') {
      throwIt();
      this.joy = 0.35;
      api.play('tap', 1 + Math.min(sim.streak, 16) * 0.04);
      if (letter!.kind === 'urgent' && letter!.age <= FAST) this.pop(`¡A tiempo! +${value}`, RED, 32);
      if (letter!.kind === 'gift') { this.pop('¡El chófer está encantado!', '#c83a78', 28); api.play('coin'); }
    } else if (type === 'wrong') {
      throwIt();
      this.shake.add(9);
      api.play('hit');
      this.pop('¡Devuelta!', RED, 38);
    } else if (type === 'saved') { throwIt(); api.play('bounce'); this.pop('¡Por los pelos! Lupa usada', '#2f6db5', 28); }
    else if (type === 'push') { api.play('bounce', 0.7); this.shake.add(3); this.wobble[side] = 0.4; }
    else if (type === 'clean') { api.play('catch', 1.3); sparks.burst(0.9, 3.6, 5.6, { count: 18, color: ['#7a4e2e', '#8ad8f8', '#ffffff'], speed: 4, size: 0.2, up: 2 }); }
    else if (type === 'streak') { api.play('coin'); this.pop(`¡Racha! ×${value}`, RED, 38); }
    else if (type === 'help') { api.play('boost'); this.joy = 2.2; this.pop('¡Ya voy yo!', '#2f6db5', 40); }
    else if (type === 'route' || type === 'place') {
      this.grow = 0;
      api.play(type === 'place' ? 'win' : 'lap');
      this.wobble = { left: 1, right: 1, up: 1, down: 0 };
      if (type === 'place') this.banner = { title: PLACES[sim.place % 5]!.name, line: `${sim.sorted} cartas entregadas`, left: 2.4 };
      else this.pop('¡Cambian los buzones!', INK, 34, 0.3);
    } else if (type === 'new' && kind && NEWS[kind]) this.banner = { title: NEWS[kind][0], line: NEWS[kind][1], left: 3 };
    else if (type === 'over') this.finale();
  }

  private finale() {
    const { counts, score, sorted, place } = this.sim;
    this.api.play('lose');
    this.end('¡Se fue el camión!', {
      delay: 1, score, coins: counts.coins + Math.floor(sorted / 5) + Math.floor(score / 40) + this.api.upgrade('coin') * 4,
      counts: { ...counts, shift: sorted, place: place + 1 },
      detail: sorted < 20 ? 'Fíjate en el dibujo del sello, no en el color del sobre.' : undefined,
      stats: [{ label: 'Cartas', value: String(sorted) }, { label: 'Mejor racha', value: String(counts.streak) }, { label: 'Fallos', value: String(counts.wrong) }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    this.joy = Math.max(0, this.joy - dt);
    this.grow = Math.min(1, this.grow + dt * 2.6);
    if (this.banner) {
      this.banner.left -= dt;
      if (this.banner.left <= 0) this.banner = null;
    }
  }

  override hud() {
    const { fuel, sorted } = this.sim;
    return [...this.scoreHud(), { label: 'Cartas', value: String(sorted) }, { label: 'Camión', value: `${Math.round(clamp(fuel, 0, 1) * 100)} %`, hot: fuel < 0.3 }];
  }

  private place(side: Side): [number, number, number] {
    const reach = this.tall ? 2.55 : 4.9;
    if (side === 'up') return [0, this.tall ? 4.4 : 4.9, this.tall ? -3 : -2.8];
    if (side === 'down') return [this.tall ? 1.8 : 4.6, 1.8, this.tall ? 8.6 : 7.4];
    return [side === 'left' ? -reach : reach, 2.8, this.tall ? 0.4 : 1.4];
  }

  private town(time: number) {
    const { bits } = this.world;
    const stage = this.sim.place % 5;
    const { ground, path, house, roof, green } = PLACES[stage]!;
    bits.block.put(0, -0.5, 0, { sx: 90, sy: 1, sz: 60, color: ground });
    bits.road.put(0, 0, -7.4, { sx: 90, sy: 0.6, sz: 4.4, color: '#6a7088' });
    for (let i = -8; i <= 8; i++) bits.road.put(i * 3.4, 0.04, -7.4, { sx: 1.7, sy: 0.6, sz: 0.24, color: '#fff6e0' });
    bits.road.put(0, 0.01, 1.8, { sx: 90, sy: 0.6, sz: 11.4, color: path });
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 5 + (stage % 2) * 1.2;
      const z = -13 - (i % 2) * 1.6;
      const color = house[i % 4]!;
      if (stage === 3) bits.tower.put(x * 0.72, 0, z, { sy: 0.7 + ((i * 7) % 5) * 0.14, color });
      else if (stage === 4) bits.dome.put(x, 0, z, { s: 0.9 + (i % 3) * 0.2, color });
      else {
        bits.house.put(x, 0, z, { s: 1.1, color, sy: 1 + (i % 3) * 0.16 });
        bits.roof.put(x, (i % 3) * 0.55, z, { s: 1.1, color: roof });
      }
    }
    for (let i = 0; i < 14; i++) {
      const x = (i - 6.5) * 3.7;
      const z = i % 2 ? -10.4 : -17;
      if (stage === 4) bits.rock.put(x, 0.1, z, { color: '#a8a8c4', s: 0.7 + (i % 3) * 0.3 });
      else if (stage === 1) bits.palm.put(x, 0, z, { color: green, s: 0.9 + (i % 3) * 0.15, rz: Math.sin(time + i) * 0.03 });
      else if (stage === 2) bits.pine.put(x, 0, z, { color: green, s: 0.85 + (i % 3) * 0.2 });
      else bits.tree.put(x, 0, z, { color: green, s: 0.85 + (i % 3) * 0.15 });
    }
    if (stage === 2) for (const [x, s] of [[-20, 1.2], [-6, 1.5], [9, 1.25], [23, 1.4]] as const) bits.peak.put(x, -1, -29, { s });
    else for (const x of [-22, -7, 9, 24]) bits.hill.put(x, 0, -29, { color: stage === 1 ? '#5ac0e0' : stage === 4 ? '#9a9ac0' : stage === 3 ? '#8a6a9a' : '#7ac078', sy: stage === 1 ? 0.35 : 1 });
    if (stage === 4) {
      for (let i = 0; i < 60; i++) bits.star.put(((i * 13.7) % 70) - 35, 8 + ((i * 7.3) % 18), -36, { s: 0.8 + Math.sin(time * 2 + i) * 0.4 });
      bits.earth.put(9, 14, -34, { ry: time * 0.08 });
    } else for (let i = 0; i < 6; i++) bits.cloud.put((((i * 12 + time * 0.5) % 66) + 66) % 66 - 33, 10 + (i % 3) * 2, -26, { s: 1.1 + (i % 2) * 0.4 });
    // El camión se va alejando a medida que se queda sin paciencia.
    const x = lerp(this.tall ? -0.4 : -1, this.tall ? 7.5 : 14, this.truck ** 1.3) + (this.over ? this.truck * 14 : 0);
    const shiver = Math.sin(time * 30) * (0.02 + this.truck * 0.04);
    bits.truck.put(x, 0.3 + shiver, -7.2);
    for (const w of [-2.2, 1.9]) for (const z of [-6.1, -8.3]) bits.wheel.put(x + w, 0.55, z, { rz: -x * 2 });
    for (let i = 0; i < 9; i++) {
      const t = (time * (0.7 + this.truck) + i / 9) % 1;
      bits.puff.put(x - 3.2 - t * 2.6, 0.9 + t * 1.6, -7 + Math.sin(i * 3) * 0.4, { s: 0.4 + t * 1.1, color: this.sim.fuel < 0.3 ? '#8a8a9a' : '#f4f4fa' });
    }
  }

  private boxes(time: number) {
    const { bits, icons } = this.world;
    const color = PLACES[this.sim.place % 5]!.box;
    for (const side of ['left', 'right', 'up'] as const) {
      const stamp = this.sim.boxes[side];
      if (!stamp) continue;
      const [x, , z] = this.place(side);
      const k = this.wobble[side];
      const rz = Math.sin(time * 34) * k * 0.09;
      const s = (1 - (1 - this.grow) ** 3) * (this.tall ? 0.94 : 1.12) * (side === 'up' ? 1.12 : 1);
      const ry = side === 'up' ? 0 : -Math.sign(x) * (this.tall ? 0.16 : 0.3);
      const spot = { ry, rz, s, sy: s * (1 + k * 0.07) };
      const front = 0.93 * s;
      const base = side === 'up' ? (this.tall ? 1.1 : 1.7) : 0.2;
      bits.pole.put(x, 0.2, z, { ...spot, sy: s + base - 0.2 });
      bits.mailbox.put(x, base, z, { ...spot, color });
      const [sin, cos] = [Math.sin(ry), Math.cos(ry)];
      bits.flag.put(x + cos * 1.22 * s, base + 2.6 * s, z - sin * 1.22 * s, { s, rz: k > 0.1 ? 0 : -1.2 });
      bits.plate.put(x + sin * front, base + 2.24 * s, z + cos * front, { ry, rz, s: s * 1.45, color: TINT[stamp] });
      icons[stamp].put(x + sin * (front + 0.08), base + 2.24 * s, z + cos * (front + 0.08), { ry, rz, s: s * 1.45 });
    }
    const [bx, , bz] = this.place('down');
    bits.bin.put(bx, 0.3, bz, { s: 1.05, rz: Math.sin(time * 34) * this.wobble.down * 0.1 });
  }

  /** Una carta, con todo lo que lleva pegado, en su sitio y con su giro. */
  private letter({ stamp, kind, tone }: Letter, x: number, y: number, z: number, rx: number, rz: number, s: number) {
    const { bits, icons } = this.world;
    const { frame, spot } = this;
    frame.position.set(x, y, z);
    frame.rotation.set(rx, 0, rz);
    frame.scale.setScalar(s);
    frame.updateMatrix();
    const at = (px: number, py: number, pz: number) => spot.set(px, py, pz).applyMatrix4(frame.matrix);
    const turn = { rx, rz, s };
    if (kind === 'junk') {
      bits.junk.put(x, y, z, turn);
      return;
    }
    const front = kind === 'heavy' ? 0.82 : 0.1;
    if (kind === 'heavy') bits.parcel.put(x, y, z, turn);
    else {
      bits.envelope.put(x, y, z, { ...turn, color: TONES[tone]! });
      bits.waves.put(x, y, z, turn);
      if (kind === 'urgent') bits.urgent.put(x, y, z, turn);
      if (kind === 'gift') {
        const p = at(0, -0.62, 0.03);
        bits.ribbon.put(p.x, p.y, p.z, turn);
      }
    }
    const p = at(0.94, 0.2, front);
    bits.plate.put(p.x, p.y, p.z, { rx, rz, s: s * 1.22, color: TINT[stamp] });
    const q = at(0.94, 0.2, front + 0.08);
    icons[stamp].put(q.x, q.y, q.z, { rx, rz, s: s * 1.22 });
    if (kind === 'muddy') {
      const m = at(0.94, 0.2, front + 0.16);
      bits.mud.put(m.x, m.y, m.z, { rx, rz, s: s * 1.05 });
    }
  }

  private pile(time: number) {
    const { sim, offset } = this;
    const unit = this.unit;
    this.world.bits.counter.put(0, 0, 6.3, { sx: this.tall ? 0.72 : 0.9 });
    sim.letters.forEach((letter, i) => {
      const depth = i + this.slot;
      const [dx, dy] = i === 0 ? [offset.x / unit, -offset.y / unit] : [0, 0];
      const push = letter.push && i === 0 ? 0.6 : 0;
      this.letter(letter, dx * 0.9, 2.95 + depth * 0.2 + dy * 0.75 + (i === 0 && letter.kind === 'gift' ? Math.sin(time * 5) * 0.06 : 0), 6.3 - depth * 0.42 - dy * 0.3 - (i > 0 && letter.kind === 'heavy' ? 0.8 : 0), -0.42, letter.tilt - dx * 0.09 + push * 0.12 + (letter.kind === 'urgent' && i === 0 ? Math.sin(time * 26) * 0.02 : 0), 0.92 - depth * 0.05);
    });
    for (const { letter, side, t, x, y } of this.flying) {
      const [gx, gy, gz] = this.place(side);
      const up = Math.sin(t * Math.PI) * (side === 'down' ? 0.5 : 1.6);
      this.letter(letter, lerp((x / unit) * 0.9, gx, t), lerp(2.95 - (y / unit) * 0.75, gy + (side === 'down' ? 0 : 1), t) + up, lerp(6.3, gz + 0.9, t), -0.42 - t * 0.9, (side === 'left' ? 1 : -1) * t * 1.4, 0.92 - t * 0.58);
    }
  }

  private get unit() {
    const { view } = this.api;
    return this.world.project(view, 1, 2.95, 6.3).x - this.world.project(view, 0, 2.95, 6.3).x || 60;
  }

  private crew(time: number) {
    const { group, wings } = this.postie;
    const { sim, joy } = this;
    const busy = sim.help > 0;
    const hop = joy > 0 ? Math.abs(Math.sin(time * 12)) * 0.35 : 0;
    if (busy) {
      const a = time * 7;
      group.position.set(Math.sin(a) * (this.tall ? 2 : 3.6), 4.6 + Math.sin(a * 2) * 0.4, 2.6);
      group.rotation.set(0.35, Math.cos(a) * 0.9, 0);
    } else {
      group.position.set(this.tall ? -2 : -5.2, 0.3 + hop, this.tall ? 8.6 : 7);
      group.rotation.set(0, 0.35 + Math.sin(time * 0.8) * 0.15, 0);
    }
    group.scale.setScalar(this.tall ? 0.8 : 0.95);
    const flap = busy ? Math.sin(time * 34) * 0.9 + 1.3 : joy > 0 ? 0.9 + Math.sin(time * 22) * 0.5 : 0.18 + Math.sin(time * 2) * 0.05;
    wings[0].rotation.z = -flap;
    wings[1].rotation.z = flap;
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, sim, time } = this;
    const mood = MOODS[sim.place % 5]!;
    world.blend(mood, mood, 0);
    const jolt = this.shake.offset();
    const [jx, jy] = [jolt.x * 0.014, jolt.y * 0.014];
    // La cámara antes que las piezas: las cartas se colocan según lo que mide un dedo.
    if (this.show) world.aim(view, 34, this.tall ? [-3.5, 6.4, 22] : [-6.5, 5.8, 17.5], [0, 3, 1]);
    else if (this.tall) world.aim(view, 40, [jx, 13 + jy, 16], [jx, 2 + jy, 1.7]);
    else world.aim(view, 36, [jx, 9.6 + jy, 18.4], [jx, 2.9 + jy, 0]);
    world.begin();
    this.town(time);
    this.boxes(time);
    this.pile(time);
    this.crew(time);
    world.flush();
    this.sparks.render();
    world.light(0, 0, 0);
    if (this.show) return;
    this.bar(ctx, view);
    if (sim.sorted === 0 && !this.banner && !this.over) {
      const side = sim.goal(sim.letters[0]!);
      const at = world.project(view, side === 'left' ? -1.9 : 1.9, 3, 6.6);
      text(ctx, side === 'left' ? '⟵ Desliza' : 'Desliza ⟶', clamp(at.x, 70, view.width - 70), at.y + 56 + Math.sin(time * 6) * 4, 26, RED);
    }
    if (this.banner) this.notice(ctx, view, this.banner);
    this.popups.render(ctx);
  }

  /** Cuánto falta para que el cartero eche una mano. */
  private bar(ctx: CanvasRenderingContext2D, view: View) {
    const { sim } = this;
    const w = Math.min(230, view.width * 0.46);
    const x = view.width / 2 - w / 2;
    const y = view.height - view.bottom - 34;
    const full = sim.help > 0;
    roundRect(ctx, x, y, w, 24, 12, INK);
    roundRect(ctx, x + 3, y + 3, Math.max(18, (w - 6) * (full ? 1 : sim.helpAt)), 18, 9, full ? '#4ab87a' : '#5a9af0');
    text(ctx, full ? '¡A repartir!' : 'Ayuda', view.width / 2, y + 13, 15, '#ffffff');
  }

  private notice(ctx: CanvasRenderingContext2D, { width, height }: View, { title, line, left }: { title: string; line: string; left: number }) {
    const k = clamp(left * 4, 0, 1);
    const w = Math.min(440, width - 30);
    const y = height * 0.85;
    ctx.save();
    ctx.globalAlpha = k;
    roundRect(ctx, width / 2 - w / 2, y - 40, w, 80, 8, INK);
    roundRect(ctx, width / 2 - w / 2 + 4, y - 36, w - 8, 72, 6, CREAM);
    text(ctx, title, width / 2, y - 12, 27, RED);
    text(ctx, line, width / 2, y + 17, Math.min(17, (w - 30) / (line.length * 0.56)), INK);
    ctx.restore();
  }
}
