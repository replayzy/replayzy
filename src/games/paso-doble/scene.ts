import { circle, clamp, damp, glow, Particles, roundRect, Shake, TAU } from '@/game-kit';
import type { Scene, SceneApi, View } from '@/game-kit';
import { LEVELS } from './levels';
import type { LevelSource } from './levels';
import { parseLevel, PLAYER, spawn, step, TILE } from './sim';
import type { Level, PlayerState } from './sim';

const CYAN = '#1ad4f5';
const CORAL = '#ff3b5c';
const RESPAWN = 0.55;
const EXIT_TIME = 0.7;

export class PasoDobleScene implements Scene {
  private readonly api: SceneApi;
  private readonly source: LevelSource;
  private readonly level: Level;
  private readonly particles = new Particles(600);
  private readonly shake: Shake;
  private player: PlayerState;
  private camera = { x: 0, y: 0 };
  private cameraReady = false;
  /** 0 = mundo cian, 1 = mundo coral; se anima al cambiar. */
  private blend = 0;
  private time = 0;
  private deaths = 0;
  private respawn = 0;
  private exiting = 0;
  private facing = 1;
  private squash = 0;
  private clock = 0;

  constructor(api: SceneApi) {
    this.api = api;
    this.source = LEVELS.find((level) => level.id === api.level) ?? LEVELS[0]!;
    this.level = parseLevel(this.source);
    this.player = spawn(this.level);
    this.shake = new Shake(!api.reducedMotion);
  }

  update(dt: number) {
    this.clock += dt;
    this.particles.update(dt);
    this.shake.update(dt);
    this.squash = Math.max(0, this.squash - dt * 5);
    this.blend = damp(this.blend, this.player.world === 'A' ? 0 : 1, 16, dt);
    this.follow(dt);
    if (this.exiting > 0) {
      this.exiting += dt;
      if (this.exiting > EXIT_TIME) this.finish();
      return;
    }
    if (this.respawn > 0) {
      this.respawn -= dt;
      if (this.respawn <= 0) this.restart();
      return;
    }
    this.time += dt;
    const move = Number(this.api.isHeld('right')) - Number(this.api.isHeld('left'));
    if (move !== 0) this.facing = move;
    this.player = step(this.level, this.player, { move, jump: this.api.isHeld('jump') }, dt);
    this.readEvent();
  }

  private readEvent() {
    const p = this.player;
    const color = p.world === 'A' ? CYAN : CORAL;
    const feet = p.y + PLAYER.height / 2;
    switch (p.event) {
      case 'jump':
        this.squash = -0.8;
        this.api.play('jump', p.world === 'A' ? 1 : 1.25);
        this.particles.burst(p.x, feet, { count: 10, color, speed: 150, size: 5, life: 0.4 });
        break;
      case 'land':
        this.squash = 1;
        this.particles.burst(p.x, feet, { count: 6, color: '#fff', speed: 90, size: 3, life: 0.3 });
        break;
      case 'crystal':
        this.api.play('coin');
        this.particles.burst(p.x, p.y, { count: 24, color: ['#ffe08a', '#fff'], speed: 240 });
        break;
      case 'dead':
        this.deaths += 1;
        this.respawn = RESPAWN;
        this.api.play('hit');
        this.shake.add(9);
        this.particles.burst(p.x, Math.min(p.y, this.level.height * TILE - 10), { count: 30, color: [CYAN, CORAL, '#fff'], speed: 340, size: 6, life: 0.7 });
        break;
      case 'exit':
        this.exiting = 0.01;
        this.api.play('catch');
        this.particles.burst(p.x, p.y, { count: 30, color: [CYAN, CORAL, '#ffe08a'], speed: 260, size: 5, life: 0.8 });
        break;
    }
  }

  private restart() {
    this.player = spawn(this.level);
    this.time = 0;
  }

  private follow(dt: number) {
    const { view } = this.api;
    const worldW = this.level.width * TILE;
    const worldH = this.level.height * TILE;
    const usable = view.height - view.top - view.bottom;
    const goalX = worldW <= view.width ? (worldW - view.width) / 2 : clamp(this.player.x - view.width / 2 + this.facing * 60, 0, worldW - view.width);
    // En vertical el mundo se apoya sobre los botones táctiles.
    const floor = worldH - view.height + view.bottom;
    const goalY = worldH <= usable ? floor : clamp(this.player.y - view.top - usable * 0.55, -view.top, floor);
    if (!this.cameraReady) {
      this.camera = { x: goalX, y: goalY };
      this.cameraReady = true;
    }
    this.camera.x = damp(this.camera.x, goalX, 5, dt);
    this.camera.y = damp(this.camera.y, goalY, 5, dt);
  }

  private finish() {
    const inTime = this.time <= this.source.par;
    const { crystal, jumps } = this.player;
    this.api.finish({
      outcome: 'won',
      headline: this.source.id === LEVELS.at(-1)?.id ? '¡Has bailado con los dos mundos!' : `Nivel ${this.source.name} superado`,
      detail: crystal && inTime ? undefined : `Te falta: ${[!crystal && 'coger el cristal', !inTime && `bajar de ${this.source.par} s`].filter(Boolean).join(' y ')}.`,
      stars: 1 + Number(crystal) + Number(inTime),
      stats: [
        { label: 'Tiempo', value: `${this.time.toFixed(1)} s` },
        { label: 'Saltos', value: String(jumps) },
        { label: 'Caídas', value: String(this.deaths) },
      ],
    });
  }

  hud() {
    const late = this.time > this.source.par;
    return [
      { label: 'Nivel', value: this.source.name },
      { label: 'Tiempo', value: `${this.time.toFixed(1)}/${this.source.par}`, hot: !late },
      { label: 'Cristal', value: this.player.crystal ? 'Sí' : 'No', hot: this.player.crystal },
      { label: 'Caídas', value: String(this.deaths) },
    ];
  }

  render(ctx: CanvasRenderingContext2D, view: View) {
    this.renderBackground(ctx, view);
    ctx.translate(-this.camera.x, -this.camera.y);
    this.shake.apply(ctx);
    const first = Math.max(0, Math.floor(this.camera.x / TILE));
    const last = Math.min(this.level.width - 1, Math.ceil((this.camera.x + view.width) / TILE));
    for (let row = 0; row < this.level.height; row++) {
      for (let col = first; col <= last; col++) this.renderTile(ctx, col, row);
    }
    // El suelo continúa hacia abajo y a los lados para que no se vea el borde del mapa.
    this.renderEdges(ctx, view);
    this.renderExit(ctx);
    const { crystal } = this.level;
    if (crystal && !this.player.crystal) this.renderCrystal(ctx, crystal.x, crystal.y);
    this.particles.render(ctx);
    if (this.respawn <= 0) this.renderPlayer(ctx);
  }

  private renderBackground(ctx: CanvasRenderingContext2D, view: View) {
    const hue = 205 + this.blend * 135;
    const sky = ctx.createLinearGradient(0, 0, 0, view.height);
    sky.addColorStop(0, `hsl(${hue} 48% 11%)`);
    sky.addColorStop(1, `hsl(${hue} 52% 21%)`);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, view.width, view.height);
    ctx.fillStyle = `hsl(${hue} 60% 60% / .06)`;
    for (let i = -1; i < 9; i++) {
      const x = i * 190 - ((this.camera.x * 0.25) % 190);
      const h = 170 + ((i * 97 + 400) % 150);
      ctx.beginPath();
      ctx.moveTo(x, view.height);
      ctx.lineTo(x + 95, view.height - h - view.bottom);
      ctx.lineTo(x + 190, view.height);
      ctx.fill();
    }
  }

  private renderTile(ctx: CanvasRenderingContext2D, col: number, row: number) {
    const tile = this.level.tiles[row]?.[col];
    const x = col * TILE;
    const y = row * TILE;
    if (tile === '#') {
      ctx.fillStyle = '#e9ecfa';
      ctx.fillRect(x, y, TILE + 0.5, TILE + 0.5);
      if (this.level.tiles[row - 1]?.[col] === '#') {
        ctx.fillStyle = '#c3c9e4';
        ctx.fillRect(x, y, TILE + 0.5, TILE + 0.5);
      } else {
        ctx.fillStyle = '#c3c9e4';
        ctx.fillRect(x, y + 10, TILE + 0.5, TILE - 9.5);
      }
    } else if (tile === 'A' || tile === 'B') {
      const solid = tile === 'A' ? 1 - this.blend : this.blend;
      const color = tile === 'A' ? CYAN : CORAL;
      const inset = 2 + (1 - solid) * 4;
      ctx.globalAlpha = 0.1 + solid * 0.9;
      roundRect(ctx, x + inset, y + inset, TILE - inset * 2, TILE - inset * 2, 8, color);
      // Forma además de color: los cian llevan un círculo y los coral, un aspa.
      ctx.globalAlpha = 0.25 + solid * 0.45;
      ctx.strokeStyle = solid > 0.5 ? '#fff' : color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (tile === 'A') ctx.arc(x + TILE / 2, y + TILE / 2, 7, 0, TAU);
      else {
        ctx.moveTo(x + 14, y + 14);
        ctx.lineTo(x + 26, y + 26);
        ctx.moveTo(x + 26, y + 14);
        ctx.lineTo(x + 14, y + 26);
      }
      ctx.stroke();
      ctx.globalAlpha = 0.35 + solid * 0.3;
      ctx.lineWidth = 2;
      ctx.strokeStyle = color;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 2, TILE - 4, TILE - 4, 8);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    } else if (tile === '^') {
      ctx.fillStyle = '#ffb52e';
      for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.moveTo(x + i * 20 + 1, y + TILE);
        ctx.lineTo(x + i * 20 + 10, y + 14);
        ctx.lineTo(x + i * 20 + 19, y + TILE);
        ctx.fill();
      }
    }
  }

  private renderEdges(ctx: CanvasRenderingContext2D, view: View) {
    const bottom = this.level.height * TILE;
    const base = this.level.tiles.at(-1) ?? '';
    ctx.fillStyle = '#c3c9e4';
    for (let col = 0; col < base.length; col++) if (base[col] === '#') ctx.fillRect(col * TILE, bottom - 1, TILE + 0.5, view.height);
    ctx.fillStyle = 'rgba(8,10,20,.75)';
    ctx.fillRect(-2000, this.camera.y - 50, 2000, view.height + 100);
    ctx.fillRect(this.level.width * TILE, this.camera.y - 50, 2000, view.height + 100);
  }

  private renderExit(ctx: CanvasRenderingContext2D) {
    const { x, y } = this.level.exit;
    glow(ctx, x, y, 62, '#ffe08a', 0.55 + Math.sin(this.clock * 3) * 0.12);
    ctx.save();
    ctx.translate(x, y);
    for (let i = 0; i < 3; i++) {
      ctx.rotate(this.clock * (i % 2 ? -1 : 1) * 0.9);
      ctx.strokeStyle = [CYAN, CORAL, '#ffe08a'][i]!;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 18 - i * 5, 0, TAU * 0.72);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderCrystal(ctx: CanvasRenderingContext2D, x: number, y: number) {
    const bob = Math.sin(this.clock * 3) * 4;
    glow(ctx, x, y + bob, 36, '#ffe08a', 0.7);
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath();
    ctx.moveTo(x, y - 15 + bob);
    ctx.lineTo(x + 11, y + bob);
    ctx.lineTo(x, y + 15 + bob);
    ctx.lineTo(x - 11, y + bob);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    ctx.beginPath();
    ctx.moveTo(x, y - 15 + bob);
    ctx.lineTo(x, y + bob);
    ctx.lineTo(x - 11, y + bob);
    ctx.fill();
  }

  private renderPlayer(ctx: CanvasRenderingContext2D) {
    const p = this.player;
    const shrink = this.exiting > 0 ? 1 - this.exiting / EXIT_TIME : 1;
    const { width, height } = PLAYER;
    ctx.save();
    ctx.translate(p.x, p.y + height / 2);
    ctx.scale((1 + this.squash * 0.18) * shrink, (1 - this.squash * 0.18) * shrink);
    if (this.exiting > 0) ctx.rotate(this.exiting * 9);
    const run = p.grounded ? Math.sin(this.clock * 22) * clamp(Math.abs(p.vx) / 200, 0, 1) : 0.6;
    roundRect(ctx, -9, -6 + Math.max(0, run) * -4, 7, 7, 3, '#fff');
    roundRect(ctx, 2, -6 + Math.max(0, -run) * -4, 7, 7, 3, '#fff');
    // Mitad cian, mitad coral; brilla la del mundo activo.
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(-width / 2, -height, width, height - 3, 10);
    ctx.clip();
    ctx.fillStyle = CYAN;
    ctx.fillRect(-width / 2, -height, width / 2, height);
    ctx.fillStyle = CORAL;
    ctx.fillRect(0, -height, width / 2, height);
    ctx.fillStyle = 'rgba(8,10,20,.45)';
    ctx.fillRect(p.world === 'A' ? 0 : -width / 2, -height, width / 2, height);
    ctx.restore();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#fff';
    ctx.beginPath();
    ctx.roundRect(-width / 2, -height, width, height - 3, 10);
    ctx.stroke();
    for (const side of [-1, 1]) {
      circle(ctx, side * 5 + this.facing * 2, -19, 4, '#fff');
      circle(ctx, side * 5 + this.facing * 3.4, -19 + clamp(p.vy / 400, -1.5, 1.5), 2, '#0b0d18');
    }
    ctx.restore();
  }
}
