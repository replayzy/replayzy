import { noise } from './noise';
import type { Print } from './person';

type Pen = CanvasRenderingContext2D;
export type Line = readonly (readonly [number, number])[];
export const fill = (ctx: Pen, color: string) => { ctx.fillStyle = color; ctx.fillRect(-1, 0, 2, 2); };
export const area = (ctx: Pen, color: string, points: Line) => { ctx.fillStyle = color; ctx.beginPath(); points.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.fill(); };
export const line = (ctx: Pen, color: string, width: number, points: Line) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); points.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.stroke(); };
export const dot = (ctx: Pen, color: string, x: number, y: number, r: number) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
export const SEAM = 'rgb(0 0 0 / .4)';
/** Camisa de botones, lisa, a rayas o a cuadros. */
export const shirt = (color: string, { stripes = '', checks = '', button = '#cfc6b0' } = {}): Print => (ctx, back) => {
  fill(ctx, color);
  if (stripes) for (let x = -0.62; x < 0.62; x += 0.026) line(ctx, stripes, 0.0045, [[x, 0.7], [x, 1.5]]);
  if (checks) { for (let x = -0.62; x < 0.62; x += 0.05) line(ctx, checks, 0.02, [[x, 0.7], [x, 1.5]]); for (let y = 0.7; y < 1.5; y += 0.05) line(ctx, checks, 0.02, [[-0.62, y], [0.62, y]]); }
  if (back) { line(ctx, SEAM, 0.0025, [[-0.18, 1.33], [0.18, 1.33]]); return; }
  for (const x of [-0.013, 0.013]) line(ctx, SEAM, 0.002, [[x, 0.8], [x, 1.45]]);
  for (const y of [1.0, 1.08, 1.16, 1.24, 1.32, 1.39]) { dot(ctx, 'rgb(0 0 0 / .4)', 0.0006, y - 0.0012, 0.0062); dot(ctx, button, 0, y, 0.0054); }
};
/** Mandil: pespunte, bolsillo y manchas de harina y mermelada. */
export const apron = (color: string, dark: string): Print => (ctx, back) => {
  fill(ctx, color);
  if (back) return;
  line(ctx, dark, 0.003, [[-0.097, 1.02], [-0.097, 1.238], [0.097, 1.238], [0.097, 1.02]]);
  line(ctx, dark, 0.004, [[-0.1, 0.86], [-0.1, 0.72], [0.1, 0.72], [0.1, 0.86], [-0.1, 0.86]]); line(ctx, dark, 0.003, [[0, 0.72], [0, 0.86]]);
  for (let i = 0; i < 40; i++) { const [x, y] = [(noise(i * 2.3, 1, 4) - 0.5) * 0.5, 0.52 + noise(i * 1.7, 5, 4) * 0.7]; const r = 0.012 + (i % 5) * 0.009; const smudge = ctx.createRadialGradient(x, y, 0, x, y, r); smudge.addColorStop(0, 'rgb(104 70 40 / .2)'); smudge.addColorStop(1, 'rgb(104 70 40 / 0)'); ctx.fillStyle = smudge; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
};
export const jeans = (color: string, seam = 'rgb(210 160 90 / .4)'): Print => (ctx, back) => {
  fill(ctx, color);
  // Rodillas y muslos gastados.
  for (const k of [-1, 1]) for (const [x, y, r, a] of [[0.134, 0.44, 0.07, 0.17], [0.11, 0.66, 0.08, 0.12]] as const) { const glow = ctx.createRadialGradient(k * x, y, 0, k * x, y, r); glow.addColorStop(0, `rgb(225 210 185 / ${back ? a / 2 : a})`); glow.addColorStop(1, 'rgb(225 210 185 / 0)'); ctx.fillStyle = glow; ctx.fillRect(k * x - r, y - r, r * 2, r * 2); }
  for (const k of [-1, 1]) { line(ctx, seam, 0.0022, [[k * 0.18, 0.92], [k * 0.215, 0.5], [k * 0.245, 0.08]]); if (back) line(ctx, seam, 0.0022, [[k * 0.03, 0.87], [k * 0.03, 0.77], [k * 0.075, 0.745], [k * 0.12, 0.77], [k * 0.12, 0.87], [k * 0.03, 0.87]]); else line(ctx, seam, 0.0022, [[k * 0.06, 0.925], [k * 0.1, 0.87], [k * 0.16, 0.86]]); }
  if (!back) line(ctx, SEAM, 0.003, [[0, 0.93], [0.004, 0.8]]);
};
/** Jersey o camiseta lisa, con canalé en el cuello y franja opcional. */
export const pullover = (color: string, { band = '', word = '', ink = '#ffffff' } = {}): Print => (ctx, back) => {
  fill(ctx, color);
  if (band) area(ctx, band, [[-0.3, 1.14], [0.3, 1.14], [0.3, 1.21], [-0.3, 1.21]]);
  for (let x = -0.24; x < 0.24; x += 0.009) line(ctx, 'rgb(0 0 0 / .2)', 0.0025, [[x, 0.83], [x, 0.875]]);
  if (word && !back) { ctx.save(); ctx.translate(0, 1.2); ctx.scale(1, -1); ctx.fillStyle = ink; ctx.font = '700 0.07px system-ui'; ctx.textAlign = 'center'; ctx.fillText(word, 0, 0); ctx.restore(); }
};
/** Chaqueta de cremallera, con bolsillos y canesú. */
export const zipped = (color: string, dark: string, zip = '#b8b8b4', yoke = ''): Print => (ctx, back) => {
  fill(ctx, color);
  if (yoke) area(ctx, yoke, [[-0.3, 1.27], [0.3, 1.27], [0.3, 1.5], [-0.3, 1.5]]);
  for (let x = -0.24; x < 0.24; x += 0.009) line(ctx, 'rgb(0 0 0 / .24)', 0.0025, [[x, 0.83], [x, 0.875]]);
  if (back) { line(ctx, SEAM, 0.0025, [[-0.2, 1.27], [0.2, 1.27]]); return; }
  line(ctx, dark, 0.016, [[0, 0.83], [0, 1.47]]);
  line(ctx, zip, 0.0055, [[0, 0.84], [0, 1.44]]);
  for (const k of [-1, 1]) { line(ctx, dark, 0.0045, [[k * 0.075, 1.02], [k * 0.135, 0.92]]); line(ctx, SEAM, 0.0025, [[k * 0.16, 0.85], [k * 0.165, 1.3]]); }
};
/** Uniforme de trabajo: camisa o polo con placa, franja y raya en la manga. */
export const uniform = (color: string, trim: string, { badge = '#d8d4c8', tie = '' } = {}): Print => (ctx, back) => {
  shirt(color, { button: trim })(ctx, back);
  if (back) return;
  if (tie) area(ctx, tie, [[-0.012, 1.44], [0.012, 1.44], [0.022, 1.06], [0, 1.02], [-0.022, 1.06]]);
  for (const k of [-1, 1]) line(ctx, SEAM, 0.003, [[k * 0.055, 1.27], [k * 0.12, 1.27], [k * 0.12, 1.18], [k * 0.055, 1.18], [k * 0.055, 1.27]]);
  area(ctx, badge, [[0.06, 1.285], [0.118, 1.285], [0.118, 1.305], [0.06, 1.305]]);
};
/** Falda de cuadros o lisa, con tablas. */
export const skirt = (color: string, check = ''): Print => (ctx) => {
  fill(ctx, color);
  if (check) for (let v = 0.4; v < 1; v += 0.06) { line(ctx, check, 0.014, [[-0.5, v], [0.5, v]]); line(ctx, check, 0.014, [[v - 0.7, 0.4], [v - 0.7, 1]]); }
  for (let x = -0.4; x < 0.4; x += 0.07) line(ctx, 'rgb(0 0 0 / .2)', 0.004, [[x, 0.4], [x * 0.5, 0.95]]);
};
/** Rebeca de punto con botones. */
export const cardigan = (color: string, button: string): Print => (ctx, back) => {
  fill(ctx, color);
  for (let y = 0.83; y < 1.48; y += 0.011) line(ctx, 'rgb(0 0 0 / .13)', 0.0035, [[-0.64, y], [0.64, y]]);
  if (back) return;
  for (const k of [-1, 1]) line(ctx, 'rgb(0 0 0 / .3)', 0.003, [[k * 0.045, 0.84], [k * 0.045, 1.1], [k * 0.09, 1.42]]);
  for (let y = 0.88; y < 1.1; y += 0.055) { ctx.fillStyle = button; ctx.beginPath(); ctx.arc(-0.032, y, 0.0075, 0, 7); ctx.fill(); }
};
/** Traje con solapas y raya diplomática. */
export const suit = (color: string, dark: string, stripe = ''): Print => (ctx, back) => {
  fill(ctx, color);
  if (stripe) for (let x = -0.62; x < 0.62; x += 0.022) line(ctx, stripe, 0.0014, [[x, 0.8], [x, 1.5]]);
  if (back) { line(ctx, 'rgb(0 0 0 / .4)', 0.003, [[0, 0.83], [0, 1.45]]); return; }
  for (const k of [-1, 1]) { area(ctx, dark, [[k * 0.018, 1.08], [k * 0.05, 1.42], [k * 0.12, 1.36], [k * 0.105, 1.29], [k * 0.125, 1.27]]); line(ctx, 'rgb(0 0 0 / .45)', 0.006, [[k * 0.08, 0.94], [k * 0.15, 0.95]]); }
  for (const y of [0.98, 1.06]) { ctx.fillStyle = '#181614'; ctx.beginPath(); ctx.arc(-0.03, y, 0.0085, 0, 7); ctx.fill(); }
};
/** Mono de vuelo: parches, bandera y bolsillos con cremallera. */
export const flight = (color: string): Print => (ctx, back) => {
  zipped(color, 'rgb(0 0 0 / .4)', '#d8d4c8')(ctx, back);
  for (const k of [-1, 1]) line(ctx, '#d8d8d0', 0.012, [[k * 0.16, 0.84], [k * 0.17, 1.4]]);
  if (back) return;
  area(ctx, '#24406c', [[0.05, 1.25], [0.12, 1.25], [0.12, 1.31], [0.05, 1.31]]); line(ctx, '#e8e4d8', 0.006, [[0.058, 1.28], [0.112, 1.28]]);
  ctx.fillStyle = '#e8e4d8'; ctx.beginPath(); ctx.arc(-0.09, 1.28, 0.034, 0, 7); ctx.fill(); ctx.fillStyle = '#24406c'; ctx.beginPath(); ctx.arc(-0.09, 1.28, 0.027, 0, 7); ctx.fill(); ctx.fillStyle = '#e8e4d8'; ctx.beginPath(); ctx.arc(-0.082, 1.285, 0.013, 0, 7); ctx.fill();
};
