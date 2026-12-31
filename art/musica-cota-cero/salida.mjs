/** De las pistas a los archivos del juego (AAC, con `afconvert` de macOS) y a una versión para escuchar. */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { RATE, readWav, writeWav } from './orquesta.mjs';

const [, , OUT, GAME, LISTEN] = process.argv;
const encode = (from, to, rate) => execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', String(rate), '-q', '127', '-s', '2', from, to]);
const stems = Object.fromEntries(['vuelo', 'combate'].map((name) => [name, readWav(path.join(OUT, `${name}.wav`))]));
const loop = stems.vuelo[0].length;
// Se guarda un poco más de vuelta por delante y por detrás: el AAC añade silencio al principio y así no llega al corte.
const PAD = Math.round(0.15 * RATE);
for (const [name, wave] of Object.entries(stems)) {
  const long = wave.map((side) => Float32Array.from({ length: loop + PAD * 2 }, (_, i) => side[(i - PAD + loop) % loop]));
  writeWav(path.join(OUT, `${name}-bucle.wav`), long);
  encode(path.join(OUT, `${name}-bucle.wav`), path.join(GAME, `${name}.m4a`), 112000);
}
// Para escuchar: empieza en vuelo, entra el combate y acaba en el golpe final.
const bar = loop / 48;
const ramp = (i) => Math.min(1, Math.max(0, (i - bar * 3.5) / (bar * 0.5)));
const end = Math.round(bar * 47 + bar * 0.72);
const total = end + RATE * 2;
const mix = [0, 1].map((k) => Float32Array.from({ length: total }, (_, i) => {
  const fade = i > end ? Math.exp(-(i - end) / (RATE * 0.35)) : 1;
  return i < loop ? (stems.vuelo[k][i] + stems.combate[k][i] * ramp(i)) * fade * 1.12 : 0;
}));
// Limitador con anticipación, a -1 dB.
const ahead = 220;
let [gain, held] = [1, 1];
const [left, right] = mix.map((side) => new Float32Array(side.length));
const peaks = Float32Array.from({ length: total }, (_, i) => Math.max(Math.abs(mix[0][i]), Math.abs(mix[1][i])));
for (let i = 0; i < total; i++) {
  let top = 0;
  for (let k = i; k < Math.min(total, i + ahead); k += 1) if (peaks[k] > top) top = peaks[k];
  held = Math.min(1, 0.87 / (top || 1));
  gain += (held - gain) * (held < gain ? 0.03 : 0.00008);
  left[i] = Math.max(-0.88, Math.min(0.88, mix[0][i] * gain)); right[i] = Math.max(-0.88, Math.min(0.88, mix[1][i] * gain));
}
writeWav(path.join(OUT, 'escuchar.wav'), [left, right]);
encode(path.join(OUT, 'escuchar.wav'), LISTEN, 224000);
console.log(`Vuelta: ${(loop / RATE).toFixed(4)} s`);
