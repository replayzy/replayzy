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
  align: CanvasTextAlign = 'center',
) {
  ctx.font = `${size}px ${font}, system-ui, sans-serif`;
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
