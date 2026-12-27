import { BaseScene, clamp, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { Bug, MOODS, PLACES, Room, Sleeper } from './models';
import { DROP_TIME, Night, REACH } from './night';
import type { NightEvent, Threat } from './night';

const RED = '#e03a34';
const HEADLINES = ['LA CIUDAD DUERME AL FIN', 'ZUMBIDO NEUTRALIZADO', 'CAE EL MOSQUITO MÁS BUSCADO'] as const;
const ADVICE: Record<string, string> = {
  clap: 'Cuando el aro se cierra del todo, llegan las manos.',
  swat: 'El matamoscas cae donde ibas: cambia de dirección en el último momento.',
  spray: 'La nube del insecticida se queda un rato: no entres enseguida.',
  racket: 'La raqueta barre toda la franja roja: sal hacia un lado.',
  lamp: 'La lámpara azul sigue encendida unos segundos: rodéala.',
};

/** Titular: un mosquito tiene en vela a toda la ciudad. */
export class MosquitoScene extends BaseScene {
  readonly sim: Night;
  readonly world = new Room();
  private readonly bug: Bug;
  private readonly sleeper = new Sleeper();
  private readonly sparks = new Sparks(this.world.scene, { max: 240 });
  private readonly show: boolean;
  private awake = 0;
  private place = 0;
  private banner = 2.2;
  private turn = 0;
  private lastTap = -1;
  private trail: { x: number; z: number }[] = [];

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    const { width, height } = api.view;
    this.sim = new Night(api.seed, height > width, Object.fromEntries(['speed', 'lives', 'dash', 'nerve', 'straw'].map((id) => [id, api.upgrade(id)])));
    this.bug = new Bug(api.skin);
    this.world.scene.add(this.bug.group, this.sleeper.group);
  }

  protected pointer({ type, x, y, touch }: PointerInput) {
    if ((type === 'up' && touch) || type === 'cancel') {
      this.sim.goal = null;
      return;
    }
    if (type === 'down') {
      if (!touch || this.time - this.lastTap < 0.32) this.sim.boost();
      this.lastTap = this.time;
    }
    if (type !== 'down' && type !== 'move') return;
    // Con el dedo, el mosquito vuela un poco por delante para que se vea.
    const spot = this.world.floorAt(this.api.view, x, touch ? y - 64 : y, 1.1);
    if (spot) this.sim.goal = { x: spot.x, z: spot.z };
  }

  protected action(action: string, down: boolean) {
    if (!down) return;
    if (action === 'dash') this.sim.boost();
    else this.sim.goal = null;
  }

  private autopilot() {
    const { sim } = this;
    sim.lives = 3;
    let [gx, gz] = [sim.drop.x, sim.drop.z];
    for (const threat of sim.threats) if (sim.away(threat) < REACH[threat.kind] + 0.8) {
      gx = sim.x + (sim.x - threat.x) * 6 + 0.1;
      gz = sim.z + (sim.z - threat.z) * 6;
    }
    sim.goal = { x: gx, z: gz };
  }

  protected step(dt: number) {
    const { sim, api } = this;
    if (this.show) this.autopilot();
    sim.steer = { x: Number(api.isHeld('right')) - Number(api.isHeld('left')), z: Number(api.isHeld('down')) - Number(api.isHeld('up')) };
    sim.step(dt);
    this.score = sim.score;
    for (const event of sim.events.splice(0)) this.react(event);
  }

  private react({ type, x, z, kind, value = 0 }: NightEvent) {
    const { api, sparks, sim } = this;
    const { view } = api;
    const pop = (message: string, color: string, size: number) => {
      const spot = this.world.project(view, x, 2, z);
      this.popups.add(clamp(spot.x, 100, view.width - 100), spot.y, message, color, size);
    };
    if (type === 'bite') {
      this.awake = 1;
      pop(`+${value}`, value > 20 ? '#ffe04a' : '#ffffff', value > 20 ? 46 : 32);
      sparks.burst(x, 1, z, { count: 16, color: value > 20 ? ['#ffe04a', '#fff'] : [RED, '#ff8a80'], speed: 5, size: 0.18, up: 5 });
      api.play('coin', 0.9 + (sim.bitten % 8) * 0.06);
    } else if (type === 'strike') {
      this.awake = Math.max(this.awake, 0.8);
      api.play(kind === 'spray' ? 'jump' : kind === 'lamp' ? 'boost' : 'hit', kind === 'clap' ? 1.5 : 0.8);
      this.shake.add(kind === 'spray' || kind === 'lamp' ? 3 : 9);
      if (kind === 'clap' || kind === 'swat') sparks.burst(x, 0.5, z, { count: 14, color: ['#ffffff', '#f4ead0'], speed: 6, size: 0.16, up: 3 });
    } else if (type === 'near') {
      pop(sim.combo > 1 ? `¡Por los pelos ×${sim.combo}! +${value}` : `¡Por los pelos! +${value}`, '#ffe9a0', 24 + Math.min(sim.combo, 5) * 2);
      api.play('catch', 0.9 + sim.combo * 0.1);
    } else if (type === 'hurt') {
      this.shake.add(16);
      api.play('hit', 0.6);
      sparks.burst(x, 1.2, z, { count: 26, color: ['#ffffff', RED, '#ffe04a'], speed: 7, size: 0.2, up: 6 });
    } else if (type === 'dash') {
      api.play('boost', 1.7);
      sparks.burst(x, 1.2, z, { count: 8, color: ['#dff0ff', '#ffffff'], speed: 3, size: 0.14, up: 1 });
    } else if (type === 'night') {
      this.banner = 2.8;
      this.place = (sim.night - 1) % 4;
      api.play('win');
      sparks.burst(0, 2, 0, { count: 60, color: [RED, '#ffe04a', '#fff'], speed: 10, size: 0.22, up: 8 });
      this.popups.add(view.width / 2, view.height * 0.6, `¡Noche en vela! +${value}`, '#ffe04a', 36);
    } else if (type === 'over') this.finale(kind ?? 'clap');
  }

  private finale(kind: string) {
    const { counts, score, night, time } = this.sim;
    this.end(HEADLINES[Math.floor(time) % 3]!, {
      delay: 0.9, score, coins: counts.drops, counts: { ...counts, night }, detail: ADVICE[kind],
      stats: [{ label: 'Picotazos', value: String(counts.bites) }, { label: 'Por los pelos', value: String(counts.near) }, { label: 'Noche', value: String(night) }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    this.awake = Math.max(0, this.awake - dt * 0.9);
    this.banner = Math.max(0, this.banner - dt);
    const { vx, vz, x, z } = this.sim;
    if (Math.hypot(vx, vz) > 0.6) {
      const goal = Math.atan2(vx, vz);
      this.turn += Math.atan2(Math.sin(goal - this.turn), Math.cos(goal - this.turn)) * Math.min(1, dt * 11);
    }
    const last = this.trail.at(-1);
    if (!last || Math.hypot(last.x - x, last.z - z) > 0.36) this.trail.push({ x, z });
    if (this.trail.length > 16) this.trail.shift();
  }

  override hud() {
    const { lives, bitten, need, night } = this.sim;
    return [...this.scoreHud(), { label: `Noche ${night}`, value: `${bitten}/${need}` }, { label: 'Vidas', value: '●'.repeat(lives) || '–', hot: lives === 1 }];
  }

  /** La colcha, la mesa, el mantel o el saco: cada noche en un sitio. */
  private room(time: number) {
    const { bits } = this.world;
    const { w, d } = this.sim;
    const { tiles, ground } = PLACES[this.place]!;
    bits.ground.put(0, 0, 0, { color: ground });
    const [nx, nz] = [Math.ceil((w + 0.7) / 1.8), Math.ceil((d + 0.6) / 1.8)];
    for (let i = -nx; i <= nx; i++) for (let k = -nz; k <= nz; k++) bits.tile.put(i * 1.84, Math.sin(time * 1.6 + k * 0.4) * 0.03, k * 1.84, { color: tiles[(((i + k * (this.place === 1 ? 1 : 2)) % 4) + 4) % 4]! });
    const [ex, ez] = [nx * 1.84 + 1, nz * 1.84 + 1];
    if (this.place === 0) {
      bits.pillow.put(0, 0.2, -ez - 0.9, { color: '#f4f0ff', sx: 0.95 });
      bits.table.put(-ex - 1.6, -0.9, -ez + 0.6);
      bits.table.put(ex + 1.6, -0.9, -ez + 0.6);
      for (const k of [0, 1]) bits.slipper.put(ex + 1.5 + k * 1.1, -1.5, 2 + k * 0.4, { ry: 0.4, color: '#ff8ab0' });
    } else if (this.place === 1) {
      for (const [x, z] of [[-ex + 1.2, -ez + 1.4], [ex - 1.2, ez - 1.6]] as const) bits.plate.put(x, 0.05, z);
      for (const [x, z, color] of [[ex - 1.4, -ez + 1.3, '#4a9ae0'], [-ex + 1.1, ez - 1.4, '#ffc82e']] as const) bits.mug.put(x, 0.05, z, { color, s: 0.9 });
    } else if (this.place === 2) {
      bits.basket.put(ex + 0.2, 0, -ez + 0.4, { ry: -0.4 });
      for (let i = 0; i < 34; i++) {
        const [a, r] = [i * 2.4, 1.15 + ((i * 7) % 11) / 16];
        bits.flower.put(Math.cos(a) * ex * r * 1.15, -1.5, Math.sin(a) * ez * r * 1.25, { color: ['#ffffff', '#ff9ac0', '#c8a0ff'][i % 3]!, s: 1.2, rz: Math.sin(time * 2 + i) * 0.1 });
      }
    } else {
      bits.tent.put(-ex - 2.6, -1.6, -ez - 1, { ry: 0.5 });
      bits.fire.put(ex + 2, -1.5, -ez + 1);
      for (let i = 0; i < 3; i++) bits.flame.put(ex + 2 + (i - 1) * 0.3, -1.3, -ez + 1, { sy: 1 + Math.sin(time * 13 + i * 2) * 0.3, s: 1 - i * 0.2, color: ['#ffb02e', '#ff6a2e', '#ffe98a'][i]! });
    }
    if (this.place > 1) for (let i = 0; i < 14; i++) bits.tree.put(-19 + i * 3 + (i % 2), -1.6, -ez - 6 - (i % 3) * 1.8, { color: this.place === 2 ? '#5ab04a' : '#2f6a5a', s: 0.9 + (i % 4) * 0.12 });
    this.sleeper.group.position.set(0, 0.1, -ez - 0.7);
    this.sleeper.group.rotation.x = -0.35;
    this.sleeper.set(this.place, this.awake, time);
  }

  private target(time: number) {
    const { bits } = this.world;
    const { drop, need, rest } = this.sim;
    const grow = clamp((DROP_TIME - drop.left) * 5, 0, 1);
    const { skin } = PLACES[this.place]!;
    bits[(['foot', 'arm', 'belly'] as const)[drop.limb]!].put(drop.x, -0.1 + (grow - 1) * 0.6, drop.z, { color: skin, s: grow * 1.05, ry: Math.sin(time * 3) * 0.12 });
    const y = 1.5 + Math.sin(time * 5) * 0.12;
    bits.drop.put(drop.x, y, drop.z, { color: drop.gold ? '#ffd23f' : RED, s: grow * 1.05, ry: time * 2 });
    bits.shine.put(drop.x - 0.14, y + 0.08, drop.z + 0.33, { color: '#ffffff', s: grow });
    const left = Math.ceil((drop.left / DROP_TIME) * 24);
    for (let i = 0; i < left && need > 0 && rest < 2; i++) bits.tick.put(drop.x + Math.sin(i * 0.2618) * 1.25, 0.2, drop.z - Math.cos(i * 0.2618) * 1.25, { ry: -i * 0.2618, color: left < 7 ? RED : '#ffffff' });
  }

  private danger(threat: Threat, time: number) {
    const { bits } = this.world;
    const { sim } = this;
    const { kind, x, z, t, full, angle, flip } = threat;
    const reach = REACH[kind];
    const lift = clamp(t / full, 0, 1);
    if (kind === 'racket') {
      const long = (flip ? sim.d : sim.w) * 2 + 3;
      if (t > -0.2) {
        bits.band.put(flip ? x : 0, 0.17, flip ? 0 : z, { sx: flip ? reach * 2 : long, sz: flip ? long : reach * 2, color: RED });
        for (const side of [-1, 1]) for (let i = 0; i < 14; i++) {
          const along = (i / 13 - 0.5) * long;
          const off = side * reach * (1 + lift * 0.8);
          bits.dash.put(flip ? x + off : along, 0.22, flip ? along : z + off, { ry: flip ? Math.PI / 2 : 0, color: '#ffffff' });
        }
      }
      const at = t > 0 ? -threat.dir * ((flip ? sim.d : sim.w) + 1.6 + lift) : sim.sweep(threat);
      const [rx, rz] = flip ? [x, at] : [at, z];
      bits.racket.put(rx, 1.1, rz, { ry: (flip ? (threat.dir > 0 ? Math.PI : 0) : threat.dir > 0 ? -Math.PI / 2 : Math.PI / 2) + Math.sin(time * 40) * 0.04, color: '#5ad0ff', s: 1.05 });
      for (let i = 0; i < 4; i++) bits.spark.put(rx + Math.sin(time * 30 + i * 2) * 0.7, 1.2, rz + Math.cos(time * 27 + i * 3) * 0.7, { ry: time * 20 + i, color: '#e8ffff', s: 0.7 });
      return;
    }
    if (t > 0) {
      bits.disc.put(x, 0.17, z, { s: reach, color: '#401018' });
      bits.wide.put(x, 0.21, z, { s: reach, color: '#ffffff' });
      bits.ring.put(x, 0.24, z, { s: reach * (1 + lift * 1.1), color: RED });
    }
    const gone = t < 0 ? clamp(-t * 2.4, 0, 1) : 0;
    if (kind === 'clap') for (const k of [-1, 1]) {
      const off = 0.35 + lift * 3.4 + gone * 2.2;
      bits.hands.put(x + k * off, 1.15 + lift * 1.3 + gone * 2.5, z + 0.5, { rz: k * (1.35 - lift * 0.6), s: 1.1 });
    }
    else if (kind === 'swat') bits.swat.put(x + Math.sin(angle) * lift, 0.4 + lift * 4.6 + gone * 4, z + lift * 1.6, { rx: lift * 1.1 + gone * 0.8, ry: angle, color: RED, s: 1.05 });
    else if (kind === 'spray') {
      bits.can.put(x + 2.7, 2 + Math.sin(time * 40) * 0.05 * (1 - lift), z - 0.4, { ry: -Math.PI / 2, rz: 0.5 - lift * 0.3, s: 1.05 });
      if (t <= 0) for (let i = 0; i < 14; i++) {
        const fade = clamp((1.65 + t) * 2, 0, 1);
        const r = reach * 0.78 * Math.sqrt((i % 7) / 7) * clamp(-t * 7, 0.2, 1);
        bits.puff.put(x + Math.cos(i * 2.4 + time * 0.3) * r, 0.8 + (i % 3) * 0.4, z + Math.sin(i * 2.4 + time * 0.3) * r, { s: (1.2 + (i % 3) * 0.3) * fade, color: i % 2 ? '#c8f0a0' : '#e0ffc8' });
      }
    } else {
      bits.lamp.put(x, 0.1, z, { s: t < -2.6 ? 0.6 : 1 - lift * 0.15 });
      if (t > 0 || t < -2.6) return;
      bits.disc.put(x, 0.17, z, { s: reach, color: '#5ad0ff' });
      bits.ring.put(x, 0.24, z, { s: reach, color: '#a8ecff' });
      for (let i = 0; i < 7; i++) bits.spark.put(x + Math.cos(i * 0.9 + time * 5) * reach * 0.6, 0.7 + (i % 3) * 0.3, z + Math.sin(i * 0.9 + time * 5) * reach * 0.6, { ry: time * 17 + i * 2, rx: i, color: '#e8ffff', s: 1.1 });
    }
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, sim, time } = this;
    world.blend(MOODS[this.place]!, MOODS[this.place]!, 0);
    const { group } = this.bug;
    const fly = 1.35 + Math.sin(time * 7) * 0.1;
    group.position.set(sim.x, sim.over ? 0.35 : fly, sim.z);
    group.rotation.set(sim.over ? Math.PI : 0.12, this.turn, clamp(-sim.vx * 0.05, -0.4, 0.4));
    group.scale.setScalar(sim.over ? 0.95 : 1.12);
    group.visible = sim.over || this.show || sim.safe <= 0 || Math.floor(time * 14) % 2 === 0;
    this.bug.buzz(sim.over ? 0 : time);
    world.begin();
    this.room(time);
    this.target(time);
    for (const threat of sim.threats) this.danger(threat, time);
    this.trail.forEach((spot, i) => world.bits.star.put(spot.x, fly, spot.z, { s: 0.3 + i * 0.05, color: '#ffffff' }));
    if (this.place === 3) for (let i = 0; i < 24; i++) world.bits.star.put(-14 + ((i * 47) % 29), 1.5 + ((i * 13) % 5) * 0.6 + Math.sin(time + i) * 0.4, -9 + ((i * 31) % 17), { s: 0.5 + Math.sin(time * 3 + i) * 0.4, color: '#e8ff8a' });
    world.flush();
    this.sparks.render();
    const jolt = this.shake.offset();
    const [jx, jz] = [jolt.x * 0.018 + sim.x * 0.12, jolt.y * 0.018 + sim.z * 0.08];
    world.light(0, 0, 0);
    const tall = view.height > view.width;
    if (this.show) {
      if (tall) world.aim(view, 44, [sim.x * 0.6, 6.4, sim.z + 7.6], [sim.x * 0.6, 0.6, sim.z - 1.4]);
      else world.aim(view, 40, [sim.x * 0.7 - 1.6, 4.6, sim.z + 7.4], [sim.x * 0.7 - 1.9, 0.9, sim.z - 0.6]);
      return;
    }
    if (tall) world.aim(view, 48, [jx, 17.8, 10.6 + jz], [jx, 0, -0.9 + jz]);
    else world.aim(view, 40, [jx, 13.4, 11.4 + jz], [jx, 0, -1.75 + jz]);
    this.dial(ctx, view);
    if (this.banner > 0) this.headline(ctx, view, tall);
    this.popups.render(ctx);
  }

  /** El acelerón, abajo en el centro. */
  private dial(ctx: CanvasRenderingContext2D, { width, height }: View) {
    const full = this.sim.charge >= 1;
    roundRect(ctx, width / 2 - 78, height - 36, 156, 22, 11, '#1f1c17');
    roundRect(ctx, width / 2 - 75, height - 33, Math.max(16, 150 * this.sim.charge), 16, 8, full ? '#ffe04a' : '#8a8090');
    text(ctx, full ? (this.api.view.height > this.api.view.width ? 'Doble toque: acelerón' : 'Espacio: acelerón') : 'Recargando', width / 2, height - 24.5, 11, full ? '#1f1c17' : '#ffffff');
  }

  /** Cada noche sale en portada. */
  private headline(ctx: CanvasRenderingContext2D, { width, height }: View, tall: boolean) {
    const { night } = this.sim;
    const k = clamp(this.banner * 3, 0, 1);
    const w = Math.min(460, width - 40);
    ctx.save();
    ctx.translate(width / 2, height * (tall ? 0.34 : 0.38));
    ctx.rotate(-0.03 + (1 - k) * 0.3);
    ctx.scale(k, k);
    roundRect(ctx, -w / 2 + 6, -64, w, 140, 3, 'rgba(31,28,23,.5)');
    roundRect(ctx, -w / 2, -70, w, 140, 3, '#ece2c9');
    ctx.fillStyle = '#1f1c17';
    ctx.fillRect(-w / 2 + 16, -28, w - 32, 3);
    ctx.fillRect(-w / 2 + 16, 38, w - 32, 2);
    text(ctx, 'EL ZUMBIDO', 0, -47, 26, '#1f1c17');
    text(ctx, `NOCHE ${night}: ${PLACES[this.place]!.name.toUpperCase()}`, 0, 6, Math.min(27, w / 15), '#b3261e');
    text(ctx, night === 1 ? 'Vuela hasta la gota y apártate del aro rojo' : ['Nadie pega ojo', 'Llega el insecticida', 'Cuidado con la raqueta', 'Encienden la lámpara azul'][Math.min(night - 1, 3)]!, 0, 53, Math.min(14, w / 27), '#1f1c17');
    ctx.restore();
  }
}
