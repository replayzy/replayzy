import { circle, ellipse, line, paint, poly } from '@/game-kit';
import type { Good } from './shop';

const INK = '#201a3d';
const RED = '#e4002b';
const BLUE = '#0072ce';

/** Productos con contorno gordo, en una caja de 50×50. */
export function product(ctx: CanvasRenderingContext2D, good: Good) {
  switch (good) {
    case 'tomate':
      ellipse(ctx, 0, 3, 21, 18, RED, INK, 4);
      for (let i = 0; i < 5; i++) ellipse(ctx, Math.cos(i * 1.26 - 1.57) * 7, -12 + Math.sin(i * 1.26 - 1.57) * 4, 7, 3.4, '#1a9a4b', undefined, 0, i * 1.26 - 1.57);
      ellipse(ctx, -9, -1, 4, 3, 'rgba(255,255,255,.7)');
      break;
    case 'leche':
      poly(ctx, [[-13, -10], [-13, 23], [13, 23], [13, -10], [6, -22], [-6, -22]], '#fff', INK, 4);
      ctx.fillStyle = BLUE;
      ctx.fillRect(-11, 2, 22, 11);
      line(ctx, [[-13, -10], [13, -10]], INK, 3);
      break;
    case 'pan':
      ellipse(ctx, 0, 0, 25, 11, '#e2a04a', INK, 4, -0.6);
      for (const d of [-10, 0, 10]) line(ctx, [[d * 0.8 - 4, -d * 0.56 - 5], [d * 0.8 + 3, -d * 0.56 + 5]], '#fff1cf', 3.5);
      break;
    case 'queso':
      poly(ctx, [[-23, 8], [16, -16], [23, 2], [23, 18], [-23, 18]], '#ffc21a', INK, 4);
      circle(ctx, -4, 10, 4.5, '#d98f00');
      circle(ctx, 12, 4, 5.5, '#d98f00');
      break;
    case 'plátano':
      ctx.beginPath();
      ctx.moveTo(-18, -14);
      ctx.quadraticCurveTo(-12, 22, 22, 12);
      ctx.quadraticCurveTo(24, 6, 18, 3);
      ctx.quadraticCurveTo(-2, 6, -8, -18);
      ctx.closePath();
      paint(ctx, '#ffd91f', INK, 4);
      line(ctx, [[-13, -17], [-13, -23]], INK, 6);
      break;
    case 'huevos':
      for (const d of [-13, 0, 13]) ellipse(ctx, d, -4, 7.5, 11, '#fff3e0', INK, 3);
      poly(ctx, [[-24, 0], [24, 0], [20, 17], [-20, 17]], '#9aa4b5', INK, 4);
      break;
    case 'pescado':
      poly(ctx, [[8, 0], [25, -14], [25, 14]], '#5fb7d4', INK, 4);
      ellipse(ctx, -5, 0, 19, 12, '#5fb7d4', INK, 4);
      circle(ctx, -14, -3, 3, INK);
      line(ctx, [[-4, -7], [0, 0], [-4, 7]], INK, 2.5);
      break;
    default:
      for (const a of [-0.6, 0, 0.6]) ellipse(ctx, Math.sin(a) * 12, -19, 5, 12, '#1a9a4b', INK, 3, a);
      ellipse(ctx, 0, 6, 14, 18, '#f7a823', INK, 4);
      for (const d of [-7, 1, 9]) line(ctx, [[-9, d + 6], [9, d]], INK, 2);
  }
}
