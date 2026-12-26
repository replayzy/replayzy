import { at, circle, ellipse, line, paint, poly, TAU } from '@/game-kit';
import type { TowerKind } from './levels';

const INK = '#4a2b1a';
const RED = '#e8452f';
const YELLOW = '#ffcf33';
const CREAM = '#fff6dc';

/** Dibujos de la barra. Caben en un círculo de radio 26. */
const DRAW: Record<TowerKind | 'tide' | 'ice', (ctx: CanvasRenderingContext2D) => void> = {
  pistol(ctx) {
    ctx.beginPath();
    ctx.roundRect(-20, -9, 30, 15, 5);
    paint(ctx, '#35c25c', INK, 3);
    poly(ctx, [[-17, 5], [-5, 5], [-8, 21], [-19, 21]], YELLOW, INK, 3);
    ctx.beginPath();
    ctx.roundRect(9, -7, 13, 9, 2);
    paint(ctx, YELLOW, INK, 3);
    ctx.beginPath();
    ctx.roundRect(-14, -21, 17, 13, 5);
    paint(ctx, '#4fd4ee', INK, 3);
  },
  bucket(ctx) {
    ctx.beginPath();
    ctx.arc(0, -11, 18, Math.PI * 1.08, Math.PI * 1.92);
    paint(ctx, null, INK, 3);
    poly(ctx, [[-19, -10], [19, -10], [13, 21], [-13, 21]], RED, INK, 3);
    ellipse(ctx, 0, -10, 19, 6, '#4fd4ee', INK, 3);
    poly(ctx, [[-15, 1], [15, 1], [14, 8], [-14, 8]], YELLOW);
  },
  fan(ctx) {
    line(ctx, [[0, 22], [0, -4]], INK, 6);
    for (let i = 0; i < 4; i++) at(ctx, 0, -4, () => poly(ctx, [[0, 0], [0, -20], [14, -14]], [RED, YELLOW, '#1fb5c4', '#fff'][i]!, INK, 3), i * Math.PI / 2 + 0.2);
    circle(ctx, 0, -4, 4, INK);
  },
  jelly(ctx) {
    for (let i = -2; i <= 2; i++) line(ctx, [[i * 6, 2], [i * 7 + 2, 12], [i * 6 - 1, 21]], '#8a48cf', 4);
    ctx.beginPath();
    ctx.arc(0, 2, 19, Math.PI, TAU);
    ctx.closePath();
    paint(ctx, '#b06cf5', INK, 3);
    for (const s of [-7, 7]) {
      circle(ctx, s, -5, 4.5, '#fff');
      circle(ctx, s, -5, 2.2, INK);
    }
  },
  catapult(ctx) {
    line(ctx, [[-20, 13], [20, 13]], INK, 8);
    line(ctx, [[-20, 13], [20, 13]], '#b5774a', 4);
    line(ctx, [[-10, 10], [4, -14]], INK, 7);
    line(ctx, [[-10, 10], [4, -14]], '#d99a5c', 3.5);
    circle(ctx, 8, -15, 8, RED);
    ctx.beginPath();
    ctx.arc(8, -15, 8, 0, TAU);
    paint(ctx, null, INK, 3);
    for (const x of [-13, 13]) circle(ctx, x, 18, 5.5, INK);
  },
  parasol(ctx) {
    line(ctx, [[0, 21], [0, -10]], INK, 5);
    ctx.beginPath();
    ctx.arc(0, 0, 21, Math.PI, TAU);
    ctx.closePath();
    paint(ctx, '#ff5c8a', INK, 3);
    poly(ctx, [[0, -20], [-7, 0], [7, 0]], '#fff');
  },
  tide(ctx) {
    ctx.beginPath();
    ctx.moveTo(-22, 16);
    ctx.quadraticCurveTo(-20, -20, 6, -19);
    ctx.quadraticCurveTo(22, -16, 18, -2);
    ctx.quadraticCurveTo(10, -10, 3, -3);
    ctx.quadraticCurveTo(-2, 9, 22, 16);
    ctx.closePath();
    paint(ctx, '#1fb5c4', INK, 3);
    line(ctx, [[-12, 9], [-6, -7], [4, -13]], CREAM, 3.5);
  },
  ice(ctx) {
    line(ctx, [[0, 12], [0, 23]], INK, 8);
    line(ctx, [[0, 12], [0, 22]], '#d99a5c', 4);
    ctx.beginPath();
    ctx.roundRect(-13, -22, 26, 36, 12);
    paint(ctx, '#7fd8ff', INK, 3);
    line(ctx, [[-5, -12], [-5, 4]], CREAM, 3.5);
  },
};

export function icon(ctx: CanvasRenderingContext2D, id: TowerKind | 'tide' | 'ice', x: number, y: number, r: number) {
  at(ctx, x, y, () => DRAW[id](ctx), 0, r / 26);
}

export function starfish(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  poly(ctx, Array.from({ length: 10 }, (_, i) => {
    const k = i % 2 ? r * 0.45 : r;
    return [x + Math.sin((i / 10) * TAU) * k, y - Math.cos((i / 10) * TAU) * k] as const;
  }), color, INK, 2);
}
