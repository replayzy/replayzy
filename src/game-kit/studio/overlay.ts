import { clamp } from '../math';

export interface Type { family: string; weight?: number; spacing?: number }
/** Texto con peso y separación entre letras. */
export function label(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, size: number, color: string, { family, weight = 600, spacing = 0 }: Type, align: CanvasTextAlign = 'center') {
  ctx.font = `${weight} ${size}px ${family}, system-ui, sans-serif`;
  ctx.letterSpacing = `${spacing * size}px`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(value, x + (align === 'center' ? (spacing * size) / 2 : 0), y);
  ctx.letterSpacing = '0px';
}
/** Indicador fino: fondo tenue y nivel. `mark` señala un umbral. */
export function meter(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, value: number, color: string, back = 'rgb(255 255 255 / .22)', mark?: number) {
  ctx.fillStyle = back;
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width * clamp(value, 0, 1), height);
  if (mark === undefined) return;
  ctx.fillRect(x + width * mark - 0.75, y - 3, 1.5, height + 6);
}

/** Avisos de la partida: salen de uno en uno, sin saltos ni contornos. */
export class Notes {
  private items: { text: string; color: string; time: number; life: number }[] = [];
  say(text: string, color = '#ffffff', life = 1.5) {
    this.items = [...this.items.filter((item) => item.text !== text).slice(-1), { text, color, time: 0, life }];
  }
  update(dt: number) {
    for (const item of this.items) item.time += dt;
    this.items = this.items.filter(({ time, life }) => time < life);
  }
  /** `plate` pone un fondo oscuro: hace falta sobre nieve o cielos claros. */
  render(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, type: Type, plate = false) {
    this.items.toReversed().forEach(({ text, color, time, life }, i) => {
      ctx.save();
      ctx.globalAlpha = clamp(Math.min(time * 8, (life - time) * 4), 0, 1) * (i ? 0.55 : 1);
      if (plate) {
        ctx.font = `${type.weight ?? 600} ${size}px ${type.family}, system-ui, sans-serif`;
        const wide = ctx.measureText(text).width + size * 1.4;
        ctx.fillStyle = 'rgb(14 20 26 / .74)';
        ctx.fillRect(x - wide / 2, y + i * size * 1.35 - size * 0.68, wide, size * 1.3);
      }
      ctx.shadowColor = 'rgb(0 0 0 / .65)';
      ctx.shadowBlur = size * 0.5;
      label(ctx, text, x, y + i * size * 1.35, size, color, type);
      ctx.restore();
    });
  }
}
