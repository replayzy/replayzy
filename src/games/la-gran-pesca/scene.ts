import { BaseScene, between, clamp, damp, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { Boat, MOODS, Ocean, WALLS } from './models';
import { FISH, Fishing, WIDE, ZONE } from './sea';
import type { SeaEvent } from './sea';

const hash = (n: number) => Math.abs(Math.sin(n * 83.3) * 43758.5) % 1;
const X = (x: number) => x - WIDE / 2;
const BOAT = -3.1;

/** Baja esquivando peces; en cuanto toques uno, sube y píllalos todos. */
export class LaGranPescaScene extends BaseScene {
  readonly sea: Fishing;
  readonly world = new Ocean();
  private readonly boat: Boat;
  private readonly sparks = new Sparks(this.world.scene, { max: 200 });
  private readonly show: boolean;
  private eye = 1.6;
  private dive = 0;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.sea = new Fishing(api.seed, Object.fromEntries(['basket', 'line', 'hook', 'reel'].map((id) => [id, api.upgrade(id)])));
    this.boat = new Boat(api.skin);
    this.world.scene.add(this.boat.group);
  }

  protected pointer({ type, x }: PointerInput) {
    if (type === 'down') this.sea.cast();
    if (type !== 'down' && type !== 'move') return;
    const { view } = this.api;
    // En el plano del sedal, a cualquier altura del dedo.
    const [a, b] = [this.world.project(view, -1, this.eye, 0), this.world.project(view, 1, this.eye, 0)];
    this.sea.steer(((x - a.x) / Math.max(1, b.x - a.x)) * 2 - 1 + WIDE / 2);
  }

  protected action(action: string, down: boolean) {
    if (down && action !== 'left' && action !== 'right') this.sea.cast();
  }

  protected step(dt: number) {
    const { sea } = this;
    sea.step(dt, Number(this.api.isHeld('right')) - Number(this.api.isHeld('left')));
    this.score = sea.score;
    for (const event of sea.events.splice(0)) this.react(event);
  }

  private react({ type, x, y, fish, value = 0 }: SeaEvent) {
    const { api, sparks, sea } = this;
    const { width, height } = api.view;
    const burst = (count: number, color: string[], speed = 4, up = 2) => sparks.burst(X(x), -y, 0.4, { count, color, speed, size: 0.17, up });
    const pop = (message: string, color: string, size: number, at = 0.34) => this.popups.add(width / 2 + (at < 0.3 ? between(this.rng, -80, 80) : 0), height * at, message, color, size);
    if (type === 'cast' || type === 'land') { api.play(type === 'cast' ? 'jump' : 'boost', 0.75); burst(22, ['#fff', '#7fd8e8'], 4, 7); }
    else if (type === 'bump') { api.play('hit', 1.3); this.shake.add(7); pop('¡Aguanta el sedal!', '#ffd23f', 28); }
    else if (type === 'turn') { api.play('lap'); this.shake.add(9); pop('¡Arriba!', '#fff', 46); }
    else if (type === 'hook') {
      api.play(fish!.gold || fish!.kind === 'leviatan' ? 'win' : 'catch', 0.8 + Math.min(sea.bag.length, 16) * 0.05);
      burst(fish!.gold ? 20 : 7, fish!.gold ? ['#ffd23f', '#fff'] : ['#fff', '#bff6ff']);
      if (fish!.gold || fish!.kind === 'leviatan' || fish!.kind === 'cofre') pop(fish!.gold ? `¡${FISH[fish!.kind].name} de oro!` : `¡${FISH[fish!.kind].name}!`, '#ffd23f', 34);
    } else if (type === 'full') { api.play('win'); pop('¡Cesta llena!', '#fff', 40, 0.45); }
    else if (type === 'sold') { api.play('coin', 0.8 + Math.min(sea.haul / 260, 0.9)); pop(`+${value}`, fish!.gold ? '#c98a00' : '#b02e20', fish!.gold ? 36 : 26, 0.26); }
    else if (type === 'ready') api.play('tap');
    else this.finale();
  }

  private finale() {
    const { counts, record, score, caught } = this.sea;
    const fathoms = Math.floor(record);
    this.end('Buena marea', {
      score, coins: Math.floor((score / 9) * (1 + this.api.upgrade('market') * 0.2)), counts: { ...counts, fathoms, species: caught.size, best: score },
      detail: record < 38 ? 'Cuanto más bajes sin tocar nada, más pesca hay para la vuelta.' : undefined,
      stats: [{ label: 'Profundidad', value: `${fathoms} brazas` }, { label: 'Peces', value: String(counts.fish) }, { label: 'Especies', value: `${caught.size} de 12` }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    const { sea } = this;
    const look = sea.phase === 'down' ? -sea.depth - 3.1 : sea.phase === 'up' ? -sea.depth + 2.6 : 1.6;
    this.eye = damp(this.eye, sea.phase === 'up' ? Math.min(look, 1.6) : look, 6, dt);
    this.dive = damp(this.dive, sea.phase === 'ready' || sea.phase === 'count' ? 0 : 1, 5, dt);
  }

  override hud() {
    const { sea } = this;
    return [...this.scoreHud(), sea.phase === 'down' || sea.phase === 'up' ? { label: 'Cesta', value: `${sea.bag.length}/${sea.room}`, hot: sea.bag.length >= sea.room } : { label: 'Lances', value: String(sea.casts) }];
  }

  private scenery(time: number) {
    const { bits } = this.world;
    const { eye } = this;
    if (eye > -20) {
      bits.surface.put(0, 0, 0, { color: '#7fd8e8' });
      bits.deep.put(0, -35.2, -13, { color: '#3aa8c8' });
      for (let i = 0; i < 45; i++) bits.wave.put(-26 + ((i * 7.3) % 52) + Math.sin(time * 0.9 + i) * 0.5, 0.02 + Math.sin(time * 1.6 + i) * 0.05, 3 - (i % 9) * 1.7, { s: 0.5 + (i % 3) * 0.25, color: '#ffffff' });
      for (let i = 0; i < 7; i++) bits.cloud.put(-22 + ((i * 7.1 + time * 0.25) % 46), 7.5 + (i % 3) * 1.7, -14 - (i % 2) * 4, { s: 0.9 + (i % 3) * 0.3, color: '#ffffff' });
      bits.sun.put(7, 7.5, -28, { s: 3, color: '#ffb84a' });
      bits.isle.put(-14, 0, -11, { s: 1.1 });
      bits.isle.put(17, 0, -13, { s: 0.8, ry: 2 });
      bits.light.put(11.4, 0, -9);
      for (let i = 0; i < 4; i++) bits.gull.put(Math.sin(time * 0.4 + i * 2) * 9, 5 + i * 0.8 + Math.sin(time * 2 + i), -5 - i, { ry: time * 0.4 + i, rz: Math.sin(time * 7 + i) * 0.2 });
      for (let i = 0; i < 6; i++) bits.ray.put(-12 + i * 5 + Math.sin(time * 0.3 + i), -20.5, -8 - (i % 2), { rz: 0.22, color: '#ffffff' });
    }
    for (let k = Math.max(0, Math.floor((-eye - 12) / 2.1)); k * 2.1 < -eye + 13; k++) {
      const y = -k * 2.1 - 1.6;
      const paint = WALLS[Math.min(4, Math.floor((k * 2.1) / ZONE) + 1)]!;
      for (const side of [-1, 1]) {
        const h = hash(k * 2 + side);
        const edge = side * (7.6 + h * 1.2 + (k < 3 ? (3 - k) * 1.4 : 0));
        bits.rock.put(edge, y, -0.6 + h, { ry: k * 1.7, s: 0.95 + h * 0.3, color: paint.rock });
        bits.rock.put(edge + side * 2.9, y + 0.7, -0.4, { ry: k + side, s: 1.35, color: paint.rock });
        bits.back.put(side * (10.5 + h * 3), y, -7 - h * 2, { ry: k, color: paint.rock });
        const color = paint.plant[Math.floor(h * 30) % 3]!;
        (h > 0.5 ? bits.coral : bits.tuft).put(edge - side * 1.7, y, 0.4 + h * 0.6, { rz: side * 1.2 + Math.sin(time * 1.4 + k) * 0.1, s: 0.8 + h * 0.4, color });
      }
      if (k % 5 === 4) bits.mark.put(-6.2, y + 1.6, 0, { color: '#ffffff' });
    }
    if (eye < 0) for (let i = 0; i < 40; i++) {
      const y = eye - 10 + ((((i * 3.7 + time * (0.5 + (i % 3) * 0.3) - eye) % 20) + 20) % 20);
      if (y < -0.3) bits.bubble.put(-9 + ((i * 5.3) % 18), y, -4 + (i % 6), { s: 0.05 + (i % 4) * 0.04, color: '#ffffff' });
    }
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, sea, time } = this;
    const { bits } = world;
    const under = clamp((-this.eye - 1) / 4, 0, 1);
    const part = clamp(-this.eye / ZONE, 0, 3);
    const zone = Math.floor(part);
    if (under < 1) world.blend(MOODS[0]!, MOODS[1]!, under);
    else world.blend(MOODS[1 + zone]!, MOODS[Math.min(4, 2 + zone)]!, clamp((part - zone - 0.75) / 0.25, 0, 1));
    world.begin();
    this.scenery(time);
    for (const fish of sea.fish) {
      if (fish.hooked || Math.abs(-fish.y - this.eye) > 13) continue;
      const { size } = FISH[fish.kind];
      const wag = Math.sin(time * 9 + fish.phase) * 0.18;
      world.fish[fish.kind].put(X(fish.x), -fish.y + Math.sin(time * 2 + fish.phase) * 0.06, 0, { ry: (fish.dir > 0 ? 0 : Math.PI) + wag, s: size, color: fish.gold ? '#ffe04a' : '#ffffff' });
      if (fish.gold) bits.gold.put(X(fish.x), -fish.y, -0.1, { s: size * (1.1 + Math.sin(time * 6) * 0.08), color: '#ffe04a' });
    }
    // Sedal, anzuelo y lo que cuelga de él.
    const rock = Math.sin(time * 1.4) * 0.05;
    this.boat.group.position.set(BOAT, 0.06 + Math.sin(time * 1.7) * 0.08, -0.6);
    this.boat.group.rotation.set(0, 0.12, rock);
    const [tipX, tipY] = [BOAT + 2.95, 2.5];
    const [hx, hy] = [X(sea.x), sea.phase === 'ready' ? 0.8 + Math.sin(time * 2) * 0.1 : sea.phase === 'count' ? 1.2 : -sea.depth];
    const rope = (ax: number, ay: number, bx: number, by: number) => bits.line.put((ax + bx) / 2, (ay + by) / 2, 0, { sy: Math.hypot(ax - bx, ay - by), rz: Math.atan2(ax - bx, by - ay), color: '#ffffff' });
    const lead = sea.phase === 'ready' || sea.phase === 'count' ? tipX : hx;
    rope(tipX, tipY, lead, 0.2);
    rope(lead, 0.2, lead, hy + 0.7);
    if (sea.safe <= 0 || Math.floor(time * 14) % 2 === 0) bits.hook.put(lead, hy, 0, { s: 1.25 });
    sea.bag.forEach((fish, i) => {
      const a = i * 2.4 + Math.sin(time * 5 + i) * 0.12;
      const r = 0.25 + Math.sqrt(i) * 0.24;
      world.fish[fish.kind].put(lead + Math.cos(a) * r, hy - 0.35 - Math.abs(Math.sin(a)) * r * 0.9 - i * 0.03, 0.15 + Math.sin(a) * 0.4, { rz: Math.PI / 2 + Math.cos(a) * 0.6 + Math.sin(time * 14 + i) * 0.12, s: FISH[fish.kind].size * 0.62, color: fish.gold ? '#ffe04a' : '#ffffff' });
    });
    world.flush();
    this.sparks.render();
    const jolt = this.shake.offset();
    const [jx, y] = [jolt.x * 0.02, this.eye + jolt.y * 0.02];
    world.light(0, y, 0);
    const tall = view.height > view.width;
    if (this.show) {
      if (tall) world.aim(view, 40, [1, 2.4, 14], [-0.6, -1.2, 0]);
      else world.aim(view, 40, [-1 + Math.sin(time * 0.2) * 0.6, 2.2, 13], [-3.4, 0.4, 0]);
      return;
    }
    if (tall) world.aim(view, 40, [jx, y + 0.8, 22.5], [jx, y - 0.6, 0]);
    else world.aim(view, 40, [jx, y + 0.8, 18.4], [jx, y, 0]);
    if (sea.phase === 'ready') text(ctx, 'Toca para lanzar el anzuelo', view.width / 2, view.height - 42, tall ? 23 : 28, '#fff');
    if (this.dive > 0.05) {
      ctx.globalAlpha = this.dive;
      const by = view.top + 12 + (this.api.party ? 34 : 0);
      roundRect(ctx, view.width / 2 - 66, by, 132, 30, 8, '#f1e3c2');
      text(ctx, `${Math.floor(sea.depth)} brazas`, view.width / 2, by + 16, 17, '#17303c');
      if (sea.line > 0 && sea.phase === 'down') text(ctx, `Sedal ${'●'.repeat(sea.line)}`, view.width / 2, by + 46, 16, '#ffd23f');
      ctx.globalAlpha = 1;
    }
    this.popups.render(ctx);
  }
}
