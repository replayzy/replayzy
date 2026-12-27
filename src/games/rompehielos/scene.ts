import { BaseScene, clamp, damp, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { BRICK, FIELD, Ice, PADDLE_Y } from './ice';
import type { Gift, IceEvent } from './ice';
import { LEVELS } from './levels';
import { Arctic, SEAS, Ship } from './models';

const K = 1 / 40;
const X = (x: number) => (x - FIELD.width / 2) * K;
const Z = (y: number) => (y - FIELD.height / 2) * K;
const NAMES: Record<Gift, string> = { wide: '¡Barco grande!', multi: '¡Tres bolas!', hot: '¡Bola de fuego!', cannon: '¡Cañones!', net: '¡Red salvavidas!', fish: '' };
const TINT: Record<Gift, string> = { wide: '#3fc05a', multi: '#a86aff', hot: '#ff5a2e', cannon: '#33415a', net: '#ffc72c', fish: '#ffffff' };
const ICE_COLOR: Record<string, string> = { '1': '#eefaff', '2': '#8fdcff', '3': '#4a9fe8' };

/** El barco es la pala; la bola abre paso por el hielo. */
export class RompehielosScene extends BaseScene {
  readonly ice: Ice;
  readonly world: Arctic;
  private readonly sea: number;
  private readonly ship: Ship;
  private readonly sparks;
  private readonly show: boolean;
  private tilt = 0;
  private push = 0;
  private cheer = 0;
  private readonly tail: { x: number; y: number; t: number; hot: boolean }[] = [];

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    const at = Math.max(0, LEVELS.findIndex((item) => item.id === api.level));
    this.sea = Math.floor(at / 4);
    this.ice = new Ice(api.level, api.seed, Object.fromEntries(['hull', 'spare', 'gifts', 'power', 'magnet'].map((id) => [id, api.upgrade(id)])));
    this.world = new Arctic(this.sea);
    this.sparks = new Sparks(this.world.scene, { max: 260 });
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
    const { api, sparks } = this;
    const [wx, wz] = [X(x), Z(y)];
    const burst = (count: number, color: string[], speed = 4, up = 3, size = 0.18) => sparks.burst(wx, 0.6, wz, { count, color, speed, size, up });
    const pop = (message: string, color = '#fff', size = 24) => {
      const spot = this.world.project(api.view, wx, 1.4, wz);
      this.popups.add(clamp(spot.x, 90, api.view.width - 90), spot.y, message, color, size);
    };
    if (type === 'wall') api.play('tap', 1.4);
    else if (type === 'paddle') { api.play('bounce'); this.push = 1; burst(5, ['#fff'], 2, 2, 0.12); }
    else if (type === 'net') { api.play('bounce', 0.8); burst(8, ['#ffc72c', '#fff']); }
    else if (type === 'rock') api.play('hit', 1.6);
    else if (type === 'crack') { api.play('catch', 0.7); burst(5, ['#d9f4ff'], 3, 2, 0.13); }
    else if (type === 'break') {
      api.play('catch', 0.85 + Math.min(combo, 12) * 0.06);
      burst(12, ['#d9f4ff', '#8fd6f5', '#fff'], 4, 4, 0.22);
      if (combo >= 5 && combo % 5 === 0) { pop(`¡Cadena x${combo}!`, '#ffd23f', 28); this.cheer = 1; }
    } else if (type === 'blast') { this.shake.add(12); api.play('boost', 0.6); burst(30, ['#ff4b4b', '#ffc72c', '#fff'], 7, 6, 0.26); this.cheer = 1; }
    else if (type === 'gift') { api.play('win', 1.4); pop(NAMES[gift!], '#fff', 28); }
    else if (type === 'fish') api.play('coin', 1 + (this.ice.counts.fish % 6) * 0.06);
    else if (type === 'shot') api.play('tap', 0.7);
    else if (type === 'throw') api.play('jump', 0.6);
    else if (type === 'frozen') { api.play('hit', 1.2); pop('¡Brrr!', '#bff0ff', 30); burst(16, ['#fff', '#bff0ff']); }
    else if (type === 'boss') { api.play('hit', 1.3); burst(8, ['#eaf7ff', '#fff'], 4, 4); }
    else if (type === 'launch') api.play('boost', 1.2);
    else if (type === 'fall') { api.play('hit', 0.7); this.shake.add(10); burst(20, ['#fff', '#8fd6f5'], 3, 7); }
    else this.finale(type === 'won');
  }

  private finale(won: boolean) {
    const { ice } = this;
    const lost = ice.start - ice.lives;
    const stars = won ? Math.max(1, 3 - lost) : 0;
    const left = ice.bricks.filter((brick) => brick.kind !== '#').length;
    this.cheer = won ? 6 : 0;
    this.end(won ? (ice.level.boss ? '¡Yeti a dormir!' : '¡Paso abierto!') : 'El hielo gana… por ahora', {
      delay: 1.2, outcome: won ? 'won' : 'lost', stars, coins: ice.counts.fish * 2 + Math.floor(ice.counts.bricks / 4) + (won ? 15 + stars * 5 : 0),
      counts: { ...ice.counts, wins: Number(won), clean: Number(won && lost === 0) },
      detail: won ? undefined : left < 8 && !ice.boss ? `¡Solo quedaban ${left} bloques!` : 'Pégale con la punta del barco para dar más ángulo.',
      stats: [{ label: 'Puntos', value: String(ice.score) }, { label: 'Mejor cadena', value: String(ice.counts.combo) }, { label: 'Sardinas', value: String(ice.counts.fish) }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    this.push = damp(this.push, 0, 8, dt);
    this.cheer = Math.max(0, this.cheer - dt);
    for (const item of this.tail) item.t -= dt * 4;
    while (this.tail[0] && this.tail[0].t <= 0) this.tail.shift();
    for (const ball of this.ice.balls) if (ball.vy !== 0 && this.tail.length < 88) this.tail.push({ x: ball.x, y: ball.y, t: 1, hot: ball.hot > 0 });
  }

  override hud() {
    return [...this.scoreHud(), { label: 'Bolas', value: '●'.repeat(this.ice.lives) || '–', hot: this.ice.lives === 1 }];
  }

  private scenery(time: number) {
    const { bits } = this.world;
    const { water, deep, aurora } = SEAS[this.sea]!;
    bits.water.put(0, 0, 0, { color: deep });
    bits.lane.put(0, 0, 0, { color: water });
    for (let i = 0; i < 60; i++) {
      const z = -20 + ((i * 3.7 + time * 0.7) % 36);
      bits.ripple.put(-19 + ((i * 7.3) % 38) + Math.sin(time + i) * 0.2, -0.56, z, { s: 0.6 + (i % 4) * 0.3, color: '#ffffff' });
    }
    // Paredes de hielo a los lados y al fondo.
    for (const k of [-1, 1]) for (let i = 0; i < 12; i++) bits.wall.put(k * (7.75 + (i % 2) * 0.25), -0.3, -8 + i * 1.45, { ry: i * k, s: 0.85 + (i % 3) * 0.12, color: i % 2 ? '#f4fcff' : '#cdeefc' });
    for (let i = 0; i < 11; i++) bits.wall.put(-7.5 + i * 1.5, -0.1, -9.3, { ry: i, s: 0.95 + (i % 3) * 0.2, color: i % 2 ? '#f4fcff' : '#cdeefc' });
    for (let i = 0; i < 22; i++) {
      const k = i % 2 ? 1 : -1;
      const back = i < 8;
      bits.berg.put(back ? -21 + i * 6 : k * (13.5 + (i % 3) * 3.4), -0.7, back ? -19 - (i % 3) * 3 : -12 + ((i - 8) >> 1) * 4.1, { ry: i * 1.7, s: back ? 1.7 + (i % 3) * 0.6 : 0.6 + (i % 4) * 0.22 });
    }
    for (let i = 0; i < 12; i++) {
      const k = i % 2 ? 1 : -1;
      const [x, z] = [k * (10 + (i % 3) * 0.7), -5.6 + (i >> 1) * 2.5];
      const bob = Math.sin(time * 1.3 + i) * 0.08;
      bits.floe.put(x, -0.5 + bob, z, { ry: i, color: '#f0fbff' });
      const jump = this.cheer > 0 ? Math.abs(Math.sin(time * 9 + i)) * 0.7 : 0;
      if (i === 4) bits.bear.put(x, -0.3 + bob + jump * 0.3, z, { ry: -k * 0.9, s: 0.9 });
      else if (i === 9) bits.igloo.put(x + 1, -0.4 + bob, z, { ry: -k * 0.7, s: 0.8 });
      else bits.penguin.put(x, -0.3 + bob + jump, z, { ry: -k * 1.1 + Math.sin(time + i) * 0.3, rz: Math.sin(time * 2.4 + i) * 0.06, s: 0.9 + (i % 3) * 0.12 });
    }
    // Cortinas de aurora detrás de los icebergs.
    for (let i = 0; i < 40; i++) bits.glow.put(-30 + i * 1.54, 9 + Math.sin(i * 0.4 + time * 0.4) * 2, -30 + Math.sin(i * 0.33) * 2, { sx: 1.55, sy: 6 + Math.sin(i * 0.9 + time * 0.8) * 3, color: aurora[i % 5 < 3 ? 0 : 1]! });
  }

  private things(time: number) {
    const { bits } = this.world;
    const { ice } = this;
    for (const brick of ice.bricks) {
      const [x, z] = [X(brick.x + BRICK.w / 2), Z(brick.y + BRICK.h / 2)];
      const y = -0.42 + Math.sin(time * 1.6 + brick.x * 0.02 + brick.y * 0.03) * 0.05 - brick.hit * 0.14;
      const s = 1 + brick.hit * 0.07;
      if (brick.kind === '#') bits.stone.put(x, y, z, { ry: brick.x, s });
      else if (brick.kind === 's') bits.man.put(x, y, z, { s, ry: clamp((ice.x - brick.x) / 400, -0.7, 0.7), rz: brick.hit * 0.3 });
      else if (brick.kind === '*') bits.bomb.put(x, y, z, { s: s * (1 + Math.max(0, Math.sin(time * 6)) * 0.04), color: '#ff4b4b' });
      else if (brick.kind === 'o') bits.fishy.put(x, y, z, { s, color: '#b8f0ff' });
      else {
        const full = Number(brick.kind);
        (brick.kind === '1' ? bits.snow : bits.ice).put(x, y, z, { s, sy: s * (1 + (full - 1) * 0.16), color: ICE_COLOR[Math.max(1, Math.ceil(brick.hp)) as 1 | 2 | 3] ?? ICE_COLOR[brick.kind]! });
        if (brick.hp < full) bits.crack.put(x, y, z, { s: s * 1.01, sy: s * (1 + (full - 1) * 0.16), color: '#ffffff' });
      }
    }
    const { boss } = ice;
    if (boss) bits.yeti.put(X(boss.x), -0.4 + Math.abs(Math.sin(time * 5)) * 0.15, Z(boss.y), { s: (ice.level.id === '16' ? 1.12 : 1) * (1 - boss.hit * 0.08), ry: Math.sin(time) * 0.2, rz: Math.sin(time * 5) * 0.06 + boss.hit * 0.15, color: boss.hit > 0.3 ? '#ffc0c0' : '#ffffff' });
    for (const item of this.tail) bits.trail.put(X(item.x), 0.12, Z(item.y), { s: item.t * 0.95, color: item.hot ? '#ff9a2e' : '#ffffff' });
    for (const ball of ice.balls) {
      bits.ball.put(X(ball.x), 0.2, Z(ball.y), { rx: time * 9, rz: time * 5, color: '#ffffff' });
      if (ball.hot > 0) bits.flame.put(X(ball.x), 0.25, Z(ball.y), { s: 1 + Math.sin(time * 30) * 0.14, ry: time * 12 });
    }
    for (const shot of ice.shots) bits.shot.put(X(shot.x), 0.5, Z(shot.y));
    for (const flake of ice.snow) bits.flake.put(X(flake.x), 0.35, Z(flake.y), { rx: time * 6 });
    for (const gift of ice.gifts) {
      const [x, z] = [X(gift.x), Z(gift.y)];
      if (gift.kind === 'fish') bits.fish.put(x, 0.35, z, { ry: time * 3, s: 1.15 });
      else {
        bits.crate.put(x, 0.4, z, { ry: time * 1.6, rz: 0.1, color: TINT[gift.kind], s: 1.05 });
        bits.trail.put(x, 0.3, z, { s: 3 + Math.sin(time * 6) * 0.3, color: '#ffffff' });
      }
    }
    if (ice.net > 0) bits.net.put(0, -0.2 + Math.sin(time * 3) * 0.05, Z(PADDLE_Y + 34));
    const { group } = this.ship;
    const x = X(ice.x);
    const z = Z(PADDLE_Y) + 0.1 + this.push * 0.12;
    const wide = (ice.half * K) / 1.35;
    group.position.set(x, -0.5 + Math.sin(time * 2.2) * 0.05 - this.push * 0.1, z);
    group.rotation.set(0, 0, -this.tilt * 0.6);
    group.scale.set(wide, 1.05, 1.05);
    for (const k of [-1, 1]) {
      bits.foam.put(x + k * ice.half * K * 0.9, -0.48, z + 0.15, { s: 0.9 + Math.sin(time * 7 + k) * 0.12, color: '#ffffff' });
      if (ice.cannon > 0) bits.gun.put(x + k * ice.half * K * 0.7, 0, z);
    }
    if (ice.frozen > 0) bits.trail.put(x, 0.2, z, { sx: wide * 6.5, sy: 5, sz: 4, color: '#8fe8ff' });
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, ice, time } = this;
    world.begin();
    this.scenery(time);
    this.things(time);
    world.flush();
    this.sparks.render();
    const jolt = this.shake.offset();
    const [jx, jz] = [jolt.x * 0.025, jolt.y * 0.025];
    world.light(0, 0, 0);
    const tall = view.height > view.width;
    if (this.show) {
      if (tall) world.aim(view, 44, [2, 9, 15], [0, 0.4, -1.4]);
      else world.aim(view, 40, [-3 + Math.sin(time * 0.2), 7.4, 13.4], [-2.2, 0.6, 0]);
      return;
    }
    if (tall) world.aim(view, 43, [jx, 21.5, 11 + jz], [jx, 0, -0.9]);
    else world.aim(view, 43, [jx, 17.4, 12.8 + jz], [jx, 0, 0.1]);
    let row = view.top + 10;
    const long = 1 + this.api.upgrade('power') * 0.2;
    for (const [left, full, name, color] of [[ice.wide, 14 * long, 'Barco grande', '#5ad87a'], [ice.cannon, 7 * long, 'Cañones', '#ff9a5a'], [ice.net, 11 * long, 'Red', '#ffc72c']] as const) {
      if (left <= 0) continue;
      roundRect(ctx, 14, row, 132, 24, 8, 'rgba(12,45,79,.85)');
      roundRect(ctx, 17, row + 3, Math.max(14, 126 * clamp(left / full, 0, 1)), 18, 6, color);
      text(ctx, name, 80, row + 12.5, 12, '#0c2d4f');
      row += 30;
    }
    if (ice.boss) {
      const [w, y] = [Math.min(320, view.width - 60), view.top + 12 + (this.api.party ? 34 : 0)];
      roundRect(ctx, view.width / 2 - w / 2, y, w, 26, 9, '#0c2d4f');
      roundRect(ctx, view.width / 2 - w / 2 + 4, y + 4, Math.max(12, (w - 8) * clamp(ice.boss.hp / ice.boss.full, 0, 1)), 18, 6, '#ff4b4b');
      text(ctx, ice.level.name, view.width / 2, y + 13.5, 14, '#fff');
    }
    if (ice.docked && !this.over) text(ctx, 'Mueve el barco y suelta la bola', view.width / 2, view.height - 34, tall ? 20 : 24, '#fff');
    this.popups.render(ctx);
  }
}
