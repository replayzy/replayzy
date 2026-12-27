import { describe, expect, it } from 'vitest';
import { LEAD, Session, TRACKS } from './session';

/** Toca con un desfase aleatorio de hasta `slop` segundos. */
function play(seed: number, slop: number, limit: number) {
  const session = new Session(seed);
  const plan = new Map<object, number>();
  let salt = seed * 97;
  const loose = () => (salt = (salt * 16807) % 2147483647) / 2147483647;
  while (!session.dead && session.song < limit) {
    session.update(1 / 120);
    for (const note of session.notes) {
      if (note.kind === 'jelly' || note.state !== 0) continue;
      if (!plan.has(note)) plan.set(note, note.at + (loose() - 0.5) * 2 * slop);
      if (session.song >= plan.get(note)!) session.press(note.lane);
    }
    session.events.length = 0;
  }
  return session;
}

describe('pulpo dj', () => {
  it('jugando a tiempo no se apaga nunca la pista', () => {
    for (const seed of [1, 2, 3]) {
      const session = play(seed, 0.04, 260);
      expect(session.dead).toBe(false);
      expect(session.index).toBeGreaterThan(5);
      expect(session.combo).toBe(session.hits);
    }
  });
  it('con el ritmo regular se aguanta un rato, pero no siempre', () => {
    const spans = [1, 2, 3, 4, 5].map((seed) => play(seed, 0.21, 400).song);
    expect(Math.min(...spans)).toBeGreaterThan(20);
    expect(Math.min(...spans)).toBeLessThan(400);
  });
  it('sin tocar nada, se va la luz', () => {
    const session = new Session(4);
    while (!session.dead && session.song < 60) session.update(1 / 60);
    expect(session.song).toBeLessThan(15);
  });
  it('las partituras se pueden tocar: dos dedos como mucho y sin pisarse en el carril', () => {
    const session = new Session(9);
    const all = new Set(session.notes);
    while (session.song < 300) {
      session.energy = 1;
      session.update(1 / 30);
      for (const note of session.notes) all.add(note);
    }
    const notes = [...all].toSorted((a, b) => a.at - b.at);
    expect(notes[0]!.at).toBeGreaterThanOrEqual(LEAD);
    for (const [i, note] of notes.entries()) {
      const near = notes.slice(i + 1, i + 12);
      expect(near.filter((other) => Math.abs(other.at - note.at) < 0.01).length).toBeLessThanOrEqual(1);
      for (const other of near) if (other.lane === note.lane) expect(other.at - note.at - note.len).toBeGreaterThan(0.12);
    }
    expect(new Set(notes.map(({ kind }) => kind)).size).toBe(4);
  });
  it('la fiebre dobla los puntos y perdona los fallos', () => {
    const session = new Session(1);
    expect(session.burst()).toBe(false);
    session.charge = 1;
    expect(session.burst()).toBe(true);
    expect(session.multiplier).toBe(2);
    while (session.fever > 1) session.update(1 / 60);
    expect(session.energy).toBe(1);
    expect(TRACKS).toHaveLength(6);
  });
});
