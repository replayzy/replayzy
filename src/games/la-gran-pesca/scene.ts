import { BaseScene, clamp, damp } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Dust, label, Notes, Spring } from '@/game-kit/studio';
import { Boat, LOOKS, MOODS, Ocean, WALLS } from './models';
import { FISH, Fishing, WIDE, ZONE } from './sea';
import type { SeaEvent } from './sea';

const hash = (n: number) => Math.abs(Math.sin(n * 83.3) * 43758.5) % 1;
const X = (x: number) => x - WIDE / 2;
const BOAT = -3.1;
const TYPE = { family: "'Barlow Condensed'" };

/** Baja esquivando peces; en cuanto toques uno, sube y píllalos todos. */
export class LaGranPescaScene extends BaseScene {
  readonly sea: Fishing;
  readonly world = new Ocean();
  private readonly boat: Boat;
  private readonly dust = new Dust(this.world.scene, 260, 5, 1.2);
  private readonly notes = new Notes();
  /** Lo que le falta al sedal para llegar a su sitio al cambiar de fase. */
  private slack = { x: 0, y: 0 };
  private hook: [number, number] | null = null;
  private hung = true;
  private seen = 0;
  private readonly sway = new Spring(4.2, 0.3);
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
    const { api, dust, sea } = this;
    /** Salpicadura al aire, o una nube de burbujas si es bajo el agua. */
    const splash = (count: number) => { dust.burst(X(x), 0.1, 0.2, { count, color: ['#dcecec', '#a8c8cc'], speed: 1.8, size: 0.13, grow: 0.25, life: 0.8, up: 5, alpha: 0.7, spread: 0.3 }); dust.burst(X(x), 0.05, 0.2, { count: 8, color: '#e4f0f0', speed: 1.4, size: 0.4, grow: 1.4, life: 0.9, up: 0.6, alpha: 0.35, spread: 0.4 }); };
    const cloud = (count: number, color: string) => dust.burst(X(x), -y, 0.4, { count, color, speed: 1.6, size: 0.1, grow: 0.5, life: 0.6, up: 2.4, alpha: 0.5, spread: 0.25 });
    if (type === 'cast') this.boat.angler.cast();
    else if (type === 'land') this.boat.angler.land();
    else if (type === 'sold') this.boat.angler.sold();
    if (type === 'cast' || type === 'land') { api.play(type === 'cast' ? 'jump' : 'boost', 0.75); splash(type === 'cast' ? 22 : 34); }
    else if (type === 'bump') { api.play('hit', 1.3); this.shake.add(4); cloud(12, '#d8e8e4'); this.notes.say('Ha tocado, pero el sedal aguanta', '#f0c88c'); }
    else if (type === 'turn') { api.play('lap'); this.shake.add(5); this.notes.say('Recoge: ahora engánchalos', '#ffffff', 1.2); }
    else if (type === 'hook') {
      const rare = fish!.gold || fish!.kind === 'leviatan' || fish!.kind === 'cofre';
      api.play(fish!.gold || fish!.kind === 'leviatan' ? 'win' : 'catch', 0.8 + Math.min(sea.bag.length, 16) * 0.05);
      cloud(rare ? 16 : 7, fish!.gold ? '#e0b868' : '#d8e8e4');
      if (rare) this.notes.say(fish!.gold ? `${FISH[fish!.kind].name}, pieza de oro` : FISH[fish!.kind].name, '#f0c88c');
    } else if (type === 'full') { api.play('win'); this.notes.say('Cesta llena', '#ffffff'); }
    else if (type === 'sold') { api.play('coin', 0.8 + Math.min(sea.haul / 260, 0.9)); this.notes.say(`+${value}`, fish!.gold ? '#f0c88c' : '#ffffff', 0.7); }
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
    this.dust.update(dt);
    this.notes.update(dt);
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
    if (eye > -9) {
      bits.isle.put(-34, -0.6, -62, { s: 1.5 });
      bits.isle.put(30, -0.5, -55, { s: 1, ry: 2.4 });
      bits.light.put(27, 1.6, -54, { s: 0.8 });
      for (let i = 0; i < 5; i++) {
        const a = time * 0.22 + i * 1.7;
        bits.gull.put(4 + Math.sin(a) * (7 + i), 4.6 + i * 0.7 + Math.sin(time * 0.9 + i) * 0.3, -9 - i * 2 + Math.cos(a) * 3, { ry: a + Math.PI / 2, rz: Math.sin(time * 0.8 + i) * 0.3 });
      }
    }
    for (let k = Math.max(0, Math.floor((-eye - 12) / 2.1)); k * 2.1 < -eye + 13; k++) {
      const y = -k * 2.1 - 1.6;
      const paint = WALLS[Math.min(4, Math.floor((k * 2.1) / ZONE) + 1)]!;
      for (const side of [-1, 1]) {
        const h = hash(k * 2 + side);
        const edge = side * (7.9 + h * 1.1 + (k < 3 ? (3 - k) * 1.4 : 0));
        const crag = (k + side) % 2 ? bits.rockA : bits.rockB;
        crag.put(edge, y, -0.8 + h * 0.8, { ry: k * 1.7, rx: h * 0.5, s: 0.95 + h * 0.35, color: paint.rock });
        crag.put(edge + side * 2.6, y + 0.8, -0.2, { ry: k + side, s: 1.4, color: paint.rock });
        bits.back.put(side * (10.8 + h * 3.4), y, -7.5 - h * 3, { ry: k * 1.3, s: 1 + h * 0.4, color: paint.rock });
        const color = paint.plant[Math.floor(h * 30) % 3]!;
        const kind = Math.floor(h * 97) % (k < 14 ? 5 : 4);
        const sway = Math.sin(time * 0.9 + k) * 0.05;
        const [px, pz, rz] = [edge - side * (1.35 + h * 0.2), 0.5 + h * 0.5, side * 0.75];
        if (kind === 0) bits.fan.put(px, y - 0.2, pz, { rz: rz + sway, ry: h, s: 0.75 + h * 0.3, color });
        else if (kind === 1) bits.staghorn.put(px, y - 0.1, pz, { rz, ry: h * 6, s: 0.8, color });
        else if (kind === 2) bits.sponge.put(px, y - 0.1, pz, { rz: rz * 0.7, ry: h * 6, s: 0.95, color });
        else if (kind === 3) bits.brain.put(px + side * 0.25, y, pz, { rz, ry: h * 6, color });
        else bits.kelp.put(px + side * 0.3, y - 0.8, pz - 0.5, { rz: side * 0.12 + sway, s: 0.8 });
      }
      if (k && k % 5 === 0) bits.mark.put(-5.9, y + 1.6, 0.4);
    }
    if (Math.abs(eye + 62) < 22) bits.wreck.put(1.5, -68, -9.5, { ry: 0.28, rz: 0.13, rx: 0.3, s: 1.3 });
    if (eye > 0) return;
    for (let i = 0; i < 90; i++) {
      const y = eye - 9 + ((((i * 4.37 + time * (0.05 + (i % 5) * 0.03) - eye) % 18) + 18) % 18);
      if (y < -0.3) bits.mote.put(-9.5 + hash(i) * 19 + Math.sin(time * 0.3 + i) * 0.3, y, -5 + hash(i + 200) * 9, { s: 0.012 + hash(i + 90) * 0.016 });
    }
    for (let i = 0; i < 26; i++) {
      const column = Math.floor(i / 9);
      const y = eye - 10 + ((((i * 0.9 + column * 6 + time * (1 + (i % 3) * 0.2) - eye) % 20) + 20) % 20);
      if (y < -0.3) bits.bubble.put([-6.3, 5.9, -5.2][column]! + Math.sin(time * 2.2 + i * 1.3) * 0.16, y, 0.2 + column * 0.5, { s: 0.03 + (i % 4) * 0.02 });
    }
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, sea, time } = this;
    const { bits } = world;
    const under = clamp((-this.eye + 1.2) / 4, 0, 1);
    const part = clamp(-this.eye / ZONE, 0, 3);
    const zone = Math.floor(part);
    const mix = clamp((part - zone - 0.5) / 0.5, 0, 1);
    if (under < 1) world.blend(MOODS[0]!, MOODS[1]!, under);
    else world.blend(MOODS[1 + zone]!, MOODS[Math.min(4, 2 + zone)]!, mix);
    world.look = LOOKS[under < 0.5 ? 0 : 1 + zone + (mix > 0.5 && zone < 3 ? 1 : 0)]!;
    world.begin(time, this.eye);
    this.scenery(time);
    for (const fish of sea.fish) {
      if (fish.hooked || Math.abs(-fish.y - this.eye) > 13) continue;
      const { size } = FISH[fish.kind];
      const [x, y] = [X(fish.x), -fish.y + Math.sin(time * 1.4 + fish.phase) * 0.05];
      const rest = fish.kind === 'cofre' || fish.kind === 'bota';
      world.swim(fish.kind, x, y, 0, { ry: (fish.dir > 0 ? 0 : Math.PI) + 0.12 * fish.dir, rz: rest ? Math.sin(time * 0.7 + fish.phase) * 0.12 : Math.sin(time * 1.1 + fish.phase) * 0.04, s: size, color: fish.gold ? '#ffc040' : '#ffffff' });
      if (fish.gold) bits.halo.put(x, y, -0.4, { s: size * 1.5, color: '#b88830' });
      if (fish.kind === 'farol') bits.halo.put(x + fish.dir * 0.96, y + 0.72, 0.1, { s: 0.9, color: '#3c7468' });
    }
    // Sedal, anzuelo y lo que cuelga de él.
    const tip = this.boat.pose(time, sea.phase, Math.min(sea.bag.length, 12) / 12, BOAT);
    this.boat.group.visible = this.eye > -9;
    const [tipX, tipY] = [tip.x, tip.y];
    const hung = sea.phase === 'ready' || sea.phase === 'count';
    const [goX, goY] = [hung ? tipX : X(sea.x), sea.phase === 'ready' ? 0.8 : sea.phase === 'count' ? 1.2 : -sea.depth];
    const [lead, hy] = this.trail(goX, goY, hung);
    const rope = (ax: number, ay: number, bx: number, by: number) => bits.line.put((ax + bx) / 2, (ay + by) / 2, 0, { sy: Math.hypot(ax - bx, ay - by), rz: Math.atan2(ax - bx, by - ay) });
    // Fuera del agua va derecho al plomo; dentro, entra en vertical.
    const wet = Math.min(0.2, hy + 1.15);
    rope(tipX, tipY, lead, hy > -0.95 ? hy + 1.15 : wet);
    if (hy <= -0.95) rope(lead, wet, lead, hy + 1.15);
    if (sea.safe <= 0 || Math.floor(time * 10) % 2 === 0) bits.hook.put(lead, hy, 0, { s: 1.25 });
    world.lamp.position.set(lead, hy + 0.4, 6);
    world.lamp.intensity = clamp((-this.eye - 12) / 60, 0, 1) * 22;
    sea.bag.forEach((fish, i) => {
      const a = i * 2.4 + Math.sin(time * 5 + i) * 0.12;
      const r = 0.25 + Math.sqrt(i) * 0.24;
      const [x, y] = [lead + Math.cos(a) * r, hy - 0.35 - Math.abs(Math.sin(a)) * r * 0.9 - i * 0.03];
      world.swim(fish.kind, x, y, 0.15 + Math.sin(a) * 0.4, { rz: Math.PI / 2 + Math.cos(a) * 0.6 + Math.sin(time * 11 + i) * 0.1, s: FISH[fish.kind].size * 0.62, color: fish.gold ? '#ffc040' : '#ffffff' });
      if (fish.gold) bits.halo.put(x, y, 0.5, { s: 0.7, color: '#a07828' });
    });
    world.flush();
    this.dust.render();
    const jolt = this.shake.offset();
    const [jx, y] = [jolt.x * 0.01, this.eye + jolt.y * 0.01];
    world.light(0, y, 0);
    const tall = view.height > view.width;
    if (this.show) {
      if (tall) world.aim(view, 40, [1, 2.4, 14], [-0.6, -0.6, 0]);
      else world.aim(view, 36, [-1 + Math.sin(time * 0.2) * 0.6, 1.9, 13], [-3.2, 0.5, 0]);
      return;
    }
    if (tall) world.aim(view, 40, [jx, y + 0.8, 22.5], [jx, y - 0.6, 0]);
    else world.aim(view, 40, [jx, y + 0.8, 18.4], [jx, y, 0]);
    if (this.dive > 0.05) for (let k = Math.max(1, Math.floor((-this.eye - 8) / 10.5)); k * 10.5 < -this.eye + 9; k++) {
      const at = world.project(view, -6.4, -k * 10.5, 0.4);
      ctx.globalAlpha = this.dive * 0.7;
      label(ctx, String(Math.round(k * 10.5)), Math.max(22, at.x + 6), at.y - 10, tall ? 13 : 15, '#e4f0ec', TYPE);
      ctx.globalAlpha = 1;
    }
    const middle = view.width / 2;
    if (sea.phase === 'ready') this.plate(ctx, 'Toca para lanzar el anzuelo', middle, view.height - 46, tall ? 20 : 24);
    if (this.dive > 0.05) {
      ctx.globalAlpha = this.dive;
      const by = view.top + 14 + (this.api.party ? 34 : 0);
      this.plate(ctx, `${Math.floor(sea.depth)} brazas`, middle, by + 14, 20);
      if (sea.line > 0 && sea.phase === 'down') this.plate(ctx, `Sedal de reserva: ${sea.line}`, middle, by + 46, 15);
      ctx.globalAlpha = 1;
    }
    this.notes.render(ctx, middle, view.height * 0.3, tall ? 22 : 26, TYPE, true);
  }

  /** El anzuelo cuelga como un péndulo y, al lanzar o recoger, va a su sitio sin saltos. */
  private trail(goX: number, goY: number, hung: boolean): [number, number] {
    const dt = clamp(this.time - this.seen, 0, 0.05);
    this.seen = this.time;
    if (hung !== this.hung && this.hook) this.slack = { x: this.hook[0] - goX, y: this.hook[1] - goY };
    this.hung = hung;
    this.slack.x = damp(this.slack.x, 0, 9, dt);
    this.slack.y = damp(this.slack.y, 0, 9, dt);
    const swing = this.sway.to(hung ? goX : 0, dt);
    this.hook = [goX + this.slack.x + (hung ? clamp((swing - goX) * 0.9, -0.3, 0.3) : 0), goY + this.slack.y];
    return this.hook;
  }

  private plate(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, size: number) {
    ctx.font = `600 ${size}px ${TYPE.family}, system-ui, sans-serif`;
    const wide = ctx.measureText(value).width + size * 1.4;
    ctx.fillStyle = 'rgb(10 22 28 / .72)';
    ctx.fillRect(x - wide / 2, y - size * 0.72, wide, size * 1.44);
    label(ctx, value, x, y + 1, size, '#eef4f2', TYPE);
  }
}
