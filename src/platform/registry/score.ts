import type { GameDefinition, ScoreRules } from './types';

export const MAIN_BOARD = 'main';

const number = new Intl.NumberFormat('es-ES');

export function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = (seconds - minutes * 60).toFixed(2).padStart(5, '0');
  return `${minutes}:${rest}`;
}

export function formatScore(value: number, format: ScoreRules['format']): string {
  switch (format) {
    case 'time':
      return formatTime(value);
    case 'meters':
      return `${number.format(Math.round(value))} m`;
    case 'stars':
      return `${number.format(value)} ★`;
    case 'points':
      return number.format(Math.round(value));
  }
}

export const isBetter = (value: number, than: number | null | undefined, order: ScoreRules['order']) =>
  than === null || than === undefined || (order === 'desc' ? value > than : value < than);

/** Cada variante de un juego tiene su propia tabla. */
export const variantBoard = (variant: string) => `v-${variant}`;

type Boards = Pick<GameDefinition, 'score' | 'variants'>;
const boardVariant = ({ variants }: Boards, board: string) => variants?.find(({ id }) => variantBoard(id) === board);

export const boardName = (game: Boards, board: string) =>
  (Object.hasOwn(game.score.boards ?? {}, board) ? game.score.boards?.[board] : boardVariant(game, board)?.name) ?? '';

export const isBoard = (game: Boards, board: string) =>
  board === MAIN_BOARD ? !game.score.boards : boardName(game, board) !== '';
