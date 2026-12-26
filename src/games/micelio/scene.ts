import { circle, clamp, Particles, Shake, TAU, text } from '@/game-kit';
import type { PointerInput, Scene, SceneApi, View } from '@/game-kit';
import { getLevel, LEVELS, MAP } from './levels';
import type { MicelioLevel } from './levels';
import { KINDS, MicelioSim } from './sim';
import type { MushroomNode, Owner, Spore } from './sim';

const COLORS: Record<Owner, { cap: string; dark: string }> = {
  0: { cap: '#d9c7a0', dark: '#a8926a' },
  1: { cap: '#e5432d', dark: '#a82a1a' },
  2: { cap: '#7550b8', dark: '#4b2f80' },
  3: { cap: '#e8952c', dark: '#a9610f' },
};
const INK = '#1e3b1c';
const CREAM = '#fff4dc';

/** Hojas y ramitas del suelo, siempre en el mismo sitio. */
const LITTER = Array.from({ length: 70 }, (_, i) => ({
  x: ((i * 173) % 211) / 211, y: ((i * 89) % 199) / 199, angle: i * 2.4, size: 12 + ((i * 37) % 22), kind: i % 4,
}));

export class MicelioScene implements Scene {
  private readonly api: SceneApi;
  private readonly level: MicelioLevel;
  private readonly sim: MicelioSim;
  private readonly particles = new Particles();
  private readonly shake: Shake;
  private selected = new Set<number>();
  private hover: number | null = null;
  private pointer: { x: number; y: number } | null = null;
  private dragging = false;
  /** Selección que ya existía al pulsar: permite el modo "toca y toca". */
  private tapTarget: number | null = null;
  private clock = 0;
  private endTimer = 0;

  constructor(api: SceneApi) {
    this.api = api;
    this.level = getLevel(api.level);
    this.sim = new MicelioSim(this.level, api.seed);
    this.shake = new Shake(!api.reducedMotion);
  }

  /** En vertical el mapa se gira 90° para aprovechar la pantalla. */
  private place(x: number, y: number) {
    const { view } = this.api;
    const usable = view.height - view.top;
    return view.width >= view.height
      ? { x: (view.width - MAP.width) / 2 + x, y: view.top + (usable - MAP.height) / 2 + y }
      : { x: (view.width - MAP.height) / 2 + y, y: view.top + (usable - MAP.width) / 2 + (MAP.width - x) };
  }

  private nodeAt(x: number, y: number, touch: boolean): MushroomNode | null {
    let found: MushroomNode | null = null;
    let nearest = Infinity;
    for (const node of this.sim.nodes) {
      const at = this.place(node.x, node.y);
      const d = Math.hypot(at.x - x, at.y - y);
      if (d < KINDS[node.kind].radius + (touch ? 22 : 12) && d < nearest) {
        found = node;
        nearest = d;
      }
    }
    return found;
  }

  onPointer({ type, x, y, touch }: PointerInput) {
    const node = this.nodeAt(x, y, touch);
    this.pointer = { x, y };
    this.hover = node?.id ?? null;
    if (type === 'down') this.press(node);
    else if (type === 'move' && this.dragging && node?.owner === 1) this.selected.add(node.id);
    else if (type === 'up') this.release(node);
    else if (type === 'cancel') this.clear();
  }

  private press(node: MushroomNode | null) {
    this.dragging = true;
    if (this.selected.size > 0 && node && !this.selected.has(node.id)) {
      this.tapTarget = node.id; // segundo toque: destino
      return;
    }
    this.selected.clear();
    this.tapTarget = null;
    if (node?.owner === 1) {
      this.selected.add(node.id);
      this.api.play('tap');
    }
  }

  private release(node: MushroomNode | null) {
    const target = node?.id ?? null;
    const moved = target !== null && (this.tapTarget === target || !this.selected.has(target) || this.selected.size > 1);
    this.dragging = false;
    if (target !== null && moved) {
      for (const from of this.selected) this.sim.send(from, target);
      this.clear();
    } else if (target === null) {
      this.clear();
    } // soltar sobre la misma seta la deja seleccionada
  }

  private clear() {
    this.selected.clear();
    this.dragging = false;
    this.tapTarget = null;
  }

  update(dt: number) {
    this.clock += dt;
    this.particles.update(dt);
    this.shake.update(dt);
    this.sim.update(dt);
    for (const id of this.selected) if (this.sim.nodes[id]?.owner !== 1) this.selected.delete(id);
    for (const event of this.sim.events.splice(0)) {
      const node = this.sim.nodes[event.node]!;
      const at = this.place(node.x, node.y);
      if (event.type === 'send' && event.owner === 1) this.api.play('jump', 0.8);
      if (event.type === 'hit' && Math.random() < 0.4) this.particles.burst(at.x, at.y, { count: 2, color: COLORS[event.owner].cap, speed: 90, size: 3, life: 0.4 });
      if (event.type === 'capture') {
        this.particles.burst(at.x, at.y, { count: 26, color: [COLORS[event.owner].cap, CREAM], speed: 210, size: 5, life: 0.7 });
        if (event.owner === 1) this.api.play('catch');
        else if (event.previous === 1) {
          this.api.play('hit');
          this.shake.add(6);
        }
      }
    }
    if (this.sim.winner !== null) {
      this.endTimer += dt;
      if (this.endTimer > 0.9) this.finish();
    }
  }

  private finish() {
    const won = this.sim.winner === 1;
    const seconds = Math.round(this.sim.time);
    const [three, two] = this.level.times;
    const stars = seconds <= three ? 3 : seconds <= two ? 2 : 1;
    this.api.finish({
      outcome: won ? 'won' : 'lost',
      headline: won ? (this.level.id === LEVELS.at(-1)?.id ? '¡El bosque entero es tuyo!' : '¡El claro es tuyo!') : '¡Esta vez ganan ellas!',
      detail: won ? (stars < 3 ? `Para tres estrellas, gana en menos de ${three} s.` : undefined) : 'Empieza por las setas claras con menos esporas y ataca desde varias a la vez.',
      ...(won ? { stars } : {}),
      stats: [{ label: 'Tiempo', value: `${seconds} s` }],
    });
  }

  hud() {
    const mine = this.sim.nodes.filter((node) => node.owner === 1).length;
    return [
      { label: 'Nivel', value: this.level.id },
      { label: 'Setas', value: `${mine}/${this.sim.nodes.length}` },
      { label: 'Tiempo', value: `${Math.floor(this.sim.time)} s`, hot: this.sim.time <= this.level.times[0] },
    ];
  }

  render(ctx: CanvasRenderingContext2D, view: View) {
    this.renderGround(ctx, view);
    this.renderShares(ctx, view);
    this.shake.apply(ctx);
    this.renderAim(ctx);
    for (const spore of this.sim.spores) if (spore.t > 0) this.renderSpore(ctx, spore);
    for (const node of this.sim.nodes) this.renderNode(ctx, node);
    this.particles.render(ctx);
  }

  private renderGround(ctx: CanvasRenderingContext2D, view: View) {
    ctx.fillStyle = '#7fa548';
    ctx.fillRect(0, 0, view.width, view.height);
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = i % 2 ? '#8bb150' : '#749a40';
      ctx.beginPath();
      ctx.ellipse(((i * 61) % 97) / 97 * view.width, ((i * 43) % 89) / 89 * view.height, 130 + (i % 3) * 40, 70 + (i % 4) * 18, i, 0, TAU);
      ctx.fill();
    }
    for (const { x, y, angle, size, kind } of LITTER) {
      ctx.save();
      ctx.translate(x * view.width, y * view.height);
      ctx.rotate(angle);
      if (kind === 3) {
        ctx.fillStyle = '#6d5a35';
        ctx.fillRect(-size, -2, size * 2, 4);
        ctx.fillRect(size * 0.2, -size * 0.5, 3, size * 0.5);
      } else {
        ctx.fillStyle = ['#5f8636', '#a9c65b', '#b98a3a'][kind]!;
        ctx.beginPath();
        ctx.moveTo(-size, 0);
        ctx.quadraticCurveTo(0, -size * 0.7, size, 0);
        ctx.quadraticCurveTo(0, size * 0.7, -size, 0);
        ctx.fill();
        ctx.fillStyle = 'rgba(30,59,28,.25)';
        ctx.fillRect(-size, -1, size * 2, 2);
      }
      ctx.restore();
    }
    // Hilos de micelio entre setas cercanas del mismo bando.
    ctx.lineWidth = 6;
    this.sim.nodes.forEach((a, i) => this.sim.nodes.slice(i + 1).forEach((b) => {
      if (a.owner === 0 || a.owner !== b.owner || Math.hypot(a.x - b.x, a.y - b.y) > 330) return;
      const from = this.place(a.x, a.y);
      const to = this.place(b.x, b.y);
      ctx.globalAlpha = 0.6;
      ctx.strokeStyle = CREAM;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.quadraticCurveTo((from.x + to.x) / 2 + (to.y - from.y) * 0.12, (from.y + to.y) / 2 - (to.x - from.x) * 0.12, to.x, to.y);
      ctx.stroke();
    }));
    ctx.globalAlpha = 1;
  }

  private renderShares(ctx: CanvasRenderingContext2D, view: View) {
    const shares = this.sim.shares();
    const width = Math.min(420, view.width - 60);
    let x = (view.width - width) / 2;
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.roundRect(x - 4, view.top, width + 8, 22, 11);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, view.top + 4, width, 14, 7);
    ctx.clip();
    for (const owner of [1, 2, 3] as const) {
      ctx.fillStyle = COLORS[owner].cap;
      ctx.fillRect(x, view.top + 4, width * shares[owner], 14);
      x += width * shares[owner];
    }
    ctx.restore();
  }

  private renderAim(ctx: CanvasRenderingContext2D) {
    if (this.selected.size === 0 || !this.pointer) return;
    const target = this.hover !== null && !this.selected.has(this.hover) ? this.sim.nodes[this.hover] : undefined;
    const end = target ? this.place(target.x, target.y) : this.pointer;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.strokeStyle = CREAM;
    ctx.setLineDash([2, 17]);
    ctx.lineDashOffset = -this.clock * 60;
    for (const id of this.selected) {
      const node = this.sim.nodes[id]!;
      const from = this.place(node.x, node.y);
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }

  private renderSpore(ctx: CanvasRenderingContext2D, spore: Spore) {
    const a = this.sim.nodes[spore.from]!;
    const b = this.sim.nodes[spore.to]!;
    const from = this.place(a.x, a.y);
    const to = this.place(b.x, b.y);
    const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    const side = spore.lane * 9 * Math.sin(Math.PI * clamp(spore.t, 0, 1));
    const wobble = Math.sin(this.clock * 8 + spore.lane * 3 + spore.t * 20) * 2;
    const x = from.x + (to.x - from.x) * spore.t - ((to.y - from.y) / length) * (side + wobble);
    const y = from.y + (to.y - from.y) * spore.t + ((to.x - from.x) / length) * (side + wobble);
    circle(ctx, x, y, 8, INK);
    circle(ctx, x, y, 6, COLORS[spore.owner].cap);
    circle(ctx, x - 1.4, y - 1.6, 2, CREAM);
  }

  private renderNode(ctx: CanvasRenderingContext2D, node: MushroomNode) {
    const { radius, cap: limit } = KINDS[node.kind];
    const { x, y } = this.place(node.x, node.y);
    const colors = COLORS[node.owner];
    const r = radius * (1 + node.pulse * 0.07 + (node.owner ? Math.sin(this.clock * 2.4 + node.id) * 0.02 : 0));
    // Vista desde arriba: sombra, sombrero con reborde, lunares y número de esporas.
    circle(ctx, x + 7, y + 11, r + 2, 'rgba(30,59,28,.35)');
    if (this.selected.has(node.id) || this.hover === node.id) circle(ctx, x, y, r + (this.selected.has(node.id) ? 13 : 9), CREAM);
    if (node.kind === 'shield') {
      // Corteza que la protege.
      ctx.fillStyle = '#6d5a35';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const angle = (i / 16) * TAU;
        const edge = r + (i % 2 ? 6 : 12);
        ctx.lineTo(x + Math.cos(angle) * edge, y + Math.sin(angle) * edge);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    circle(ctx, x, y, r + 3, INK);
    circle(ctx, x, y, r, colors.dark);
    circle(ctx, x - r * 0.05, y - r * 0.08, r * 0.9, colors.cap);
    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * TAU + node.id;
      circle(ctx, x + Math.cos(angle) * r * 0.72, y - r * 0.05 + Math.sin(angle) * r * 0.72, r * (i % 2 ? 0.09 : 0.15), node.owner === 0 ? '#f4e8c8' : CREAM);
    }
    if (node.kind === 'mother') {
      for (let i = 0; i < 5; i++) {
        const angle = this.clock * 0.8 + (i / 5) * TAU;
        circle(ctx, x + Math.cos(angle) * (r + 9), y + Math.sin(angle) * (r + 9), 7, INK);
        circle(ctx, x + Math.cos(angle) * (r + 9), y + Math.sin(angle) * (r + 9), 4.5, '#ffc94a');
      }
    }
    circle(ctx, x, y, r * 0.52, INK);
    text(ctx, String(Math.floor(node.units)), x, y + 1, Math.max(19, r * 0.58), node.units >= limit ? '#ffc94a' : CREAM);
  }
}
