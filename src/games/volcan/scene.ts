import { BaseScene, clamp, damp, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { GOLD, HEAT, Island, LAVA, MOODS } from './models';
import { CRATER, R, Table, WALLS } from './table';

const CREAM = '#fdeccb';
const INK = '#2a1410';
const X = (x: number) => (x - 190) / 40;
const Z = (y: number) => (y - 330) / 40;

/** Pinball: enciende las tres antorchas para que el volcán entre en erupción y suelte más bolas. */
export class VolcanScene extends BaseScene {
  readonly world: Island;
  readonly table: Table;
  private readonly sparks: Sparks;
  private readonly show: boolean;
  private readonly glow = [0, 0, 0];
  private readonly drop = [0, 0, 0, 0];
  private readonly kick = [0, 0];
  private heat = 0;
  private flash = 0;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.world = new Island(api.skin);
    this.sparks = new Sparks(this.world.scene, { max: 260, gravity: 11 });
    this.table = new Table(api.seed, Object.fromEntries(['save', 'torch', 'lava', 'ball', 'shell'].map((id) => [id, api.upgrade(id)])));
    if (show) this.table.launch();
  }

  protected pointer({ type, x }: PointerInput) {
    const side = x < this.api.view.width / 2 ? 'left' : 'right';
    if (type === 'down') {
      this.table.launch();
      this.press(side, true);
    } else if (type !== 'move') {
      this.table.press.left = false;
      this.table.press.right = false;
    }
  }

  protected action(action: string, down: boolean) {
    if (down) this.table.launch();
    if (action === 'left' || action === 'right') this.press(action, down);
  }

  private press(side: 'left' | 'right', down: boolean) {
    if (down && !this.table.press[side]) this.api.play('tap', 0.7);
    this.table.press[side] = down;
  }

  protected step(dt: number) {
    const { table } = this;
    if (this.show) this.autopilot();
    table.step(dt);
    this.score = table.score;
    for (const event of table.events.splice(0)) this.react(event);
  }

  /** Detrás del menú la mesa se juega sola. */
  private autopilot() {
    const { table } = this;
    table.launch();
    table.left = 3;
    for (const side of [1, -1] as const) {
      const near = table.balls.some((b) => b.y > 520 && b.y < 590 && b.vy > -50 && (side === 1 ? b.x > 118 && b.x < 192 : b.x > 188 && b.x < 262));
      table.press[side === 1 ? 'left' : 'right'] = near;
    }
  }

  private react(event: Table['events'][number]) {
    const { api, sparks, table } = this;
    if (event.type === 'mask') {
      this.glow[event.i] = 1;
      const mask = table.masks[event.i]!;
      this.shake.add(3);
      this.pop(mask.x, mask.y, String(event.points), CREAM, 18);
      sparks.burst(X(mask.x), 1, Z(mask.y), { count: 6, color: [GOLD, '#fff'], speed: 4, size: 0.12 });
      api.play('bounce', 0.9 + Math.random() * 0.5);
    } else if ('x' in event) {
      const color = { kick: CREAM, shell: '#ffb3a0', torch: LAVA, totem: '#2fae8c', spin: GOLD }[event.type];
      sparks.burst(X(event.x), 0.6, Z(event.y), { count: event.type === 'kick' ? 5 : 14, color: [color, '#ffffff'], speed: 4, size: 0.13 });
      if (event.type === 'kick') this.kick[event.x < 190 ? 0 : 1] = 1;
      else this.pop(event.x, event.y, String(event.points), color === LAVA ? GOLD : CREAM, 20);
      if (event.type === 'torch') api.play('coin', 0.9 + table.torches.filter((torch) => torch.lit).length * 0.15);
      else if (event.type === 'shell') api.play('coin', 1.3);
      else api.play(event.type === 'totem' ? 'hit' : 'bounce', 1.4);
    } else if (event.type === 'eruption') {
      this.flash = 1;
      this.shake.add(16);
      api.play('boost', 0.5);
      api.play('win');
      this.say('¡ERUPCIÓN!', GOLD, 46);
      sparks.burst(0, 0.5, Z(CRATER.y), { count: 90, color: [LAVA, GOLD, '#fff'], speed: 9, size: 0.3, up: 11, life: 1.3 });
    } else if (event.type === 'jackpot') {
      this.say(`¡Premio gordo! ${event.points}`, GOLD, 34);
      this.shake.add(8);
      api.play('win', 1.2);
      sparks.burst(0, 0.5, Z(CRATER.y), { count: 40, color: [GOLD, '#fff'], speed: 7, size: 0.2, up: 8 });
    } else if (event.type === 'over') this.finale();
    else {
      const said = { bank: `¡Tótems! Todo ×${table.combo}`, ready: '¡Ahora, al cráter!', saved: '¡A salvo!', lost: `Quedan ${table.left}`, calm: '', launch: '', spit: '', crater: '' }[event.type];
      if (said) this.say(said, event.type === 'lost' ? CREAM : GOLD, 32);
      if (event.type === 'crater') this.pop(CRATER.x, CRATER.y, String(event.points), CREAM, 24);
      if (event.type !== 'calm') api.play(({ bank: 'win', ready: 'lap', saved: 'catch', lost: 'hit', launch: 'boost', spit: 'jump', crater: 'catch' } as const)[event.type], event.type === 'launch' ? 1.2 : 1);
    }
  }

  private finale() {
    const { table } = this;
    const { counts } = table;
    this.api.play('hit', 0.6);
    this.end('El volcán se duerme', {
      score: this.score, coins: counts.shells * 2 + counts.eruptions * 10 + Math.floor(Math.sqrt(this.score) / 6), counts: { ...counts, points: this.score },
      detail: counts.eruptions === 0 ? 'Enciende las tres antorchas y mete la bola en el cráter.' : undefined,
      stats: [{ label: 'Erupciones', value: String(counts.eruptions) }, { label: 'Premios gordos', value: String(counts.jackpots) }, { label: 'Conchas', value: String(counts.shells) }],
    });
  }

  private say(message: string, color: string, size: number) {
    if (!this.show) this.popups.add(this.api.view.width / 2, this.api.view.height * 0.36, message, color, size);
  }
  private pop(x: number, y: number, message: string, color: string, size: number) {
    if (this.show) return;
    const spot = this.world.project(this.api.view, X(x), 1.2, Z(y));
    this.popups.add(spot.x, spot.y, message, color, size);
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    const { table } = this;
    table.masks.forEach((_, i) => (this.glow[i] = damp(this.glow[i]!, 0, 7, dt)));
    table.totems.forEach((totem, i) => (this.drop[i] = damp(this.drop[i]!, totem.up ? 0 : 1, 12, dt)));
    this.kick.forEach((k, i) => (this.kick[i] = damp(k, 0, 9, dt)));
    this.heat = damp(this.heat, table.erupt > 0 ? 1 : 0, 2.5, dt);
    this.flash = damp(this.flash, 0, 3, dt);
    if (table.erupt > 0 && Math.random() < dt * 30) {
      this.sparks.burst(0, 0.4, Z(CRATER.y), { count: 2, color: [LAVA, GOLD], speed: 2.4, size: 0.24, up: 7, life: 1 });
      this.sparks.burst(0, 9.5, -19, { count: 3, color: [LAVA, GOLD], speed: 5, size: 0.6, up: 13, life: 1.6 });
    }
  }

  override hud() {
    const { table } = this;
    const multi = table.combo * (table.erupt > 0 ? 2 : 1);
    return [...this.scoreHud(), { label: 'Bolas', value: String(table.left) }, ...(multi > 1 ? [{ label: 'Multi', value: `×${multi}`, hot: true }] : [])];
  }

  private around(time: number) {
    const { bits } = this.world;
    bits.sea.put(0, 0, 0);
    bits.sand.put(0, -1.45, 0, { sx: 17, sz: 20, sy: 0.7, color: '#f4d58a' });
    bits.sand.put(0, -1.2, 0, { sx: 13.5, sz: 16.5, sy: 0.6, color: '#6cc46a' });
    bits.volcano.put(0, -1, -19);
    const hot = this.heat;
    bits.lava.put(0, 7.95, -19, { s: 2.2, sy: 1, color: hot > 0.3 || this.table.ready ? '#ffb030' : '#c23a1a' });
    for (let i = 0; i < 24; i++) {
      const lane = i % 3;
      const t = (i * 0.041 * 3 + time * (0.05 + hot * 0.2)) % 1;
      const a = [0.4, -0.35, 0.05][lane]!;
      const far = 2.2 + t * 6.2;
      bits.flow.put(Math.sin(a) * far, 8.4 - t * 8.8, -19 + Math.cos(a) * far, { rx: 0.96, ry: a, s: 0.65 + hot * 0.35, color: t < 0.3 ? '#ffc145' : '#ff5a2a' });
    }
    for (let i = 0; i < 14; i++) {
      const t = (i / 14 + time * 0.07) % 1;
      bits.smoke.put(Math.sin(i * 2) * t * 3 + t * 5, 9 + t * 13, -19, { s: 0.7 + t * 2.6, rx: i, ry: time * 0.2, color: hot > 0.4 ? '#7a3a3a' : '#f2e6e0' });
    }
    for (let i = 0; i < 16; i++) {
      const side = i % 2 ? 1 : -1;
      const z = -10 + Math.floor(i / 2) * 2.9;
      const x = side * (7.4 + ((i * 5) % 4) * 1.35);
      if (Math.abs(z - 1) > 2.4) bits.palm.put(x, -0.8, z, { ry: i * 1.9, s: 0.8 + (i % 3) * 0.14, rz: Math.sin(time * 1.3 + i) * 0.03 });
    }
    for (const side of [-1, 1]) {
      const hop = hot > 0.3 ? Math.abs(Math.sin(time * 8 + side)) * 0.6 : 0;
      bits.statue.put(side * 8, -0.8 + hop, 1.2, { ry: -side * 0.5, s: 0.95 });
      bits.hut.put(side * 9.6, -0.8, 9, { ry: -side * 0.7 });
      bits.statue.put(side * 6.6, -0.8 + hop, -8.6, { ry: -side * 0.25, s: 0.7 });
    }
    for (let i = 0; i < 50; i++) {
      const a = i * 0.785 + (i % 7);
      const far = 21 + (i % 8) * 4 + Math.sin(time * 0.6 + i) * 0.6;
      bits.wave.put(Math.sin(a) * far, -1.46, Math.cos(a) * far, { s: 1 + (i % 3) * 0.4, sy: 1 });
    }
    for (let i = 0; i < 5; i++) bits.bird.put(Math.sin(time * 0.2 + i) * 14, 11 + i, -14 + Math.cos(time * 0.2 + i * 2) * 5, { ry: time * 0.2 + i, rz: Math.sin(time * 7 + i) * 0.2, s: 1.2 });
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, table, time } = this;
    const { bits } = world;
    const stage = Math.min(2, table.counts.eruptions);
    world.blend(MOODS[stage]!, HEAT, clamp(this.heat * 0.75 + this.flash * 0.25, 0, 1));
    world.begin();
    this.around(time);
    bits.base.put(0, 0, 0);
    bits.floor.put(0, 0, 0, { color: '#b8454a' });
    // Dibujo de la mesa: sol, cráter y laguna
    for (const [r, color, y] of [[4.35, '#cf5a44', 0.02], [3.4, '#e8804a', 0.035], [2.4, '#f4a65a', 0.05]] as const) bits.disc.put(0, y, Z(170), { s: r, sy: 1, color });
    for (const [z, long, wide, y, color] of [[5.3, 5.4, 1, 0.02, '#1f8f8a'], [5.6, 4.7, 0.86, 0.03, '#2fb0a4']] as const) {
      bits.floor.put(0, y, z, { sx: wide * 0.995, sz: long / 16, color });
      bits.disc.put(0, y, z - long / 2 + 0.02, { sx: 4.48 * wide, sz: 1.1 * wide, sy: 1, color });
    }
    table.masks.forEach((mask, i) => bits.disc.put(X(mask.x), 0.07, Z(mask.y), { s: 0.98 + this.glow[i]! * 0.4, sy: 1, color: this.glow[i]! > 0.2 ? '#fff3c0' : GOLD }));
    for (let i = 0; i < 6; i++) {
      // Flechas de la antorcha del centro al cráter: se encienden cuando toca.
      const on = table.ready && Math.floor(time * 9) % 6 === 5 - i;
      if (i > 2) bits.disc.put(0, 0.08, Z(150 + i * 14), { s: 0.12, sy: 1, color: on ? '#fff' : '#a5404a' });
    }
    for (const wall of WALLS) {
      if (wall.kick || (!wall.post && wall.a[1] >= 410 && wall.b[1] <= 484 && wall.a[0] !== 12 && wall.a[0] !== 368)) continue;
      const [ax, az, bx, bz] = [X(wall.a[0]), Z(wall.a[1]), X(wall.b[0]), Z(wall.b[1])];
      const long = Math.hypot(bx - ax, bz - az);
      const ry = -Math.atan2(bz - az, bx - ax);
      for (const y of wall.post ? [0.18] : [0.16, 0.46, 0.76]) {
        bits.cane.put((ax + bx) / 2, y, (az + bz) / 2, { sx: long + 0.2, ry, color: y > 0.4 && y < 0.6 ? '#e0a850' : '#c98a3e' });
        for (let k = 0; k <= long; k += 1.6) bits.knot.put(ax + ((bx - ax) * k) / long, y, az + ((bz - az) * k) / long, { ry });
      }
    }
    bits.ring.put(0, 0, Z(CRATER.y));
    const alive = table.erupt > 0 || table.ready;
    bits.lava.put(0, 0.1, Z(CRATER.y), { s: 0.56, sy: 1, color: alive ? (Math.sin(time * 12) > 0 ? '#ffe08a' : LAVA) : '#8f2d1c' });
    table.masks.forEach((mask, i) => bits.mask.put(X(mask.x), 0, Z(mask.y), { s: 1 + this.glow[i]! * 0.16, ry: Math.sin(time * 1.5 + i) * 0.15, color: this.glow[i]! > 0.4 ? '#ffffff' : ['#2fae8c', '#ff7a5a', '#8a5bd0'][i]! }));
    for (const [i, torch] of table.torches.entries()) {
      bits.torch.put(X(torch.x), 0, Z(torch.y));
      if (torch.lit) for (let k = 0; k < 3; k++) bits.flame.put(X(torch.x) + Math.sin(time * 9 + k * 2 + i) * 0.06, 0.85, Z(torch.y), { s: 1 - k * 0.28, sy: 1 + Math.sin(time * 17 + i + k) * 0.2, color: [LAVA, '#ff9a2a', '#ffe9a0'][k]! });
    }
    for (const [i, totem] of table.totems.entries()) bits.totem.put(X(totem.x), -this.drop[i]! * 1.35, Z(totem.y));
    for (const side of [1, -1]) {
      const pop = this.kick[side === 1 ? 0 : 1]!;
      (side === 1 ? bits.wedge : bits.wedge2).put(0, 0, 0, { color: '#0f8f86' });
      bits.band.put(-side * X(277) , 0.02, Z(447), { ry: side * -1.0965, sx: 2.05, sz: 1 + pop * 2.4, color: pop > 0.2 ? '#fff3c0' : LAVA });
    }
    for (const flipper of table.flippers) bits.flipper.put(X(flipper.x), 0, Z(flipper.y), { ry: flipper.side === 1 ? -flipper.angle : Math.PI + flipper.angle });
    for (const shell of table.shells) bits.shell.put(X(shell.x), 0.1 + Math.sin(time * 3 + shell.x) * 0.06, Z(shell.y), { ry: time, s: 1.25 });
    world.balls.forEach((mesh, i) => {
      const ball = table.balls[i];
      mesh.visible = Boolean(ball && ball.hole <= 0);
      if (!ball) return;
      mesh.position.set(X(ball.x), R / 40, Z(ball.y));
      mesh.scale.setScalar(R / 38);
      mesh.rotation.set((ball.spin / 40) * 2.2, Math.atan2(ball.vx, ball.vy), 0, 'YXZ');
    });
    world.flush();
    this.sparks.render();
    const jolt = this.shake.offset();
    world.light(0, 0, 0);
    const wide = view.width > view.height;
    const [jx, jz] = [jolt.x * 0.02, jolt.y * 0.02];
    if (this.show && wide) world.aim(view, 40, [-4.6, 11, 13], [-3.6, 0, -1.2]);
    else if (this.show) world.aim(view, 38, [2, 13, 16], [0, -3.2, 4]);
    else if (wide) world.aim(view, 41, [jx, 16.2, 14.2 + jz], [jx, 0, 0.35]);
    else world.aim(view, 38, [jx, 18, 14.6 + jz], [jx, 0, -0.5]);
    if (this.show) return;
    if (table.erupt > 0) {
      const w = 190;
      const x = view.width / 2 - w / 2;
      const y = view.top + 8;
      roundRect(ctx, x, y, w, 20, 10, INK);
      roundRect(ctx, x + 3, y + 3, Math.max(14, (w - 6) * clamp(table.erupt / (16 + this.api.upgrade('lava') * 2), 0, 1)), 14, 7, LAVA);
      text(ctx, 'Todo vale el doble', view.width / 2, y + 11, 11, '#fff');
    } else if (table.saved > 0 && table.balls.length > 0) text(ctx, 'Bola a salvo', view.width / 2, view.height - view.bottom - 22, 16, CREAM);
    if (table.balls.length === 0 && !this.over) {
      const label = this.score ? 'Toca para lanzar otra' : 'Toca para lanzar';
      roundRect(ctx, view.width / 2 - 130, view.height * 0.6 - 25 + Math.sin(time * 4) * 3, 260, 50, 25, INK);
      text(ctx, label, view.width / 2, view.height * 0.6 + Math.sin(time * 4) * 3, 21, CREAM);
    }
    this.popups.render(ctx);
  }
}
