import { BoxGeometry, CylinderGeometry, LatheGeometry, Vector2 } from 'three';
import type { BufferGeometry, Texture } from 'three';
import { block, noise, orb, piece, print, slab, stone } from '@/game-kit/studio';
import type { Piece, Triple } from '@/game-kit/studio';

type Pen = CanvasRenderingContext2D;
const CELL = 256;
const [COLS, ROWS] = [8, 4];
export type Zone = 0 | 1 | 2 | 3;
type Motif = 'fruta' | 'hoja' | 'plato' | 'pez' | 'espiga' | 'copo' | 'robot' | 'pelota' | 'flor' | 'taza' | 'cubos' | 'coche';
interface Label { word: string; back: string; ink: string; mark: string; motif: Motif; tint: string }
const l = (word: string, back: string, ink: string, mark: string, motif: Motif, tint: string): Label => ({ word, back, ink, mark, motif, tint });
/** Marcas inventadas de cada sección. */
const LABELS: readonly (readonly Label[])[] = [
  [
    l('OLMO', '#b82c20', '#fff4e0', '#f0c040', 'fruta', '#d84030'), l('RIBA', '#1f5c3c', '#f4ecd0', '#e8b83c', 'hoja', '#6ca044'), l('NUBA', '#f0e6d0', '#5c2c1c', '#c04c28', 'espiga', '#d09c44'), l('TUNA', '#1c4c80', '#ffffff', '#e8c040', 'pez', '#9cb8c8'),
    l('ALBA', '#e8b430', '#442414', '#b03020', 'plato', '#e0883c'), l('MOKA', '#3c2418', '#f0dcb8', '#c08444', 'taza', '#8c5830'), l('LIDO', '#d8dcd4', '#24483c', '#5c9460', 'hoja', '#4c8848'), l('SOTO', '#74283c', '#f4e4cc', '#d8a850', 'fruta', '#803454'),
    l('PICO', '#e8742c', '#fff6e4', '#7c2c14', 'fruta', '#f09838'), l('DUNA', '#c8a064', '#3c2414', '#7c3c20', 'espiga', '#b87c34'), l('VEGA', '#54803c', '#ffffff', '#e0d060', 'hoja', '#8cb04c'), l('CALA', '#2c80a4', '#ffffff', '#f0e0b0', 'pez', '#c8d8dc'),
  ],
  [
    l('POLO', '#dce8f0', '#1c4478', '#2c78b8', 'copo', '#8cc0e0'), l('NORD', '#1c3c6c', '#ffffff', '#58a8d8', 'pez', '#b4ccd8'), l('LUMI', '#a43c50', '#fff0ec', '#f4c4c0', 'fruta', '#d05068'), l('ALBA', '#e0e4e0', '#20583c', '#4c9058', 'hoja', '#6ca850'),
    l('ISLA', '#246c84', '#ffffff', '#e8dcb0', 'plato', '#e09048'), l('KIRA', '#d8b468', '#4c2814', '#8c4420', 'taza', '#a86c3c'), l('GEL', '#3c7cb0', '#ffffff', '#d8ecf4', 'copo', '#c0e0ec'), l('RONA', '#8c2c28', '#fff0dc', '#e0b048', 'plato', '#d85c30'),
    l('FARO', '#ece8dc', '#1c3c5c', '#c8402c', 'pez', '#d08070'), l('OLMO', '#5c8c40', '#ffffff', '#e4e08c', 'hoja', '#a4c85c'), l('NIVO', '#c8d4dc', '#74304c', '#b04c70', 'fruta', '#8c3c64'), l('BORA', '#204c50', '#e8f0ec', '#7cb8ac', 'copo', '#a8d0cc'),
  ],
  [
    l('ZUM', '#c83c28', '#ffffff', '#f0c838', 'coche', '#e8b830'), l('ROBO', '#24406c', '#ffffff', '#70b0d8', 'robot', '#a8b4bc'), l('KLIK', '#e0b030', '#2c2420', '#b83428', 'cubos', '#3c78b0'), l('MIMO', '#c06c84', '#fff4f0', '#f4d4cc', 'pelota', '#ecc0b0'),
    l('GOL', '#2c7c44', '#ffffff', '#f0ece0', 'pelota', '#f0ece4'), l('NAVE', '#201c34', '#f0e8d0', '#c87c38', 'robot', '#c8c4b8'), l('PEKE', '#4c94b4', '#ffffff', '#f4e0a0', 'cubos', '#d85c38'), l('LUNA', '#5c4470', '#f8ecd8', '#d0a4b8', 'flor', '#e0a8b8'),
    l('RALI', '#e8e4dc', '#b02c24', '#2c3c54', 'coche', '#b83428'), l('DADO', '#a8482c', '#ffecd0', '#f0c878', 'cubos', '#e4c480'), l('TREN', '#345c50', '#f4ecd8', '#d8a83c', 'coche', '#c04830'), l('BOLO', '#d87c34', '#ffffff', '#5c2c1c', 'pelota', '#8c3c28'),
  ],
  [
    l('RAIZ', '#3c5c2c', '#f4ecd4', '#b8a048', 'hoja', '#84a848'), l('FLOR', '#e0d8c4', '#8c3048', '#54803c', 'flor', '#c84c68'), l('HUMO', '#4c3424', '#f0e0c0', '#88a050', 'hoja', '#6c8c3c'), l('SOL', '#e0a830', '#3c2818', '#b0482c', 'flor', '#e8c040'),
    l('RIGA', '#2c647c', '#ffffff', '#a8d0d8', 'hoja', '#4c9460'), l('TALO', '#a8b870', '#2c3c20', '#5c7c34', 'hoja', '#4c7c30'), l('PRAD', '#2c7038', '#ffffff', '#d8d85c', 'hoja', '#58a040'), l('NOVA', '#c86c34', '#fff4e4', '#3c5428', 'flor', '#e0b050'),
    l('ROSA', '#8c2c3c', '#fcece0', '#d8a0a0', 'flor', '#d06070'), l('PINO', '#24483c', '#e8e8d0', '#90a860', 'hoja', '#5c8c54'), l('BARR', '#b86840', '#fff0e0', '#4c2c1c', 'flor', '#e8d0b8'), l('ORTA', '#d8c890', '#34482c', '#b84c2c', 'fruta', '#c83c2c'),
  ],
];
const glowing = (ctx: Pen, x: number, y: number, r: number, color: string) => {
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  const shine = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x, y, r * 1.05);
  shine.addColorStop(0, 'rgb(255 255 255 / .55)'); shine.addColorStop(0.35, 'rgb(255 255 255 / 0)'); shine.addColorStop(1, 'rgb(0 0 0 / .4)');
  ctx.fillStyle = shine; ctx.fill();
};
const MOTIFS: Record<Motif, (ctx: Pen, color: string, mark: string) => void> = {
  fruta: (ctx, c) => { glowing(ctx, -24, 12, 25, c); glowing(ctx, 22, 16, 22, c); glowing(ctx, 2, -8, 24, c); ctx.fillStyle = '#4c7834'; ctx.beginPath(); ctx.ellipse(12, -34, 14, 6, -0.5, 0, 7); ctx.fill(); },
  hoja: (ctx, c) => { for (const a of [-0.9, -0.35, 0.2, 0.75]) { ctx.save(); ctx.rotate(a); ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, -12, 11, 36, 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgb(255 255 255 / .4)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 22); ctx.lineTo(0, -42); ctx.stroke(); ctx.restore(); } },
  plato: (ctx, c) => { ctx.fillStyle = '#f0ece4'; ctx.beginPath(); ctx.ellipse(0, 12, 52, 26, 0, 0, 7); ctx.fill(); ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, 6, 38, 17, 0, 0, 7); ctx.fill(); for (let i = 0; i < 9; i++) glowing(ctx, -26 + i * 6.6, 2 + (i % 3) * 5, 6, ['#b83828', '#5c8c38', '#e8c868'][i % 3]!); },
  pez: (ctx, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(-6, 2, 42, 17, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(30, 2); ctx.lineTo(56, -16); ctx.lineTo(50, 2); ctx.lineTo(56, 20); ctx.fill(); ctx.fillStyle = 'rgb(20 40 60 / .4)'; ctx.beginPath(); ctx.ellipse(-6, -6, 40, 9, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#141414'; ctx.beginPath(); ctx.arc(-34, 0, 3, 0, 7); ctx.fill(); },
  espiga: (ctx, c) => { ctx.strokeStyle = ctx.fillStyle = c; ctx.lineWidth = 3; for (const k of [-1, 0, 1]) { ctx.save(); ctx.rotate(k * 0.4); ctx.beginPath(); ctx.moveTo(0, 40); ctx.lineTo(0, -34); ctx.stroke(); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 6, -34 + i * 10, 4, 8, s * 0.5, 0, 7); ctx.fill(); } ctx.restore(); } },
  copo: (ctx, c) => { ctx.strokeStyle = c; ctx.lineWidth = 5; for (let i = 0; i < 6; i++) { ctx.save(); ctx.rotate(i * 1.047); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -42); ctx.moveTo(-11, -34); ctx.lineTo(0, -23); ctx.lineTo(11, -34); ctx.stroke(); ctx.restore(); } },
  robot: (ctx, c, m) => { ctx.fillStyle = c; ctx.fillRect(-22, -14, 44, 42); ctx.fillRect(-16, -42, 32, 24); ctx.fillStyle = m; ctx.fillRect(-10, -35, 7, 7); ctx.fillRect(3, -35, 7, 7); ctx.fillRect(-14, -4, 28, 14); ctx.fillStyle = 'rgb(0 0 0 / .4)'; ctx.fillRect(-36, -10, 11, 32); ctx.fillRect(25, -10, 11, 32); ctx.fillRect(-18, 30, 13, 14); ctx.fillRect(5, 30, 13, 14); },
  pelota: (ctx, c, m) => { glowing(ctx, 0, 0, 42, c); ctx.strokeStyle = m; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(0, 0, 18, 42, 0.4, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, 0, 42, 15, 0.4, 0, 7); ctx.stroke(); },
  flor: (ctx, c, m) => { ctx.strokeStyle = '#4c7834'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 46); ctx.lineTo(0, 0); ctx.stroke(); for (let i = 0; i < 8; i++) { ctx.save(); ctx.translate(0, -10); ctx.rotate(i * 0.785); ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, -21, 9, 17, 0, 0, 7); ctx.fill(); ctx.restore(); } glowing(ctx, 0, -10, 11, m); },
  taza: (ctx, c) => { ctx.fillStyle = '#ece4d8'; ctx.beginPath(); ctx.moveTo(-32, -16); ctx.lineTo(32, -16); ctx.lineTo(24, 30); ctx.lineTo(-24, 30); ctx.fill(); ctx.strokeStyle = '#ece4d8'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(34, 2, 12, -1.6, 1.6); ctx.stroke(); ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, -16, 30, 9, 0, 0, 7); ctx.fill(); },
  cubos: (ctx, c, m) => { for (const [x, y, k] of [[-22, 16, c], [20, 16, m], [-2, -22, '#d8c4a0']] as const) { ctx.fillStyle = k; ctx.fillRect(x - 18, y - 18, 36, 36); ctx.fillStyle = 'rgb(255 255 255 / .28)'; ctx.fillRect(x - 18, y - 18, 36, 7); ctx.fillStyle = 'rgb(0 0 0 / .25)'; ctx.fillRect(x + 11, y - 18, 7, 36); } },
  coche: (ctx, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-50, 16); ctx.lineTo(-48, -4); ctx.lineTo(-24, -8); ctx.lineTo(-10, -26); ctx.lineTo(20, -26); ctx.lineTo(34, -6); ctx.lineTo(50, 0); ctx.lineTo(50, 16); ctx.fill(); ctx.fillStyle = '#22303c'; ctx.beginPath(); ctx.moveTo(-17, -8); ctx.lineTo(-7, -21); ctx.lineTo(16, -21); ctx.lineTo(25, -8); ctx.fill(); for (const x of [-28, 28]) { ctx.fillStyle = '#181818'; ctx.beginPath(); ctx.arc(x, 17, 12, 0, 7); ctx.fill(); ctx.fillStyle = '#b8b8b4'; ctx.beginPath(); ctx.arc(x, 17, 5, 0, 7); ctx.fill(); } },
};
/** Una etiqueta: frente a la izquierda (0,72) y tabla nutricional a la derecha. */
function sticker(ctx: Pen, { word, back, ink, mark, motif, tint }: Label, i: number) {
  const w = CELL * 0.72;
  ctx.fillStyle = back; ctx.fillRect(0, 0, CELL, CELL);
  const shade = ctx.createLinearGradient(0, 0, 0, CELL); shade.addColorStop(0, 'rgb(255 255 255 / .16)'); shade.addColorStop(0.5, 'rgb(255 255 255 / 0)'); shade.addColorStop(1, 'rgb(0 0 0 / .22)'); ctx.fillStyle = shade; ctx.fillRect(0, 0, CELL, CELL);
  ctx.fillStyle = mark;
  if (i % 4 === 0) { ctx.beginPath(); ctx.moveTo(0, 120); ctx.quadraticCurveTo(w / 2, 84, w, 120); ctx.lineTo(w, 236); ctx.quadraticCurveTo(w / 2, 200, 0, 236); ctx.fill(); }
  else if (i % 4 === 1) { ctx.fillRect(0, 88, CELL, 9); ctx.fillRect(0, 222, CELL, 9); }
  else if (i % 4 === 2) { ctx.beginPath(); ctx.arc(w / 2, 162, 72, 0, 7); ctx.fill(); }
  else { ctx.beginPath(); ctx.moveTo(0, 256); ctx.lineTo(0, 190); ctx.lineTo(w, 110); ctx.lineTo(w, 256); ctx.fill(); }
  ctx.save(); ctx.translate(w / 2, 164); ctx.scale(1.12, 1.12); MOTIFS[motif](ctx, tint, ink); ctx.restore();
  ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `800 ${Math.min(66, 230 / word.length)}px ${i % 3 === 0 ? 'Georgia, sans-serif' : i % 3 === 1 ? 'Helvetica, sans-serif' : 'Futura, sans-serif'}`;
  ctx.fillText(word, w / 2, 48, w - 14);
  ctx.globalAlpha = 0.65; ctx.fillRect(w * 0.26, 80, w * 0.48, 3); ctx.globalAlpha = 1;
  // Lateral: tabla y código de barras.
  ctx.fillStyle = 'rgb(255 255 255 / .82)'; ctx.fillRect(w + 9, 26, CELL - w - 18, 128); ctx.fillRect(w + 9, 176, CELL - w - 18, 56);
  ctx.fillStyle = '#242424'; for (let y = 0; y < 13; y++) ctx.fillRect(w + 13, 34 + y * 9, 16 + noise(y, i, 3) * 30, 3); for (let x = 0; x < 16; x++) ctx.fillRect(w + 13 + x * 2.9, 182, 1 + (noise(x * 1.7, i, 5) > 0.5 ? 1 : 0), 44);
}
/** Todas las etiquetas de una sección en una sola lámina. La última fila son colores lisos y etiquetas de precio. */
const sheet = (zone: Zone): Texture => print(`super-etiquetas-${zone}`, COLS * CELL, ROWS * CELL, (ctx) => {
  LABELS[zone]!.forEach((label, i) => { ctx.save(); ctx.translate((i % COLS) * CELL, Math.floor(i / COLS) * CELL); ctx.beginPath(); ctx.rect(0, 0, CELL, CELL); ctx.clip(); sticker(ctx, label, i); ctx.restore(); });
  const flat = (cell: number, draw: (ctx: Pen) => void) => { ctx.save(); ctx.translate((cell % COLS) * CELL, Math.floor(cell / COLS) * CELL); ctx.beginPath(); ctx.rect(0, 0, CELL, CELL); ctx.clip(); draw(ctx); ctx.restore(); };
  flat(PLAIN, (c) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, CELL, CELL); });
  flat(TIN, (c) => { c.fillStyle = '#b4b8b8'; c.fillRect(0, 0, CELL, CELL); for (let r = 120; r > 10; r -= 14) { c.strokeStyle = r % 28 ? '#8c9090' : '#dce0e0'; c.lineWidth = 4; c.beginPath(); c.arc(128, 128, r, 0, 7); c.stroke(); } });
  // Tira de precios del canto de la balda.
  flat(PRICES, (c) => { c.fillStyle = '#d8d8d4'; c.fillRect(0, 0, CELL, CELL); for (let i = 0; i < 4; i++) { const offer = (i + zone) % 3 === 0; c.fillStyle = offer ? '#f0c828' : '#fbfaf6'; c.fillRect(i * 64 + 7, 20, 50, 216); c.fillStyle = offer ? '#b01c14' : '#1c1c1c'; c.font = '800 104px Helvetica, sans-serif'; c.save(); c.translate(i * 64 + 32, 128); c.scale(0.26, 1); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`${1 + ((i * 3 + zone) % 7)},${['99', '49', '25', '75'][i]}`, 0, 8); c.restore(); } });
});
const [PLAIN, TIN, PRICES] = [24, 25, 26];
export const labels = sheet;

/** Lleva las coordenadas de textura de una cara a un trozo de la lámina. */
const cellAt = (cell: number, u: number, v: number): [number, number] => [((cell % COLS) + 0.012 + u * 0.976) / COLS, 1 - (Math.floor(cell / COLS) + 0.012 + (1 - v) * 0.976) / ROWS];
/** Caja impresa: el frente mira a -x. */
export function carton(cell: number, w: number, h: number, d: number, at: Triple, turn = 0): Piece {
  const geometry = new BoxGeometry(d, h, w);
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) {
    const side = i >> 2;
    const [u, v] = [uv.getX(i), uv.getY(i)];
    uv.setXY(i, ...(side === 1 || side === 0 ? cellAt(cell, u * 0.72, v) : side === 2 || side === 3 ? cellAt(cell, 0.01 + u * 0.03, 0.985 - v * 0.02) : cellAt(cell, 0.72 + u * 0.28, v)));
  }
  return piece(geometry, { at: [at[0], at[1] + h / 2, at[2]], turn: [0, turn, 0] }, true);
}
/** Cambia todas las coordenadas al trozo liso, para que mande el color. */
export const painted = (source: Piece, cell = PLAIN): Piece => { const uv = source.getAttribute('uv'); for (let i = 0; i < uv.count; i++) uv.setXY(i, ...cellAt(cell, 0.5, 0.5)); return source; };
const around = (geometry: BufferGeometry, cell: number, from: number, to: number) => { const [uv, spot] = [geometry.getAttribute('uv'), geometry.getAttribute('position')]; for (let i = 0; i < uv.count; i++) uv.setXY(i, ...cellAt(cell, uv.getX(i), Math.min(1, Math.max(0, (spot.getY(i) - from) / (to - from))))); return geometry; };
/** Lata: etiqueta alrededor y tapas de metal. */
export function tin(cell: number, r: number, h: number, at: Triple, turn = 0): Piece[] {
  const facing = turn - 2.26 - Math.PI / 2;
  const cap = (y: number) => { const g = new CylinderGeometry(r * 0.98, r * 1.02, 0.022, 18); const uv = g.getAttribute('uv'); for (let i = 0; i < uv.count; i++) uv.setXY(i, ...cellAt(TIN, uv.getX(i), uv.getY(i))); return piece(g, { at: [at[0], at[1] + y, at[2]] }, true); };
  return [piece(around(new CylinderGeometry(r, r, h, 18, 1, true), cell, -h / 2, h / 2), { at: [at[0], at[1] + h / 2, at[2]], turn: [0, facing, 0] }, true), cap(0.011), cap(h - 0.008)];
}
/** Botella o tarro con su etiqueta y su tapón. */
export function bottle(cell: number, r: number, h: number, at: Triple, color: string, cap: string, jar = false): Piece[] {
  const neck = jar ? 0.86 : 0.34;
  const body = new LatheGeometry(([[0, 0], [0.94, 0], [1, 0.03], [1, jar ? 0.78 : 0.6], [neck, jar ? 0.88 : 0.8], [neck, 0.95]] as const).map(([a, b]) => new Vector2(a * r, b * h)), 16);
  const wrap = around(new CylinderGeometry(r * 1.015, r * 1.015, h * 0.4, 18, 1, true), cell, -h * 0.2, h * 0.2);
  return [painted(piece(body, { at, color }, true)), piece(wrap, { at: [at[0], at[1] + h * (jar ? 0.42 : 0.32), at[2]], turn: [0, -2.26 - Math.PI / 2, 0] }, true), painted(piece(new CylinderGeometry(r * neck * 1.12, r * neck * 1.12, h * (jar ? 0.13 : 0.09), 14), { at: [at[0], at[1] + h * 0.95, at[2]], color: cap }, true))];
}
/** Bolsa sellada, algo hinchada. */
function pouch(cell: number, w: number, h: number, d: number, at: Triple): Piece {
  const geometry = new BoxGeometry(d, h, w, 1, 8, 6);
  const [uv, spot] = [geometry.getAttribute('uv'), geometry.getAttribute('position')];
  for (let i = 0; i < uv.count; i++) {
    const [y, z] = [spot.getY(i) / h + 0.5, spot.getZ(i) / w + 0.5];
    const puff = Math.sqrt(Math.max(0, Math.sin(y * Math.PI))) * (0.55 + 0.45 * Math.sqrt(Math.max(0, Math.sin(z * Math.PI))));
    spot.setX(i, spot.getX(i) * (0.12 + puff * 1.1) + (noise(y * 6 + at[2] * 9, z * 5, 3) - 0.5) * 0.04);
    uv.setXY(i, ...cellAt(cell, (Math.sign(spot.getX(i)) < 0 ? z : 1 - z) * 0.72, y));
  }
  geometry.computeVertexNormals();
  return piece(geometry, { at: [at[0], at[1] + h / 2, at[2]] }, true);
}

export const LEVELS = [0.32, 1.12, 1.9, 2.62, 3.3] as const;
const DEEP = 0.42;
/** Lo que hay en un módulo de 6 metros: cada referencia se repite unas cuantas veces, con algún hueco. */
export function goods(zone: Zone, variant: number, levels: readonly number[] = LEVELS, x = -0.46): Piece[] {
  const all: Piece[] = [];
  let roll = variant * 37 + zone * 101;
  const chance = () => noise((roll += 1.618) * 3.7, zone * 5 + 0.5, variant + 2);
  const count = LABELS[zone]!.length;
  levels.forEach((y, row) => {
    const tall = (levels[row + 1] ?? y + 0.76) - y - 0.12;
    let z = -2.84;
    let cell = Math.floor(chance() * 97) % count;
    while (z < 2.6) {
      cell = (cell + 1 + (Math.floor(chance() * 17) % 3)) % count;
      const kind = zone === 1 ? (row + cell) % 3 === 0 ? 'bolsa' : 'caja' : zone === 2 ? 'caja' : zone === 3 ? (row < 1 ? 'saco' : ['bote', 'caja', 'bolsa'][(cell + row) % 3]!) : ['lata', 'caja', 'bote', 'tarro', 'bolsa', 'lata'][(cell * 5 + row) % 6]!;
      const faces = 2 + (Math.floor(chance() * 31) % 4);
      const wide = kind === 'lata' ? 0.3 : kind === 'bote' ? 0.27 : kind === 'tarro' ? 0.32 : kind === 'saco' ? 0.86 : 0.34 + (cell % 4) * (zone === 2 ? 0.13 : 0.06);
      const high = Math.min(tall, kind === 'lata' ? 0.38 : kind === 'tarro' ? 0.44 : 0.46 + ((cell * 3) % 5) * 0.045);
      const { back, tint, mark } = LABELS[zone]![cell]!;
      for (let i = 0; i < faces && z + wide < 2.88; i++, z += wide + 0.022) {
        if (chance() < 0.09) continue;
        const at: Triple = [x + chance() * 0.07, y, z + wide / 2];
        if (kind === 'lata') { all.push(...tin(cell, wide / 2, high, at, (chance() - 0.5) * 0.5)); if (high < tall * 0.56) all.push(...tin(cell, wide / 2, high, [at[0], y + high, at[2]], (chance() - 0.5) * 0.5)); }
        else if (kind === 'bote') all.push(...bottle(cell, wide / 2, Math.min(tall, 0.6), at, tint, mark));
        else if (kind === 'tarro') all.push(...bottle(cell, wide / 2, high, at, tint, back, true));
        else if (kind === 'bolsa' || kind === 'saco') all.push(pouch(cell, wide, kind === 'saco' ? tall : high, kind === 'saco' ? 0.34 : 0.17, at));
        else all.push(carton(cell, wide, high, DEEP * 0.8, [at[0] + 0.1, y, at[2]], (chance() - 0.5) * 0.07));
      }
      z += 0.05;
    }
  });
  return all;
}
/** Canto de cada balda con sus precios. */
export const tickets = (levels: readonly number[] = LEVELS): Piece[] => levels.flatMap((y) => [0, 1, 2, 3, 4].map((i) => { const strip = carton(PRICES, 1.16, 0.115, 0.012, [0, 0, 0]); const uv = strip.getAttribute('uv'); for (let n = 0; n < uv.count; n++) { const u = (uv.getX(n) * COLS - (PRICES % COLS) - 0.012) / 0.976; uv.setX(n, ((PRICES % COLS) + 0.012 + Math.min(1, u / 0.72) * 0.976) / COLS); } return strip.rotateZ(-0.2).translate(-0.72, y - 0.128, -2.34 + i * 1.17); }));

/** Montón de fruta dentro de su caja, sin que dos piezas queden iguales. */
export function heap(kind: number, seed: number): Piece[] {
  const [color, other, r, sy] = ([['#d87420', '#e08c30', 0.135, 0.96], ['#a82018', '#bc3c24', 0.13, 0.9], ['#88a030', '#a0b440', 0.13, 0.92], ['#dcb828', '#e4c840', 0.115, 1.25], ['#c02c18', '#cc4020', 0.12, 0.84], ['#4c2038', '#3c182c', 0.12, 1.5], ['#5c7c28', '#486c20', 0.14, 1.15], ['#c87c5c', '#d4966c', 0.13, 0.94]] as const)[kind % 8]!;
  const all: Piece[] = [];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 2; k++) {
    if (k && (i > 3 || j > 2)) continue;
    const n = noise(i * 7.3 + j * 3.1 + k * 9 + seed * 5, j * 5.7 + seed, 3);
    all.push(orb(r * (0.93 + n * 0.14), { at: [-0.44 + i * 0.215 + k * 0.105 + n * 0.04, 0.1 + k * 0.15 + n * 0.05, -0.36 + j * 0.235 + k * 0.1], turn: [n * 9, n * 21, sy > 1.1 ? 1.4 : n * 5], scale: [1, sy, 1], color: n > 0.5 ? color : other }, 10));
  }
  return all;
}
/** Caja de campo de plástico o de tablillas. */
export const crateBox = (w: number, h: number, d: number, color: string): Piece[] => [
  block(w, 0.03, d, { at: [0, 0.02, 0], color }),
  ...[0, 1, 2].flatMap((i) => [-1, 1].flatMap((k) => [slab(w, h / 3 - 0.03, 0.03, 0.008, { at: [0, (i + 0.5) * (h / 3), (k * d) / 2], color }), slab(0.03, h / 3 - 0.03, d, 0.008, { at: [(k * w) / 2, (i + 0.5) * (h / 3), 0], color })])),
  ...[-1, 1].flatMap((a) => [-1, 1].map((b) => slab(0.06, h + 0.02, 0.06, 0.01, { at: [(a * (w - 0.04)) / 2, h / 2, (b * (d - 0.04)) / 2], color }))),
];
export const pebble = (r: number, seed: number, at: Triple, color: string) => stone(r, 0.12, seed, 2, { at, color });
