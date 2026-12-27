import { describe, expect, it } from 'vitest';
import { createRng } from '@/game-kit/math';
import { LEVELS } from './levels';
import { Plumbing } from './plumbing';

describe('gotera', () => {
  it.each(LEVELS)('$id. $name se resuelve justo con los giros ideales', (level) => {
    const job = new Plumbing(level);
    expect(job.solved).toBe(false);
    expect(job.par).toBeGreaterThan(3);
    job.pipes.forEach((pipe, i) => {
      if (!pipe || (pipe.link >= 0 && pipe.link < i)) return;
      for (let k = job.turnsFor(i); k > 0; k--) expect(job.turn(i)).toBe(true);
    });
    expect(job.moves).toBe(job.par);
    expect(job.solved).toBe(true);
    expect(job.leaks()).toHaveLength(0);
  });
  it('los tubos oxidados no giran y los engranajes giran a la vez', () => {
    const job = new Plumbing(LEVELS[16]!);
    const rusty = job.pipes.findIndex((pipe) => pipe?.rusty);
    expect(job.turn(rusty)).toBe(false);
    const gear = job.pipes.findIndex((pipe) => pipe && pipe.link >= 0);
    job.turn(gear);
    expect(job.pipes[job.pipes[gear]!.link]!.turns).toBe(1);
  });
  it('los planos difíciles tienen agua fría y caliente repartida', () => {
    for (const level of LEVELS.filter(({ hot }) => hot)) {
      const job = new Plumbing(level);
      for (const water of [1, 2]) expect(job.pipes.filter((pipe) => pipe?.water === water).length).toBeGreaterThan(job.total * 0.28);
    }
  });
  it('la llave maestra acaba arreglando cualquier plano', () => {
    const job = new Plumbing(LEVELS[29]!);
    const rng = createRng(2);
    for (let i = 0; i < 60 && !job.solved; i++) job.fix(rng);
    expect(job.solved).toBe(true);
    expect(job.moves).toBe(0);
  });
});
