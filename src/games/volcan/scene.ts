import { BaseScene, clamp, damp } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Dust, label, meter, Notes } from '@/game-kit/studio';
import { ARROWS, LADDER } from './art';
import { climb, HEAT, LIT, Machine, MOODS, X, Z } from './models';
import { CRATER, R, Table, WALLS } from './table';

const TYPE = { family: "'Barlow Condensed'" };
const CREAM = '#f0e4c8';
const GOLD = '#f0b850';
/** Segmentos encendidos de cada cifra: arriba, medio, abajo, izquierda alta y baja, derecha alta y baja. */
const DIGITS = ['1011111', '0000011', '1110110', '1110011', '0101011', '1111001', '1111101', '1000011', '1111111', '1111011'];
const SEGMENTS = [[0, 0.42, 0], [0, 0, 0], [0, -0.42, 0], [-0.22, 0.21, 1], [-0.22, -0.21, 1], [0.22, 0.21, 1], [0.22, -0.21, 1]] as const;

/** Pinball: enciende las tres antorchas para que el volcán entre en erupción y suelte más bolas. */
export class VolcanScene extends BaseScene {
  readonly world: Machine;
  readonly table: Table;
  private readonly sparks: Dust;
  private readonly smoke: Dust;
  private readonly notes = new Notes();
  /** Puntos que saltan de cada pieza. */
  private tags: { x: number; z: number; text: string; t: number }[] = [];
  private readonly show: boolean;
  private readonly glow = [0, 0, 0];
  private readonly drop = [0, 0, 0, 0];
  private readonly kick = [0, 0];
  private heat = 0;
  private flash = 0;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.world = new Machine(api.skin);
    this.sparks = new Dust(this.world.scene, 300, 11, 0.4, true);
    this.smoke = new Dust(this.world.scene, 90, -0.4, 0.8);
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
      this.shake.add(2);
      this.tag(mask.x, mask.y, event.points);
      api.play('bounce', 0.9 + Math.random() * 0.5);
    } else if ('x' in event) {
      if (event.type === 'kick') this.kick[event.x < 190 ? 0 : 1] = 1;
      else {
        this.tag(event.x, event.y, event.points);
        sparks.burst(X(event.x), 0.5, Z(event.y), { count: 7, color: ['#ffb860', '#fff0d0'], speed: 2.4, size: 0.07, grow: -0.05, life: 0.4, up: 2, alpha: 1 });
      }
      if (event.type === 'torch') api.play('coin', 0.9 + table.torches.filter((torch) => torch.lit).length * 0.15);
      else if (event.type === 'shell') api.play('coin', 1.3);
      else api.play(event.type === 'totem' ? 'hit' : 'bounce', 1.4);
    } else if (event.type === 'eruption') {
      this.flash = 1;
      this.shake.add(9);
      api.play('boost', 0.5);
      api.play('win');
      this.say('Erupción: multibola y todo vale el doble', GOLD, 2.4);
      sparks.burst(0, 0.3, Z(CRATER.y), { count: 90, color: ['#ff6c20', '#ffb040', '#ffe0a0'], speed: 3.4, size: 0.13, grow: -0.06, up: 8, life: 1.2, alpha: 1 });
    } else if (event.type === 'jackpot') {
      this.say(`Premio gordo: ${event.points}`, GOLD, 1.8);
      this.shake.add(5);
      api.play('win', 1.2);
      sparks.burst(0, 0.3, Z(CRATER.y), { count: 40, color: ['#ffb040', '#ffe0a0'], speed: 3, size: 0.1, grow: -0.05, up: 6, alpha: 1 });
    } else if (event.type === 'over') this.finale();
    else {
      const said = { bank: `Tótems abajo: todo ×${table.combo}`, ready: 'Antorchas encendidas: al cráter', saved: 'Bola salvada', lost: `Quedan ${table.left}`, calm: '', launch: '', spit: '', crater: '' }[event.type];
      if (said) this.say(said, event.type === 'lost' ? CREAM : GOLD);
      if (event.type === 'crater') this.tag(CRATER.x, CRATER.y, event.points);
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

  private say(message: string, color: string, life = 1.5) {
    if (!this.show) this.notes.say(message, color, life);
  }
  private tag(x: number, y: number, points: number) {
    if (!this.show) this.tags = [...this.tags.slice(-7), { x: X(x), z: Z(y), text: String(points), t: 0 }];
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    this.smoke.update(dt);
    this.notes.update(dt);
    for (const tag of this.tags) tag.t += dt;
    this.tags = this.tags.filter(({ t }) => t < 0.8);
    const { table } = this;
    table.masks.forEach((_, i) => (this.glow[i] = damp(this.glow[i]!, 0, 7, dt)));
    table.totems.forEach((totem, i) => (this.drop[i] = damp(this.drop[i]!, totem.up ? 0 : 1, 12, dt)));
    this.kick.forEach((k, i) => (this.kick[i] = damp(k, 0, 9, dt)));
    this.heat = damp(this.heat, table.erupt > 0 ? 1 : 0, 2.5, dt);
    this.flash = damp(this.flash, 0, 3, dt);
    if (table.erupt > 0 && Math.random() < dt * 26) {
      this.sparks.burst(0, 0.2, Z(CRATER.y), { count: 2, color: ['#ff6c20', '#ffb040'], speed: 1.1, size: 0.09, grow: -0.04, up: 5, life: 0.9, alpha: 1 });
      this.smoke.burst(0, 0.4, Z(CRATER.y), { count: 1, color: '#584840', speed: 0.3, size: 0.5, grow: 0.9, up: 1.4, life: 1.6, alpha: 0.16 });
    }
  }

  override hud() {
    const { table } = this;
    const multi = table.combo * (table.erupt > 0 ? 2 : 1);
    return [...this.scoreHud(), { label: 'Bolas', value: String(table.left) }, ...(multi > 1 ? [{ label: 'Multi', value: `×${multi}`, hot: true }] : [])];
  }

  /** Lo fijo de la mesa: costados, guías, postes y marcador. */
  private cabinet() {
    const { bits } = this.world;
    for (const side of [-1, 1]) bits.wall.put(side * 4.68, 0, -0.2, { sx: 0.46, sy: 1.9, sz: 17 });
    bits.wall.put(0, -0.1, 8.42, { sx: 9.9, sy: 1.6, sz: 0.5 });
    for (const [i, wall] of WALLS.entries()) {
      if (i < 2 || (!wall.post && i > 6)) continue;
      const [ax, az, bx, bz] = [X(wall.a[0]), Z(wall.a[1]), X(wall.b[0]), Z(wall.b[1])];
      const long = Math.hypot(bx - ax, bz - az);
      bits.guide.put((ax + bx) / 2, wall.post ? 0.2 : 0.26, (az + bz) / 2, { sx: long + 0.05, sy: wall.post ? 0.34 : 0.5, sz: 0.06, ry: -Math.atan2(bz - az, bx - ax) });
    }
    for (const [x, y] of [[46, 424], [112, 542], [84, 414], [117, 481], [87, 460]] as const) for (const at of [x, 380 - x]) bits.post.put(X(at), 0, Z(y));
    const shown = String(Math.min(9999999, this.score)).padStart(7, ' ');
    [...shown].forEach((figure, i) => SEGMENTS.forEach(([x, y, upright], k) => {
      const on = figure !== ' ' && DIGITS[Number(figure)]![k] === '1';
      bits.segment.put((i - 3) * 0.92 + x * 1.1, 1.45 + y * 0.88, -8.84 - y * 0.48, { rx: -0.5, rz: upright ? Math.PI / 2 : 0, color: on ? '#ff8428' : '#241410' });
    }));
  }

  /** Luces del tablero: se encienden sobre el dibujo de cada inserto. */
  private lights(time: number) {
    const { table } = this;
    const { bits } = this.world;
    const lamp = (x: number, y: number, r: number, power = 1) => {
      const glow = Math.round(power * 255);
      bits.disc.put(X(x), 0.012, Z(y), { s: r / 40, color: `rgb(${glow}, ${Math.round(glow * 0.42)}, ${Math.round(glow * 0.1)})` });
      bits.halo.put(X(x), 0.02, Z(y), { s: r / 15, color: `rgb(${Math.round(glow * 0.7)}, ${Math.round(glow * 0.28)}, ${Math.round(glow * 0.07)})` });
    };
    for (const torch of table.torches) {
      bits.wire.put(X(torch.x), 0, Z(torch.y));
      if (torch.lit) lamp(torch.x, torch.y, 19.5, 0.85 + Math.sin(time * 5 + torch.x) * 0.1);
    }
    LADDER.forEach(([x, y], i) => { if (table.combo >= i + 2) lamp(x, y, 10.4, 0.8); });
    ARROWS.forEach((y, i) => {
      // La luz corre hacia el cráter cuando toca meter la bola.
      const k = table.ready ? 0.35 + 0.65 * Math.max(0, Math.cos(time * 5 + i * 1.3)) : 0;
      if (k) bits.arrow.put(X(190), 0.012, Z(y + 1.5), { s: 0.24, color: `rgb(${Math.round(255 * k)}, ${Math.round(150 * k)}, ${Math.round(50 * k)})` });
    });
    if (table.ready && table.erupt <= 0) bits.halo.put(0, 0.3, Z(CRATER.y), { s: 1.5 + Math.sin(time * 5) * 0.1, color: '#a84010' });
    if (this.heat > 0.05) bits.halo.put(0, 0.3, Z(CRATER.y), { s: 2.6, color: `rgb(${Math.round(150 * this.heat)}, ${Math.round(46 * this.heat)}, ${Math.round(10 * this.heat)})` });
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, table, time } = this;
    const { bits } = world;
    world.blend(MOODS[Math.min(2, table.counts.eruptions)]!, HEAT, clamp(this.heat * 0.75 + this.flash * 0.25, 0, 1));
    world.begin();
    this.cabinet();
    this.lights(time);
    world.shine(this.glow, Math.max(this.heat, table.ready ? 0.45 : 0), time);
    for (const mask of table.masks) bits.mask.put(X(mask.x), 0, Z(mask.y));
    for (const [i, totem] of table.totems.entries()) bits.totem.put(X(totem.x), -this.drop[i]! * 0.72, Z(totem.y), { ry: totem.x < 190 ? 0 : Math.PI });
    for (const side of [1, -1]) {
      const pop = this.kick[side === 1 ? 0 : 1]!;
      const band = (a: readonly [number, number], b: readonly [number, number], push: number) => {
        const [ax, az, bx, bz] = [X(a[0]) * side, Z(a[1]), X(b[0]) * side, Z(b[1])];
        const [dx, dz] = [bx - ax, bz - az];
        const long = Math.hypot(dx, dz);
        bits.band.put((ax + bx) / 2 + (Math.abs(dz) / long) * side * push * 0.16, 0, (az + bz) / 2 - (Math.abs(dx) / long) * push * 0.16, { sx: long, ry: -Math.atan2(dz, dx), color: push > 0.2 ? '#ffd890' : '#e0d8c8' });
      };
      band([86, 410], [122, 482], pop);
      band([84, 412], [84, 462], 0);
      band([84, 463], [120, 483], 0);
    }
    for (const flipper of table.flippers) bits.flipper.put(X(flipper.x), 0, Z(flipper.y), { ry: flipper.side === 1 ? -flipper.angle : Math.PI + flipper.angle });
    for (const shell of table.shells) {
      bits.shell.put(X(shell.x), 0.06, Z(shell.y), { s: 1.05, ry: Math.sin(time * 0.8 + shell.x) * 0.3 });
      bits.halo.put(X(shell.x), 0.018, Z(shell.y), { s: 0.75, color: '#584838' });
    }
    world.balls.forEach((mesh, i) => {
      const ball = table.balls[i];
      mesh.visible = Boolean(ball && ball.hole <= 0);
      if (!ball) return;
      mesh.position.set(X(ball.x), R / 40 + climb(ball.x, ball.y), Z(ball.y));
      mesh.scale.setScalar(R / 40);
      mesh.rotation.set((ball.spin / 40) * 2.2, Math.atan2(ball.vx, ball.vy), 0, 'YXZ');
    });
    world.flush();
    this.sparks.render();
    this.smoke.render();
    const jolt = this.shake.offset();
    world.light(0, 0, 0);
    const wide = view.width > view.height;
    const [jx, jz] = [jolt.x * 0.012, jolt.y * 0.012];
    if (this.show && wide) world.aim(view, 40, [-4.6, 9.5, 12], [-3.4, 0.2, -1.6]);
    else if (this.show) world.aim(view, 38, [2, 12, 16], [0, -3, 3.4]);
    else if (wide) world.aim(view, 41, [jx, 16.2, 14.2 + jz], [jx, 0, 0.35]);
    else world.aim(view, 38, [jx, 18, 14.6 + jz], [jx, 0, -0.5]);
    if (!this.show) this.overlay(ctx, view);
  }

  private overlay(ctx: CanvasRenderingContext2D, view: View) {
    const { table, world } = this;
    const { width, height } = view;
    const plate = (message: string, y: number, size: number, color: string) => {
      ctx.font = `600 ${size}px ${TYPE.family}, system-ui, sans-serif`;
      const wide = ctx.measureText(message).width + size * 1.5;
      ctx.fillStyle = 'rgb(16 14 14 / .84)';
      ctx.fillRect(width / 2 - wide / 2, y - size * 0.85, wide, size * 1.7);
      label(ctx, message, width / 2, y + 1, size, color, TYPE);
    };
    for (const { x, z, text, t } of this.tags) {
      const at = world.project(view, x, 1 + t * 0.9, z);
      ctx.save();
      ctx.globalAlpha = clamp((0.8 - t) * 4, 0, 1);
      ctx.shadowColor = 'rgb(0 0 0 / .9)';
      ctx.shadowBlur = 6;
      label(ctx, text, at.x, at.y, 20, '#fff4d8', TYPE);
      ctx.restore();
    }
    if (table.erupt > 0) {
      plate('Todo vale el doble', view.top + 18, 16, CREAM);
      meter(ctx, width / 2 - 95, view.top + 36, 190, 5, table.erupt / (16 + this.api.upgrade('lava') * 2), LIT);
    } else if (table.saved > 0 && table.balls.length > 0) plate('Bola a salvo', height - view.bottom - 20, 16, CREAM);
    if (table.balls.length === 0 && !this.over) plate(this.score ? 'Toca para lanzar otra' : 'Toca para lanzar', height * 0.6, 23, '#ffffff');
    this.notes.render(ctx, width / 2, height * 0.4, 25, TYPE, true);
  }
}
