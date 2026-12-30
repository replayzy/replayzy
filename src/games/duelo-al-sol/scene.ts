import { Vector3 } from 'three';
import { BaseScene, clamp, damp } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { chisel, Dust, foresee, label, Notes, smooth } from '@/game-kit/studio';
import { prepare, smear } from './cream';
import { wardrobe } from './figure';
import { BOSS, Duel } from './duel';
import type { DuelEvent, Move } from './duel';
import { glow, LAND, level, PLACES, Town } from './models';
import { Duelist, OUTLAWS } from './people';

const PLATE = 'rgb(28 19 14 / .84)';
const CREAM = '#f0e4cc';
const GOLD = '#e0b058';
const TYPE = { family: "'Barlow Condensed'" };
/** Tamaño de las tartas. */
const PIE = 0.92;
const FAR = -5;
const GATE = -7.4;
/** Tito y su sitio en la calle. */
const [HERE, NEAR] = [-0.6, 1.6];
const WHY = { early: 'Te has adelantado', late: 'Demasiado lento', wrong: 'Por el otro lado', fooled: 'Era un señuelo' } as const;

/** Dónde cae la nata en la pantalla: por los lados, para no tapar el cartel. */
const SPLATS = [{ at: [0.13, 0.3], r: 0.27, seed: 1 }, { at: [0.86, 0.22], r: 0.22, seed: 2 }, { at: [0.76, 0.72], r: 0.3, seed: 3 }, { at: [0.3, 0.84], r: 0.19, seed: 4 }, { at: [0.95, 0.52], r: 0.15, seed: 5 }] as const;

/** Duelos a tartazos: cuando el cartel enseña la tarta, lanza; si enseña una flecha, esquiva; si no, quieto. */
export class DueloAlSolScene extends BaseScene {
  readonly duel: Duel;
  readonly world = new Town();
  private readonly show: boolean;
  private readonly dust: Dust;
  private readonly crumbs: Dust;
  private readonly notes = new Notes();
  private readonly tito: Duelist;
  private rival!: Duelist;
  /** Los que ya han pasado por la calle, por si vuelven. */
  private readonly known = new Map<number, Duelist>();
  /** Nata que resbala por la pantalla. */
  private smear = 0;
  private flip = 0;
  private walk = 0;
  private since = 9;
  private lean = 0;
  private side = 0;
  private pie: { t: number; mine: boolean; gold: boolean; side: number; from: Vector3 } | null = null;
  private readonly palm = { me: new Vector3(), foe: new Vector3() };
  private drawn = 0;
  private golds = 0;
  private place = 0;
  private mix = 1;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.duel = new Duel(api.seed, { life: api.upgrade('life'), slack: api.upgrade('slack') });
    this.dust = new Dust(this.world.scene, 260, 0.2, 1.4);
    this.crumbs = new Dust(this.world.scene, 260, 9, 0.6);
    this.tito = new Duelist(api.skin, 3);
    this.tito.group.scale.setScalar(1.42);
    this.tito.group.position.set(HERE, 0, NEAR);
    this.world.scene.add(this.tito.group);
    this.meet();
    // La nata de la cara no se ve hasta el primer tartazo.
    this.world.soon.push(this.tito.group);
    // La ropa de los demás rivales se va cortando mientras se juega.
    foresee(wardrobe);
    prepare(SPLATS.map(({ seed }) => seed));
  }

  private get tall() { return this.api.view.height > this.api.view.width; }

  private meet() {
    const { duel, known, world } = this;
    if (this.rival) {
      this.rival.reset();
      this.rival.group.removeFromParent();
    }
    const who = duel.round % OUTLAWS.length;
    this.rival = known.get(who) ?? new Duelist(who, 11 + who * 3);
    known.set(who, this.rival);
    const boss = who % BOSS === BOSS - 1;
    this.rival.group.scale.setScalar(boss ? 1.78 : 1.5);
    this.rival.group.position.set(9, 0, FAR);
    world.scene.add(this.rival.group);
    this.walk = 1;
    this.since = 0;
  }

  /** Viste al siguiente rival mientras se espera el cartel. */
  private expect() {
    const who = (this.duel.round + 1) % OUTLAWS.length;
    if (this.known.has(who)) return;
    const next = new Duelist(who, 11 + who * 3);
    this.known.set(who, next);
    this.world.soon.push(next.group);
  }

  protected pointer({ type, x }: PointerInput) {
    if (type !== 'down' || this.show) return;
    const { sign, phase } = this.duel;
    // Con flecha manda el lado; con tarta, vale cualquier sitio.
    const move: Move = phase === 'show' && (sign === 'left' || sign === 'right') ? (x < this.api.view.width / 2 ? 'left' : 'right') : 'throw';
    this.duel.act(move);
  }

  protected action(action: string, down: boolean) {
    if (down) this.duel.act(action === 'left' || action === 'right' ? action : 'throw');
  }

  protected step(dt: number) {
    const { duel } = this;
    if (this.show) {
      if (duel.phase === 'show' && duel.clock > duel.limit * 0.6) {
        if (duel.sign === 'pie') duel.act('throw');
        else if (duel.sign === 'left' || duel.sign === 'right') duel.act(duel.sign);
      }
    }
    duel.update(dt);
    this.score = duel.score;
    for (const event of duel.events.splice(0)) this.react(event);
  }

  private react(event: DuelEvent) {
    const { api, duel } = this;
    const say = (value: string, color: string, life = 1.3) => { if (!this.show) this.notes.say(value, color, life); };
    const { tito, rival } = this;
    if (event.type === 'sign') api.play(event.sign === 'pie' ? 'lap' : 'tap', event.sign === 'pie' ? 1.3 : event.sign === 'left' || event.sign === 'right' ? 1.1 : 0.5);
    else if (event.type === 'hit') {
      tito.thrown = 0;
      this.pie = { t: 0, mine: true, gold: event.gold, side: 0, from: new Vector3() };
      if (event.gold) this.golds += 1;
      say(`${event.time < 0.3 ? 'Relámpago' : event.time < 0.45 ? 'Rápido' : 'En toda la cara'}: +${event.points}`, event.gold ? GOLD : CREAM);
      api.play('boost', event.gold ? 1.9 : 1.5);
    } else if (event.type === 'dodge') {
      rival.thrown = 0;
      this.side = event.side === 'left' ? -1 : 1;
      this.pie = { t: 0, mine: false, gold: false, side: -this.side, from: new Vector3() };
      say(`Esquivada: +${event.points}`, CREAM);
      api.play('jump');
    } else if (event.type === 'hurt') {
      rival.thrown = 0;
      this.pie = { t: 0, mine: false, gold: false, side: 0, from: new Vector3() };
      say(WHY[event.why], '#f0a084', 1.5);
      api.play('hit', 1.2);
    } else if (event.type === 'calm') say('Bien visto', '#c0cc98', 0.9);
    else if (event.type === 'ko') { api.play('win'); tito.won = 0; }
    else if (event.type === 'life') say('+1 tarta', GOLD, 1.6);
    else if (event.type === 'intro') {
      this.meet();
      const place = Math.floor(duel.round / BOSS);
      if (place !== this.place) {
        this.place = place;
        this.mix = 0;
        api.play('lap');
      }
    } else if (event.type === 'over') this.lose();
  }

  private lose() {
    const { api, duel } = this;
    this.end('Tartazo en toda la cara', {
      delay: 1.9, score: duel.score, detail: duel.round < 2 ? 'Tarta: lanza. Flecha: esquiva hacia ese lado. Lo demás: ni te muevas.' : undefined,
      stats: [{ label: 'Duelos ganados', value: String(duel.round) }, ...(duel.fastest < 9 ? [{ label: 'Tu mejor reflejo', value: `${Math.round(duel.fastest * 1000)} ms` }] : []), { label: 'Mejor racha', value: String(duel.best) }],
      coins: 2 + duel.round * 4 + Math.floor(duel.hits / 3) + api.upgrade('coin') * 4,
      counts: { hits: duel.hits, wins: duel.round, dodges: duel.dodges, reach: duel.round, streak: duel.best, calm: duel.resisted, golds: this.golds },
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.dust.update(dt);
    this.crumbs.update(dt);
    this.notes.update(dt);
    const { duel, tito, rival, pie } = this;
    const open = duel.sign !== null && duel.phase !== 'wait';
    this.flip = damp(this.flip, open ? 1 : 0, 16, dt);
    this.mix = Math.min(1, this.mix + dt * 0.8);
    this.walk = Math.max(0, this.walk - dt * 0.75);
    this.since += dt;
    // Sale rápido hacia un lado, planta el pie y vuelve sin prisa.
    this.lean = damp(this.lean, this.side, this.side ? 15 : 5, dt);
    if (Math.abs(this.lean) > 0.97) this.side = 0;
    this.smear = Math.max(0, this.smear - dt * 0.6);
    tito.mess = Math.max(0, tito.mess - dt * (duel.phase === 'over' ? 0 : 0.6));
    rival.mess = Math.max(0, rival.mess - dt * (duel.phase === 'ko' ? 0 : 0.5));
    if (duel.phase === 'ko' && duel.clock > 0.3 && rival.fallen > 9) { rival.fallen = 0; this.thud = 0.56; }
    if (duel.phase === 'over' && duel.clock > 0.34 && tito.fallen > 9) tito.fallen = 0;
    if (this.thud > 0 && (this.thud -= dt) <= 0) {
      const { x, z } = rival.group.position;
      this.dust.burst(x, 0.15, z - 0.9, { count: 34, color: ['#d8b890', '#b89468'], speed: 2.4, size: 0.7, grow: 1.6, life: 1.3, up: 0.5, alpha: 0.32, spread: 0.7 });
      this.shake.add(5);
    }
    if (duel.rival.dust && duel.phase !== 'intro' && duel.phase !== 'ko') {
      // Polvareda que tapa el cartel a ratos.
      this.gust += dt * 26;
      for (; this.gust > 1; this.gust -= 1) this.dust.burst(-3.6 + Math.random() * 1.6, 3.2 + Math.random() * 1.7, GATE + 0.6, { count: 1, color: '#c8a478', speed: 0.3, size: 1.5, grow: 0.8, life: 2.1, up: 0, alpha: 0.42, drift: [2.9, 0.15, 0] });
    }
    if (!pie) return;
    pie.t += dt * 3.2;
    if (pie.t < 1) return;
    this.pie = null;
    if (pie.side) { this.crumbs.burst(HERE + pie.side * 1.4, 1.2, 4, { count: 16, color: '#ece4d4', speed: 3, size: 0.12, life: 0.7, up: 2 }); return; }
    this.api.play('hit', 1.4);
    this.shake.add(pie.mine ? 6 : 13);
    const hit = pie.mine ? rival : tito;
    const face = this.face(hit);
    const way = pie.mine ? 0.12 : -0.12;
    this.crumbs.burst(face.x, face.y, face.z + way, { count: 34, color: ['#f0e8d8', '#f0e8d8', '#e0d4bc'], speed: 3.6, size: 0.15, grow: 0, life: 0.85, up: 2.2, alpha: 1, spread: 0.2 });
    this.crumbs.burst(face.x, face.y, face.z + way, { count: 18, color: pie.gold ? ['#e8b848', '#f8dc90'] : ['#b47838', '#8c5424'], speed: 3.2, size: 0.09, grow: 0, life: 1, up: 2.6, alpha: 1, spread: 0.2 });
    this.dust.burst(face.x, face.y, face.z + way, { count: 6, color: '#f0e8d8', speed: 0.9, size: 0.6, grow: 1.1, life: 0.5, up: 0.3, alpha: 0.24, spread: 0.2 });
    hit.struck = 0;
    hit.mess = 1;
    if (!pie.mine) this.smear = 1;
  }
  private thud = 0;
  private gust = 0;
  private face({ group }: Duelist) { return { x: group.position.x, y: 1.62 * group.scale.y, z: group.position.z }; }

  override hud() {
    const { duel } = this;
    return [{ label: 'Puntos', value: String(duel.score) }, { label: `Duelo ${duel.round + 1}`, value: duel.rival.name }, { label: 'Tartas', value: `${Math.max(0, duel.lives)}/${duel.most}`, hot: duel.lives === 1 }];
  }

  private street(time: number, lamp: number) {
    const { world, place } = this;
    const { bits } = world;
    const land = LAND[place % 4]!;
    bits.land.put(0, 0, 0, { color: land.sand });
    bits.road.put(0, 0, 0, { color: land.road });
    for (let i = 0; i < 52; i++) { const k = Math.sin(i * 7.7); bits.pebble.put(k * 3.2 + Math.sign(k) * 0.9, 0.02, 5.5 - i * 0.62, { ry: i, s: 0.5 + ((i * 7) % 5) * 0.22, color: land.road }); }
    for (let i = 0; i < 8; i++) {
      const side = i % 2 ? 1 : -1;
      const z = -1 - (i >> 1) * 5.4;
      world.shop((i * 3 + (i >> 1) + place) % 4, side * 6.9, z, -side * (Math.PI / 2), land.walls[(i * 3 + (i >> 1)) % 4]!);
      if (i % 3) bits.barrel.put(side * 3.35, 0, z + 2.55, { ry: i });
      if (i % 3 === 1) bits.barrel.put(side * 3.9, 0, z + 2.85, { ry: i * 2, s: 0.9 });
      if (i % 3 === 0) { bits.crate.put(side * 3.55, 0, z + 2.6, { ry: i + 0.3 }); bits.crate.put(side * 3.5, 0.66, z + 2.62, { ry: i + 0.7, s: 0.7 }); }
      if (i > 1) bits.lantern.put(side * 3.62, 2.45, z + 0.95, { s: 1.15, rx: Math.sin(time * 1.3 + i) * 0.05, color: lamp > 0.05 ? glow(lamp * (0.94 + Math.sin(time * 9 + i * 5) * 0.06)) : '#8c7c60' });
      if (i === 2 || i === 5) bits.hitch.put(side * 2.95, 0, z - 0.6, { ry: Math.PI / 2 });
    }
    bits.trough.put(3.05, 0, -3.2, { ry: Math.PI / 2 });
    bits.wheel.put(-3.52, 0.62, -9.2, { ry: Math.PI / 2, rx: 0.16 });
    bits.tower.put(-7.4, 0, -24.5, { ry: 0.3 });
    if (place % 4 === 2) { bits.mine.put(6.6, 0, -27, { ry: -0.5, s: 1.15 }); bits.cart.put(1.2, 0, -21, { ry: 0.12 }); }
    const close = place % 4 === 1 ? 0.72 : 1;
    for (let i = 0; i < 7; i++) bits.mesa.put((i - 3) * 23 + Math.sin(i * 5) * 6, -1.4, (-62 - (i % 3) * 9) * close, { ry: i * 1.7, s: 0.72 + ((i * 5) % 4) * 0.16, color: land.rock });
    for (let i = 0; i < 14; i++) bits.boulder.put((i % 2 ? 1 : -1) * (11 + ((i * 7) % 6) * 2.4), -0.1, -20 - ((i * 5) % 9) * 2.6, { ry: i * 2, s: 0.5 + (i % 4) * 0.24, color: land.rock });
    for (let i = 0; i < 12; i++) bits.cactus.put((i % 2 ? 1 : -1) * (6 + ((i * 5) % 7) * 2.2), -0.2, -27 - ((i * 4) % 7) * 2.4, { ry: i * 2.1, s: 0.55 + (i % 4) * 0.13, color: land.leaf });
    for (let i = 0; i < 36; i++) { const k = i % 2 ? 1 : -1; bits.grass.put(k * (i < 16 ? 3.5 + (i % 3) * 0.16 : 5 + ((i * 7) % 11) * 1.4), 0, i < 16 ? 3 - i * 1.6 : -23 - ((i * 5) % 9) * 1.5, { ry: i, s: 0.35 + (i % 4) * 0.11, color: land.leaf }); }
    // Rastrojo que cruza a botes, según empuja el viento.
    const roll = (time * 0.085) % 1;
    const far = -11 + roll * 22 + Math.sin(time * 0.9) * 0.5;
    bits.weed.put(far, 0.5 + Math.abs(Math.sin(far * 0.85)) ** 1.5 * 0.55, -12 + Math.sin(far * 0.4), { rz: -far * 1.7, rx: Math.sin(far) * 0.4, s: 1.05 });
    bits.gate.put(0, 0, GATE, { s: 1.12 });
  }

  /** El cartel gira sobre sus cadenas y enseña el dibujo. */
  private board(time: number) {
    const { world: { bits }, duel, flip } = this;
    const pose = { rx: Math.PI * (1 - flip), rz: Math.sin(time * 1.1) * 0.02 + Math.sin(time * 1.9) * 0.012, s: 1.24 };
    bits.board.put(0, 4.05, GATE, pose);
    bits.back.put(0, 4.05, GATE, pose);
    if (duel.sign && flip > 0.12) bits[duel.sign === 'cactus' ? 'cactusSign' : duel.sign].put(0, 4.05, GATE, pose);
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    if (chisel(3) && !this.pie && this.duel.phase === 'wait') this.expect();
    const { world, time, duel, tito, rival, palm, lean } = this;
    const { bits } = world;
    const dt = clamp(time - this.drawn, 0, 0.05);
    this.drawn = time;
    const lamp = world.begin(Math.max(0, this.place - 1) % 4, this.place % 4, this.mix, time);
    this.street(time, lamp);
    this.board(time);
    const { phase, clock } = duel;
    const tense = phase === 'show' ? 1 : phase === 'wait' ? 0.45 + smooth(clock) * 0.35 : 0;
    // Entra andando desde la acera, frena y se encara.
    const { walk } = this;
    const pace = smooth(Math.min(1, walk * 3.2));
    rival.group.position.x = 0.7 + walk ** 1.35 * 4;
    rival.pose(time, dt, { walk: pace, tense, heading: pace > 0.3 ? -Math.PI / 2 : 0, greet: this.since - 1.05, home: Math.PI }, palm.foe);
    tito.group.position.x = HERE + lean * 1.1;
    for (const { position } of [tito.group, rival.group]) position.y = level(position.x, position.z) - 0.008;
    tito.group.position.y -= 0.026; // pisa el borde de la rodada
    tito.pose(time, dt, { tense, side: lean, heading: -0.12 }, palm.me);
    const idle = (who: Duelist) => who.thrown > 0.95 && who.fallen > 9 && (who.struck > 0.9);
    const hold = (who: Duelist, at: Vector3, gold: boolean) => {
      const k = smooth((who.thrown - 0.95) / 0.25);
      bits[gold ? 'gold' : 'tart'].put(at.x, at.y + 0.012, at.z, { s: PIE * k, rx: Math.sin(time * 1.7) * 0.05, ry: 1 });
    };
    if (idle(tito) && phase !== 'over') hold(tito, palm.me, duel.golden && phase !== 'ko');
    if (idle(rival) && phase !== 'ko') hold(rival, palm.foe, false);
    if (this.pie) this.fly(this.pie);
    world.flush();
    this.dust.render();
    this.crumbs.render();
    world.light(0, 0, -4);
    const jolt = this.shake.offset();
    const [jx, jy] = [jolt.x * 0.01, jolt.y * 0.01];
    if (this.show) {
      const a = Math.sin(time * 0.3) * 0.25;
      if (this.tall) world.aim(view, 46, [1.9 + a, 2.1, 6.6], [-0.1, 2.3, -3], true);
      else world.aim(view, 34, [-4.3 + a, 1.75, 5.4], [-1.75, 2.05, -2.2], true);
      return;
    }
    if (this.tall) world.aim(view, 58, [jx - 0.1, 3.3 + jy, 6.6], [jx * 0.5 + 0.1, 2.5, -5.4], true);
    else world.aim(view, 40, [0.6 + jx, 2.9 + jy, 6.6], [0.2 + jx * 0.5, 2.5, -5.4], true);
    this.overlay(ctx, view);
  }

  /** La tarta va en la mano mientras arma el brazo; después vuela girando hasta la cara. */
  private fly(pie: NonNullable<DueloAlSolScene['pie']>) {
    const { bits } = this.world;
    const { t, mine, gold, side, from } = pie;
    const [foe, at] = mine ? [this.rival, this.palm.me] : [this.tito, this.palm.foe];
    const kind = gold ? 'gold' : 'tart';
    const way = mine ? -1 : 1;
    if (t < 0.36) {
      from.set(at.x, at.y + 0.012, at.z);
      bits[kind].put(from.x, from.y, from.z, { s: PIE, rx: way * smooth(t / 0.36) * 1.1 });
      return;
    }
    const go = (t - 0.36) / 0.64;
    const goal = this.face(foe);
    const x = side ? HERE + side * 1.4 : goal.x;
    const z = side ? 4.4 : goal.z - way * 0.2;
    bits[kind].put(from.x + (x - from.x) * go, from.y + (goal.y - from.y) * go + Math.sin(go * Math.PI) * 0.42, from.z + (z - from.z) * go, { s: PIE, rx: way * (1.1 + go * 0.47), ry: go * 5 });
  }

  private overlay(ctx: CanvasRenderingContext2D, view: View) {
    const { duel, world, tall } = this;
    const plate = (value: string, x: number, y: number, size: number, color: string, back = PLATE) => {
      ctx.font = `600 ${size}px ${TYPE.family}, system-ui, sans-serif`;
      const w = Math.min(view.width - 16, ctx.measureText(value).width + size * 1.5);
      ctx.fillStyle = back;
      ctx.fillRect(x - w / 2, y - size * 0.85, w, size * 1.7);
      label(ctx, value, x, y + 1, size, color, TYPE);
    };
    if (this.smear > 0) this.cream(ctx, view);
    // Aguante del rival, sobre su cabeza.
    if (duel.phase !== 'intro' && duel.phase !== 'ko') {
      const head = world.project(view, 0.7, -0.12, FAR + 0.7);
      const { hp } = duel.rival;
      ctx.fillStyle = PLATE;
      ctx.fillRect(head.x - hp * 11 - 3, head.y - 6, hp * 22 + 6, 12);
      for (let i = 0; i < hp; i++) { ctx.fillStyle = i < duel.hp ? '#d8543c' : 'rgb(240 228 204 / .2)'; ctx.fillRect(head.x - hp * 11 + i * 22 + 1.5, head.y - 3, 19, 6); }
    }
    if (duel.phase === 'intro') {
      const t = clamp(Math.min(duel.clock * 3.4, (1.9 - duel.clock) * 4), 0, 1);
      const w = Math.min(view.width - 40, 380);
      const y = view.height * (tall ? 0.27 : 0.8);
      const x = view.width / 2 - w / 2;
      ctx.globalAlpha = t;
      ctx.fillStyle = PLATE;
      ctx.fillRect(x, y - 58, w, 116);
      ctx.fillStyle = '#a83c24';
      ctx.fillRect(x, y - 58, 5, 116);
      label(ctx, duel.round % BOSS === BOSS - 1 ? 'El jefe' : 'Se busca', x + 26, y - 33, 18, GOLD, TYPE, 'left');
      label(ctx, duel.rival.name, x + 26, y - 1, 34, CREAM, TYPE, 'left');
      label(ctx, `«${duel.rival.phrase}»`, x + 26, y + 32, 19, 'rgb(240 228 204 / .75)', TYPE, 'left');
      ctx.globalAlpha = 1;
    }
    if (duel.phase === 'show' && (duel.sign === 'left' || duel.sign === 'right')) {
      const k = duel.sign === 'left' ? -1 : 1;
      const [x, y] = [k < 0 ? 52 : view.width - 52, view.height * 0.6];
      ctx.fillStyle = k < 0 ? '#1c5488' : '#a82c1c';
      ctx.fillRect(x - 36, y - 36, 72, 72);
      ctx.fillStyle = CREAM;
      ctx.beginPath();
      for (const [dx, dy] of [[17, 0], [-9, -18], [-9, 18]] as const) ctx.lineTo(x + dx * k, y + dy);
      ctx.fill();
    }
    this.notes.render(ctx, view.width / 2, view.height * (tall ? 0.76 : 0.87), tall ? 24 : 27, TYPE, true);
    if (duel.golden) plate('Tarta de oro lista', view.width / 2, view.height - view.bottom - 28, 19, GOLD);
    if (duel.phase === 'ko' && duel.clock > 0.5) plate('Fuera de combate', view.width / 2, view.height * 0.5, tall ? 30 : 36, GOLD);
    if (this.mix < 1 && this.place > 0) plate(PLACES[this.place % 4]!, view.width / 2, view.height * 0.19, 26, CREAM);
    const tip = duel.round > 1 ? '' : duel.phase === 'wait' && duel.round === 0 ? 'Quieto… espera a que salga la tarta' : duel.phase === 'show' ? (duel.sign === 'pie' ? 'Es la tarta: toca ya' : duel.sign === 'left' ? 'Toca a la izquierda' : duel.sign === 'right' ? 'Toca a la derecha' : 'No es la tarta: ni te muevas') : '';
    if (tip) plate(tip, view.width / 2, view.top + (this.api.party ? 60 : 28), 20, CREAM);
  }

  /** Nata que resbala por la pantalla: pegotes con volumen, no manchas planas. */
  private cream(ctx: CanvasRenderingContext2D, view: View) {
    const k = 1 - this.smear;
    const unit = Math.min(view.width, view.height);
    ctx.save();
    ctx.globalAlpha = clamp(this.smear * 1.7, 0, 1);
    ctx.shadowColor = 'rgb(30 18 10 / .5)';
    for (const { at: [u, v], r, seed } of SPLATS) {
      ctx.shadowBlur = unit * r * 0.2;
      ctx.shadowOffsetY = unit * r * 0.12;
      smear(ctx, seed, view.width * u, view.height * v + k * k * unit * 0.1 * (1 + (seed % 3)), unit * r, k * 0.35);
    }
    ctx.restore();
  }
}
