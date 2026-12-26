import { at, BaseScene, circle, clamp, damp, roundRect, TAU, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { icon, starfish } from './icons';
import { LEVELS, UNLOCK } from './levels';
import type { BugKind, Spot, TowerKind } from './levels';
import { flagColor, moundTop, SANDS, Shore } from './models';
import { BUGS, COLS, REST, ROWS, Siege, TOWERS, towerRange } from './sim';
import type { Bug, Tower } from './sim';

const INK = '#4a2b1a';
const CREAM = '#fff6dc';
const RED = '#e8452f';
const YELLOW = '#ffcf33';
const KINDS = Object.keys(TOWERS) as TowerKind[];
const NAMES: Record<BugKind, string> = { c: 'Cangrejos', r: 'Con cinta y corriendo', e: 'Ermitaños: aguantan mucho', g: 'Gaviotas: vuelan recto', l: 'Latas: dentro van tres', p: 'Pulpos: curan a los demás', k: '¡El rey cangrejo!' };
const BAR = 104;

interface Button { id: string; x: number; y: number; r: number; run: () => void }
interface Bolt { links: readonly Spot[]; life: number }

/** Playa, mar y adornos. Los usan la partida y el menú. */
function paintShore(world: Shore, hour: number, tall: boolean, time: number, clear = false) {
  const { bits, props } = world;
  const sand = SANDS[hour]!;
  // El mar queda por donde entran los cangrejos.
  if (tall) {
    bits.sand.put(0, -0.12, 14, { sx: 60, sz: 40, color: sand.b });
    bits.sea.put(0, -0.16 + Math.sin(time * 0.8) * 0.03, -26, { sx: 90, sz: 40 });
  } else {
    bits.sand.put(14, -0.12, 0, { sx: 40, sz: 60, color: sand.b });
    bits.sea.put(-26, -0.16 + Math.sin(time * 0.8) * 0.03, 0, { sx: 40, sz: 90 });
  }
  for (let i = 0; i < 26; i++) {
    const [edge, along] = [-6.1 + Math.sin(time * 0.8 + i * 0.9) * 0.16, (i - 13) * 1.05];
    if (tall) bits.foam.put(along, -0.08, edge);
    else bits.foam.put(edge, -0.08, along, { ry: Math.PI / 2 });
  }
  for (let i = 0; i < 24; i++) {
    const [far, along] = [-8 - (i * 3.7) % 16, ((i * 7.3 + time * 0.25) % 30) - 15];
    if (tall) bits.foam.put(along, -0.1, far, { s: 0.6 });
    else bits.foam.put(far, -0.1, along, { ry: Math.PI / 2, s: 0.6 });
  }
  const spot = (x: number, z: number) => (tall ? [z, x] as const : [x, z] as const);
  for (let i = 0; i < (tall ? 26 : 16); i++) {
    // Delante de la cámara no: taparían la barra.
    const side = i % 2 && tall ? 1 : -1;
    const [x, z] = spot(-4.6 + ((i * 2.9) % 15), side * (4.9 + ((i * 1.7) % 5.5)));
    props.palm.put(x, 0, z, { ry: i * 1.9, s: 1.05 + (i % 4) * 0.12, rz: Math.sin(time * 0.9 + i) * 0.02 });
  }
  for (let i = 0; i < 5; i++) {
    const [x, z] = spot(8.4 + (i % 2) * 2.2, -5 + i * 2.7);
    props.palm.put(x, 0, z, { ry: i * 2.1, s: 1.25 });
  }
  for (let i = 0; i < 6; i++) {
    const [x, z] = spot(-3 + i * 2.3, (i % 2 ? 1 : -1) * 4.35);
    if (clear && i % 2) continue;
    if (i % 3 === 1) props.towel.put(x, 0, z, { ry: i, s: 0.6 });
    else props[i % 3 ? 'shell' : 'star'].put(x, 0.1, z, { ry: i * 2, s: 1.5 });
  }
  for (let i = 0; i < 3; i++) {
    const [x, z] = spot(-8 - i * 2.4, -4 + i * 4 + Math.sin(time * 0.3 + i));
    props.float.put(x, -0.04 + Math.sin(time * 1.4 + i) * 0.05, z, { rx: Math.sin(time + i) * 0.1, s: 1.2 });
  }
  const [bx, bz] = spot(-13, 3.5 + Math.sin(time * 0.15) * 2);
  props.boat.put(bx, Math.sin(time) * 0.08, bz, { ry: 0.6, rz: Math.sin(time * 0.9) * 0.06, s: 1.2 });
}

function paintBug(world: Shore, kind: BugKind, x: number, z: number, turn: number, time: number, { slow = 0, hurt = 0, size = 1, still = false }) {
  const { bits } = world;
  const pace = time * (kind === 'r' ? 24 : 15) * (still ? 0 : 1 - slow);
  if (kind === 'g') {
    const y = 1.5 + Math.sin(time * 3 + x) * 0.12;
    world.bugs.g.put(x, y, z, { ry: turn, s: size * (1 + hurt * 0.15) });
    for (const side of [0, Math.PI]) {
      const flap = Math.sin(time * 11) * 0.5;
      bits.wing.put(x, y + 0.03, z, { ry: turn + side, rz: flap, s: size });
    }
    return;
  }
  const s = size * (1 + hurt * 0.16);
  world.bugs[kind].put(x, Math.abs(Math.sin(pace)) * 0.05 * size, z, { ry: turn, rz: Math.sin(pace) * 0.07, s, sy: 1 - hurt * 0.15 });
  if (kind === 'p') return;
  const color = kind === 'r' ? '#b85a08' : kind === 'e' ? '#8a4a2a' : kind === 'l' ? '#ff9d1f' : kind === 'k' ? '#6a1020' : '#a82318';
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
    const [lx, lz] = [side * 0.32 * size, (i - 1) * 0.14 * size];
    bits.leg.put(x + Math.cos(turn) * lx + Math.sin(turn) * lz, 0.13 * size, z - Math.sin(turn) * lx + Math.cos(turn) * lz, { ry: turn, rz: side * (0.75 + Math.sin(pace + i * 2 + side) * 0.3), s: size, color });
  }
}

/** Defiende el castillo: seis juguetes de playa contra todo lo que sale del mar. */
export class CastilloDeArenaScene extends BaseScene {
  readonly world: Shore;
  private readonly siege: Siege;
  private readonly sparks: Sparks;
  private readonly toys: TowerKind[];
  private readonly flag: string;
  private readonly hour: number;
  private pick: { col: number; row: number } | null = null;
  private wish: TowerKind | null = null;
  private fast = false;
  private bolts: Bolt[] = [];
  private bump = 0;
  private wash = 0;
  private card = { text: '', time: 0 };
  private readonly met = new Set<string>();
  private buttons: Button[] = [];
  private frame = { key: '', far: 14 };
  private readonly counts = { tides: 0, upgraded: 0, gulls: 0, kings: 0, calls: 0 };

  constructor(api: SceneApi) {
    super(api);
    this.siege = new Siege(api.level, { shells: api.upgrade('shells'), power: api.upgrade('power'), range: api.upgrade('range'), tide: api.upgrade('tide'), lives: api.upgrade('lives') });
    this.hour = this.siege.beach.hour;
    this.world = new Shore(this.hour, api.skin);
    this.flag = flagColor(api.skin);
    this.sparks = new Sparks(this.world.scene, { max: 260 });
    this.toys = KINDS.filter((kind) => UNLOCK[kind] <= this.siege.number);
  }

  private get tall() {
    return this.api.view.height > this.api.view.width;
  }
  /** En vertical la playa se gira: el mar arriba y el castillo abajo. */
  private spot(col: number, row: number) {
    return this.tall ? { x: row - (ROWS - 1) / 2, z: col - (COLS - 1) / 2 } : { x: col - (COLS - 1) / 2, z: row - (ROWS - 1) / 2 };
  }
  /** De un ángulo en la cuadrícula a un giro del modelo. */
  private turn(aim: number) {
    return this.tall ? Math.atan2(Math.sin(aim), Math.cos(aim)) : Math.atan2(Math.cos(aim), Math.sin(aim));
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (type !== 'down') return;
    const button = this.buttons.find((item) => Math.hypot(item.x - x, item.y - y) < item.r + 7);
    if (button) {
      button.run();
      return;
    }
    if (y > this.api.view.height - BAR) return;
    const ground = this.world.floorAt(this.api.view, x, y, 0.1);
    if (!ground) return;
    const [a, b] = [Math.round(ground.x + (this.tall ? ROWS - 1 : COLS - 1) / 2), Math.round(ground.z + (this.tall ? COLS - 1 : ROWS - 1) / 2)];
    const [col, row] = this.tall ? [b, a] : [a, b];
    const same = this.pick?.col === col && this.pick.row === row;
    this.wish = null;
    this.pick = !same && this.siege.free(col, row) ? { col, row } : null;
    if (this.pick) this.api.play('tap');
  }

  protected action(action: string, down: boolean) {
    if (!down) return;
    if (action === 'tide') this.useTide();
    else if (action === 'ice') this.useIce();
    else if (action === 'call') this.call();
    else if (action === 'fast') this.fast = !this.fast;
  }

  private build(kind: TowerKind) {
    if (!this.pick) return;
    const { col, row } = this.pick;
    if (!this.siege.build(kind, col, row)) {
      this.wish = kind;
      this.bump = 1;
      this.api.play('tap', 0.5);
      return;
    }
    const { x, z } = this.spot(col, row);
    this.sparks.burst(x, 0.3, z, { count: 20, color: ['#f3c677', CREAM], speed: 3.5, size: 0.14 });
    this.api.play('boost', 1.2);
    this.pick = null;
    this.wish = null;
  }
  private upgrade(tower: Tower) {
    if (!this.siege.upgrade(tower)) {
      this.bump = 1;
      this.api.play('tap', 0.5);
      return;
    }
    this.counts.upgraded += 1;
    const { x, z } = this.spot(tower.col, tower.row);
    this.sparks.burst(x, 0.7, z, { count: 26, color: [YELLOW, '#ffffff'], speed: 4, size: 0.14, up: 5 });
    this.api.play('boost', 1.4);
    this.pick = null;
  }
  private sell(tower: Tower) {
    const { x, z } = this.spot(tower.col, tower.row);
    this.siege.sell(tower);
    this.sparks.burst(x, 0.3, z, { count: 18, color: ['#f3c677', '#e0aa58'], speed: 3, size: 0.16 });
    this.api.play('coin', 0.8);
    this.pick = null;
  }
  private useTide() {
    if (!this.siege.useTide()) return;
    this.counts.tides += 1;
    this.wash = 1;
    this.shake.add(8);
    this.api.play('win', 0.6);
  }
  private useIce() {
    if (this.siege.useIce()) this.api.play('lap', 1.5);
  }
  private call() {
    const tip = this.siege.call();
    if (tip === 0) return;
    this.counts.calls += 1;
    this.popups.add(this.api.view.width / 2, this.api.view.height * 0.4, `¡Que vengan! +${tip}`, YELLOW, 28);
    this.api.play('lap');
  }

  protected step(dt: number) {
    this.siege.step(dt);
    if (this.fast && !this.siege.over) this.siege.step(dt);
    for (const event of this.siege.events) {
      if (event.type === 'shoot') this.api.play('tap', event.kind === 'pistol' ? 1.8 : event.kind === 'bucket' ? 0.6 : 0.4);
      else if (event.type === 'zap') {
        this.bolts.push({ links: event.links!, life: 1 });
        this.api.play('coin', 1.7);
      } else if (event.type === 'splash') {
        const { x, z } = this.spot(event.x, event.y);
        const big = event.kind !== 'pistol';
        this.sparks.burst(x, 0.3, z, { count: big ? 14 : 3, color: event.kind === 'catapult' ? ['#f3c677', RED, YELLOW] : ['#5fdcf2', '#ffffff'], speed: big ? 3.6 : 1.8, size: big ? 0.13 : 0.08, life: 0.45, up: big ? 4 : 2 });
      } else if (event.type === 'dead') this.defeat(event.bug, event.pay);
      else if (event.type === 'bite') {
        const [col, row] = this.siege.home;
        const { x, z } = this.spot(col, row);
        this.sparks.burst(x, 0.8, z, { count: 24, color: ['#f3c677', this.flag], speed: 5, size: 0.17 });
        this.shake.add(12);
        this.api.play('hit');
      } else if (event.type === 'wave') this.announce(event.boss);
      else this.finish(event.type === 'won');
    }
    this.siege.events = [];
  }

  private announce(boss: boolean) {
    const kinds = [...new Set(this.siege.beach.waves[this.siege.wave - 1]!)] as BugKind[];
    const fresh = kinds.find((kind) => !this.met.has(kind));
    for (const kind of kinds) this.met.add(kind);
    this.card = { text: boss ? NAMES.k : fresh ? NAMES[fresh] : `Oleada ${this.siege.wave}`, time: 2.4 };
    this.api.play(boss ? 'hit' : 'jump', 0.6);
    if (boss) this.shake.add(10);
  }

  private defeat(bug: Bug, pay: number) {
    const { x, z } = this.spot(bug.x, bug.y);
    const high = bug.kind === 'g' ? 1.5 : 0.4;
    this.sparks.burst(x, high, z, { count: bug.kind === 'k' ? 60 : 14, color: bug.kind === 'g' ? ['#ffffff', '#e6ebf2'] : bug.kind === 'p' ? ['#e05aa8', '#ffffff'] : [RED, '#ffb01f', '#ffffff'], speed: bug.kind === 'k' ? 8 : 4, size: bug.kind === 'k' ? 0.24 : 0.14, up: 5 });
    const at2d = this.world.project(this.api.view, x, high + 0.5, z);
    this.popups.add(at2d.x, at2d.y, `+${pay}`, CREAM, bug.kind === 'k' ? 34 : 20);
    this.api.play('catch', bug.kind === 'k' ? 0.5 : 0.85 + this.rng() * 0.4);
    if (bug.kind === 'g') this.counts.gulls += 1;
    if (bug.kind !== 'k') return;
    this.counts.kings += 1;
    this.shake.add(16);
  }

  private finish(won: boolean) {
    const { siege } = this;
    const { lives, maxLives, kills, wave, towers } = siege;
    const clean = lives === maxLives;
    const stars = !won ? 0 : clean ? 3 : lives >= maxLives * 0.6 ? 2 : 1;
    this.api.play(won ? 'win' : 'hit');
    this.end(won ? '¡Castillo a salvo!' : 'Se llevaron la bandera', {
      delay: won ? 1.6 : 1.3, outcome: won ? 'won' : 'lost', stars,
      coins: Math.round(kills / 3) + (won ? 10 + siege.number * 3 + stars * 6 : 0),
      counts: { ...this.counts, kills, built: siege.built, wins: Number(won), clean: Number(won && clean), few: Number(won && siege.built <= 6), last: Number(won && siege.number === LEVELS.length) },
      detail: won ? undefined : this.advice(),
      stats: [{ label: 'Banderas', value: `${lives}/${maxLives}` }, { label: 'Bichos', value: String(kills) }, won ? { label: 'Torres', value: String(towers.length) } : { label: 'Oleada', value: `${wave}/${siege.beach.waves.length}` }],
    });
  }
  private advice() {
    const { towers, beach, wave } = this.siege;
    const seen = beach.waves.slice(0, wave).join('');
    if (seen.includes('g') && !towers.some(({ kind }) => kind === 'pistol' || kind === 'jelly')) return 'A las gaviotas solo llegan la pistola y la medusa.';
    if (!towers.some(({ kind }) => kind === 'fan') && this.toys.includes('fan')) return 'Pon un molinillo donde el camino pase dos veces: los frena a todos.';
    if (!towers.some(({ level }) => level > 1)) return 'Toca una torre para mejorarla: pega casi el doble.';
    return this.counts.tides === 0 ? 'La ola los devuelve al mar. Guárdala para cuando estén cerca.' : 'Prueba a juntar torres donde el camino dé una curva.';
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    this.bump = Math.max(0, this.bump - dt * 3);
    this.wash = Math.max(0, this.wash - dt * 0.9);
    this.card.time -= dt;
    for (const bolt of this.bolts) bolt.life -= dt * 5;
    this.bolts = this.bolts.filter(({ life }) => life > 0);
  }

  /** Para la Party: lo que se ha aguantado. */
  override live() {
    return null;
  }
  override hud() {
    const { siege } = this;
    return [
      { label: 'Conchas', value: String(siege.shells), hot: this.bump > 0 },
      { label: 'Oleada', value: `${siege.wave}/${siege.beach.waves.length}` },
      { label: 'Banderas', value: String(siege.lives), hot: siege.lives <= 3 },
    ];
  }

  /** Busca la distancia a la que cabe la playa entera entre el marcador y la barra. */
  private aim(view: View) {
    const { tall } = this;
    const [w, d] = tall ? [3.9, 6.3] : [6.4, 4];
    const key = `${view.width}x${view.height}x${view.top}`;
    const jolt = this.shake.offset();
    const set = (far: number, x = 0, y = 0) => this.world.aim(view, 34, [x, far * (tall ? 0.9 : 0.84), far * (tall ? 0.42 : 0.6) + y], [x, 0, this.push]);
    if (this.frame.key !== key) {
      this.push = 0;
      const [from, to] = [view.top + 6, view.height - BAR - 4];
      const box = () => {
        const spots = [[-w, -d], [w, -d], [-w, d], [w, d]].map(([x, z]) => this.world.project(view, x!, 0, z!));
        return { top: Math.min(...spots.map((p) => p.y)) - 14, bottom: Math.max(...spots.map((p) => p.y)), left: Math.min(...spots.map((p) => p.x)) };
      };
      let far = 8;
      for (; far < 44; far += 0.4) {
        set(far);
        const { top, bottom, left } = box();
        if (left >= 4 && bottom - top <= to - from) break;
      }
      // Y la centra en el hueco.
      for (let i = 0; i < 12; i++) {
        set(far);
        const { top, bottom } = box();
        this.push += ((top + bottom) / 2 - (from + to) / 2) / (view.height / (far * 0.62));
      }
      this.frame = { key, far };
    }
    set(this.frame.far, jolt.x * 0.015, jolt.y * 0.015);
  }
  private push = 0;

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, siege, time, tall } = this;
    const { bits } = world;
    const sand = SANDS[this.hour]!;
    this.aim(view);
    world.begin();
    paintShore(world, this.hour, tall, time);
    for (let col = 0; col < COLS; col++) for (let row = 0; row < ROWS; row++) {
      const { x, z } = this.spot(col, row);
      if (siege.road.has(`${col},${row}`)) {
        bits.road.put(x, 0, z, { color: sand.road });
        for (const k of [0, 1]) bits.print.put(x + ((col * 7 + row * 3 + k * 5) % 7) * 0.1 - 0.3, 0.01, z + ((col * 5 + row * 11 + k * 3) % 7) * 0.1 - 0.3, { color: '#9a6a34', ry: col + row });
      } else bits.tile.put(x, 0, z, { color: (col + row) % 2 ? sand.a : sand.b });
    }
    for (const [col, row] of siege.beach.rocks) {
      const { x, z } = this.spot(col, row);
      world.props.rock.put(x, 0.05, z, { ry: col * 2 + row, s: 1.05 });
    }
    this.paintCastle();
    this.paintPick();
    for (const tower of siege.towers) this.paintTower(tower);
    for (const bug of siege.bugs) this.paintOne(bug);
    for (const shot of siege.shots) {
      const { x, z } = this.spot(shot.x, shot.y);
      const t = clamp(shot.t, 0, 1);
      const lift = 0.7 * (1 - t) + 0.3 + (shot.kind === 'pistol' ? (shot.target.kind === 'g' ? t * 1.1 : 0) : Math.sin(t * Math.PI) * (shot.kind === 'catapult' ? 2 : 1));
      if (shot.kind === 'catapult') bits.ball.put(x, lift, z, { rx: time * 9 });
      else bits.drop.put(x, lift, z, { s: shot.kind === 'bucket' ? 2.2 : 1.1 });
    }
    for (const bolt of this.bolts) this.paintBolt(bolt);
    if (this.wash > 0) {
      const way = -6.5 + (1 - this.wash) * 13;
      for (let i = 0; i < 16; i++) {
        const side = (i - 7.5) * 0.6;
        for (const k of [0, 0.5]) (k ? bits.drop : bits.foam).put(tall ? side : way - k, 0.25 + k + Math.sin(i + time * 9) * 0.1, tall ? way - k : side, { s: k ? 3 : 1.3 });
      }
    }
    world.flush();
    this.sparks.render();
    world.light(0, 0, 0);
    this.panel(ctx, view);
    this.popups.render(ctx);
  }

  private paintCastle() {
    const { world, siege, time } = this;
    const { x, z } = this.spot(...siege.home);
    const [cx, cz] = this.tall ? [x, z + 0.35] : [x + 0.35, z];
    const low = siege.over === 'lost' ? 0.45 : 1;
    world.keep.position.set(cx, 0, cz);
    world.keep.rotation.y = this.tall ? 0.25 : -0.55;
    world.keep.scale.set(0.86, 0.86 * low, 0.86);
    // Una bandera por vida: se ve de un vistazo cuántas quedan.
    for (let i = 0; i < siege.lives; i++) {
      const a = (i / siege.maxLives) * TAU + 0.3;
      const [fx, fz] = [cx + Math.sin(a) * 0.92, cz + Math.cos(a) * 0.92];
      world.bits.pole.put(fx, 0.08, fz, { sy: 1.1 });
      world.bits.flag.put(fx, 0.55, fz, { ry: Math.sin(time * 5 + i) * 0.3, rx: this.tall ? -0.7 : 0, color: this.flag });
    }
    world.bits.pole.put(cx, 1.95 * low, cz, { sy: 1.3 });
    world.bits.flag.put(cx, 2.46 * low, cz, { ry: Math.sin(time * 4) * 0.3, s: 1.6, color: this.flag });
  }

  private paintPick() {
    const { pick, world, siege } = this;
    if (!pick) return;
    const { x, z } = this.spot(pick.col, pick.row);
    world.bits.spot.put(x, 0.14 + Math.sin(this.time * 6) * 0.02, z, { s: 1 + Math.sin(this.time * 6) * 0.03 });
    const tower = siege.towerAt(pick.col, pick.row);
    const range = tower ? towerRange(tower, siege.rangeBonus) : this.wish ? towerRange({ kind: this.wish, level: 1 }, siege.rangeBonus) : 0;
    if (range > 0) world.bits.ring.put(x, 0.13, z, { sx: range, sz: range });
  }

  private paintTower(tower: Tower) {
    const { world, time } = this;
    const { x, z } = this.spot(tower.col, tower.row);
    const y = moundTop(tower.level) + 0.08;
    const { kind, kick } = tower;
    const grow = 1 + kick * 0.06;
    const ry = this.turn(tower.aim);
    world.mounds[tower.level - 1]!.put(x, 0.08, z);
    const s = 1 + (tower.level - 1) * 0.12;
    if (kind === 'pistol') world.toys.pistol.put(x - Math.sin(ry) * kick * 0.1, y, z - Math.cos(ry) * kick * 0.1, { ry, rx: -kick * 0.2, s: s * 1.1 });
    else if (kind === 'bucket') world.toys.bucket.put(x, y, z, { ry, rx: kick * 0.6, s });
    else if (kind === 'fan') {
      world.toys.fan.put(x, y, z, { s });
      world.bits.vane.put(x, y + 0.62 * s, z + 0.06, { rz: time * (2 + tower.level * 2), s: s * 1.15 });
    } else if (kind === 'jelly') world.toys.jelly.put(x, y + Math.sin(time * 2.4 + tower.col) * 0.05, z, { s: s * grow, sy: 1 - kick * 0.15 });
    else if (kind === 'catapult') {
      world.toys.catapult.put(x, y, z, { ry, s });
      world.bits.arm.put(x, y + 0.38 * s, z, { ry, rx: 0.35 - kick * 1.3, s });
      if (kick < 0.1) world.bits.ball.put(x - Math.sin(ry) * 0.46 * s, y + 0.42 * s, z - Math.cos(ry) * 0.46 * s, { s: 0.7 });
    } else world.toys.parasol.put(x, y - 0.1, z, { ry: time * 0.4, s });
    if (tower.cheer > 0 && Math.sin(time * 3 + tower.col * 2 + tower.row) > 0.86) this.sparks.burst(x, y + 0.6, z, { count: 1, color: '#ff8fb5', speed: 0.6, size: 0.09, up: 2 });
  }

  private paintOne(bug: Bug) {
    const { world, siege, time } = this;
    const { x, z } = this.spot(bug.x, bug.y);
    const { size } = BUGS[bug.kind];
    const cold = siege.frozen > 0 && bug.kind !== 'k';
    paintBug(world, bug.kind, x, z, this.turn(bug.aim), time + bug.id * 0.37, { slow: bug.slow, hurt: bug.hurt, size, still: cold });
    const high = bug.kind === 'g' ? 1.5 : 0;
    if (cold) world.bits.ice.put(x, high, z, { s: size });
    if (bug.hp >= bug.max) return;
    const [wide, y] = [bug.kind === 'k' ? 1.5 : 0.72, high + (bug.kind === 'e' ? 1.35 : 0.85) * size];
    world.bits.bar.put(x - wide / 2, y, z, { sx: wide, color: INK });
    world.bits.bar.put(x - wide / 2 + 0.03, y, z + 0.02, { sx: Math.max(0.01, (wide - 0.06) * (bug.hp / bug.max)), sy: 0.6, color: bug.kind === 'k' ? '#ff9d1f' : '#7bd64f' });
  }

  private paintBolt({ links }: Bolt) {
    for (let i = 1; i < links.length; i++) {
      const [from, to] = [this.spot(...links[i - 1]!), this.spot(...links[i]!)];
      let [px, pz, py] = [from.x, from.z, i === 1 ? 1 : 0.4];
      for (let k = 1; k <= 4; k++) {
        const t = k / 4;
        const wild = k < 4 ? 0.22 : 0;
        const [x, z, y] = [from.x + (to.x - from.x) * t + (Math.random() - 0.5) * wild, from.z + (to.z - from.z) * t + (Math.random() - 0.5) * wild, (i === 1 ? 1 : 0.4) + (0.4 - (i === 1 ? 1 : 0.4)) * t + (Math.random() - 0.5) * wild];
        const flat = Math.hypot(x - px, z - pz);
        this.world.bits.zap.put(px, py, pz, { ry: Math.atan2(x - px, z - pz), rx: -Math.atan2(y - py, flat), sz: Math.hypot(flat, y - py) });
        [px, pz, py] = [x, z, y];
      }
    }
  }

  /** La barra de abajo: qué construir en la casilla elegida o, sin casilla, los poderes. */
  private panel(ctx: CanvasRenderingContext2D, { width, height }: View) {
    const { siege, pick } = this;
    this.buttons = [];
    if (this.over) return;
    const y = height - BAR / 2 - 4;
    const wide = Math.min(width - 16, 620);
    roundRect(ctx, width / 2 - wide / 2, height - BAR, wide, BAR - 8, 22, 'rgba(74,43,26,.92)');
    const tower = pick && siege.towerAt(pick.col, pick.row);
    if (tower) this.towerPanel(ctx, tower, width, y, wide);
    else if (pick) this.shopPanel(ctx, width, y, wide);
    else this.powerPanel(ctx, width, y, wide);
    if (siege.towers.length === 0 && !pick && siege.wave === 0) this.note(ctx, width, height - BAR - 26, 'Toca la arena para poner una torre');
    if (this.card.time > 0) {
      const slide = clamp(Math.min(this.card.time, 2.4 - this.card.time) * 5, 0, 1);
      ctx.globalAlpha = slide;
      this.note(ctx, width, height * 0.3 - (1 - slide) * 20, this.card.text, 24);
      ctx.globalAlpha = 1;
    }
  }
  private note(ctx: CanvasRenderingContext2D, width: number, y: number, label: string, size = 18) {
    const fit = Math.min(size, (width - 50) / (label.length * 0.62));
    const w = label.length * fit * 0.66 + 36;
    roundRect(ctx, width / 2 - w / 2, y - fit * 1.05, w, fit * 2.1, fit, INK);
    text(ctx, label, width / 2, y + 1, fit, CREAM);
  }
  private button(ctx: CanvasRenderingContext2D, id: string, x: number, y: number, r: number, { fill = CREAM, dim = false, run }: { fill?: string; dim?: boolean; run: () => void }, inside: () => void) {
    this.buttons.push({ id, x, y, r, run });
    ctx.globalAlpha = dim ? 0.55 : 1;
    circle(ctx, x, y, r, fill);
    inside();
    ctx.globalAlpha = 1;
  }
  private price(ctx: CanvasRenderingContext2D, x: number, y: number, label: string, poor: boolean) {
    const w = 16 + label.length * 10;
    roundRect(ctx, x - w / 2, y - 11, w, 22, 11, poor ? '#8a7a68' : RED);
    text(ctx, label, x, y + 1, 16, '#ffffff');
  }

  private shopPanel(ctx: CanvasRenderingContext2D, width: number, y: number, wide: number) {
    const gap = Math.min(92, (wide - 16) / this.toys.length);
    const r = Math.min(30, gap / 2 - 4);
    const { wish } = this;
    this.toys.forEach((kind, i) => {
      const { cost } = TOWERS[kind];
      const poor = this.siege.shells < cost;
      const x = width / 2 + (i - (this.toys.length - 1) / 2) * gap;
      // Primer toque: qué hace y hasta dónde llega. Segundo: se construye.
      this.button(ctx, kind, x, y - 8, r, { fill: wish === kind ? YELLOW : CREAM, dim: poor, run: () => {
        if (this.wish === kind) this.build(kind);
        else {
          this.wish = kind;
          this.api.play('tap', 1.2);
        }
      } }, () => icon(ctx, kind, x, y - 9, r * 0.72));
      this.price(ctx, x, y + r + 0, String(cost), poor);
    });
    if (wish) this.note(ctx, width, this.api.view.height - BAR - 24, `${TOWERS[wish].name}: ${TOWERS[wish].hint}. ${this.siege.shells < TOWERS[wish].cost ? 'Faltan conchas' : 'Toca otra vez'}`, 17);
  }

  private towerPanel(ctx: CanvasRenderingContext2D, tower: Tower, width: number, y: number, wide: number) {
    const left = width / 2 - wide / 2;
    icon(ctx, tower.kind, left + 42, y, 26);
    text(ctx, TOWERS[tower.kind].name, left + 80, y - 12, 20, CREAM, 'left');
    for (let i = 0; i < 3; i++) starfish(ctx, left + 90 + i * 24, y + 16, 10, i < tower.level ? YELLOW : '#7a5a44');
    const right = left + wide;
    this.button(ctx, 'sell', right - 46, y - 8, 28, { fill: '#d8cdb8', run: () => this.sell(tower) }, () => text(ctx, '×', right - 46, y - 6, 34, INK));
    this.price(ctx, right - 46, y + 28, `+${this.siege.refund(tower)}`, true);
    if (tower.level >= 3) return;
    const cost = this.siege.upgradeCost(tower);
    const poor = this.siege.shells < cost;
    this.button(ctx, 'upgrade', right - 122, y - 8, 30, { fill: YELLOW, dim: poor, run: () => this.upgrade(tower) }, () => at(ctx, right - 122, y - 9, () => {
      ctx.beginPath();
      ctx.moveTo(0, -17);
      for (const [px, py] of [[16, 0], [6, 0], [6, 15], [-6, 15], [-6, 0], [-16, 0]] as const) ctx.lineTo(px, py);
      ctx.fillStyle = INK;
      ctx.fill();
    }));
    this.price(ctx, right - 122, y + 28, String(cost), poor);
  }

  private powerPanel(ctx: CanvasRenderingContext2D, width: number, y: number, wide: number) {
    const { siege } = this;
    const gap = Math.min(110, wide / 4);
    const x = (i: number) => width / 2 + (i - 1.5) * gap;
    for (const [i, id, left, full, label, run] of [[0, 'tide', siege.tide, siege.tideTime, 'Ola', () => this.useTide()], [1, 'ice', siege.ice, siege.iceTime, 'Helado', () => this.useIce()]] as const) {
      this.button(ctx, id, x(i), y - 9, 30, { dim: left > 0, run }, () => icon(ctx, id, x(i), y - 9, 22));
      if (left > 0) {
        ctx.beginPath();
        ctx.moveTo(x(i), y - 9);
        ctx.arc(x(i), y - 9, 30, -Math.PI / 2, -Math.PI / 2 + TAU * (left / full));
        ctx.closePath();
        ctx.fillStyle = 'rgba(74,43,26,.6)';
        ctx.fill();
      }
      text(ctx, label, x(i), y + 33, 14, CREAM);
    }
    this.button(ctx, 'fast', x(2), y - 9, 30, { fill: this.fast ? YELLOW : CREAM, run: () => {
      this.fast = !this.fast;
      this.api.play('tap', this.fast ? 1.5 : 1);
    } }, () => arrows(ctx, x(2) - 3, y - 9, 2));
    text(ctx, this.fast ? 'Rápido' : 'Normal', x(2), y + 33, 14, CREAM);
    const ready = siege.waiting && siege.wave < siege.beach.waves.length && siege.rest > 0;
    const beat = ready ? Math.sin(this.time * 5) * 2 : 0;
    this.button(ctx, 'call', x(3), y - 9, 30 + beat, { fill: ready ? RED : CREAM, dim: !ready, run: () => this.call() }, () => arrows(ctx, x(3) + 2, y - 9, 1, ready ? '#ffffff' : INK));
    if (ready) {
      ctx.beginPath();
      ctx.arc(x(3), y - 9, 34, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(1 - siege.rest / (siege.wave ? REST : REST + 4), 0, 1));
      ctx.strokeStyle = YELLOW;
      ctx.lineWidth = 5;
      ctx.stroke();
    }
    text(ctx, ready ? 'Empezar ya' : 'Oleada', x(3), y + 33, 14, CREAM);
  }
}

function arrows(ctx: CanvasRenderingContext2D, x: number, y: number, count: number, color = INK) {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const left = x - 9 + (i - (count - 1) / 2) * 15;
    ctx.beginPath();
    ctx.moveTo(left, y - 13);
    ctx.lineTo(left + 18, y);
    ctx.lineTo(left, y + 13);
    ctx.fill();
  }
}

/** Detrás del menú: el castillo elegido, con visita. */
export class CastilloShowcase extends BaseScene {
  readonly world: Shore;
  private readonly flag: string;
  private shift = 0;

  constructor(api: SceneApi) {
    super(api);
    this.world = new Shore(0, api.skin);
    this.flag = flagColor(api.skin);
  }

  protected step(dt: number) {
    this.shift = damp(this.shift, 1, 2, dt);
  }

  protected draw(_: CanvasRenderingContext2D, view: View) {
    const { world, time } = this;
    world.begin();
    paintShore(world, 0, false, time, true);
    world.keep.position.set(0, 0, 0);
    world.keep.rotation.y = -0.35;
    world.keep.scale.setScalar(1);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.2;
      world.bits.pole.put(Math.sin(a) * 1.1, 0.08, Math.cos(a) * 1.1, { sy: 1.1 });
      world.bits.flag.put(Math.sin(a) * 1.1, 0.55, Math.cos(a) * 1.1, { ry: Math.sin(time * 5 + i) * 0.3, color: this.flag });
    }
    world.bits.pole.put(0, 2.25, -0.12, { sy: 1.3 });
    world.bits.flag.put(0, 2.82, -0.12, { ry: Math.sin(time * 4) * 0.3, s: 1.6, color: this.flag });
    (['c', 'r', 'e', 'c', 'p'] as const).forEach((kind, i) => {
      const a = i * 1.25 + time * 0.22;
      paintBug(world, kind, Math.sin(a) * 2.1, Math.cos(a) * 2.1, a + Math.PI / 2, time + i, { size: BUGS[kind].size });
    });
    for (const [kind, x, z] of [['pistol', -1.75, 2.1], ['jelly', 1.5, 2.3]] as const) {
      world.mounds[1]!.put(x, 0.08, z);
      world.toys[kind].put(x, 0.54, z, { ry: 0.5, s: 1.1 });
    }
    world.flush();
    world.light(0, 0, 0);
    if (view.width > view.height) world.aim(view, 34, [-1.4, 3, 7.6], [-1.9, 1, 0]);
    else world.aim(view, 34, [0, 2.6, 8.2], [0, -0.75, 0]);
  }
}
