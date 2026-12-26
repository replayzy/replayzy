import { distance } from '@/game-kit/math';

/** Paisaje de un circuito: cada uno corre en un sitio distinto. */
export interface Look {
  prop: 'tree' | 'cactus' | 'pine' | 'lamp';
  ground: string;
  /** Manchas del suelo. */
  patch: string;
  road: string;
  curb: string;
  /** Tono claro y oscuro del decorado. */
  light: string;
  dark: string;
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
  /** Tiempos de medalla en segundos: oro, plata y bronce. */
  medals: [number, number, number];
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
    id: 'herradura', name: 'Herradura', hint: 'Rápido y amable', width: 170, 
    look: { prop: 'tree', ground: '#8cc152', patch: '#9dce62', road: '#4a4f63', curb: '#e63329', light: '#4fa04c', dark: '#357a3c' },
    medals: [27, 30, 37],
    points: [[0, 0], [500, -20], [1000, 0], [1330, 160], [1360, 480], [1080, 640], [760, 540], [420, 520], [140, 660], [-220, 600], [-360, 300], [-260, 80]],
  },
  {
    id: 'colmillo', name: 'Colmillo', hint: 'Horquillas y frenos', width: 155, 
    look: { prop: 'cactus', ground: '#f2b25c', patch: '#f7c478', road: '#6b4a4a', curb: '#d9481c', light: '#4f9a6b', dark: '#2f6f4c' },
    medals: [33, 38, 46],
    points: [[0, 0], [420, 0], [760, -120], [1080, -20], [1130, 280], [860, 400], [620, 330], [420, 480], [560, 760], [420, 980], [120, 940], [40, 660], [-60, 420], [-340, 380], [-420, 120], [-250, -40]],
  },
  {
    id: 'serpentina', name: 'Serpentina', hint: 'Derrape tras derrape', width: 150, 
    look: { prop: 'pine', ground: '#e3eef4', patch: '#f6fbfd', road: '#5d6f86', curb: '#2f7de1', light: '#3f8a7c', dark: '#27635d' },
    medals: [40, 46, 58],
    points: [[0, 0], [380, -80], [640, 120], [900, -80], [1180, 60], [1420, -60], [1700, 80], [1760, 380], [1500, 520], [1180, 420], [920, 620], [1100, 900], [860, 1080], [560, 940], [500, 640], [220, 480], [-60, 640], [-340, 520], [-360, 160], [-220, 10]],
  },
  {
    id: 'medianoche', name: 'Medianoche', hint: 'Estrecho y sin luces', width: 125, 
    look: { prop: 'lamp', ground: '#26365f', patch: '#2d4070', road: '#1b2138', curb: '#ffc233', light: '#ffd97a', dark: '#141b33' },
    medals: [42, 49, 62],
    points: [[0, 0], [460, 20], [820, -140], [1180, -60], [1300, 240], [1060, 420], [1180, 700], [1480, 820], [1440, 1120], [1100, 1180], [820, 980], [780, 660], [540, 440], [260, 520], [240, 820], [20, 1000], [-280, 900], [-300, 560], [-420, 300], [-300, 60]],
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
