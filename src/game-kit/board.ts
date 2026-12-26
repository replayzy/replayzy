import type { View } from './types';

/** Tablero centrado bajo el marcador, con las celdas tan grandes como quepan. */
export function fitBoard(view: Readonly<View>, cols: number, rows: number, { margin = 24, bottom = 0, max = 110 } = {}) {
  const top = view.top + margin;
  const height = view.height - top - view.bottom - bottom - margin;
  const cell = Math.min(max, (view.width - margin * 2) / cols, height / rows);
  const left = (view.width - cell * cols) / 2;
  const y0 = top + (height - cell * rows) / 2;
  return {
    cell, left, top: y0,
    /** Centro de una celda. */
    at: (col: number, row: number) => ({ x: left + (col + 0.5) * cell, y: y0 + (row + 0.5) * cell }),
    /** Celda bajo un punto, o `null` si cae fuera. */
    pick(x: number, y: number) {
      const col = Math.floor((x - left) / cell);
      const row = Math.floor((y - y0) / cell);
      return col >= 0 && row >= 0 && col < cols && row < rows ? { col, row } : null;
    },
  };
}
