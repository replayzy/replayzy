import { createRng, pick } from '@/game-kit/math';
import type { Rng } from '@/game-kit/math';
import { BLUE, DX, DY, GREEN, isSolved, RED, trace } from './optics';
import type { Board, Cell, Dir, Light } from './optics';

export const LEVEL_COUNT = 36;

export interface Puzzle {
  board: Board;
  /** Movimientos mínimos para resolverlo, calculados por fuerza bruta. */
  par: number;
}

interface Recipe {
  size: number;
  sources: number;
  mirrors: number;
  splitters: number;
  minPar: number;
  /** Cristales que necesitan mezclar colores. */
  mixes: number;
}

/** Dificultad de cada nivel: crece el tablero, luego los colores y al final los divisores. */
export function recipeFor(level: number): Recipe {
  if (level <= 3) return { size: 5, sources: 1, mirrors: 1 + level, splitters: 0, minPar: level, mixes: 0 };
  if (level <= 7) return { size: 5, sources: 2, mirrors: 4, splitters: 0, minPar: 2, mixes: 0 };
  if (level <= 10) return { size: 6, sources: 2, mirrors: 5, splitters: 0, minPar: 3, mixes: 1 };
  if (level <= 13) return { size: 6, sources: 3, mirrors: 6, splitters: 0, minPar: 3, mixes: 1 };
  if (level <= 19) return { size: 6, sources: 2, mirrors: 5, splitters: 1, minPar: 3, mixes: 1 };
  if (level <= 27) return { size: 7, sources: 3, mirrors: 7, splitters: 1, minPar: 4, mixes: 1 };
  return { size: 7, sources: 3, mirrors: 7, splitters: 2, minPar: 5, mixes: 2 };
}

const EMPTY: Cell = { kind: 'empty' };
const bitCount = (value: number) => (value & 1) + ((value >> 1) & 1) + ((value >> 2) & 1);

/** Casillas vacías por las que pasa la luz, con todos los colores que la cruzan. */
function litCells(board: Board): Map<number, { light: Light; crossings: number }> {
  const lit = new Map<number, { light: Light; crossings: number }>();
  for (const beam of trace(board).beams) {
    if (beam.exits) continue;
    const index = (beam.y + DY[beam.dir]) * board.size + beam.x + DX[beam.dir];
    if (board.cells[index]?.kind !== 'empty') continue;
    const known = lit.get(index) ?? { light: 0, crossings: 0 };
    lit.set(index, { light: known.light | beam.light, crossings: known.crossings + 1 });
  }
  return lit;
}

/** Construye un tablero ya resuelto colocando piezas sobre el camino de la luz. */
function buildSolved(recipe: Recipe, rng: Rng): Board | null {
  const { size } = recipe;
  const board: Board = { size, cells: Array.from({ length: size * size }, () => EMPTY) };
  const lights = [RED, GREEN, BLUE].sort(() => rng() - 0.5).slice(0, recipe.sources);
  for (const light of lights) {
    const dir = Math.floor(rng() * 4) as Dir;
    const slot = Math.floor(rng() * size);
    // La fuente se apoya en un borde y apunta hacia dentro.
    const x = dir === 1 ? 0 : dir === 3 ? size - 1 : slot;
    const y = dir === 2 ? 0 : dir === 0 ? size - 1 : slot;
    if (board.cells[y * size + x] !== EMPTY) return null;
    board.cells[y * size + x] = { kind: 'source', dir, light };
  }
  for (let i = 0; i < recipe.mirrors; i++) {
    const options = [...litCells(board).keys()];
    if (options.length === 0) return null;
    board.cells[pick(rng, options)] = { kind: 'mirror', flip: rng() < 0.5, split: i >= recipe.mirrors - recipe.splitters };
  }
  return placeTargets(board, recipe, rng) ? board : null;
}

function placeTargets(board: Board, recipe: Recipe, rng: Rng): boolean {
  const { size, cells } = board;
  // Primero los cruces de colores: ahí la mezcla es obligatoria.
  for (let i = 0; i < recipe.mixes; i++) {
    const mixes = [...litCells(board)].filter(([, info]) => bitCount(info.light) >= 2).map(([index]) => index);
    if (mixes.length === 0) return false;
    cells[pick(rng, mixes)] = { kind: 'target', need: 0 };
  }
  // Después, un cristal al final de cada rayo que se escapa.
  for (let guard = 0; guard < 6; guard++) {
    const loose = trace(board).beams.find((beam) => beam.exits && cells[beam.y * size + beam.x]?.kind === 'empty');
    if (!loose) break;
    cells[loose.y * size + loose.x] = { kind: 'target', need: 0 };
  }
  const { received, touched, beams } = trace(board);
  cells.forEach((cell, i) => {
    if (cell.kind === 'target') cells[i] = { kind: 'target', need: received.get(i) ?? 0 };
  });
  const targets = cells.filter((cell) => cell.kind === 'target');
  const mixed = targets.filter((cell) => cell.kind === 'target' && bitCount(cell.need) >= 2);
  const adjacentExit = beams.some((beam) => beam.exits && cells[beam.y * size + beam.x]?.kind === 'source');
  return targets.length >= recipe.sources - recipe.mixes && mixed.length >= recipe.mixes && !adjacentExit
    && touched.size === cells.filter((cell) => cell.kind === 'mirror').length
    && targets.every((cell) => cell.kind === 'target' && cell.need > 0);
}

const mirrorIndexes = (board: Board) =>
  board.cells.flatMap((cell, i) => (cell.kind === 'mirror' ? [i] : []));

/** Aplica una combinación (un bit por espejo) sobre el tablero. */
function configure(board: Board, mirrors: number[], mask: number): Board {
  const cells = [...board.cells];
  mirrors.forEach((index, bit) => {
    const cell = cells[index];
    if (cell?.kind === 'mirror') cells[index] = { ...cell, flip: ((mask >> bit) & 1) === 1 };
  });
  return { size: board.size, cells };
}

function solutionsOf(board: Board, mirrors: number[]): number[] {
  const solutions: number[] = [];
  for (let mask = 0; mask < 1 << mirrors.length; mask++) {
    if (isSolved(configure(board, mirrors, mask))) solutions.push(mask);
  }
  return solutions;
}

const flips = (a: number, b: number) => {
  let bits = 0;
  for (let diff = a ^ b; diff; diff &= diff - 1) bits++;
  return bits;
};

/** Mínimo de giros para resolver un tablero, o -1 si no tiene solución. */
export function minimumMoves(board: Board): number {
  const mirrors = mirrorIndexes(board);
  const start = mirrors.reduce((mask, index, bit) => {
    const cell = board.cells[index];
    return cell?.kind === 'mirror' && cell.flip ? mask | (1 << bit) : mask;
  }, 0);
  const solutions = solutionsOf(board, mirrors);
  return solutions.length === 0 ? -1 : Math.min(...solutions.map((solution) => flips(start, solution)));
}

const cache = new Map<number, Puzzle>();

/** Nivel `level` (desde 1). Siempre es el mismo tablero y siempre tiene solución. */
export function getPuzzle(level: number): Puzzle {
  const known = cache.get(level);
  if (known) return known;
  const recipe = recipeFor(level);
  const rng = createRng(level * 7919);
  for (let attempt = 0; attempt < 20_000; attempt++) {
    const solved = buildSolved(recipe, rng);
    if (!solved) continue;
    const mirrors = mirrorIndexes(solved);
    const solutions = solutionsOf(solved, mirrors);
    if (solutions.length > 2) continue; // demasiado fácil acertar por azar
    const starts = Array.from({ length: 1 << mirrors.length }, (_, mask) => ({
      mask,
      par: Math.min(...solutions.map((solution) => flips(mask, solution))),
    })).filter((start) => start.par >= recipe.minPar && start.par <= recipe.minPar + 1);
    if (starts.length === 0) continue;
    const { mask, par } = pick(rng, starts);
    const puzzle = { board: configure(solved, mirrors, mask), par };
    cache.set(level, puzzle);
    return puzzle;
  }
  throw new Error(`Prismalia: no se ha podido generar el nivel ${level}`);
}

export function starsFor(moves: number, par: number): number {
  if (moves <= par) return 3;
  return moves <= par + 3 ? 2 : 1;
}
