import { describe, expect, it } from 'vitest';
import { LEVELS } from './levels';
import { MicelioSim } from './sim';
import type { LevelSetup } from './sim';

/** Juega el bando del jugador con la misma cabeza que los rivales. */
function botWins(level: LevelSetup, seed: number, think: number): boolean {
  const sim = new MicelioSim(level, seed);
  let next = 1;
  while (sim.winner === null && sim.time < 300) {
    sim.update(1 / 30);
    if (sim.time > next) {
      next += think;
      sim.playTurn(1, 0.5);
    }
  }
  return sim.winner === 1;
}

const duel: LevelSetup = {
  think: 999, aggression: 0,
  nodes: [
    { x: 0, y: 0, kind: 'large', owner: 1, units: 40 },
    { x: 200, y: 0, kind: 'small', owner: 2, units: 5 },
  ],
};

describe('Micelio', () => {
  it.each(LEVELS)('nivel $id: un jugador sencillo puede ganarlo', (level) => {
    let wins = 0;
    for (let seed = 1; seed <= 10; seed++) wins += Number(botWins(level, seed, 1.2)) + Number(botWins(level, seed, 2.5));
    expect(wins).toBeGreaterThanOrEqual(3);
  });

  it('enviar gasta la mitad y conquistar el último nodo da la victoria', () => {
    const sim = new MicelioSim(duel, 1);
    expect(sim.send(0, 1)).toBe(true);
    expect(sim.nodes[0]!.units).toBe(20);
    while (sim.time < 5) {
      sim.update(1 / 60);
      if (sim.winner !== null) break;
    }
    expect(sim.winner).toBe(1);
  });

  it('un tronco corta el paso', () => {
    const sim = new MicelioSim({ ...duel, walls: [[100, -50, 100, 50]] }, 1);
    expect(sim.send(0, 1)).toBe(false);
  });

  it('las torres derriban lo que pasa cerca y los poderes gastan energía', () => {
    const sim = new MicelioSim({ ...duel, nodes: [...duel.nodes, { x: 100, y: 60, kind: 'tower', owner: 2, units: 5 }] }, 1);
    sim.send(0, 1);
    for (let i = 0; i < 90; i++) sim.update(1 / 60);
    expect(sim.events.filter((event) => event.type === 'shot').length).toBeGreaterThan(1);
    expect(sim.power('rush')).toBe(true);
    expect(sim.power('rain')).toBe(false);
  });

  it('no se puede mandar desde setas ajenas a la partida ni a sí misma', () => {
    const sim = new MicelioSim(duel, 1);
    expect(sim.send(0, 0)).toBe(false);
    expect(sim.send(9, 1)).toBe(false);
  });
});
