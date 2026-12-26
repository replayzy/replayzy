export type Spot = readonly [number, number];
export type TowerKind = 'pistol' | 'bucket' | 'fan' | 'jelly' | 'catapult' | 'parasol';
/** `c` cangrejo, `r` rápido, `e` ermitaño, `g` gaviota, `l` lata, `p` pulpo, `k` rey cangrejo. */
export type BugKind = 'c' | 'r' | 'e' | 'g' | 'l' | 'p' | 'k';

export interface Beach {
  id: string;
  name: string;
  /** 0 mañana, 1 atardecer, 2 noche. */
  hour: 0 | 1 | 2;
  /** Esquinas de cada camino en una cuadrícula de 12×7. Se entra por la primera y el castillo está en la última. */
  paths: readonly (readonly Spot[])[];
  /** Casillas con rocas: no se construye. */
  rocks: readonly Spot[];
  shells: number;
  /** Cuánto aguantan los bichos aquí. */
  tough: number;
  waves: readonly string[];
}

/** Las torres se presentan de una en una, para no abrumar el primer día. */
export const UNLOCK: Record<TowerKind, number> = { pistol: 1, bucket: 1, fan: 2, jelly: 4, catapult: 6, parasol: 8 };

export const LEVELS: readonly Beach[] = [
  { id: '1', name: 'Cala Chica', hour: 0, paths: [[[0, 3], [4, 3], [4, 1], [8, 1], [8, 4], [11, 4]]], rocks: [[1, 1], [10, 1]], shells: 120, tough: 0.9, waves: ['ccc', 'ccccc', 'ccrccr', 'ccrrcc', 'ccrrccrcrr'] },
  { id: '2', name: 'Playa Larga', hour: 0, paths: [[[0, 1], [10, 1], [10, 3], [1, 3], [1, 5], [11, 5]]], rocks: [[5, 2], [6, 6], [11, 0]], shells: 130, tough: 1, waves: ['cccc', 'crcrcr', 'ccccccc', 'eecc', 'rrrrrrrr', 'eeccrrcce'] },
  { id: '3', name: 'La Bahía', hour: 0, paths: [[[0, 5], [3, 5], [3, 1], [6, 1], [6, 5], [9, 5], [9, 2], [11, 2]]], rocks: [[1, 2], [8, 0]], shells: 140, tough: 1.1, waves: ['ccccc', 'rrrrrr', 'cgcgc', 'rrccrrcc', 'eegge', 'crcrgrcrgr', 'eecceeccegg'] },
  { id: '4', name: 'Dos Rocas', hour: 0, paths: [[[0, 2], [2, 2], [2, 5], [5, 5], [5, 2], [8, 2], [8, 5], [11, 5]]], rocks: [[3, 3], [7, 4], [10, 3]], shells: 150, tough: 1.2, waves: ['cccccc', 'rrcrrc', 'ecece', 'gggggg', 'cccceeccc', 'rererger', 'eeeeccccrr', 'eeggrrkcc'] },
  { id: '5', name: 'Marea Alta', hour: 1, paths: [[[0, 6], [2, 6], [2, 0], [5, 0], [5, 4], [8, 4], [8, 1], [11, 1]]], rocks: [[3, 2], [10, 5], [0, 1]], shells: 160, tough: 1.35, waves: ['ccrccr', 'rrrrrr', 'lcclcc', 'rrggccccggrr', 'eeeee', 'clreclre', 'rrrrgggrrrrr', 'eeelllcc', 'ellerrkerecc'] },
  { id: '6', name: 'El Muelle', hour: 1, paths: [[[0, 1], [6, 1], [6, 3], [11, 3]], [[0, 5], [6, 5], [6, 3], [11, 3]]], rocks: [[3, 3], [9, 0], [9, 6]], shells: 190, tough: 1.4, waves: ['cccccc', 'crcrcrcr', 'ggccggcc', 'eceece', 'lrlrlr', 'rrrrrrrrrr', 'eeggeegg', 'llccllccee', 'kccrrggcc'] },
  { id: '7', name: 'Isla Caracola', hour: 1, paths: [[[0, 0], [11, 0], [11, 6], [2, 6], [2, 2], [8, 2], [8, 4], [5, 4]]], rocks: [[6, 3], [0, 4], [10, 3]], shells: 230, tough: 1.45, waves: ['cccccc', 'rrrrrrr', 'cecece', 'pccpcc', 'gggggggg', 'llrrllrr', 'peepeepe', 'rrrrrrrrrrrr', 'kpccpcc', 'eeplleepkrr'] },
  { id: '8', name: 'Las Dunas', hour: 1, paths: [[[0, 3], [2, 3], [2, 1], [5, 1], [5, 5], [7, 5], [7, 1], [10, 1], [10, 4], [11, 4]]], rocks: [[3, 3], [8, 3], [0, 6], [11, 0]], shells: 250, tough: 1.45, waves: ['ccccccc', 'rrgrrgrrg', 'lclclc', 'peepee', 'rrrrrrrrrrr', 'ggggllgggg', 'eeeeeepp', 'crlcrlcrlg', 'kppcccc', 'rrrrggggllll', 'keeppkrr'] },
  { id: '9', name: 'Luna Llena', hour: 2, paths: [[[0, 3], [3, 3], [3, 0], [9, 0], [9, 3], [11, 3]], [[0, 3], [3, 3], [3, 6], [9, 6], [9, 3], [11, 3]]], rocks: [[6, 3], [1, 1], [1, 5]], shells: 330, tough: 1.1, waves: ['cccccccc', 'rrrrrrrr', 'ecgecgecg', 'llllll', 'pprrrrpp', 'ggggggggg', 'eelleellpp', 'rrrrrrrrrrrrrr', 'kkcccccc', 'plplplgggg', 'kreprrleccc'] },
  { id: '10', name: 'Cueva Azul', hour: 2, paths: [[[0, 6], [10, 6], [10, 4], [1, 4], [1, 2], [10, 2], [10, 0], [4, 0]]], rocks: [[5, 3], [3, 5], [8, 1], [0, 0]], shells: 330, tough: 1.35, waves: ['cccccccc', 'rrrrrrrrr', 'eeeeee', 'glglglgl', 'ppccccpp', 'rrrrllllrrrr', 'eeeeppeeee', 'gggggggggggg', 'kccllkcc', 'rrrrrrpprrrrrr', 'eellppkkgg'] },
  { id: '11', name: 'Tormenta', hour: 2, paths: [[[0, 0], [4, 0], [4, 2], [8, 2], [8, 5], [11, 5]], [[0, 6], [4, 6], [4, 4], [6, 4], [6, 5], [11, 5]]], rocks: [[2, 3], [10, 2], [9, 0]], shells: 350, tough: 1.35, waves: ['ccccrrrr', 'gggggggg', 'llccllccll', 'eepeepee', 'rrrrrrrrrrrrrr', 'kccccgggg', 'pllpllpll', 'eeeeeeeegg', 'rrlrrlrrlrrl', 'kpkpcccc', 'ggggggggllllll', 'kekepprrrrrk'] },
  { id: '12', name: 'El Gran Castillo', hour: 2, paths: [[[0, 1], [3, 1], [3, 5], [6, 5], [6, 1], [9, 1], [9, 3], [11, 3]], [[0, 5], [3, 5], [6, 5], [9, 5], [9, 3], [11, 3]]], rocks: [[1, 3], [4, 3], [7, 3], [11, 6]], shells: 380, tough: 1.4, waves: ['ccccccccc', 'rrrrgggg', 'eleleleg', 'pprrrrrrpp', 'kccccc', 'llllllllgg', 'eeeeppeeee', 'gggggggggggg', 'kkrrrrrrrr', 'plepleple', 'rrrrrrrrrrrrrrrrrr', 'kkppeellgg', 'kkkeeeepplll'] },
];
