import { between, clamp, createRng } from '@/game-kit/math';
import type { Rng } from '@/game-kit/math';

/** Lo que puede enseñar el cartel: tarta = lanza; flecha = esquiva hacia ahí; lo demás = quieto. */
export type Sign = 'pie' | 'left' | 'right' | 'cactus' | 'cow' | 'boot';
export type Move = 'throw' | 'left' | 'right';
export type Phase = 'intro' | 'wait' | 'show' | 'after' | 'ko' | 'over';
export interface Rival { name: string; phrase: string; animal: string; hp: number; /** Segundos para reaccionar. */ limit: number; /** Probabilidad de cartel falso y de flecha. */ fake: number; dodge: number; /** Levanta polvo y tapa el cartel. */ dust: boolean }
export type DuelEvent =
  | { type: 'intro' | 'ko' | 'life' | 'over' }
  | { type: 'sign'; sign: Sign }
  | { type: 'hide' }
  | { type: 'hit'; time: number; points: number; gold: boolean }
  | { type: 'dodge'; side: 'left' | 'right'; points: number }
  | { type: 'calm' }
  | { type: 'hurt'; why: 'early' | 'late' | 'wrong' | 'fooled' };

const RIVALS = [
  ['Paco Polvorón', 'Vengo a merendar', 'pig'], ['La Zurda', 'Mira mi izquierda', 'cat'], ['Don Bigotes', 'Mi bigote no perdona', 'walrus'], ['Tío Cactus', 'No me abraces', 'cactus'], ['El Merengue', 'Yo soy la tarta', 'cake'],
  ['Rita Rápida', '¿Ya? ¿Ya? ¿Ya?', 'rabbit'], ['Bruno Bostezo', 'Cinco minutitos más', 'bear'], ['La Coyota', 'Auuuu', 'fox'], ['Pepe Polvareda', 'Verás qué viento', 'bull'], ['Gran Merengue', 'Ahora con tres pisos', 'cake'],
] as const;
export const DECOYS = ['cactus', 'cow', 'boot'] as const;
export const BOSS = 5;

export function rivalFor(round: number): Rival {
  const [name, phrase, animal] = RIVALS[round % RIVALS.length]!;
  const lap = Math.floor(round / RIVALS.length);
  const boss = round % BOSS === BOSS - 1;
  return {
    name: lap ? `${name} ${'II III IV V VI'.split(' ')[Math.min(lap - 1, 4)]}` : name, phrase, animal, hp: boss ? 4 : round < 2 ? 2 : 3,
    limit: Math.max(0.36, 1.05 * 0.955 ** round * (boss ? 0.95 : 1) * (animal === 'rabbit' ? 0.88 : animal === 'bear' ? 1.12 : 1)),
    fake: round < 1 ? 0 : clamp(0.16 + round * 0.02, 0, 0.42), dodge: round < 1 ? 0 : animal === 'cat' ? 0.5 : clamp(0.24 + round * 0.012, 0, 0.42), dust: animal === 'bull' || (lap > 0 && round % 3 === 0),
  };
}

export class Duel {
  readonly events: DuelEvent[] = [];
  round = 0;
  rival = rivalFor(0);
  hp = this.rival.hp;
  lives: number;
  readonly most: number;
  score = 0;
  phase: Phase = 'intro';
  clock = 0;
  sign: Sign | null = null;
  /** Aciertos seguidos: cada cinco, tarta de oro que quita dos. */
  streak = 0;
  best = 0;
  fastest = Infinity;
  hits = 0;
  dodges = 0;
  resisted = 0;
  private wait = 1.4;
  private calm = 0;
  private readonly rng: Rng;
  private readonly slack: number;

  constructor(seed: number, perks = { life: 0, slack: 0 }) {
    this.rng = createRng(seed);
    this.lives = this.most = 3 + perks.life;
    this.slack = perks.slack * 0.045;
  }
  get limit() { return this.rival.limit + this.slack; }
  get golden() { return this.streak > 0 && this.streak % 5 === 0; }

  private go(phase: Phase) {
    this.phase = phase;
    this.clock = 0;
  }

  /** El siguiente cartel; nunca más de dos falsos seguidos. */
  private arm() {
    this.sign = null;
    this.wait = between(this.rng, 0.7, 2.1);
    this.go('wait');
  }

  private pickSign(): Sign {
    const roll = this.rng();
    const { fake, dodge } = this.rival;
    if (roll < fake && this.calm < 2) return DECOYS[Math.floor(this.rng() * 3)]!;
    if (roll < fake + dodge) return this.rng() < 0.5 ? 'left' : 'right';
    return 'pie';
  }

  act(move: Move) {
    if (this.phase === 'wait') {
      // Un toque nervioso justo después de resolver no cuenta.
      if (this.clock > 0.25) this.hurt('early');
      return;
    }
    if (this.phase !== 'show') return;
    const { sign, clock } = this;
    if (sign === 'pie') {
      const gold = this.golden;
      const points = Math.max(10, Math.round((1 - clock) * 100)) * (gold ? 2 : 1);
      this.score += points;
      this.hits += 1;
      this.fastest = Math.min(this.fastest, clock);
      this.good();
      this.hp -= gold ? 2 : 1;
      this.events.push({ type: 'hit', time: clock, points, gold });
      if (this.hp > 0) this.go('after');
      else this.defeat();
    } else if (sign === 'left' || sign === 'right') {
      if (move !== sign) {
        this.hurt('wrong');
        return;
      }
      const points = Math.max(5, Math.round((1 - clock) * 50));
      this.score += points;
      this.dodges += 1;
      this.good();
      this.events.push({ type: 'dodge', side: sign, points });
      this.go('after');
    } else this.hurt('fooled');
  }

  private good() {
    this.calm = 0;
    this.streak += 1;
    this.best = Math.max(this.best, this.streak);
  }

  private defeat() {
    this.score += 30 + this.round * 5;
    this.events.push({ type: 'ko' });
    this.go('ko');
  }

  private hurt(why: 'early' | 'late' | 'wrong' | 'fooled') {
    this.streak = 0;
    this.calm = 0;
    this.lives -= 1;
    this.events.push({ type: 'hurt', why });
    if (this.lives > 0) this.go('after');
    else {
      this.go('over');
      this.events.push({ type: 'over' });
    }
  }

  update(dt: number) {
    this.clock += dt;
    const { phase, clock } = this;
    if (phase === 'intro' && clock > 1.9) this.arm();
    else if (phase === 'wait' && clock > this.wait) {
      this.sign = this.pickSign();
      this.go('show');
      this.events.push({ type: 'sign', sign: this.sign });
    } else if (phase === 'show' && this.sign) {
      const fake = (DECOYS as readonly string[]).includes(this.sign);
      if (clock <= (fake ? Math.max(0.75, this.limit) : this.limit)) return;
      if (fake) {
        this.calm += 1;
        this.resisted += 1;
        this.score += 5;
        this.events.push({ type: 'calm' });
        this.arm();
      } else this.hurt('late');
    } else if (phase === 'after' && clock > 1.05) this.arm();
    else if (phase === 'ko' && clock > 2) {
      this.round += 1;
      if (this.round % BOSS === 0 && this.lives < this.most) {
        this.lives += 1;
        this.events.push({ type: 'life' });
      }
      this.rival = rivalFor(this.round);
      this.hp = this.rival.hp;
      this.sign = null;
      this.go('intro');
      this.events.push({ type: 'intro' });
    }
  }
}
