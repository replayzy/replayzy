import { FEET } from './flight';
import type { Flight } from './flight';

/** Piloto automático de la portada y de las pruebas: sube, cruza y baja frenando. */
export function fly(ship: Flight) {
  const { goal, level } = ship;
  const far = goal.x - ship.x;
  const near = Math.abs(far) < goal.w * 0.32;
  // Altura de crucero: por encima de todo lo que queda hasta la plataforma.
  let top = goal.y;
  for (let i = 0; i <= 12; i++) top = Math.max(top, ship.ground(ship.x + (far * i) / 12));
  const cruise = Math.min(38, top + 9);
  // Si una piedra viene derecha, se aparta hacia el lado contrario.
  const danger = ship.rocks.find((rock) => {
    const t = (rock.y - ship.y) / -(rock.vy - ship.vy);
    return t > 0 && t < 1.6 && Math.abs(rock.x + rock.vx * t - ship.x - ship.vx * t) < 3.6;
  });
  const dodge = danger ? (danger.x + danger.vx * 0.8 > ship.x ? -6 : 6) : 0;
  const want = Math.max(-8, Math.min(8, far * 0.42 + dodge));
  const high = ship.y - FEET - goal.y;
  const tilt = near && high < 5 ? Math.max(-0.12, Math.min(0.12, -ship.vx * 0.06 - level.wind * 0.12)) : Math.max(-0.55, Math.min(0.55, (want - ship.vx) * 0.22 - level.wind * 0.2));
  ship.turn = tilt - ship.tilt > 0.03 ? 1 : ship.tilt - tilt > 0.03 ? -1 : 0;
  const fall = near ? Math.max(1.6, Math.min(8, high * 0.42)) : Math.max(-6, Math.min(6, (ship.y - cruise) * 0.7));
  ship.burn = ship.rest ? !ship.rest.waiting && ship.settle > 1.3 : -ship.vy > fall || (Math.abs(want - ship.vx) > 2.6 && ship.y < 40 && !near);
}
