import { planetOf } from './levels';
import type { Hole } from './levels';

export const FIELD = { width: 100, height: 60 } as const;
export const BALL = 1.4;
export const CUP = 2.6;
export const MAX_SPEED = 105;
const FRICTION = 26;

export interface Ball { x: number; y: number; vx: number; vy: number }
export type Event = 'wall' | 'cup' | 'stop' | 'pit' | 'portal' | 'boost' | null;

export const PORTAL = 3;
/** Dónde está un muro que se mueve. */
export const moverAt = ([x, y, , , dx, dy, period]: NonNullable<Hole['movers']>[number], clock: number) => {
  const swing = Math.sin((clock / period) * Math.PI * 2);
  return { x: x + dx * swing, y: y + dy * swing };
};

/** Un paso de la bola. Lo usan la partida y el test que comprueba los hoyos. */
export function moveBall(ball: Ball, hole: Hole, dt: number, clock = 0, ease = 1): Event {
  let speed = Math.hypot(ball.vx, ball.vy);
  let drag = planetOf(hole) === 1 ? FRICTION * 0.68 : FRICTION;
  let event: Event = null;
  for (const [x, y, r] of hole.dust ?? []) if (Math.hypot(ball.x - x, ball.y - y) < r) drag = 95;
  let pulled = false;
  for (const [list, sign] of [[hole.craters, 1], [hole.geysers, -1]] as const) for (const [x, y, r] of list ?? []) {
    const [dx, dy] = [x - ball.x, y - ball.y];
    const d = Math.hypot(dx, dy) || 0.01;
    if (d > r * 1.9) continue;
    const force = 62 * (1 - d / (r * 1.9)) * sign;
    ball.vx += (dx / d) * force * dt;
    ball.vy += (dy / d) * force * dt;
    // En el fondo del cráter se queda quieta; el géiser siempre expulsa.
    if (sign < 0 || d > 1.2) pulled = true;
  }
  for (const [x, y, w, h, dx, dy] of hole.boosts ?? []) if (ball.x > x && ball.x < x + w && ball.y > y && ball.y < y + h) {
    ball.vx += dx * 190 * dt;
    ball.vy += dy * 190 * dt;
    pulled = true;
    event = 'boost';
  }
  speed = Math.hypot(ball.vx, ball.vy);
  const next = Math.min(MAX_SPEED * 1.15, Math.max(0, speed - drag * dt));
  if (speed > 0) {
    ball.vx *= next / speed;
    ball.vy *= next / speed;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  let hit = false;
  if (ball.x < BALL || ball.x > FIELD.width - BALL) {
    ball.x = Math.min(FIELD.width - BALL, Math.max(BALL, ball.x));
    ball.vx *= -0.82;
    hit = true;
  }
  if (ball.y < BALL || ball.y > FIELD.height - BALL) {
    ball.y = Math.min(FIELD.height - BALL, Math.max(BALL, ball.y));
    ball.vy *= -0.82;
    hit = true;
  }
  for (const [ax, ay, bx, by] of hole.portals ?? []) for (const [ix, iy, ox, oy] of [[ax, ay, bx, by], [bx, by, ax, ay]] as const) {
    if (event === 'portal' || Math.hypot(ball.x - ix, ball.y - iy) > PORTAL || next < 1) continue;
    ball.x = ox + (ball.vx / next) * (PORTAL + 0.6);
    ball.y = oy + (ball.vy / next) * (PORTAL + 0.6);
    event = 'portal';
  }
  for (const [x, y, half, turns] of hole.mills ?? []) {
    // Dos aspas en cruz: la bola choca con el punto más cercano de cada una.
    for (const extra of [0, Math.PI / 2]) {
      const angle = clock * turns * Math.PI * 2 + extra;
      const [cx, cy] = [Math.cos(angle), Math.sin(angle)];
      const along = Math.min(half, Math.max(-half, (ball.x - x) * cx + (ball.y - y) * cy));
      const [dx, dy] = [ball.x - x - cx * along, ball.y - y - cy * along];
      const d = Math.hypot(dx, dy) || 0.01;
      if (d >= BALL + 0.8) continue;
      const [nx, ny] = [dx / d, dy / d];
      ball.x += nx * (BALL + 0.8 - d);
      ball.y += ny * (BALL + 0.8 - d);
      const spin = turns * Math.PI * 2 * along;
      const into = (ball.vx + cy * spin) * nx + (ball.vy - cx * spin) * ny;
      if (into < 0) {
        ball.vx -= 1.8 * into * nx;
        ball.vy -= 1.8 * into * ny;
        hit = true;
      }
    }
  }
  const moving = (hole.movers ?? []).map((mover) => {
    const { x, y } = moverAt(mover, clock);
    return [x, y, mover[2], mover[3]] as const;
  });
  for (const [x, y, w, h] of [...(hole.walls ?? []), ...moving]) {
    const [px, py] = [Math.min(x + w, Math.max(x, ball.x)), Math.min(y + h, Math.max(y, ball.y))];
    const [dx, dy] = [ball.x - px, ball.y - py];
    const d = Math.hypot(dx, dy);
    if (d >= BALL || d === 0) continue;
    const [nx, ny] = [dx / d, dy / d];
    ball.x = px + nx * BALL;
    ball.y = py + ny * BALL;
    const along = ball.vx * nx + ball.vy * ny;
    if (along < 0) {
      ball.vx -= 1.82 * along * nx;
      ball.vy -= 1.82 * along * ny;
      hit = true;
    }
  }
  const far = Math.hypot(ball.x - hole.cup[0], ball.y - hole.cup[1]);
  if (far < CUP * ease && next < 62) return 'cup';
  for (const [x, y, w, h] of hole.pits ?? []) if (ball.x > x + 0.6 && ball.x < x + w - 0.6 && ball.y > y + 0.6 && ball.y < y + h - 0.6) return 'pit';
  if (next < 1.2 && !pulled) {
    ball.vx = ball.vy = 0;
    return 'stop';
  }
  return hit ? 'wall' : event;
}
