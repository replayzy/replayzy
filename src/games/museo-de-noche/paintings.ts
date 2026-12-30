import { MeshPhysicalMaterial } from 'three';
import { noise, print, surface } from '@/game-kit/studio';

type Pen = CanvasRenderingContext2D;
const [W, H] = [768, 600];
type Flow = (x: number, y: number) => number;
const oval = (c: Pen, x: number, y: number, a: number, b: number, fill: string | CanvasGradient, turn = 0) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, turn, 0, 7); c.fill(); };
const wash = (c: Pen, x0: number, y0: number, x1: number, y1: number, ...stops: readonly string[]) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };
const round = (c: Pen, x: number, y: number, r: number, light: string, dark: string) => { const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r * 1.05); g.addColorStop(0, light); g.addColorStop(1, dark); return g; };
const blob = (c: Pen, fill: string | CanvasGradient, points: readonly (readonly [number, number])[]) => {
  c.fillStyle = fill; c.beginPath();
  points.forEach(([x, y], i) => { const [nx, ny] = points[(i + 1) % points.length]!; if (!i) c.moveTo((x + nx) / 2, (y + ny) / 2); else c.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2); });
  const [x, y] = points[0]!; const [nx, ny] = points[1]!; c.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2); c.fill();
};
const stroke = (c: Pen, color: string, width: number, points: readonly (readonly [number, number])[]) => { c.strokeStyle = color; c.lineWidth = width; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(...points[0]!); for (let i = 1; i < points.length - 1; i++) c.quadraticCurveTo(...points[i]!, (points[i]![0] + points[i + 1]![0]) / 2, (points[i]![1] + points[i + 1]![1]) / 2); c.lineTo(...points.at(-1)!); c.stroke(); };

/** Pinta encima del boceto con miles de pinceladas que toman su color y siguen una corriente. */
function brushed(ctx: Pen, sketch: (c: Pen) => void, flow: Flow, coarse: number, fine: number) {
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width: W, height: H });
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  sketch(c);
  ctx.drawImage(canvas, 0, 0);
  const { data } = c.getImageData(0, 0, W, H);
  ctx.lineCap = 'round';
  for (const [count, size, seed] of [[2600, coarse, 1], [7500, fine, 2]] as const) for (let i = 0; i < count; i++) {
    const [x, y] = [noise(i * 1.37, seed, 11) * 1.5 * W - W * 0.25, noise(i * 2.11, seed + 5, 23) * 1.5 * H - H * 0.25];
    if (x < 0 || y < 0 || x >= W || y >= H) continue;
    const at = (Math.floor(y) * W + Math.floor(x)) * 4;
    const jitter = 0.86 + noise(i * 0.7, seed + 9, 3) * 0.28;
    const a = flow(x, y) + (noise(i * 0.9, 4, 7) - 0.5) * 0.6;
    const long = size * (1.2 + noise(i * 1.9, 8, 5) * 2.2);
    ctx.globalAlpha = 0.72;
    ctx.strokeStyle = `rgb(${data[at]! * jitter} ${data[at + 1]! * jitter} ${data[at + 2]! * jitter})`;
    ctx.lineWidth = size * (0.35 + noise(i * 1.1, 2, 9) * 0.4);
    ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * long, y - Math.sin(a) * long); ctx.quadraticCurveTo(x + Math.sin(a) * size * 0.4, y - Math.cos(a) * size * 0.4, x + Math.cos(a) * long, y + Math.sin(a) * long); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
const drift: Flow = (x, y) => noise(x / 130, y / 130, 5) * 3;

/** Rana con manto oscuro ante un paisaje con río, en tonos de barniz viejo. */
function frog(c: Pen) {
  c.fillStyle = wash(c, 0, 0, 0, H, '#8c9468', '#b8a868', '#6c6a3c', '#3c3820'); c.fillRect(0, 0, W, H);
  for (const [y, k, color] of [[210, 70, '#6c8074'], [260, 55, '#54684c'], [310, 40, '#4c5434']] as const) blob(c, color, [[-60, H], [-60, y], ...Array.from({ length: 12 }, (_, i) => [i * 76, y - noise(i * 1.7, y, 3) * k * 2 + k * 0.6] as const), [W + 60, y], [W + 60, H]]);
  stroke(c, '#b0b088', 15, [[60, 290], [150, 320], [80, 360], [170, 410], [110, 470]]); stroke(c, '#a4a884', 12, [[730, 270], [640, 300], [710, 350], [620, 400]]);
  c.fillStyle = '#3c2c1a'; c.fillRect(0, 470, W, 26);
  // Manto, escote y manos cruzadas.
  blob(c, wash(c, 200, 300, 560, 600, '#38301e', '#1c1812', '#2c2416'), [[170, 640], [190, 470], [270, 380], [390, 350], [510, 380], [590, 470], [610, 640]]);
  blob(c, round(c, 385, 395, 90, '#a4b468', '#5c7038'), [[305, 372], [385, 350], [465, 372], [440, 430], [385, 452], [330, 430]]);
  stroke(c, '#7c5c2c', 5, [[290, 390], [340, 440], [385, 460], [430, 440], [480, 390]]);
  stroke(c, '#74883c', 42, [[240, 560], [330, 530], [430, 545]]); stroke(c, '#8c9c4c', 36, [[530, 545], [450, 520], [350, 540]]);
  for (let i = 0; i < 4; i++) stroke(c, i % 2 ? '#94a454' : '#7c8c40', 13, [[380 - i * 4, 520 + i * 13], [330, 528 + i * 14], [290, 532 + i * 15]]);
  // Pelo, cara ancha, ojos altos con párpado y sonrisa a medias.
  blob(c, '#241a10', [[240, 420], [228, 260], [280, 150], [390, 118], [500, 150], [550, 260], [536, 420], [490, 330], [290, 330]]);
  oval(c, 388, 268, 128, 100, round(c, 370, 240, 150, '#bccc7c', '#58702c'));
  for (const k of [-1, 1]) { const x = 388 + k * 74; oval(c, x, 190, 41, 39, round(c, x, 184, 44, '#b4c474', '#5c7430')); oval(c, x, 194, 26, 24, '#e4d8a0'); oval(c, x + 5, 196, 13, 15, '#201810'); oval(c, x + 1, 190, 4, 4, '#f4ecc8'); blob(c, '#8ca04c', [[x - 42, 194], [x - 30, 152], [x + 30, 152], [x + 42, 194], [x, 182]]); oval(c, 388 + k * 15, 262, 4, 3, '#485424'); }
  stroke(c, '#54381c', 6, [[290, 306], [340, 326], [400, 328], [470, 312], [488, 298]]); stroke(c, '#c8d08c', 5, [[330, 340], [390, 346], [440, 336]]);
}
/** Cielo de fuego, puente en fuga y un grillo que grita. */
function cricket(c: Pen) {
  c.fillStyle = wash(c, 0, 0, 0, 330, '#a83c1c', '#e08434', '#e4b04c', '#b84824'); c.fillRect(0, 0, W, H);
  for (let i = 0; i < 9; i++) stroke(c, ['#d8642c', '#ecb850', '#94301c', '#5c7c84'][i % 4]!, 15, Array.from({ length: 7 }, (_, k) => [k * 130 - 10, 24 + i * 27 + Math.sin(k * 1.25 + i * 0.6) * 22] as const));
  blob(c, wash(c, 300, 280, 700, 600, '#284c6c', '#1c2c48', '#38543c'), [[180, 340], [380, 280], [560, 310], [W + 80, 240], [W + 80, H + 40], [380, H + 40]]);
  stroke(c, '#90a884', 11, [[420, 330], [510, 356], [600, 326], [680, 356]]); stroke(c, '#5c8088', 13, [[400, 390], [520, 420], [650, 390], [770, 430]]);
  blob(c, wash(c, 0, 300, 500, 600, '#7c4c2c', '#4c2c1c'), [[-60, 330], [70, 330], [720, 660], [-60, 660]]);
  for (let i = 0; i < 7; i++) stroke(c, i % 2 ? '#9c6438' : '#54301c', 9, [[-10, 350 + i * 40], [180 + i * 30, 440 + i * 34], [420 + i * 24, 620 + i * 20]]);
  stroke(c, '#5c341c', 19, [[-10, 296], [340, 420], [770, 590]]); stroke(c, '#7c4c28', 11, [[-10, 380], [260, 480], [560, 620]]);
  for (const [x, y] of [[74, 292], [112, 304]] as const) { stroke(c, '#1c1820', 17, [[x, y], [x + 2, y + 66]]); oval(c, x, y - 13, 9, 11, '#241c20'); }
  blob(c, wash(c, 300, 340, 480, 600, '#38402c', '#1c2018'), [[300, 650], [326, 440], [380, 390], [440, 440], [478, 650]]);
  for (const k of [-1, 1]) { stroke(c, '#4c5830', 17, [[388 + k * 44, 460], [388 + k * 100, 372], [388 + k * 58, 268]]); stroke(c, '#28301c', 6, [[388 + k * 22, 178], [388 + k * 74, 96], [388 + k * 160, 66]]); }
  oval(c, 388, 270, 68, 96, round(c, 372, 236, 104, '#c4cc84', '#5c6c38'));
  for (const k of [-1, 1]) { oval(c, 388 + k * 28, 236, 20, 24, '#e8e0b0'); oval(c, 388 + k * 27, 238, 9, 11, '#1c1814'); }
  oval(c, 388, 318, 19, 34, '#2c1814'); oval(c, 388, 326, 11, 20, '#6c2418');
}
/** Girasoles dormidos en un jarrón. */
function flowers(c: Pen) {
  c.fillStyle = wash(c, 0, 0, W, 430, '#c8b45c', '#dcc874', '#b8a850'); c.fillRect(0, 0, W, H);
  c.fillStyle = wash(c, 0, 440, 0, H, '#c48428', '#94581c'); c.fillRect(0, 440, W, 160); stroke(c, '#4c6484', 5, [[0, 440], [380, 442], [768, 439]]);
  blob(c, wash(c, 290, 360, 480, 560, '#dcb450', '#a86c24', '#6c4018'), [[310, 350], [380, 340], [460, 350], [490, 440], [454, 556], [380, 566], [312, 556], [276, 440]]); stroke(c, '#4c6484', 5, [[280, 440], [380, 452], [486, 440]]);
  const heads = [[210, 250, 62], [330, 150, 66], [470, 120, 60], [570, 230, 66], [430, 270, 74], [280, 340, 52], [540, 350, 50]] as const;
  for (const [x, y] of heads) stroke(c, '#54682c', 10, [[384, 380], [(384 + x) / 2 + 12, (380 + y) / 2], [x, y]]);
  for (const [x, y] of heads.slice(0, 5)) blob(c, '#64783c', [[x + 40, y + 46], [x + 88, y + 50], [x + 104, y + 88], [x + 56, y + 84]]);
  heads.forEach(([x, y, r], n) => {
    for (const ring of [0, 1]) for (let i = 0; i < 17; i++) { const a = i * 0.37 + ring * 0.18 + n; oval(c, x + Math.cos(a) * r * (0.82 - ring * 0.12), y + Math.sin(a) * r * (0.82 - ring * 0.12), r * 0.36, r * 0.12, ['#e4a81c', '#f0c434', '#c87c18'][(i + ring) % 3]!, a); }
    oval(c, x, y, r * 0.52, r * 0.5, round(c, x, y, r * 0.55, '#9c6428', '#4c2c14'));
    for (const k of [-1, 1]) stroke(c, '#201008', 5, [[x + k * r * 0.32, y - r * 0.08], [x + k * r * 0.2, y + r * 0.06], [x + k * r * 0.08, y - r * 0.08]]);
    stroke(c, '#201008', 4, [[x - r * 0.1, y + r * 0.22], [x, y + r * 0.28], [x + r * 0.1, y + r * 0.22]]);
  });
}
const SWIRLS = [[300, 190, 120], [470, 240, 90], [120, 120, 70], [640, 110, 100]] as const;
const spin: Flow = (x, y) => { let [vx, vy] = [1, 0.12 + Math.sin(x / 90) * 0.4]; for (const [sx, sy, r] of SWIRLS) { const [dx, dy] = [x - sx, y - sy]; const k = Math.exp(-(dx * dx + dy * dy) / (r * r)) * 5; vx += (-dy / r) * k; vy += (dx / r) * k; } return Math.atan2(vy, vx); };
/** Noche de remolinos con quesos por estrellas. */
function cheeses(c: Pen) {
  c.fillStyle = wash(c, 0, 0, 0, 460, '#14285c', '#2c549c', '#6c98b4'); c.fillRect(0, 0, W, H);
  for (const [x, y, r] of SWIRLS.slice(0, 2)) for (let i = 0; i < 26; i++) { const a = i * 0.55; const q = (i / 26) * r; oval(c, x + Math.cos(a) * q, y + Math.sin(a) * q * 0.8, 17, 6, ['#a8c4c8', '#3c64a4', '#dcd890'][i % 3]!, a + 1.57); }
  const wheel = (x: number, y: number, r: number) => { for (let k = 4; k > 0; k--) { c.globalAlpha = 0.2; oval(c, x, y, r * (1 + k * 0.28), r * (1 + k * 0.28), '#ecdc7c'); } c.globalAlpha = 1; oval(c, x, y, r, r, round(c, x, y, r, '#fcec94', '#dc9c28')); for (const [a, b, s] of [[-0.35, -0.2, 0.17], [0.3, 0.25, 0.21], [0.25, -0.42, 0.12], [-0.25, 0.4, 0.13]] as const) oval(c, x + a * r, y + b * r, s * r, s * r, '#b06c18'); };
  wheel(640, 104, 58);
  for (const [x, y, r] of [[70, 70, 19], [190, 60, 15], [400, 70, 21], [520, 60, 14], [90, 230, 17], [560, 200, 16], [250, 300, 14]] as const) wheel(x, y, r);
  blob(c, '#20405c', [[-60, H + 30], [-60, 430], [160, 400], [360, 440], [560, 380], [W + 60, 350], [W + 60, H + 30]]);
  blob(c, '#1c2c34', [[-60, H + 60], [-60, 510], [300, 490], [W + 60, 470], [W + 60, H + 60]]);
  for (let i = 0; i < 13; i++) { const [x, y] = [250 + i * 40, 508 - noise(i * 1.9, 3, 2) * 26]; c.fillStyle = i % 2 ? '#38506c' : '#4c5c5c'; c.fillRect(x, y, 32, 36); blob(c, '#28303c', [[x - 6, y + 4], [x + 16, y - 20], [x + 38, y + 4]]); c.fillStyle = '#f0c848'; c.fillRect(x + 9, y + 12, 8, 10); }
  blob(c, '#38485c', [[468, 500], [480, 380], [486, 330], [492, 380], [504, 500]]);
  blob(c, wash(c, 80, 200, 200, 600, '#1c3424', '#14201c'), [[70, 650], [96, 460], [90, 330], [128, 120], [160, 290], [178, 440], [214, 650]]);
}
/** Bronce sentado que se ha dormido pensando. */
function thinker(c: Pen) {
  c.fillStyle = c.createRadialGradient(300, 230, 30, 384, 300, 520); (c.fillStyle as CanvasGradient).addColorStop(0, '#a89468'); (c.fillStyle as CanvasGradient).addColorStop(1, '#2c2418'); c.fillRect(0, 0, W, H);
  blob(c, wash(c, 200, 400, 560, 600, '#5c5040', '#241e18'), [[190, 640], [220, 470], [330, 410], [450, 420], [540, 510], [580, 640]]);
  const limb = (w: number, points: readonly (readonly [number, number])[]) => { stroke(c, '#241a10', w + 7, points); stroke(c, '#5c4428', w, points); stroke(c, '#94703c', w * 0.45, points.map(([x, y]) => [x - w * 0.16, y - w * 0.14] as const)); stroke(c, '#d0ac68', w * 0.12, points.map(([x, y]) => [x - w * 0.26, y - w * 0.22] as const)); };
  limb(58, [[430, 440], [350, 420], [290, 440]]); limb(48, [[290, 446], [306, 520], [286, 590]]);
  limb(98, [[430, 420], [446, 330], [400, 240]]); limb(62, [[440, 446], [340, 440], [258, 420]]); limb(50, [[258, 426], [270, 510], [246, 588]]);
  limb(42, [[420, 250], [400, 340], [310, 400]]); limb(38, [[390, 250], [290, 330], [270, 396]]); limb(32, [[270, 396], [286, 310], [310, 238]]);
  oval(c, 330, 190, 53, 60, round(c, 316, 166, 70, '#b88c4c', '#3c2a18'), -0.45); blob(c, '#3c2c18', [[300, 140], [340, 116], [390, 146], [392, 200], [364, 170]]);
  stroke(c, '#20140c', 5, [[288, 194], [300, 202], [314, 196]]); stroke(c, '#20140c', 5, [[290, 228], [302, 226], [312, 230]]); blob(c, '#a47c40', [[276, 196], [262, 216], [284, 218]]);
}
/** La ola, de tomate, con cuencos por barcas. */
function soup(c: Pen) {
  c.fillStyle = wash(c, 0, 0, 0, 420, '#d8c49c', '#ecdcb4', '#c8b48c'); c.fillRect(0, 0, W, H);
  blob(c, '#8c5c34', [[350, 430], [440, 340], [470, 318], [500, 340], [600, 430]]); blob(c, '#f0e4c8', [[440, 346], [470, 314], [502, 346], [484, 356], [470, 346], [456, 358]]);
  blob(c, wash(c, 0, 380, 0, 600, '#c8501c', '#8c2814'), [[-60, 660], [-60, 470], [180, 500], [360, 430], [560, 470], [W + 60, 410], [W + 60, 660]]);
  blob(c, wash(c, 60, 60, 360, 520, '#d8642c', '#b03818', '#781c10'), [[-80, 650], [-80, 190], [40, 70], [190, 30], [340, 70], [420, 170], [410, 230], [350, 180], [270, 170], [210, 240], [220, 370], [330, 490], [420, 650]]);
  for (let i = 0; i < 7; i++) stroke(c, i % 2 ? '#ec9c4c' : '#8c2414', 9, [[-20 + i * 26, 560], [-10 + i * 24, 330], [50 + i * 22, 180 - i * 6], [180 + i * 20, 90 + i * 9], [300 + i * 9, 110 + i * 10]]);
  // Espuma en garras.
  for (let i = 0; i < 40; i++) { const t = i / 39; const [x, y] = [40 + t * 380, 74 - Math.sin(t * 2.6) * 52 + t * t * 160]; for (let k = 0; k < 3; k++) oval(c, x + noise(i, k, 3) * 34 - 8, y + k * 13 + noise(i, k, 5) * 13 - 9, 12 - k * 2, 10 - k * 2, ['#f8ecd0', '#f0d8ac', '#e4bc84'][k]!); if (i % 3 === 0 && t > 0.3) stroke(c, '#f8ecd0', 7, [[x, y + 14], [x + 11, y + 36], [x + 2, y + 52]]); }
  for (const [x, y, turn] of [[470, 480, 0.12], [640, 440, -0.1]] as const) { c.save(); c.translate(x, y); c.rotate(turn); blob(c, '#e4dcc8', [[-72, -8], [72, -8], [50, 34], [-50, 34]]); stroke(c, '#34547c', 6, [[-60, 6], [0, 13], [60, 6]]); oval(c, 0, -8, 66, 11, '#d8742c'); for (const k of [-24, 10]) stroke(c, '#f0d890', 7, [[k, -8], [k + 14, -26], [k + 26, -7]]); c.restore(); }
  blob(c, wash(c, 0, 500, 0, 600, '#dc7430', '#94301a'), [[260, 660], [360, 560], [500, 580], [640, 530], [W + 60, 560], [W + 60, 660]]); stroke(c, '#f4dcb0', 9, [[330, 580], [420, 566], [520, 586], [640, 542], [768, 562]]);
}
const curl: Flow = (x, y) => (x < 420 && y < 520 ? Math.atan2(y - 240, x - 260) + 1.57 : Math.sin(x / 70) * 0.35);
const WORKS: readonly (readonly [(c: Pen) => void, Flow, number, number])[] = [[frog, drift, 8, 4], [cricket, (x, y) => Math.sin(x / 90) * 0.4 + (y > 330 ? 0.5 : 0), 12, 6], [flowers, drift, 11, 6], [cheeses, spin, 13, 7], [thinker, (x, y) => noise(x / 100, y / 100, 3) * 4, 11, 5], [soup, curl, 10, 5]];
const weave = () => surface('museo-lienzo', { size: 256, depth: 2, height: (u, v) => noise(u * 40, v * 120, 3, 40) * 0.6 + (Math.sin(u * 804) + Math.sin(v * 804)) * 0.1 });

/** El lienzo de una obra, algo iluminado por su aplique. */
export function canvas(art: number) {
  const [sketch, flow, coarse, fine] = WORKS[art]!;
  const map = print(`museo-obra-${art}`, W, H, (ctx) => brushed(ctx, sketch, flow, coarse, fine));
  return new MeshPhysicalMaterial({ map, normalMap: weave().normalMap, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.3, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.55, vertexColors: true });
}
