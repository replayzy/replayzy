import { createCanvasGame } from '@/game-kit';
import { LEVELS } from './levels';
import { createStage } from '@/game-kit/three';
import { BAG } from './bag';
import { GranPremioCaracolScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 820, height: 600 }, portrait: { width: 460, height: 740 } },
  background: '#fbe3a6',
  font: '\'Ranchers\'',
  gesture: 'drag',
  voice: { wave: 'triangle', pitch: 0.9 },
  music: {
    bpm: 118, root: 130.8, scale: [0, 2, 4, 5, 7, 9, 11],
    bass: '0...4...3...4...0...4...4...0...',
    lead: '4.4.5.4.2...0...2.2.4.2.1.......4.4.5.7.9...7...5.4.2.1.0.......',
    drum: 'x...x...x...x...',
  },
  keys: { Space: 'tap', Enter: 'item', ShiftLeft: 'item', KeyE: 'item', ArrowUp: 'item', ArrowLeft: 'left', ArrowRight: 'right', KeyA: 'left', KeyD: 'right' },
  levels: { noun: 'Carrera', unlock: 'sequential', scoring: 'stars', items: LEVELS.map(({ id, name }) => ({ id, name })) },
  bag: BAG,
  stage: createStage,
  showcase: (api) => new GranPremioCaracolScene(api, true),
  create: (api) => new GranPremioCaracolScene(api),
});
