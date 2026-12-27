import { BaseScene, clamp, damp, roundRect, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';
import { Sparks } from '@/game-kit/three';
import { CARDS, FAR, Garden, GUN, HALF, PESTS, PLOTS, plotX } from './garden';
import type { Card, GardenEvent } from './garden';
import { Field, LANDS, MOODS, Scarecrow } from './models';

const INK = '#2e2413';
const CREAM = '#f7ecca';
const TIMES = ['Mañana', 'Atardecer', 'Noche', 'Primavera'] as const;
const CARD_COLOR: Record<Card, string> = { triple: '#5f9a3a', fast: '#e8952e', big: '#c89a2e', pierce: '#d9402b', ice: '#3f9fd0', hedgehog: '#8a5a34', fence: '#a8703f', water: '#3f7fd0' };

/** Un espantapájaros con tirachinas defiende seis hortalizas. */
export class HuertoAsediadoScene extends BaseScene {
  readonly garden: Garden;
  readonly world = new Field();
  private readonly hero: Scarecrow;
  private readonly sparks = new Sparks(this.world.scene, { max: 260 });
  private readonly show: boolean;
  private pick = 0;
  private deal = 0;
  private banner = 0;
  private tint = 0;

  constructor(api: SceneApi, show = false) {
    super(api);
    this.show = show;
    this.garden = new Garden(api.seed, Object.fromEntries(['power', 'rate', 'fence', 'cards', 'seeds'].map((id) => [id, api.upgrade(id)])));
    this.hero = new Scarecrow(api.skin);
    this.world.scene.add(this.hero.group);
  }

  /** Dónde cae cada carta: en fila si cabe, en columna si no. */
  private spots() {
    const { width, height, top } = this.api.view;
    const many = this.garden.choices?.length ?? 0;
    const tall = height > width;
    const [w, h] = tall ? [Math.min(width - 40, 360), 92] : [Math.min(200, (width - 60) / many - 14), 210];
    return Array.from({ length: many }, (_, i) => tall ? { x: (width - w) / 2, y: Math.max(top + 150, height * 0.27) + i * (h + 12), w, h } : { x: width / 2 + (i - many / 2) * (w + 14) + 7, y: Math.max(top + 120, height * 0.36), w, h });
  }

  protected pointer({ type, x, y }: PointerInput) {
    const { garden } = this;
    if (garden.choices) {
      const over = this.spots().findIndex((spot) => x > spot.x && x < spot.x + spot.w && y > spot.y && y < spot.y + spot.h);
      if (over >= 0) this.pick = over;
      // La partida estaba en marcha: medio segundo para no elegir sin querer.
      if (type === 'down' && over >= 0 && this.deal > 0.5) garden.choose(over);
      return;
    }
    if (type !== 'down' && type !== 'move') return;
    const spot = this.world.floorAt(this.api.view, x, y, 0.8);
    if (spot) garden.aimAt(spot.x, spot.z);
    else garden.aimAt((x / this.api.view.width - 0.5) * 26, FAR);
  }

  protected action(action: string, down: boolean) {
    const { choices } = this.garden;
    if (!down || !choices) return;
    if (action === 'left' || action === 'right') this.pick = (this.pick + (action === 'left' ? choices.length - 1 : 1)) % choices.length;
    else if (this.deal > 0.5) this.garden.choose(this.pick);
  }

  private autopilot() {
    const { garden } = this;
    if (garden.choices) garden.choose(0);
    const near = garden.pests.filter((pest) => !pest.hidden).toSorted((a, b) => b.z - a.z)[0];
    if (near) garden.angle = damp(garden.angle, Math.atan2(near.x - GUN.x, GUN.z - near.z), 9, 1 / 60);
  }

  protected step(dt: number) {
    const { garden, api } = this;
    if (this.show) this.autopilot();
    const turn = Number(api.isHeld('right')) - Number(api.isHeld('left'));
    if (turn && !garden.choices) garden.turn(turn * 1.7 * dt);
    this.deal = garden.choices ? this.deal + dt : 0;
    garden.step(dt);
    this.score = garden.score;
    for (const event of garden.events.splice(0)) this.react(event);
  }

  private react({ type, x, z, kind, value = 0, card }: GardenEvent) {
    const { api, sparks, garden } = this;
    const burst = (count: number, color: string[], speed = 4, up = 4, y = 0.8) => sparks.burst(x, y, z, { count, color, speed, size: 0.2, up });
    const pop = (message: string, color = '#fff', size = 28) => {
      const spot = this.world.project(api.view, x, 2, z);
      this.popups.add(clamp(spot.x, 80, api.view.width - 80), spot.y, message, color, size);
    };
    if (type === 'shot') api.play('tap', garden.level.big ? 0.8 : 1.5);
    else if (type === 'hit') { api.play('bounce', 1.7); burst(3, ['#a6cf5a', '#5f9a3a'], 3, 3); }
    else if (type === 'down') {
      api.play(kind === 'boss' ? 'win' : 'catch', 0.8 + this.rng() * 0.4);
      pop(`+${value}`, '#ffe9a0', kind === 'boss' ? 54 : 26);
      burst(kind === 'boss' ? 70 : 12, ['#f7ecca', '#f2bf33', '#ffffff'], kind === 'boss' ? 10 : 5, 6);
      if (kind === 'boss') this.shake.add(16);
    } else if (type === 'bite') { api.play('hit'); this.shake.add(13); pop('¡Ñam!', '#ffb0a0', 40); burst(26, ['#5f9a3a', '#a6cf5a', '#8a5a34'], 6, 7); }
    else if (type === 'fence') { api.play('hit', 1.4); this.shake.add(6); pop('¡La valla aguanta!', '#ffe9a0'); burst(16, ['#ffffff', '#e8d8c0'], 6, 6); }
    else if (type === 'wave') { this.banner = 2; if (value > 1) api.play('lap'); }
    else if (type === 'boss') { api.play('hit', 0.5); this.shake.add(10); this.popups.add(api.view.width / 2, api.view.height * 0.42, '¡El Topo Rey!', '#ffb0a0', 46); }
    else if (type === 'cards') { api.play('win'); this.pick = 0; }
    else if (type === 'card') { api.play('boost'); if (card === 'water' || card === 'fence') for (let i = 0; i < PLOTS; i++) sparks.burst(plotX(i), 1, 0, { count: 8, color: card === 'water' ? ['#7fd8ff', '#ffffff'] : ['#ffffff', '#e8d8c0'], speed: 3, size: 0.18, up: 5 }); }
    else if (type === 'roll') api.play('jump', 0.7);
    else if (type === 'over') this.finale();
  }

  private finale() {
    const { counts, score, wave } = this.garden;
    this.end('Se comieron el huerto', {
      delay: 1, score, coins: counts.seeds, counts: { pests: counts.pests, waves: counts.waves, crows: counts.crows, bosses: counts.bosses, perfect: counts.perfect, wave },
      detail: wave < 4 ? 'Apunta primero a quien esté más cerca de las hortalizas.' : undefined,
      stats: [{ label: 'Oleada', value: String(wave) }, { label: 'Bichos espantados', value: String(counts.pests) }, { label: 'Semillas', value: String(counts.seeds) }],
    });
  }

  override update(dt: number) {
    super.update(dt);
    this.sparks.update(dt);
    this.banner = Math.max(0, this.banner - dt);
    this.tint = damp(this.tint, Math.floor((this.garden.wave - 1) / 4), 1.6, dt);
  }

  override hud() {
    const { alive, wave } = this.garden;
    return [...this.scoreHud(), { label: 'Oleada', value: String(wave) }, { label: 'Huerto', value: `${alive}/${PLOTS}`, hot: alive < 3 }];
  }

  private farm(time: number) {
    const { bits, crops } = this.world;
    const land = LANDS[Math.round(this.tint) % 4]!;
    for (let i = 0; i < 24; i++) bits.floor.put(0, 0, 10 - i * 3, { color: land.grass[i % 2]! });
    this.garden.plots.forEach((plot, i) => {
      const x = plotX(i);
      bits.soil.put(x, 0, -13.8, { color: land.soil });
      for (let k = 0; k < 11; k++) bits.sprout.put(x, 0.24, -3 - k * 2.2, { s: 0.9 + ((k * 7 + i * 3) % 5) * 0.1, ry: k * 1.3, rz: Math.sin(time * 2 + k + i) * 0.1 });
      bits.bed.put(x, 0.05, 0, { color: land.soil });
      if (plot.alive) crops[i]!.put(x, 0.15, 0, { s: 0.95, rz: Math.sin(time * 2 + i) * 0.05, sy: 0.95 + Math.sin(time * 3 + i) * 0.03 });
      if (plot.fence && plot.alive) for (let k = -2; k <= 2; k++) bits.picket.put(x + k * 0.32, 0, -0.85, { s: 0.9, color: '#ffffff' });
    });
    for (const side of [-1, 1]) for (let i = 0; i < 9; i++) bits.post.put(side * (HALF + 1.7), 0, 3 - i * 4, { ry: Math.PI / 2 });
    for (let i = 0; i < 26; i++) {
      const [side, d] = [i % 2 ? 1 : -1, (i * 37) % 41];
      const x = side * (HALF + 4.5 + ((i * 53) % 13));
      if (i % 3 === 0) bits.bush.put(x, 0, 4 - d, { color: land.tree, ry: i });
      else bits.tree.put(x, 0, 2 - d, { color: land.tree, s: 0.8 + ((i * 17) % 7) * 0.09, ry: i, rz: Math.sin(time + i) * 0.015 });
    }
    for (let i = 0; i < 7; i++) bits.hill.put(-33 + i * 11, -1.6, -46 - (i % 2) * 5, { color: land.grass[i % 2]!, s: 1 + (i % 3) * 0.2 });
    bits.barn.put(-9.5, 0, -30, { ry: 0.45 });
    bits.mill.put(9, 0, -32);
    for (let i = 0; i < 4; i++) bits.blade.put(9, 5, -30.8, { rz: time * 0.7 + (i * Math.PI) / 2 });
    if (Math.round(this.tint) % 4 === 2) bits.moon.put(7, 13, -52);
  }

  private creatures(time: number) {
    const { bits, bugs } = this.world;
    const { garden } = this;
    for (const pest of garden.pests) {
      const { x, z, phase, kind, hurt } = pest;
      const face = clamp((plotX(pest.plot) - x) * 0.25, -0.5, 0.5);
      const s = 1.1 + hurt * 0.12;
      const color = pest.slow > 0 ? '#9adcff' : hurt > 0.6 ? '#ffb8a8' : '#ffffff';
      if (pest.hidden) {
        bits.mound.put(x, 0, z, { ry: phase, s: 1 + Math.sin(time * 18) * 0.06 });
        continue;
      }
      const hop = Math.abs(Math.sin(time * 3.5 + phase / 2 + Math.PI / 4));
      const y = kind === 'crow' ? 1.6 + Math.sin(time * 4 + phase) * 0.25 : kind === 'rabbit' ? hop * 0.7 : kind === 'boss' ? Math.abs(Math.sin(time * 3)) * 0.2 : 0;
      bugs[kind].put(x, y, z, { ry: face, rz: kind === 'boss' ? Math.sin(time * 3) * 0.08 : kind === 'beetle' ? Math.sin(time * 9 + phase) * 0.04 : 0, rx: kind === 'rabbit' ? 0.25 - hop * 0.4 : 0, s, sz: s * (kind === 'snail' ? 1 + Math.sin(time * 5 + phase) * 0.1 : 1), color });
      if (kind === 'crow') for (const k of [0, 1]) bits.wing.put(x + (k ? -0.2 : 0.2), y + 0.15, z, { ry: k ? Math.PI : 0, rz: Math.sin(time * 14 + phase) * 0.75, s });
      if (kind === 'mole') bits.mound.put(x, -0.25, z - 0.2, { ry: phase, s: 0.95 });
      if (pest.hp < pest.max && pest.hp > 0 && (kind === 'boss' || kind === 'beetle' || kind === 'mole')) {
        const w = PESTS[kind].r * 1.7;
        const top = kind === 'boss' ? 4.2 : 2.1;
        bits.bar.put(x - w / 2 - 0.06, top, z + 0.4, { sx: w + 0.12, sy: 1.6, color: INK });
        bits.bar.put(x - w / 2, top, z + 0.47, { sx: (w * pest.hp) / pest.max, color: '#e8392f' });
      }
    }
    const { big, ice, pierce } = garden.level;
    for (const pea of garden.peas) bits.pea.put(pea.x, 1.1 + clamp((GUN.z - pea.z) / 8, 0, 1) * -0.1, pea.z, { s: 1 + big * 0.35, color: ice ? '#8fe0ff' : pierce ? '#ff6a3a' : '#7fd84a' });
    if (garden.hog) bits.hog.put(garden.hog.x, 0.8, garden.hog.z, { rz: -garden.hog.x * 1.3 });
    if (!this.show && !garden.choices && !garden.over) for (let i = 1; i < 13; i++) {
      const far = 1.6 + i * 1.15 + ((time * 2) % 1.15);
      bits.aim.put(Math.sin(garden.angle) * far, 0.95, GUN.z - Math.cos(garden.angle) * far, { color: '#ffffff', s: 1.1 - i * 0.05 });
    }
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { world, garden, time } = this;
    const zone = Math.floor(this.tint);
    world.blend(MOODS[zone % 4]!, MOODS[(zone + 1) % 4]!, this.tint - zone);
    const { group, sling } = this.hero;
    group.position.set(GUN.x, 0, GUN.z);
    group.rotation.set(0, Math.PI - garden.angle * 0.8, Math.sin(time * 1.8) * 0.03);
    sling.position.z = 0.85 - garden.kick * 0.25;
    sling.rotation.y = -garden.angle * 0.2;
    world.begin();
    this.farm(time);
    this.creatures(time);
    world.flush();
    this.sparks.render();
    const jolt = this.shake.offset();
    const [jx, jy] = [jolt.x * 0.02, jolt.y * 0.02];
    world.light(0, 0, -7);
    const tall = view.height > view.width;
    if (this.show) {
      if (tall) world.aim(view, 46, [4.2, 3.6, -5.4], [0.2, 1.1, 1.2]);
      else world.aim(view, 40, [4.6, 3.2, -5.8], [2.4, 1.3, 1.4]);
      return;
    }
    if (tall) world.aim(view, 52, [jx, 12.6 + jy, 13.2], [jx, 0, -8.6]);
    else world.aim(view, 42, [jx, 8.6 + jy, 14], [jx, 0.3, -5.6]);
    if (garden.choices) this.cards(ctx, view);
    else if (this.banner > 0) {
      const y = view.height * 0.32;
      ctx.globalAlpha = clamp(this.banner * 2, 0, 1);
      text(ctx, `Oleada ${garden.wave}`, view.width / 2, y, 54, '#fff');
      text(ctx, garden.wave === 1 ? 'Apunta: los guisantes salen solos' : garden.wave % 4 === 0 ? 'Algo grande escarba al fondo…' : TIMES[Math.floor((garden.wave - 1) / 4) % 4]!, view.width / 2, y + 42, 22, '#fff');
      ctx.globalAlpha = 1;
    }
    this.popups.render(ctx);
  }

  private cards(ctx: CanvasRenderingContext2D, { width, height }: View) {
    const { garden, deal } = this;
    ctx.fillStyle = `rgba(46,36,19,${clamp(deal * 2, 0, 1) * 0.5})`;
    ctx.fillRect(0, 0, width, height);
    const spots = this.spots();
    text(ctx, '¡Huerto a salvo!', width / 2, spots[0]!.y - 58, 38, '#fff');
    text(ctx, 'Elige una mejora', width / 2, spots[0]!.y - 24, 20, '#ffe9a0');
    garden.choices!.forEach((card, i) => {
      const { x, y, w, h } = spots[i]!;
      const rise = (1 - clamp(deal * 4 - i * 0.5, 0, 1)) * 40;
      const on = i === this.pick;
      const color = CARD_COLOR[card];
      const tall = h > w;
      roundRect(ctx, x - 5, y + rise - 5, w + 10, h + 10, 12, on ? '#ffd23f' : INK);
      roundRect(ctx, x, y + rise, w, h, 8, CREAM);
      if (tall) roundRect(ctx, x, y + rise, w, 98, 8, color);
      else roundRect(ctx, x, y + rise, 88, h, 8, color);
      icon(ctx, card, tall ? x + w / 2 : x + 44, y + rise + (tall ? 49 : h / 2));
      const { name, hint } = CARDS[card];
      if (tall) {
        text(ctx, name, x + w / 2, y + rise + 122, Math.min(19, (w - 14) / (name.length * 0.62)), INK);
        const words = hint.split(' ');
        const half = Math.ceil(words.length / 2);
        for (const [n, part] of [words.slice(0, half), words.slice(half)].entries()) text(ctx, part.join(' '), x + w / 2, y + rise + 152 + n * 20, 13, '#6a5538');
        if (garden.level[card] > 0 && card !== 'water' && card !== 'fence') text(ctx, `Nivel ${garden.level[card] + 1}`, x + w / 2, y + rise + 196, 12, color);
      } else {
        const middle = x + 88 + (w - 88) / 2;
        text(ctx, name, middle, y + rise + 32, Math.min(20, (w - 104) / (name.length * 0.62)), INK);
        text(ctx, hint, middle, y + rise + 60, Math.min(13, (w - 104) / (hint.length * 0.58)), '#6a5538');
      }
    });
  }
}

/** Dibujos sencillos para las cartas, centrados en (x, y). */
function icon(ctx: CanvasRenderingContext2D, card: Card, x: number, y: number) {
  const dot = (dx: number, dy: number, r: number, color: string, ry = r) => {
    ctx.beginPath();
    ctx.ellipse(x + dx, y + dy, r, ry, 0, 0, 7);
    ctx.fillStyle = color;
    ctx.fill();
  };
  const shape = (points: readonly (readonly [number, number])[], color: string) => {
    ctx.beginPath();
    for (const [dx, dy] of points) ctx.lineTo(x + dx, y + dy);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };
  if (card === 'triple') for (const dx of [-20, 0, 20]) dot(dx, 0, 11, '#b8f07a');
  else if (card === 'fast') shape([[6, -28], [-16, 5], [-2, 5], [-7, 28], [17, -7], [3, -7]], '#fff3b0');
  else if (card === 'big') { dot(0, 0, 25, '#ffe9a0'); dot(-7, -8, 7, '#ffffff'); }
  else if (card === 'pierce') { shape([[-26, 16], [-6, -14], [16, -16], [14, 4], [-6, 12]], '#ffb03a'); shape([[14, -14], [28, -24], [24, -8]], '#7fc84a'); }
  else if (card === 'ice') { for (let i = 0; i < 6; i++) dot(Math.cos(i * 1.047) * 19, Math.sin(i * 1.047) * 19, 6, '#e8faff'); dot(0, 0, 12, '#ffffff'); }
  else if (card === 'hedgehog') { shape(Array.from({ length: 24 }, (_, i) => [Math.cos(i * 0.262) * (i % 2 ? 18 : 28), Math.sin(i * 0.262) * (i % 2 ? 16 : 24)] as const), '#f4dca0'); dot(16, 6, 9, '#c89060'); dot(18, 2, 3, INK); }
  else if (card === 'fence') { for (const dx of [-22, 0, 22]) shape([[dx - 8, 24], [dx - 8, -14], [dx, -26], [dx + 8, -14], [dx + 8, 24]], '#ffffff'); ctx.fillStyle = '#e8d8c0'; ctx.fillRect(x - 32, y - 4, 64, 8); }
  else { shape([[0, -28], [18, 4], [-18, 4]], '#a8e4ff'); dot(0, 8, 19, '#a8e4ff'); dot(-7, 8, 5, '#ffffff'); }
}
