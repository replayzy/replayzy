import { at, BaseScene, between, clamp, circle, damp, rivalFace, roundRect, TAU, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { GIFTS, STARTER, TOP, WEAPONS } from './arsenal';
import type { Choice, Gift, WeaponId } from './arsenal';
import { drawIcon } from './icons';
import { Kid } from './models';
import type { FoeKind } from './models';
import { Village } from './village';

const INK = '#1a0f1f';
const PAPER = '#fff0d6';
const ORANGE = '#ff8a1e';
/** Dura la noche, en segundos. */
const NIGHT = 300;
const SLOTS = 5;
const FAR = 15;
const CROWD = 260;

interface FoeInfo { hp: number; speed: number; r: number; hit: number; xp: number; points: number }
const FOES: Record<FoeKind, FoeInfo> = {
  pumpkin: { hp: 7, speed: 1.7, r: 0.5, hit: 1, xp: 1, points: 1 },
  bat: { hp: 5, speed: 3, r: 0.4, hit: 1, xp: 1, points: 1 },
  spider: { hp: 4, speed: 2.5, r: 0.4, hit: 1, xp: 1, points: 1 },
  skeleton: { hp: 16, speed: 2.1, r: 0.45, hit: 1, xp: 2, points: 2 },
  mummy: { hp: 48, speed: 1.35, r: 0.6, hit: 1, xp: 4, points: 4 },
  witch: { hp: 24, speed: 1.8, r: 0.5, hit: 1, xp: 4, points: 4 },
  phantom: { hp: 30, speed: 2.6, r: 0.5, hit: 1, xp: 3, points: 3 },
  king: { hp: 420, speed: 1.7, r: 1.5, hit: 2, xp: 0, points: 60 },
  hag: { hp: 950, speed: 1.9, r: 1.2, hit: 2, xp: 0, points: 120 },
  count: { hp: 2100, speed: 2.2, r: 1.3, hit: 2, xp: 0, points: 250 },
};
const BOSSES = [
  { kind: 'king', at: 80, name: 'El Rey Calabaza' }, { kind: 'hag', at: 170, name: 'La Gran Bruja' }, { kind: 'count', at: 262, name: 'El Conde' },
] as const;
/** Quién sale y desde cuándo, con su peso. */
const CAST: [FoeKind, number, number][] = [['pumpkin', 0, 5], ['bat', 22, 3], ['spider', 45, 3], ['skeleton', 70, 4], ['mummy', 100, 2], ['witch', 130, 1], ['phantom', 155, 3]];

interface Foe { kind: FoeKind; x: number; y: number; hp: number; full: number; hurt: number; phase: number; broom: number; clock: number; dash: number; dx: number; dy: number; slow: number; dead: boolean }
interface Shot { x: number; y: number; vx: number; vy: number; life: number; dmg: number; pierce: number; seen: Set<Foe> }
interface Boomerang { x: number; y: number; vx: number; vy: number; age: number; seen: Set<Foe>; back: boolean }
interface Loot { x: number; y: number; kind: 'gem' | 'coin' | 'chest' | 'heart'; value: number; pull: boolean }
interface Puddle { x: number; y: number; r: number; life: number }
interface Friend { x: number; y: number; rest: number; target: Foe | null }
interface Orb { x: number; y: number; vx: number; vy: number; life: number }

/** Aguanta hasta el amanecer: tú te mueves y las armas trabajan solas. */
export class NocheDeCalabazasScene extends BaseScene {
  readonly world = new Village();
  private readonly kid: Kid;
  private readonly sparks: Sparks;
  private x = 0;
  private y = 0;
  private face = 0;
  private run = 0;
  private moving = false;
  private full: number;
  private hp: number;
  private safe = 0;
  private revive: boolean;
  private clock = 0;
  private wave = 0;
  private boss = 0;
  private xp = 0;
  private level = 1;
  private kills = 0;
  private coins = 0;
  private foes: Foe[] = [];
  private shots: Shot[] = [];
  private bats: Boomerang[] = [];
  private loot: Loot[] = [];
  private puddles: Puddle[] = [];
  private friends: Friend[] = [];
  private orbs: Orb[] = [];
  private rays: { x: number; y: number; life: number }[] = [];
  private rings: { x: number; y: number; r: number; life: number; color: string }[] = [];
  private readonly weapons = new Map<WeaponId, { level: number; evolved: boolean; wait: number }>();
  private readonly gifts: Record<Gift, number> = { haste: 0, boots: 0, heart: 0, sour: 0, magnet: 0, armor: 0, luck: 0 };
  private readonly beaten = { king: 0, hag: 0, count: 0 };
  private choices: Choice[] = [];
  private pick = 0;
  private stick: { x: number; y: number; dx: number; dy: number } | null = null;
  private tick = 0;

  constructor(api: SceneApi) {
    super(api);
    this.kid = new Kid(api.skin);
    this.sparks = new Sparks(this.world.scene, { max: 300 });
    this.world.scene.add(this.kid.group);
    this.full = this.hp = 5 + api.upgrade('heart');
    this.revive = api.upgrade('revive') > 0;
    this.weapons.set(STARTER[api.skin] ?? 'candy', { level: 1, evolved: false, wait: 0.3 });
    for (let i = 0; i < 5; i++) this.spawn('pumpkin');
  }

  // Controles

  private card(i: number) {
    const { width, height, top } = this.api.view;
    const wide = width > 640;
    const count = this.choices.length;
    const w = wide ? 210 : Math.min(400, width - 28);
    const h = wide ? 236 : 104;
    return wide ? { x: width / 2 + (i - (count - 1) / 2) * (w + 14) - w / 2, y: height / 2 - h / 2 + 30, w, h, wide } : { x: width / 2 - w / 2, y: top + (height - top) / 2 - 150 + i * (h + 10), w, h, wide };
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (this.choices.length > 0) {
      this.stick = null;
      if (type !== 'down') return;
      const i = this.choices.findIndex((_, n) => {
        const { x: cx, y: cy, w, h } = this.card(n);
        return x > cx && x < cx + w && y > cy && y < cy + h;
      });
      if (i >= 0) this.choose(i);
      return;
    }
    if (type === 'down') this.stick = { x, y, dx: 0, dy: 0 };
    else if (type === 'move' && this.stick) {
      this.stick.dx = x - this.stick.x;
      this.stick.dy = y - this.stick.y;
      // El centro sigue al dedo si se aleja mucho.
      const d = Math.hypot(this.stick.dx, this.stick.dy);
      if (d > 60) {
        this.stick.x += (this.stick.dx / d) * (d - 60);
        this.stick.y += (this.stick.dy / d) * (d - 60);
      }
    } else if (type !== 'move') this.stick = null;
  }

  protected action(action: string, down: boolean) {
    const count = this.choices.length;
    if (!down || count === 0) return;
    if (action === 'left' || action === 'up') this.pick = (this.pick + count - 1) % count;
    else if (action === 'right' || action === 'down') this.pick = (this.pick + 1) % count;
    else this.choose(this.pick);
  }

  // Subir de nivel

  private get need() {
    return Math.ceil((3 + this.level * 2.3 + this.level ** 2 * 0.27) * 0.94 ** this.api.upgrade('wisdom'));
  }

  private offers(): Choice[] {
    const pool: Choice[] = [];
    const ready: Choice[] = [];
    for (const id of Object.keys(WEAPONS) as WeaponId[]) {
      const own = this.weapons.get(id);
      if (own && own.level >= TOP) {
        if (!own.evolved && this.gifts[WEAPONS[id].pair] > 0) ready.push({ kind: 'evolve', id });
      } else if (own || this.weapons.size < SLOTS) pool.push({ kind: 'weapon', id }, ...(own ? [{ kind: 'weapon', id } as const] : []));
    }
    const held = Object.values(this.gifts).filter(Boolean).length;
    for (const id of Object.keys(GIFTS) as Gift[]) if (this.gifts[id] ? this.gifts[id] < GIFTS[id].max : held < SLOTS) pool.push({ kind: 'gift', id });
    const chosen = ready.slice(0, 1);
    while (chosen.length < 3 && pool.length > 0) {
      const next = pool.splice(Math.floor(this.rng() * pool.length), 1)[0]!;
      if (!chosen.some((item) => item.kind === next.kind && 'id' in item && 'id' in next && item.id === next.id)) chosen.push(next);
    }
    return chosen.length > 0 ? chosen : [{ kind: 'coins' }];
  }

  private choose(i: number) {
    const choice = this.choices[i];
    if (!choice) return;
    this.apply(choice);
    this.choices = [];
    this.safe = Math.max(this.safe, 0.9);
    this.rings.push({ x: this.x, y: this.y, r: 6, life: 0.5, color: '#fff0a0' });
    this.api.play('coin', 1.2);
  }

  private apply(choice: Choice) {
    if (choice.kind === 'coins') this.coins += 15;
    else if (choice.kind === 'gift') {
      this.gifts[choice.id] += 1;
      if (choice.id === 'heart') {
        this.full += 1;
        this.hp = Math.min(this.full, this.hp + 2);
      }
    } else if (choice.kind === 'evolve') {
      this.weapons.get(choice.id)!.evolved = true;
      this.friends = choice.id === 'ghost' ? [] : this.friends;
      this.say(`¡${WEAPONS[choice.id].evolved}!`, WEAPONS[choice.id].color, 38);
      this.api.play('win');
    } else {
      const own = this.weapons.get(choice.id);
      if (own) own.level += 1;
      else this.weapons.set(choice.id, { level: 1, evolved: false, wait: 0.2 });
    }
  }

  private openChest() {
    const gifts = this.rng() < 0.25 + this.gifts.luck * 0.08 ? 3 : 1;
    const names: string[] = [];
    for (let i = 0; i < gifts; i++) {
      const choice = this.offers()[0]!;
      this.apply(choice);
      names.push(choice.kind === 'coins' ? '+15 monedas' : choice.kind === 'gift' ? GIFTS[choice.id].name : choice.kind === 'evolve' ? WEAPONS[choice.id].evolved : WEAPONS[choice.id].name);
    }
    this.coins += 20;
    this.api.play('win');
    names.forEach((name, i) => this.popups.add(this.api.view.width / 2, this.api.view.height * 0.3 + i * 40, name, '#ffe86b', 32));
    this.sparks.burst(this.x, 1, this.y, { count: 40, color: ['#ffd23f', '#ff5ca8', '#6fd8ff', '#ffffff'], speed: 7, size: 0.25, life: 1, up: 6 });
  }

  // Enemigos

  private spawn(kind: FoeKind, x?: number, y?: number) {
    const angle = this.rng() * TAU;
    const grow = 1 + this.clock / 95 + (this.clock / 190) ** 2;
    const boss = kind === 'king' || kind === 'hag' || kind === 'count';
    const hp = FOES[kind].hp * (boss ? 1 : grow);
    this.foes.push({
      kind, x: x ?? this.x + Math.cos(angle) * FAR, y: y ?? this.y + Math.sin(angle) * FAR, hp, full: hp, hurt: 0, phase: this.rng() * 6, broom: 0, clock: between(this.rng, 1.5, 3.5), dash: 0, dx: 0, dy: 0, slow: 0, dead: false,
    });
  }

  private spawnWaves(dt: number) {
    this.wave -= dt;
    const next = BOSSES[this.boss];
    if (next && this.clock >= next.at) {
      this.boss += 1;
      this.spawn(next.kind);
      this.say(`¡${next.name}!`, '#ff6b6b', 40);
      this.shake.add(14);
      this.api.play('lose', 0.6);
    }
    if (this.wave > 0 || this.foes.length > CROWD) return;
    const busy = this.foes.some(({ kind }) => FOES[kind].points >= 60);
    this.wave = clamp(1.05 - this.clock / 270, 0.13, 1.05) * (busy ? 1.7 : 1);
    const cast = CAST.filter(([, from]) => this.clock >= from);
    let roll = this.rng() * cast.reduce((sum, [, , weight]) => sum + weight, 0);
    const kind = cast.find(([, , weight]) => (roll -= weight) <= 0)?.[0] ?? 'pumpkin';
    if (kind !== 'spider') this.spawn(kind);
    else {
      const angle = this.rng() * TAU;
      for (let i = 0; i < 4; i++) this.spawn('spider', this.x + Math.cos(angle) * FAR + between(this.rng, -1.5, 1.5), this.y + Math.sin(angle) * FAR + between(this.rng, -1.5, 1.5));
    }
    // Cada cierto tiempo, un corro entero alrededor.
    this.tick += 1;
    if (this.clock > 60 && this.tick % 90 === 0) for (let i = 0; i < 22; i++) this.spawn('pumpkin', this.x + Math.cos((i / 22) * TAU) * 12, this.y + Math.sin((i / 22) * TAU) * 12);
  }

  private moveFoes(dt: number) {
    const cells = new Map<number, Foe[]>();
    const key = (x: number, y: number) => Math.floor(x) * 4096 + Math.floor(y);
    for (const foe of this.foes) {
      const cell = key(foe.x, foe.y);
      const list = cells.get(cell);
      if (list) list.push(foe);
      else cells.set(cell, [foe]);
    }
    for (const foe of this.foes) {
      const info = FOES[foe.kind];
      const [dx, dy] = [this.x - foe.x, this.y - foe.y];
      const gap = Math.hypot(dx, dy) || 0.01;
      foe.hurt = Math.max(0, foe.hurt - dt);
      foe.broom -= dt;
      foe.slow -= dt;
      let [mx, my, speed] = [dx / gap, dy / gap, info.speed * (foe.slow > 0 ? 0.45 : 1) * (1 + this.clock / 900)];
      if (foe.kind === 'bat') {
        const wave = Math.sin(this.clock * 5 + foe.phase) * 0.8;
        [mx, my] = [mx - my * wave, my + mx * wave];
      }
      if (foe.kind === 'witch') {
        if (gap < 6) speed *= -0.6;
        foe.clock -= dt;
        if (foe.clock <= 0 && gap < 11) {
          foe.clock = 3.2;
          this.orbs.push({ x: foe.x, y: foe.y, vx: mx * 4.2, vy: my * 4.2, life: 4 });
        }
      }
      if (info.points >= 60) speed = this.lead(foe, gap, mx, my, speed, dt);
      if (foe.dash > 0) {
        foe.x += foe.dx * dt;
        foe.y += foe.dy * dt;
      } else {
        foe.x += mx * speed * dt;
        foe.y += my * speed * dt;
      }
      // Se apartan entre ellos.
      for (const other of cells.get(key(foe.x, foe.y)) ?? []) {
        if (other === foe) continue;
        const [ox, oy] = [foe.x - other.x, foe.y - other.y];
        const near = Math.hypot(ox, oy) || 0.01;
        if (near < 0.8) {
          foe.x += (ox / near) * dt * 1.6;
          foe.y += (oy / near) * dt * 1.6;
        }
      }
      if (gap > FAR + 6) {
        const angle = Math.atan2(dy, dx) + between(this.rng, -0.6, 0.6);
        foe.x = this.x + Math.cos(angle) * FAR;
        foe.y = this.y + Math.sin(angle) * FAR;
      }
      if (gap < info.r + 0.35) this.hurt(info.hit);
    }
  }

  /** Lo que hace cada jefe. Devuelve la velocidad con la que se acerca. */
  private lead(foe: Foe, gap: number, mx: number, my: number, speed: number, dt: number) {
    foe.clock -= dt;
    foe.dash -= dt;
    if (foe.kind === 'king') {
      // Avisa parándose y embiste.
      if (foe.clock < 0.7 && foe.clock > 0) return 0;
      if (foe.clock <= 0) {
        foe.clock = 4.2;
        foe.dash = 0.75;
        [foe.dx, foe.dy] = [mx * 12, my * 12];
        this.shake.add(8);
        this.api.play('boost', 0.5);
      }
    } else if (foe.clock <= 0) {
      const hag = foe.kind === 'hag';
      foe.clock = hag ? 2.7 : 2.1;
      const count = hag ? 12 : 9;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * TAU + foe.phase;
        this.orbs.push({ x: foe.x, y: foe.y, vx: Math.cos(angle) * 4, vy: Math.sin(angle) * 4, life: 4 });
      }
      foe.phase += 0.35;
      if (this.rng() < 0.5) for (let i = 0; i < 4; i++) this.spawn(hag ? 'spider' : 'bat', foe.x + between(this.rng, -1, 1), foe.y + between(this.rng, -1, 1));
      if (!hag && this.rng() < 0.4) {
        const angle = this.rng() * TAU;
        this.sparks.burst(foe.x, 1.5, foe.y, { count: 20, color: ['#c2183c', '#1f1730'], speed: 5, size: 0.4 });
        foe.x = this.x + Math.cos(angle) * 6;
        foe.y = this.y + Math.sin(angle) * 6;
      }
    }
    return foe.kind === 'hag' && gap < 4 ? 0 : speed;
  }

  private strike(foe: Foe, damage: number, push = 0.12) {
    if (foe.dead) return;
    const dealt = damage * (1 + this.gifts.sour * 0.14) * (1 + this.api.upgrade('power') * 0.08);
    foe.hp -= dealt;
    foe.hurt = 0.12;
    if (push > 0 && FOES[foe.kind].points < 60) {
      const gap = Math.hypot(foe.x - this.x, foe.y - this.y) || 1;
      foe.x += ((foe.x - this.x) / gap) * push;
      foe.y += ((foe.y - this.y) / gap) * push;
    }
    if (foe.hp <= 0) this.kill(foe);
  }

  private kill(foe: Foe) {
    foe.dead = true;
    const { points, xp } = FOES[foe.kind];
    this.kills += 1;
    this.score += points;
    this.sparks.burst(foe.x, 0.8, foe.y, { count: points >= 60 ? 50 : 5, color: foe.kind === 'pumpkin' || foe.kind === 'king' ? ['#ff8a1e', '#ffe86b'] : ['#b7a0e8', '#ffffff'], speed: points >= 60 ? 9 : 3.6, size: points >= 60 ? 0.45 : 0.2, life: 0.55 });
    if (points >= 60) {
      this.beaten[foe.kind as keyof typeof this.beaten] += 1;
      this.loot.push({ x: foe.x, y: foe.y, kind: 'chest', value: 0, pull: false });
      for (let i = 0; i < 14; i++) this.loot.push({ x: foe.x + between(this.rng, -2, 2), y: foe.y + between(this.rng, -2, 2), kind: 'coin', value: 1, pull: false });
      this.shake.add(20);
      this.api.play('win', 0.8);
      return;
    }
    this.api.play('tap', 0.7 + this.rng() * 0.3);
    const gems = this.loot.filter(({ kind }) => kind === 'gem');
    if (gems.length > 330) gems[Math.floor(this.rng() * gems.length)]!.value += xp;
    else this.loot.push({ x: foe.x, y: foe.y, kind: 'gem', value: xp, pull: false });
    const luck = this.rng();
    if (luck < 0.045 * (1 + this.gifts.luck * 0.3)) this.loot.push({ x: foe.x + 0.4, y: foe.y, kind: 'coin', value: 1, pull: false });
    else if (luck > 0.9945 - this.gifts.luck * 0.001) this.loot.push({ x: foe.x + 0.4, y: foe.y, kind: 'heart', value: 1, pull: false });
  }

  private hurt(hit: number) {
    if (this.safe > 0 || this.over) return;
    this.hp -= hit;
    this.safe = 0.9 + this.gifts.armor * 0.18;
    this.shake.add(12);
    this.api.play('hit');
    this.sparks.burst(this.x, 1, this.y, { count: 12, color: ['#ff4d6b', '#ffffff'], speed: 5, size: 0.22 });
    if (this.hp > 0) return;
    if (this.revive) {
      this.revive = false;
      this.hp = Math.ceil(this.full / 2);
      this.safe = 3;
      this.say('¡Arriba otra vez!', '#8dff9a', 36);
      for (const foe of this.foes) if (Math.hypot(foe.x - this.x, foe.y - this.y) < 7) this.strike(foe, 60, 2);
      this.rings.push({ x: this.x, y: this.y, r: 8, life: 0.7, color: '#8dff9a' });
      return;
    }
    this.api.play('lose');
    this.finish('Te han quitado los caramelos', false);
  }

  private finish(title: string, dawn: boolean) {
    const seconds = Math.floor(this.clock);
    const evolved = [...this.weapons.values()].filter((weapon) => weapon.evolved).length;
    if (dawn) this.score += 300;
    this.end(title, {
      delay: dawn ? 2.6 : 1.2, outcome: 'finished', score: this.score, coins: this.coins + Math.floor(this.kills / 12) + (dawn ? 100 : 0),
      counts: { kills: this.kills, level: this.level, seconds, weapons: this.weapons.size, evolved, dawns: Number(dawn), ...this.beaten },
      stats: [{ label: 'Tiempo', value: `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` }, { label: 'Vencidos', value: String(this.kills) }, { label: 'Nivel', value: String(this.level) }],
    });
  }

  // Armas

  private nearest(x: number, y: number, reach: number, skip?: Set<Foe>) {
    let best: Foe | null = null;
    let least = reach;
    for (const foe of this.foes) {
      const gap = Math.hypot(foe.x - x, foe.y - y) - FOES[foe.kind].r;
      if (gap < least && !foe.dead && !skip?.has(foe)) [best, least] = [foe, gap];
    }
    return best;
  }

  private around(x: number, y: number, r: number, act: (foe: Foe) => void) {
    for (const foe of this.foes) if (!foe.dead && Math.hypot(foe.x - x, foe.y - y) < r + FOES[foe.kind].r) act(foe);
  }

  private fight(dt: number) {
    const cool = 0.91 ** this.gifts.haste;
    for (const [id, weapon] of this.weapons) {
      const { level, evolved } = weapon;
      const by = <T,>(...steps: readonly [T, T, T, T, T, T]) => steps[evolved ? 5 : level - 1]!;
      weapon.wait -= dt;
      if (id === 'broom') {
        for (const { x, y } of this.broomSpots()) this.around(x, y, by(0.7, 0.7, 0.95, 0.95, 0.95, 1), (foe) => {
          if (foe.broom > 0) return;
          foe.broom = 0.35;
          this.strike(foe, by(5, 5, 7, 7, 8, 14), 0.45);
        });
        continue;
      }
      if (id === 'ghost') {
        this.haunt(dt, by(1, 2, 2, 3, 3, 6), by(6, 6, 11, 11, 11, 18), by(5, 5, 5, 5, 7, 9));
        continue;
      }
      if (weapon.wait > 0) continue;
      if (id === 'candy') {
        const target = this.nearest(this.x, this.y, 10);
        if (!target) continue;
        weapon.wait = by(0.72, 0.72, 0.68, 0.68, 0.62, 0.15) * cool;
        const aim = Math.atan2(target.y - this.y, target.x - this.x);
        const count = by(1, 2, 2, 3, 3, 1);
        for (let i = 0; i < count; i++) {
          const angle = aim + (i - (count - 1) / 2) * 0.17 + (evolved ? between(this.rng, -0.2, 0.2) : 0);
          this.shots.push({ x: this.x, y: this.y, vx: Math.cos(angle) * 12, vy: Math.sin(angle) * 12, life: 1.1, dmg: by(8, 8, 11, 11, 12, 13), pierce: by(0, 0, 0, 0, 1, 4), seen: new Set() });
        }
        this.api.play('tap', 1.5);
      } else if (id === 'lantern') {
        weapon.wait = 0.35 * cool;
        this.around(this.x, this.y, by(1.8, 2.2, 2.2, 2.7, 2.7, 4), (foe) => this.strike(foe, by(2, 2, 3.4, 3.4, 5, 8), 0.05));
        if (evolved) this.hp = Math.min(this.full, this.hp + 0.012);
      } else if (id === 'bolt') {
        weapon.wait = 1.45 * cool;
        const near = this.foes.filter((foe) => Math.hypot(foe.x - this.x, foe.y - this.y) < 9);
        for (let i = 0; i < by(1, 2, 2, 3, 3, 6) && near.length > 0; i++) {
          const foe = near.splice(Math.floor(this.rng() * near.length), 1)[0]!;
          this.rays.push({ x: foe.x, y: foe.y, life: 0.25 });
          this.around(foe.x, foe.y, evolved ? 1.9 : 0.7, (other) => this.strike(other, by(14, 14, 24, 24, 36, 44)));
        }
        if (this.rays.length > 0) this.api.play('hit', 1.8);
      } else if (id === 'bat') {
        weapon.wait = 1.7 * cool;
        const count = by(1, 2, 2, 3, 3, 3);
        const target = this.nearest(this.x, this.y, 12);
        const aim = target ? Math.atan2(target.y - this.y, target.x - this.x) : this.face;
        for (let i = 0; i < count; i++) {
          const angle = aim + (i * TAU) / count;
          this.bats.push({ x: this.x, y: this.y, vx: Math.cos(angle) * 11, vy: Math.sin(angle) * 11, age: 0, seen: new Set(), back: false });
        }
      } else {
        weapon.wait = 0.75 * cool;
        this.puddles.push({ x: this.x, y: this.y, r: by(1, 1.35, 1.35, 1.35, 1.7, 2.6), life: by(3, 3, 3, 4.6, 4.6, 5) });
      }
    }
    this.moveShots(dt);
  }

  private broomSpots() {
    const own = this.weapons.get('broom');
    if (!own) return [];
    const count = own.evolved ? 6 : [1, 2, 2, 3, 3][own.level - 1]!;
    const speed = own.evolved ? 4.6 : own.level === TOP ? 4.4 : 3.1;
    return Array.from({ length: count }, (_, i) => {
      const outer = own.evolved && i % 2 === 1;
      const angle = (i / count) * TAU + this.clock * speed * (outer ? -0.8 : 1);
      const r = outer ? 3.5 : 2.1;
      return { x: this.x + Math.cos(angle) * r, y: this.y + Math.sin(angle) * r, angle: angle + (outer ? -1.57 : 1.57) };
    });
  }

  private haunt(dt: number, count: number, damage: number, speed: number) {
    while (this.friends.length < count) this.friends.push({ x: this.x, y: this.y, rest: this.friends.length * 0.2, target: null });
    const busy = new Set(this.friends.map(({ target }) => target).filter((foe): foe is Foe => foe !== null));
    this.friends.forEach((friend, i) => {
      friend.rest -= dt;
      if (friend.target?.dead) friend.target = null;
      if (!friend.target && friend.rest <= 0) friend.target = this.nearest(this.x, this.y, 9, busy);
      const home = { x: this.x + Math.cos(this.clock * 1.6 + (i / count) * TAU) * 1.5, y: this.y + Math.sin(this.clock * 1.6 + (i / count) * TAU) * 1.5 };
      const goal = friend.target ?? home;
      const [dx, dy] = [goal.x - friend.x, goal.y - friend.y];
      const gap = Math.hypot(dx, dy) || 0.01;
      const move = Math.min(gap, (friend.target ? speed : 6) * dt);
      friend.x += (dx / gap) * move;
      friend.y += (dy / gap) * move;
      if (friend.target && gap < FOES[friend.target.kind].r + 0.3) {
        this.strike(friend.target, damage, 0.4);
        friend.target = null;
        friend.rest = 0.35;
      }
    });
  }

  private moveShots(dt: number) {
    for (const shot of this.shots) {
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
      shot.life -= dt;
      this.around(shot.x, shot.y, 0.25, (foe) => {
        if (shot.life <= 0 || shot.seen.has(foe)) return;
        shot.seen.add(foe);
        this.strike(foe, shot.dmg, 0.3);
        shot.pierce -= 1;
        if (shot.pierce < 0) shot.life = 0;
      });
    }
    this.shots = this.shots.filter(({ life }) => life > 0);

    const bat = this.weapons.get('bat');
    const [reach, damage] = bat?.evolved ? [1.2, 20] : [(bat?.level ?? 1) >= 3 ? 0.75 : 0.5, (bat?.level ?? 1) >= TOP ? 14 : 9];
    for (const item of this.bats) {
      item.age += dt;
      if (item.age > 0.65) {
        if (!item.back) {
          item.back = true;
          item.seen.clear();
        }
        const [dx, dy] = [this.x - item.x, this.y - item.y];
        const gap = Math.hypot(dx, dy) || 0.01;
        [item.vx, item.vy] = [(dx / gap) * 12, (dy / gap) * 12];
        if (gap < 0.6) item.age = 99;
      }
      item.x += item.vx * dt;
      item.y += item.vy * dt;
      this.around(item.x, item.y, reach, (foe) => {
        if (item.seen.has(foe)) return;
        item.seen.add(foe);
        this.strike(foe, damage, 0.2);
      });
      if (bat?.evolved) for (const loot of this.loot) if (loot.kind === 'gem' && Math.hypot(loot.x - item.x, loot.y - item.y) < 1.4) loot.pull = true;
    }
    this.bats = this.bats.filter(({ age }) => age < 6);

    const slime = this.weapons.get('slime');
    const burn = slime?.evolved ? 26 : (slime?.level ?? 1) >= 3 ? 15 : 8;
    for (const puddle of this.puddles) {
      puddle.life -= dt;
      this.around(puddle.x, puddle.y, puddle.r - 0.2, (foe) => {
        this.strike(foe, burn * dt, 0);
        if (slime?.evolved) foe.slow = 0.3;
      });
    }
    this.puddles = this.puddles.filter(({ life }) => life > 0);

    for (const orb of this.orbs) {
      orb.x += orb.vx * dt;
      orb.y += orb.vy * dt;
      orb.life -= dt;
      if (Math.hypot(orb.x - this.x, orb.y - this.y) < 0.5) {
        orb.life = 0;
        this.hurt(1);
      }
    }
    this.orbs = this.orbs.filter(({ life }) => life > 0);
  }

  private collect(dt: number) {
    const reach = 1.5 + this.gifts.magnet * 0.7 + this.api.upgrade('magnet') * 0.35;
    for (const item of this.loot) {
      const [dx, dy] = [this.x - item.x, this.y - item.y];
      const gap = Math.hypot(dx, dy) || 0.01;
      if (gap < reach && item.kind !== 'chest') item.pull = true;
      if (item.pull) {
        item.x += (dx / gap) * Math.min(gap, 13 * dt);
        item.y += (dy / gap) * Math.min(gap, 13 * dt);
      }
      if (gap > (item.kind === 'chest' ? 1 : 0.45)) continue;
      if (item.kind === 'gem') {
        this.xp += item.value;
        this.api.play('catch', 1.1 + (this.xp / this.need) * 0.6);
      } else if (item.kind === 'coin') {
        this.coins += item.value;
        this.api.play('coin');
      } else if (item.kind === 'heart') {
        this.hp = Math.min(this.full, this.hp + 1);
        this.api.play('lap', 1.3);
      } else this.openChest();
      item.value = -1;
    }
    this.loot = this.loot.filter((item) => item.value >= 0 && Math.hypot(item.x - this.x, item.y - this.y) < 60);
    if (this.xp >= this.need) {
      this.xp -= this.need;
      this.level += 1;
      this.choices = this.offers();
      this.pick = 0;
      this.stick = null;
      this.api.play('lap');
    }
  }

  protected step(dt: number) {
    if (this.choices.length > 0) return;
    this.clock += dt;
    this.safe = Math.max(0, this.safe - dt);
    let [mx, my] = [Number(this.api.isHeld('right')) - Number(this.api.isHeld('left')), Number(this.api.isHeld('down')) - Number(this.api.isHeld('up'))];
    if (this.stick && Math.hypot(this.stick.dx, this.stick.dy) > 9) [mx, my] = [this.stick.dx, this.stick.dy];
    const size = Math.hypot(mx, my);
    this.moving = size > 0;
    if (this.moving) {
      const speed = 4.3 * (1 + this.gifts.boots * 0.08) * (1 + this.api.upgrade('boots') * 0.04);
      this.x += (mx / size) * speed * dt;
      this.y += (my / size) * speed * dt;
      const turn = Math.atan2(mx, my) - this.face;
      this.face += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 14);
      this.run += dt * speed * 2.6;
      const wall = Village.solid(this.x, this.y, 0.35);
      if (wall) ({ x: this.x, y: this.y } = wall);
    }
    this.spawnWaves(dt);
    this.moveFoes(dt);
    this.fight(dt);
    this.foes = this.foes.filter((foe) => !foe.dead);
    this.collect(dt);
    if (this.clock >= NIGHT && !this.over) {
      for (const foe of this.foes) this.sparks.burst(foe.x, 0.8, foe.y, { count: 4, color: ['#ffe86b', '#ffffff'], speed: 4, size: 0.25, life: 1 });
      this.foes = [];
      this.orbs = [];
      this.api.play('win');
      this.finish('¡Amanece!', true);
    }
  }

  private say(message: string, color: string, size: number) {
    this.popups.add(this.api.view.width / 2, this.api.view.height * 0.3, message, color, size);
  }

  override update(dt: number) {
    super.update(dt);
    if (this.choices.length > 0) return;
    this.sparks.update(dt);
    for (const list of [this.rays, this.rings]) for (const item of list) item.life -= dt;
    this.rays = this.rays.filter(({ life }) => life > 0);
    this.rings = this.rings.filter(({ life }) => life > 0);
    this.shown = damp(this.shown, this.xp / this.need, 10, dt);
  }
  private shown = 0;

  ghost() {
    return [Math.round(this.x * 10) / 10, Math.round(this.y * 10) / 10];
  }

  override hud() {
    const left = Math.max(0, Math.ceil(NIGHT - this.clock));
    return [
      { label: 'Puntos', value: String(this.score), hot: this.api.best !== null && this.score > this.api.best },
      { label: 'Amanece en', value: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`, hot: left < 20 },
      ...(this.api.party ? [] : [{ label: 'Monedas', value: String(this.coins) }]),
    ];
  }

  // Dibujo

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, x, y, clock } = this;
    const { bits, foes } = world;
    world.ground(x, y, (clock - NIGHT + 22) / 22);
    world.begin();
    for (const foe of this.foes) {
      if (Math.abs(foe.x - x) > 17 || Math.abs(foe.y - y) > 17) continue;
      const beat = clock * (foe.kind === 'bat' ? 16 : foe.kind === 'spider' ? 14 : 8) + foe.phase;
      const warn = foe.kind === 'king' && foe.clock < 0.7 && foe.clock > 0;
      const floats = foe.kind === 'bat' || foe.kind === 'phantom' || foe.kind === 'witch';
      foes[foe.kind].put(foe.x + (warn ? Math.sin(clock * 60) * 0.1 : 0), floats ? 0.15 + Math.sin(beat * 0.6) * 0.18 : Math.abs(Math.sin(beat)) * 0.12, foe.y, {
        ry: Math.atan2(x - foe.x, y - foe.y), rz: floats ? 0 : Math.sin(beat) * 0.1,
        sx: foe.kind === 'bat' ? 0.72 + Math.abs(Math.sin(beat)) * 0.45 : 1, s: foe.hurt > 0 ? 1.12 : 1, color: foe.hurt > 0 ? '#ffffff' : foe.slow > 0 ? '#b5ff8a' : '#e2dcf2',
      });
    }
    for (const item of this.loot) {
      if (Math.abs(item.x - x) > 17 || Math.abs(item.y - y) > 17) continue;
      const bob = 0.35 + Math.sin(clock * 4 + item.x * 3) * 0.08;
      if (item.kind === 'chest') bits.chest.put(item.x, 0, item.y, { s: 1.2 + Math.sin(clock * 6) * 0.05, ry: 0.4 });
      else if (item.kind === 'gem') bits.gem.put(item.x, bob, item.y, { ry: clock * 2 + item.x, s: item.value > 6 ? 1.6 : item.value > 1 ? 1.25 : 1, color: item.value > 6 ? '#ffd23f' : item.value > 2 ? '#ff5ca8' : item.value > 1 ? '#8ee04a' : '#5fd0ff' });
      else bits[item.kind].put(item.x, bob + 0.1, item.y, { ry: clock * 3 });
    }
    for (const { x: sx, y: sy, vx, vy } of this.shots) bits.candy.put(sx, 0.85, sy, { ry: -Math.atan2(vy, vx), rx: clock * 14 });
    const broom = this.weapons.get('broom');
    for (const spot of this.broomSpots()) bits.broom.put(spot.x, 0.75, spot.y, { ry: -spot.angle, s: (broom?.level ?? 1) >= 3 ? 1.3 : 1 });
    const evolved = (id: WeaponId) => this.weapons.get(id)?.evolved === true;
    for (const item of this.bats) bits.bat.put(item.x, 0.8, item.y, { ry: clock * 22, s: evolved('bat') ? 2.1 : (this.weapons.get('bat')?.level ?? 1) >= 3 ? 1.35 : 1 });
    for (const friend of this.friends) bits.ghost.put(friend.x, 1 + Math.sin(clock * 5 + friend.x) * 0.1, friend.y, { ry: friend.target ? Math.atan2(friend.target.x - friend.x, friend.target.y - friend.y) : 0 });
    for (const orb of this.orbs) bits.orb.put(orb.x, 0.8, orb.y, { s: 1 + Math.sin(clock * 20) * 0.15, color: '#ff4dd2' });
    for (const puddle of this.puddles) bits.puddle.put(puddle.x, 0.03, puddle.y, { s: puddle.r * Math.min(1, puddle.life * 2), sy: 1 });
    const lantern = this.weapons.get('lantern');
    if (lantern) bits.aura.put(x, 0.05, y, { s: (lantern.evolved ? 4 : [1.8, 2.2, 2.2, 2.7, 2.7][lantern.level - 1]!) + Math.sin(clock * 5) * 0.07, sy: 1, color: '#ffd23f' });
    for (const ray of this.rays) {
      bits.ray.put(ray.x, 0, ray.y, { sy: 14, s: 1, sx: ray.life * 5, sz: ray.life * 5, rz: 0.06, color: '#c9f2ff' });
      bits.ring.put(ray.x, 0.06, ray.y, { s: 1.5 - ray.life * 3, sy: 1, color: '#c9f2ff' });
    }
    for (const ring of this.rings) bits.ring.put(ring.x, 0.08, ring.y, { s: ring.r * (1 - ring.life), sy: 1, color: ring.color });
    world.flush();
    this.sparks.render();
    this.kid.group.visible = this.over || this.safe <= 0 || Math.sin(this.time * 34) > -0.2;
    this.kid.group.position.set(x, 0, y);
    this.kid.group.rotation.set(this.over && this.hp <= 0 ? -1.4 : 0, this.face, 0);
    this.kid.pose(this.run, this.moving && !this.over, this.time);

    const jolt = this.shake.offset();
    world.light(x, 0, y - 1);
    world.aim(view, 47, [x + jolt.x * 0.02, 11.6, y + 10.2 + jolt.y * 0.02], [x, 0, y - 0.9]);
    for (const rival of this.api.rivals()) {
      const spot = world.project(view, rival.pos[0] ?? 0, 1, rival.pos[1] ?? 0);
      if (spot.ahead) rivalFace(ctx, rival, spot.x, spot.y, 15);
    }
    this.overlay(ctx, view);
  }

  private overlay(ctx: CanvasRenderingContext2D, view: View) {
    const { width, height, top } = view;
    const feet = this.world.project(view, this.x, 2.3, this.y);
    // Corazones sobre la cabeza y experiencia abajo del todo.
    const size = Math.min(16, 150 / this.full);
    for (let i = 0; i < this.full; i++) circle(ctx, feet.x + (i - (this.full - 1) / 2) * size, feet.y - 8, size * 0.42, i < Math.ceil(this.hp) ? '#ff4d6b' : 'rgba(26,15,31,.65)');
    roundRect(ctx, 0, height - 20, width, 20, 0, 'rgba(26,15,31,.8)');
    ctx.fillStyle = '#5fd0ff';
    ctx.fillRect(0, height - 17, width * clamp(this.shown, 0, 1), 14);
    text(ctx, `Nivel ${this.level}`, width / 2, height - 9, 13, '#ffffff');
    // Lo que se lleva encima.
    let left = 14;
    for (const [id, weapon] of this.weapons) {
      this.badge(ctx, left, height - 66, id, WEAPONS[id].color, weapon.evolved ? '★' : String(weapon.level), weapon.evolved);
      left += 42;
    }
    left = 14;
    for (const id of Object.keys(GIFTS) as Gift[]) if (this.gifts[id] > 0) {
      this.badge(ctx, left, height - 104, id, GIFTS[id].color, String(this.gifts[id]), false, 0.8);
      left += 34;
    }
    const boss = this.foes.find(({ kind }) => FOES[kind].points >= 60);
    if (boss) {
      const name = BOSSES.find(({ kind }) => kind === boss.kind)!.name;
      const w = Math.min(420, width - 60);
      roundRect(ctx, width / 2 - w / 2, top + 34, w, 18, 9, 'rgba(26,15,31,.85)');
      roundRect(ctx, width / 2 - w / 2 + 3, top + 37, Math.max(12, (w - 6) * (boss.hp / boss.full)), 12, 6, '#ff4d6b');
      text(ctx, name, width / 2, top + 20, 18, PAPER);
    }
    this.popups.render(ctx);
    if (this.stick) {
      circle(ctx, this.stick.x, this.stick.y, 58, 'rgba(255,240,214,.14)');
      circle(ctx, this.stick.x + this.stick.dx * 0.8, this.stick.y + this.stick.dy * 0.8, 25, 'rgba(255,240,214,.55)');
    }
    if (this.choices.length > 0) this.cards(ctx, view);
  }

  private badge(ctx: CanvasRenderingContext2D, x: number, y: number, id: WeaponId | Gift, color: string, mark: string, star: boolean, scale = 1) {
    roundRect(ctx, x, y, 38 * scale, 38 * scale, 9 * scale, star ? ORANGE : 'rgba(26,15,31,.82)');
    at(ctx, x + 19 * scale, y + 18 * scale, () => drawIcon(ctx, id, color), 0, 0.46 * scale, 0.46 * scale);
    circle(ctx, x + 34 * scale, y + 34 * scale, 8 * scale, PAPER);
    text(ctx, mark, x + 34 * scale, y + 34.5 * scale, 11 * scale, INK);
  }

  private cards(ctx: CanvasRenderingContext2D, { width, height }: View) {
    ctx.fillStyle = 'rgba(20,10,30,.72)';
    ctx.fillRect(0, 0, width, height);
    const first = this.card(0);
    text(ctx, `¡Nivel ${this.level}!`, width / 2, first.y - 44, 40, ORANGE);
    this.choices.forEach((choice, i) => {
      const { x, y, w, h, wide } = this.card(i);
      const chosen = i === this.pick;
      const evolve = choice.kind === 'evolve';
      const info = choice.kind === 'coins' ? { name: 'Hucha', color: '#ffb52e', body: '15 monedas de chocolate', note: '' }
        : choice.kind === 'gift' ? { name: GIFTS[choice.id].name, color: GIFTS[choice.id].color, body: GIFTS[choice.id].text, note: this.gifts[choice.id] ? `Nivel ${this.gifts[choice.id] + 1}` : 'Nuevo don' }
        : evolve ? { name: WEAPONS[choice.id].evolved, color: WEAPONS[choice.id].color, body: WEAPONS[choice.id].about, note: '¡Transformación!' }
        : { name: WEAPONS[choice.id].name, color: WEAPONS[choice.id].color, body: WEAPONS[choice.id].steps[this.weapons.get(choice.id)?.level ?? 0]!, note: this.weapons.has(choice.id) ? `Nivel ${this.weapons.get(choice.id)!.level + 1}` : 'Arma nueva' };
      roundRect(ctx, x - 5, y - 5, w + 10, h + 10, 22, chosen ? '#ffffff' : evolve ? ORANGE : INK);
      roundRect(ctx, x, y, w, h, 18, evolve ? '#6b2f7a' : '#4a2f69');
      const [ix, iy] = wide ? [x + w / 2, y + 62] : [x + 52, y + h / 2];
      circle(ctx, ix, iy, wide ? 44 : 38, 'rgba(255,240,214,.16)');
      at(ctx, ix, iy, () => drawIcon(ctx, choice.kind === 'coins' ? 'coins' : choice.id, info.color), 0, wide ? 1.15 : 1, wide ? 1.15 : 1);
      if (wide) {
        text(ctx, info.name, x + w / 2, y + 128, fit(info.name, 20), PAPER);
        text(ctx, info.note, x + w / 2, y + 151, 14, ORANGE);
        wrap(info.body, 21).forEach((row, n) => plain(ctx, row, x + w / 2, y + 178 + n * 20, 16, 'center'));
      } else {
        text(ctx, info.name, x + 102, y + 25, fit(info.name, 19), PAPER, 'left');
        text(ctx, info.note, x + 102, y + 45, 12, ORANGE, 'left');
        wrap(info.body, 34).forEach((row, n) => plain(ctx, row, x + 102, y + 67 + n * 18, 15, 'left'));
      }
    });
  }
}

const fit = (name: string, size: number) => (name.length > 14 ? size * (14 / name.length) : size);

/** Texto corrido: con la letra de cartel no se leería. */
function plain(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, size: number, align: CanvasTextAlign) {
  ctx.font = `600 ${size}px Figtree, system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PAPER;
  ctx.fillText(value, x, y);
}

function wrap(value: string, max: number): string[] {
  const rows = [''];
  for (const word of value.split(' ')) {
    const row = rows.at(-1)!;
    if (row && row.length + word.length + 1 > max) rows.push(word);
    else rows[rows.length - 1] = row ? `${row} ${word}` : word;
  }
  return rows;
}

/** Detrás del menú: el disfraz elegido, en la plaza, con visita. */
export class KidShowcase extends BaseScene {
  readonly world = new Village();
  private readonly kid: Kid;

  constructor(api: SceneApi) {
    super(api);
    this.kid = new Kid(api.skin);
    this.world.scene.add(this.kid.group);
  }

  protected step() {}

  protected draw(_: CanvasRenderingContext2D, view: View) {
    const { world, time } = this;
    world.ground(0, 0, 0);
    world.begin();
    const crowd: [FoeKind, number, number][] = [['pumpkin', -2.2, -2.4], ['bat', 1.9, -1.8], ['mummy', 3.4, -4], ['phantom', -3.8, -4.5], ['pumpkin', 0.6, -4.4], ['skeleton', -0.9, -5.8], ['witch', 5, -5.6], ['king', 1.6, -9]];
    crowd.forEach(([kind, x, y], i) => world.foes[kind].put(x, Math.abs(Math.sin(time * 3 + i)) * 0.14, y, { ry: -x * 0.12, rz: Math.sin(time * 3 + i) * 0.06 }));
    world.flush();
    this.kid.group.rotation.y = 0.2 + Math.sin(time * 0.6) * 0.45;
    this.kid.pose(0, false, time);
    world.light(0, 0, -2);
    if (view.width > view.height) world.aim(view, 40, [-0.7, 1.9, 4.9], [-1.25, 1.15, 0]);
    else world.aim(view, 40, [0, 2.1, 4.6], [0, 0.1, 0]);
  }
}
