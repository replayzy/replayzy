import { createCanvasGame } from '@/game-kit';
import { LEVELS } from './levels';
import { createStudioStage } from '@/game-kit/studio';
import { BAG } from './bag';
import { MuseoDeNocheScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 820, height: 600 }, portrait: { width: 460, height: 760 } },
  background: '#14151b',
  look: 'studio',
  font: "'Barlow Condensed'",
  gesture: 'tap',
  calm: false,
  voice: { wave: 'sine', pitch: 0.8 },
  music: {
    bpm: 72, root: 98, scale: [0, 2, 3, 5, 7, 8, 10],
    bass: '0.......4.......5.......4.......',
    lead: '7.......9...8...7.......4.......5.......7...5...4...............',
  },
  keys: { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down', Space: 'wait', Enter: 'wait', KeyP: 'hint' },
  levels: { noun: 'Sala', unlock: 'sequential', scoring: 'stars', items: LEVELS.map(({ id, name }) => ({ id, name })) },
  bag: BAG,
  stage: createStudioStage,
  showcase: (api) => new MuseoDeNocheScene(api, true),
  create: (api) => new MuseoDeNocheScene(api),
});
