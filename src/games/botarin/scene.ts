import { BaseScene, clamp, damp, rivalFace, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { Bouncer, MOODS, Notebook, PAGES_LOOK } from './models';
import { BotarinSim, linePower, MAX_LINE, metersOf, MIN_LINE, pageAt, STARS_FOR_BUBBLE, WORLD_WIDTH } from './sim';
import type { BotarinEvent } from './sim';

const INK = '#27336b';
const BLUE = '#2f7de1';
const SUN = '#ffb81e';
/** Unidades del cuaderno por unidad 3D. */
const U = 40;
const SLOW = 0.28;
const FACES = MOODS.length;
const GIFT_NAMES = { rocket: '¡Cohete!', magnet: '¡Imán de estrellas!', eraser: '¡Goma de borrar!' } as const;
const X = (x: number) => (x - WORLD_WIDTH / 2) / U;
const lookAt = (y: number) => PAGES_LOOK[pageAt(Math.max(0, -y / 10)) % FACES]!;

/** Un cuaderno en relieve: dibuja camas elásticas y no dejes que te alcance la tinta. */
export class BotarinScene extends BaseScene {
  readonly sim: BotarinSim;
  readonly world = new Notebook();
  private readonly hero: Bouncer;
  private readonly sparks = new Sparks(this.world.scene, { max: 280 });
  private readonly show: boolean;
  private drawing: { x: number; y: number; px: number; py: number; time: number } | null = null;
  private eye = -120;
  private squash = 0;
  private banner = 0;
  private mood = 0;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.sim = new BotarinSim(api.seed, Object.fromEntries(['pen', 'bubble', 'gift', 'patch', 'start'].map((id) => [id, api.upgrade(id)])));
    this.hero = new Bouncer(api.skin);
    this.world.scene.add(this.hero.group);
  }

  /** La cámara mira de frente al papel: basta una regla de tres. */
  private paper(px: number, py: number) {
    const { view } = this.api;
    const base = Math.round(this.eye / U);
    const [a, b] = [this.world.project(view, 0, -base, 0), this.world.project(view, 1, -base - 1, 0)];
    return { x: WORLD_WIDTH / 2 + ((px - a.x) / (b.x - a.x || 1)) * U, y: (base + (py - a.y) / (b.y - a.y || 1)) * U };
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type === 'down') this.drawing = { ...this.paper(x, y), px: x, py: y, time: 0 };
    else if (this.drawing) {
      Object.assign(this.drawing, { px: x, py: y });
      if (type === 'up') this.release();
      if (type === 'cancel') this.drawing = null;
    }
  }

  private lineEnd({ x, y, px, py }: NonNullable<BotarinScene['drawing']>) {
    const end = this.paper(px, py);
    const length = Math.hypot(end.x - x, end.y - y);
    const k = Math.min(1, MAX_LINE / (length || 1));
    return { x: x + (end.x - x) * k, y: y + (end.y - y) * k, length: Math.min(length, MAX_LINE) };
  }

  private release() {
    if (!this.drawing) return;
    const end = this.lineEnd(this.drawing);
    if (this.sim.addLine(this.drawing.x, this.drawing.y, end.x, end.y)) this.api.play('tap');
    this.drawing = null;
  }

  private autopilot() {
    const { state: s } = this.sim;
    s.patches = 9;
    s.ink = Math.max(s.ink, s.peak + 420);
    if (s.vy < 60 || s.lines.length > 0) return;
    const tilt = clamp((s.x - WORLD_WIDTH / 2) / 9, -18, 18);
    const x = s.x + s.vx * 0.2;
    this.sim.addLine(x - 45, s.y + 100 + tilt, x + 45, s.y + 100 - tilt);
  }

  protected step(dt: number) {
    const { sim } = this;
    if (this.show) this.autopilot();
    if (this.drawing) {
      this.drawing.time += dt;
      if (this.drawing.time > 1.6) this.release();
    }
    // Mientras dibujas, el tiempo se estira.
    const slow = this.drawing && this.lineEnd(this.drawing).length >= MIN_LINE / 2;
    sim.update(dt * (slow ? SLOW : 1));
    this.score = metersOf(sim.state);
    for (const event of sim.events.splice(0)) this.react(event);
  }

  private react(event: BotarinEvent) {
    const { api, sparks, sim } = this;
    const { state: s } = sim;
    const burst = (x: number, y: number, count: number, color: string[], speed = 4) => sparks.burst(X(x), -y / U, 0.3, { count, color, speed, size: 0.16, up: 3 });
    const pop = (message: string, color: string, size: number) => {
      const spot = this.world.project(api.view, X(s.x), -s.y / U + 1.4, 0);
      this.popups.add(clamp(spot.x, 110, api.view.width - 110), spot.y, message, color, size);
    };
    switch (event.type) {
      case 'bounce': this.squash = 1; api.play('bounce', event.power / 800); burst(event.x, event.y, 12, [BLUE, '#ffffff', '#7fb5f5']); break;
      case 'wall': api.play('tap', 0.7); break;
      case 'star': api.play('coin', 1 + (s.starCount % STARS_FOR_BUBBLE) * 0.06); burst(event.x, event.y, 6, ['#ffd23e', '#ffffff'], 3); break;
      case 'bubble': api.play('boost'); pop('¡Burbuja!', BLUE, 36); break;
      case 'gift': api.play('lap'); pop(GIFT_NAMES[event.kind], '#e8404a', 34); burst(event.x, event.y, 22, ['#ff9cc8', '#ffd23e', '#7fb5f5'], 6); if (event.kind === 'eraser') this.shake.add(8); break;
      case 'patch': api.play('hit', 1.3); this.shake.add(9); pop('¡Menos mal que hay tirita!', '#e8404a', 28); break;
      case 'pop': api.play('hit', 1.6); this.shake.add(5); burst(event.x, event.y, 20, [INK, '#ff5a4a'], 6); break;
      case 'page': api.play('win'); this.banner = 2.6; break;
      case 'dead':
        api.play('hit');
        this.shake.add(15);
        burst(s.x, s.y, 40, event.by === 'ink' ? [INK, '#5a6ad0'] : ['#ff9cc8', '#ffffff'], 8);
        this.finale(event.by === 'ink');
        break;
    }
  }

  private finale(ink: boolean) {
    const { state: s, counts } = this.sim;
    const meters = metersOf(s);
    this.end(ink ? '¡Chof! A la tinta' : '¡Pinchazo!', {
      delay: 0.9, score: meters, coins: Math.floor(s.starCount * 0.5 + meters / 20),
      counts: { ...counts, stars: s.starCount, bounces: s.bounces, height: meters },
      detail: meters < 60 ? 'Dibuja líneas cortas: rebotan mucho más fuerte que las largas.' : undefined,
      stats: [{ label: 'Rebotes', value: String(s.bounces) }, { label: 'Estrellas', value: String(s.starCount) }, { label: 'Cuaderno', value: PAGES_LOOK[s.page % FACES]!.name }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    const { state: s } = this.sim;
    this.squash = Math.max(0, this.squash - dt * 4);
    this.banner = Math.max(0, this.banner - dt);
    this.mood = damp(this.mood, 1, 1.4, dt);
    this.eye = damp(this.eye, Math.min(s.y, s.peak + 230) - 60, s.rocket > 0 ? 9 : 5, dt);
  }

  override hud() {
    const { state: s } = this.sim;
    return [...this.scoreHud(), { label: 'Burbuja', value: `${s.starCount % STARS_FOR_BUBBLE}/${STARS_FOR_BUBBLE}`, hot: s.bubble > 0 }];
  }

  ghost() {
    return [Math.round(this.sim.state.x), Math.round(this.sim.state.y)];
  }

  private page(time: number) {
    const { bits } = this.world;
    const cy = -this.eye / U;
    // Tiras de papel de 4 de alto: cada una con el color de su altura.
    const first = Math.floor(cy / 4) - 5;
    for (let i = first; i < first + 12; i++) {
      const y = i * 4 + 2;
      const look = lookAt(-y * U);
      bits.paper.put(0, y, -1.5, { sx: 60, sy: 4.02, color: look.paper });
      for (let k = 0; k < 4; k++) bits.stroke.put(0, i * 4 + k, -1.29, { sx: 60, sy: 0.05, color: look.line });
      for (let x = -16; x <= 16; x++) bits.stroke.put(x, y, -1.295, { sx: 0.05, sy: 4, color: look.line });
      for (const side of [-1, 1]) {
        bits.post.put(side * 6.2, y, 0, { sy: 4.02, color: look.side });
        for (let k = 0; k < 2; k++) bits.spring.put(side * 6.2, i * 4 + 1 + k * 2, 0.5);
      }
      // Garabatos: cada tira tiene el suyo a cada lado y uno detrás.
      for (const [n, x] of [[0, -9.6], [1, 9.4], [2, ((i * 37) % 9) - 4]] as const) this.doodle(((i * 3 + n) % 5 + 5) % 5, x, y, look.doodle, n === 2 ? 0.75 : 1.1, time);
    }
  }

  private doodle(kind: number, x: number, y: number, color: string, s: number, time: number) {
    const { stroke } = this.world.bits;
    const line = (x1: number, y1: number, x2: number, y2: number) => stroke.put(x + ((x1 + x2) / 2) * s, y + ((y1 + y2) / 2) * s, -1.24, { sx: Math.hypot(x2 - x1, y2 - y1) * s + 0.08, sy: 0.11, rz: Math.atan2(y2 - y1, x2 - x1), color });
    if (kind === 0) for (let i = 0; i < 5; i++) line(i * 0.5 - 1.2, i % 2 ? 0.4 : -0.1, i * 0.5 - 0.7, i % 2 ? -0.1 : 0.4);
    else if (kind === 1) { line(-1, 0, 1.1, 0.8); line(1.1, 0.8, 0, -0.9); line(0, -0.9, -1, 0); line(1.1, 0.8, -0.3, -0.35); }
    else if (kind === 2) for (let i = 0; i < 8; i++) { const a = i * 0.785 + Math.floor(time * 2) * 0.12; line(Math.cos(a) * 0.55, Math.sin(a) * 0.55, Math.cos(a) * 0.95, Math.sin(a) * 0.95); }
    else if (kind === 3) { line(-0.8, -0.7, 0.8, -0.7); line(0.8, -0.7, 0.8, 0.3); line(0.8, 0.3, 0, 1); line(0, 1, -0.8, 0.3); line(-0.8, 0.3, -0.8, -0.7); }
    else for (let i = 0; i < 3; i++) line(-1, 0.5 - i * 0.5, i === 1 ? 0.5 : 1, 0.5 - i * 0.5);
  }

  private bed(x1: number, y1: number, x2: number, y2: number, life: number, time: number) {
    const { bits } = this.world;
    const length = Math.hypot(x2 - x1, y2 - y1);
    const strong = (linePower(length) - 690) / 330 > 0.55;
    const rz = Math.atan2(y1 - y2, x2 - x1);
    if (life < 1 && Math.floor(time * 10) % 2) return;
    bits.bed.put(X((x1 + x2) / 2), -(y1 + y2) / 2 / U, 0, { rz, sx: length / U, color: strong ? '#ffc82e' : BLUE });
    for (const [x, y] of [[x1, y1], [x2, y2]] as const) bits.knob.put(X(x), -y / U, 0.1, { color: strong ? '#ff8a3a' : INK });
  }

  private things(time: number) {
    const { bits } = this.world;
    const { state: s } = this.sim;
    const seen = (y: number) => Math.abs(y - this.eye) < 760;
    for (const cloud of s.clouds) if (seen(cloud.y)) bits.cloud.put(X(cloud.x + cloud.width / 2), -cloud.y / U - 0.25 - cloud.squash * 0.2, 0, { s: cloud.width / U / 2.6, sy: 1 - cloud.squash * 0.35, color: lookAt(cloud.y).cloud });
    for (const star of s.stars) if (!star.taken && seen(star.y)) bits.star.put(X(star.x), -star.y / U, 0.1, { ry: Math.sin(time * 3 + star.x) * 0.6, s: 1 + Math.sin(time * 5 + star.y) * 0.05 });
    for (const u of s.urchins) if (seen(u.y)) {
      const size = u.r / U / 0.62;
      const dark = lookAt(u.y).paper === '#2c2e78';
      bits.urchin.put(X(u.x), -u.y / U, 0, { rz: time * 0.6 + u.phase, s: size, color: dark ? '#e84a7a' : INK });
      bits.face.put(X(u.x), -u.y / U, size * 0.12, { s: size });
    }
    for (const gift of s.gifts) if (seen(gift.y)) {
      const y = -gift.y / U + Math.sin(time * 4) * 0.12;
      bits[gift.kind].put(X(gift.x), y, 0.2, { ry: Math.sin(time * 2) * 0.6, s: 1.1 });
      bits.halo.put(X(gift.x), y, -0.2, { color: '#ffffff', s: 1.25 + Math.sin(time * 6) * 0.06 });
    }
    for (const line of s.lines) this.bed(line.x1, line.y1, line.x2, line.y2, line.life, time);
    if (this.drawing) {
      const end = this.lineEnd(this.drawing);
      if (end.length > 6) this.bed(this.drawing.x, this.drawing.y, end.x, end.y, end.length >= MIN_LINE ? 9 : 0.5, time);
    }
    // La tinta llega con olas y con ojos.
    const top = -s.ink / U;
    if (top < -this.eye / U - 18) return;
    bits.ink.put(0, top - 10.2, 0.2, { sx: 60, sy: 20, sz: 3.2, color: INK });
    for (let i = -20; i <= 20; i++) {
      bits.wave.put(i * 1.05 + Math.sin(time * 1.3) * 0.3, top - 0.25 + Math.sin(i * 1.3 + time * 3) * 0.17, 1.2, { color: INK });
      bits.wave.put(i * 1.05 - Math.sin(time * 1.1) * 0.3, top - 0.05 + Math.cos(i * 1.7 + time * 2.2) * 0.17, 0, { color: '#4a5ab8' });
    }
    for (const k of [-1, 1]) for (const d of [-0.3, 0.3]) bits.eye.put(X(s.x) * 0.6 + k * 3.4 + d, top - 0.65 + Math.sin(time * 2 + k) * 0.12, 2.1, { sy: Math.sin(time * 1.7 + k) > 0.96 ? 0.1 : 1 });
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, sim, time } = this;
    const { state: s } = sim;
    const { bits } = world;
    const mood = MOODS[pageAt(metersOf(s)) % FACES]!;
    world.blend(mood, mood, 0);
    const { group, body, feet } = this.hero;
    const [x, y] = [X(s.x), -s.y / U];
    const stretch = clamp(Math.abs(s.vy) / 2600, 0, 0.3) - this.squash * 0.35;
    group.visible = !s.dead && !(s.safe > 0 && Math.floor(time * 12) % 2);
    group.position.set(x, y, 0);
    group.scale.set(1 - stretch * 0.6, 1 + stretch, 1 - stretch * 0.6);
    group.rotation.set(0, clamp(s.vx / 700, -0.5, 0.5), clamp(-s.vx / 1400, -0.35, 0.35));
    body.rotation.x = clamp(s.vy / 2200, -0.3, 0.3);
    feet.rotation.x = clamp(-s.vy / 1100, -0.7, 0.7);
    world.begin();
    this.page(time);
    this.things(time);
    if (!s.dead && s.bubble > 0 && !(s.bubble < 0.35 && Math.floor(time * 14) % 2)) {
      bits.bubble.put(x, y, 0, { color: '#bfe4ff', s: 1 + Math.sin(time * 14) * 0.03 });
      bits.gleam.put(x - 0.42, y + 0.5, 0.75, { rz: 0.7 });
    }
    if (s.rocket > 0) {
      bits.rocket.put(x, y + 0.1, -0.6, { s: 2.1 });
      this.sparks.burst(x, y - 0.9, 0, { count: 1, color: ['#ffd23e', '#ff8a3a', '#ff5a4a'], speed: 2, size: 0.3, up: -5 });
    }
    if (s.magnet > 0) bits.magnet.put(x, y + 1.05, 0, { s: 0.75, rz: Math.sin(time * 8) * 0.15 });
    world.flush();
    this.sparks.render();
    const jolt = this.shake.offset();
    const [jx, jy] = [jolt.x * 0.014, jolt.y * 0.014];
    const tall = view.height > view.width;
    // En vertical sobra papel: se enseña más de lo que viene por arriba.
    const cy = -this.eye / U + (tall && !this.show ? 2.6 : 0);
    world.light(0, cy, 0);
    if (this.show) {
      if (tall) world.aim(view, 36, [x * 0.6 - 1.6, y * 0.3 + cy * 0.7 - 1.6, 11.5], [x * 0.6, y * 0.3 + cy * 0.7 + 0.5, 0]);
      else world.aim(view, 36, [x * 0.6 - 3.8, y * 0.3 + cy * 0.7 - 1.3, 9.2], [x * 0.6 - 1.5, y * 0.3 + cy * 0.7 + 0.3, 0]);
      return;
    }
    const span = Math.max(tall ? 19 : 16.5, 13 / (view.width / view.height));
    world.aim(view, 30, [jx, cy + jy, span / 2 / Math.tan((15 * Math.PI) / 180)], [jx, cy + jy, 0], true);
    for (const rival of this.api.rivals()) {
      const spot = world.project(view, X(rival.pos[0]!), -rival.pos[1]! / U, 0);
      rivalFace(ctx, rival, spot.x, spot.y, 16);
    }
    if (s.magnet > 0 || s.rocket > 0) {
      const top = view.top + 14 + (this.api.party ? 34 : 0);
      const k = s.rocket > 0 ? s.rocket / 1.3 : s.magnet / 9;
      roundRect(ctx, view.width / 2 - 80, top, 160, 14, 7, INK);
      roundRect(ctx, view.width / 2 - 77, top + 3, Math.max(8, 154 * clamp(k, 0, 1)), 8, 4, s.rocket > 0 ? '#ff5a4a' : SUN);
    }
    if (time < 5 && s.bounces < 1 && !this.drawing) this.tip(ctx, view);
    if (this.banner > 0) this.title(ctx, view);
    this.popups.render(ctx);
  }

  /** Primeros segundos: un dedo enseña dónde va la raya. */
  private tip(ctx: CanvasRenderingContext2D, view: View) {
    const { state: s } = this.sim;
    const spot = this.world.project(view, X(s.x), -s.y / U - 2.6, 0);
    const k = (this.time * 0.8) % 1;
    ctx.globalAlpha = 0.85;
    ctx.setLineDash([9, 9]);
    ctx.lineCap = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#e8404a';
    ctx.beginPath();
    ctx.moveTo(spot.x - 48, spot.y);
    ctx.lineTo(spot.x + 48, spot.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(spot.x - 48 + 96 * k, spot.y, 13, 0, Math.PI * 2);
    ctx.fillStyle = '#e8404a';
    ctx.fill();
    ctx.globalAlpha = 1;
    text(ctx, 'Dibuja aquí', spot.x, spot.y + 34, 26, '#e8404a');
  }

  private title(ctx: CanvasRenderingContext2D, { width, height }: View) {
    const w = Math.min(370, width - 50);
    const k = clamp(Math.min(this.banner * 3, (2.6 - this.banner) * 5), 0, 1);
    ctx.save();
    ctx.translate(width / 2, height * 0.24);
    ctx.scale(k, k);
    ctx.rotate(-0.025);
    roundRect(ctx, -w / 2, -46, w, 92, 10, INK);
    roundRect(ctx, -w / 2 + 4, -42, w - 8, 84, 7, '#fdf9ec');
    text(ctx, `${metersOf(this.sim.state)} metros`, 0, -19, 22, '#e8404a');
    text(ctx, PAGES_LOOK[this.sim.state.page % FACES]!.name, 0, 14, 34, INK);
    ctx.restore();
  }
}
