import { BaseScene, clamp, damp } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Dust, label, meter, noise, Notes } from '@/game-kit/studio';
import { BRICK, FIELD, Ice, PADDLE_Y } from './ice';
import type { Gift, IceEvent } from './ice';
import { LEVELS } from './levels';
import { Arctic, SEA, Ship } from './models';

const K = 1 / 40;
const X = (x: number) => (x - FIELD.width / 2) * K;
const Z = (y: number) => (y - FIELD.height / 2) * K;
const NAMES: Record<Gift, string> = { wide: 'Casco reforzado', multi: 'Tres boyas', hot: 'Boya incendiaria', cannon: 'Cañones', net: 'Red de seguridad', fish: '' };
const TINT: Record<Gift, string> = { wide: '#3c8c5c', multi: '#3c78a8', hot: '#c8401c', cannon: '#4c5458', net: '#d8a428', fish: '#ffffff' };
const ICE_COLOR: Record<string, string> = { '1': '#eef6f8', '2': '#a4d4e4', '3': '#4c94bc' };
const TYPE = { family: "'Barlow Condensed'" };

/** El barco es la pala; la bola abre paso por el hielo. */
export class RompehielosScene extends BaseScene {
  readonly ice: Ice;
  readonly world: Arctic;
  private readonly sea: number;
  private readonly ship: Ship;
  private readonly sparks: Dust;
  private readonly spray: Dust;
  private readonly smoke: Dust;
  private readonly notes = new Notes();
  private readonly show: boolean;
  private tilt = 0;
  private push = 0;
  private readonly tail: { x: number; y: number; t: number; hot: boolean }[] = [];

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    const at = Math.max(0, LEVELS.findIndex((item) => item.id === api.level));
    this.sea = Math.floor(at / 4);
    this.ice = new Ice(api.level, api.seed, Object.fromEntries(['hull', 'spare', 'gifts', 'power', 'magnet'].map((id) => [id, api.upgrade(id)])));
    this.world = new Arctic(this.sea);
    this.sparks = new Dust(this.world.scene, 260, 9, 0.6, true);
    this.spray = new Dust(this.world.scene, 420, 7, 0.9);
    this.smoke = new Dust(this.world.scene, 160, -0.3, 1.6);
    this.ship = new Ship(api.skin);
    this.world.scene.add(this.ship.group);
  }

  protected pointer({ type, x, y, touch }: PointerInput) {
    if (type !== 'cancel') this.ice.goal = (this.world.floorAt(this.api.view, x, Math.max(y, this.api.view.height * 0.5), 0)?.x ?? 0) / K + FIELD.width / 2;
    if (touch ? type === 'up' : type === 'down') this.ice.launch();
  }

  protected action(action: string, down: boolean) {
    if (!down) return;
    if (action === 'left' || action === 'right') this.ice.goal = null;
    else this.ice.launch();
  }

  protected step(dt: number) {
    const { ice } = this;
    const before = ice.x;
    if (this.show) {
      // En la portada se juega sola.
      if (ice.docked) ice.launch();
      const low = ice.balls.reduce((a, b) => (b.y > a.y ? b : a));
      ice.goal = low.x + Math.sin(this.time * 1.7) * 30;
    }
    ice.step(dt, Number(this.api.isHeld('right')) - Number(this.api.isHeld('left')));
    this.tilt = damp(this.tilt, clamp((ice.x - before) / dt / 1500, -0.3, 0.3), 8, dt);
    this.score = ice.score;
    for (const event of ice.events.splice(0)) this.react(event);
  }

  private react({ type, x, y, gift, combo = 0 }: IceEvent) {
    const { api, sparks, spray, smoke } = this;
    const [wx, wz] = [X(x), Z(y)];
    // Esquirlas de hielo con peso, y polvo de nieve que se queda flotando.
    const shards = (count: number, speed = 3) => {
      spray.burst(wx, 0.3, wz, { count, color: ['#f4fafc', '#b8dce8', '#7cb8cc'], speed, size: 0.13, grow: 0, life: 0.9, up: speed * 1.1, alpha: 0.95, spread: 0.7 });
      smoke.burst(wx, 0.3, wz, { count: Math.ceil(count / 4), color: '#e8f2f6', speed: 0.7, size: 0.5, grow: 1.1, life: 0.9, up: 0.5, alpha: 0.3, spread: 0.6 });
    };
    const splash = (count: number, up: number) => spray.burst(wx, SEA + 0.1, wz, { count, color: ['#e8f2f6', '#a8c8d4'], speed: 1.6, size: 0.18, grow: 0.3, life: 0.8, up, alpha: 0.6, spread: 0.3 });
    const say = (message: string, color = '#ffffff') => this.notes.say(message, color);
    if (type === 'wall') api.play('tap', 1.4);
    else if (type === 'paddle') { api.play('bounce'); this.push = 1; splash(8, 2); }
    else if (type === 'net') { api.play('bounce', 0.8); splash(12, 2.6); }
    else if (type === 'rock') { api.play('hit', 1.6); sparks.burst(wx, 0.3, wz, { count: 6, color: '#ffd090', speed: 2.4, size: 0.07, grow: 0, life: 0.4, up: 2, alpha: 1 }); }
    else if (type === 'crack') { api.play('catch', 0.7); shards(8, 2); }
    else if (type === 'break') {
      api.play('catch', 0.85 + Math.min(combo, 12) * 0.06);
      shards(26);
      if (combo >= 5 && combo % 5 === 0) say(`Cadena ×${combo}`, '#f4d8a0');
    } else if (type === 'blast') { 
      this.shake.add(12);
      api.play('boost', 0.6);
      shards(40, 5);
      sparks.burst(wx, 0.4, wz, { count: 34, color: ['#ffb060', '#ff7a30', '#ffe0a8'], speed: 4, size: 0.5, grow: 1.4, life: 0.5, up: 3, alpha: 0.8, spread: 0.5 });
      smoke.burst(wx, 0.6, wz, { count: 16, color: ['#2c2c2c', '#4c4844'], speed: 1.4, size: 0.9, grow: 1.7, life: 1.6, up: 1.6, alpha: 0.5, spread: 0.6 });
    }
    else if (type === 'gift') { api.play('win', 1.4); say(NAMES[gift!]); }
    else if (type === 'fish') api.play('coin', 1 + (this.ice.counts.fish % 6) * 0.06);
    else if (type === 'shot') api.play('tap', 0.7);
    else if (type === 'throw') api.play('jump', 0.6);
    else if (type === 'frozen') { api.play('hit', 1.2); say('Timón helado', '#b4dcec'); shards(20); }
    else if (type === 'boss') { api.play('hit', 1.3); shards(18, 4); this.shake.add(3); }
    else if (type === 'launch') api.play('boost', 1.2);
    else if (type === 'fall') { api.play('hit', 0.7); this.shake.add(10); splash(30, 5); }
    else this.finale(type === 'won');
  }

  private finale(won: boolean) {
    const { ice } = this;
    const lost = ice.start - ice.lives;
    const stars = won ? Math.max(1, 3 - lost) : 0;
    const left = ice.bricks.filter((brick) => brick.kind !== '#').length;
    this.end(won ? (ice.level.boss ? 'Gigante partido' : 'Paso abierto') : 'Atrapado en el hielo', {
      delay: 1.2, outcome: won ? 'won' : 'lost', stars, coins: ice.counts.fish * 2 + Math.floor(ice.counts.bricks / 4) + (won ? 15 + stars * 5 : 0),
      counts: { ...ice.counts, wins: Number(won), clean: Number(won && lost === 0) },
      detail: won ? undefined : left < 8 && !ice.boss ? `Solo quedaban ${left} bloques.` : 'Pégale con la punta del barco para dar más ángulo.',
      stats: [{ label: 'Puntos', value: String(ice.score) }, { label: 'Mejor cadena', value: String(ice.counts.combo) }, { label: 'Sardinas', value: String(ice.counts.fish) }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    for (const dust of [this.sparks, this.spray, this.smoke]) dust.update(dt);
    this.notes.update(dt);
    this.wake(dt);
    this.push = damp(this.push, 0, 8, dt);
    for (const item of this.tail) item.t -= dt * 4;
    while (this.tail[0] && this.tail[0].t <= 0) this.tail.shift();
    for (const ball of this.ice.balls) if (ball.vy !== 0 && this.tail.length < 88) this.tail.push({ x: ball.x, y: ball.y, t: 1, hot: ball.hot > 0 });
  }

  override hud() {
    return [...this.scoreHud(), { label: 'Boyas', value: '●'.repeat(this.ice.lives) || '–', hot: this.ice.lives === 1 }];
  }

  /** Espuma de la proa, fuego de la boya y nieve de los cañones. */
  private wake(dt: number) {
    const { ice } = this;
    const [x, z] = [X(ice.x), Z(PADDLE_Y) + 0.1];
    const speed = Math.abs(this.tilt) * 3;
    if (Math.random() < dt * (14 + speed * 60)) {
      const side = Math.random() < 0.5 ? -1 : 1;
      this.spray.burst(x + side * ice.half * K * Math.random(), SEA + 0.05, z + 0.5, { count: 1 + Math.round(speed), color: ['#dce8ec', '#a8c4cc'], speed: 0.4, size: 0.26, grow: 0.5, life: 1.2, up: 0.25 + speed, alpha: 0.4 });
    }
    for (const ball of ice.balls) if (ball.hot > 0) {
      this.sparks.burst(X(ball.x), 0.25, Z(ball.y), { count: 2, color: ['#ff9a40', '#ff5a18'], speed: 0.4, size: 0.42, grow: -0.4, life: 0.35, up: 0.8, alpha: 0.7 });
      if (Math.random() < 0.4) this.smoke.burst(X(ball.x), 0.4, Z(ball.y), { count: 1, color: '#3c3834', speed: 0.2, size: 0.3, grow: 0.8, life: 0.8, up: 0.8, alpha: 0.3 });
    }
    for (const flake of ice.snow) if (Math.random() < 0.5) this.smoke.burst(X(flake.x), 0.35, Z(flake.y), { count: 1, color: '#eef6fa', speed: 0.2, size: 0.22, grow: 0.5, life: 0.5, up: 0.1, alpha: 0.35 });
  }

  private scenery(time: number) {
    const { bits } = this.world;
    // Trozos sueltos junto al borde de la banquisa.
    for (let i = 0; i < 46; i++) {
      const k = i % 2 ? 1 : -1;
      const [a, b] = [noise(i, 3.5), noise(i, 8.5)];
      bits.brash.put(k * (7 + a * 0.75), SEA + 0.02 + Math.sin(time * 1.2 + i) * 0.03, -8 + b * 20, { ry: i * 1.3 + Math.sin(time * 0.2 + i) * 0.2, s: 0.35 + noise(i, 5.5) * 0.9, color: '#dceef4' });
    }
    bits.hut.put(-11.4, 0.1, -3.4, { ry: 0.5 });
    bits.hut.put(11.8, 0.1, -7.4, { ry: -0.35 });
    bits.mast.put(-10.2, 0.1, -6.2, {});
    for (let i = 0; i < 16; i++) bits.stake.put((i % 2 ? 1 : -1) * (8.9 + noise(i, 2.5) * 0.5), -0.05, -7.4 + (i >> 1) * 2.1, { ry: 0.4 + noise(i, 4.5) * 0.5, rz: (noise(i, 6.5) - 0.5) * 0.2 });
  }

  private things(time: number) {
    const { bits } = this.world;
    const { ice } = this;
    for (const brick of ice.bricks) {
      const [x, z] = [X(brick.x + BRICK.w / 2), Z(brick.y + BRICK.h / 2)];
      const y = SEA + 0.02 + Math.sin(time * 1.3 + brick.x * 0.02 + brick.y * 0.03) * 0.035 - brick.hit * 0.1;
      // Media vuelta a algunos: no hay dos bloques seguidos iguales.
      const flip = ((brick.x / BRICK.w) * 7 + (brick.y / BRICK.h) * 3) % 5 < 2 ? Math.PI : 0;
      const pose = { ry: flip, rz: brick.hit * 0.05 };
      if (brick.kind === '#') bits.stone.put(x, y, z, pose);
      else if (brick.kind === 's') bits.blower.put(x, y, z, { ry: clamp((ice.x - brick.x) / 400, -0.7, 0.7) });
      else if (brick.kind === '*') bits.drums.put(x, y, z, { rz: brick.hit * 0.05 });
      else if (brick.kind === 'o') bits.cargo.put(x, y, z, { rz: brick.hit * 0.05 });
      else {
        const full = Number(brick.kind);
        const sy = 1 + (full - 1) * 0.14;
        if (full === 1) bits.snow.put(x, y, z, pose);
        else bits.ice.put(x, y, z, { ...pose, sy, color: ICE_COLOR[brick.kind]! });
        if (brick.hp < full) bits.crack.put(x, y, z, { ...pose, sy });
      }
    }
    const { boss } = ice;
    if (boss) {
      const s = (ice.level.id === '16' ? 1.14 : 1) * (0.82 + 0.18 * (boss.hp / boss.full));
      const pose = { s, ry: Math.sin(time * 0.3) * 0.3, rz: Math.sin(time * 0.9) * 0.03 + boss.hit * 0.05 };
      const y = SEA - 0.1 + Math.sin(time * 1.1) * 0.05 - boss.hit * 0.08;
      bits.colossus.put(X(boss.x), y, Z(boss.y), pose);
      if (boss.hp < boss.full * 0.66) bits.wounds.put(X(boss.x), y, Z(boss.y), pose);
    }
    for (const item of this.tail) bits.streak.put(X(item.x), 0.06, Z(item.y), { s: 0.25 + item.t * 0.5, color: item.hot ? '#a04410' : '#5c3420' });
    for (const ball of ice.balls) bits.buoy.put(X(ball.x), 0.2, Z(ball.y), { rx: ball.vy ? time * 9 : 0, rz: ball.vy ? time * 5 : 0.3 });
    for (const shot of ice.shots) bits.shell.put(X(shot.x), 0.5, Z(shot.y));
    for (const flake of ice.snow) bits.lump.put(X(flake.x), 0.35, Z(flake.y), { rx: time * 6 });
    for (const gift of ice.gifts) {
      const [x, z] = [X(gift.x), Z(gift.y)];
      if (gift.kind === 'fish') bits.fish.put(x, 0.3, z, { ry: time * 2.4 + gift.x, rx: 0.5, rz: Math.sin(time * 9 + gift.x) * 0.15, s: 1.1 });
      else {
        bits.crate.put(x, 0.3, z, { ry: Math.sin(time * 1.4 + gift.x) * 0.5, rz: Math.sin(time * 1.9) * 0.08, color: TINT[gift.kind] });
        bits.streak.put(x, 0, z, { s: 2.1, color: '#6c5a34' });
      }
    }
    if (ice.net > 0) bits.net.put(0, SEA + 0.02 + Math.sin(time * 2) * 0.04, Z(PADDLE_Y + 34));
    const { group } = this.ship;
    const x = X(ice.x);
    const z = Z(PADDLE_Y) + 0.1 + this.push * 0.1;
    const wide = (ice.half * K) / 1.4;
    group.position.set(x, SEA + 0.07 + Math.sin(time * 1.7) * 0.035 - this.push * 0.06, z);
    group.rotation.set(Math.sin(time * 1.3) * 0.025 + this.push * 0.05, 0, -this.tilt * 0.35);
    group.scale.set(wide, 1.05, 1.05);
    this.world.beam.position.set(x, 2.6, z + 1.6);
    if (ice.cannon > 0) for (const k of [-1, 1]) bits.gun.put(x + k * ice.half * K * 0.7, SEA + 0.12, z);
    // Helado: placas pegadas al casco.
    if (ice.frozen > 0) for (let i = 0; i < 9; i++) bits.brash.put(x + (i - 4) * wide * 0.32, SEA + 0.12 + (i % 3) * 0.16, z + 0.46 - (i % 2) * 0.1, { s: 1.1 + (i % 3) * 0.3, ry: i, rx: 0.7, color: '#c4e4f0' });
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, ice, time } = this;
    world.begin(time);
    this.scenery(time);
    this.things(time);
    world.flush();
    for (const dust of [this.sparks, this.spray, this.smoke]) dust.render();
    const jolt = this.shake.offset();
    const [jx, jz] = [jolt.x * 0.025, jolt.y * 0.025];
    world.light(0, 0, 0);
    const tall = view.height > view.width;
    if (this.show) {
      if (tall) world.aim(view, 44, [2, 9, 15], [0, 0.4, -1.4]);
      else world.aim(view, 40, [-3 + Math.sin(time * 0.2), 6.6, 13.2], [-2.2, 0.4, 1.2]);
      return;
    }
    if (tall) world.aim(view, 43, [jx, 21.5, 11 + jz], [jx, 0, -0.9]);
    else world.aim(view, 43, [jx, 17.4, 12.8 + jz], [jx, 0, 0.1]);
    let row = view.top + 14;
    const long = 1 + this.api.upgrade('power') * 0.2;
    for (const [left, full, name] of [[ice.wide, 14 * long, 'Casco reforzado'], [ice.cannon, 7 * long, 'Cañones'], [ice.net, 11 * long, 'Red de seguridad']] as const) {
      if (left <= 0) continue;
      label(ctx, name, 18, row, 15, '#f0f4f4', TYPE, 'left');
      meter(ctx, 18, row + 12, 120, 3, left / full, '#e88a4c');
      row += 34;
    }
    if (ice.boss) {
      const [w, y] = [Math.min(320, view.width - 60), view.top + 18 + (this.api.party ? 34 : 0)];
      label(ctx, ice.level.name, view.width / 2, y, 18, '#f0f4f4', TYPE);
      meter(ctx, view.width / 2 - w / 2, y + 15, w, 4, ice.boss.hp / ice.boss.full, '#a4d8ec');
    }
    if (ice.docked && !this.over && time > 7) label(ctx, 'Mueve el barco y suelta la boya', view.width / 2, view.height - 34, tall ? 20 : 23, '#f0f4f4', TYPE);
    this.notes.render(ctx, view.width / 2, view.top + view.height * 0.16, tall ? 25 : 29, TYPE);
  }
}
