import { describe, expect, it } from 'vitest';
import { STEP } from '@/game-kit/types';
import { moonAt, OrbitSim, orbitSpeed } from './sim';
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
      const speed = orbitSpeed(s.jumps) * (s.planets[s.current]!.kind === 'star' ? 1.3 : 1);
      const eta = s.time + Math.hypot(next.x - s.x, next.y - s.y) / speed;
      const dx = next.baseX + Math.sin(eta * next.swaySpeed + next.phase) * next.sway - s.x;
      const dy = next.y - s.y;
      const ahead = dx * dirX + dy * dirY;
      if (ahead > 0 && Math.abs(dx * dirY - dy * dirX) < next.ring - margin) {
        // Mira si en la recta hay algún asteroide o la luna del siguiente.
        const clear = Array.from({ length: 60 }, (_, i) => i / 60).every((t) => {
          const [x, y] = [s.x + dirX * speed * t, s.y + dirY * speed * t];
          const moon = moonAt(next, s.time + t);
          return Math.hypot(x - next.x, y - next.y) < next.ring || (next.kind !== 'moon' || Math.hypot(x - moon.x, y - moon.y) > 26) && s.rocks.every((rock) => Math.hypot(x - rock.x, y - rock.y) > rock.size + 14);
        });
        if (clear) sim.launch();
      }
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

  it('el escudo devuelve al planeta en vez de perder', () => {
    const sim = new OrbitSim(4, { shield: 1, life: 0, magnet: 0 });
    sim.state.angle = 0;
    sim.state.spin = 1;
    sim.launch();
    while (sim.state.flying) sim.update(STEP);
    expect(sim.state.lost).toBe(false);
    expect(sim.state.shield).toBe(0);
    expect(sim.events.at(-1)).toEqual({ type: 'saved', reason: 'void' });
  });

  it('aparecen todos los tipos de planeta y los regalos', () => {
    const { planets, gifts, rocks } = playBot(5, 30);
    expect(new Set(planets.map(({ kind }) => kind)).size).toBe(5);
    expect(gifts.length).toBeGreaterThan(3);
    expect(rocks.length).toBeGreaterThan(5);
  });
});
