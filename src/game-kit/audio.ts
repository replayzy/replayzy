/** Efectos de sonido sintetizados: no hay archivos que descargar ni licencias que revisar. */
interface Tone {
  wave: OscillatorType;
  from: number;
  to: number;
  time: number;
  gain: number;
  delay?: number;
}

const SOUNDS = {
  tap: [{ wave: 'triangle', from: 520, to: 620, time: 0.06, gain: 0.16 }],
  jump: [{ wave: 'square', from: 260, to: 540, time: 0.13, gain: 0.07 }],
  bounce: [{ wave: 'sine', from: 190, to: 520, time: 0.18, gain: 0.26 }],
  coin: [
    { wave: 'square', from: 880, to: 880, time: 0.06, gain: 0.06 },
    { wave: 'square', from: 1320, to: 1320, time: 0.14, gain: 0.06, delay: 0.06 },
  ],
  catch: [{ wave: 'triangle', from: 440, to: 660, time: 0.14, gain: 0.2 }],
  boost: [{ wave: 'sawtooth', from: 120, to: 440, time: 0.35, gain: 0.09 }],
  hit: [{ wave: 'sawtooth', from: 220, to: 60, time: 0.22, gain: 0.14 }],
  lap: [
    { wave: 'triangle', from: 660, to: 660, time: 0.1, gain: 0.18 },
    { wave: 'triangle', from: 990, to: 990, time: 0.2, gain: 0.18, delay: 0.1 },
  ],
  win: [
    { wave: 'triangle', from: 523, to: 523, time: 0.12, gain: 0.18 },
    { wave: 'triangle', from: 659, to: 659, time: 0.12, gain: 0.18, delay: 0.11 },
    { wave: 'triangle', from: 784, to: 784, time: 0.12, gain: 0.18, delay: 0.22 },
    { wave: 'triangle', from: 1047, to: 1047, time: 0.3, gain: 0.18, delay: 0.33 },
  ],
  lose: [
    { wave: 'triangle', from: 392, to: 370, time: 0.18, gain: 0.18 },
    { wave: 'triangle', from: 294, to: 196, time: 0.4, gain: 0.18, delay: 0.17 },
  ],
} satisfies Record<string, Tone[]>;

export type SoundName = keyof typeof SOUNDS;

/** Timbre y tono propios de un juego. */
export interface Voice {
  wave?: OscillatorType;
  pitch?: number;
}

let context: AudioContext | null = null;
let timbre: Voice = {};

export const setVoice = (voice: Voice) => {
  timbre = voice;
};
export const audioContext = () => (context?.state === 'running' ? context : null);

/** Hay que llamarla desde un gesto del usuario: los navegadores bloquean el audio hasta entonces. */
export function unlockAudio() {
  try {
    context ??= new AudioContext();
    if (context.state === 'suspended') void context.resume();
  } catch {
    context = null; // sin audio se juega igual
  }
}

export function playSound(name: SoundName, pitch = 1) {
  if (!context || context.state !== 'running') return;
  const voices: Tone[] = SOUNDS[name];
  for (const voice of voices) {
    const start = context.currentTime + (voice.delay ?? 0);
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = timbre.wave ?? voice.wave;
    const tone = pitch * (timbre.pitch ?? 1);
    oscillator.frequency.setValueAtTime(voice.from * tone, start);
    oscillator.frequency.exponentialRampToValueAtTime(voice.to * tone, start + voice.time);
    gain.gain.setValueAtTime(voice.gain, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + voice.time);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + voice.time + 0.02);
  }
}
