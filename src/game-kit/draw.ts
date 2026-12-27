import type { Rival } from './types';
import { TAU } from './math';

export function circle(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, radius), 0, TAU);
  ctx.fill();
}

export function roundRect(
  ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number, fill: string,
) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
}

let font = "'Lilita One'";
/** Letra de los textos del lienzo. La fija el kit con la de cada juego. */
export const setCanvasFont = (family: string) => {
  font = family;
};

export function text(
  ctx: CanvasRenderingContext2D, value: string, x: number, y: number, size: number, fill: string,
  align: CanvasTextAlign = 'center', max = Infinity,
) {
  ctx.font = `${size}px ${font}, system-ui, sans-serif`;
  // Encoge hasta caber: las palabras no miden lo mismo en cada idioma ni en cada letra.
  const wide = max < Infinity ? ctx.measureText(value).width : 0;
  if (wide > max) ctx.font = `${size * (Math.max(max, 1) / wide)}px ${font}, system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fill;
  ctx.fillText(value, x, y);
}

const glows = new Map<string, HTMLCanvasElement>();

/** Halo luminoso prerenderizado: mucho más barato que `shadowBlur` en cada fotograma. */
export function glow(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string, alpha = 1) {
  let sprite = glows.get(color);
  if (!sprite) {
    sprite = document.createElement('canvas');
    sprite.width = sprite.height = 128;
    const paint = sprite.getContext('2d');
    if (paint) {
      const gradient = paint.createRadialGradient(64, 64, 0, 64, 64, 64);
      gradient.addColorStop(0, `${color}cc`);
      gradient.addColorStop(0.4, `${color}44`);
      gradient.addColorStop(1, `${color}00`);
      paint.fillStyle = gradient;
      paint.fillRect(0, 0, 128, 128);
    }
    glows.set(color, sprite);
  }
  const previous = ctx.globalAlpha;
  ctx.globalAlpha = previous * alpha;
  ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
  ctx.globalAlpha = previous;
}

export type Point = readonly [number, number];

/** Polígono cerrado, con relleno y contorno opcionales. */
export function poly(ctx: CanvasRenderingContext2D, points: readonly Point[], fill: string | null, stroke?: string, width = 3) {
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.closePath();
  paint(ctx, fill, stroke, width);
}

/** Línea quebrada con extremos redondos. */
export function line(ctx: CanvasRenderingContext2D, points: readonly Point[], stroke: string, width = 3) {
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.lineCap = 'round';
  paint(ctx, null, stroke, width);
}

export function ellipse(
  ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string | null,
  stroke?: string, width = 3, rotation = 0,
) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rotation, 0, TAU);
  paint(ctx, fill, stroke, width);
}

/** Rellena y contornea el trazado actual. */
export function paint(ctx: CanvasRenderingContext2D, fill: string | null, stroke?: string, width = 3) {
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

/** Fantasma de otra persona de la Party: su cara, medio transparente, con el nombre encima. */
export function rivalFace(ctx: CanvasRenderingContext2D, { name, color }: Pick<Rival, 'name' | 'color'>, x: number, y: number, r = 15) {
  ctx.save();
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  ctx.roundRect(x - r, y - r, r * 2, r * 2, r * 0.62);
  paint(ctx, color, '#12141d', r * 0.17);
  for (const s of [-1, 1]) {
    circle(ctx, x + s * r * 0.4, y - r * 0.12, r * 0.27, '#fff');
    circle(ctx, x + s * r * 0.4 + r * 0.07, y - r * 0.12, r * 0.13, '#12141d');
  }
  ctx.font = `700 ${Math.round(r * 0.95)}px 'Figtree Variable', sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.lineWidth = r * 0.3;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#12141d';
  ctx.strokeText(name, x, y - r * 1.4);
  ctx.fillStyle = '#fff';
  ctx.fillText(name, x, y - r * 1.4);
  ctx.restore();
}

/** Dibuja con el origen en un punto, con giro y escala. */
export function at(ctx: CanvasRenderingContext2D, x: number, y: number, draw: () => void, rotation = 0, sx = 1, sy = sx) {
  ctx.save();
  ctx.translate(x, y);
  if (rotation) ctx.rotate(rotation);
  if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
  draw();
  ctx.restore();
}
