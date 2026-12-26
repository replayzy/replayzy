import { describe, expect, it } from 'vitest';
import { STEP } from '@/game-kit/types';
import { LEVELS } from './levels';
import { parseLevel, spawn, step } from './sim';
import { solve } from './solver';

describe('Paso Doble', () => {
  it.each(LEVELS)('nivel $id: se puede terminar con el cristal y con margen de tiempo', (source) => {
    const best = solve(parseLevel(source), true);
    expect(best).not.toBeNull();
    expect(source.par).toBeGreaterThan((best?.time ?? 0) * 1.4);
  });

  it('cada salto cambia de mundo y mantener pulsado no repite el salto', () => {
    const level = parseLevel(LEVELS[0]!);
    let p = spawn(level);
    for (let i = 0; i < 240; i++) p = step(level, p, { move: 0, jump: i > 60 }, STEP);
    expect(p).toMatchObject({ world: 'B', jumps: 1, grounded: true });
  });

  it('un bloque que aparece encima no atrapa al jugador', () => {
    const level = parseLevel({ id: 'x', name: '', hint: '', par: 1, rows: ['......', '......', 'P.B..E', '######'] });
    let p = { ...spawn(level), x: 100, world: 'B' as const };
    for (let i = 0; i < 60; i++) p = step(level, p, { move: 1, jump: false }, STEP) as typeof p;
    expect(p.x).toBeGreaterThan(130);
  });
});
