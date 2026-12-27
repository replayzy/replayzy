import { BaseScene, circle, clamp, damp, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { BAG } from './bag';
import { BOSS, Duel } from './duel';
import type { DuelEvent, Move } from './duel';
import { Duelist, LAND, MOODS, PLACES, Town } from './models';

const INK = '#2c1a14';
const CREAM = '#fff4dc';
const FAR = -5;
const GATE = -7.4;
const WHY = { early: '¡Te adelantaste!', late: '¡Muy lento!', wrong: '¡Por el otro lado!', fooled: '¡Era un señuelo!' } as const;
const SHIRTS = ['#5a8ad8', '#c84a6a', '#4a8a5a', '#e8b84a', '#8a5ab8'] as const;

/** Duelos a tartazos: cuando el cartel enseña la tarta, lanza; si enseña una flecha, esquiva; si no, quieto. */
export class DueloAlSolScene extends BaseScene {
  readonly duel: Duel;
  readonly world = new Town();
  private readonly show: boolean;
  private readonly sparks: Sparks;
  private readonly tito: Duelist;
  private rival!: Duelist;
  private readonly swing = { me: 0, foe: 0 };
  private readonly hit = { me: 0, foe: 0 };
  private readonly cream = { me: 0, foe: 0 };
  private lean = 0;
  private flip = 0;
  private down = 0;
  private side = 0;
  private walk = 0;
  private pie: { t: number; mine: boolean; gold: boolean; side: number } | null = null;
  private note = { text: '', color: '', t: 0 };
  private golds = 0;
  private place = 0;
  private mix = 1;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.duel = new Duel(api.seed, { life: api.upgrade('life'), slack: api.upgrade('slack') });
    this.sparks = new Sparks(this.world.scene, { max: 360 });
    const skin = BAG.skins.find(({ id }) => id === api.skin) ?? BAG.skins[0]!;
    this.tito = new Duelist('tito', '#3aa0a0', skin);
    this.tito.group.position.set(-0.6, 0, 1.6);
    this.tito.group.rotation.y = Math.PI;
    this.world.scene.add(this.tito.group);
    this.meet();
  }

  private get tall() { return this.api.view.height > this.api.view.width; }

  private meet() {
    if (this.rival) this.world.scene.remove(this.rival.group);
    const { duel } = this;
    this.rival = new Duelist(duel.rival.animal, SHIRTS[duel.round % SHIRTS.length]!);
    const boss = duel.round % BOSS === BOSS - 1;
    this.rival.group.scale.setScalar(boss ? 1.5 : 1.12);
    this.world.scene.add(this.rival.group);
    this.cream.foe = 0;
    this.down = 0;
    this.walk = 1;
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
    const say = (value: string, color: string, t = 1) => { this.note = { text: value, color, t }; };
    if (event.type === 'sign') api.play(event.sign === 'pie' ? 'lap' : 'tap', event.sign === 'pie' ? 1.3 : event.sign === 'left' || event.sign === 'right' ? 1.1 : 0.5);
    else if (event.type === 'hit') {
      this.swing.me = 1;
      this.pie = { t: 0, mine: true, gold: event.gold, side: 0 };
      if (event.gold) this.golds += 1;
      say(`${event.time < 0.3 ? '¡Relámpago!' : event.time < 0.45 ? '¡Rápido!' : '¡Tartazo!'} +${event.points}`, event.gold ? '#ffe04a' : '#ffffff');
      api.play('boost', event.gold ? 1.9 : 1.5);
    } else if (event.type === 'dodge') {
      this.swing.foe = 1;
      this.side = event.side === 'left' ? -1 : 1;
      this.pie = { t: 0, mine: false, gold: false, side: -this.side };
      say(`¡Esquivado! +${event.points}`, '#8af0ff');
      api.play('jump');
    } else if (event.type === 'hurt') {
      this.swing.foe = 1;
      this.pie = { t: 0, mine: false, gold: false, side: 0 };
      say(WHY[event.why], '#ff9a7a', 1.2);
      api.play('hit', 1.2);
    } else if (event.type === 'calm') say('Bien visto', '#d8ffb0', 0.6);
    else if (event.type === 'ko') api.play('win');
    else if (event.type === 'life') say('+1 tarta', '#ffb0c0', 1.4);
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
    this.end('¡Tartazo en toda la cara!', {
      delay: 1.9, score: duel.score, detail: duel.round < 2 ? 'Tarta: lanza. Flecha: esquiva hacia ese lado. Lo demás: ni te muevas.' : undefined,
      stats: [{ label: 'Duelos ganados', value: String(duel.round) }, ...(duel.fastest < 9 ? [{ label: 'Tu mejor reflejo', value: `${Math.round(duel.fastest * 1000)} ms` }] : []), { label: 'Mejor racha', value: String(duel.best) }],
      coins: 2 + duel.round * 4 + Math.floor(duel.hits / 3) + api.upgrade('coin') * 4,
      counts: { hits: duel.hits, wins: duel.round, dodges: duel.dodges, reach: duel.round, streak: duel.best, calm: duel.resisted, golds: this.golds },
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    const { duel, swing, hit, cream, pie } = this;
    const open = duel.sign !== null && duel.phase !== 'wait';
    this.flip = damp(this.flip, open ? 1 : 0, 16, dt);
    this.mix = Math.min(1, this.mix + dt * 0.8);
    this.walk = Math.max(0, this.walk - dt * 0.75);
    this.note.t -= dt;
    this.lean = damp(this.lean, this.side, 14, dt);
    if (Math.abs(this.lean) > 0.95) this.side = 0;
    swing.me = damp(swing.me, 0, 6, dt);
    swing.foe = damp(swing.foe, 0, 6, dt);
    hit.me = damp(hit.me, 0, 4, dt);
    hit.foe = damp(hit.foe, 0, 4, dt);
    cream.me = Math.max(0, cream.me - dt * 0.7);
    cream.foe = Math.max(0, cream.foe - dt * (duel.phase === 'ko' ? 0 : 0.6));
    if (duel.phase === 'ko' && duel.clock > 0.35) this.down = damp(this.down, 1, 7, dt);
    if (!pie) return;
    pie.t += dt * 3.2;
    if (pie.t < 1) return;
    this.pie = null;
    if (pie.side) return;
    this.api.play('hit', 1.4);
    this.shake.add(pie.mine ? 6 : 13);
    const at = pie.mine ? { x: 0.7, y: 2.2, z: FAR + 0.6 } : { x: -0.6, y: 2, z: 1.2 };
    this.sparks.burst(at.x, at.y, at.z, { count: pie.gold ? 50 : 30, color: pie.gold ? ['#ffe04a', '#ffffff'] : ['#ffffff', CREAM, '#ffb0a0'], speed: 6, size: 0.22, up: 4 });
    if (pie.mine) hit.foe = cream.foe = 1;
    else hit.me = cream.me = 1;
  }

  override hud() {
    const { duel } = this;
    return [{ label: 'Puntos', value: String(duel.score) }, { label: `Duelo ${duel.round + 1}`, value: duel.rival.name }, { label: 'Tartas', value: '●'.repeat(Math.max(0, duel.lives)) + '○'.repeat(duel.most - Math.max(0, duel.lives)), hot: duel.lives === 1 }];
  }

  private street(time: number) {
    const { world: { bits }, place, duel } = this;
    const land = LAND[place % 4]!;
    bits.sand.put(0, 0, 0, { color: land.sand });
    bits.road.put(0, 0, 0, { color: land.road });
    for (let i = 0; i < 12; i++) bits.track.put((i % 2 ? 1 : -1) * 0.9, 0, 4 - i * 2.6, { color: land.sand });
    for (let i = 0; i < 34; i++) bits.pebble.put(Math.sin(i * 7.7) * 3.4 + Math.sign(Math.sin(i * 7.7)) * 0.8, 0, 5 - i * 0.9, { ry: i, s: 0.6 + (i % 3) * 0.3, color: land.mesa });
    for (let i = 0; i < 8; i++) {
      const side = i % 2 ? 1 : -1;
      const z = -1 - (i >> 1) * 5.4;
      const s = 1 + (i % 3) * 0.08;
      bits.shop.put(side * 6.4, 0, z, { ry: -side * 1.571, color: land.walls[(i * 3 + (i >> 1)) % 4]!, sy: s });
      bits.porch.put(side * 6.4, 0, z, { ry: -side * 1.571 });
      if (place % 4 === 3) bits.lamp.put(side * 3.4, 2.3, z + 1.9, { s: 1 + Math.sin(time * 5 + i) * 0.08 });
      if (i % 3) bits.barrel.put(side * 3.5, 0, z + 2.5, { ry: i });
    }
    bits.tower.put(-6.8, 0, -23.5, { s: 1.15 });
    for (let i = 0; i < 6; i++) bits.mesa.put((i - 2.5) * 13, -0.4, -44 - (i % 2) * 7, { ry: i * 1.7, s: 1 + (i % 3) * 0.35, color: land.mesa });
    for (let i = 0; i < 10; i++) bits.cactus.put((i % 2 ? 1 : -1) * (9.5 + (i % 3) * 3), 0, -22 - i * 1.3, { ry: i, s: 1 + (i % 3) * 0.3 });
    bits.sun.put(this.tall ? 3 : 9, 13, -58);
    bits.halo.put(this.tall ? 3 : 9, 13, -58, { s: 1 + Math.sin(time * 1.5) * 0.03 });
    for (let i = 0; i < 6; i++) bits.cloud.put((((i * 9.7 + time * 0.5) % 60) + 60) % 60 - 30, 13 + (i % 3) * 3, -50, { s: 1.1 + (i % 2) * 0.5 });
    const roll = (time * 0.13) % 1;
    bits.weed.put(-9 + roll * 18, 0.55 + Math.abs(Math.sin(time * 4)) * 0.5, -13, { rz: -time * 4, s: 1.1 });
    bits.gate.put(0, 0, GATE, { s: 1.12 });
    // El cartel gira y enseña el dibujo.
    const turn = Math.PI * (1 - this.flip);
    const [y, z] = [4.05, GATE];
    const sway = Math.sin(time * 1.8) * 0.04;
    bits.board.put(0, y, z, { rx: turn, rz: sway, s: 1.2 });
    if (this.flip < 0.6) bits.back.put(0, y, z, { rx: turn, rz: sway, s: 1.2 });
    if (duel.sign && this.flip > 0.4) bits[duel.sign === 'cactus' ? 'cactusSign' : duel.sign].put(0, y, z, { rx: turn, rz: sway, s: 1.3 + Math.sin(time * 14) * 0.03 });
    if (duel.rival.dust && duel.phase !== 'intro' && duel.phase !== 'ko') for (let i = 0; i < 9; i++) {
      const t = (time * 0.45 + i / 9) % 1;
      bits.dust.put(-3.4 + t * 6.8, 3.75 + Math.sin(i * 2.3) * 0.75, z + 0.5 + (i % 2) * 0.3, { s: Math.sin(t * Math.PI) * 0.62 });
    }
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, time, duel, tito, rival, swing, hit, cream } = this;
    const { bits } = world;
    world.blend(MOODS[Math.max(0, this.place - 1) % 4]!, MOODS[this.place % 4]!, this.mix);
    world.begin();
    this.street(time);
    const spot = { x: 0.7 + this.walk * 3.2, z: FAR };
    rival.group.position.set(spot.x, Math.abs(Math.sin(this.walk * 16)) * 0.14 * Math.min(1, this.walk * 6), spot.z);
    rival.group.rotation.y = this.walk > 0.02 ? -1.1 * Math.min(1, this.walk * 5) : -0.08;
    rival.pose(time, swing.foe, hit.foe, 0, this.down);
    tito.group.position.x = -0.6 + this.lean * 1.25;
    tito.group.rotation.y = this.show ? 0.5 : Math.PI;
    tito.pose(time, swing.me, hit.me, -this.lean, 0);
    const big = rival.group.scale.x;
    if (cream.foe > 0.02 && this.down < 0.5) bits.splat.put(spot.x, 1.75 * big, spot.z + 0.55 * big, { s: Math.min(1, cream.foe * 2.4) * big, rx: -hit.foe * 0.6 });
    if (cream.me > 0.02 && this.show) bits.splat.put(tito.group.position.x + 0.3, 1.75, 2.2, { s: Math.min(1, cream.me * 2.4), ry: 0.5 });
    if (this.down > 0.3) for (let i = 0; i < 5; i++) bits.star.put(spot.x + Math.sin(time * 4 + i * 1.257) * 0.7, 1 + Math.sin(time * 3 + i) * 0.1, spot.z - 1.4 + Math.cos(time * 4 + i * 1.257) * 0.5, { s: 1.4 });
    if (this.pie) {
      const { t, mine, gold, side } = this.pie;
      const go = mine ? t : 1 - t;
      const [x0, x1] = [tito.group.position.x * (mine ? 1 : 0) + (mine ? 0.4 : side * 1.4 - 0.6), spot.x];
      bits[gold ? 'gold' : 'tart'].put(x0 + (x1 - x0) * go, 1.9 + Math.sin(t * Math.PI) * 1.1, 1.2 + (FAR - 1.2) * go, { rx: t * 9 * (mine ? -1 : 1), s: 1.25 });
    } else if (!this.show && duel.golden && duel.phase !== 'ko') bits.gold.put(tito.group.position.x - 0.45, 0.85 + Math.sin(time * 4) * 0.05, 1.45, { s: 0.9 });
    else if (duel.phase !== 'over') bits.tart.put(tito.group.position.x + (this.show ? 0.5 : -0.45), 0.7 + Math.sin(time * 2.4) * 0.03, this.show ? 1.75 : 1.5, { s: 0.85 });
    world.flush();
    this.sparks.render();
    world.light(0, 0, -4);
    const jolt = this.shake.offset();
    const [jx, jy] = [jolt.x * 0.012, jolt.y * 0.012];
    if (this.show) {
      const a = Math.sin(time * 0.35) * 0.5;
      world.aim(view, this.tall ? 48 : 38, [2.6 + a, 2.3, 7.4], [-0.1, 1.9, -1], true);
      return;
    }
    if (this.tall) world.aim(view, 58, [jx - 0.1, 3.3 + jy, 6.6], [jx * 0.5 + 0.1, 2.5, -5.4], true);
    else world.aim(view, 40, [0.6 + jx, 2.9 + jy, 6.6], [0.2 + jx * 0.5, 2.5, -5.4], true);
    this.overlay(ctx, view);
  }

  private overlay(ctx: CanvasRenderingContext2D, view: View) {
    const { duel, note, time, world } = this;
    const stamp = (value: string, x: number, y: number, size: number, color: string) => {
      ctx.lineJoin = 'round';
      ctx.lineWidth = size * 0.22;
      ctx.strokeStyle = INK;
      // Pintarlo antes deja puesta la fuente del juego para el borde.
      text(ctx, value, x, y, size, color);
      ctx.strokeText(value, x, y);
      text(ctx, value, x, y, size, color);
    };
    // Nata en la pantalla cuando te aciertan.
    if (this.cream.me > 0) {
      ctx.save();
      ctx.globalAlpha = clamp(this.cream.me * 1.6, 0, 1);
      const slide = (1 - this.cream.me) * 160;
      for (let i = 0; i < 9; i++) {
        const [x, y] = [view.width * (0.16 + ((i * 0.37) % 0.72)), view.height * (0.2 + ((i * 0.23) % 0.5)) + slide * (0.5 + (i % 3) * 0.4)];
        const r = Math.min(view.width, view.height) * (0.07 + (i % 4) * 0.022);
        circle(ctx, x, y, r, '#ffffff');
        circle(ctx, x + r * 0.7, y + r * 0.4, r * 0.55, '#ffffff');
        circle(ctx, x - r * 0.6, y + r * 0.5, r * 0.5, CREAM);
      }
      ctx.restore();
    }
    // Vidas del rival, sobre su cabeza.
    const head = world.project(view, 0.7, 3 * this.rival.group.scale.x * 0.92, FAR);
    if (duel.phase !== 'intro' && duel.phase !== 'ko') for (let i = 0; i < duel.rival.hp; i++) {
      const x = head.x + (i - (duel.rival.hp - 1) / 2) * 20;
      circle(ctx, x, head.y, 8.5, INK);
      circle(ctx, x, head.y, 5.5, i < duel.hp ? '#ff5a4a' : '#8a7a70');
    }
    if (duel.phase === 'intro') {
      const t = clamp(Math.min(duel.clock * 3.4, (1.9 - duel.clock) * 4), 0, 1);
      const wide = Math.min(view.width - 40, 400);
      const y = view.height * (this.tall ? 0.25 : 0.79) + (1 - t) * (this.tall ? -60 : 60);
      ctx.save();
      ctx.globalAlpha = t;
      roundRect(ctx, view.width / 2 - wide / 2, y - 64, wide, 128, 10, INK);
      roundRect(ctx, view.width / 2 - wide / 2 + 5, y - 59, wide - 10, 118, 7, '#f4dcae');
      text(ctx, duel.round % BOSS === BOSS - 1 ? 'EL JEFE' : 'SE BUSCA', view.width / 2, y - 36, 19, '#b5472a');
      text(ctx, duel.rival.name, view.width / 2, y + 1, Math.min(34, wide / (duel.rival.name.length * 0.62)), INK);
      text(ctx, `«${duel.rival.phrase}»`, view.width / 2, y + 36, 17, '#7a4a30');
      ctx.restore();
    }
    if (duel.phase === 'show' && (duel.sign === 'left' || duel.sign === 'right')) {
      const x = duel.sign === 'left' ? 54 : view.width - 54;
      const y = view.height * 0.6;
      circle(ctx, x, y, 38 + Math.sin(time * 20) * 3, duel.sign === 'left' ? '#2a8ad8' : '#e8483a');
      const k = duel.sign === 'left' ? -1 : 1;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      for (const [dx, dy] of [[18, 0], [-8, -19], [-8, 19]] as const) ctx.lineTo(x + dx * k, y + dy);
      ctx.fill();
    }
    if (note.t > 0) stamp(note.text, view.width / 2, view.height * 0.6 - (1 - note.t) * 26, Math.min(36, view.width / (note.text.length * 0.66)), note.color);
    if (duel.golden) stamp('¡Tarta de oro!', view.width / 2, view.height - view.bottom - 26, 20, '#ffe04a');
    if (duel.phase === 'ko' && duel.clock > 0.4) stamp('¡Fuera de combate!', view.width / 2, view.height * 0.3, Math.min(40, view.width / 12), '#ffe04a');
    if (this.mix < 1 && this.place > 0) stamp(PLACES[this.place % 4]!, view.width / 2, view.height * 0.2, 30, CREAM);
    const tip = duel.round > 1 ? '' : duel.phase === 'wait' && duel.round === 0 ? 'Quieto… espera a que salga la tarta' : duel.phase === 'show' ? (duel.sign === 'pie' ? '¡Tarta! ¡Toca ya!' : duel.sign === 'left' ? '¡Toca a la izquierda!' : duel.sign === 'right' ? '¡Toca a la derecha!' : 'No es la tarta: ni te muevas') : '';
    if (!tip) return;
    const span = Math.min(view.width - 16, tip.length * 10.4 + 36);
    const y = view.top + (this.api.party ? 60 : 26);
    roundRect(ctx, view.width / 2 - span / 2, y - 19, span, 38, 19, INK);
    roundRect(ctx, view.width / 2 - span / 2 + 3, y - 16, span - 6, 32, 16, CREAM);
    text(ctx, tip, view.width / 2, y + 1, Math.min(17, (span - 26) / (tip.length * 0.58)), INK);
  }
}
