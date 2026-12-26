import type { Mood } from '@/game-kit/three';
import { distance } from '@/game-kit/math';

/** Paisaje de un circuito: cada uno corre en un sitio distinto. */
export interface Look {
  prop: 'tree' | 'cactus' | 'pine' | 'house' | 'palm' | 'maple' | 'tower' | 'lava';
  mood: Mood;
  ground: string;
  /** Manchas del suelo. */
  patch: string;
  road: string;
  curb: string;
  /** Montes del fondo. */
  hill: string;
  /** Farolas encendidas en los bordes. */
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
      prop: 'tree', ground: '#7fbf4d', patch: '#93cf5f', road: '#565b70', curb: '#e63329', hill: '#6aa84f',
      mood: { sky: '#9fdcf5', above: '#ffffff', below: '#8fae6a', sun: '#fff3d0', ambient: 1.9, power: 2.7 },
    },
    points: [[0, 0], [500, -20], [1000, 0], [1330, 160], [1360, 480], [1080, 640], [760, 540], [420, 520], [140, 660], [-220, 600], [-360, 300], [-260, 80]],
  },
  {
    id: 'bahia', name: 'Bahía', hint: 'Curvas largas junto al mar', width: 170, pace: 0.9,
    look: {
      prop: 'palm', ground: '#f2d79a', patch: '#f8e4b4', road: '#5b6278', curb: '#15a3a3', hill: '#3fa7a0',
      mood: { sky: '#7fdcf0', above: '#ffffff', below: '#d8b98a', sun: '#fff2c4', ambient: 1.9, power: 2.8 },
    },
    points: [[0, 0], [600, 0], [1100, -60], [1500, 100], [1560, 480], [1260, 700], [900, 560], [560, 700], [200, 900], [-240, 820], [-380, 420], [-260, 80]],
  },
  {
    id: 'colmillo', name: 'Colmillo', hint: 'Horquillas y frenos', width: 155, pace: 0.93,
    look: {
      prop: 'cactus', ground: '#e79a4f', patch: '#f0ad66', road: '#6b4a4a', curb: '#d9481c', hill: '#c4683f',
      mood: { sky: '#ffcf9a', above: '#ffeed8', below: '#b06a4a', sun: '#ffe2b0', ambient: 1.8, power: 2.7 },
    },
    points: [[0, 0], [420, 0], [760, -120], [1080, -20], [1130, 280], [860, 400], [620, 330], [420, 480], [560, 760], [420, 980], [120, 940], [40, 660], [-60, 420], [-340, 380], [-420, 120], [-250, -40]],
  },
  {
    id: 'otono', name: 'Hojarasca', hint: 'Subidas, bajadas y hojas', width: 150, pace: 0.96,
    look: {
      prop: 'maple', ground: '#a9a14a', patch: '#c2b257', road: '#595468', curb: '#e08a1e', hill: '#b5703a',
      mood: { sky: '#f6d8b0', above: '#fff1dc', below: '#8a6a4a', sun: '#ffe0a8', ambient: 1.8, power: 2.5 },
    },
    points: [[0, 0], [420, -60], [760, -280], [1120, -260], [1320, 40], [1140, 340], [780, 300], [560, 520], [800, 780], [720, 1080], [340, 1140], [80, 900], [120, 560], [-160, 380], [-360, 600], [-640, 520], [-660, 180], [-360, 20]],
  },
  {
    id: 'serpentina', name: 'Serpentina', hint: 'Derrape tras derrape', width: 150, pace: 0.99,
    look: {
      prop: 'pine', ground: '#eaf3f9', patch: '#ffffff', road: '#5d6f86', curb: '#2f7de1', hill: '#b9d2e6',
      mood: { sky: '#cfe8f7', above: '#ffffff', below: '#a9bfd8', sun: '#fff8e4', ambient: 1.9, power: 2.3 },
    },
    points: [[0, 0], [380, -80], [640, 120], [900, -80], [1180, 60], [1420, -60], [1700, 80], [1760, 380], [1500, 520], [1180, 420], [920, 620], [1100, 900], [860, 1080], [560, 940], [500, 640], [220, 480], [-60, 640], [-340, 520], [-360, 160], [-220, 10]],
  },
  {
    id: 'centro', name: 'Centro', hint: 'Esquinas de noventa grados', width: 172, pace: 1.02,
    look: {
      prop: 'tower', ground: '#8d94a8', patch: '#9aa2b6', road: '#4a4f63', curb: '#ffc233', hill: '#8f9cc4',
      mood: { sky: '#b8c8f0', above: '#ffffff', below: '#8a86a8', sun: '#ffe9d0', ambient: 1.9, power: 2.4 },
    },
    points: [[0, 0], [500, 0], [880, 0], [1000, 120], [1000, 480], [1120, 600], [1480, 600], [1600, 720], [1600, 1000], [1480, 1120], [720, 1120], [600, 1000], [600, 540], [480, 420], [20, 420], [-120, 300], [-120, 120]],
  },
  {
    id: 'medianoche', name: 'Medianoche', hint: 'Estrecho y con farolas', width: 125, pace: 1.05,
    look: {
      prop: 'house', ground: '#2f4274', patch: '#38508a', road: '#2a3050', curb: '#ffc233', hill: '#27356a', lights: true,
      mood: { sky: '#1c2350', above: '#a9b3ff', below: '#3a3468', sun: '#c4ccff', ambient: 1.7, power: 1.2 },
    },
    points: [[0, 0], [460, 20], [820, -140], [1180, -60], [1300, 240], [1060, 420], [1180, 700], [1480, 820], [1440, 1120], [1100, 1180], [820, 980], [780, 660], [540, 440], [260, 520], [240, 820], [20, 1000], [-280, 900], [-300, 560], [-420, 300], [-300, 60]],
  },
  {
    id: 'crater', name: 'Cráter', hint: 'El más largo. Y el más caliente', width: 165, pace: 1.09,
    look: {
      prop: 'lava', ground: '#4a2f3a', patch: '#5c3844', road: '#2c2630', curb: '#ff6a2b', hill: '#3a2029', lights: true,
      mood: { sky: '#5a2338', above: '#ffb59a', below: '#6a2430', sun: '#ffb070', ambient: 1.9, power: 2 },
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
