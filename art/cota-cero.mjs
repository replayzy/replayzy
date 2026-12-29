/**
 * Letras del título de Cota Cero: `logo.svg` y `logo.en.svg`.
 *
 *     node art/cota-cero.mjs
 *
 * Letra propia, de plantilla de fuselaje: piezas rectas con las esquinas cortadas y los puentes del estarcido,
 * sobre la escala de un altímetro.
 */
import { writeFileSync } from 'node:fs';

const W = 354;
const r = (v) => Math.round(v * 10) / 10;

/** Piezas de cada letra en una caja de `w` por `h`. `s`: grosor; `c`: esquina cortada; `g`: puente. */
const LETTERS = {
  C: ({ w, h, s, t, c, k, g }) => [
    [[0, h / 2 - g / 2], [0, c], [c, 0], [w - c, 0], [w, c], [w, h * 0.35], [w - s, h * 0.35], [w - s, t + k], [w - s - k, t], [s + k, t], [s, t + k], [s, h / 2 - g / 2]],
    [[0, h / 2 + g / 2], [0, h - c], [c, h], [w - c, h], [w, h - c], [w, h * 0.65], [w - s, h * 0.65], [w - s, h - t - k], [w - s - k, h - t], [s + k, h - t], [s, h - t - k], [s, h / 2 + g / 2]],
  ],
  O: ({ w, h, s, t, c, k, g }) => [
    [[w / 2 - g / 2, 0], [c, 0], [0, c], [0, h - c], [c, h], [w / 2 - g / 2, h], [w / 2 - g / 2, h - t], [s + k, h - t], [s, h - t - k], [s, t + k], [s + k, t], [w / 2 - g / 2, t]],
    [[w / 2 + g / 2, 0], [w - c, 0], [w, c], [w, h - c], [w - c, h], [w / 2 + g / 2, h], [w / 2 + g / 2, h - t], [w - s - k, h - t], [w - s, h - t - k], [w - s, t + k], [w - s - k, t], [w / 2 + g / 2, t]],
  ],
  T: ({ w, h, s, t, g }) => [[[0, 0], [w, 0], [w, t], [0, t]], [[(w - s) / 2, t + g], [(w + s) / 2, t + g], [(w + s) / 2, h], [(w - s) / 2, h]]],
  A: ({ w, h, s, t, c, k, g }) => [
    [[0, h], [0, c], [c, 0], [w - c, 0], [w, c], [w, h], [w - s, h], [w - s, t + k], [w - s - k, t], [s + k, t], [s, t + k], [s, h]],
    [[s + g, h * 0.54], [w - s - g, h * 0.54], [w - s - g, h * 0.54 + t * 0.9], [s + g, h * 0.54 + t * 0.9]],
  ],
  E: ({ w, h, s, t, g }) => [
    [[0, 0], [w, 0], [w, t], [s, t], [s, h - t], [w, h - t], [w, h], [0, h]],
    [[s + g, (h - t) / 2], [w * 0.9, (h - t) / 2], [w * 0.9, (h + t) / 2], [s + g, (h + t) / 2]],
  ],
  R: ({ w, h, s, t, c, k, g }) => {
    const m = h * 0.6;
    return [
      [[0, 0], [s, 0], [s, h], [0, h]],
      [[s + g, 0], [w - c, 0], [w, c], [w, m - c], [w - c, m], [s + g, m], [s + g, m - t], [w - s - k, m - t], [w - s, m - t - k], [w - s, t + k], [w - s - k, t], [s + g, t]],
      [[w - s * 1.45, m + g], [w - s * 0.42, m + g], [w, h], [w - s * 1.08, h]],
    ];
  },
  Z: ({ w, h, s, t, g }) => [
    [[0, 0], [w, 0], [w, t], [0, t]],
    [[w - s * 1.15, t + g], [w, t + g], [s * 1.15, h - t - g], [0, h - t - g]],
    [[0, h - t], [w, h - t], [w, h], [0, h]],
  ],
  I: ({ w, h }) => [[[0, 0], [w, 0], [w, h], [0, h]]],
  L: ({ w, h, s, t }) => [[[0, 0], [s, 0], [s, h - t], [w, h - t], [w, h], [0, h]]],
  U: ({ w, h, s, t, c, k, g }) => [
    [[0, 0], [s, 0], [s, h - t - k], [s + k, h - t], [w / 2 - g / 2, h - t], [w / 2 - g / 2, h], [c, h], [0, h - c]],
    [[w, 0], [w - s, 0], [w - s, h - t - k], [w - s - k, h - t], [w / 2 + g / 2, h - t], [w / 2 + g / 2, h], [w - c, h], [w, h - c]],
  ],
  D: ({ w, h, s, t, c, k, g }) => [
    [[0, 0], [s, 0], [s, h], [0, h]],
    [[s + g, 0], [w - c, 0], [w, c], [w, h - c], [w - c, h], [s + g, h], [s + g, h - t], [w - s - k, h - t], [w - s, h - t - k], [w - s, t + k], [w - s - k, t], [s + g, t]],
  ],
};
/** Renglón que llena el ancho. */
function line(text, y, h, s) {
  const gap = s * 0.36;
  const thin = [...text].filter((char) => char === 'I').length;
  const w = (W - gap * (text.length - 1) - thin * s) / (text.length - thin);
  const box = { h, s, t: s * 0.86, c: s * 0.62, k: s * 0.22, g: Math.max(4.5, s * 0.2) };
  let x = 0;
  return [...text].map((char) => {
    const wide = char === 'I' ? s : w;
    const path = LETTERS[char]({ ...box, w: wide }).map((points) => `M${points.map(([px, py]) => `${r(x + px)} ${r(y + py)}`).join('L')}Z`).join('');
    x += wide + gap;
    return path;
  }).join('');
}
/** La escala: raya de suelo y marcas de altura. */
function scale(y) {
  let marks = `M0 ${y}H${W}V${y + 6}H0Z`;
  for (let i = 0; i <= 24; i++) marks += `M${r((i / 24) * (W - 3.5))} ${y + 11}h3.5v${i % 6 === 0 ? 16 : 8}h-3.5Z`;
  return marks;
}
for (const [file, rows] of [['logo.svg', [['COTA', 112, 27], ['CERO', 112, 27]]], ['logo.en.svg', [['ZERO', 122, 27], ['ALTITUDE', 74, 14.5]]]]) {
  let y = 0;
  const [bone, amber] = rows.map(([text, h, s]) => {
    const path = line(text, y, h, s);
    y += h + 13;
    return path;
  });
  const height = y + 27;
  writeFileSync(new URL(`../src/games/cota-cero/${file}`, import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -20 ${W + 40} ${height + 44}" width="${W + 40}" height="${height + 44}"><defs><filter id="s" x="-10%" y="-20%" width="120%" height="150%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#000" flood-opacity=".6"/><feDropShadow dx="0" dy="5" stdDeviation="9" flood-color="#000" flood-opacity=".5"/></filter></defs><g filter="url(#s)"><path d="${bone}" fill="#f4f1e8"/><path d="${amber}${scale(y)}" fill="#f2a33a"/></g></svg>\n`);
}
