import { describe, expect, it } from 'vitest';
import { createRng } from '@/game-kit/math';
import { LEVELS } from './levels';
import { chooseShot, FIELD, kickoff, MAX, mirror, moving, preview, stepField } from './sim';
import type { Body } from './sim';

interface Player { tries: number; aim: number }
/** Goles de cada equipo tras `matches` partidos de 14 tiros en el campo de un rival. */
function play(level: (typeof LEVELS)[number], one: Player, two: Player, matches: number, seed: number) {
  const rng = createRng(seed);
  const goals = { 1: 0, 2: 0 };
  for (let match = 0; match < matches; match++) {
    let bodies = kickoff(level.caps);
    for (let shot = 0; shot < 14; shot++) {
      const first = (shot + match) % 2 === 0;
      const { tries, aim } = first ? one : two;
      let field: Body[] = first ? mirror(bodies) : bodies.map((body) => ({ ...body }));
      const { cap, angle, force } = chooseShot(field, tries, aim, rng, level.props);
      Object.assign(field[cap]!, { vx: Math.cos(angle) * force * MAX, vy: Math.sin(angle) * force * MAX });
      field = first ? mirror(field) : field;
      let event: ReturnType<typeof stepField> = null;
      for (let i = 0; i < 500 && event !== 1 && event !== 2 && moving(field); i++) event = stepField(field, 1 / 60, level.props);
      bodies = field;
      if (event === 1 || event === 2) {
        goals[event] += 1;
        bodies = kickoff(level.caps);
      }
    }
  }
  return goals;
}

describe('chapas', () => {
  it.each(LEVELS)('la mesa de $name es simétrica y deja sitio a las chapas', ({ caps, props }) => {
    expect(caps).toHaveLength(3);
    for (const prop of props) {
      expect(props.some((twin) => twin.kind === prop.kind && Math.abs(twin.x - (100 - prop.x)) < 0.01 && Math.abs(twin.y - (60 - prop.y)) < 0.01)).toBe(true);
      if (prop.kind === 'glass' || prop.kind === 'cork') for (const body of kickoff(caps)) expect(Math.hypot(body.x - prop.x, body.y - prop.y)).toBeGreaterThan(body.r + prop.r);
    }
  });
  it('el rival fuerte gana al flojo', () => {
    const goals = play(LEVELS[0]!, { tries: 8, aim: 0.3 }, { tries: 60, aim: 0.03 }, 6, 11);
    expect(goals[2]).toBeGreaterThan(goals[1]);
    expect(goals[2]).toBeGreaterThan(3);
  });
  it('a los primeros rivales se les gana apuntando bien, y el último aprieta', () => {
    const me = { tries: 40, aim: 0.06 };
    const easy = play(LEVELS[0]!, me, LEVELS[0]!, 6, 3);
    const hard = play(LEVELS[15]!, me, LEVELS[15]!, 6, 3);
    expect(easy[1]).toBeGreaterThan(easy[2] * 1.5);
    expect(hard[2]).toBeGreaterThanOrEqual(hard[1] * 0.7);
  });
  it('todo se para sin salirse de la mesa', () => {
    const rng = createRng(5);
    for (const { caps, props } of LEVELS) {
      const bodies = kickoff(caps);
      for (const body of bodies) Object.assign(body, { vx: (rng() - 0.5) * 2 * MAX, vy: (rng() - 0.5) * 2 * MAX });
      let steps = 0;
      for (; steps < 1800 && moving(bodies); steps++) stepField(bodies, 1 / 60, props);
      expect(steps).toBeLessThan(1800);
      for (const { x, y, team } of bodies) if (team) expect(x >= 0 && x <= FIELD.width && y >= 0 && y <= FIELD.height).toBe(true);
    }
  });
  it('la guía enseña hacia dónde saldrá el garbanzo', () => {
    const { path, ball } = preview(kickoff(), 0, MAX, 0, 200, []);
    expect(path.length).toBeGreaterThan(3);
    expect(ball.at(-1)!.x).toBeGreaterThan(60);
  });
});
