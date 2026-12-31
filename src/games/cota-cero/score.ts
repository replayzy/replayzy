import { audioContext } from '@/game-kit/audio';
import combat from './music/combate.m4a?url';
import flight from './music/vuelo.m4a?url';

/**
 * La música: dos pistas grabadas que corren a la vez, `vuelo` siempre y `combate` según la pelea.
 * Se compone en `art/musica-cota-cero`.
 */
const LOOP = 3432649 / 44100;
/** El archivo guarda algo más de una vuelta; se repite desde dentro para que no se oiga el corte. */
const EDGE = 0.1;
const VOLUME = 0.8;

let files: Promise<ArrayBuffer[]> | null = null;
let songs: Promise<AudioBuffer[]> | null = null;
/** Por dónde va, para seguir ahí después de una pausa. */
let place = 0;

export const rewind = () => {
  place = 0;
};
/** Descarga la música sin esperar a la primera partida. */
export function fetchScore(): Promise<ArrayBuffer[]> {
  files ??= Promise.all([flight, combat].map(async (url) => {
    const answer = await fetch(url);
    if (!answer.ok) throw new Error(`Música: ${answer.status}`);
    return answer.arrayBuffer();
  }));
  files.catch(() => {
    files = null; // sin música se juega igual; en la próxima partida se intenta otra vez
  });
  return files;
}

export interface Score { follow: (fight: number, warning: boolean) => void; stop: () => void }

export function playScore(): Score {
  let stopped = false;
  let live: { context: AudioContext; out: GainNode; heat: GainNode; sources: AudioBufferSourceNode[]; since: number } | null = null;
  const start = async () => {
    const context = audioContext();
    if (!context) return false;
    songs ??= fetchScore().then((all) => Promise.all(all.map((bytes) => context.decodeAudioData(bytes.slice(0)))));
    let buffers: AudioBuffer[];
    try {
      buffers = await songs;
    } catch {
      songs = null;
      return true;
    }
    if (stopped) return true;
    const out = context.createGain();
    out.gain.value = 0;
    const press = context.createDynamicsCompressor();
    press.threshold.value = -9;
    press.ratio.value = 6;
    press.attack.value = 0.004;
    press.release.value = 0.2;
    out.connect(press).connect(context.destination);
    const heat = context.createGain();
    heat.gain.value = 0;
    heat.connect(out);
    const since = context.currentTime + 0.05;
    const sources = buffers.map((buffer, i) => {
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = EDGE;
      source.loopEnd = EDGE + LOOP;
      source.connect(i ? heat : out);
      source.start(since, EDGE + place);
      return source;
    });
    out.gain.setTargetAtTime(VOLUME, since, place ? 0.25 : 0.05);
    live = { context, out, heat, sources, since: since - place };
    return true;
  };
  let waiting = false;
  const attempt = () => {
    if (waiting || live) return;
    waiting = true;
    void start().then((done) => {
      waiting = done; // si el sonido aún no estaba permitido, se prueba en el siguiente aviso
    });
  };
  attempt();
  return {
    follow(fight, warning) {
      if (!live) return attempt();
      const now = live.context.currentTime;
      const x = Math.min(1, Math.max(0, (fight - 0.36) / 0.36));
      live.heat.gain.setTargetAtTime(x * x * (3 - 2 * x), now, 0.25);
      // Los avisos mandan: con un misil detrás, la música deja sitio.
      if (now > live.since + place + 0.4) live.out.gain.setTargetAtTime(warning ? VOLUME * 0.62 : VOLUME, now, warning ? 0.08 : 0.5);
    },
    stop() {
      stopped = true;
      if (!live) return;
      const { context, out, sources, since } = live;
      place = Math.max(0, context.currentTime - since) % LOOP;
      out.gain.cancelScheduledValues(context.currentTime);
      out.gain.setTargetAtTime(0, context.currentTime, 0.07);
      for (const source of sources) source.stop(context.currentTime + 0.5);
      setTimeout(() => out.disconnect(), 700);
      live = null;
    },
  };
}
