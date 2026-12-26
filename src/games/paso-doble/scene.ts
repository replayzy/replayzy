import { circle, clamp, damp, Particles, rivalFace, roundRect, Shake, TAU } from '@/game-kit';
import type { Scene, SceneApi, View } from '@/game-kit';
import { LEVELS } from './levels';
import type { LevelSource } from './levels';
import { parseLevel, PLAYER, spawn, step, TILE } from './sim';
import type { Level, PlayerState } from './sim';

const CYAN = '#2bd4f2';
const CORAL = '#ff5a52';
const INK = '#16204a';
const SUN = '#ffd23e';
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
  /** 0 = mundo azul, 1 = mundo rojo; se anima al cambiar. */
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
        this.particles.burst(p.x, feet, { count: 6, color: INK, speed: 90, size: 3, life: 0.3 });
        break;
      case 'crystal':
        this.api.play('coin');
        this.particles.burst(p.x, p.y, { count: 24, color: [SUN, '#fff'], speed: 240 });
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
        this.particles.burst(p.x, p.y, { count: 30, color: [CYAN, CORAL, SUN], speed: 260, size: 5, life: 0.8 });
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
    ];
  }

  ghost() {
    return [Math.round(this.player.x), Math.round(this.player.y)];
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
    for (const rival of this.api.rivals()) rivalFace(ctx, rival, rival.pos[0]!, rival.pos[1]!, 15);
    this.particles.render(ctx);
    if (this.respawn <= 0) this.renderPlayer(ctx);
  }

  private renderBackground(ctx: CanvasRenderingContext2D, view: View) {
    this.renderWorld(ctx, view, 'A');
    if (this.blend < 0.01) return;
    // El mundo rojo entra en círculo desde el personaje.
    ctx.save();
    ctx.beginPath();
    ctx.arc(this.player.x - this.camera.x, this.player.y - this.camera.y, this.blend * Math.hypot(view.width, view.height), 0, TAU);
    ctx.clip();
    this.renderWorld(ctx, view, 'B');
    ctx.restore();
  }

  /** Dos tintas planas: colinas redondas en el azul, picos en el rojo. */
  private renderWorld(ctx: CanvasRenderingContext2D, view: View, world: 'A' | 'B') {
    const blue = world === 'A';
    ctx.fillStyle = blue ? '#c3f1f8' : '#ffd0c6';
    ctx.fillRect(0, 0, view.width, view.height);
    circle(ctx, view.width * 0.8, view.height * 0.3, 46, blue ? '#fff' : '#ff9d8e');
    for (const [depth, color, tall] of [[0.12, blue ? '#a9e9f4' : '#ffb8aa', 210], [0.28, blue ? '#86dff0' : '#ff9d8e', 130]] as const) {
      ctx.fillStyle = color;
      const base = view.height - view.bottom * 0.6;
      for (let i = -1; i < 9; i++) {
        const x = i * 210 - ((this.camera.x * depth) % 210);
        const h = tall + ((i * 97 + 400) % 90);
        ctx.beginPath();
        if (blue) ctx.ellipse(x + 105, base, 135, h, 0, Math.PI, TAU);
        else {
          ctx.moveTo(x - 30, base);
          ctx.lineTo(x + 105, base - h * 1.2);
          ctx.lineTo(x + 240, base);
        }
        ctx.fill();
      }
      ctx.fillRect(0, base - 1, view.width, view.height);
    }
  }

  private renderTile(ctx: CanvasRenderingContext2D, col: number, row: number) {
    const tile = this.level.tiles[row]?.[col];
    const x = col * TILE;
    const y = row * TILE;
    if (tile === '#') {
      const solid = (dx: number, dy: number) => this.level.tiles[row + dy]?.[col + dx] === '#' || row + dy >= this.level.height;
      ctx.fillStyle = INK;
      ctx.fillRect(x, y, TILE + 0.5, TILE + 0.5);
      if (!solid(0, -1)) {
        ctx.fillStyle = '#fff';
        ctx.fillRect(x + (solid(-1, 0) ? 0 : 4), y + 4, TILE + 0.5 - (solid(-1, 0) ? 0 : 4) - (solid(1, 0) ? 0 : 4), 13);
      }
    } else if (tile === 'A' || tile === 'B') {
      const solid = tile === 'A' ? 1 - this.blend : this.blend;
      if (solid < 0.5) {
        ctx.globalAlpha = 0.45;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.roundRect(x + 4, y + 4, TILE - 8, TILE - 8, 7);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        roundRect(ctx, x, y, TILE, TILE, 8, INK);
        roundRect(ctx, x + 3, y + 3, TILE - 6, TILE - 11, 6, tile === 'A' ? CYAN : CORAL);
      }
      // Forma además de color: los azules llevan un círculo y los rojos, un aspa.
      ctx.strokeStyle = solid < 0.5 ? INK : '#fff';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      const cy = y + (solid < 0.5 ? TILE / 2 : TILE / 2 - 3);
      ctx.beginPath();
      if (tile === 'A') ctx.arc(x + TILE / 2, cy, 7, 0, TAU);
      else {
        ctx.moveTo(x + 14, cy - 6);
        ctx.lineTo(x + 26, cy + 6);
        ctx.moveTo(x + 26, cy - 6);
        ctx.lineTo(x + 14, cy + 6);
      }
      ctx.stroke();
      ctx.lineCap = 'butt';
      ctx.globalAlpha = 1;
    } else if (tile === '^') {
      ctx.fillStyle = SUN;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.lineJoin = 'round';
      for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.moveTo(x + i * 20 + 1, y + TILE);
        ctx.lineTo(x + i * 20 + 10, y + 13);
        ctx.lineTo(x + i * 20 + 19, y + TILE);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  private renderEdges(ctx: CanvasRenderingContext2D, view: View) {
    const bottom = this.level.height * TILE;
    const base = this.level.tiles.at(-1) ?? '';
    ctx.fillStyle = INK;
    for (let col = 0; col < base.length; col++) if (base[col] === '#') ctx.fillRect(col * TILE, bottom - 1, TILE + 0.5, view.height);
    ctx.fillRect(-2000, this.camera.y - 50, 2000, view.height + 100);
    ctx.fillRect(this.level.width * TILE, this.camera.y - 50, 2000, view.height + 100);
  }

  private renderExit(ctx: CanvasRenderingContext2D) {
    const { x, y } = this.level.exit;
    circle(ctx, x, y, 29 + Math.sin(this.clock * 3) * 1.5, INK);
    circle(ctx, x, y, 24, '#fff');
    ctx.save();
    ctx.translate(x, y);
    for (let i = 0; i < 3; i++) {
      ctx.rotate(this.clock * (i % 2 ? -1 : 1) * 0.9);
      ctx.strokeStyle = [CYAN, CORAL, SUN][i]!;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 19 - i * 6, 0, TAU * 0.72);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderCrystal(ctx: CanvasRenderingContext2D, x: number, y: number) {
    const bob = Math.sin(this.clock * 3) * 4;
    ctx.fillStyle = SUN;
    ctx.beginPath();
    ctx.moveTo(x, y - 15 + bob);
    ctx.lineTo(x + 11, y + bob);
    ctx.lineTo(x, y + 15 + bob);
    ctx.lineTo(x - 11, y + bob);
    ctx.closePath();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.lineJoin = 'round';
    ctx.stroke();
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
    roundRect(ctx, -9, -6 + Math.max(0, run) * -4, 8, 7, 3, INK);
    roundRect(ctx, 2, -6 + Math.max(0, -run) * -4, 8, 7, 3, INK);
    // Mitad azul, mitad roja; brilla la del mundo activo.
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(-width / 2, -height, width, height - 3, 10);
    ctx.clip();
    ctx.fillStyle = CYAN;
    ctx.fillRect(-width / 2, -height, width / 2, height);
    ctx.fillStyle = CORAL;
    ctx.fillRect(0, -height, width / 2, height);
    ctx.fillStyle = 'rgba(22,32,74,.4)';
    ctx.fillRect(p.world === 'A' ? 0 : -width / 2, -height, width / 2, height);
    ctx.restore();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.roundRect(-width / 2, -height, width, height - 3, 10);
    ctx.stroke();
    for (const side of [-1, 1]) {
      circle(ctx, side * 5 + this.facing * 2, -19, 4.6, '#fff');
      circle(ctx, side * 5 + this.facing * 3.4, -19 + clamp(p.vy / 400, -1.5, 1.5), 2, INK);
    }
    ctx.restore();
  }
}
