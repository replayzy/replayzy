import { describe, expect, it } from 'vitest';
import { noteFrequency } from './music';
import type { Tune } from './music';

const tune: Tune = { bpm: 100, root: 110, scale: [0, 3, 7], bass: '0', lead: '.' };

describe('noteFrequency', () => {
  it('sigue la escala y sube de octava al acabarla', () => {
    expect(noteFrequency(tune, 0)).toBe(110);
    expect(noteFrequency(tune, 2)).toBeCloseTo(110 * 2 ** (7 / 12));
    expect(noteFrequency(tune, 3)).toBeCloseTo(220);
  });
});
