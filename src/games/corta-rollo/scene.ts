import { BaseScene, clamp, damp, line, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { BAG } from './bag';
import { Kitchen, PER_PLACE, TUNA_HITS } from './kitchen';
import type { KitchenEvent } from './kitchen';
import { Chef, FOOD_LOOK, MOODS, PLACES, Sea } from './models';

const INK = '#1d3557';
const RED = '#cf3f2e';
const RICE = '#fffaf0';
const GOLD = '#ffd23f';
/** Puntos del lienzo por unidad del mundo. */
const SCALE = 42;

/** Barco de sushi en 3D: corta al vuelo, sirve comandas y no toques el pez globo. */
export class CortaRolloScene extends BaseScene {
  readonly sim: Kitchen;
  readonly world = new Sea();
  private readonly chef: Chef;
  private readonly sparks = new Sparks(this.world.scene, { max: 420 });
  private readonly show: boolean;
  private readonly glint: string;
  private blade: { x: number; y: number; life: number }[] = [];
  private cutting = false;
  private chop = 0;
  private joy = 0;
  private scars: { x: number; y: number; rz: number }[] = [];
  private banner = 2.6;
  private wait = 0;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    const { width, height } = api.view;
    this.sim = new Kitchen(api.seed, width / 2 / SCALE, height / 2 / SCALE, Object.fromEntries(['edge', 'lives', 'gold', 'tip'].map((id) => [id, api.upgrade(id)])));
    this.chef = new Chef(api.skin);
    this.glint = BAG.skins.find((skin) => skin.id === api.skin)?.colors[1] ?? RICE;
    this.world.scene.add(this.chef.group);
  }

  private point(px: number, py: number) {
    const { width, height } = this.api.view;
    return { x: (px - width / 2) / SCALE, y: (height / 2 - py) / SCALE };
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type === 'down') {
      this.cutting = true;
      this.sim.begin();
      this.blade = [{ x, y, life: 1 }];
    } else if (type === 'move' && this.cutting) this.trace(x, y);
    else if (type !== 'move') this.close();
  }

  private trace(x: number, y: number) {
    const last = this.blade.at(-1);
    this.blade.push({ x, y, life: 1 });
    if (!last || Math.hypot(x - last.x, y - last.y) <= 2) return;
    const [a, b] = [this.point(last.x, last.y), this.point(x, y)];
    this.sim.slice(a.x, a.y, b.x, b.y);
  }

  private close() {
    this.cutting = false;
    const last = this.blade.at(-1);
    if (last) {
      const spot = this.point(last.x, last.y);
      this.sim.finish(spot.x, spot.y);
    }
  }

  private autopilot(dt: number) {
    const { sim } = this;
    sim.lives = 3;
    this.wait -= dt;
    if (this.wait > 0) return;
    const goal = sim.items.find((item) => item.kind !== 'puffer' && item.vy < 3 && item.y > -2);
    if (!goal) return;
    this.wait = 0.4;
    const a = this.rng() * 3;
    sim.begin();
    sim.slice(goal.x - Math.cos(a), goal.y - Math.sin(a), goal.x + Math.cos(a), goal.y + Math.sin(a));
  }

  protected step(dt: number) {
    const { sim } = this;
    if (this.show) this.autopilot(dt);
    sim.w = this.api.view.width / 2 / SCALE;
    sim.h = this.api.view.height / 2 / SCALE;
    sim.step(dt);
    this.score = sim.score;
    for (const p of this.blade) p.life -= dt * 5;
    this.blade = this.blade.filter((p) => p.life > 0);
    for (const event of sim.events.splice(0)) this.react(event);
  }

  private react({ type, x, y, value = 0, kind, angle = 0 }: KitchenEvent) {
    const { api, sparks, sim } = this;
    const { view } = api;
    const pop = (message: string, color: string, size: number, py = y) => this.popups.add(clamp(view.width / 2 + x * SCALE, 110, view.width - 110), clamp(view.height / 2 - py * SCALE, 80, view.height - 40), message, color, size);
    const burst = (count: number, color: string[], speed: number) => sparks.burst(x, y, 0.6, { count, color, speed, size: 0.24, up: 3 });
    if (kind) {
      this.chop = 1;
      burst(kind === 'koi' ? 40 : 14, [FOOD_LOOK[kind].juice, FOOD_LOOK[kind].inside, '#ffffff'], 7);
    }
    if (type === 'cut') api.play('tap', 1.1 + sim.stroke * 0.12);
    else if (type === 'stroke') { api.play('lap', 1.2); pop(`¡Corte ×${value}!`, RED, 30 + value * 3, y + 1); }
    else if (type === 'puffer') { api.play('hit', 0.7); this.shake.add(18); burst(50, [RED, '#8a4ac8', '#ffffff'], 11); pop('¡Pez globo!', RED, 38); }
    else if (type === 'drop') { api.play('bounce', 0.6); pop('¡Al agua!', INK, 28); sparks.burst(x, y - 0.6, 0.5, { count: 18, color: ['#ffffff', '#8ac8f0'], speed: 5, size: 0.22, up: 7 }); }
    else if (type === 'koi') { api.play('boost'); pop('¡Frenesí de sushi!', GOLD, 40); this.shake.add(8); }
    else if (type === 'ice') { api.play('boost', 0.6); pop('¡Tiempo congelado!', '#4ac0f0', 34); }
    else if (type === 'wasabi') { api.play('boost', 1.4); pop('¡Wasabi! Todo ×2', '#5aa82a', 34); }
    else if (type === 'order') { api.play('win'); this.joy = 1.6; pop(`¡Comanda lista! +${value}`, RED, 36, y + 1.4); }
    else if (type === 'place') this.banner = 2.8;
    else if (type === 'tuna') { api.play('hit', 0.4); this.scars = []; this.popups.add(view.width / 2, view.height * 0.32, '¡Atún gigante!', RED, 46); }
    else if (type === 'slash') {
      api.play('catch', 1 + (TUNA_HITS - value) * 0.05);
      this.shake.add(5);
      this.chop = 1;
      this.scars.push({ x: (this.rng() - 0.5) * 4, y: (this.rng() - 0.5) * 0.7, rz: angle - Math.PI / 2 });
      burst(12, ['#ff8a6a', '#ffffff'], 7);
    } else if (type === 'caught') { api.play('win', 1.2); this.shake.add(16); this.joy = 2; burst(70, ['#ff8a6a', GOLD, '#ffffff'], 13); pop(`¡Atún para todos! +${value}`, RED, 40); }
    else if (type === 'over') this.finale();
  }

  private finale() {
    const { counts, score, served, place } = this.sim;
    this.end('¡Cocina cerrada!', {
      delay: 1, score, coins: counts.coins + Math.floor(counts.cuts / 8), counts: { ...counts, served, place: place + 1, best: score },
      detail: counts.cuts < 20 ? 'Un solo trazo puede cortar varios a la vez.' : undefined,
      stats: [{ label: 'Comandas', value: String(served) }, { label: 'Cortados', value: String(counts.cuts) }, { label: 'Mejor trazo', value: `×${counts.stroke}` }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    this.chop = damp(this.chop, 0, 7, dt);
    this.joy = Math.max(0, this.joy - dt);
    this.banner = Math.max(0, this.banner - dt);
  }

  override hud() {
    const { lives, most } = this.sim;
    return [...this.scoreHud(), { label: 'Vidas', value: '●'.repeat(Math.max(0, lives)) + '○'.repeat(most - Math.max(0, lives)), hot: lives === 1 }];
  }

  private sea(time: number, tall: boolean) {
    const { bits } = this.world;
    const { sim } = this;
    const stage = sim.place % 4;
    const { wave, foam, sun, hill, cap } = PLACES[stage]!;
    const wide = Math.max(sim.w * 1.7, 14) + 4;
    bits.sun.put(tall ? 0 : 5.4, tall ? 5 : 3.8, -22, { color: sun, s: tall ? 1.25 : 1.35 });
    for (const [x, s] of [[-11, 1.15], [13, 0.9], [-21, 0.8], [23, 1.1]] as const) {
      bits.hill.put(x * (tall ? 0.75 : 1), -7.5, -19, { s, color: hill });
      bits.cap.put(x * (tall ? 0.75 : 1), -7.5, -19, { s, color: cap });
    }
    for (let i = 0; i < 7; i++) bits.cloud.put(((((i * 9.3 + time * (0.3 + (i % 3) * 0.12)) % 50) + 50) % 50) - 25, 1.5 + ((i * 5.7) % 10), -17 + (i % 2), { color: stage === 2 ? '#6a62b0' : '#fffaf0', s: 0.9 + (i % 3) * 0.25 });
    if (stage === 0 || stage === 3) bits.torii.put(tall ? -5 : -9.5, -5.6, -12, { s: 0.95 });
    if (stage === 1 || stage === 3) for (const x of [-12.5, 12, -17.5, 18]) bits.tree.put(tall ? x * 0.5 : x, -6, -13, { s: 1.15, color: stage === 1 ? '#ff9ec4' : '#ffffff' });
    if (stage !== 0) for (let i = 0; i < 46; i++) {
      const t = (time * (0.05 + (i % 5) * 0.012) + i / 46) % 1;
      bits.petal.put(((i * 7.3) % 34) - 17 + Math.sin(time + i) * 1.2 + (stage === 1 ? t * 4 : 0), 10 - t * 20, -7 + (i % 5), { color: stage === 1 ? '#ffb0d0' : stage === 2 ? '#ffe08a' : '#ffffff', rz: time * 2 + i, s: stage === 2 ? 0.55 : 1 });
    }
    // Filas de olas; el barco queda entre dos y la comida salta desde la última.
    const base = -sim.h - (tall ? 0.2 : 0);
    const rows = [[-9, 3.1, 0.8], [-7, 2.3, 1], [-2.6, 1.1, 1.25], [1.6, -0.35, 1.5]] as const;
    rows.forEach(([z, y, speed], row) => {
      for (let i = -9; i <= 9; i++) {
        const x = i * 2.35 + (row % 2) * 1.17 + Math.sin(time * 0.8 * speed + row) * 0.6;
        if (Math.abs(x) > wide) continue;
        const h = base + y + Math.sin(time * 1.5 + i * 0.9 + row * 2) * 0.16;
        const rz = Math.sin(time * 0.8 * speed + row) * 0.12;
        const dz = (i & 1) * 0.36;
        bits.wave.put(x, h, z + dz, { color: wave[row % 2]!, rz });
        bits.foam.put(x, h, z + dz, { color: foam, rz });
        bits.inner.put(x, h, z + dz, { color: wave[(row + 1) % 2]!, rz });
      }
    });
    const [bx, by] = [(tall ? 0 : -4.6) + Math.sin(time * 0.35) * 0.7, base + 3.1 + Math.sin(time * 1.3) * 0.2];
    const sway = Math.sin(time * 1.1) * 0.035;
    bits.boat.put(bx, by, -5, { rz: sway });
    for (let i = 0; i < 5; i++) {
      const [x, y] = [bx - 3 + i * 1.5, by + 3.35 + Math.sin(time * 2 + i) * 0.04 - (i - 2) * sway * -1.5];
      bits.lamp.put(x, y, -3.9, { color: i % 2 ? '#fff0c0' : '#ff6a4a', s: 0.62 });
      bits.lampRim.put(x, y, -3.9, { s: 0.62 });
    }
    const { group, arm } = this.chef;
    group.position.set(bx + 0.2, by + 0.6 + (this.joy > 0 ? Math.abs(Math.sin(time * 10)) * 0.5 : 0), -4.6);
    group.rotation.set(0, 0.15 + Math.sin(time * 0.7) * 0.15, sway);
    group.scale.setScalar(1.32);
    arm.rotation.set(-0.15 + this.chop * 1.5, 0, -0.35 - Math.sin(time * 2) * 0.08 - this.chop * 0.3);
  }

  private food(time: number) {
    const { foods, bits } = this.world;
    const { sim } = this;
    for (const item of sim.items) {
      const special = item.kind === 'koi' || item.kind === 'ice' || item.kind === 'wasabi';
      foods[item.kind][1].put(item.x, item.y, 0, { rz: item.kind === 'puffer' ? Math.sin(time * 5) * 0.2 : item.angle, ry: Math.sin(item.roll) * 0.55, rx: Math.cos(item.roll) * 0.35, s: item.kind === 'puffer' ? 0.92 + Math.sin(time * 9) * 0.05 : special ? 1.12 : 1 });
      if (special && Math.floor(time * 20) % 2) this.sparks.burst(item.x, item.y, -0.4, { count: 1, color: [FOOD_LOOK[item.kind].juice], speed: 1.5, size: 0.2, up: 0 });
    }
    for (const half of sim.halves) foods[half.kind][half.side < 0 ? 0 : 2].put(half.x, half.y, 0.2, { rz: half.angle - Math.PI / 2 + (half.spin * half.tumble) / 4, ry: -half.side * Math.min(1.1, half.tumble * 0.35) });
    const { tuna } = sim;
    if (tuna) {
      const face = tuna.dir;
      const [x, y] = [tuna.x + Math.sin(time * 50) * tuna.hurt * 0.12, tuna.y + Math.sin(time * 2.2) * 0.5];
      const turn = face > 0 ? Math.sin(time * 3) * 0.12 : Math.PI + Math.sin(time * 3) * 0.12;
      if (face > 0) bits.tuna.put(x, y, 0, { ry: turn, rz: Math.sin(time * 4) * 0.05 });
      else bits.tuna.put(x, y, 0, { sx: -1, rz: Math.sin(time * 4) * 0.05 });
      for (const scar of this.scars) bits.scar.put(x + scar.x, y + scar.y, 1.08 - Math.abs(scar.x) * 0.13, { rz: scar.rz, s: 0.8 });
    }
  }

  /** La comanda cuelga arriba, en una tabla. */
  private slate() {
    const { view, party } = this.api;
    const { order } = this.sim;
    const tall = view.height > view.width;
    const w = order.length * 2.8 + 0.5;
    const y = this.sim.h - (view.top + (party ? 34 : 0)) / SCALE - 1.25;
    return { x: tall ? 0 : -this.sim.w + w / 2 + 0.5, y, w };
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, sim, time } = this;
    const mood = MOODS[sim.place % 4]!;
    world.blend(mood, mood, 0);
    const tall = view.height > view.width;
    const slate = this.slate();
    world.begin();
    this.sea(time, tall);
    this.food(time);
    if (!this.show) {
      world.bits.board.put(slate.x, slate.y, -1.4, { sx: slate.w });
      sim.order.forEach(({ food }, i) => world.foods[food][1].put(slate.x + (i - (sim.order.length - 1) / 2) * 2.8 - 0.62, slate.y, -0.9, { s: 0.6, ry: Math.sin(time * 1.6 + i) * 0.4, rx: 0.25 }));
    }
    world.flush();
    this.sparks.render();
    const jolt = this.shake.offset();
    const [jx, jy] = [jolt.x / SCALE, jolt.y / SCALE];
    world.light(0, 0, 0);
    if (this.show) {
      world.aim(view, 30, [2.4, 0.4, tall ? 29 : 21], [tall ? 0 : -1.4, -0.8, 0]);
      return;
    }
    const far = sim.h / Math.tan((13 * Math.PI) / 180);
    world.aim(view, 26, [jx, jy, far], [jx, jy, 0], true);
    sim.order.forEach(({ need, have }, i) => {
      const spot = world.project(view, slate.x + (i - (sim.order.length - 1) / 2) * 2.8 + 0.72, slate.y, -1.1);
      text(ctx, have >= need ? '✓' : `${have}/${need}`, spot.x, spot.y + 1, 25, have >= need ? '#2f8a4a' : INK);
    });
    this.trail(ctx);
    this.bars(ctx, view);
    if (this.banner > 0 && this.banner < 2.8) this.title(ctx, view);
    this.popups.render(ctx);
  }

  private trail(ctx: CanvasRenderingContext2D) {
    if (this.blade.length < 2) return;
    const glint = this.sim.double > 0 ? '#c8ff7a' : this.glint;
    for (const [width, color] of [[17, INK], [10, glint], [4, '#ffffff']] as const) for (let i = 1; i < this.blade.length; i++) {
      const [a, b] = [this.blade[i - 1]!, this.blade[i]!];
      line(ctx, [[a.x, a.y], [b.x, b.y]], color, width * b.life * (i / this.blade.length));
    }
  }

  private bars(ctx: CanvasRenderingContext2D, view: View) {
    const { sim } = this;
    const list = ([['Frenesí', sim.frenzy / 3.6, '#e0a010'], ['Hielo', sim.slow / 5, '#2f9ad0'], ['Doble', sim.double / 8, '#4f9a2a'], ['Atún', sim.tuna ? 1 - sim.tuna.hits / TUNA_HITS : 0, RED]] as const).filter(([, k]) => k > 0);
    list.forEach(([label, k, color], i) => {
      const y = view.height - view.bottom - 30 - i * 32;
      roundRect(ctx, view.width / 2 - 105, y, 210, 24, 4, INK);
      roundRect(ctx, view.width / 2 - 102, y + 3, Math.max(4, 204 * clamp(k, 0, 1)), 18, 3, color);
      text(ctx, label, view.width / 2, y + 13, 15, '#ffffff');
    });
  }

  private title(ctx: CanvasRenderingContext2D, { width, height }: View) {
    const { place } = this.sim;
    const k = clamp(Math.min(this.banner * 3, (2.8 - this.banner) * 5), 0, 1);
    const w = Math.min(430, width - 40);
    ctx.save();
    ctx.translate(width / 2, height * 0.52);
    ctx.scale(k, k);
    ctx.fillStyle = INK;
    ctx.fillRect(-w / 2, -44, w, 88);
    ctx.fillStyle = RICE;
    ctx.fillRect(-w / 2 + 5, -39, w - 10, 78);
    ctx.fillStyle = RED;
    ctx.fillRect(-w / 2 + 5, -39, 12, 78);
    text(ctx, PLACES[place % 4]!.name, 6, -11, Math.min(27, w / 17), INK);
    text(ctx, place === 0 ? 'Corta lo que pide la tabla' : `${place * PER_PLACE} comandas servidas · +1 vida`, 6, 20, 16, RED);
    ctx.restore();
  }
}
