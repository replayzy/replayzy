import { createCanvasGame } from '@/game-kit';
import { createStage } from '@/game-kit/three';
import { BAG } from './bag';
import { LEVELS } from './rooms';
import { CabezaAbajoScene, MansionShowcase } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 920, height: 580 }, portrait: { width: 470, height: 720 } },
  background: '#160c22',
  font: '\'Griffy\'',
  gesture: 'run',
  voice: { wave: 'triangle', pitch: 0.8 },
  music: {
    bpm: 132, root: 82.4, scale: [0, 2, 3, 5, 7, 8, 11],
    bass: '0.4.0.4.0.4.0.4.5.3.5.3.4.6.4.1.',
    lead: '7.6.7...4.......5.4.5...3.......2.3.4.6.7.9.7.6.7...............',
    drum: 'x.xxx.xxx.xxx.xx',
  },
  levels: { noun: 'Noche', unlock: 'sequential', scoring: 'stars', items: LEVELS.map(({ id, name }) => ({ id, name })) },
  keys: { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'flip', ArrowUp: 'flip', ArrowDown: 'flip', KeyW: 'flip' },
  touchButtons: [
    { action: 'left', label: 'Izquierda', icon: 'left', side: 'left' },
    { action: 'right', label: 'Derecha', icon: 'right', side: 'left' },
    { action: 'flip', label: 'Dar la vuelta', icon: 'up', side: 'right' },
  ],
  bag: BAG,
  stage: createStage,
  showcase: (api) => new MansionShowcase(api),
  create: (api) => new CabezaAbajoScene(api),
});
