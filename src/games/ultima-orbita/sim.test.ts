import { describe, expect, it } from 'vitest';
import { STEP } from '@/game-kit/types';
import { OrbitSim, orbitSpeed } from './sim';
import type { Planet } from './sim';

/** Suelta cuando la tangente pasa a menos de `margin` del borde de captura del siguiente planeta. */
function playBot(seed: number, margin: number, maxTime = 90) {
  const sim = new OrbitSim(seed);
  const s = sim.state;
  while (!s.lost && s.time < maxTime) {
    if (!s.flying) {
      const next = s.planets[s.current + 1] as Planet;
      const dirX = -Math.sin(s.angle) * s.spin;
      const dirY = Math.cos(s.angle) * s.spin;
      // Los planetas que se mueven hay que anticiparlos.
      const eta = s.time + Math.hypot(next.x - s.x, next.y - s.y) / orbitSpeed(s.jumps);
      const dx = next.baseX + Math.sin(eta * next.swaySpeed + next.phase) * next.sway - s.x;
      const dy = next.y - s.y;
      const ahead = dx * dirX + dy * dirY;
      if (ahead > 0 && Math.abs(dx * dirY - dy * dirX) < next.ring - margin) sim.launch();
    }
    sim.update(STEP);
  }
  return s;
}

describe('Última Órbita', () => {
  it('siempre hay un salto posible al planeta siguiente', () => {
    for (let seed = 1; seed <= 25; seed++) expect(playBot(seed, 30).jumps).toBeGreaterThan(50);
  });

  it('esperar demasiado hace colapsar el planeta', () => {
    const sim = new OrbitSim(3);
    sim.state.jumps = 1;
    for (let t = 0; t < 10; t += STEP) sim.update(STEP);
    expect(sim.state.lost).toBe(true);
    expect(sim.events.at(-1)).toEqual({ type: 'lost', reason: 'collapse' });
  });

  it('la misma semilla genera la misma partida', () => {
    expect(playBot(7, 30, 30).score).toBe(playBot(7, 30, 30).score);
  });
});
