import { circle, ellipse, line, paint, poly } from '@/game-kit';
import type { Drink, Food } from './days';

const INK = '#3a1330';

/** Ingredientes en una caja de 34×34. */
export function drawFood(ctx: CanvasRenderingContext2D, filling: Food) {
  switch (filling) {
    case 'carne':
      for (const [x, y] of [[-7, 3], [7, 4], [0, -6]] as const) ellipse(ctx, x, y, 9, 7, '#8a4526', INK, 3);
      break;
    case 'queso':
      poly(ctx, [[-14, 6], [10, -11], [14, 8], [-12, 12]], '#ffc21a', INK, 3);
      circle(ctx, 2, 4, 3, '#dd9400');
      break;
    case 'tomate':
      circle(ctx, 0, 0, 13, INK);
      circle(ctx, 0, 0, 10.5, '#e5262b');
      for (let i = 0; i < 3; i++) ellipse(ctx, Math.cos(i * 2.1) * 5, Math.sin(i * 2.1) * 5, 3.4, 2.4, '#ffb0a0', undefined, 0, i * 2.1);
      break;
    case 'aguacate':
      ellipse(ctx, 0, 1, 11, 14, '#2f7d3b', INK, 3);
      ellipse(ctx, 0, 2, 7.5, 10, '#d6e27a');
      circle(ctx, 0, 5, 4.5, '#8a5230');
      break;
    case 'cebolla':
      for (const r of [13, 8.5, 4]) ellipse(ctx, 0, 0, r, r * 0.8, r === 13 ? '#f3dcf2' : null, '#a03a92', 3);
      break;
    case 'pollo':
      line(ctx, [[4, 4], [13, 12]], INK, 9);
      line(ctx, [[4, 4], [13, 12]], '#fff5e1', 4.5);
      ellipse(ctx, -3, -3, 12, 10, '#e0913a', INK, 3, 0.7);
      ellipse(ctx, -6, -6, 4, 2.5, '#f7c07a', undefined, 0, 0.7);
      break;
    case 'elote':
      ellipse(ctx, 0, 0, 16, 8, '#ffb81f', INK, 3, -0.6);
      for (const [x, y] of [[-6, 4], [0, 0], [6, -4], [-3, -2], [3, 3]] as const) circle(ctx, x, y, 1.8, '#fff0a0');
      poly(ctx, [[-15, 12], [-3, 11], [-10, 2]], '#3f9a4a', INK, 3);
      break;
    default:
      ctx.beginPath();
      ctx.moveTo(-8, -11);
      ctx.quadraticCurveTo(12, -8, 14, 13);
      ctx.quadraticCurveTo(-6, 12, -8, -11);
      paint(ctx, '#38a83c', INK, 3);
      line(ctx, [[-8, -11], [-12, -15]], INK, 4);
  }
}

/** Un ingrediente o una bebida, en el sitio y al tamaño que se pida. */
export function drawItem(ctx: CanvasRenderingContext2D, item: Food | Drink, x: number, y: number, scale: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (item === 'jamaica' || item === 'horchata') {
    line(ctx, [[3, -8], [8, -20]], item === 'jamaica' ? '#ffc72c' : '#c4176a', 4);
    poly(ctx, [[-10, -11], [10, -11], [7, 14], [-7, 14]], '#ffffff', INK, 3);
    poly(ctx, [[-8, -6], [8, -6], [6, 12], [-6, 12]], item === 'jamaica' ? '#d81f5a' : '#e9cfa0');
  } else drawFood(ctx, item);
  ctx.restore();
}
