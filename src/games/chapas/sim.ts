export const FIELD = { width: 100, height: 60, goal: 11 } as const;
export const CAP = 4;
export const BALL = 2.3;
export const MAX = 120;
const FRICTION = 44;

export interface Body { x: number; y: number; vx: number; vy: number; r: number; mass: number; team: 0 | 1 | 2 }

/** Vaso: rebota. Corcho: rebota más. Charco: resbala. Servilleta: frena. */
export interface Prop { kind: 'glass' | 'cork' | 'spill' | 'napkin'; x: number; y: number; r: number }
const GRIP = { spill: 0.35, napkin: 2.3 } as const;

/** Chapas de los dos equipos y, la última, el garbanzo. */
export function kickoff(foes: readonly (readonly [number, number])[] = [[88, 30], [68, 16], [68, 44]]): Body[] {
  const cap = (x: number, y: number, team: 1 | 2): Body => ({ x, y, vx: 0, vy: 0, r: CAP, mass: 2.4, team });
  return [cap(12, 30, 1), cap(32, 16, 1), cap(32, 44, 1), ...foes.map(([x, y]) => cap(x, y, 2)), { x: 50, y: 30, vx: 0, vy: 0, r: BALL, mass: 1, team: 0 }];
}

export const moving = (bodies: readonly Body[]) => bodies.some((body) => body.vx !== 0 || body.vy !== 0);

/** El mismo campo visto por el otro equipo: sirve para que la máquina tire por cualquiera de los dos. */
export const mirror = (bodies: readonly Body[]): Body[] => [...bodies.slice(3, 6), ...bodies.slice(0, 3), bodies[6]!].map((body) => ({ ...body, x: FIELD.width - body.x, vx: -body.vx, team: ([0, 2, 1] as const)[body.team] }));

/** Un paso. Devuelve el equipo que marca (1 ó 2), 'knock' si hay choque, o null. */
export function stepField(bodies: Body[], dt: number, props: readonly Prop[] = []): 1 | 2 | 'knock' | null {
  let knock = false;
  for (const body of bodies) {
    const speed = Math.sqrt(body.vx * body.vx + body.vy * body.vy);
    if (speed === 0) continue;
    let grip = body.team === 0 ? 0.8 : 1;
    for (const prop of props) if ((prop.kind === 'spill' || prop.kind === 'napkin') && (body.x - prop.x) ** 2 + (body.y - prop.y) ** 2 < prop.r * prop.r) grip *= GRIP[prop.kind];
    const next = Math.max(0, speed - FRICTION * dt * grip);
    body.vx *= next / speed;
    body.vy *= next / speed;
    body.x += body.vx * dt;
    body.y += body.vy * dt;
    const inGoal = body.team === 0 && Math.abs(body.y - FIELD.height / 2) < FIELD.goal - body.r * 0.4;
    if (inGoal) {
      if (body.x < -body.r) return 2;
      if (body.x > FIELD.width + body.r) return 1;
    } else if (body.x < body.r || body.x > FIELD.width - body.r) {
      body.x = Math.min(FIELD.width - body.r, Math.max(body.r, body.x));
      body.vx *= -0.72;
      knock = true;
    }
    if (body.y < body.r || body.y > FIELD.height - body.r) {
      body.y = Math.min(FIELD.height - body.r, Math.max(body.r, body.y));
      body.vy *= -0.72;
      knock = true;
    }
    for (const prop of props) {
      if (prop.kind !== 'glass' && prop.kind !== 'cork') continue;
      const [dx, dy, reach] = [body.x - prop.x, body.y - prop.y, body.r + prop.r];
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d >= reach || d === 0) continue;
      const [nx, ny] = [dx / d, dy / d];
      body.x = prop.x + nx * reach;
      body.y = prop.y + ny * reach;
      const into = body.vx * nx + body.vy * ny;
      if (into >= 0) continue;
      const kick = -(1 + (prop.kind === 'cork' ? 1.2 : 0.7)) * into;
      body.vx += nx * kick;
      body.vy += ny * kick;
      const after = Math.sqrt(body.vx * body.vx + body.vy * body.vy);
      if (after > MAX) {
        body.vx *= MAX / after;
        body.vy *= MAX / after;
      }
      knock = true;
    }
  }
  for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
    const [a, b] = [bodies[i]!, bodies[j]!];
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d >= a.r + b.r || d === 0) continue;
    const [nx, ny] = [dx / d, dy / d];
    const total = a.mass + b.mass;
    const overlap = a.r + b.r - d;
    a.x -= nx * overlap * (b.mass / total);
    a.y -= ny * overlap * (b.mass / total);
    b.x += nx * overlap * (a.mass / total);
    b.y += ny * overlap * (a.mass / total);
    const along = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (along >= 0) continue;
    const push = (-1.86 * along) / (1 / a.mass + 1 / b.mass);
    a.vx -= (push / a.mass) * nx;
    a.vy -= (push / a.mass) * ny;
    b.vx += (push / b.mass) * nx;
    b.vy += (push / b.mass) * ny;
    knock = true;
  }
  return knock ? 'knock' : null;
}

export interface Shot { cap: number; angle: number; force: number }

/** El rival imagina varios tiros y se queda con el que mejor deja el garbanzo. */
export function chooseShot(bodies: readonly Body[], tries: number, aim: number, rng: () => number, props: readonly Prop[] = []): Shot {
  let best: Shot & { value: number } = { cap: 3, angle: Math.PI, force: 0.5, value: -Infinity };
  const ball = bodies.at(-1)!;
  for (let i = 0; i < tries; i++) {
    const cap = 3 + (i % 3);
    const from = bodies[cap]!;
    const shot = { cap, angle: Math.atan2(ball.y - from.y, ball.x - from.x) + (rng() - 0.5) * 0.7, force: 0.45 + rng() * 0.55 };
    const copy = bodies.map((body) => ({ ...body }));
    copy[cap]!.vx = Math.cos(shot.angle) * shot.force * MAX;
    copy[cap]!.vy = Math.sin(shot.angle) * shot.force * MAX;
    let goal: ReturnType<typeof stepField> = null;
    for (let k = 0; k < 200 && goal !== 1 && goal !== 2 && moving(copy); k++) goal = stepField(copy, 1 / 60, props);
    const after = copy.at(-1)!;
    const value = goal === 2 ? 1000 : goal === 1 ? -1000 : -Math.hypot(after.x, (after.y - 30) * 0.7);
    if (value > best.value) best = { ...shot, value };
  }
  return { cap: best.cap, angle: best.angle + (rng() - 0.5) * 2 * aim, force: best.force };
}

/** Por dónde irá la chapa `cap` y, si toca el garbanzo, hacia dónde saldrá él. */
export function preview(bodies: readonly Body[], cap: number, vx: number, vy: number, reach: number, props: readonly Prop[]) {
  const copy = bodies.map((body) => ({ ...body }));
  Object.assign(copy[cap]!, { vx, vy });
  const path: { x: number; y: number }[] = [];
  const ball: { x: number; y: number }[] = [];
  let far = 0;
  for (let i = 0; i < 150 && far < reach && moving(copy); i++) {
    const [body, round] = [copy[cap]!, copy.at(-1)!];
    const event = stepField(copy, 1 / 60, props);
    far += Math.hypot(body.vx, body.vy) / 60;
    if (i % 3 === 0) {
      if (ball.length === 0 || Math.hypot(body.vx, body.vy) > 20) path.push({ x: body.x, y: body.y });
      if (round.vx !== 0 || round.vy !== 0) ball.push({ x: round.x, y: round.y });
    }
    if (event === 1 || event === 2) break;
  }
  return { path, ball };
}
