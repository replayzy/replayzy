import type { Air } from '@/game-kit/studio/sky';
import type { Mood } from '@/game-kit/three';
import { distance } from '@/game-kit/math';

/** Paisaje y tiempo de un circuito: cada uno corre en un sitio distinto. */
export interface Look {
  prop: 'tree' | 'cactus' | 'pine' | 'house' | 'palm' | 'maple' | 'tower' | 'lava';
  mood: Mood;
  air: Air;
  /** Terreno, manchas y tinte del asfalto. */
  a: string; b: string; road: string;
  curb: string;
  /** Lluvia y suelo mojado de 0 a 1, densidad de la niebla y su color. */
  rain: number; wet: number; fog: number; mist: string;
  /** Exposición de la imagen. */
  light: number;
  /** Farolas en los bordes. */
  lights?: boolean;
}

export interface Track {
  id: string;
  name: string;
  hint: string;
  width: number;
  look: Look;
  /** Línea central muestreada cada `SPACING` unidades aproximadamente. */
  line: { x: number; y: number }[];
  length: number;
  /** Nivel de los rivales: 1 es la velocidad de un coche sin mejoras. */
  pace: number;
}

interface TrackSource extends Omit<Track, 'line' | 'length'> {
  points: [number, number][];
}

const SPACING = 24;

/** Curva cerrada que pasa por todos los puntos (Catmull-Rom), remuestreada a distancia uniforme. */
function buildLine(points: [number, number][]) {
  const dense: { x: number; y: number }[] = [];
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [points[(i + n - 1) % n], points[i], points[(i + 1) % n], points[(i + 2) % n]] as [number, number][];
    for (let step = 0; step < 40; step++) {
      const t = step / 40;
      const at = (axis: 0 | 1) => {
        const [a, b, c, d] = [p0![axis], p1![axis], p2![axis], p3![axis]];
        return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
      };
      dense.push({ x: at(0), y: at(1) });
    }
  }
  const line = [dense[0]!];
  let carried = 0;
  for (let i = 1; i < dense.length; i++) {
    carried += distance(dense[i]!.x, dense[i]!.y, dense[i - 1]!.x, dense[i - 1]!.y);
    if (carried >= SPACING) {
      line.push(dense[i]!);
      carried = 0;
    }
  }
  return line;
}

const SOURCES: TrackSource[] = [
  {
    id: 'herradura', name: 'Herradura', hint: 'Rápido y amable', width: 170, pace: 0.86,
    look: {
      prop: 'tree', a: '#5f6e36', b: '#7e8246', road: '#8b8a88', curb: '#a3281e', rain: 0, wet: 0.62, fog: 0.007, mist: '#aebcc0', light: 0.86,
      mood: { sky: '#cdd8da', above: '#cfe0ee', below: '#56602f', sun: '#ffeccc', ambient: 0.8, power: 3.7 },
      air: { top: '#3a72a8', middle: '#8bb2cc', horizon: '#d8dfda', sun: '#fff0d0', ridge: '#566a5e', tall: 0.32, clouds: 0.75, night: 0, city: 0, high: 0.42 },
    },
    points: [[0, 0], [500, -20], [1000, 0], [1330, 160], [1360, 480], [1080, 640], [760, 540], [420, 520], [140, 660], [-220, 600], [-360, 300], [-260, 80]],
  },
  {
    id: 'bahia', name: 'Bahía', hint: 'Curvas largas junto al mar', width: 170, pace: 0.9,
    look: {
      prop: 'palm', a: '#b39a70', b: '#8d8250', road: '#8e8a86', curb: '#23606a', rain: 0, wet: 0.72, fog: 0.01, mist: '#c09a7c', light: 0.86,
      mood: { sky: '#e3b98d', above: '#c9d6e4', below: '#8a6f50', sun: '#ffcf96', ambient: 0.75, power: 3.7 },
      air: { top: '#2f5f8f', middle: '#86a9bd', horizon: '#ecc093', sun: '#ffc98a', ridge: '#6d6a78', tall: 0.2, clouds: 0.62, night: 0, city: 0, high: 0.12 },
    },
    points: [[0, 0], [600, 0], [1100, -60], [1500, 100], [1560, 480], [1260, 700], [900, 560], [560, 700], [200, 900], [-240, 820], [-380, 420], [-260, 80]],
  },
  {
    id: 'colmillo', name: 'Colmillo', hint: 'Horquillas y frenos', width: 155, pace: 0.93,
    look: {
      prop: 'cactus', a: '#a5653e', b: '#b9855a', road: '#97908a', curb: '#9c3d1c', rain: 0, wet: 0.12, fog: 0.008, mist: '#c49a78', light: 0.86,
      mood: { sky: '#dfbe9c', above: '#c2d4e6', below: '#a0603a', sun: '#ffe2b8', ambient: 0.7, power: 4.1 },
      air: { top: '#2a67a4', middle: '#7fb0d0', horizon: '#e6c7a4', sun: '#ffe6bd', ridge: '#8c5a44', tall: 0.5, clouds: 0.34, night: 0, city: 0, high: 0.4 },
    },
    points: [[0, 0], [420, 0], [760, -120], [1080, -20], [1130, 280], [860, 400], [620, 330], [420, 480], [560, 760], [420, 980], [120, 940], [40, 660], [-60, 420], [-340, 380], [-420, 120], [-250, -40]],
  },
  {
    id: 'otono', name: 'Hojarasca', hint: 'Subidas, bajadas y hojas', width: 150, pace: 0.96,
    look: {
      prop: 'maple', a: '#6e6236', b: '#8a6234', road: '#7d7c7b', curb: '#b06a1c', rain: 0.85, wet: 1, fog: 0.02, mist: '#a59a88', light: 0.92,
      mood: { sky: '#cbc4b4', above: '#d6dade', below: '#5e4a2c', sun: '#ffe6c0', ambient: 0.95, power: 2.7 },
      air: { top: '#64839a', middle: '#a3b2b6', horizon: '#d8cfbc', sun: '#ffe6bc', ridge: '#6a5a4a', tall: 0.5, clouds: 0.85, night: 0, city: 0, high: 0.25 },
    },
    points: [[0, 0], [420, -60], [760, -280], [1120, -260], [1320, 40], [1140, 340], [780, 300], [560, 520], [800, 780], [720, 1080], [340, 1140], [80, 900], [120, 560], [-160, 380], [-360, 600], [-640, 520], [-660, 180], [-360, 20]],
  },
  {
    id: 'serpentina', name: 'Serpentina', hint: 'Derrape tras derrape', width: 150, pace: 0.99,
    look: {
      prop: 'pine', a: '#e2e8ee', b: '#c9d3dc', road: '#77797c', curb: '#2a5c96', rain: 0, wet: 0.75, fog: 0.014, mist: '#b9c6d2', light: 0.76,
      mood: { sky: '#d5dde4', above: '#e2ecf6', below: '#a9b4c0', sun: '#fff2e0', ambient: 1, power: 2.6 },
      air: { top: '#5c86b0', middle: '#a3bfd4', horizon: '#dde4ea', sun: '#fff2dc', ridge: '#8b9fb4', tall: 0.95, clouds: 0.6, night: 0, city: 0, high: 0.25 },
    },
    points: [[0, 0], [380, -80], [640, 120], [900, -80], [1180, 60], [1420, -60], [1700, 80], [1760, 380], [1500, 520], [1180, 420], [920, 620], [1100, 900], [860, 1080], [560, 940], [500, 640], [220, 480], [-60, 640], [-340, 520], [-360, 160], [-220, 10]],
  },
  {
    id: 'centro', name: 'Centro', hint: 'Esquinas de noventa grados', width: 172, pace: 1.02,
    look: {
      prop: 'tower', a: '#7d7b77', b: '#6b6a68', road: '#76777a', curb: '#c08f1e', rain: 1, wet: 1, fog: 0.016, mist: '#8d97a3', light: 1,
      mood: { sky: '#aab3bc', above: '#c8d3de', below: '#5c5a58', sun: '#ffe4c4', ambient: 1.1, power: 1.9 },
      air: { top: '#4c6478', middle: '#8596a4', horizon: '#c4c4be', sun: '#ffdcb0', ridge: '#5d666f', tall: 0.12, clouds: 0.95, night: 0, city: 0.8, high: 0.2 },
    },
    points: [[0, 0], [500, 0], [880, 0], [1000, 120], [1000, 480], [1120, 600], [1480, 600], [1600, 720], [1600, 1000], [1480, 1120], [720, 1120], [600, 1000], [600, 540], [480, 420], [20, 420], [-120, 300], [-120, 120]],
  },
  {
    id: 'medianoche', name: 'Medianoche', hint: 'Estrecho y con farolas', width: 125, pace: 1.05,
    look: {
      prop: 'house', a: '#4a4845', b: '#54514c', road: '#58595c', curb: '#c08f1e', lights: true, rain: 1, wet: 1, fog: 0.016, mist: '#1f2534', light: 1.2,
      mood: { sky: '#1c222c', above: '#4a5a78', below: '#30261e', sun: '#8ea6d6', ambient: 1.5, power: 1.1 },
      air: { top: '#04070e', middle: '#0c1422', horizon: '#3a3230', sun: '#cfd8ea', ridge: '#0c0f16', tall: 0.2, clouds: 0.25, night: 1, city: 0.8, high: 0.5 },
    },
    points: [[0, 0], [460, 20], [820, -140], [1180, -60], [1300, 240], [1060, 420], [1180, 700], [1480, 820], [1440, 1120], [1100, 1180], [820, 980], [780, 660], [540, 440], [260, 520], [240, 820], [20, 1000], [-280, 900], [-300, 560], [-420, 300], [-300, 60]],
  },
  {
    id: 'crater', name: 'Cráter', hint: 'El más largo. Y el más caliente', width: 165, pace: 1.09,
    look: {
      prop: 'lava', a: '#3a3230', b: '#241f20', road: '#5c5654', curb: '#b8481c', lights: true, rain: 0, wet: 0.55, fog: 0.013, mist: '#5a4038', light: 1.35,
      mood: { sky: '#4a2620', above: '#8d8288', below: '#6a3c28', sun: '#ffb890', ambient: 1.7, power: 2.2 },
      air: { top: '#0e0a10', middle: '#2c1618', horizon: '#7a3e2a', sun: '#ff9a5a', ridge: '#1c1214', tall: 1, clouds: 0.8, night: 0.75, city: 0, high: 0.1 },
    },
    points: [[0, 0], [500, 60], [900, -140], [1300, -60], [1400, 300], [1100, 480], [1200, 800], [1600, 900], [1700, 1260], [1300, 1420], [900, 1240], [820, 860], [520, 700], [200, 860], [260, 1200], [-60, 1380], [-400, 1200], [-420, 780], [-160, 520], [-440, 260], [-300, 20]],
  },
];

export const TRACKS: Track[] = SOURCES.map(({ points, ...track }) => {
  const line = buildLine(points);
  const length = line.reduce((sum, point, i) => {
    const next = line[(i + 1) % line.length]!;
    return sum + distance(point.x, point.y, next.x, next.y);
  }, 0);
  return { ...track, line, length };
});

export const getTrack = (id: string): Track => TRACKS.find((track) => track.id === id) ?? TRACKS[0]!;
