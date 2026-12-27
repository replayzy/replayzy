import type { LevelSource } from './levels';

export const TILE = 40;
export const PLAYER = { width: 26, height: 32 };
export const RUN = 250;
const GROUND_ACCEL = 2600;
const AIR_ACCEL = 1900;
const GRAVITY = 2100;
const JUMP = 730;
const MAX_FALL = 850;
const SPRING = 1040;
/** Empuje de las cintas. */
const BELT = 120;
const COYOTE = 0.09;
const BUFFER = 0.11;

export type World = 'A' | 'B';

export interface Level {
  width: number;
  height: number;
  tiles: string[];
  start: { x: number; y: number };
  exit: { x: number; y: number };
  crystal: { x: number; y: number } | null;
}

export interface Input {
  /** -1 izquierda, 0 nada, 1 derecha. */
  move: number;
  jump: boolean;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  world: World;
  grounded: boolean;
  coyote: number;
  buffer: number;
  jumpHeld: boolean;
  crystal: boolean;
  jumps: number;
  /** Lo que ha pasado en este paso. */
  event: 'jump' | 'land' | 'spring' | 'flip' | 'crystal' | 'dead' | 'exit' | null;
}

export function parseLevel(source: LevelSource): Level {
  const width = Math.max(...source.rows.map((row) => row.length));
  const tiles = source.rows.map((row) => row.padEnd(width, '.'));
  const find = (char: string) => {
    const y = tiles.findIndex((row) => row.includes(char));
    return y < 0 ? null : { x: ((tiles[y] as string).indexOf(char) + 0.5) * TILE, y: (y + 0.5) * TILE };
  };
  const start = find('P');
  const exit = find('E');
  if (!start || !exit) throw new Error(`Paso Doble: al nivel ${source.id} le falta P o E`);
  return { width, height: tiles.length, tiles, start, exit, crystal: find('o') };
}

export const spawn = (level: Level): PlayerState => ({
  x: level.start.x, y: level.start.y, vx: 0, vy: 0, world: 'A', grounded: false,
  coyote: 0, buffer: 0, jumpHeld: false, crystal: false, jumps: 0, event: null,
});

const solidIn = (tile: string, world: World) => tile === '#' || tile === 'S' || tile === '>' || tile === '<' || tile === world;
const tileAt = (level: Level, col: number, row: number) => level.tiles[row]?.[col] ?? '.';

interface Box { left: number; right: number; top: number; bottom: number }

/** Rango de casillas que toca la caja centrada en (x, y). */
const boxAt = (x: number, y: number): Box => ({
  left: Math.floor((x - PLAYER.width / 2) / TILE),
  right: Math.floor((x + PLAYER.width / 2 - 0.001) / TILE),
  top: Math.floor((y - PLAYER.height / 2) / TILE),
  bottom: Math.floor((y + PLAYER.height / 2 - 0.001) / TILE),
});

/**
 * Choque con bloques. Los que ya se estaban tocando se ignoran: si un bloque
 * aparece encima del jugador, este puede salir sin quedarse atrapado.
 */
function collides(level: Level, p: PlayerState, x: number, y: number): boolean {
  if (x < PLAYER.width / 2 || x > level.width * TILE - PLAYER.width / 2) return true;
  const now = boxAt(p.x, p.y);
  const next = boxAt(x, y);
  for (let row = next.top; row <= next.bottom; row++) {
    for (let col = next.left; col <= next.right; col++) {
      const already = row >= now.top && row <= now.bottom && col >= now.left && col <= now.right;
      if (!already && solidIn(tileAt(level, col, row), p.world)) return true;
    }
  }
  return false;
}

const approach = (value: number, goal: number, step: number) =>
  value < goal ? Math.min(goal, value + step) : Math.max(goal, value - step);

/** Avanza un paso. Función pura: permite que los tests busquen soluciones. */
export function step(level: Level, previous: PlayerState, input: Input, dt: number): PlayerState {
  const p: PlayerState = { ...previous, event: null };
  p.buffer = input.jump && !p.jumpHeld ? BUFFER : Math.max(0, p.buffer - dt);
  if (!input.jump && p.jumpHeld && p.vy < 0) p.vy *= 0.45; // salto corto al soltar
  p.jumpHeld = input.jump;
  p.coyote = p.grounded ? COYOTE : Math.max(0, p.coyote - dt);

  if (p.buffer > 0 && p.coyote > 0) {
    p.vy = -JUMP;
    p.buffer = p.coyote = 0;
    p.world = p.world === 'A' ? 'B' : 'A';
    p.jumps += 1;
    p.event = 'jump';
  }
  p.vx = approach(p.vx, input.move * RUN, (p.grounded ? GROUND_ACCEL : AIR_ACCEL) * dt);
  p.vy = Math.min(MAX_FALL, p.vy + GRAVITY * dt);

  // La cinta arrastra a quien la pisa.
  const under = p.grounded ? tileAt(level, Math.floor(p.x / TILE), Math.floor((p.y + PLAYER.height / 2 + 2) / TILE)) : '.';
  const nextX = p.x + (p.vx + (under === '>' ? BELT : under === '<' ? -BELT : 0)) * dt;
  if (collides(level, p, nextX, p.y)) p.vx = 0;
  else p.x = nextX;

  const wasGrounded = p.grounded;
  const nextY = p.y + p.vy * dt;
  p.grounded = false;
  if (collides(level, p, p.x, nextY)) {
    if (p.vy > 0) {
      // Apoya los pies justo en el borde de la casilla.
      const floor = Math.floor((nextY + PLAYER.height / 2) / TILE) * TILE;
      p.y = Math.max(p.y, floor - PLAYER.height / 2);
      p.grounded = true;
      if (!wasGrounded && p.event === null && previous.vy > 200) p.event = 'land';
    }
    p.vy = p.vy > 0 && onSpring(level, p) ? -SPRING : 0;
    if (p.vy < 0) {
      p.grounded = false;
      p.event = 'spring';
    }
  } else {
    p.y = nextY;
  }
  // Los aros cambian de mundo al entrar en ellos.
  const [col, row] = [Math.floor(p.x / TILE), Math.floor(p.y / TILE)];
  if (tileAt(level, col, row) === 'x' && (col !== Math.floor(previous.x / TILE) || row !== Math.floor(previous.y / TILE))) {
    p.world = p.world === 'A' ? 'B' : 'A';
    p.event = 'flip';
  }
  return checkGoals(level, p);
}

/** Hay muelle bajo cualquiera de los dos pies. */
const onSpring = (level: Level, p: PlayerState) => [-8, 8].some((dx) => tileAt(level, Math.floor((p.x + dx) / TILE), Math.floor((p.y + PLAYER.height / 2 + 2) / TILE)) === 'S');

function checkGoals(level: Level, p: PlayerState): PlayerState {
  const near = (point: { x: number; y: number }, reach: number) =>
    Math.abs(point.x - p.x) < reach && Math.abs(point.y - p.y) < reach + 4;
  if (level.crystal && !p.crystal && near(level.crystal, 28)) {
    p.crystal = true;
    p.event = 'crystal';
  }
  if (near(level.exit, 20)) p.event = 'exit';
  if (p.y > level.height * TILE + 60) p.event = 'dead';
  const box = boxAt(p.x, p.y);
  for (let row = box.top; row <= box.bottom; row++) {
    for (let col = box.left; col <= box.right; col++) {
      const spike = tileAt(level, col, row);
      if (spike !== '^' && spike !== (p.world === 'A' ? 'a' : 'b')) continue;
      // Zona mortal más pequeña que el dibujo: los roces se perdonan.
      const dx = Math.abs(p.x - (col + 0.5) * TILE);
      if (dx < 24 && p.y + PLAYER.height / 2 > row * TILE + 16) p.event = 'dead';
    }
  }
  return p;
}
