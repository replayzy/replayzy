import { CatmullRomCurve3, LatheGeometry, MeshPhysicalMaterial, MeshStandardMaterial, Vector2, Vector3 } from 'three';
import type { Object3D } from 'three';
import { blendTone, piece, print, Prop, tone, turned } from '@/game-kit/studio';
import type { Piece, Tone } from '@/game-kit/studio';

type Pen = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const [WIDE, HIGH, TALL] = [1024, 640, 1.08];
/** Pañuelo, vestido y flor de cada muñeca, de la más pequeña a la más grande. */
export const DOLLS = [
  ['#c4943c', '#a03426', '#e4d4b0'], ['#2c6656', '#c4943c', '#a03426'], ['#a03426', '#285474', '#d8a848'],
  ['#583450', '#b4642c', '#e4d4b0'], ['#285474', '#902c40', '#d8a848'], ['#a0344c', '#2c6656', '#e4d4b0'],
  ['#b4642c', '#40304c', '#a4bca4'], ['#243664', '#a03426', '#d8a848'], ['#1c5648', '#a0344c', '#e4d4b0'],
  ['#d8ccb0', '#841e2c', '#243664'], ['#c4943c', '#243664', '#e4d4b0'], ['#24242a', '#c4943c', '#a03426'],
] as const;

interface Coat { scarf: string; dress: string; bloom: string; apron: string; line: string; leaf: string; flesh: string; hair: string }
interface Finish { rough: number; metal?: number; coat?: number; paint: (coat: Coat, level: number) => Partial<Coat> }
const css = (c: Tone) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`;
const mix = (a: string, b: string, t: number) => css(blendTone(tone(a), tone(b), t));
/** Cada colección es una escuela de pintura distinta sobre la misma madera. */
const SCHOOLS: Record<string, Finish> = {
  clasica: { rough: 0.34, paint: () => ({}) },
  // Pirograbado: la madera se ve debajo.
  gatas: { rough: 0.72, coat: 0.15, paint: ({ scarf, dress, bloom }) => ({ scarf: mix('#b48450', scarf, 0.34), dress: mix('#c49c68', dress, 0.34), bloom: mix('#dcc094', bloom, 0.4), apron: '#d0a870', line: '#40240f', leaf: '#6c4c28', flesh: '#dcb482' }) },
  // Porcelana de Gzhel: blanco y azul cobalto.
  pinguinas: { rough: 0.18, paint: (_, level) => { const ink = mix('#6c90b8', '#142450', level / 12); return { scarf: level % 2 ? ink : '#dcdcd6', dress: level % 2 ? '#dcdcd6' : ink, bloom: level % 2 ? '#3c6494' : '#c8d4e0', apron: '#e8e6de', line: '#1c3464', leaf: '#5078a4', flesh: '#ecdccc', hair: '#2c3c60' }; } },
  conejas: { rough: 0.55, coat: 0.3, paint: ({ scarf, dress, bloom }) => ({ scarf: mix(scarf, '#d8ccb8', 0.5), dress: mix(dress, '#d8ccb8', 0.42), bloom: mix(bloom, '#f0e8dc', 0.4), line: '#7c6c5c', leaf: '#8c9c78' }) },
  // Jojlomá: negro, rojo y oro.
  setas: { rough: 0.24, paint: (_, level) => { const [a, b] = level % 2 ? ['#961a14', '#16100e'] : ['#16100e', '#961a14']; return { scarf: mix(a, '#b8862c', (level % 4) * 0.09), dress: b, bloom: level % 2 ? '#c4231a' : '#d8a440', apron: '#c8983c', line: '#d0a040', leaf: '#c8983c' }; } },
  robots: { rough: 0.4, metal: 0.92, coat: 0, paint: (_, level) => { const k = 0.2 + ((level * 5) % 12) / 20; return { scarf: mix('#5c6064', '#c8ccd0', k), dress: mix('#c0c0bc', '#54585c', k), bloom: '#e0e0dc', apron: '#c4c4c0', line: '#24282c', leaf: '#84888c', flesh: '#d4d0c8', hair: '#484c50' }; } },
  brujas: { rough: 0.3, paint: ({ scarf, dress }) => ({ scarf: mix(scarf, '#101828', 0.62), dress: mix(dress, '#101828', 0.62), bloom: '#c4ccd4', apron: '#26304a', line: '#b0bac4', leaf: '#74889c', hair: '#20222c' }) },
  zarinas: { rough: 0.3, metal: 0.62, coat: 0.6, paint: ({ scarf, dress }) => ({ scarf: mix(scarf, '#d8a848', 0.45), dress: mix(dress, '#c09038', 0.3), bloom: '#f0dca0', apron: '#e0c480', line: '#f0cc70', leaf: '#d0a850', flesh: '#f0d4b4' }) },
};

/** Dibuja en metros alrededor de la muñeca: `a` es el ángulo desde el frente, `y` la altura y `r` el radio ahí. */
function at(ctx: Pen, a: number, y: number, r: number, draw: () => void, turn = 0) {
  ctx.save();
  ctx.translate(WIDE * (0.5 + a / TAU), HIGH * (1 - y / TALL));
  ctx.scale(WIDE / (TAU * r), -HIGH / TALL);
  ctx.rotate(turn);
  draw();
  ctx.restore();
}
const oval = (ctx: Pen, x: number, y: number, w: number, h: number, color: string | null, turn = 0, line?: string, thick = 0.006) => {
  ctx.beginPath();
  ctx.ellipse(x, y, w, h, turn, 0, TAU);
  if (color) { ctx.fillStyle = color; ctx.fill(); }
  if (line) { ctx.strokeStyle = line; ctx.lineWidth = thick; ctx.stroke(); }
};
const curve = (ctx: Pen, color: string, thick: number, x0: number, y0: number, mx: number, my: number, x1: number, y1: number) => {
  ctx.strokeStyle = color; ctx.lineWidth = thick; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx, my, x1, y1); ctx.stroke();
};
/** Rosa de pincel cargado: pétalos con un golpe claro en el borde. */
function rose(ctx: Pen, size: number, color: string, line: string) {
  const [pale, deep] = [mix(color, '#fff8ec', 0.45), mix(color, '#1c0c08', 0.4)];
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; const [x, y] = [Math.cos(a) * size * 0.58, Math.sin(a) * size * 0.58]; oval(ctx, x, y, size * 0.5, size * 0.42, i % 2 ? color : mix(color, '#1c0c08', 0.12), a); ctx.strokeStyle = pale; ctx.lineWidth = size * 0.11; ctx.lineCap = 'round'; ctx.beginPath(); ctx.ellipse(x, y, size * 0.4, size * 0.32, a, -1, 0.9); ctx.stroke(); }
  oval(ctx, 0, 0, size * 0.34, size * 0.34, deep);
  for (let i = 0; i < 7; i++) oval(ctx, Math.cos(i * 0.9) * size * 0.2, Math.sin(i * 0.9) * size * 0.2, size * 0.055, size * 0.055, line);
}
function leaf(ctx: Pen, x: number, y: number, size: number, turn: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(size * 0.5, size * 0.42, size, 0);
  ctx.quadraticCurveTo(size * 0.5, -size * 0.36, 0, 0);
  ctx.fill();
  curve(ctx, mix(color, '#fff4d8', 0.4), size * 0.05, size * 0.1, 0, size * 0.5, size * 0.06, size * 0.88, 0);
  ctx.restore();
}

function paint(ctx: Pen, coat: Coat, level: number) {
  const { scarf, dress, bloom, apron, line, leaf: green, flesh, hair } = coat;
  const row = (y: number) => HIGH * (1 - y / TALL);
  const strip = (y0: number, y1: number, color: string) => { ctx.fillStyle = color; ctx.fillRect(0, row(y1), WIDE, row(y0) - row(y1)); };
  strip(0, 0.5, dress);
  strip(0.49, TALL, scarf);
  // Delantal
  at(ctx, 0, 0.24, 0.365, () => { oval(ctx, 0, 0.02, 0.245, 0.31, apron, 0, line, 0.009); oval(ctx, 0, 0.02, 0.228, 0.292, null, 0, line, 0.003); });
  strip(0, 0.055, mix(scarf, '#140c08', 0.25));
  strip(0.058, 0.066, line);
  for (let i = 0; i < 44; i++) at(ctx, (i / 44) * TAU, 0.085, 0.3, () => oval(ctx, 0, 0, 0.007, 0.011, line));
  // Flores alrededor del vestido, con sus tallos
  const petals = level % 3;
  for (const k of [-1, 1]) for (let i = 0; i < 4; i++) at(ctx, k * (0.62 + i * 0.72), 0.29 + (i % 2) * 0.07 - 0.05, 0.365, () => {
    curve(ctx, green, 0.009, 0, -0.02, k * 0.06, -0.1, k * 0.01, -0.17);
    for (const [x, y, a] of [[0.05, -0.05, -0.4], [-0.05, -0.04, 3.5], [0.02, -0.12, -0.9], [-0.01, -0.13, 3.9]] as const) leaf(ctx, x, y, 0.075, a, green);
    rose(ctx, 0.056 + (i % 2) * 0.016, i % 2 === petals % 2 ? bloom : scarf === dress ? bloom : mix(bloom, scarf, 0.45), line);
  });
  // Rosas en el delantal y medallón con el número
  at(ctx, 0, 0.25, 0.37, () => {
    for (const k of [-1, 1]) {
      for (const [x, y, a, size] of [[0.12, -0.12, -1.2, 0.08], [0.15, -0.07, 0.3, 0.07], [0.1, 0.17, 0.6, 0.06], [0.05, -0.17, -0.5, 0.07]] as const) leaf(ctx, k * x, y, size, k > 0 ? a : Math.PI - a, green);
      ctx.save(); ctx.translate(k * 0.12, -0.14); rose(ctx, 0.044, scarf === apron ? bloom : scarf, line); ctx.restore();
    }
    oval(ctx, 0, 0.085, 0.158, 0.158, dress, 0, line, 0.012);
    oval(ctx, 0, 0.085, 0.136, 0.136, '#efe4c8', 0, mix(line, '#2c1c10', 0.4), 0.003);
    ctx.save();
    ctx.translate(0, 0.079);
    ctx.scale(0.001, -0.001);
    ctx.fillStyle = '#24140e';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = "600 236px 'Barlow Condensed', system-ui, sans-serif";
    ctx.fillText(String(level), 0, 0);
    ctx.restore();
  });
  // Mantón: pico por delante, fleco y nudo
  strip(0.49, 0.5, line);
  const shade = mix(scarf, '#140c08', 0.35);
  for (let i = 0; i < 72; i++) at(ctx, (i / 72) * TAU, 0.51, 0.33, () => curve(ctx, i % 2 ? line : shade, 0.005, 0, 0, 0.004, 0.018, 0, 0.034));
  for (let i = 0; i < 18; i++) { const a = ((i + 0.5) / 18) * TAU - Math.PI; if (Math.abs(a) > 0.4) at(ctx, a, 0.585, 0.29, () => { if (i % 2) rose(ctx, 0.026, bloom, line); else for (const t of [0.7, 2.4]) leaf(ctx, 0, -0.012, 0.045, t, green); }); }
  at(ctx, 0, 0.575, 0.28, () => {
    for (const k of [-1, 1]) {
      ctx.fillStyle = mix(scarf, '#fff4e0', 0.1);
      ctx.beginPath(); ctx.moveTo(0, 0.02); ctx.quadraticCurveTo(k * 0.07, 0.03, k * 0.14, -0.07); ctx.lineTo(k * 0.05, -0.075); ctx.quadraticCurveTo(k * 0.03, -0.02, 0, 0.02); ctx.fill();
      curve(ctx, shade, 0.004, k * 0.01, 0.012, k * 0.05, 0, k * 0.085, -0.07);
      curve(ctx, line, 0.005, k * 0.05, -0.073, k * 0.09, -0.074, k * 0.137, -0.069);
    }
    oval(ctx, 0, 0.018, 0.024, 0.02, shade);
  });
  // Pañuelo de la cabeza: orla y flores
  for (let i = 0; i < 9; i++) { const a = 0.95 + (i * (TAU - 1.9)) / 8; at(ctx, a > Math.PI ? a - TAU : a, 0.8 + (i % 2) * 0.05, 0.27, () => { for (const t of [0.4, 2.7]) leaf(ctx, 0, 0, 0.07, t, green); rose(ctx, 0.034, bloom, line); }); }
  at(ctx, 0, 0.785, 0.275, () => {
    oval(ctx, 0, 0, 0.188, 0.192, line);
    oval(ctx, 0, 0, 0.178, 0.182, shade);
    oval(ctx, 0, 0, 0.166, 0.17, flesh);
    // Pelo con raya en medio
    ctx.save();
    ctx.beginPath(); ctx.ellipse(0, 0, 0.166, 0.17, 0, 0, TAU); ctx.clip();
    for (const k of [-1, 1]) {
      ctx.fillStyle = hair;
      ctx.beginPath(); ctx.moveTo(0, 0.13); ctx.quadraticCurveTo(k * 0.09, 0.1, k * 0.125, 0); ctx.quadraticCurveTo(k * 0.135, -0.04, k * 0.128, -0.07); ctx.lineTo(k * 0.2, -0.05); ctx.lineTo(k * 0.2, 0.2); ctx.lineTo(0, 0.2); ctx.fill();
      for (let i = 0; i < 6; i++) curve(ctx, mix(hair, '#e8c890', 0.28), 0.0025, 0, 0.138 + i * 0.006, k * (0.1 + i * 0.008), 0.11 + i * 0.005, k * (0.133 + i * 0.006), -0.02 + i * 0.004);
    }
    for (const k of [-1, 1]) { const blush = ctx.createRadialGradient(k * 0.082, -0.045, 0, k * 0.082, -0.045, 0.045); blush.addColorStop(0, 'rgb(190 70 50 / .5)'); blush.addColorStop(1, 'rgb(190 70 50 / 0)'); ctx.fillStyle = blush; ctx.fillRect(-0.2, -0.2, 0.4, 0.4); }
    ctx.restore();
    const ink = '#24160f';
    for (const k of [-1, 1]) {
      // Ojo almendrado, párpado y ceja de un solo trazo
      ctx.fillStyle = '#f4ecdc';
      ctx.beginPath(); ctx.moveTo(k * 0.03, 0.006); ctx.quadraticCurveTo(k * 0.058, 0.036, k * 0.092, 0.01); ctx.quadraticCurveTo(k * 0.06, -0.012, k * 0.03, 0.006); ctx.fill();
      oval(ctx, k * 0.06, 0.012, 0.0125, 0.0145, mix(dress, '#2c2018', 0.45));
      oval(ctx, k * 0.06, 0.012, 0.006, 0.0075, ink);
      oval(ctx, k * 0.06 + 0.004, 0.018, 0.003, 0.003, '#ffffff');
      curve(ctx, ink, 0.0055, k * 0.028, 0.006, k * 0.058, 0.04, k * 0.1, 0.012);
      curve(ctx, 'rgb(36 22 15 / .5)', 0.0025, k * 0.034, 0.002, k * 0.06, -0.014, k * 0.09, 0.008);
      curve(ctx, mix(hair, ink, 0.4), 0.0055, k * 0.024, 0.048, k * 0.06, 0.07, k * 0.106, 0.042);
      curve(ctx, 'rgb(120 60 40 / .7)', 0.0025, k * 0.006, -0.028, k * 0.012, -0.034, k * 0.013, -0.026);
    }
    curve(ctx, 'rgb(120 60 40 / .45)', 0.0025, 0.007, 0.03, 0.002, 0, 0.008, -0.022);
    ctx.fillStyle = '#9c2a20';
    ctx.beginPath(); ctx.moveTo(-0.028, -0.06); ctx.quadraticCurveTo(-0.012, -0.05, 0, -0.056); ctx.quadraticCurveTo(0.012, -0.05, 0.028, -0.06); ctx.quadraticCurveTo(0, -0.086, -0.028, -0.06); ctx.fill();
    curve(ctx, '#5c1610', 0.0028, -0.027, -0.06, 0, -0.067, 0.027, -0.06);
  });
  // Vetas y pinceladas que asoman bajo el barniz
  for (let i = 0; i < 130; i++) { ctx.strokeStyle = i % 2 ? 'rgb(255 240 210 / .05)' : 'rgb(30 14 6 / .06)'; ctx.lineWidth = 1 + (i % 3); const y = (i * 97.3) % HIGH; ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(WIDE * 0.3, y + 3, WIDE * 0.6, y - 4, WIDE, y); ctx.stroke(); }
}

const SHAPE = new CatmullRomCurve3(([[0.245, 0], [0.272, 0.02], [0.29, 0.07], [0.345, 0.19], [0.373, 0.31], [0.36, 0.42], [0.328, 0.5], [0.285, 0.575], [0.26, 0.64], [0.266, 0.72], [0.28, 0.81], [0.262, 0.91], [0.2, 0.995], [0.1, 1.048], [0, 1.062]] as const).map(([r, y]) => new Vector3(r, y, 0))).getPoints(110);
const JOIN = 0.49;
/** Perfil torneado: la pintura se reparte por altura, para que ojos y flores no se deformen. */
function shell(low: number, high: number): Piece {
  const points = SHAPE.filter(({ y }) => y >= low && y <= high).map(({ x, y }) => new Vector2(Math.max(0, x), y));
  const geometry = new LatheGeometry(points, 56);
  const [spots, uv] = [geometry.getAttribute('position'), geometry.getAttribute('uv')];
  for (let i = 0; i < uv.count; i++) uv.setY(i, spots.getY(i) / TALL);
  return piece(geometry, { turn: [0, Math.PI, 0] }, true);
}
const HOLLOW = '#c89c68';
/** Las doce muñecas de una colección, cada una en dos mitades. */
export class Dolls {
  private readonly lower: Prop[];
  private readonly upper: Prop[];
  constructor(parent: Object3D, skin: string, max: number) {
    const { rough, metal = 0, coat = 1, paint: school } = SCHOOLS[skin] ?? SCHOOLS.clasica!;
    const name = skin in SCHOOLS ? skin : 'clasica';
    const wood = () => new MeshStandardMaterial({ color: HOLLOW, roughness: 0.8, vertexColors: true });
    const halves = DOLLS.map(([scarf, dress, bloom], i) => {
      const plain: Coat = { scarf, dress, bloom, apron: '#e0d0ac', line: '#d4a850', leaf: '#4c7448', flesh: '#e8c8a0', hair: i % 3 === 1 ? '#a87038' : i % 3 ? '#201410' : '#5c3820' };
      const map = print(`matrioska-${name}-${i + 1}`, WIDE, HIGH, (ctx) => paint(ctx, { ...plain, ...school(plain, i + 1) }, i + 1), "600 236px 'Barlow Condensed'");
      const lacquer = () => new MeshPhysicalMaterial({ map, roughness: rough, metalness: metal, clearcoat: coat, clearcoatRoughness: 0.08, vertexColors: true });
      return [
        new Prop(parent, [{ pieces: [shell(0, JOIN)], material: lacquer() }, { pieces: [turned([[0, 0.09], [0.2, 0.1], [0.3, 0.26], [0.31, 0.4], [0.297, 0.53], [0.316, 0.53], [0.318, 0.47]], {}, 40), turned([[0.248, 0.002], [0, 0.002]], {}, 40)], material: wood() }], max),
        new Prop(parent, [{ pieces: [shell(JOIN, TALL)], material: lacquer() }, { pieces: [turned([[0.332, 0.492], [0.316, 0.492], [0.25, 0.66], [0.245, 0.85], [0, 0.98]], {}, 40)], material: wood() }], max),
      ] as const;
    });
    this.lower = halves.map(([half]) => half);
    this.upper = halves.map(([, half]) => half);
  }
  begin() { for (const half of [...this.lower, ...this.upper]) half.begin(); }
  flush() { for (const half of [...this.lower, ...this.upper]) half.flush(); }
  /** `open`: 0 cerrada, 1 abierta del todo. */
  put(level: number, x: number, y: number, z: number, s: number, { ry = 0, rx = -0.24, rz = 0, open = 0, sy = 1 } = {}) {
    const i = Math.min(level, DOLLS.length) - 1;
    this.lower[i]!.put(x, y, z, { s, sy, rx, ry, rz });
    this.upper[i]!.put(x, y + open * 0.75 * s, z - open * 0.12, { s, sy, rx: rx - open * 0.35, ry: ry + open * 1.6, rz: rz + open * 0.2 });
  }
}
/** Muñeca sin pintar, recién torneada. */
export const blank = (): Piece[] => [shell(0, TALL)];
