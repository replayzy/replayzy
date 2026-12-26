import { circle, ellipse, line, poly, roundRect } from '@/game-kit';
import type { Gift, WeaponId } from './arsenal';

const INK = '#1a0f1f';

/** Dibujo de cada arma y de cada don, en un cuadro de 60 × 60 centrado en el origen. */
export function drawIcon(ctx: CanvasRenderingContext2D, id: WeaponId | Gift | 'coins', color: string) {
  switch (id) {
    case 'candy':
      poly(ctx, [[-16, 0], [-30, -12], [-30, 12]], '#ffd1ea', INK, 3);
      poly(ctx, [[16, 0], [30, -12], [30, 12]], '#ffd1ea', INK, 3);
      circle(ctx, 0, 0, 17, INK);
      circle(ctx, 0, 0, 14, color);
      ellipse(ctx, -4, -5, 5, 3, '#ffffff');
      return;
    case 'broom':
      line(ctx, [[24, -24], [-6, 6]], INK, 10);
      line(ctx, [[24, -24], [-6, 6]], color, 5);
      poly(ctx, [[-2, 0], [6, 9], [-12, 28], [-28, 12]], '#ffc861', INK, 3);
      return;
    case 'lantern':
      circle(ctx, 0, 0, 27, `${color}55`);
      roundRect(ctx, -13, -14, 26, 30, 5, INK);
      roundRect(ctx, -9, -10, 18, 22, 3, color);
      line(ctx, [[-8, -16], [0, -25], [8, -16]], INK, 4);
      return;
    case 'bolt':
      poly(ctx, [[6, -28], [-16, 5], [-2, 5], [-8, 28], [16, -7], [2, -7]], color, INK, 4);
      return;
    case 'bat':
      poly(ctx, [[0, -20], [28, 16], [14, 14], [0, -2], [-14, 14], [-28, 16]], color, INK, 4);
      return;
    case 'slime':
      ellipse(ctx, 0, 10, 28, 14, color, INK, 4);
      circle(ctx, -8, -8, 7, color);
      circle(ctx, 11, -14, 5, color);
      ellipse(ctx, -9, 6, 8, 3, '#e4ffc2');
      return;
    case 'ghost':
      roundRect(ctx, -18, -24, 36, 44, 18, INK);
      roundRect(ctx, -15, -21, 30, 40, 15, color);
      circle(ctx, -6, -5, 4, INK);
      circle(ctx, 7, -5, 4, INK);
      return;
    case 'haste':
      circle(ctx, 0, 0, 25, INK);
      circle(ctx, 0, 0, 21, '#fff0d6');
      line(ctx, [[0, -14], [0, 0], [10, 6]], color, 5);
      return;
    case 'boots':
      poly(ctx, [[-16, -24], [4, -24], [6, 4], [26, 10], [26, 22], [-16, 22]], color, INK, 4);
      return;
    case 'heart':
      circle(ctx, -10, -7, 13, color);
      circle(ctx, 10, -7, 13, color);
      poly(ctx, [[-22, -2], [22, -2], [0, 25]], color);
      return;
    case 'sour':
      circle(ctx, 0, 0, 24, INK);
      circle(ctx, 0, 0, 20, color);
      for (let i = 0; i < 6; i++) line(ctx, [[0, 0], [Math.cos(i * 1.047) * 16, Math.sin(i * 1.047) * 16]], '#f4ffd0', 4);
      return;
    case 'magnet':
      poly(ctx, [[-20, -10], [20, -10], [26, 24], [-26, 24]], color, INK, 4);
      line(ctx, [[-12, -10], [-9, -24], [9, -24], [12, -10]], INK, 5);
      return;
    case 'armor':
      poly(ctx, [[-22, -20], [0, -26], [22, -20], [18, 10], [0, 27], [-18, 10]], color, INK, 4);
      return;
    case 'luck':
      line(ctx, [[0, 0], [8, 26]], '#2d8a4e', 5);
      for (const [x, y] of [[-10, -10], [10, -10], [-10, 7], [10, 7]] as const) circle(ctx, x, y, 11, color);
      return;
    case 'coins':
      circle(ctx, 0, 0, 24, INK);
      circle(ctx, 0, 0, 20, color);
      circle(ctx, 0, 0, 12, '#fff0a0');
  }
}
