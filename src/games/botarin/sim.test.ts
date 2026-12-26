import { describe, expect, it } from 'vitest';
import { STEP } from '@/game-kit/types';
import { BotarinSim, linePower, metersOf, WORLD_WIDTH } from './sim';

const drawUnder = (sim: BotarinSim, tilt: number) => {
  const { x, y, vx } = sim.state;
  const center = x + vx * 0.12;
  sim.addLine(center - 45, y + 70 - tilt, center + 45, y + 70 + tilt);
};

/** ¿Cuánto sube y sobrevive Botarín durante un segundo largo con esta inclinación? */
function preview(sim: BotarinSim, tilt: number): number {
  const copy = new BotarinSim(0);
  // `generated` a -infinito: la copia no debe inventar obstáculos nuevos.
  Object.assign(copy, { state: structuredClone(sim.state), generated: -Infinity });
  drawUnder(copy, tilt);
  for (let t = 0; t < 1.3 && !copy.state.dead; t += STEP) copy.update(STEP);
  return (copy.state.dead ? -1e6 : 0) - copy.state.peak - Math.abs(copy.state.x - WORLD_WIDTH / 2);
}

/** Pone una línea bajo Botarín cada vez que cae, eligiendo la inclinación más segura. */
function playBot(seed: number, maxTime = 60) {
  const sim = new BotarinSim(seed);
  const s = sim.state;
  while (!s.dead && s.time < maxTime) {
    if (s.vy > 100 && s.lines.length === 0) {
      const tilts = [-24, -12, 0, 12, 24].map((tilt) => ({ tilt, value: preview(sim, tilt) }));
      drawUnder(sim, tilts.reduce((a, b) => (b.value > a.value ? b : a)).tilt);
    }
    sim.update(STEP);
  }
  return s;
}

describe('Botarín', () => {
  it('sin dibujar nada se acaba perdiendo', () => {
    const sim = new BotarinSim(1);
    for (let t = 0; t < 120 && !sim.state.dead; t += STEP) sim.update(STEP);
    expect(sim.state.dead).toBe(true);
  });

  it('dibujando con cabeza se sube mucho', () => {
    const heights = Array.from({ length: 12 }, (_, seed) => metersOf(playBot(seed + 1))).sort((a, b) => a - b);
    expect(heights[6]).toBeGreaterThan(250);
  });

  it('las líneas cortas rebotan más y las diminutas se ignoran', () => {
    expect(linePower(50)).toBeGreaterThan(linePower(160));
    expect(new BotarinSim(1).addLine(0, 0, 10, 0)).toBe(false);
  });

  it('nunca atraviesa una línea a velocidad máxima', () => {
    const sim = new BotarinSim(2);
    Object.assign(sim.state, { x: 240, y: -100, vx: 0, vy: 900, clouds: [], stars: [], urchins: [] });
    sim.addLine(190, 20, 290, 20);
    for (let i = 0; i < 40 && sim.state.bounces === 0; i++) sim.update(STEP);
    expect(sim.state.bounces).toBe(1);
    expect(sim.state.vy).toBeLessThan(-500);
  });
});
