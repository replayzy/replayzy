/** Instrumentos: muestras de VSCO 2 Community Edition (dominio público, CC0) y cuerda pulsada calculada. */
import fs from 'node:fs';
import path from 'node:path';

export const RATE = 44100;
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function readWav(file) {
  const b = fs.readFileSync(file);
  let [i, channels, bits] = [12, 2, 16];
  while (i < b.length - 8) {
    const id = b.toString('latin1', i, i + 4);
    const size = b.readUInt32LE(i + 4);
    if (id === 'fmt ') [channels, bits] = [b.readUInt16LE(i + 10), b.readUInt16LE(i + 22)];
    if (id === 'data') {
      const bytes = bits / 8;
      const n = Math.floor(Math.min(size, b.length - i - 8) / bytes / channels);
      const out = Array.from({ length: Math.min(2, channels) }, (_, c) => Float32Array.from({ length: n }, (_, k) => {
        const at = i + 8 + (k * channels + c) * bytes;
        return bits === 16 ? b.readInt16LE(at) / 32768 : b.readIntLE(at, 3) / 8388608;
      }));
      return out.length === 1 ? [out[0], out[0]] : out;
    }
    i += 8 + size + (size & 1);
  }
  throw new Error(`Sin datos: ${file}`);
}
export function writeWav(file, [left, right]) {
  const n = left.length;
  const b = Buffer.alloc(44 + n * 6);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 6, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 6, 28);
  b.writeUInt16LE(6, 32); b.writeUInt16LE(24, 34); b.write('data', 36); b.writeUInt32LE(n * 6, 40);
  const whole = (x) => Math.max(-8388608, Math.min(8388607, Math.round(x * 8388607)));
  for (let i = 0; i < n; i++) { b.writeIntLE(whole(left[i]), 44 + i * 6, 3); b.writeIntLE(whole(right[i]), 47 + i * 6, 3); }
  fs.writeFileSync(file, b);
}

/** Cuánto se desvía la muestra de su nota, en semitonos (YIN alrededor de la nota escrita). */
export function detune(mono, start, midi) {
  const size = Math.min(4096, Math.floor((mono.length - start) / 2) - 1);
  if (size < 900) return 0;
  const [from, to] = [Math.floor(RATE / (440 * 2 ** ((midi + 0.8 - 69) / 12))), Math.min(size, Math.ceil(RATE / (440 * 2 ** ((midi - 0.8 - 69) / 12))))];
  const d = new Float64Array(to + 2);
  for (let t = from - 1; t <= to + 1; t++) for (let i = 0; i < size; i += 2) d[t] += (mono[start + i] - mono[start + i + t]) ** 2;
  let best = from;
  for (let t = from; t <= to; t++) if (d[t] < d[best]) best = t;
  const [a, b, c] = [d[best - 1], d[best], d[best + 1]];
  const lag = best + (a - c) / (2 * (a - 2 * b + c) || 1);
  const off = 69 + 12 * Math.log2(RATE / lag / 440) - midi;
  return Math.abs(off) < 0.7 ? off : 0;
}

/** Carga una carpeta: nota, capa de fuerza, arranque y volumen de cada muestra. */
export function bank(folder, { only = /./, sustained = false } = {}) {
  return fs.readdirSync(folder).filter((file) => file.endsWith('.wav') && only.test(file)).sort().map((file) => {
    const wave = readWav(path.join(folder, file));
    const mono = wave[0].map((x, i) => (x + wave[1][i]) / 2);
    let peak = 0;
    for (const x of mono) peak = Math.max(peak, Math.abs(x));
    let hit = 0;
    while (Math.abs(mono[hit]) < peak * 0.12) hit++;
    let from = hit;
    while (from > 0 && hit - from < RATE * 0.025 && Math.abs(mono[from]) > peak * 0.008) from--;
    const span = Math.floor(RATE * 0.06);
    let loud = 0;
    for (let i = hit; i + span < mono.length && i < hit + RATE * 0.8; i += span >> 1) {
      let sum = 0;
      for (let k = 0; k < span; k++) sum += mono[i + k] ** 2;
      loud = Math.max(loud, Math.sqrt(sum / span));
    }
    const named = /_([A-G])(#|_s_)?(\d)(?=_|\.)/.exec(file);
    // La biblioteca llama C3 al do central.
    const midi = named ? SEMI[named[1]] + (named[2] ? 1 : 0) + 12 * (Number(named[3]) + 2) : 0;
    const tune = named ? midi + detune(mono, hit + Math.floor(RATE * (sustained ? 0.35 : 0.06)), midi) : 0;
    return { file, wave, from, hit, loud: loud || peak / 4 || 1, midi, tune, force: Number(/_v(\d)/.exec(file)?.[1] ?? 1) };
  });
}

/** Mesa: pistas estéreo con envío a la sala. */
export class Bus {
  constructor(length) { this.dry = [new Float32Array(length), new Float32Array(length)]; this.wet = [new Float32Array(length), new Float32Array(length)]; this.length = length; }
}
/** Toca una muestra con `rate` de velocidad. `loud`: volumen eficaz que se busca. */
export function strike(bus, sample, at, { rate = 1, loud = 0.1, length = 9, release = 0.12, pan = 0, room = 0.25, attack = 0, natural = 0 } = {}) {
  const [left, right] = sample.wave;
  const gain = loud / (sample.loud ** (1 - natural) * 0.1 ** natural);
  const lead = (sample.hit - sample.from) / rate;
  const start = Math.round(at * RATE - Math.min(lead, RATE * 0.02));
  const [gl, gr] = [gain * Math.cos((pan + 1) * Math.PI / 4) * 1.414, gain * Math.sin((pan + 1) * Math.PI / 4) * 1.414];
  const hold = length * RATE;
  const fade = release * RATE;
  const count = Math.min(bus.length - start, Math.floor((left.length - sample.from - 3) / rate), Math.ceil(hold + fade * 5));
  const wide = 0.75;
  for (let i = Math.max(0, -start); i < count; i++) {
    const x = sample.from + i * rate;
    const k = Math.floor(x);
    const f = x - k;
    const read = (a) => { const [p, q, r, s] = [a[k - 1] ?? 0, a[k], a[k + 1], a[k + 2]]; return q + 0.5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - s + f * (3 * (q - r) + s - p))); };
    let env = i > hold ? Math.exp(-(i - hold) / fade) : 1;
    if (attack && i < attack * RATE) env *= i / (attack * RATE);
    if (i < 40) env *= i / 40;
    if (count - i < 300) env *= (count - i) / 300;
    const [a, b] = [read(left), read(right)];
    const mid = (a + b) / 2;
    const l = (mid + (a - mid) * wide) * gl * env;
    const r = (mid + (b - mid) * wide) * gr * env;
    bus.dry[0][start + i] += l; bus.dry[1][start + i] += r;
    bus.wet[0][start + i] += l * room; bus.wet[1][start + i] += r * room;
  }
}

/** Azar repetible. */
export function dice(seed) { let s = seed; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }

/** Un instrumento afinado: elige la muestra más cercana, alterna tomas y sube de capa con la fuerza. */
export function player(samples, { loud, pan = 0, room = 0.25, release = 0.1, attack = 0, seed = 1, loose = 0.006 }) {
  const chance = dice(seed);
  const layers = [...new Set(samples.map((s) => s.force))].sort();
  let last = null;
  return (bus, at, midi, length, force = 0.8, extra = {}) => {
    const layer = layers[Math.min(layers.length - 1, Math.floor(force * layers.length))];
    const cost = (s) => Math.abs(s.midi - midi) * 3 + Math.abs(s.force - layer) * 4 + (s === last ? 2.5 : 0) + chance() * 0.5;
    const pick = samples.reduce((a, b) => (cost(b) < cost(a) ? b : a));
    last = pick;
    strike(bus, pick, at + (chance() - 0.5) * 2 * loose, { rate: 2 ** ((midi - pick.tune) / 12), loud: loud * (0.35 + force * 0.75) * (0.94 + chance() * 0.12), length, pan, room, release, attack, ...extra });
  };
}

/** Cuerda metálica pulsada con púa (Karplus-Strong con pastilla, cuerpo y saturación): bajo y guitarra. */
export function pluck(midi, seconds, { bright = 0.5, pick = 0.13, pickup = 0.2, damp = 0.996, drive = 1.5, seed = 1, mute = 0 }) {
  const chance = dice(seed);
  const n = Math.floor(seconds * RATE);
  const period = RATE / (440 * 2 ** ((midi - 69) / 12));
  const total = period - 1.5;
  const whole = Math.floor(total);
  const frac = total - whole;
  const line = new Float64Array(whole + 2);
  let smooth = 0;
  for (let i = 0; i < line.length; i++) { smooth += (chance() * 2 - 1 - smooth) * bright; line[i] = smooth; }
  const comb = Math.max(1, Math.floor(pick * line.length));
  const shaped = line.map((x, i) => x - line[(i - comb + line.length) % line.length]);
  line.set(shaped);
  const out = new Float32Array(n);
  let [at, before, body] = [0, 0, 0];
  const loss = damp ** (period / 200) * (1 - mute * 0.05);
  const tap = Math.max(1, Math.floor(pickup * whole));
  for (let i = 0; i < n; i++) {
    const a = line[at];
    const b = line[(at + 1) % line.length];
    const now = a + (b - a) * (1 - frac);
    line[at] = 0;
    const next = loss * 0.5 * (now + before);
    before = now;
    line[at] = next;
    const heard = next - line[(at + line.length - tap) % line.length] * 0.7;
    at = (at + 1) % line.length;
    body += (heard - body) * 0.45;
    out[i] = Math.tanh(body * drive);
  }
  let loud = 1e-6;
  for (let i = 0; i < Math.min(n, RATE * 0.2); i++) loud += out[i] ** 2;
  return { wave: [out, out], from: 1, hit: 1, loud: Math.sqrt(loud / Math.min(n, RATE * 0.2)), midi, tune: midi };
}

/** Transformada rápida, para la sala y para medir. */
export function fft(re, im, back = false) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let size = 2; size <= n; size <<= 1) {
    const angle = (2 * Math.PI / size) * (back ? 1 : -1);
    const half = size >> 1;
    const cos = Float64Array.from({ length: half }, (_, k) => Math.cos(angle * k));
    const sin = Float64Array.from({ length: half }, (_, k) => Math.sin(angle * k));
    for (let i = 0; i < n; i += size) for (let k = 0; k < half; k++) {
      const [a, b] = [i + k, i + k + half];
      const [x, y] = [re[b] * cos[k] - im[b] * sin[k], re[b] * sin[k] + im[b] * cos[k]];
      re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
    }
  }
  if (back) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
/** Sala de grabación: primeras reflexiones y cola que se apaga antes en los agudos. */
export function hall(channel, seconds, seed) {
  const chance = dice(seed);
  const n = Math.floor(seconds * 1.6 * RATE);
  const tail = new Float32Array(n);
  let [low, high] = [0, 0];
  for (let i = Math.floor(0.018 * RATE); i < n; i++) {
    const t = i / RATE;
    const x = chance() * 2 - 1;
    const cut = Math.max(0.06, 0.6 * Math.exp(-t * 2.4));
    low += (x - low) * cut;
    high += (low - high) * 0.02;
    tail[i] = (low - high) / Math.sqrt(cut) * 10 ** (-3 * t / seconds) * Math.min(1, (t - 0.018) / 0.03);
  }
  for (let k = 0; k < 14; k++) tail[Math.floor((0.007 + chance() * 0.06) * RATE)] += (chance() > 0.5 ? 1 : -1) * (1.6 - k * 0.09);
  let power = 0;
  for (const x of tail) power += x * x;
  const scale = 1 / Math.sqrt(power);
  let size = 1;
  while (size < channel.length + n) size <<= 1;
  const [re, im, hr, hi] = [0, 0, 0, 0].map(() => new Float64Array(size));
  re.set(channel);
  for (let i = 0; i < n; i++) hr[i] = tail[i] * scale;
  fft(re, im); fft(hr, hi);
  for (let i = 0; i < size; i++) [re[i], im[i]] = [re[i] * hr[i] - im[i] * hi[i], re[i] * hi[i] + im[i] * hr[i]];
  fft(re, im, true);
  return Float32Array.from(re.subarray(0, channel.length));
}
