import type { LevelSetup, NodeKind, NodeSource, Owner } from './sim';

export const MAP = { width: 1000, height: 600 };

export interface MicelioLevel extends LevelSetup {
  id: string;
  hint: string;
  /** Segundos para lograr 3 y 2 estrellas. */
  times: [number, number];
}

const KIND: Record<string, NodeKind> = { s: 'small', m: 'medium', l: 'large', M: 'mother', e: 'shield' };

/** "x,y,tipo,bando,esporas" separados por espacios. Compacto para retocar mapas a mano. */
function nodes(text: string): NodeSource[] {
  return text.trim().split(/\s+/).map((item) => {
    const [x, y, kind, owner, units] = item.split(',') as [string, string, string, string, string];
    return { x: Number(x), y: Number(y), kind: KIND[kind]!, owner: Number(owner) as Owner, units: Number(units) };
  });
}

const level = (
  id: string, hint: string, think: number, aggression: number, times: [number, number], map: string,
): MicelioLevel => ({ id, hint, think, aggression, times, nodes: nodes(map) });

export const LEVELS: MicelioLevel[] = [
  level('1', 'Arrastra de tu seta a otra', 7, 0, [35, 60],
    '170,300,l,1,24 420,170,s,0,5 420,430,s,0,5 640,300,m,0,8 850,300,m,2,8'),
  level('2', 'Las setas grandes producen más', 5, 0.1, [65, 100],
    '140,300,m,1,20 330,130,m,0,8 330,470,s,0,5 500,300,l,0,18 680,130,s,0,5 680,470,m,0,8 870,300,m,2,16'),
  level('3', 'La seta madre crece el doble', 4.5, 0.2, [75, 115],
    '130,470,m,1,20 330,300,M,0,16 150,150,s,0,5 460,510,s,0,6 540,90,s,0,6 670,300,M,0,16 850,450,s,0,5 870,130,m,2,20'),
  level('4', 'Dos rivales a la vez', 5.2, 0.15, [85, 130],
    '500,510,l,1,24 260,430,s,0,5 740,430,s,0,5 500,300,m,0,12 330,230,s,0,6 670,230,s,0,6 140,110,m,2,16 860,110,m,3,16 500,90,s,0,6'),
  level('5', 'Los escudos aguantan el doble', 4, 0.35, [80, 125],
    '120,300,l,1,24 320,120,m,0,9 320,480,m,0,9 500,300,e,0,12 680,120,m,0,9 680,480,m,0,9 880,300,l,2,24'),
  level('6', 'Reina en el centro', 3.6, 0.4, [75, 120],
    '110,110,m,1,22 120,340,s,1,10 310,220,s,0,6 340,490,m,0,10 500,300,M,0,22 500,80,s,0,6 660,110,m,0,10 690,380,s,0,6 880,260,s,2,10 890,490,m,2,22'),
  level('7', 'Un archipiélago de esporas', 3.4, 0.45, [90, 140],
    '100,300,m,1,24 250,110,s,0,4 250,490,s,0,4 380,300,s,0,6 420,130,m,0,10 420,470,m,0,10 580,130,m,0,10 580,470,m,0,10 620,300,s,0,6 750,110,s,0,4 750,490,s,0,4 900,300,m,2,24'),
  level('8', 'Tres reinos', 5, 0.35, [85, 140],
    '500,520,l,1,36 330,430,m,0,5 670,430,m,0,5 500,320,M,0,20 130,130,m,2,20 300,220,s,0,6 130,330,s,0,6 870,130,m,3,20 700,220,s,0,6 870,330,s,0,6 500,100,m,0,12'),
  level('9', 'Empiezas en desventaja', 3.8, 0.45, [95, 150],
    '120,480,m,1,26 130,240,m,0,9 320,360,s,0,5 330,110,s,0,6 480,500,m,0,10 520,240,e,0,12 680,420,s,0,6 700,110,m,0,9 860,250,s,2,14 880,480,m,2,24'),
  level('10', 'Muralla de escudos', 3.8, 0.45, [75, 125],
    '90,300,l,1,36 270,120,m,0,7 270,480,m,0,7 250,300,s,1,10 480,100,e,0,12 480,300,e,0,14 480,500,e,0,12 700,120,m,0,9 700,480,m,0,9 890,170,m,2,20 890,430,m,2,20'),
  level('11', 'La gran marea', 2.6, 0.65, [100, 170],
    '100,100,m,1,24 100,500,m,1,24 270,300,s,0,6 380,120,m,0,10 380,480,m,0,10 500,300,l,0,26 620,120,m,0,10 620,480,m,0,10 730,300,s,0,6 900,100,m,2,24 900,300,s,2,12 900,500,m,2,24'),
  level('12', 'Solo puede quedar uno', 4, 0.5, [90, 150],
    '500,500,l,1,42 300,500,m,0,5 700,500,m,0,5 500,330,M,0,22 330,330,m,0,10 670,330,m,0,10 120,420,m,0,10 880,420,m,0,10 130,120,m,2,24 340,110,s,0,6 870,120,m,3,24 660,110,s,0,6 500,150,e,0,14'),
];

export const getLevel = (id: string): MicelioLevel => LEVELS.find((item) => item.id === id) ?? LEVELS[0]!;
