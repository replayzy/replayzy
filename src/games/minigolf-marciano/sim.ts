import type { Hole } from './levels';

export const FIELD = { width: 100, height: 60 } as const;
export const BALL = 1.4;
export const CUP = 2.6;
export const MAX_SPEED = 105;
const FRICTION = 26;

export interface Ball { x: number; y: number; vx: number; vy: number }
export type Event = 'wall' | 'cup' | 'stop' | null;

/** Un paso de la bola. Lo usan la partida y el test que comprueba los hoyos. */
export function moveBall(ball: Ball, hole: Hole, dt: number): Event {
  let speed = Math.hypot(ball.vx, ball.vy);
  let drag = FRICTION;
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
  speed = Math.hypot(ball.vx, ball.vy);
  const next = Math.max(0, speed - drag * dt);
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
  for (const [x, y, w, h] of hole.walls ?? []) {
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
  if (far < CUP && next < 62) return 'cup';
  if (next < 1.2 && !pulled) {
    ball.vx = ball.vy = 0;
    return 'stop';
  }
  return hit ? 'wall' : null;
}
