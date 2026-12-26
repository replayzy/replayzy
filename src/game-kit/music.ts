import { audioContext } from './audio';

/**
 * Melodía de un juego, escrita como partitura de texto: cada carácter es una
 * semicorchea. Un dígito es un grado de la escala, `x` un golpe y `.` silencio.
 */
export interface Tune {
  bpm: number;
  /** Nota base en hercios y semitonos de la escala. */
  root: number;
  scale: readonly number[];
  bass: string;
  lead: string;
  drum?: string;
  bassWave?: OscillatorType;
  leadWave?: OscillatorType;
}

const LOOKAHEAD = 0.15;
const VOLUME = 0.055;

export const noteFrequency = ({ root, scale }: Tune, degree: number) =>
  root * 2 ** ((scale[degree % scale.length]! + 12 * Math.floor(degree / scale.length)) / 12);

/** Toca en bucle hasta que se llama a la función devuelta. */
export function playTune(tune: Tune): () => void {
  let output: GainNode | null = null;
  let step = 0;
  let next = 0;

  const note = (context: AudioContext, to: GainNode, wave: OscillatorType, frequency: number, at: number, length: number, gain: number, end = frequency) => {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(frequency, at);
    if (end !== frequency) oscillator.frequency.exponentialRampToValueAtTime(end, at + length);
    envelope.gain.setValueAtTime(0.0001, at);
    envelope.gain.exponentialRampToValueAtTime(gain, at + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + length);
    oscillator.connect(envelope).connect(to);
    oscillator.start(at);
    oscillator.stop(at + length + 0.02);
  };

  const schedule = () => {
    const context = audioContext();
    if (!context) return;
    if (!output) {
      output = context.createGain();
      output.gain.value = VOLUME;
      output.connect(context.destination);
    }
    // Con la pestaña en segundo plano se retoma aquí, sin tocar de golpe lo atrasado.
    if (next < context.currentTime) next = context.currentTime + 0.05;
    const length = 60 / tune.bpm / 4;
    while (next < context.currentTime + LOOKAHEAD) {
      const bass = tune.bass[step % tune.bass.length]!;
      const lead = tune.lead[step % tune.lead.length]!;
      if (/\d/.test(bass)) note(context, output, tune.bassWave ?? 'triangle', noteFrequency(tune, Number(bass)), next, length * 3, 1);
      if (/\d/.test(lead)) note(context, output, tune.leadWave ?? 'sine', noteFrequency(tune, Number(lead)) * 4, next, length * 2.4, 0.45);
      if (tune.drum?.[step % tune.drum.length] === 'x') note(context, output, 'sine', 130, next, 0.1, 1.1, 45);
      next += length;
      step += 1;
    }
  };

  schedule();
  const timer = setInterval(schedule, 60);
  return () => {
    clearInterval(timer);
    const context = audioContext();
    if (output && context) output.gain.setTargetAtTime(0, context.currentTime, 0.04);
    const last = output;
    setTimeout(() => last?.disconnect(), 300);
  };
}
