import { createCanvasGame } from '@/game-kit';
import { LEVELS } from './levels';
import { createStudioStage } from '@/game-kit/studio';
import { BAG } from './bag';
import { AlunizajeScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 900, height: 620 }, portrait: { width: 460, height: 740 } },
  background: '#050506',
  look: 'studio',
  font: '\'Josefin Sans\'',
  gesture: 'steer',
  calm: false,
  voice: { wave: 'square', pitch: 0.7 },
  music: {
    bpm: 70, root: 65.4, scale: [0, 2, 3, 5, 7, 8, 10],
    bass: '0.......5.......3.......4.......',
    lead: '....7.......9.......6...4.......',
    drum: 'x...............',
  },
  keys: { ArrowUp: 'up', KeyW: 'up', Space: 'up', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' },
  levels: { noun: 'Zona', unlock: 'sequential', scoring: 'stars', items: LEVELS.map(({ id, name }) => ({ id, name })) },
  bag: BAG,
  stage: createStudioStage,
  showcase: (api) => new AlunizajeScene(api, true),
  create: (api) => new AlunizajeScene(api),
});
