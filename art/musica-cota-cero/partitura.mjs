/**
 * Música de Cota Cero: tema original de espías y acción, en mi menor a 148.
 *
 *     node art/musica-cota-cero/partitura.mjs <carpeta de VSCO 2> <carpeta de salida>
 *
 * Dos pistas que suenan a la vez y dan la vuelta sin corte: `vuelo` (siempre) y `combate` (entra con la pelea).
 */
import fs from 'node:fs';
import path from 'node:path';
import { Bus, RATE, bank, dice, hall, player, pluck, strike, writeWav } from './orquesta.mjs';

const [, , LIB, OUT] = process.argv;
const BPM = 148;
const STEP = 60 / BPM / 4;
const BARS = 48;
export const LOOP = Math.round(BARS * 16 * STEP * RATE);
const TAIL = 5 * RATE;
// Todo va 50 ms por detrás del corte: así el primer ataque no se queda cortado en la vuelta.
const LEAD = 0.05;
const at = (bar, step) => (bar * 16 + step) * STEP + LEAD;
const from = (folder, options) => bank(path.join(LIB, folder), options);

/* ---------- Instrumentos ---------- */
const stage = {};
const groups = ['bajo', 'guitarra', 'bongos', 'platillos', 'cuerda', 'pizzicato', 'sordina', 'flauta', 'bateria', 'timbales', 'arcos', 'trombones', 'trompas', 'trompetas', 'violines'];
for (const name of groups) stage[name] = new Bus(LOOP + TAIL);

const cello = from('Strings/Cello Section/spic');
const viola = from('Strings/Viola Section/spic');
const violin = from('Strings/Violin Section/Spic');
const bassBow = from('Strings/Solo Contrabass/Spic');
const bassPizz = from('Strings/Solo Contrabass/Pizz');
const boneShort = from('Brass/Tenor Trombone/stac');
const boneLong = from('Brass/Tenor Trombone/sus', { sustained: true });
const hornShort = from('Brass/F Horn/stac');
const hornLong = from('Brass/F Horn/sus', { sustained: true });
const trumpetShort = from('Brass/Trumpet/stac');
const trumpetLong = from('Brass/Trumpet/sus', { sustained: true });
const tubaShort = from('Brass/Tuba/stac');

const celli = player(cello, { loud: 0.085, pan: 0.3, room: 0.3, release: 0.07, seed: 11 });
const violas = player(viola, { loud: 0.06, pan: 0.1, room: 0.32, release: 0.07, seed: 12 });
const violins = player(violin, { loud: 0.055, pan: -0.35, room: 0.34, release: 0.07, seed: 13 });
const basses = player(bassBow, { loud: 0.09, pan: 0.2, room: 0.2, release: 0.08, seed: 14 });
const double = player(bassPizz, { loud: 0.085, pan: 0, room: 0.1, release: 0.12, seed: 15 });
const pizz = player(from('Strings/Cello Section/pizzT'), { loud: 0.075, pan: 0.35, room: 0.35, release: 0.3, seed: 16 });
const mute = player(from('Brass/Trumpet/harmonM-sus', { sustained: true }), { loud: 0.05, pan: -0.25, room: 0.5, release: 0.09, seed: 17 });
const flute = player(from('Woodwinds/Flute/expvib', { sustained: true }), { loud: 0.05, pan: -0.4, room: 0.55, release: 0.12, seed: 18 });
const fluteShort = player(from('Woodwinds/Flute/stac'), { loud: 0.05, pan: -0.4, room: 0.5, release: 0.08, seed: 19 });
const xylo = player(from('Percussion/Xylo'), { loud: 0.035, pan: -0.5, room: 0.4, release: 0.3, seed: 20 });
const swell = player(from('Strings/Violin Section/Trem', { sustained: true }), { loud: 0.05, pan: -0.3, room: 0.45, release: 0.2, attack: 0.06, seed: 21 });
const legato = player(from('Strings/Violin Section/susVib', { sustained: true }), { loud: 0.05, pan: -0.3, room: 0.45, release: 0.18, seed: 22 });

/** Sección de metal: ataque corto y, si la nota dura, la nota tenida debajo. Varias copias algo desplazadas suenan a varios músicos. */
function section(short, long, { loud, pan, room, players, seed }) {
  const chairs = Array.from({ length: players }, (_, i) => {
    const place = pan + (i - (players - 1) / 2) * 0.22;
    const each = loud / Math.sqrt(players);
    return [
      player(short, { loud: each, pan: place, room, release: 0.07, seed: seed + i * 7, loose: 0.009 }),
      player(long, { loud: each * 0.8, pan: place, room, release: 0.1, seed: seed + 3 + i * 7, loose: 0.012, attack: 0.02 }),
      (i - (players - 1) / 2) * 0.07,
    ];
  });
  return (bus, time, midi, length, force = 0.85) => {
    for (const [hit, hold, off] of chairs) {
      hit(bus, time, midi + off, length, force);
      if (length > 0.24) hold(bus, time + 0.012, midi + off, length - 0.03, force);
    }
  };
}
const bones = section(boneShort, boneLong, { loud: 0.13, pan: 0.35, room: 0.3, players: 3, seed: 31 });
const horns = section(hornShort, hornLong, { loud: 0.12, pan: -0.2, room: 0.45, players: 3, seed: 61 });
const trumpets = section(trumpetShort, trumpetLong, { loud: 0.11, pan: 0.05, room: 0.32, players: 3, seed: 91 });
const tuba = player(tubaShort, { loud: 0.1, pan: 0.15, room: 0.25, release: 0.09, seed: 41 });

/* Bajo eléctrico con púa y guitarra con trémolo. */
const strings = new Map();
let picks = 0;
function electric(kind, midi) {
  const take = picks++ % 3;
  const key = `${kind}${midi}/${take}`;
  if (!strings.has(key)) strings.set(key, kind === 'bajo'
    ? pluck(midi, 1.4, { bright: 0.55, pick: 0.11, pickup: 0.16, damp: 0.993, drive: 2.6, seed: midi * 9 + take })
    : pluck(midi, 2.4, { bright: 0.85, pick: 0.09, pickup: 0.12, damp: 0.9975, drive: 1.5, seed: midi * 5 + take }));
  return strings.get(key);
}
const chance = dice(5);
const bass = (time, midi, length, force = 0.8) => strike(stage.bajo, electric('bajo', midi), time + chance() * 0.004, { loud: 0.12 * (0.4 + force * 0.7), length, release: 0.03, room: 0.02 });
const guitar = (time, midi, length, force = 0.8) => strike(stage.guitarra, electric('guitarra', midi), time + chance() * 0.005, { loud: 0.075 * (0.4 + force * 0.7), length, release: 0.06, pan: -0.45, room: 0.6 });

/* Percusión. */
const drums = 'VSCO 1 Percussion/drums';
const pieces = (folder, only) => from(folder, { only });
const kit = {
  bombo: pieces(`${drums}/other/ethnic/giant/mallet`, /_f_|_mf_/), gran: pieces('Percussion', /BDrumNewhit_v[57]/),
  caja: pieces('Percussion', /Snare2-HitSN_v[79]/), toque: pieces('Percussion', /Snare2-HitSN_v[35]/), tom: pieces(`${drums}/tenor/tenor_lower`, /tenor_ff/),
  bongoAlto: pieces(`${drums}/other/Bongos`, /High/), bongoBajo: pieces(`${drums}/other/Bongos`, /Low/),
  quinto: pieces('Percussion', /Quinto-HitN_v[23]/), conga: pieces('Percussion', /Conga-HitN_v[23]/), tumba: pieces('Percussion', /Tumba-HitN_v[23]/),
  shaker: pieces("VSCO 1 Percussion/varWood/Camo's Shaker", /./), pandereta: pieces('Percussion', /Tamb1-Hit_v2/),
  ride: pieces('Percussion', /susCymb1-hitstick_f_/), crash: pieces('Percussion', /cymbal-crash1_ff/), crece: pieces('Percussion', /susCymb1-cresc-Short/),
  claves: pieces('Percussion', /Claves1_Hit_v2/),
};
const beat = dice(77);
function hit(bus, name, time, loud, options = {}) {
  const takes = kit[name];
  strike(stage[bus], takes[Math.floor(beat() * takes.length)], Math.max(0.0, time + (beat() - 0.5) * 0.007), { loud: loud * (0.9 + beat() * 0.2), rate: (options.rate ?? 1) * (0.99 + beat() * 0.02), length: 6, room: 0.2, ...options, ...(options.rate ? { rate: options.rate * (0.99 + beat() * 0.02) } : {}) });
}
const TIMPANI = { 1: 41.4, 2: 46.7, 3: 49.7, 4: 52.7, 5: 54.8 };
const skins = bank(path.join(LIB, 'Percussion/Timpani'), { only: /_v4_|Timpani1_Hit_v3/ }).map((s) => { const midi = TIMPANI[/Timpani(\d)/.exec(s.file)[1]]; return { ...s, midi, tune: midi }; });
const timpani = player(skins, { loud: 0.12, pan: -0.1, room: 0.35, release: 0.35, seed: 51 });
const boom = (bar, step, midi, force = 0.9, length = 1.2) => timpani(stage.timbales, at(bar, step), midi, length, force);

/* ---------- Armonía ---------- */
// Grado de cada compás: desplazamiento en semitonos desde mi, y las tres voces de los metales.
const E = 0;
const HARMONY = [
  // A: el motivo solo. Dos compases que se responden.
  ...Array(8).fill([E, [59, 64, 67]]),
  // A2: tema
  [E, [59, 64, 67]], [E, [59, 63, 67]], [E, [58, 62, 67]], [-4, [60, 64, 67]], [E, [59, 64, 67]], [5, [60, 64, 69]], [-5, [57, 60, 63]], [E, [59, 64, 67]],
  // B: la persecución cambia de sitio
  [5, [60, 64, 69]], [5, [60, 63, 69]], [E, [59, 62, 67]], [E, [59, 64, 67]], [-4, [58, 64, 67]], [-4, [60, 64, 70]], [2, [60, 64, 69]], [-5, [57, 63, 66]],
  // C: el suelo sube de medio en medio tono
  [E, [59, 64, 67]], [1, [60, 65, 69]], [2, [60, 63, 69]], [3, [62, 67, 71]], [4, [62, 65, 71]], [5, [60, 64, 69]], [6, [61, 64, 70]], [7, [63, 66, 72]],
  // D: tema completo, con todo
  [E, [59, 64, 67]], [E, [59, 63, 67]], [E, [58, 62, 67]], [-4, [60, 64, 67]], [E, [59, 64, 67]], [5, [60, 64, 69]], [-5, [57, 60, 63]], [E, [59, 64, 67]],
  [E, [59, 64, 67]], [E, [59, 63, 67]], [E, [58, 62, 67]], [-4, [60, 64, 67]], [5, [60, 64, 69]], [2, [60, 64, 69]], [-5, [57, 63, 66]], [E, [59, 64, 67]],
];
const root = (bar) => HARMONY[bar][0];
// Acentos 3+3+3+3+2+2: el motor del tema.
const PUSH = [0, 3, 6, 9, 12, 14];
// Sobre la tónica, la línea baja por semitonos: séptima, mayor, quinta disminuida.
const LINE = [[0, 7, 10, 9, 7, 3], [0, 7, 11, 10, 9, 6]];
const MOVING = [[0, 7, 12, 10, 7, 3], [0, 7, 12, 11, 10, 7]];
const line = (bar) => (root(bar) === 0 ? LINE : MOVING)[bar % 2];
const part = Math.floor;
const last = (bar) => bar === BARS - 1;

for (let bar = 0; bar < BARS; bar++) {
  const block = part(bar / 8);
  const base = 28 + (root(bar) < -3 ? root(bar) + 12 : root(bar)) - (root(bar) > 5 ? 12 : 0) + (root(bar) > 5 ? 12 : 0);
  const notes = line(bar);
  const rising = block === 3;

  /* Vuelo: bajo, guitarra, pizzicato, bongos */
  if (!last(bar)) for (const [i, step] of PUSH.entries()) {
    const note = rising ? base + [0, 0, 12, 0, 0, 12][i] : base + notes[i];
    const length = ((PUSH[i + 1] ?? 16) - step) * STEP * (i === 0 ? 0.92 : 0.7);
    bass(at(bar, step), note, length, i === 0 ? 1 : 0.75);
    double(stage.bajo, at(bar, step), note, length + 0.05, i === 0 ? 0.95 : 0.7);
    if (block !== 3 && bar % 8 !== 7) guitar(at(bar, step), note + 24, length * 1.3, i === 0 ? 0.95 : 0.7);
  } else for (const [step, note] of [[0, 28], [3, 28], [6, 34], [10, 33], [12, 31], [14, 30]]) { bass(at(bar, step), note, STEP * 1.6, 1); double(stage.bajo, at(bar, step), note, STEP * 2, 0.95); guitar(at(bar, step), note + 24, STEP * 2, 0.9); }
  if (block === 0 || block === 3) for (const step of [2, 5, 8, 11]) pizz(stage.pizzicato, at(bar, step), base + 24 + (step === 8 ? 7 : step === 11 ? 3 : 0), 0.3, 0.6);
  if (bar % 2 === 1 && !last(bar)) for (const [i, step] of [10, 11, 13].entries()) pizz(stage.pizzicato, at(bar, step), base + 24 + [7, 6, 3][i], 0.3, 0.75);

  const pattern = [['bongoAlto', 0, 0.8], ['bongoAlto', 2, 0.45], ['bongoAlto', 3, 0.95], ['bongoBajo', 4, 0.5], ['bongoAlto', 6, 0.9], ['bongoAlto', 7, 0.4], ['bongoBajo', 9, 0.9], ['bongoAlto', 10, 0.45], ['bongoAlto', 11, 0.5], ['bongoAlto', 12, 0.85], ['bongoBajo', 14, 1], ['bongoBajo', 15, 0.55]];
  for (const [name, step, force] of pattern) hit('bongos', name, at(bar, step), 0.05 * force, { pan: name === 'bongoAlto' ? 0.42 : 0.25, room: 0.22, rate: name === 'bongoAlto' ? 1.35 : 1.05, length: 0.5 });
  for (const [name, step, force] of [['quinto', 6, 0.6], ['conga', 11, 0.7], ['tumba', 14, 0.9], ['tumba', 15, 0.6]]) if (bar % 2) hit('bongos', name, at(bar, step), 0.05 * force, { pan: -0.3, length: 0.6 });
  for (let step = 0; step < 16; step++) hit('platillos', 'shaker', at(bar, step), 0.011 * (step % 4 === 0 ? 1 : step % 2 ? 0.45 : 0.7), { pan: -0.5, room: 0.1, rate: 1.15, length: 0.12 });
  if (block !== 3) for (const step of [0, 4, 6, 8, 12, 14]) hit('platillos', 'ride', at(bar, step), 0.011 * (step % 8 === 4 ? 1 : 0.7), { pan: 0.55, room: 0.15, rate: 1.12, length: 0.5, release: 0.18 });

  /* Combate: cuerda en semicorcheas, batería, metales graves */
  if (!last(bar)) for (let step = 0; step < 16; step++) {
    const i = PUSH.indexOf(step);
    const low = base + 12 + (i >= 0 && !rising ? notes[i] : 0);
    celli(stage.cuerda, at(bar, step), i >= 0 ? low : base + 12, STEP * 0.9, i >= 0 ? 1 : 0.42);
    violas(stage.cuerda, at(bar, step), (i >= 0 ? low : base + 12) + 12, STEP * 0.9, i >= 0 ? 0.95 : 0.35);
    if (i >= 0) basses(stage.cuerda, at(bar, step), base + (rising ? 0 : notes[i]), STEP * 1.8, 0.95);
    if (block >= 2) violins(stage.arcos, at(bar, step), HARMONY[bar][1][[0, 1, 2, 1][step % 4]] + 12, STEP * 0.85, i >= 0 ? 0.9 : 0.4);
  }
  if (!last(bar)) {
    const heavy = block >= 1;
    for (const [step, force] of rising ? [[0, 1], [6, 0.8], [8, 0.9], [14, 0.85]] : [[0, 1], [3, 0.65], [6, 0.8], [10, 0.9], ...(bar % 2 ? [[14, 0.75]] : [])]) hit('bateria', 'bombo', at(bar, step), 0.17 * force, { room: 0.08, rate: 0.72, length: 0.28, release: 0.06 });
    for (const step of [4, 12]) hit('bateria', 'caja', at(bar, step), heavy ? 0.13 : 0.1, { pan: 0.05, room: 0.22, length: 0.4, release: 0.09 });
    for (const [step, force] of [[7, 0.3], [9, 0.4], [15, 0.35], ...(bar % 4 === 3 ? [[13, 0.5], [14, 0.6]] : [])]) hit('bateria', 'toque', at(bar, step), 0.06 * force, { pan: 0.05, room: 0.2, length: 0.3 });
    for (let step = 2; step < 16; step += 4) hit('bateria', 'pandereta', at(bar, step), 0.016, { pan: 0.4, room: 0.15, length: 0.25 });
    if (rising) for (let step = 0; step < 16; step++) hit('bateria', 'toque', at(bar, step), 0.022 + (bar - 24) * 0.0035 + (PUSH.includes(step) ? 0.02 : 0), { pan: 0.05, room: 0.3, length: 0.3 });
    boom(bar, 0, base + 12 > 45 ? base : base + 12, 0.9);
    if (bar % 2) { boom(bar, 12, 47, 0.7); boom(bar, 14, 52, 0.75); }
  }
  if (bar % 8 === 0 && block) hit('bateria', 'gran', at(bar, 0), 0.11, { room: 0.25, length: 2 });
  if (bar % 8 === 0) hit('platillos', 'crash', at(bar, 0), block ? 0.06 : 0.035, { pan: -0.2, room: 0.3, length: 3, release: 0.6 });
  if (bar % 8 === 7 && bar !== 7) for (const [i, step] of [8, 9, 10, 11, 12, 13, 14, 15].entries()) hit('bateria', 'tom', at(bar, step), 0.07 + i * 0.009, { rate: 1.25 - i * 0.07, pan: 0.5 - i * 0.12, room: 0.25, length: 0.5 });
}

/* ---------- Melodías: [compás, semicorchea, duración, nota] ---------- */
const THEME = [
  [0, 0, 6, 71], [0, 6, 6, 76], [0, 12, 4, 78], [1, 0, 10, 79], [1, 10, 2, 78], [1, 12, 2, 76], [1, 14, 2, 75],
  [2, 0, 3, 76], [2, 3, 3, 71], [2, 6, 10, 70], [3, 6, 2, 67], [3, 8, 2, 69], [3, 10, 6, 72],
  [4, 0, 6, 71], [4, 6, 6, 76], [4, 12, 4, 79], [5, 0, 10, 81], [5, 10, 2, 79], [5, 12, 2, 78], [5, 14, 2, 76],
  [6, 0, 3, 78], [6, 3, 3, 75], [6, 6, 6, 72], [6, 12, 4, 71], [7, 0, 7, 76],
];
const CLIMAX = [
  [0, 0, 6, 76], [0, 6, 6, 79], [0, 12, 4, 81], [1, 0, 10, 83], [1, 10, 2, 81], [1, 12, 2, 79], [1, 14, 2, 78],
  [2, 0, 3, 79], [2, 3, 3, 76], [2, 6, 10, 74], [3, 4, 2, 72], [3, 6, 2, 74], [3, 8, 2, 76], [3, 10, 6, 79],
  [4, 0, 6, 81], [4, 6, 6, 76], [4, 12, 4, 72], [5, 0, 6, 81], [5, 6, 6, 78], [5, 12, 4, 72], [6, 0, 4, 81], [6, 4, 4, 78], [6, 8, 4, 75], [6, 12, 4, 72],
];
const CHASE = [
  [0, 0, 3, 69], [0, 3, 3, 72], [0, 6, 8, 76], [1, 0, 3, 75], [1, 3, 3, 76], [1, 6, 8, 72], [2, 0, 3, 67], [2, 3, 3, 71], [2, 6, 8, 74], [3, 0, 3, 73], [3, 3, 3, 74], [3, 6, 8, 71],
  [4, 0, 6, 76], [4, 6, 6, 79], [4, 12, 4, 82], [5, 0, 8, 81], [5, 8, 4, 79], [5, 12, 4, 76], [6, 0, 6, 72], [6, 6, 6, 76], [6, 12, 4, 81], [7, 0, 4, 81], [7, 4, 4, 78], [7, 8, 4, 75], [7, 12, 4, 72],
];
const sing = (melody, start, voice) => { for (const [bar, step, length, note] of melody) voice(at(start + bar, step), note, length * STEP * 0.93); };
const under = (bar, note) => { // la voz del acorde justo por debajo
  const tones = HARMONY[bar][1].flatMap((n) => [n - 12, n, n + 12, n + 24]).filter((n) => n < note - 2);
  return Math.max(...tones);
};
// Tema: trompas y trombones a la octava.
sing(THEME, 8, (time, note, length) => { horns(stage.trompas, time, note - 12, length, 0.95); bones(stage.trombones, time, note - 12, length, 0.75); });
// Persecución: trompetas; los trombones contestan con golpes.
sing(CHASE, 16, (time, note, length) => { trumpets(stage.trompetas, time, note, length, 0.88); });
for (let bar = 16; bar < 24; bar++) for (const step of bar < 20 ? [10, 13] : [3, 9, 14]) for (const n of HARMONY[bar][1]) bones(stage.trombones, at(bar, step), n - 12, STEP * 1.3, 0.8);
// Subida: notas tenidas que crecen, golpes a contratiempo.
for (let bar = 24; bar < 32; bar++) {
  const grow = (bar - 24) / 7;
  const [a, b, c] = HARMONY[bar][1];
  bones(stage.trombones, at(bar, 0), a - 12, 15 * STEP, 0.45 + grow * 0.5);
  horns(stage.trompas, at(bar, 0), b, 15 * STEP, 0.45 + grow * 0.5);
  tuba(stage.trombones, at(bar, 0), 28 + root(bar) + 12, 0.6, 0.8);
  if (bar >= 26) for (const step of bar < 30 ? [6, 9] : [3, 6, 9, 12, 14]) for (const n of [a, b, c]) trumpets(stage.trompetas, at(bar, step), n + (bar > 29 ? 12 : 0) - (n + 12 > 84 ? 12 : 0), STEP * 1.3, 0.6 + grow * 0.35);
  swell(stage.violines, at(bar, 0), c + 12, 16 * STEP, 0.4 + grow * 0.6);
}
// Final: trompetas arriba, segunda voz, trompas en contracanto.
for (const [melody, start] of [[THEME, 32], [CLIMAX, 40]]) {
  sing(melody, start, (time, note, length) => trumpets(stage.trompetas, time, note, length, 0.95));
  for (const [bar, step, length, note] of melody) { bones(stage.trombones, at(start + bar, step), under(start + bar, note) - 12, length * STEP * 0.93, 0.85); horns(stage.trompas, at(start + bar, step), note - 12, length * STEP * 0.93, 0.85); }
}
const COUNTER = [64, 63, 62, 60, 59, 60, 60, 59, 64, 63, 62, 64, 69, 69, 66, 64];
for (let bar = 32; bar < 47; bar++) legato(stage.violines, at(bar, 0), COUNTER[bar - 32] + 24, 15.6 * STEP, 0.85);
for (let bar = 32; bar < 47; bar++) for (const step of [0, 6]) tuba(stage.trombones, at(bar, step), 28 + (root(bar) < -3 ? root(bar) + 12 : root(bar)) + 12, 0.35, 0.95);
// Último compás: todos a una y silencio, para que la vuelta entre limpia.
for (const [step, note] of [[0, 0], [3, 0], [6, 6], [10, 5]]) {
  for (const n of [52, 59, 64]) bones(stage.trombones, at(47, step), n + note - (note ? 12 : 0) * 0, STEP * 1.5, 1);
  for (const n of [67, 71, 76]) trumpets(stage.trompetas, at(47, step), n + note, STEP * 1.5, 1);
  hit('bateria', 'caja', at(47, step), 0.13, { length: 0.4 }); hit('bateria', 'bombo', at(47, step), 0.17, { rate: 0.72, length: 0.3, release: 0.06 }); boom(47, step, 40 + note, 1);
}
hit('platillos', 'crece', at(47, 0) - 0.2, 0.05, { room: 0.3, length: 1.7, release: 0.05 });
hit('platillos', 'crece', at(31, 0) - 0.2, 0.05, { room: 0.3, length: 1.7, release: 0.05 });

/* Vuelo: respuestas de trompeta con sordina, flauta y xilófono */
const WHISPER = [[1, 6, 3, 74], [1, 9, 3, 75], [1, 12, 5, 71], [3, 4, 2, 71], [3, 6, 3, 70], [3, 9, 7, 67], [5, 6, 3, 74], [5, 9, 3, 75], [5, 12, 4, 79], [6, 0, 10, 78], [7, 2, 2, 75], [7, 4, 2, 74], [7, 6, 6, 70]];
sing(WHISPER, 0, (time, note, length) => mute(stage.sordina, time, note, length, 0.8));
sing(THEME, 8, (time, note, length) => mute(stage.sordina, time, note, length, 0.62));
sing(CHASE, 16, (time, note, length) => { if (length < 0.4) fluteShort(stage.flauta, time, note + 12, length, 0.75); else flute(stage.flauta, time, note + 12, length, 0.75); xylo(stage.flauta, time, note + 12, 0.4, 0.6); });
for (let bar = 25; bar < 32; bar += 2) for (const [i, step] of [4, 6, 8, 10].entries()) mute(stage.sordina, at(bar, step), HARMONY[bar][1][[2, 1, 0, 1][i]] + 12, STEP * (i === 3 ? 5 : 1.6), 0.75);
sing(THEME, 32, (time, note, length) => { mute(stage.sordina, time, note, length, 0.6); if (length > 0.4) flute(stage.flauta, time, note + 12, length, 0.55); });
sing(WHISPER.slice(0, 11), 40, (time, note, length) => mute(stage.sordina, time, note, length, 0.7));

/* ---------- Mezcla ---------- */
const LEVEL = JSON.parse(process.env.NIVEL ?? 'null') ?? { bajo: 0.8, guitarra: 0.75, bongos: 2.4, platillos: 1.5, cuerda: 0.95, pizzicato: 1.5, sordina: 1.15, flauta: 0.9, bateria: 1.1, timbales: 0.9, arcos: 0.95, trombones: 1.05, trompas: 0.62, trompetas: 1.25, violines: 0.8 };
const HIGH_CUT = { bajo: 2400, guitarra: 4200 };
/** Brillo por encima de unos 3 kHz, en veces. */
const AIR = { bateria: 1.8, cuerda: 1.7, trompetas: 1.5, trombones: 1.7, trompas: 1.5, arcos: 1.3, bongos: 1.4, violines: 1.3 };
const LOW_CUT = { bajo: 32, guitarra: 160, bongos: 110, platillos: 400, cuerda: 60, pizzicato: 90, sordina: 250, flauta: 300, bateria: 36, timbales: 45, arcos: 180, trombones: 75, trompas: 110, trompetas: 170, violines: 250 };
function filter(data, hz, high = true) { // Butterworth de segundo orden
  const w = Math.tan(Math.PI * hz / RATE);
  const n = 1 / (1 + Math.SQRT2 * w + w * w);
  const [a, b1, b2] = [high ? n : w * w * n, 2 * (w * w - 1) * n, (1 - Math.SQRT2 * w + w * w) * n];
  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  for (let i = 0; i < data.length; i++) { const x = data[i]; const y = a * (x + (high ? -2 : 2) * x1 + x2) - b1 * y1 - b2 * y2; [x2, x1, y2, y1] = [x1, x, y1, y]; data[i] = y; }
}
// Trémolo de la guitarra.
for (const side of stage.guitarra.dry) for (let i = 0; i < side.length; i++) side[i] *= 1 - 0.28 * (0.5 + 0.5 * Math.sin(2 * Math.PI * (4 / (STEP * 4 * 4 * 1)) * i / RATE * 1.5));

const STEMS = { vuelo: ['bajo', 'guitarra', 'bongos', 'platillos', 'pizzicato', 'sordina', 'flauta'], combate: ['cuerda', 'bateria', 'timbales', 'arcos', 'trombones', 'trompas', 'trompetas', 'violines'] };
export const level = (data, a = 0, b = data.length) => { let sum = 0; for (let i = a; i < b; i++) sum += data[i] ** 2; return 10 * Math.log10(sum / (b - a) + 1e-12); };
const songs = {};
for (const [stem, names] of Object.entries(STEMS)) {
  const mix = [0, 1].map((side) => {
    const dry = new Float32Array(LOOP + TAIL);
    const wet = new Float32Array(LOOP + TAIL);
    for (const name of names) {
      const { dry: d, wet: w } = stage[name];
      filter(d[side], LOW_CUT[name]);
      if (HIGH_CUT[name]) for (const side2 of [d[side], w[side]]) filter(side2, HIGH_CUT[name], false);
      if (AIR[name]) for (const one of [d[side], w[side]]) { const top = one.slice(); filter(top, 2600); for (let i = 0; i < one.length; i++) one[i] += top[i] * (AIR[name] - 1); }
      for (let i = 0; i < dry.length; i++) { dry[i] += d[side][i] * LEVEL[name]; wet[i] += w[side][i] * LEVEL[name]; }
    }
    filter(wet, 190);
    const room = hall(wet, 1.7, 900 + side);
    // La cola del final vuelve a entrar por el principio: así no se nota la vuelta.
    const out = new Float32Array(LOOP);
    for (let i = 0; i < dry.length; i++) out[i % LOOP] += dry[i] + room[i];
    return out;
  });
  songs[stem] = mix;
}
if (process.env.SHOW) for (const name of groups) {
  const [d] = stage[name].dry;
  console.log(name.padEnd(12), [0, 8, 16, 24, 32, 40].map((bar) => level(d, Math.round(at(bar, 0) * RATE), Math.round(at(bar + 8, 0) * RATE)).toFixed(0).padStart(5)).join(''));
}
/** Pegamento suave, sin memoria, para que la vuelta siga siendo exacta. */
const press = (x) => { const a = Math.abs(x); return a < 0.55 ? x : Math.sign(x) * (0.55 + 0.4 * Math.tanh((a - 0.55) / 0.4)); };
const gain = 0.72;
fs.mkdirSync(OUT, { recursive: true });
for (const [stem, mix] of Object.entries(songs)) writeWav(path.join(OUT, `${stem}.wav`), mix.map((side) => side.map((x) => press(x * gain))));
