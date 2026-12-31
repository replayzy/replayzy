import { Vector3 } from 'three';
import { angleDelta, BaseScene, clamp, damp, rivalFace } from '@/game-kit';
import type { HudItem, PointerInput, SceneApi, View } from '@/game-kit';
import { label, meter, Notes } from '@/game-kit/studio';
import { FOES, PAINTS } from './bag';
import { Battle, forward } from './battle';
import type { BattleEvent, Dir, Flyer, Foe } from './battle';
import { floorAt, landOf } from './land';
import { LEVELS } from './levels';
import type { FoeKind, Speaker } from './levels';
import { rewind } from './score';
import { effects, mix } from './sound';
import type { Jet } from './view/jets';
import { SkyWorld } from './view/world';

const INK = '#f4f1e8';
const AMBER = '#f2a33a';
const RED = '#ff5240';
const TYPE = { family: "'Barlow Condensed'", weight: 600 };
const BOLD = { family: "'Barlow Condensed'", weight: 700 };
const STENCIL = { family: "'Saira Stencil One'", weight: 400 };
const VOICES: Record<Speaker, readonly [name: string, color: string]> = { faro: ['Faro', AMBER], tramontana: ['Tramontana', '#9fd0e6'], grajo: ['Grajo', RED] };
const NAMES: Record<FoeKind, string> = { dron: 'Dron', grajo: 'Grajo', as: 'As', buitre: 'Buitre', radar: 'Radar', aa: 'Cañón', sam: 'Lanzadera', barco: 'Barco' };
const at3 = ({ x, y, z }: Dir) => [x, y, z] as const;
const UP = new Vector3(0, 1, 0);

const place = (jet: Jet, { x, y, z, yaw, pitch, roll }: Flyer, spin = 0) => {
  jet.group.position.set(x, y, z);
  jet.group.rotation.set(pitch, yaw, roll + spin, 'YXZ');
  jet.group.updateMatrixWorld();
};

/** Vuela, fija, dispara y esquiva: una misión de Cierzo Dos. */
export class CotaCeroScene extends BaseScene {
  readonly world: SkyWorld;
  private readonly battle: Battle;
  private readonly notes = new Notes();
  private readonly paint;
  private readonly kind: string;
  private stick: { x: number; y: number } | null = null;
  private grip: { x: number; y: number; id: number | undefined } | null = null;
  /** Con botones en pantalla: los instrumentos se apartan de ellos. */
  private readonly thumbs = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  private touch = false;
  private trigger = false;
  private wander = 0;
  private lastMouse: { x: number; y: number } | null = null;
  private readonly cam = { yaw: 0, pitch: 0, roll: 0, fov: 60, back: 0 };
  private radio: { who: Speaker; text: string; time: number; life: number } | null = null;
  private hurt = 0;
  private flash = 0;
  private card = 4.2;
  private ticks = 0;
  private readonly slots = new Map<string, number>();
  private wreck: { at: Vector3; eye: Vector3 } | null = null;

  constructor(api: SceneApi) {
    super(api);
    rewind();
    mix.fight = 0.3;
    const mission = LEVELS.find(({ id }) => id === api.level) ?? LEVELS[0]!;
    this.kind = api.skin in PAINTS ? api.skin : 'vencejo';
    this.paint = PAINTS[this.kind]!;
    this.battle = new Battle(this.rng, mission, { engine: api.upgrade('engine'), wings: api.upgrade('wings'), gun: api.upgrade('gun'), missiles: api.upgrade('missiles'), armor: api.upgrade('armor') });
    this.world = new SkyWorld(this.battle.land, mission.weather);
    if (api.reducedMotion) this.world.blur = 0;
    this.cam.yaw = this.battle.me.yaw;
  }

  protected pointer({ type, x, y, touch, id }: PointerInput) {
    const { view } = this.api;
    this.touch = touch;
    if (touch) {
      // Palanca donde caiga el dedo.
      if (type === 'down' && !this.grip) this.grip = { x, y, id };
      else if (this.grip && id === this.grip.id) {
        if (type === 'move') {
          const reach = Math.min(view.width, view.height) * 0.17;
          this.stick = { x: clamp((x - this.grip.x) / reach, -1, 1), y: clamp((this.grip.y - y) / reach, -1, 1) };
        } else if (type !== 'down') this.grip = this.stick = null;
      }
      return;
    }
    if (type === 'down') this.trigger = true;
    if (type === 'up' || type === 'cancel') this.trigger = false;
    if (this.lastMouse) this.wander += Math.hypot(x - this.lastMouse.x, y - this.lastMouse.y);
    this.lastMouse = { x, y };
    if (this.wander < 45 && !this.trigger) return;
    const ease = (v: number) => Math.sign(v) * Math.max(0, Math.abs(v) - 0.06) ** 1.25;
    this.stick = { x: clamp(ease((x - view.width / 2) / (view.width * 0.32)), -1, 1), y: clamp(ease((view.height * 0.46 - y) / (view.height * 0.36)), -1, 1) };
  }
  protected action(action: string, down: boolean) {
    if (!down) return;
    if (action === 'missile') this.battle.launch();
    if (action === 'flare') this.battle.dodge();
  }

  protected step(dt: number) {
    const { battle, api } = this;
    const { input } = battle;
    const kx = Number(api.isHeld('right')) - Number(api.isHeld('left'));
    const ky = Number(api.isHeld('up')) - Number(api.isHeld('down'));
    if ((kx || ky) && !this.touch) {
      this.stick = null;
      this.wander = 0;
    }
    input.x = kx || (this.stick?.x ?? 0);
    input.y = ky || (this.stick?.y ?? 0);
    input.boost = api.isHeld('boost');
    input.brake = api.isHeld('brake');
    // Con el dedo, el cañón dispara solo cuando hay alguien delante.
    const { target, me } = battle;
    const lined = this.touch && target !== null && this.aimOff(target) < 0.09 && Math.hypot(target.x - me.x, target.y - me.y, target.z - me.z) < 1150;
    input.fire = api.isHeld('fire') || this.trigger || lined;
    battle.step(dt);
    for (const event of battle.events.splice(0)) this.react(event);
  }
  private aimOff(foe: Foe) {
    const { me } = this.battle;
    const f = forward(me);
    const lead = this.battle.leadOf(foe);
    const [x, y, z] = [lead.x - me.x, lead.y - me.y, lead.z - me.z];
    return Math.acos(clamp((f.x * x + f.y * y + f.z * z) / (Math.hypot(x, y, z) || 1), -1, 1));
  }
  private near(at: Dir) {
    const { x, y, z } = this.world.camera.position;
    return clamp(1 - Math.hypot(at.x - x, at.y - y, at.z - z) / 2600, 0, 1);
  }

  private explode(at: Dir, scale: number, drift: Dir = { x: 0, y: 0, z: 0 }) {
    const { sparks } = this.world;
    const d = [drift.x, drift.y, drift.z] as const;
    sparks.burst({ kind: 'flash', count: 2, at: at3(at), drift: d, size: [13 * scale, 34 * scale], life: 0.28, color: '#ffb870', glow: 13 });
    sparks.burst({ kind: 'fire', count: Math.round(16 * scale), at: at3(at), drift: d, speed: 27 * scale, drag: 2.2, size: [2.6 * scale, 11 * scale], life: 1.5, color: '#2b2724', glow: 2.6, spread: 5 * scale });
    sparks.burst({ kind: 'smoke', count: Math.round(13 * scale), at: at3(at), drift: [d[0] * 0.7, d[1] * 0.7 + 3, d[2] * 0.7], speed: 17 * scale, drag: 1.4, size: [4 * scale, 21 * scale], life: 4.6, color: '#35322f', spread: 8 * scale });
    sparks.burst({ kind: 'spark', count: Math.round(34 * scale), at: at3(at), drift: d, speed: 125 * scale ** 0.5, drag: 0.9, size: [0.5, 0.2], life: 1.3, color: '#ffa64d', glow: 9 });
    for (let i = 0; i < 5 * scale; i++) {
      // Restos que caen dejando humo.
      const a = Math.random() * 6.28;
      const way = [Math.cos(a) * 46, 18 + Math.random() * 26, Math.sin(a) * 46] as const;
      for (let k = 0; k < 9; k++) sparks.burst({ kind: k < 4 ? 'fire' : 'smoke', count: 1, at: at3(at), drift: [d[0] + way[0] * (0.25 + k * 0.1), d[1] + way[1] * (0.25 + k * 0.1), d[2] + way[2] * (0.25 + k * 0.1)], drag: 0.8, size: [0.9, 3.6], life: 2.1, color: '#3a3633', glow: 2 });
    }
  }

  private say(who: Speaker, text: string, life = 4.6) {
    this.radio = { who, text, time: 0, life };
    effects.radio();
  }
  private react(event: BattleEvent) {
    const { battle, world } = this;
    const { sparks } = world;
    switch (event.type) {
      case 'say':
        this.say(...event.line);
        break;
      case 'wave':
        this.notes.say('Llegan más', AMBER, 2);
        break;
      case 'fire':
        effects.shot();
        this.shake.add(0.35);
        break;
      case 'launch': {
        effects.missile();
        if (!event.mine) this.notes.say('Misil: suelta bengalas', RED, 1.8);
        break;
      }
      case 'empty':
        this.api.play('tap', 0.5);
        if (battle.me.missiles < 1) this.notes.say('Recargando misiles', INK, 0.9);
        else if (battle.lock < 1) this.notes.say('Aún no lo tienes fijado', INK, 0.9);
        break;
      case 'locked':
        effects.tick(1.4);
        break;
      case 'flare': {
        effects.flare();
        const { me } = battle;
        const f = forward(me);
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2;
          const out = 16 + (i % 3) * 9;
          const [cy, sy] = [Math.cos(me.yaw), Math.sin(me.yaw)];
          // Salen en abanico y se van quedando atrás.
          const way = [f.x * me.speed * 0.93 + cy * Math.cos(a) * out, f.y * me.speed * 0.93 + Math.sin(a) * out + 8, f.z * me.speed * 0.93 - sy * Math.cos(a) * out] as const;
          sparks.burst({ kind: 'flash', count: 3, at: at3(me), drift: way, drag: 0.3, size: [0.8, 0.45], life: 2, color: '#ffc98a', glow: 14 });
          sparks.burst({ kind: 'steam', count: 7, at: at3(me), drift: [way[0] * 0.97, way[1] * 0.97, way[2] * 0.97], speed: 7, drag: 0.5, size: [0.4, 3.4], life: 2.4, color: '#e6e2da' });
        }
        break;
      }
      case 'dodged':
        this.notes.say('Esquivado', AMBER, 1.2);
        break;
      case 'hit': {
        const f = event.foe.air ? forward(event.foe) : { x: 0, y: 0, z: 0 };
        const { speed } = event.foe;
        sparks.burst({ kind: 'spark', count: event.big ? 18 : 5, at: at3(event.at), drift: [f.x * speed, f.y * speed, f.z * speed], speed: 60, drag: 1.5, size: [0.4, 0.2], life: 0.5, color: '#ffc070', glow: 8 });
        sparks.burst({ kind: event.big ? 'fire' : 'smoke', count: event.big ? 8 : 1, at: at3(event.at), drift: [f.x * speed * 0.8, 2, f.z * speed * 0.8], speed: 8, size: [1, event.big ? 9 : 3], life: event.big ? 1 : 0.7, color: '#6a6561', glow: 2 });
        effects.hit();
        if (event.big) effects.boom(this.near(event.at) * 0.6);
        break;
      }
      case 'down': {
        const { foe, by } = event;
        const big = foe.kind === 'barco' ? 3.4 : foe.kind === 'buitre' ? 2.3 : foe.kind === 'radar' ? 1.8 : 1.15;
        const f = foe.air ? forward(foe) : { x: 0, y: 0, z: 0 };
        this.explode({ x: foe.x, y: foe.y + (foe.air ? 0 : 7), z: foe.z }, big, { x: f.x * foe.speed * 0.45, y: 0, z: f.z * foe.speed * 0.45 });
        if (!foe.air) sparks.burst({ kind: 'smoke', count: 34, at: [foe.x, foe.y + 6, foe.z], drift: [7, 15, 3], speed: 6, drag: 0.35, size: [8, 44], life: 11, color: '#262422', spread: 14 });
        effects.boom(Math.max(0.25, this.near(foe)));
        this.shake.add(3 + this.near(foe) * 9);
        this.flash = Math.max(this.flash, this.near(foe) * 0.35);
        const slot = this.slots.get(foe.id);
        if (slot !== undefined) {
          world.tails.clear(slot);
          world.tails.clear(slot + 1);
          this.slots.delete(foe.id);
        }
        if (by === 'friend') this.notes.say('Tramontana ha derribado uno', '#9fd0e6', 1.8);
        else this.notes.say(foe.air ? `${NAMES[foe.kind]} derribado` : `${NAMES[foe.kind]} destruido`, AMBER, 1.8);
        if (battle.left) effects.tick(1.8);
        break;
      }
      case 'hurt':
        this.hurt = Math.min(1, this.hurt + (event.big ? 0.8 : 0.28));
        this.shake.add(event.big ? 15 : 3);
        effects.hit();
        if (event.big) {
          effects.boom(0.8);
          sparks.burst({ kind: 'fire', count: 9, at: at3(event.at), drift: at3(this.velocity(0.8)), speed: 16, size: [1.4, 9], life: 0.9, color: '#3a3633', glow: 2.4 });
        }
        break;
      case 'scrape':
        sparks.burst({ kind: 'spark', count: 46, at: [battle.me.x, battle.me.y - 2, battle.me.z], drift: at3(this.velocity(0.7)), speed: 34, size: [0.4, 0.2], life: 0.8, color: '#ffb861', glow: 9 });
        sparks.burst({ kind: 'smoke', count: 12, at: at3(battle.me), drift: at3(this.velocity(0.3)), speed: 12, size: [2, 14], life: 2.6, color: '#8a7d6c' });
        break;
      case 'splash':
        if (event.water) sparks.burst({ kind: 'steam', count: 3, at: at3(event.at), drift: [0, 17, 0], speed: 4, drag: 1.7, size: [1, 5.5], life: 0.9, color: '#f0f4f5' });
        else {
          sparks.burst({ kind: 'smoke', count: 2, at: at3(event.at), drift: [0, 9, 0], speed: 5, size: [1, 7], life: 1.4, color: '#9a8c78' });
          sparks.burst({ kind: 'spark', count: 3, at: at3(event.at), speed: 28, size: [0.3, 0.1], life: 0.3, color: '#ffc27a', glow: 6 });
        }
        break;
      case 'end':
        this.finish(event.how);
    }
  }
  private velocity(k: number): Dir {
    const { me } = this.battle;
    const f = forward(me);
    return { x: f.x * me.speed * k, y: f.y * me.speed * k, z: f.z * me.speed * k };
  }

  private finish(how: 'won' | 'shot' | 'crash' | 'leak') {
    const { battle } = this;
    const { me, counts, stars, mission, time } = battle;
    const won = how === 'won';
    if (how === 'shot' || how === 'crash') {
      this.explode(me, 1.7, how === 'shot' ? this.velocity(0.5) : undefined);
      effects.boom(1);
      this.shake.add(22);
      this.flash = 0.6;
      this.wreck = { at: new Vector3(me.x, me.y, me.z), eye: this.world.camera.position.clone() };
    }
    const clock = `${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, '0')}`;
    const target = `${Math.floor(mission.par / 60)}:${String(mission.par % 60).padStart(2, '0')}`;
    this.end(won ? 'Misión cumplida' : how === 'crash' ? 'Demasiado bajo' : how === 'leak' ? 'Han llegado los bombarderos' : 'Te han derribado', {
      delay: won ? 3.4 : 2.6, outcome: won ? 'won' : 'lost', stars,
      detail: won
        ? stars === 3 ? 'Impecable: a tiempo y con el avión entero.' : `Tercera estrella: vuelve con medio avión y en menos de ${target}.`
        : how === 'crash' ? 'Si ves el aviso de suelo, tira hacia arriba.' : how === 'leak' ? 'Ve primero a por los grandes: un misil les hace mucho daño.' : 'Cuando pite el aviso de misil, suelta bengalas.',
      coins: won ? 12 + stars * 9 + counts.kills * 3 + counts.sites * 4 : counts.kills * 3 + counts.sites * 4,
      counts: { ...counts, low: Math.floor(counts.low), streets: Math.floor(counts.streets), wins: Number(won), perfect: Number(stars === 3), clean: Number(won && me.hull >= 100) },
      stats: [{ label: 'Tiempo', value: clock }, { label: 'Derribos', value: String(counts.kills + counts.sites) }, { label: 'Casco', value: `${Math.ceil(me.hull)} %` }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    const { battle, world, cam } = this;
    if (this.over) {
      battle.step(dt);
      battle.events = [];
    }
    this.notes.update(dt);
    this.card -= dt;
    this.hurt = Math.max(0, this.hurt - dt * 1.6);
    this.flash = Math.max(0, this.flash - dt * 2.4);
    if (this.radio && (this.radio.time += dt) > this.radio.life) this.radio = null;
    const { me } = battle;
    cam.yaw += angleDelta(cam.yaw, me.yaw) * (1 - Math.exp(-5.5 * dt));
    cam.pitch = damp(cam.pitch, me.pitch, 5.5, dt);
    cam.roll = damp(cam.roll, me.roll * 0.36, 4, dt);
    cam.fov = damp(cam.fov, 58 + me.heat * 13, 3, dt);
    cam.back = damp(cam.back, me.heat * 6 - (battle.input.brake ? 5 : 0), 2.4, dt);

    this.ticks += 1;
    world.air.uTime.value = this.time;
    if (this.ticks % 3 === 0) this.trails();
    for (const rocket of battle.rockets) {
      if (this.ticks % 2) continue;
      const spot = [rocket.px - rocket.x * 4, rocket.py - rocket.y * 4, rocket.pz - rocket.z * 4] as const;
      world.sparks.burst({ kind: 'steam', count: 2, at: spot, speed: 1.6, size: [0.9, 4.6], life: 2.6, color: '#dedbd6', spread: 2.6 });
      world.sparks.burst({ kind: 'flash', count: 1, at: spot, drift: [rocket.x * rocket.speed * 0.8, rocket.y * rocket.speed * 0.8, rocket.z * rocket.speed * 0.8], size: [2.2, 1], life: 0.09, color: '#ffb060', glow: 9 });
    }
    if (this.ticks % 5 === 0) {
      if (me.hull < 40 && !this.wreck) world.sparks.burst({ kind: me.hull < 20 ? 'fire' : 'smoke', count: 1, at: at3(me), drift: at3(this.velocity(0.5)), speed: 2, size: [0.8, 5], life: 1.6, color: '#2e2b29', glow: 1.6 });
      for (const foe of battle.foes) if (foe.hp < foe.full * 0.5) {
        const f = foe.air ? forward(foe) : { x: 0, y: 0.1, z: 0 };
        world.sparks.burst({ kind: foe.hp < foe.full * 0.25 ? 'fire' : 'smoke', count: 1, at: [foe.x, foe.y + (foe.air ? 0 : 8), foe.z], drift: [f.x * foe.speed * 0.4, 1 + f.y * foe.speed * 0.4, f.z * foe.speed * 0.4], speed: 2, size: [1.2, foe.air ? 6 : 14], life: 2.4, color: '#2b2826', glow: 1.7 });
      }
      // A ras de agua, el chorro levanta espuma.
      const low = battle.altitude;
      if (low < 26 && !this.wreck) {
        const wet = floorAt(battle.land, me.x, me.z) === 0;
        world.sparks.burst({ kind: wet ? 'steam' : 'smoke', count: 3, at: [me.x, me.y - low + 1, me.z], drift: [0, 5, 0], speed: 11, drag: 1.5, size: [1.5, 11], life: 1.5, color: wet ? '#eef3f4' : '#9b8b74', spread: 7 });
      }
    }
    const { alarm } = battle;
    const action = !this.over && battle.foes.some((foe) => Math.hypot(foe.x - me.x, foe.z - me.z) < (foe.air ? 2600 : 1900));
    mix.speed = clamp(me.speed / 300, 0, 1);
    mix.heat = this.wreck ? 0 : me.heat;
    mix.low = clamp(1 - battle.altitude / 160, 0, 1);
    mix.fight = damp(mix.fight, alarm.missile ? 1 : action ? 0.8 : 0.3, 0.7, dt);
    mix.lock = this.over ? 0 : alarm.missile ? 3 : alarm.locked ? 2 : battle.lock > 0.05 && battle.lock < 1 ? 1 : 0;
  }

  private readonly tip = new Vector3();
  private trails() {
    const { battle, world } = this;
    const feed = (jet: Jet, n: number, force: number) => {
      for (const side of [-1, 1]) {
        this.tip.set(jet.tips[0] * side, jet.tips[1], jet.tips[2]).applyMatrix4(jet.group.matrixWorld);
        world.tails.feed(n + (side > 0 ? 1 : 0), this.tip.x, this.tip.y, this.tip.z, force);
      }
    };
    const { me } = battle;
    const own = world.jet('yo', this.kind, this.paint, true);
    if (!this.wreck) {
      place(own, me, this.spin());
      feed(own, 0, clamp(Math.abs(me.roll) * 0.42 - 0.16 + Math.abs(battle.input.y) * 0.25 + me.heat * 0.12, 0, 0.6));
    }
    if (battle.friend) {
      const jet = world.jet('ala', 'alcaudon', PAINTS.alcaudon!);
      place(jet, battle.friend);
      feed(jet, 2, clamp(Math.abs(battle.friend.roll) * 0.5, 0.06, 0.5));
    }
    for (const foe of battle.foes) {
      if (!foe.air || foe.kind === 'dron') continue;
      let slot = this.slots.get(foe.id);
      if (slot === undefined) {
        const taken = new Set(this.slots.values());
        slot = Array.from({ length: 10 }, (_, i) => 4 + i * 2).find((n) => !taken.has(n));
        if (slot === undefined) continue;
        this.slots.set(foe.id, slot);
      }
      const jet = world.jet(foe.id, foe.kind === 'grajo' ? 'milano' : foe.kind === 'as' ? 'azabache' : foe.kind, FOES[foe.kind]!);
      place(jet, foe);
      feed(jet, slot, clamp(Math.abs(foe.roll) * 0.45, 0.1, 0.5));
    }
  }
  /** Vuelta del tonel. */
  private spin() {
    const { evade, side } = this.battle.me;
    const t = 1 - evade;
    return evade > 0 ? -side * Math.PI * 2 * (t * t * (3 - 2 * t)) : 0;
  }

  override hud(): HudItem[] {
    const { battle } = this;
    return [
      { label: 'Casco', value: `${Math.ceil(battle.me.hull)} %`, hot: battle.me.hull < 35 },
      { label: 'Quedan', value: String(battle.left) },
      { label: 'Tiempo', value: `${Math.floor(battle.time / 60)}:${String(Math.floor(battle.time % 60)).padStart(2, '0')}` },
    ];
  }
  override live() {
    const { counts } = this.battle;
    return counts.kills + counts.sites;
  }
  ghost() {
    const { me } = this.battle;
    return [Math.round(me.x), Math.round(me.y), Math.round(me.z)];
  }

  private readonly eye = new Vector3();
  private readonly look = new Vector3();
  private readonly up = new Vector3();
  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, battle, cam, time } = this;
    const { me } = battle;
    world.begin(time);
    const tall = view.height > view.width;

    if (!this.wreck) {
      const jet = world.jet('yo', this.kind, this.paint, true);
      place(jet, me, this.spin());
      jet.heat.value = 0.34 + me.heat * 0.72;
      const order = [0, 3, 2, 1];
      jet.racks.forEach((rack, i) => (rack.visible = order.indexOf(i) < me.missiles));
    }
    if (battle.friend) {
      const jet = world.jet('ala', 'alcaudon', PAINTS.alcaudon!);
      place(jet, battle.friend);
      jet.heat.value = battle.friend.speed > 230 ? 0.9 : 0.35;
    }
    for (const foe of battle.foes) {
      if (foe.air) {
        const jet = world.jet(foe.id, foe.kind === 'grajo' ? 'milano' : foe.kind === 'as' ? 'azabache' : foe.kind, FOES[foe.kind]!);
        place(jet, foe);
        jet.heat.value = foe.speed > 200 ? 0.95 : 0.4;
      } else {
        const site = world.site(foe.id, foe.kind);
        site.position.set(foe.x, foe.y + (foe.kind === 'barco' ? Math.sin(time * 0.6 + foe.phase) * 0.5 : -0.4), foe.z);
        site.rotation.set(0, foe.kind === 'radar' ? 0 : foe.kind === 'barco' ? foe.yaw : Math.atan2(-(me.x - foe.x), -(me.z - foe.z)), foe.kind === 'barco' ? Math.sin(time * 0.45 + foe.phase) * 0.015 : 0);
      }
    }
    for (const rocket of battle.rockets) {
      const mesh = world.missile();
      mesh.position.set(rocket.px, rocket.py, rocket.pz);
      mesh.lookAt(rocket.px - rocket.x, rocket.py - rocket.y, rocket.pz - rocket.z);
    }
    for (const b of battle.bullets) {
      const k = b.mine ? 0.02 : 0.024;
      if (b.mine && b.life > 1.12) continue;
      world.beams.put(b.x, b.y, b.z, b.dx * k, b.dy * k, b.dz * k, 0.16, b.mine ? [9, 5.2, 1.7] : [9, 1.6, 0.9]);
    }
    if (battle.input.fire && !this.over) world.sparks.burst({ kind: 'flash', count: 1, at: at3({ x: me.x + forward(me).x * 7, y: me.y + forward(me).y * 7 - 0.3, z: me.z + forward(me).z * 7 }), drift: at3(this.velocity(1)), size: [1.1, 1.7], life: 0.05, color: '#ffc080', glow: 7 });

    const jolt = this.shake.offset();
    if (this.wreck) {
      const { at, eye } = this.wreck;
      this.eye.copy(eye).lerp(at, 0.1).add(this.up.set(jolt.x * 0.05, jolt.y * 0.05 + 8, 0));
      this.eye.y = Math.max(this.eye.y, floorAt(battle.land, this.eye.x, this.eye.z) + 12);
      this.look.copy(at);
      this.up.copy(UP);
    } else {
      const f = forward(cam);
      const back = (tall ? 36 : 27) + cam.back;
      const lift = tall ? 9.5 : 6.6;
      const [cp, sp] = [Math.cos(cam.pitch), Math.sin(cam.pitch)];
      const top = { x: Math.sin(cam.yaw) * sp, y: cp, z: Math.cos(cam.yaw) * sp };
      this.eye.set(me.x - f.x * back + top.x * lift + jolt.x * 0.06, me.y - f.y * back + top.y * lift + jolt.y * 0.06, me.z - f.z * back + top.z * lift);
      this.eye.y = Math.max(this.eye.y, floorAt(battle.land, this.eye.x, this.eye.z) + 3);
      this.look.set(me.x + f.x * 400 + top.x * 9, me.y + f.y * 400 + top.y * 9, me.z + f.z * 400 + top.z * 9);
      this.up.set(top.x - Math.cos(cam.yaw) * Math.sin(cam.roll), top.y * Math.cos(cam.roll), top.z + Math.sin(cam.yaw) * Math.sin(cam.roll));
    }
    world.aim(view, cam.fov, this.eye, this.look, this.up);
    world.light(me.x, me.y, me.z);
    world.hurt = this.hurt * 0.75;
    world.flash = 1 + this.flash * 1.4;
    world.flush();
    for (const rival of this.api.rivals()) {
      const spot = world.project(view, rival.pos[0] ?? 0, (rival.pos[1] ?? 0) + 14, rival.pos[2] ?? 0);
      if (spot.ahead) rivalFace(ctx, rival, spot.x, spot.y, 14);
    }
    this.cockpit(ctx, view);
  }

  private cockpit(ctx: CanvasRenderingContext2D, view: View) {
    const { battle, world } = this;
    const { me, target } = battle;
    const { width, height } = view;
    const tall = height > width;
    const middle = width / 2;
    ctx.save();
    ctx.lineJoin = 'miter';
    ctx.shadowColor = 'rgb(0 0 0 / .55)';
    ctx.shadowBlur = 5;
    if (!this.over) {
      const f = forward(me);
      const aim = world.project(view, me.x + f.x * 900, me.y + f.y * 900, me.z + f.z * 900);
      if (aim.ahead) this.reticle(ctx, aim.x, aim.y);
      for (const foe of battle.foes) this.mark(ctx, view, foe, foe === target);
      if (aim.ahead && !tall) {
        // Velocidad y altura, a los lados de la mira.
        const side = Math.min(190, width * 0.23);
        this.gauge(ctx, aim.x - side, aim.y, String(Math.round((me.speed * 4.3) / 5) * 5), 'km/h', 'right');
        this.gauge(ctx, aim.x + side, aim.y, String(Math.round(battle.altitude / 5) * 5), 'm', 'left', battle.alarm.ground);
      }
    }
    const aside = this.thumbs && !tall;
    this.radar(ctx, aside ? 58 : tall ? 46 : 62, aside ? height * 0.42 : height - (tall ? view.bottom + 52 : 66), tall || aside ? 38 : 46);
    this.stores(ctx, view, tall);
    this.warnings(ctx, middle, height * (tall ? 0.24 : 0.2));
    this.notes.render(ctx, middle, height * (tall ? 0.31 : 0.29), 23, TYPE);
    this.talk(ctx, view, tall);
    if (this.card > 0) {
      const { mission } = battle;
      ctx.globalAlpha = clamp(Math.min(this.card, 4.2 - this.card) * 3, 0, 1);
      ctx.shadowBlur = 16;
      const size = Math.min(54, width / 10);
      label(ctx, mission.name, middle, height * 0.19, size, INK, STENCIL);
      label(ctx, mission.goal, middle, height * 0.19 + size * 0.86, Math.min(21, width / 21), AMBER, TYPE);
    }
    ctx.restore();
  }
  private reticle(ctx: CanvasRenderingContext2D, x: number, y: number) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1]] as const) {
      ctx.moveTo(x + dx * 9, y + dy * 9);
      ctx.lineTo(x + dx * 19, y + dy * 19);
    }
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.fillRect(x - 1, y - 1, 2, 2);
  }
  private gauge(ctx: CanvasRenderingContext2D, x: number, y: number, value: string, unit: string, align: 'left' | 'right', hot = false) {
    label(ctx, value, x, y, 24, hot ? RED : INK, BOLD, align);
    label(ctx, unit, x, y + 18, 13, hot ? RED : 'rgb(244 241 232 / .75)', TYPE, align);
  }
  private mark(ctx: CanvasRenderingContext2D, view: View, foe: Foe, chosen: boolean) {
    const { battle, world } = this;
    const { me } = battle;
    const { width, height } = view;
    const dist = Math.hypot(foe.x - me.x, foe.y - me.y, foe.z - me.z);
    const spot = world.project(view, foe.x, foe.y + (foe.air ? 0 : foe.size * 0.4), foe.z);
    const inside = spot.ahead && spot.x > 14 && spot.x < width - 14 && spot.y > 14 && spot.y < height - 14;
    const color = chosen ? (battle.lock >= 1 ? RED : AMBER) : 'rgb(244 241 232 / .8)';
    if (!inside) {
      // Flecha en el borde hacia los que no se ven.
      let [dx, dy] = [spot.x - width / 2, spot.y - height / 2];
      if (!spot.ahead) [dx, dy] = [-dx, -dy];
      const a = Math.atan2(dy, dx);
      const r = Math.min(width, height) * 0.38;
      ctx.save();
      ctx.translate(width / 2 + Math.cos(a) * r, height / 2 + Math.sin(a) * r);
      ctx.rotate(a);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(-3, -5.5);
      ctx.lineTo(-3, 5.5);
      ctx.fill();
      ctx.restore();
      return;
    }
    const size = clamp(((foe.size * 1.5) / dist) * height * 0.9, chosen ? 13 : 7, 90);
    ctx.strokeStyle = color;
    ctx.lineWidth = chosen ? 1.8 : 1.2;
    const k = size * 0.42;
    ctx.beginPath();
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      ctx.moveTo(spot.x + sx * size, spot.y + sy * (size - k));
      ctx.lineTo(spot.x + sx * size, spot.y + sy * size);
      ctx.lineTo(spot.x + sx * (size - k), spot.y + sy * size);
    }
    ctx.stroke();
    if (!chosen) return;
    const ring = battle.lock > 0 ? size * (1.35 + (1 - battle.lock) * 1.3) : size;
    label(ctx, foe.boss ? 'As' : NAMES[foe.kind], spot.x, spot.y - ring - 11, 15, color, BOLD);
    label(ctx, dist > 1000 ? `${(dist / 1000).toFixed(1).replace('.', ',')} km` : `${Math.round(dist / 10) * 10} m`, spot.x, spot.y + ring + 11, 14, color, TYPE);
    meter(ctx, spot.x - size, spot.y + ring + 21, size * 2, 2.5, foe.hp / foe.full, color, 'rgb(0 0 0 / .4)');
    if (battle.lock > 0) {
      // El rombo se cierra: cuando se pone rojo, el misil va solo.
      ctx.lineWidth = 1.8;
      ctx.globalAlpha *= 0.4 + battle.lock * 0.6;
      ctx.beginPath();
      ctx.moveTo(spot.x, spot.y - ring);
      ctx.lineTo(spot.x + ring, spot.y);
      ctx.lineTo(spot.x, spot.y + ring);
      ctx.lineTo(spot.x - ring, spot.y);
      ctx.closePath();
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (dist < 1500) {
      const lead = battle.leadOf(foe);
      const p = world.project(view, lead.x, lead.y, lead.z);
      if (p.ahead) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  private radar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
    const { me, foes, friend, rockets } = this.battle;
    ctx.save();
    ctx.fillStyle = 'rgb(8 12 16 / .42)';
    ctx.strokeStyle = 'rgb(244 241 232 / .5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    const [c, s] = [Math.cos(me.yaw), Math.sin(me.yaw)];
    const dot = (px: number, pz: number, color: string, size: number) => {
      const [dx, dz] = [px - me.x, pz - me.z];
      let [rx, ry] = [dx * c - dz * s, dx * s + dz * c];
      const far = Math.hypot(rx, ry);
      const k = (Math.min(far, 5200) / 5200) ** 0.7 * (r - 4) / (far || 1);
      [rx, ry] = [rx * k, ry * k];
      ctx.fillStyle = color;
      ctx.fillRect(x + rx - size / 2, y + ry - size / 2, size, size);
    };
    for (const foe of foes) dot(foe.x, foe.z, foe === this.battle.target ? AMBER : RED, foe.air ? 3.6 : 5);
    for (const rocket of rockets) if (!rocket.mine) dot(rocket.px, rocket.pz, INK, 2.4);
    if (friend) dot(friend.x, friend.z, '#9fd0e6', 3.6);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.moveTo(x, y - 5);
    ctx.lineTo(x + 3.6, y + 4);
    ctx.lineTo(x - 3.6, y + 4);
    ctx.fill();
    ctx.restore();
  }
  /** Misiles, bengalas y poscombustión. */
  private stores(ctx: CanvasRenderingContext2D, view: View, tall: boolean) {
    const { battle } = this;
    const { me } = battle;
    const right = view.width - 22;
    const y = view.height - (tall ? view.bottom + 22 : this.thumbs ? 158 : 30);
    const row = (name: string, at: number, count: number, most: number, part: number, color: string) => {
      label(ctx, name, right - most * 13 - 10, at, 15, INK, TYPE, 'right');
      for (let i = 0; i < most; i++) {
        const x = right - (most - i) * 13;
        ctx.fillStyle = 'rgb(255 255 255 / .24)';
        ctx.fillRect(x, at - 6, 8, 12);
        const fill = i < Math.floor(count) ? 1 : i === Math.floor(count) ? part : 0;
        ctx.fillStyle = fill === 1 ? color : 'rgb(244 241 232 / .5)';
        ctx.fillRect(x, at + 6 - 12 * fill, 8, 12 * fill);
      }
    };
    row('Misiles', y - 46, me.missiles, battle.missileMax, me.reload, battle.lock >= 1 ? RED : INK);
    row('Bengalas', y - 25, me.flares, 3, me.flares % 1, battle.alarm.missile ? RED : INK);
    label(ctx, 'Turbo', right - 118, y - 3, 15, INK, TYPE, 'right');
    meter(ctx, right - 108, y - 5, 103, 4, me.boost, me.heat > 0.3 ? AMBER : INK);
  }
  private warnings(ctx: CanvasRenderingContext2D, x: number, y: number) {
    const { alarm } = this.battle;
    if (this.over) return;
    const text = alarm.missile ? 'Misil' : alarm.ground ? 'Sube' : alarm.seen > 0 ? 'Te ven: baja' : alarm.outside ? 'Vuelve a la zona' : alarm.locked ? 'Te están fijando' : '';
    if (!text) return;
    const urgent = alarm.missile || alarm.ground;
    // El título de la misión ocupa ese sitio al empezar.
    if (!urgent && this.card > 0) return;
    ctx.save();
    ctx.globalAlpha *= urgent ? 0.65 + 0.35 * Math.sin(this.time * 18) : 0.95;
    label(ctx, text, x, y, urgent ? 32 : 24, RED, BOLD);
    ctx.restore();
  }
  private talk(ctx: CanvasRenderingContext2D, view: View, tall: boolean) {
    const { radio } = this;
    if (!radio) return;
    const [name, color] = VOICES[radio.who];
    ctx.save();
    ctx.globalAlpha = clamp(Math.min(radio.time * 5, (radio.life - radio.time) * 3), 0, 1);
    const size = Math.min(20, view.width / 23);
    const y = view.height - (tall ? view.bottom + 132 : 34);
    ctx.font = `600 ${size}px 'Barlow Condensed'`;
    const most = Math.min(view.width - 40, tall ? 420 : view.width * 0.5);
    const lines: string[] = [];
    for (const word of radio.text.split(' ')) {
      const last = lines.at(-1);
      if (last !== undefined && ctx.measureText(`${last} ${word}`).width < most) lines[lines.length - 1] = `${last} ${word}`;
      else lines.push(word);
    }
    const top = y - (lines.length - 1) * size * 1.15;
    label(ctx, name, view.width / 2, top - size * 1.15, size * 0.86, color, BOLD);
    lines.forEach((text, i) => label(ctx, text, view.width / 2, top + i * size * 1.15, size, INK, TYPE));
    ctx.restore();
  }
}

/** Detrás del menú: el avión elegido vuela sobre la sierra al amanecer. */
export class HangarShowcase extends BaseScene {
  readonly world: SkyWorld;
  private readonly kind: string;
  private readonly eye = new Vector3();
  private readonly look = new Vector3();
  constructor(api: SceneApi) {
    super(api);
    this.kind = api.skin in PAINTS ? api.skin : 'vencejo';
    this.world = new SkyWorld(landOf('sierra'), LEVELS[0]!.weather);
    this.world.blur = api.reducedMotion ? 0 : 0.35;
  }
  protected step() {}
  protected draw(_: CanvasRenderingContext2D, view: View) {
    const { world, time } = this;
    world.begin(time);
    const jet = world.jet('yo', this.kind, PAINTS[this.kind]!, true);
    const at = { x: 2600 - time * 24, y: 1720 + Math.sin(time * 0.5) * 1.4, z: 4200 - time * 62 };
    place(jet, { ...at, yaw: 0.37, pitch: 0.05, roll: 0.24 + Math.sin(time * 0.43) * 0.07, speed: 0 });
    jet.heat.value = 0.5;
    const tall = view.height > view.width;
    // De tres cuartos por delante, con el avión a la derecha.
    this.eye.set(at.x - 10.5, at.y + 4.2, at.z - 17.5);
    this.look.set(at.x + (tall ? 0 : 5.6), at.y - (tall ? 3.4 : 0.4), at.z + (tall ? 0 : -3.4));
    world.aim(view, tall ? 52 : 46, this.eye, this.look, UP);
    world.light(at.x, at.y, at.z);
    world.flush();
  }
}
