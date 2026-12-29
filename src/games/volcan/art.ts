import { fbm, noise, print } from '@/game-kit/studio';
import { CRATER } from './table';

type Pen = CanvasRenderingContext2D;
type Spots = readonly (readonly [number, number])[];
const TAU = Math.PI * 2;
/** Tintas de la serigrafía: pocas y planas, como en una mesa de los setenta. */
export const INK = { night: '#0e2c38', petrol: '#164450', teal: '#2c7070', cream: '#e8d8b0', ochre: '#d09030', orange: '#cc5420', brick: '#8c2c1c', maroon: '#401818', dark: '#141012' } as const;

const fill = (ctx: Pen, color: string, points: Spots) => { ctx.fillStyle = color; ctx.beginPath(); points.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath(); ctx.fill(); };
const dot = (ctx: Pen, color: string, x: number, y: number, r: number) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
const loop = (ctx: Pen, color: string, width: number, x: number, y: number, r: number) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); };
const type = (ctx: Pen, value: string, x: number, y: number, size: number, color: string) => { ctx.fillStyle = color; ctx.font = `700 ${size}px 'Barlow Condensed', 'Arial Narrow', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(value, x, y + size * 0.06); };
/** Llama de los insertos. */
export const flame = (ctx: Pen, color: string, x: number, y: number, s: number) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + s * 0.1, y - s);
  ctx.bezierCurveTo(x + s * 0.2, y - s * 0.4, x + s * 0.75, y - s * 0.1, x + s * 0.6, y + s * 0.45);
  ctx.bezierCurveTo(x + s * 0.5, y + s * 0.95, x - s * 0.5, y + s * 0.95, x - s * 0.62, y + s * 0.4);
  ctx.bezierCurveTo(x - s * 0.7, y, x - s * 0.4, y - s * 0.1, x - s * 0.36, y - s * 0.4);
  ctx.bezierCurveTo(x - s * 0.2, y - s * 0.2, x - s * 0.1, y - s * 0.5, x + s * 0.1, y - s);
  ctx.fill();
};
/** Colada: una cinta que serpentea entre dos puntos y se ensancha al bajar. */
const lava = (ctx: Pen, way: Spots, wide: number) => {
  const path = () => { ctx.beginPath(); ctx.moveTo(...way[0]!); for (let i = 1; i < way.length - 1; i++) { const [a, b] = [way[i]!, way[i + 1]!]; ctx.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } ctx.lineTo(...way.at(-1)!); ctx.stroke(); };
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const [color, w] of [[INK.dark, 7], [INK.cream, 4], [INK.orange, 1.5], [INK.ochre, -wide * 0.55]] as const) { ctx.strokeStyle = color; ctx.lineWidth = wide + w; path(); }
};
/** Olas en abanico, fila a fila. */
const sea = (ctx: Pen, top: number, low: number, r: number) => {
  for (let y = top, row = 0; y < low + r * 2; y += r * 0.5, row++) for (let x = (row % 2) * r - r; x < 400; x += r * 2) {
    dot(ctx, INK.night, x, y + r, r);
    for (const [k, color] of [[0.95, INK.teal], [0.68, INK.petrol], [0.42, INK.teal]] as const) loop(ctx, color, r * 0.09, x, y + r, r * k);
  }
};
const mountain = (ctx: Pen, top: number, low: number, half: number, mouth: number, x = 190) => {
  ctx.beginPath();
  ctx.moveTo(x - mouth, top);
  ctx.bezierCurveTo(x - mouth * 1.5, top + (low - top) * 0.45, x - half * 0.6, top + (low - top) * 0.75, x - half, low);
  ctx.lineTo(x + half, low);
  ctx.bezierCurveTo(x + half * 0.6, top + (low - top) * 0.75, x + mouth * 1.5, top + (low - top) * 0.45, x + mouth, top);
  ctx.closePath();
};

/** Tablero entero, en las unidades de la mesa (380 × 640). */
export const field = () => print('volcan-tablero', 1140, 1920, (ctx) => {
  ctx.scale(3, 3);
  ctx.fillStyle = INK.night;
  ctx.fillRect(0, 0, 380, 640);
  const { x: cx, y: cy } = CRATER;
  // Rayos que salen del cráter.
  for (let i = 0; i < 28; i += 2) { const [a, b] = [(i / 28) * TAU + 0.112, ((i + 1) / 28) * TAU + 0.112]; fill(ctx, INK.petrol, [[cx, cy], [cx + Math.sin(a) * 600, cy - Math.cos(a) * 600], [cx + Math.sin(b) * 600, cy - Math.cos(b) * 600]]); }
  for (const [r, w] of [[92, 1.4], [98, 0.6], [150, 0.6]] as const) loop(ctx, INK.ochre, w, cx, cy, r);
  // La montaña, con sus estratos.
  ctx.save();
  mountain(ctx, 118, 424, 236, 42);
  ctx.fillStyle = INK.maroon;
  ctx.fill();
  ctx.clip();
  for (let j = 0; j < 13; j++) {
    const edge = (y: number): [number, number][] => Array.from({ length: 41 }, (_, i) => { const x = i * 9.5; return [x, y + ((x - cx) / 100) ** 2 * 13 + (fbm(x * 0.022 + j, j * 3.1, 3) - 0.5) * 34]; });
    const y = 140 + j * 23;
    fill(ctx, j % 3 === 0 ? INK.brick : j % 3 === 1 ? '#5c2018' : '#2c1214', [...edge(y), ...edge(y + 13 + noise(j, 4) * 6).toReversed()]);
  }
  // Rayado de sombra en la ladera derecha.
  ctx.strokeStyle = INK.dark;
  ctx.lineWidth = 1.1;
  for (let i = 0; i < 46; i++) { ctx.beginPath(); ctx.moveTo(228 + i * 4.4, 118 + i * 6.8); ctx.lineTo(262 + i * 5.6, 118 + i * 6.8 + 30); ctx.stroke(); }
  ctx.restore();
  mountain(ctx, 118, 424, 236, 42);
  ctx.strokeStyle = INK.cream;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Cada colada lleva del cráter a una antorcha.
  lava(ctx, [[168, 150], [150, 184], [90, 186], [70, 232], [60, 272], [60, 300]], 11);
  lava(ctx, [[212, 150], [230, 184], [290, 186], [310, 232], [320, 272], [320, 300]], 11);
  lava(ctx, [[190, 160], [190, 220], [228, 268], [238, 312], [216, 352], [190, 388]], 13);
  // El mar.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 414);
  for (let x = 0; x <= 380; x += 5) ctx.lineTo(x, 412 + Math.sin(x * 0.066) * 5);
  ctx.lineTo(380, 640);
  ctx.lineTo(0, 640);
  ctx.clip();
  sea(ctx, 404, 640, 20);
  ctx.restore();
  ctx.strokeStyle = INK.cream;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= 380; x += 5) ctx.lineTo(x, 412 + Math.sin(x * 0.066) * 5);
  ctx.stroke();
  // Alrededor de cada seta, una corona con marcas.
  for (const [x, y] of [[122, 236], [258, 236], [190, 306]] as const) {
    dot(ctx, INK.dark, x, y, 40);
    dot(ctx, INK.cream, x, y, 38);
    for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; fill(ctx, i % 2 ? INK.orange : INK.ochre, [[x, y], [x + Math.cos(a) * 36, y + Math.sin(a) * 36], [x + Math.cos(a + 0.262) * 36, y + Math.sin(a + 0.262) * 36]]); }
    dot(ctx, INK.dark, x, y, 29);
  }
  // Insertos: antorchas, flechas al cráter y multiplicadores.
  for (const [x, y] of [[60, 300], [190, 388], [320, 300]] as const) { dot(ctx, INK.dark, x, y, 24); dot(ctx, INK.cream, x, y, 22); dot(ctx, '#6c2c18', x, y, 19.5); flame(ctx, INK.ochre, x, y + 1, 14); }
  for (const y of ARROWS) { fill(ctx, INK.dark, [[190, y - 12], [203, y + 9], [177, y + 9]]); fill(ctx, '#a07838', [[190, y - 8], [199, y + 6.5], [181, y + 6.5]]); }
  LADDER.forEach(([x, y], i) => { dot(ctx, INK.dark, x, y, 13); dot(ctx, INK.cream, x, y, 11.6); dot(ctx, '#7c5c28', x, y, 10.4); type(ctx, `×${i + 2}`, x, y, 13, '#fff0c8'); });
  for (const x of [29, 351]) { fill(ctx, INK.dark, [[x, 452], [x + 11, 474], [x - 11, 474]]); fill(ctx, INK.brick, [[x, 457], [x + 8, 472], [x - 8, 472]]); }
  // Lunetos de las dianas.
  for (const x of [48, 332]) for (const y of [214, 252]) { const k = x < 190 ? 1 : -1; fill(ctx, INK.dark, [[x - k * 9, y], [x + k * 11, y - 10], [x + k * 11, y + 10]]); fill(ctx, INK.ochre, [[x - k * 5, y], [x + k * 8.5, y - 7], [x + k * 8.5, y + 7]]); }
}, "700 20px 'Barlow Condensed'");
/** Flechas del centro, de la antorcha al cráter. */
export const ARROWS = [198, 222, 246] as const;
/** Multiplicadores de ×2 a ×6. */
export const LADDER: Spots = [[134, 520], [160, 506], [190, 501], [220, 506], [246, 520]];

/** Tapa de las setas: una máscara tallada, vista desde arriba. */
export const cap = (i: number) => print(`volcan-tapa-${i}`, 384, 384, (ctx) => {
  const base = ['#14605c', '#a03418', '#b07c1c'][i]!;
  ctx.translate(192, 192);
  ctx.fillStyle = INK.cream;
  ctx.fillRect(-192, -192, 384, 384);
  dot(ctx, INK.dark, 0, 0, 176);
  dot(ctx, base, 0, 0, 168);
  for (let k = 0; k < 40; k++) { ctx.save(); ctx.rotate((k / 40) * TAU); fill(ctx, INK.cream, [[-5, -164], [5, -164], [0, -142]]); ctx.restore(); }
  dot(ctx, INK.dark, 0, 0, 136);
  // Cara: frente, nariz larga, ojos rasgados y boca con dientes.
  const both = (points: Spots, color: string) => { fill(ctx, color, points); fill(ctx, color, points.map(([x, y]) => [-x, y] as const)); };
  fill(ctx, INK.cream, [[-84, -84], [0, -112], [84, -84], [94, 10], [62, 84], [0, 118], [-62, 84], [-94, 10]]);
  fill(ctx, base, [[-74, -76], [0, -101], [74, -76], [84, 8], [55, 77], [0, 107], [-55, 77], [-84, 8]]);
  both([[10, -78], [66, -62], [74, -34], [16, -44]], INK.cream);
  both([[20, -30], [72, -22], [62, 6], [26, 2]], INK.dark);
  both([[34, -20], [58, -16], [52, -3], [36, -5]], INK.cream);
  fill(ctx, INK.cream, [[-10, -52], [10, -52], [22, 32], [0, 42], [-22, 32]]);
  fill(ctx, INK.dark, [[-50, 52], [50, 52], [34, 82], [-34, 82]]);
  for (let k = -3; k < 4; k++) fill(ctx, INK.cream, [[k * 12 - 5, 55], [k * 12 + 5, 55], [k * 11 + 3, 68], [k * 11 - 3, 68]]);
  both([[88, 12], [70, 16], [56, 62], [64, 70]], INK.cream);
});
/** Diana abatible, con un tótem de perfil recto. */
export const target = () => print('volcan-diana', 192, 192, (ctx) => {
  ctx.fillStyle = INK.cream;
  ctx.fillRect(0, 0, 192, 192);
  ctx.fillStyle = INK.brick;
  ctx.fillRect(12, 12, 168, 168);
  ctx.translate(96, 0);
  const both = (points: Spots, color: string) => { fill(ctx, color, points); fill(ctx, color, points.map(([x, y]) => [-x, y] as const)); };
  both([[0, 24], [58, 34], [58, 50], [0, 46]], INK.ochre);
  both([[14, 60], [62, 56], [56, 88], [18, 84]], INK.cream);
  both([[28, 66], [48, 64], [45, 79], [30, 78]], INK.dark);
  fill(ctx, INK.ochre, [[-9, 54], [9, 54], [18, 112], [-18, 112]]);
  fill(ctx, INK.dark, [[-60, 124], [60, 124], [48, 164], [-48, 164]]);
  for (let k = -3; k < 3; k++) fill(ctx, INK.cream, [[k * 17 + 2, 128], [k * 17 + 15, 128], [k * 15 + 12, 143], [k * 15 + 2, 143]]);
});
/** Plástico de los rebotadores: colada y palmera, en las unidades de la mesa. */
export const plastic = () => print('volcan-plastico', 256, 512, (ctx) => {
  ctx.scale(256 / 44, 512 / 82);
  ctx.translate(-81, -406);
  ctx.fillStyle = INK.orange;
  ctx.fillRect(70, 400, 70, 100);
  for (let i = 0; i < 7; i++) { ctx.strokeStyle = i % 2 ? INK.brick : INK.ochre; ctx.lineWidth = 3.4; ctx.beginPath(); for (let t = 0; t <= 20; t++) ctx.lineTo(74 + i * 8 + t * 1.2 + Math.sin(t * 0.8 + i) * 2, 400 + t * 5); ctx.stroke(); }
});
/** Cristal trasero: la isla de noche, en plena erupción. */
export const backglass = () => print('volcan-cristal', 1536, 768, (ctx) => {
  ctx.scale(2, 2);
  ctx.fillStyle = INK.night;
  ctx.fillRect(0, 0, 768, 384);
  const [x, y] = [384, 150];
  for (let i = 0; i < 36; i += 2) { const [a, b] = [(i / 36) * TAU, ((i + 1) / 36) * TAU]; fill(ctx, i % 4 ? INK.petrol : '#5c2018', [[x, y], [x + Math.cos(a) * 700, y + Math.sin(a) * 700], [x + Math.cos(b) * 700, y + Math.sin(b) * 700]]); }
  dot(ctx, INK.brick, x, y, 124);
  dot(ctx, INK.orange, x, y, 104);
  dot(ctx, INK.ochre, x, y, 82);
  dot(ctx, INK.cream, x, y, 56);
  // Humo en rizos, a dos tintas.
  for (const [dx, dy, r] of [[-70, -86, 38], [-28, -104, 46], [28, -98, 42], [72, -80, 34], [0, -62, 34]] as const) { dot(ctx, INK.dark, x + dx, y + dy, r + 3); dot(ctx, INK.maroon, x + dx, y + dy, r); loop(ctx, INK.brick, 3, x + dx, y + dy, r * 0.62); }
  ctx.save();
  mountain(ctx, 132, 330, 330, 40, x);
  ctx.fillStyle = INK.maroon;
  ctx.fill();
  ctx.clip();
  for (let i = 0; i < 60; i++) { ctx.strokeStyle = i % 2 ? '#2c1214' : INK.brick; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + (i - 30) * 2.4, 128); ctx.quadraticCurveTo(x + (i - 30) * 5, 230, x + (i - 30) * 16, 336); ctx.stroke(); }
  ctx.restore();
  lava(ctx, [[366, 138], [350, 190], [306, 230], [276, 300], [250, 330]], 12);
  lava(ctx, [[386, 138], [390, 200], [372, 250], [396, 300], [390, 334]], 17);
  lava(ctx, [[404, 138], [424, 190], [470, 232], [500, 300], [526, 330]], 12);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 318, 768, 80);
  ctx.clip();
  ctx.scale(2.02, 1.3);
  sea(ctx, 246, 330, 15);
  ctx.restore();
  // Palmeras a contraluz.
  for (const [px, k, s] of [[74, 1, 1], [150, -1, 0.72], [694, -1, 1.05], [610, 1, 0.7]] as const) {
    ctx.save();
    ctx.translate(px, 352);
    ctx.scale(k * s, s);
    ctx.strokeStyle = ctx.fillStyle = INK.dark;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(4, -120, 44, -210);
    ctx.stroke();
    for (const [ex, ey] of [[-74, -196], [-52, -258], [16, -288], [92, -272], [138, -212], [116, -160], [-28, -150]] as const) { ctx.beginPath(); ctx.moveTo(44, -214); ctx.quadraticCurveTo((44 + ex) / 2, (-214 + ey) / 2 - 34, ex, ey); ctx.quadraticCurveTo((44 + ex) / 2 + 3, (-214 + ey) / 2 - 8, 44, -204); ctx.fill(); }
    ctx.restore();
  }
});
