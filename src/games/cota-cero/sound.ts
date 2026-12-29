import { audioContext } from '@/game-kit/audio';

/** Lo que la partida cuenta a la cabina de sonido. Si está en silencio, nadie lo lee. */
export const mix = { speed: 0, heat: 0, fight: 0, lock: 0 as 0 | 1 | 2 | 3, low: 0 };

interface Desk { context: AudioContext; out: GainNode; hiss: AudioBuffer }
let desk: Desk | null = null;

const BPM = 114;
const BAR = 16;
/** Re menor. Cada compás, un acorde: bajo y tres voces, en semitonos desde re. */
const CHORDS = [[0, 3, 7, 14], [0, 3, 7, 10], [-4, 0, 3, 8], [-4, 0, 5, 8], [-7, 0, 5, 9], [-7, -4, 0, 5], [-5, -1, 2, 7], [-5, 0, 2, 7]] as const;
const LEAD = ['7..5..3.....2.3.', '5.......3.2.....', '0..2..3.....7...', '8.......7.......', '9..7..5.....3.5.', '7.......5.......', '2..3..5.....7.a.', 'c...............'] as const;
const PITCH: Record<string, number> = { 0: 0, 2: 2, 3: 3, 5: 5, 7: 7, 8: 8, 9: 9, a: 10, c: 12 };
const hertz = (semitones: number, octave: number) => 73.42 * 2 ** (octave + semitones / 12);

function tone(d: Desk, wave: OscillatorType, from: number, at: number, length: number, gain: number, { to = from, cut = 0, attack = 0.008, detune = 0 } = {}) {
  const { context, out } = d;
  const oscillator = context.createOscillator();
  const level = context.createGain();
  oscillator.type = wave;
  oscillator.detune.value = detune;
  oscillator.frequency.setValueAtTime(from, at);
  if (to !== from) oscillator.frequency.exponentialRampToValueAtTime(to, at + length);
  level.gain.setValueAtTime(0.0001, at);
  level.gain.exponentialRampToValueAtTime(gain, at + attack);
  level.gain.exponentialRampToValueAtTime(0.0001, at + length);
  let last: AudioNode = oscillator;
  if (cut) {
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cut, at);
    filter.frequency.exponentialRampToValueAtTime(Math.max(120, cut * 0.35), at + length);
    filter.Q.value = 3;
    last = oscillator.connect(filter);
  }
  last.connect(level).connect(out);
  oscillator.start(at);
  oscillator.stop(at + length + 0.05);
}
function noise(d: Desk, at: number, length: number, gain: number, type: BiquadFilterType, from: number, to = from, q = 0.8) {
  const { context, out, hiss } = d;
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const level = context.createGain();
  source.buffer = hiss;
  source.loop = true;
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(from, at);
  filter.frequency.exponentialRampToValueAtTime(to, at + length);
  level.gain.setValueAtTime(gain, at);
  level.gain.exponentialRampToValueAtTime(0.0001, at + length);
  source.connect(filter).connect(level).connect(out);
  source.start(at, Math.random() * 1.5);
  source.stop(at + length + 0.02);
}

/** Motor, viento, avisos y música. Devuelve cómo pararlo todo. */
export function playCockpit(): () => void {
  let mine: Desk | null = null;
  let parts: { roar: GainNode; cut: BiquadFilterNode; wind: GainNode; windCut: BiquadFilterNode; whine: OscillatorNode; whineGain: GainNode } | null = null;
  let [step, next, beep] = [0, 0, 0];

  const open = (context: AudioContext) => {
    const hiss = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const data = hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const out = context.createGain();
    out.gain.value = 0.5;
    const press = context.createDynamicsCompressor();
    out.connect(press).connect(context.destination);
    mine = desk = { context, out, hiss };
    const loop = (type: BiquadFilterType, frequency: number) => {
      const source = context.createBufferSource();
      source.buffer = hiss;
      source.loop = true;
      const filter = context.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = frequency;
      const gain = context.createGain();
      gain.gain.value = 0;
      source.connect(filter).connect(gain).connect(out);
      source.start();
      return [gain, filter] as const;
    };
    const [roar, cut] = loop('lowpass', 240);
    const [wind, windCut] = loop('bandpass', 900);
    const whine = context.createOscillator();
    whine.type = 'triangle';
    const whineGain = context.createGain();
    whineGain.gain.value = 0;
    whine.connect(whineGain).connect(out);
    whine.start();
    parts = { roar, cut, wind, windCut, whine, whineGain };
  };

  const music = (d: Desk, at: number) => {
    const bar = Math.floor(step / BAR) % 16;
    const beat = step % BAR;
    const chord = CHORDS[bar % 8]!;
    const { fight } = mix;
    const long = 60 / BPM / 4;
    if (beat % 2 === 0) tone(d, 'sawtooth', hertz(chord[0], beat % 8 === 6 ? 1 : 0), at, long * 1.7, 0.1 + fight * 0.05, { cut: 420 + fight * 700 });
    if (beat === 0) for (const [i, note] of chord.slice(1).entries()) for (const detune of [-7, 7]) tone(d, 'sawtooth', hertz(note, 2), at, long * 15, 0.016, { cut: 900 + fight * 500, attack: 0.25, detune: detune + i });
    if (fight > 0.25) tone(d, 'triangle', hertz(chord[1 + ((step * 2 + (beat >> 2)) % 3)]!, 3), at, long * 1.2, 0.028 * fight);
    if (fight > 0.15) {
      if (beat % 8 === 0 || (beat === 10 && fight > 0.6)) tone(d, 'sine', 125, at, 0.16, 0.42 * Math.min(1, fight + 0.3), { to: 42 });
      if (beat % 8 === 4) noise(d, at, 0.17, 0.13 * Math.min(1, fight + 0.3), 'bandpass', 1900, 1300, 0.6);
      if (beat % 2 === 0) noise(d, at, 0.035, 0.04 * fight, 'highpass', 7500);
    }
    const note = LEAD[bar % 8]![beat]!;
    if (bar >= 8 && note !== '.') for (const detune of [-5, 5]) tone(d, 'sawtooth', hertz(PITCH[note]!, 3), at, long * 5, 0.028, { cut: 2400, attack: 0.02, detune });
  };

  const tick = () => {
    const context = audioContext();
    if (!context) return;
    if (!mine) open(context);
    const d = mine!;
    const now = context.currentTime;
    const { roar, cut, wind, windCut, whine, whineGain } = parts!;
    roar.gain.setTargetAtTime(0.2 + mix.heat * 0.42, now, 0.12);
    cut.frequency.setTargetAtTime(170 + mix.speed * 170 + mix.heat * 420, now, 0.12);
    wind.gain.setTargetAtTime(0.02 + mix.speed * 0.05 + mix.low * 0.06, now, 0.2);
    windCut.frequency.setTargetAtTime(500 + mix.speed * 900, now, 0.2);
    whine.frequency.setTargetAtTime(760 + mix.speed * 620, now, 0.2);
    whineGain.gain.setTargetAtTime(0.006, now, 0.2);
    // Aviso de misil: pitidos cada vez más seguidos.
    if (mix.lock && now > beep) {
      tone(d, 'square', mix.lock === 3 ? 1480 : mix.lock === 2 ? 1180 : 880, now, mix.lock === 3 ? 0.07 : 0.05, mix.lock === 1 ? 0.018 : 0.035);
      beep = now + [1, 0.34, 0.24, 0.13][mix.lock]!;
    }
    if (next < now) next = now + 0.05;
    while (next < now + 0.16) {
      music(d, next);
      next += 60 / BPM / 4;
      step += 1;
    }
  };
  tick();
  const timer = setInterval(tick, 50);
  return () => {
    clearInterval(timer);
    if (desk === mine) desk = null;
    const last = mine;
    if (!last) return;
    last.out.gain.setTargetAtTime(0, last.context.currentTime, 0.05);
    setTimeout(() => {
      last.out.disconnect();
      parts?.whine.stop();
    }, 400);
  };
}

/** Efectos sueltos. `near`: 1 al lado, 0 muy lejos. */
export const effects = {
  shot() {
    if (!desk) return;
    const at = desk.context.currentTime;
    noise(desk, at, 0.07, 0.34, 'bandpass', 1500, 380, 0.7);
    tone(desk, 'square', 150, at, 0.05, 0.1, { to: 60 });
  },
  boom(near: number) {
    if (!desk) return;
    const at = desk.context.currentTime + (1 - near) * 0.35;
    noise(desk, at, 0.9 + near * 0.9, 0.25 + near * 0.75, 'lowpass', 500 + near * 1800, 60);
    tone(desk, 'sine', 90, at, 0.7, 0.2 + near * 0.6, { to: 26 });
  },
  missile() {
    if (!desk) return;
    const at = desk.context.currentTime;
    noise(desk, at, 1.3, 0.5, 'bandpass', 420, 2600, 0.9);
  },
  hit() {
    if (!desk) return;
    const at = desk.context.currentTime;
    noise(desk, at, 0.12, 0.4, 'bandpass', 2600, 700, 1.4);
    tone(desk, 'triangle', 320, at, 0.12, 0.2, { to: 110 });
  },
  flare() {
    if (!desk) return;
    const at = desk.context.currentTime;
    for (const i of [0, 1, 2, 3]) noise(desk, at + i * 0.09, 0.22, 0.24, 'highpass', 900, 3000);
  },
  tick(high: number) {
    if (desk) tone(desk, 'sine', 900 * high, desk.context.currentTime, 0.09, 0.1);
  },
  radio() {
    if (!desk) return;
    const at = desk.context.currentTime;
    noise(desk, at, 0.13, 0.07, 'bandpass', 2300, 1700, 2);
    tone(desk, 'sine', 1240, at + 0.06, 0.05, 0.04);
  },
};
