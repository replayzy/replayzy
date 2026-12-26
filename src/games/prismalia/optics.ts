/** Óptica del tablero: colores como bits de luz (rojo + verde = amarillo, etc.). */
export const RED = 1;
export const GREEN = 2;
export const BLUE = 4;
export type Light = number;

/** 0 arriba, 1 derecha, 2 abajo, 3 izquierda. */
export type Dir = 0 | 1 | 2 | 3;
export const DX = [0, 1, 0, -1] as const;
export const DY = [-1, 0, 1, 0] as const;

export type Cell =
  | { kind: 'empty' }
  | { kind: 'wall' }
  | { kind: 'source'; dir: Dir; light: Light }
  | { kind: 'target'; need: Light }
  /** `flip` false = "/", true = "\". `split` deja pasar parte de la luz. */
  | { kind: 'mirror'; flip: boolean; split: boolean };

export interface Board {
  size: number;
  cells: Cell[];
}

export interface Beam {
  x: number;
  y: number;
  dir: Dir;
  light: Light;
  /** El rayo llega hasta el centro de la casilla siguiente (o se pierde en el borde). */
  exits: boolean;
}

export interface Trace {
  beams: Beam[];
  /** Luz que recibe cada casilla de cristal, por índice. */
  received: Map<number, Light>;
  /** Casillas de espejo tocadas por algún rayo. */
  touched: Set<number>;
}

export const reflect = (dir: Dir, flip: boolean): Dir => (flip ? 3 - dir : dir ^ 1) as Dir;

export function trace({ size, cells }: Board): Trace {
  const beams: Beam[] = [];
  const received = new Map<number, Light>();
  const touched = new Set<number>();
  const seen = new Set<number>();
  const queue: { x: number; y: number; dir: Dir; light: Light }[] = [];
  cells.forEach((cell, i) => {
    if (cell.kind === 'source') queue.push({ x: i % size, y: Math.floor(i / size), dir: cell.dir, light: cell.light });
  });

  for (let ray = queue.pop(); ray; ray = queue.pop()) {
    let { x, y, dir } = ray;
    const { light } = ray;
    for (;;) {
      const key = ((y * size + x) * 4 + dir) * 8 + light;
      if (seen.has(key)) break; // los divisores pueden crear bucles
      seen.add(key);
      const nx = x + DX[dir];
      const ny = y + DY[dir];
      const outside = nx < 0 || ny < 0 || nx >= size || ny >= size;
      const next = outside ? undefined : cells[ny * size + nx];
      const blocked = !next || next.kind === 'wall' || next.kind === 'source';
      beams.push({ x, y, dir, light, exits: blocked });
      if (blocked) break;
      x = nx;
      y = ny;
      const index = y * size + x;
      if (next.kind === 'target') {
        received.set(index, (received.get(index) ?? 0) | light);
        break;
      }
      if (next.kind === 'mirror') {
        touched.add(index);
        if (next.split) queue.push({ x, y, dir, light });
        dir = reflect(dir, next.flip);
      }
    }
  }
  return { beams, received, touched };
}

export const isSolved = (board: Board, result: Trace = trace(board)) =>
  board.cells.every((cell, i) => cell.kind !== 'target' || result.received.get(i) === cell.need);

export function flipMirror(board: Board, index: number): Board {
  return {
    ...board,
    cells: board.cells.map((cell, i) => (i === index && cell.kind === 'mirror' ? { ...cell, flip: !cell.flip } : cell)),
  };
}
