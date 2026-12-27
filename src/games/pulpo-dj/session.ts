import { createRng } from '@/game-kit/math';
import type { Rng } from '@/game-kit/math';

/**
 * Notas: tap = tocar, hold = mantener hasta el final, gold = vale el triple, jelly = medusa: no hay que tocarla.
 */
export type Kind = 'tap' | 'hold' | 'gold' | 'jelly';
export interface Note { at: number; lane: number; kind: Kind; len: number; pitch: number; /** 0 en camino, 1 acertada, 2 fallada, 3 sujeta. */ state: 0 | 1 | 2 | 3 }
export interface Track { name: string; bpm: number; scale: readonly number[]; bass: readonly number[]; half: number; hold: number; twin: number; jelly: number; beats: number }
export type SessionEvent = { type: 'hit'; note: Note; quality: 'perfect' | 'good' } | { type: 'miss' | 'sting' | 'held' | 'dropped'; note: Note } | { type: 'empty'; lane: number } | { type: 'beat'; beat: number; bass: number } | { type: 'track'; index: number } | { type: 'fever' | 'cool' | 'dead' };

/** Seis temas, cada uno con su compás y sus manías. Al acabar, vuelta a empezar más deprisa. */
export const TRACKS: readonly Track[] = [
  { name: 'Marea suave', bpm: 96, scale: [0, 2, 4, 7, 9, 12, 14, 16], bass: [0, 0, 5, 7], half: 0.08, hold: 0, twin: 0, jelly: 0, beats: 48 },
  { name: 'Coral Bay', bpm: 104, scale: [0, 3, 5, 7, 10, 12, 15, 17], bass: [0, 3, 5, 3], half: 0.2, hold: 0.16, twin: 0, jelly: 0, beats: 56 },
  { name: 'Medusa Disco', bpm: 112, scale: [0, 2, 3, 7, 8, 12, 14, 15], bass: [0, 0, 8, 7], half: 0.24, hold: 0.1, twin: 0.08, jelly: 0.16, beats: 60 },
  { name: 'Abisal', bpm: 118, scale: [0, 1, 5, 7, 8, 12, 13, 17], bass: [0, 1, 0, 8], half: 0.3, hold: 0.2, twin: 0.12, jelly: 0.12, beats: 64 },
  { name: 'Volcán techno', bpm: 126, scale: [0, 3, 5, 6, 10, 12, 15, 17], bass: [0, 0, 0, 3], half: 0.42, hold: 0.08, twin: 0.2, jelly: 0.12, beats: 72 },
  { name: 'Tesoro hundido', bpm: 132, scale: [0, 4, 5, 7, 11, 12, 16, 17], bass: [0, 5, 7, 5], half: 0.46, hold: 0.16, twin: 0.22, jelly: 0.16, beats: 80 },
];
export const LEAD = 2.4;
export const GOOD = 0.15;
const FEVER = 9;

export class Session {
  notes: Note[] = [];
  readonly events: SessionEvent[] = [];
  song = 0;
  energy = 1;
  combo = 0;
  best = 0;
  score = 0;
  perfects = 0;
  hits = 0;
  /** De 0 a 1; al llenarse se puede desatar la fiebre. */
  charge = 0;
  fever = 0;
  fevers = 0;
  /** Temas empezados, contando repeticiones. */
  index = 0;
  dead = false;
  private readonly held: (Note | null)[] = [null, null, null, null];
  private readonly busy = [0, 0, 0, 0];
  private readonly rng: Rng;
  private readonly perks: { window: number; energy: number; fever: number };
  private composed = 0;
  private composedBeat = 0;
  private beatAt = LEAD;
  private nextBeat = LEAD;
  private beat = 0;
  private started = -1;
  private degree = 3;
  private readonly marks: { at: number; index: number; gap: number }[] = [];

  constructor(seed: number, perks = { window: 0, energy: 0, fever: 0 }) {
    this.rng = createRng(seed);
    this.perks = perks;
    this.compose();
  }

  get track() { return TRACKS[this.index % TRACKS.length]!; }
  get perfectWindow() { return 0.06 + this.perks.window * 0.008; }
  get multiplier() { return Math.min(4, 1 + Math.floor(this.combo / 12)) * (this.fever > 0 ? 2 : 1); }
  private pace(index: number) { return 60 / (TRACKS[index % TRACKS.length]!.bpm * (1 + Math.floor(index / TRACKS.length) * 0.12)); }

  private compose() {
    while (this.beatAt < this.song + 4) {
      const { rng } = this;
      const index = this.composed;
      const track = TRACKS[index % TRACKS.length]!;
      const gap = this.pace(index);
      if (this.composedBeat === 0) this.marks.push({ at: this.beatAt, index, gap });
      const lap = Math.floor(index / TRACKS.length);
      // Los cuatro últimos pulsos de cada tema son para respirar.
      if (this.composedBeat < track.beats - 4 && !(this.composedBeat % 16 === 15)) {
        const open = [0, 1, 2, 3].filter((lane) => this.busy[lane]! < this.beatAt - gap * 0.4);
        const lane = open[Math.floor(rng() * open.length)];
        this.degree = Math.max(0, Math.min(7, this.degree + Math.round((rng() - 0.5) * 4)));
        if (lane !== undefined) {
          const hold = rng() < track.hold;
          const gold = !hold && this.composedBeat % 16 === 8;
          this.put(this.beatAt, lane, hold ? 'hold' : gold ? 'gold' : 'tap', hold ? gap * (rng() < 0.5 ? 2 : 1) : 0, track, 0);
          const others = open.filter((item) => item !== lane);
          const other = others[Math.floor(rng() * others.length)];
          if (other !== undefined) {
            if (this.composedBeat % 4 === 0 && rng() < track.twin * 2) this.put(this.beatAt, other, 'tap', 0, track, 2);
            else if (rng() < track.jelly) this.put(this.beatAt, other, 'jelly', 0, track, 0);
            else if (rng() < track.half + lap * 0.1) this.put(this.beatAt + gap / 2, other, 'tap', 0, track, 1);
          }
        }
      }
      this.beatAt += gap;
      this.composedBeat += 1;
      if (this.composedBeat >= track.beats) {
        this.composedBeat = 0;
        this.composed += 1;
      }
    }
  }

  private put(at: number, lane: number, kind: Kind, len: number, track: Track, up: number) {
    this.notes.push({ at, lane, kind, len, pitch: 2 ** (track.scale[(this.degree + up) % 8]! / 12), state: 0 });
    this.busy[lane] = at + len;
  }

  press(lane: number) {
    if (this.dead) return;
    const near = this.notes.filter((note) => note.state === 0 && note.lane === lane && Math.abs(note.at - this.song) < GOOD).toSorted((a, b) => Math.abs(a.at - this.song) - Math.abs(b.at - this.song))[0];
    if (!near) {
      // Tocar sin nota sólo castiga si ya ha empezado la canción.
      if (this.song > LEAD - 0.5) this.hurt(0.03);
      this.events.push({ type: 'empty', lane });
      return;
    }
    if (near.kind === 'jelly') {
      near.state = 2;
      this.hurt(0.14);
      this.events.push({ type: 'sting', note: near });
      return;
    }
    const perfect = Math.abs(near.at - this.song) < this.perfectWindow;
    this.combo += 1;
    this.best = Math.max(this.best, this.combo);
    this.hits += 1;
    if (perfect) this.perfects += 1;
    this.score += (perfect ? 20 : 10) * this.multiplier * (near.kind === 'gold' ? 3 : 1);
    this.energy = Math.min(1, this.energy + (perfect ? 0.03 : 0.018));
    if (this.fever <= 0) this.charge = Math.min(1, this.charge + (perfect ? 0.028 : 0.014) * (near.kind === 'gold' ? 3 : 1));
    near.state = near.kind === 'hold' ? 3 : 1;
    if (near.kind === 'hold') this.held[lane] = near;
    this.events.push({ type: 'hit', note: near, quality: perfect ? 'perfect' : 'good' });
  }

  release(lane: number) {
    const note = this.held[lane];
    this.held[lane] = null;
    if (!note || note.state !== 3) return;
    if (this.song < note.at + note.len - GOOD) {
      note.state = 2;
      this.combo = 0;
      this.events.push({ type: 'dropped', note });
    } else this.finish(note);
  }

  private finish(note: Note) {
    note.state = 1;
    this.held[note.lane] = null;
    this.score += 20 * this.multiplier;
    this.events.push({ type: 'held', note });
  }

  /** Desata la fiebre: puntos dobles y los fallos no quitan luz. */
  burst() {
    if (this.charge < 1 || this.fever > 0 || this.dead) return false;
    this.charge = 0;
    this.fever = FEVER + this.perks.fever * 1.5;
    this.fevers += 1;
    this.events.push({ type: 'fever' });
    return true;
  }

  private hurt(amount: number) {
    this.combo = 0;
    if (this.fever <= 0) this.energy -= amount * (1 - this.perks.energy * 0.09);
  }

  update(dt: number) {
    if (this.dead) return;
    this.song += dt;
    this.compose();
    if (this.fever > 0 && (this.fever -= dt) <= 0) this.events.push({ type: 'cool' });
    const mark = this.marks.findLast(({ at }) => at <= this.song + 0.001);
    if (mark && mark.index !== this.started) {
      this.started = this.index = mark.index;
      this.beat = 0;
      this.nextBeat = mark.at;
      this.events.push({ type: 'track', index: mark.index });
    }
    if (mark && this.song >= this.nextBeat) {
      this.events.push({ type: 'beat', beat: this.beat, bass: 2 ** (this.track.bass[Math.floor(this.beat / 4) % 4]! / 12) });
      this.beat += 1;
      this.nextBeat += mark.gap;
    }
    for (const note of this.notes) {
      if (note.state === 3 && this.song >= note.at + note.len) this.finish(note);
      if (note.state !== 0 || note.at > this.song - GOOD) continue;
      note.state = note.kind === 'jelly' ? 1 : 2;
      if (note.kind === 'jelly') continue;
      this.hurt(0.11);
      this.events.push({ type: 'miss', note });
    }
    this.notes = this.notes.filter((note) => note.at + note.len > this.song - 0.6);
    if (this.energy <= 0) {
      this.dead = true;
      this.events.push({ type: 'dead' });
    }
  }
}
