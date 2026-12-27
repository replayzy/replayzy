import { clamp, createRng, distance } from '@/game-kit/math';
import type { Rng } from '@/game-kit/math';

/** 0 = salvaje, 1 = jugador, 2 y 3 = rivales. */
export type Owner = 0 | 1 | 2 | 3;
export type NodeKind = 'small' | 'medium' | 'large' | 'mother' | 'shield' | 'swift' | 'tower';

interface KindStats {
  radius: number;
  cap: number;
  /** Esporas por segundo. */
  growth: number;
  /** Daño que hace cada espora enemiga. */
  damage: number;
}

export const KINDS: Record<NodeKind, KindStats> = {
  small: { radius: 34, cap: 16, growth: 0.65, damage: 1 },
  medium: { radius: 43, cap: 30, growth: 1, damage: 1 },
  large: { radius: 54, cap: 50, growth: 1.35, damage: 1 },
  mother: { radius: 47, cap: 30, growth: 2.2, damage: 1 },
  shield: { radius: 43, cap: 30, growth: 0.7, damage: 0.5 },
  swift: { radius: 38, cap: 24, growth: 0.9, damage: 1 },
  tower: { radius: 43, cap: 24, growth: 0.5, damage: 1 },
};

export interface NodeSource {
  x: number;
  y: number;
  kind: NodeKind;
  owner: Owner;
  units: number;
}

export interface MushroomNode extends NodeSource {
  id: number;
  /** Destello al recibir esporas, de 1 a 0. */
  pulse: number;
  /** Lo que falta para el próximo disparo de una torre. */
  reload: number;
}

/** Mejoras de la tienda: solo ayudan al jugador. */
export interface Perks { growth: number; speed: number; energy: number }
export type Power = 'rain' | 'rush' | 'armor';
export const POWERS: Record<Power, number> = { rain: 45, rush: 30, armor: 35 };

export interface Spore {
  owner: Owner;
  from: number;
  to: number;
  /** Recorrido de 0 a 1; negativo mientras espera su turno para salir. */
  t: number;
  speed: number;
  lane: number;
}

export type Wall = readonly [number, number, number, number];

export interface LevelSetup {
  /** Troncos caídos: ninguna oleada puede cruzarlos. */
  walls?: readonly Wall[];
  nodes: NodeSource[];
  /** Segundos entre decisiones de cada rival. */
  think: number;
  /** Cuánto se lanza a por objetivos ajustados (0 a 1). */
  aggression: number;
}

export type MicelioEvent =
  | { type: 'send'; owner: Owner; node: number }
  | { type: 'hit'; node: number; owner: Owner }
  | { type: 'capture'; node: number; owner: Owner; previous: Owner }
  | { type: 'shot'; node: number; x: number; y: number; owner: Owner };

const SPORE_SPEED = 125;
const MIN_TO_SEND = 2;
export const TOWER_RANGE = 165;
const TOWER_RELOAD = 0.5;

const side = (ax: number, ay: number, bx: number, by: number, x: number, y: number) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);
/** Dos segmentos que se cortan. */
export const crosses = (a: { x: number; y: number }, b: { x: number; y: number }, [x1, y1, x2, y2]: Wall) =>
  side(a.x, a.y, b.x, b.y, x1, y1) * side(a.x, a.y, b.x, b.y, x2, y2) < 0 && side(x1, y1, x2, y2, a.x, a.y) * side(x1, y1, x2, y2, b.x, b.y) < 0;

export class MicelioSim {
  readonly nodes: MushroomNode[];
  spores: Spore[] = [];
  readonly events: MicelioEvent[] = [];
  time = 0;
  winner: Owner | null = null;
  /** Energía para los poderes, de 0 a 100. */
  energy = 30;
  rush = 0;
  armor = 0;
  private readonly perks: Perks;
  private readonly setup: LevelSetup;
  private readonly rng: Rng;
  private readonly nextThink = new Map<Owner, number>();

  constructor(setup: LevelSetup, seed: number, perks: Perks = { growth: 1, speed: 1, energy: 1 }) {
    this.perks = perks;
    this.setup = setup;
    this.rng = createRng(seed);
    this.nodes = setup.nodes.map((node, id) => ({ ...node, id, pulse: 0, reload: 0 }));
    for (const owner of [2, 3] as const) {
      if (this.nodes.some((node) => node.owner === owner)) this.nextThink.set(owner, setup.think * (1 + this.rng()));
    }
  }

  /** ¿Hay camino recto entre dos setas? */
  reach(from: NodeSource, to: NodeSource) { return !this.setup.walls?.some((wall) => crosses(from, to, wall)); }

  power(kind: Power): boolean {
    if (this.energy < POWERS[kind] || this.winner !== null) return false;
    this.energy -= POWERS[kind];
    if (kind === 'rain') for (const node of this.nodes) if (node.owner === 1) node.units += 5;
    if (kind === 'rush') this.rush = 7;
    if (kind === 'armor') this.armor = 9;
    return true;
  }

  /** Dónde va una espora, en coordenadas del mapa. */
  where({ from, to, t }: Spore) {
    const [a, b] = [this.nodes[from]!, this.nodes[to]!];
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  }

  /** Envía la mitad de las esporas de `from` a `to`. */
  send(from: number, to: number): boolean {
    const source = this.nodes[from];
    const target = this.nodes[to];
    if (!source || !target || from === to || source.owner === 0 || this.winner !== null) return false;
    const count = Math.floor(source.units / 2);
    if (count < MIN_TO_SEND || !this.reach(source, target)) return false;
    source.units -= count;
    const length = Math.max(1, distance(source.x, source.y, target.x, target.y));
    const speed = (SPORE_SPEED / length) * (source.kind === 'swift' ? 1.9 : 1) * (source.owner === 1 ? this.perks.speed : 1);
    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / 4);
      this.spores.push({ owner: source.owner, from, to, t: -row * 11 / length, speed, lane: (i % 4) - 1.5 });
    }
    this.events.push({ type: 'send', owner: source.owner, node: from });
    return true;
  }

  update(dt: number) {
    if (this.winner !== null) return;
    this.time += dt;
    this.energy = Math.min(100, this.energy + dt * 1.6 * this.perks.energy);
    this.rush = Math.max(0, this.rush - dt);
    this.armor = Math.max(0, this.armor - dt);
    for (const node of this.nodes) {
      node.pulse = Math.max(0, node.pulse - dt * 4);
      if (node.owner === 0) continue;
      const { cap, growth } = KINDS[node.kind];
      if (node.units < cap) node.units = Math.min(cap, node.units + growth * dt * (node.owner === 1 ? this.perks.growth : 1));
      else if (node.units > cap) node.units = Math.max(cap, node.units - dt);
    }
    for (const spore of this.spores) {
      spore.t += spore.speed * dt * (spore.owner === 1 && this.rush > 0 ? 2 : 1);
      if (spore.t >= 1) this.arrive(spore);
    }
    this.spores = this.spores.filter((spore) => spore.t < 1);
    this.fire(dt);
    for (const [owner, at] of this.nextThink) {
      if (this.time < at) continue;
      this.nextThink.set(owner, this.time + this.setup.think * (0.75 + this.rng() * 0.5));
      this.playTurn(owner, this.setup.aggression);
    }
    this.checkWinner();
  }

  /** Las torres con dueño derriban esporas ajenas que pasan cerca. */
  private fire(dt: number) {
    for (const node of this.nodes) {
      if (node.kind !== 'tower' || node.owner === 0) continue;
      node.reload -= dt;
      if (node.reload > 0) continue;
      const index = this.spores.findIndex((spore) => {
        if (spore.owner === node.owner || spore.t <= 0) return false;
        const at = this.where(spore);
        return distance(at.x, at.y, node.x, node.y) < TOWER_RANGE;
      });
      if (index < 0) continue;
      node.reload = TOWER_RELOAD;
      const [spore] = this.spores.splice(index, 1);
      this.events.push({ type: 'shot', node: node.id, ...this.where(spore!), owner: node.owner });
    }
  }

  private arrive(spore: Spore) {
    const node = this.nodes[spore.to]!;
    node.pulse = 1;
    if (node.owner === spore.owner) {
      node.units += 1;
      return;
    }
    node.units -= KINDS[node.kind].damage * (node.owner === 1 && this.armor > 0 ? 0.5 : 1);
    if (node.units >= 0) {
      this.events.push({ type: 'hit', node: node.id, owner: spore.owner });
      return;
    }
    const previous = node.owner;
    node.owner = spore.owner;
    node.units = 1;
    if (spore.owner === 1) this.energy = Math.min(100, this.energy + 10);
    this.events.push({ type: 'capture', node: node.id, owner: spore.owner, previous });
  }

  private checkWinner() {
    const alive = new Set<Owner>();
    for (const node of this.nodes) if (node.owner !== 0) alive.add(node.owner);
    for (const spore of this.spores) alive.add(spore.owner);
    if (!alive.has(1)) this.winner = [...alive][0] ?? 2;
    else if (alive.size === 1) this.winner = 1;
  }

  /** Esporas en camino hacia un nodo: propias suman, ajenas restan. */
  private incoming(to: number, owner: Owner): number {
    let total = 0;
    for (const spore of this.spores) if (spore.to === to) total += spore.owner === owner ? 1 : -1;
    return total;
  }

  /**
   * Decide y ejecuta un turno para un bando. La usan los rivales y también el
   * bot de los tests, que juega como si fuera una persona.
   */
  playTurn(owner: Owner, aggression: number) {
    const mine = this.nodes.filter((node) => node.owner === owner && node.units >= 5);
    if (mine.length === 0) return;
    let best: { senders: MushroomNode[]; target: MushroomNode; value: number } | null = null;
    for (const target of this.nodes) {
      const incoming = this.incoming(target.id, owner);
      if (target.owner === owner) {
        // Refuerza solo si lo están atacando y va a caer.
        if (incoming >= 0 || target.units + incoming > 0) continue;
      } else if (incoming > target.units + 3) {
        continue; // ya va suficiente ayuda
      }
      const senders = [...mine]
        .filter((node) => node.id !== target.id && this.reach(node, target))
        .sort((a, b) => distance(a.x, a.y, target.x, target.y) - distance(b.x, b.y, target.x, target.y));
      const { growth, damage, cap } = KINDS[target.kind];
      const picked: MushroomNode[] = [];
      let force = Math.max(0, incoming);
      for (const sender of senders.slice(0, 4)) {
        picked.push(sender);
        force += Math.floor(sender.units / 2);
        const reach = distance(sender.x, sender.y, target.x, target.y);
        const regrown = target.owner === 0 ? 0 : growth * (reach / SPORE_SPEED);
        const need = (Math.min(target.units + regrown, Math.max(cap, target.units)) + 1) / damage;
        const margin = 1.35 - aggression * 0.3;
        if (force < need * margin) continue;
        const profit = growth * 30 + (target.owner === 0 ? 0 : 14) + (target.owner === 1 && owner !== 1 ? aggression * 8 : 0);
        const value = profit - need * 0.9 - reach * 0.045 - picked.length * 2;
        if (!best || value > best.value) best = { senders: [...picked], target, value };
        break;
      }
    }
    if (best) {
      for (const sender of best.senders) this.send(sender.id, best.target.id);
      return;
    }
    this.moveToFront(owner, mine);
  }

  /** Sin ataques claros, los nodos llenos de retaguardia empujan hacia el frente. */
  private moveToFront(owner: Owner, mine: MushroomNode[]) {
    const rivals = this.nodes.filter((node) => node.owner !== owner);
    if (rivals.length === 0 || mine.length < 2) return;
    const toFront = (node: MushroomNode) => Math.min(...rivals.map((rival) => distance(node.x, node.y, rival.x, rival.y)));
    const ranked = [...mine].sort((a, b) => toFront(a) - toFront(b));
    const front = ranked[0]!;
    const back = ranked.at(-1)!;
    if (this.reach(back, front) && back.units >= KINDS[back.kind].cap * 0.8 && front.units < KINDS[front.kind].cap * 1.6) this.send(back.id, front.id);
  }

  /** Reparto del mapa por bando, de 0 a 1. Para la barra de dominio. */
  shares(): Record<Owner, number> {
    const totals: Record<Owner, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
    for (const node of this.nodes) if (node.owner !== 0) totals[node.owner] += node.units;
    for (const spore of this.spores) totals[spore.owner] += 1;
    const sum = totals[1] + totals[2] + totals[3] || 1;
    return { 0: 0, 1: clamp(totals[1] / sum, 0, 1), 2: totals[2] / sum, 3: totals[3] / sum };
  }
}
