import type { Print, Wear } from '@/game-kit/studio';

type Pen = CanvasRenderingContext2D;
const SEAM = 'rgb(10 14 18 / .5)';
const fill = (ctx: Pen, color: string) => { ctx.fillStyle = color; ctx.fillRect(-1, 0, 2, 2); };
const area = (ctx: Pen, color: string, points: readonly (readonly [number, number])[]) => { ctx.fillStyle = color; ctx.beginPath(); points.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.fill(); };
const line = (ctx: Pen, color: string, width: number, points: readonly (readonly [number, number])[]) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.beginPath(); points.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.stroke(); };
const band = (ctx: Pen, color: string, y0: number, y1: number, half = 0.22) => { ctx.fillStyle = color; ctx.fillRect(-half, y0, half * 2, y1 - y0); };
const sides = (ctx: Pen, draw: () => void) => { for (const k of [-1, 1]) { ctx.save(); ctx.scale(k, 1); draw(); ctx.restore(); } };
/** Dibuja a lo largo de las mangas: x va del hombro (0) al puño (0.55). */
const sleeves = (ctx: Pen, draw: () => void) => sides(ctx, () => { ctx.save(); ctx.translate(0.185, 1.31); ctx.rotate(Math.atan2(-0.463, 0.366)); draw(); ctx.restore(); });
const ribs = (ctx: Pen, x0: number, x1: number, y0: number, y1: number) => { for (let x = x0; x < x1; x += 0.009) line(ctx, 'rgb(0 0 0 / .22)', 0.003, [[x, y0], [x, y1]]); };

/** Chubasquero de faena: tapeta con corchetes, canesú, bolsillos y banda reflectante. */
const oilskin = (base: string, dark: string, stripe = '#d4d8d4'): Print => (ctx, back) => {
  fill(ctx, base);
  line(ctx, SEAM, 0.004, [[-0.24, 1.25], [0, back ? 1.2 : 1.23], [0.24, 1.25]]);
  band(ctx, stripe, 1.01, 1.045);
  sleeves(ctx, () => { ctx.fillStyle = stripe; ctx.fillRect(0.27, -0.12, 0.03, 0.24); ctx.fillStyle = dark; ctx.fillRect(0.45, -0.12, 0.12, 0.24); line(ctx, SEAM, 0.0035, [[0.02, -0.12], [0.02, 0.12]]); });
  if (back) area(ctx, dark, [[-0.1, 1.47], [0.1, 1.47], [0.085, 1.33], [0, 1.3], [-0.085, 1.33]]);
  else {
    line(ctx, SEAM, 0.004, [[-0.034, 0.78], [-0.034, 1.46]]);
    line(ctx, SEAM, 0.004, [[0.034, 0.78], [0.034, 1.46]]);
    for (let y = 0.84; y < 1.44; y += 0.095) { ctx.fillStyle = '#b8b4a4'; ctx.beginPath(); ctx.arc(0.014, y, 0.0075, 0, 7); ctx.fill(); }
    sides(ctx, () => { area(ctx, dark, [[0.06, 0.93], [0.145, 0.93], [0.145, 0.965], [0.06, 0.965]]); line(ctx, SEAM, 0.0035, [[0.06, 0.93], [0.06, 0.82], [0.145, 0.82], [0.145, 0.93]]); });
  }
  band(ctx, dark, 0.785, 0.8, 0.3);
};
/** Jersey de punto con el peto de agua por encima: tirantes, hebillas y bolsillo. */
const dungarees = (wool: string, rubber: string, dark: string, more?: Print): Print => (ctx, back) => {
  fill(ctx, wool);
  for (let y = 0.8; y < 1.46; y += 0.012) line(ctx, 'rgb(0 0 0 / .13)', 0.004, [[-0.3, y], [0.3, y]]);
  more?.(ctx, back);
  sleeves(ctx, () => { ctx.fillStyle = 'rgb(0 0 0 / .18)'; ctx.fillRect(0.44, -0.12, 0.012, 0.24); for (let i = -0.1; i < 0.1; i += 0.01) line(ctx, 'rgb(0 0 0 / .22)', 0.003, [[0.452, i], [0.56, i]]); });
  ribs(ctx, -0.09, 0.09, 1.415, 1.5);
  const top = back ? 1.1 : 1.24;
  area(ctx, rubber, [[-0.3, 0.7], [0.3, 0.7], [0.3, 1.02], [0.16, 1.06], [back ? 0.07 : 0.105, top], [back ? -0.07 : -0.105, top], [-0.16, 1.06], [-0.3, 1.02]]);
  line(ctx, dark, 0.008, [[0.24, 1.03], [0.16, 1.06], [back ? 0.07 : 0.105, top], [back ? -0.07 : -0.105, top], [-0.16, 1.06], [-0.24, 1.03]]);
  sides(ctx, () => {
    line(ctx, dark, 0.034, back ? [[0.045, 1.1], [0.115, 1.42]] : [[0.085, 1.23], [0.115, 1.42]]);
    if (!back) { ctx.fillStyle = '#a8a498'; ctx.fillRect(0.068, 1.215, 0.036, 0.022); }
  });
  if (!back) line(ctx, dark, 0.005, [[-0.06, 1.16], [0.06, 1.16], [0.06, 1.06], [0, 1.045], [-0.06, 1.06], [-0.06, 1.16]]);
  line(ctx, dark, 0.012, [[-0.3, 0.955], [0.3, 0.955]]);
};
/** Chaquetón azul de puente: dos filas de botones dorados y solapas. */
const peacoat = (base: string, dark: string, metal: string): Print => (ctx, back) => {
  fill(ctx, base);
  line(ctx, SEAM, 0.004, back ? [[0, 0.78], [0, 1.4]] : [[0.05, 0.78], [0.045, 1.25]]);
  sleeves(ctx, () => { for (const at of [0.42, 0.45]) { ctx.fillStyle = metal; ctx.fillRect(at, -0.12, 0.012, 0.24); } });
  if (back) return;
  area(ctx, '#e4e0d4', [[-0.045, 1.5], [0.045, 1.5], [0, 1.27]]);
  sides(ctx, () => { area(ctx, dark, [[0.045, 1.48], [0.1, 1.44], [0.125, 1.32], [0.012, 1.24]]); for (const y of [0.9, 1.02, 1.14]) { ctx.fillStyle = metal; ctx.beginPath(); ctx.arc(0.055, y, 0.0105, 0, 7); ctx.fill(); } line(ctx, dark, 0.01, [[0.09, 0.95], [0.15, 0.935]]); });
};
/** Pantalón de agua, con refuerzo en las rodillas. */
const waders = (base: string, dark: string, stripe?: string): Print => (ctx, back) => {
  fill(ctx, base);
  sides(ctx, () => {
    if (!back) { area(ctx, dark, [[0.07, 0.54], [0.18, 0.56], [0.2, 0.34], [0.09, 0.32]]); }
    line(ctx, SEAM, 0.0035, [[0.055, 0.8], [0.125, 0.2]]);
    if (stripe) { ctx.fillStyle = stripe; ctx.fillRect(0.05, 0.225, 0.25, 0.03); }
    line(ctx, dark, 0.014, [[0.08, 0.112], [0.3, 0.112]]);
  });
  line(ctx, SEAM, 0.004, [[0, 0.72], [0, 1]]);
};
const stripes = (color: string): Print => (ctx) => { for (let y = 0.82; y < 1.4; y += 0.05) band(ctx, color, y, y + 0.02, 0.21); sleeves(ctx, () => { ctx.fillStyle = color; for (let x = 0.08; x < 0.44; x += 0.05) ctx.fillRect(x, -0.12, 0.02, 0.24); }); };
const checks = (color: string, thin: string): Print => (ctx) => {
  ctx.globalAlpha = 0.55;
  for (let y = 0.82; y < 1.45; y += 0.07) band(ctx, color, y, y + 0.03, 0.21);
  for (let x = -0.21; x < 0.21; x += 0.07) { ctx.fillStyle = color; ctx.fillRect(x, 0.78, 0.03, 0.7); ctx.fillStyle = thin; ctx.fillRect(x + 0.045, 0.78, 0.005, 0.7); }
  sleeves(ctx, () => { ctx.fillStyle = color; for (let x = 0; x < 0.46; x += 0.07) ctx.fillRect(x, -0.12, 0.03, 0.24); for (const v of [-0.05, 0.015]) ctx.fillRect(0, v, 0.46, 0.03); });
  ctx.globalAlpha = 1;
};

const base = { wellies: true, oilskin: true, gloves: '#c05c28', boots: '#1c2424' };
export const CREW: Record<string, Wear> = {
  abuelo: { ...base, id: 'anselmo', jacket: oilskin('#c08c24', '#7c5818'), trousers: waders('#b48020', '#8c6418', '#d4d8d4'), skin: '#b88464', hair: '#c4c0b8', beard: '#c8c4bc', head: 'beanie', cap: '#24384c', trim: '#1c2c3c', buff: '#24384c', bulk: 1.08 },
  gato: { ...base, id: 'nerea', jacket: dungarees('#d4cfbe', '#b85424', '#5c2c18', stripes('#24384c')), trousers: waders('#b85424', '#883c1c'), skin: '#c49070', hair: '#3c2418', tail: true, head: 'bare', cap: '#000', trim: '#000', buff: '#d4cfbe', gloves: '#24485c', boots: '#c0bcac' },
  pirata: { ...base, id: 'contramaestre', jacket: oilskin('#20303c', '#141c24', '#8c949c'), trousers: waders('#2c3034', '#1c2024', '#8c949c'), skin: '#8c5c40', hair: '#1c1814', beard: '#241c18', head: 'beanie', cap: '#7c2c24', trim: '#5c201c', buff: '#7c2c24', gloves: '#3c4448', boots: '#141618', bulk: 1.05 },
  oso: { ...base, id: 'tomas-ria', jacket: dungarees('#742c28', '#3c4430', '#20261c', checks('#241c1c', '#c0a45c')), trousers: waders('#3c4430', '#2c3424'), skin: '#c49474', hair: '#6c4424', beard: '#7c4c28', head: 'cap', cap: '#4c4434', trim: '#34301f', buff: '#742c28', gloves: '#8c6c44', boots: '#3c2c1c', bulk: 1.12 },
  pinguino: { ...base, id: 'vidal', oilskin: false, jacket: peacoat('#1c2838', '#121a26', '#b89850'), trousers: waders('#1c2838', '#141e2c'), skin: '#a87450', hair: '#20180f', bun: true, head: 'cap', cap: '#dcd8cc', trim: '#1c2838', buff: '#e0dcd0', gloves: '#1c2024', boots: '#141618' },
  pulpo: { ...base, id: 'marisquera', jacket: dungarees('#5c3040', '#6c6448', '#38341f'), trousers: waders('#6c6448', '#504a34'), skin: '#c89878', hair: '#58301c', bun: true, head: 'band', cap: '#8c3c44', trim: '#d8ccb0', buff: '#5c3040', gloves: '#c8a43c', boots: '#2c4434' },
  robot: { ...base, id: 'noche', jacket: oilskin('#4c5458', '#23282b', '#d8dc7c'), trousers: waders('#4c5458', '#343a3e', '#d8dc7c'), skin: '#b07c5c', hair: '#1c1814', head: 'beanie', cap: '#c4c84c', trim: '#a4a83c', buff: '#23282b', gloves: '#23282b', boots: '#141618' },
  rey: { ...base, id: 'gran-sol', jacket: oilskin('#2c4c40', '#1c3028', '#c0a45c'), trousers: waders('#2c4c40', '#1c3028', '#c0a45c'), skin: '#a87858', hair: '#8c8880', beard: '#948f86', head: 'beanie', cap: '#b09450', trim: '#8c7438', buff: '#1c3028', gloves: '#5c4430', boots: '#141c18', bulk: 1.1 },
};
