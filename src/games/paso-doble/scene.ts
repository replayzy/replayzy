import { BaseScene, clamp, damp, rivalFace, roundRect, text } from '@/game-kit';
import type { SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { BAG } from './bag';
import { LEVELS } from './levels';
import { ACTS, Camila, GROUND, MOODS, Stage } from './models';
import { parseLevel, PLAYER, spawn, step, TILE } from './sim';
import type { Level, PlayerState } from './sim';

const INK = '#1a1c44';
const CREAM = '#fffbec';
const TONES = { A: ['#2bb8f0', '#c8f2ff'], B: ['#ff5a52', '#ffd8b0'] };
const RESPAWN = 0.6;

/** Plataformas entre dos mundos: cada salto apaga los bloques de un color y enciende los del otro. */
export class PasoDobleScene extends BaseScene {
  readonly world = new Stage();
  readonly level: Level;
  player: PlayerState;
  private readonly source;
  private readonly show: boolean;
  private readonly sparks: Sparks;
  private readonly camila: Camila;
  private readonly coins: { x: number; y: number; got: boolean }[] = [];
  private readonly eye = { x: 0, y: 0, ready: false };
  /** 0 = mundo azul, 1 = mundo rojo; se anima al cambiar. */
  private blend = 0;
  private run = 0;
  private deaths = 0;
  private respawn = 0;
  private exiting = 0;
  private facing = 1;
  private squash = 0;
  private stride = 0;
  private bounce = 0;
  private springs = 0;
  private turn = 0;
  private flips = 0;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.source = (show ? LEVELS[1] : LEVELS.find(({ id }) => id === api.level)) ?? LEVELS[0]!;
    this.level = parseLevel(this.source);
    this.player = spawn(this.level);
    this.sparks = new Sparks(this.world.scene, { max: 320 });
    const skin = BAG.skins.find(({ id }) => id === api.skin) ?? BAG.skins[0]!;
    this.camila = new Camila(skin.id, skin.colors);
    this.world.scene.add(this.camila.group);
    for (const [row, line] of this.level.tiles.entries()) for (const [col, tile] of [...line].entries()) if (tile === 'c') this.coins.push({ x: col + 0.5, y: row + 0.5, got: false });
  }

  private get tall() { return this.api.view.height > this.api.view.width; }
  private get act() { return Math.floor(LEVELS.indexOf(this.source) / 6) % 4; }
  private get par() { return this.source.par + this.api.upgrade('time') * 0.5; }
  /** De píxeles del simulador a metros, con la y hacia arriba. */
  private spot(x: number, y: number) { return { x: x / TILE, y: this.level.height - y / TILE }; }

  protected step(dt: number) {
    const { api, level } = this;
    if (this.exiting > 0) return;
    if (this.respawn > 0) {
      this.respawn -= dt;
      if (this.respawn <= 0) {
        this.player = spawn(level);
        this.run = 0;
      }
      return;
    }
    this.run += dt;
    let move = Number(api.isHeld('right')) - Number(api.isHeld('left'));
    let jump = api.isHeld('jump');
    if (this.show) [move, jump] = this.dance();
    if (move !== 0) this.facing = move;
    this.player = step(level, this.player, { move, jump }, dt);
    const reach = 0.62 + api.upgrade('magnet') * 0.5;
    const at = { x: this.player.x / TILE, y: this.player.y / TILE };
    for (const coin of this.coins) {
      if (coin.got || Math.hypot(coin.x - at.x, coin.y - at.y) > reach) continue;
      coin.got = true;
      this.sparks.burst(coin.x, level.height - coin.y, 0, { count: 8, color: ['#ffcf4a', '#ffffff'], speed: 3, size: 0.1, up: 2 });
      api.play('coin', 1.3);
    }
    this.react();
  }

  /** En la portada baila sola: salta de bloque en bloque y vuelve a empezar. */
  private dance(): [number, boolean] {
    const { player, level } = this;
    const col = Math.floor((player.x + PLAYER.width / 2 + 6) / TILE);
    const row = Math.floor((player.y + PLAYER.height / 2 + 4) / TILE);
    const edge = !['#', player.world].includes(level.tiles[row]?.[col] ?? '.');
    return [1, player.grounded ? edge && !player.jumpHeld : player.vy < 0];
  }

  private react() {
    const { player: p, api, level } = this;
    const { x, y } = this.spot(p.x, p.y);
    const burst = (count: number, color: readonly string[], speed: number, up = 3) => this.sparks.burst(x, y, 0.2, { count, color: [...color], speed, size: 0.13, up });
    if (p.event === 'jump' || p.event === 'flip') {
      this.squash = -0.8;
      this.flips += 1;
      this.turn = p.event === 'flip' ? 1 : 0;
      api.play('jump', (p.world === 'A' ? 1 : 1.25) * (p.event === 'flip' ? 1.3 : 1));
      burst(12, TONES[p.world], 4);
    } else if (p.event === 'land') {
      this.squash = 1;
      burst(5, ['#ffffff'], 2, 1);
    } else if (p.event === 'spring') {
      this.squash = -1;
      this.bounce = 1;
      this.springs += 1;
      api.play('bounce', 1.3);
      burst(12, ['#ffcf2a', '#ffffff'], 5);
    } else if (p.event === 'crystal') {
      api.play('catch', 1.3);
      burst(26, ['#ffe45a', '#ffffff'], 6);
    } else if (p.event === 'dead') {
      this.deaths += 1;
      this.respawn = RESPAWN;
      api.play('hit');
      this.shake.add(10);
      this.sparks.burst(x, Math.max(y, 0.4), 0.2, { count: 32, color: [...TONES.A, ...TONES.B], speed: 7, size: 0.16, up: 5 });
    } else if (p.event === 'exit') {
      this.exiting = 0.01;
      if (this.show) {
        this.player = spawn(level);
        this.exiting = 0;
        return;
      }
      api.play('win');
      burst(50, ['#2bb8f0', '#ff5a52', '#ffe45a'], 7, 5);
      this.finish();
    }
  }

  private finish() {
    const { player, deaths, api, source } = this;
    const inTime = this.run <= this.par;
    const { crystal, jumps } = player;
    const stars = 1 + Number(crystal) + Number(inTime);
    const coins = this.coins.filter(({ got }) => got).length;
    this.end(source.id === LEVELS.at(-1)?.id ? '¡Has bailado con los dos mundos!' : '¡Olé!', {
      delay: 0.9, outcome: 'won', stars, detail: crystal && inTime ? undefined : `Te falta: ${[!crystal && 'coger el cristal', !inTime && `bajar de ${this.par} s`].filter(Boolean).join(' y ')}.`,
      stats: [{ label: 'Acto', value: ACTS[this.act]! }, { label: 'Tiempo', value: `${this.run.toFixed(1)} s` }, { label: 'Saltos', value: String(jumps) }, { label: 'Caídas', value: String(deaths) }],
      coins: 4 + stars * 4 + coins * 2 + Math.floor(Number(source.id) / 2) + api.upgrade('coin') * 4,
      counts: { wins: 1, flips: this.flips, crystals: Number(crystal), level: Number(source.id), clean: Number(deaths === 0), springs: this.springs, perfect: Number(stars === 3) },
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    const { player, level, eye } = this;
    this.squash = damp(this.squash, 0, 8, dt);
    this.bounce = damp(this.bounce, 0, 6, dt);
    this.turn = Math.max(0, this.turn - dt * 2.4);
    this.blend = damp(this.blend, player.world === 'A' ? 0 : 1, 14, dt);
    this.stride += Math.abs(player.vx) * dt * 0.09;
    if (this.exiting > 0) this.exiting += dt;
    const at = this.spot(player.x, player.y);
    const goal = { x: clamp(at.x + this.facing * 1.4, Math.min(5, level.width / 2), Math.max(level.width - 5, level.width / 2)), y: Math.max(at.y + 0.6, 3.6) };
    if (!eye.ready) Object.assign(eye, goal, { ready: true });
    eye.x = damp(eye.x, goal.x, 5, dt);
    eye.y = damp(eye.y, goal.y, 4, dt);
  }

  override hud() {
    return [{ label: 'Nivel', value: this.source.id }, { label: 'Tiempo', value: `${this.run.toFixed(1)}/${this.par}`, hot: this.run <= this.par }, { label: 'Cristal', value: this.player.crystal ? 'Sí' : 'No', hot: this.player.crystal }];
  }

  ghost() {
    return [Math.round(this.player.x), Math.round(this.player.y)];
  }

  private tiles(time: number) {
    const { level, world: { bits }, player, blend, act, eye } = this;
    const look = GROUND[act]!;
    const red = blend > 0.5 ? 1 : 0;
    const span = this.show ? 16 : this.tall ? 10 : 15;
    const [first, last] = [Math.floor(eye.x - span), Math.ceil(eye.x + span)];
    const at = (col: number, row: number) => level.tiles[row]?.[clamp(col, 0, level.width - 1)] ?? '.';
    for (let col = first; col <= last; col++) {
      const inside = col >= 0 && col < level.width;
      for (let row = 0; row < level.height + (this.tall ? 9 : 4); row++) {
        // El suelo sigue por debajo y por los lados, para que no se vea el corte.
        const tile = row >= level.height ? (at(col, level.height - 1) === '#' ? '#' : '.') : inside ? at(col, row) : at(col, row) === '#' ? '#' : '.';
        if (tile === '.' || tile === 'c' || tile === 'P' || tile === 'E' || tile === 'o') continue;
        const [x, y] = [col + 0.5, level.height - row - 0.5];
        if (tile === '#') {
          const open = row < level.height && !['#', 'S', '>', '<'].includes(at(col, row - 1));
          bits.body.put(x, y, 0, { color: look.body[red] });
          if (open) bits.top.put(x, y, 0, { color: look.top[red] });
          else if ((col * 7 + row * 3) % 3 === 0) bits.rivet.put(x, y, 0, { color: look.top[red] });
        } else if (tile === 'A' || tile === 'B') {
          const tone = TONES[tile][0]!;
          const on = tile === player.world;
          const t = tile === 'A' ? 1 - blend : blend;
          if (on || t > 0.4) {
            const s = on ? 0.7 + t * 0.3 + Math.sin(t * Math.PI) * 0.12 : t;
            bits.cube.put(x, y, 0, { s, color: tone });
            // Un rombo en el azul y un círculo en el rojo: se distinguen sin el color.
            bits.heart.put(x, y, 0, { s, color: TONES[tile][1]!, sx: tile === 'A' ? s : s * 0.75, sy: tile === 'A' ? s : s * 0.75, rz: tile === 'A' ? 0 : 0.785 });
          } else bits.ghost.put(x, y, 0, { color: tone });
        } else if (tile === '^') bits.spike.put(x, y, 0, { color: '#f4f0ff' });
        else if (tile === 'a' || tile === 'b') {
          const on = (tile === 'a') === (player.world === 'A');
          bits.spike.put(x, y - (on ? 0 : 0.3), 0, { color: TONES[tile === 'a' ? 'A' : 'B'][0], sy: on ? 1 : 0.22 });
        } else if (tile === 'S') {
          const near = Math.abs(col + 0.5 - player.x / TILE) < 1.2 ? this.bounce : 0;
          bits.spring.put(x, y, 0, { sy: 1 + near * 0.4 });
          bits.pad.put(x, y + 0.38 + near * 0.3, 0);
        } else if (tile === '>' || tile === '<') {
          bits.belt.put(x, y, 0);
          const k = tile === '>' ? 1 : -1;
          bits.arrow.put(x + (((time * 1.6) % 1) - 0.5) * k * 0.6, y, 0, { sx: k });
        } else if (tile === 'x') {
          const tone = TONES[player.world === 'A' ? 'B' : 'A'][0];
          bits.ring.put(x, y, 0, { rz: time * 1.4, ry: 0.5, color: tone, s: 1.05 + Math.sin(time * 4) * 0.04 });
          bits.film.put(x, y, 0, { ry: 0.5, color: tone });
        }
      }
    }
  }

  private scenery(time: number) {
    const { world: { bits }, act, eye, blend, level } = this;
    const red = blend > 0.5 ? 1 : 0;
    const look = GROUND[act]!;
    const base = Math.floor(eye.x / 4) * 4;
    for (let i = -6; i <= 6; i++) {
      const x = base + i * 4;
      const n = Math.abs(Math.round(x / 4));
      bits.hill.put(x * 1, -0.6 + (n % 3) * 0.5, -9 - (n % 2) * 3, { color: look.hill[red], s: 1.2 + (n % 3) * 0.25 });
      if (act === 0 || act === 2) bits.tree.put(x + 1.4, 1.2 + (n % 2) * 0.4, -4.6 - (n % 3), { color: act === 2 ? (red ? '#ffd0b0' : '#e8f4ff') : red ? '#ff8a3a' : '#4ac880', s: 1.3 + (n % 3) * 0.3, rz: Math.sin(time + n) * 0.03 });
      if (act === 1) bits.gear.put(x, 3.4 + (n % 3) * 2.1, -6, { rz: time * (n % 2 ? 0.7 : -0.7) * (red ? -1 : 1), color: red ? '#d8784a' : '#6a90c8', s: 0.9 + (n % 3) * 0.35 });
      if (act === 3) {
        bits.drape.put(x, 5, -7, { color: red ? '#a82a5a' : '#3a4ac0' });
        for (let k = 0; k < 3; k++) bits.lamp.put(x + k * 1.33, 8.2 - Math.sin(((k + 0.5) / 3) * Math.PI) * 0.7, -5, { s: 1 + Math.sin(time * 5 + k + n) * 0.12 });
      }
    }
    for (let i = 0; i < 12; i++) {
      const span = 44;
      const x = eye.x - span / 2 + ((((i * 7.7 + time * 0.4 - eye.x * 0.35) % span) + span) % span);
      bits.cloud.put(x, 5 + (i % 4) * 2.2, -11 + (i % 3), { s: 0.9 + (i % 3) * 0.4 });
    }
    for (const { x, y, got } of this.coins) if (!got) bits.coin.put(x, level.height - y + Math.sin(time * 3 + x) * 0.08, 0, { ry: time * 2 + x, s: 1.15 });
    if (level.crystal && !this.player.crystal) {
      const at = this.spot(level.crystal.x, level.crystal.y);
      bits.gem.put(at.x, at.y + Math.sin(time * 3) * 0.1, 0, { ry: time * 2, s: 1.15 });
      bits.aura.put(at.x, at.y + Math.sin(time * 3) * 0.1, 0, { s: 1 + Math.sin(time * 5) * 0.08 });
    }
    const door = this.spot(level.exit.x, level.exit.y);
    bits.door.put(door.x, door.y - 0.1, -0.3, { s: 1.05 });
    bits.swirl.put(door.x, door.y - 0.1, -0.3, { color: red ? '#ffb0a0' : '#a8ecff' });
    bits.flag.put(door.x, door.y - 0.1, -0.2, { s: 0.8 + Math.sin(time * 4) * 0.15, color: '#ffffff' });
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, time, player, camila, eye, squash, act } = this;
    const [blue, red] = MOODS[act]!;
    world.blend(blue, red, this.blend);
    world.begin();
    this.scenery(time);
    this.tiles(time);
    world.flush();
    this.sparks.render();
    const at = this.spot(player.x, player.y + PLAYER.height / 2);
    camila.group.visible = this.respawn <= 0;
    camila.group.position.set(at.x, at.y, 0.1);
    camila.group.rotation.set(0, this.facing > 0 ? -0.35 : Math.PI + 0.35, this.turn * Math.PI * 2 * -this.facing);
    const fade = this.exiting > 0 ? Math.max(0, 1 - this.exiting * 1.8) : 1;
    camila.group.scale.set((1 + squash * 0.16) * fade, (1 - squash * 0.2) * fade, fade);
    camila.pose(player.world, this.stride * 1.6, !player.grounded);
    world.light(eye.x, 4, 0);
    const jolt = this.shake.offset();
    const [jx, jy] = [jolt.x * 0.01, jolt.y * 0.01];
    if (this.show) {
      world.aim(view, this.tall ? 44 : 32, [eye.x + 2.4, eye.y + 1.6, 12], [eye.x + 0.6, eye.y - 0.7, 0], true);
      return;
    }
    // En vertical hay menos ancho: la cámara se aleja y deja hueco a los botones.
    const far = this.tall ? 15.5 : 14.5;
    const drop = this.tall ? 1.7 : 0.35;
    world.aim(view, this.tall ? 46 : 34, [eye.x + jx, eye.y + 1.9 - drop + jy, far], [eye.x + jx, eye.y - drop + jy, 0], true);
    for (const rival of this.api.rivals()) {
      const spot = this.spot(rival.pos[0]!, rival.pos[1]!);
      const flat = world.project(view, spot.x, spot.y, 0);
      if (flat.ahead) rivalFace(ctx, rival, flat.x, flat.y, 15);
    }
    if (!this.source.hint || time > 7) return;
    const { hint } = this.source;
    const span = Math.min(view.width - 16, hint.length * 11 + 36);
    const y = view.top + (this.api.party ? 60 : 26);
    ctx.save();
    ctx.globalAlpha = clamp((7 - time) * 3, 0, 1);
    roundRect(ctx, view.width / 2 - span / 2, y - 19, span, 38, 19, INK);
    roundRect(ctx, view.width / 2 - span / 2 + 3, y - 16, span - 6, 32, 16, CREAM);
    text(ctx, hint, view.width / 2, y + 1, Math.min(16, (span - 26) / (hint.length * 0.64)), INK);
    ctx.restore();
  }
}
