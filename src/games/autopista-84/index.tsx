import { createCanvasGame } from '@/game-kit';
import { createStage } from '@/game-kit/three';
import { BAG } from './bag';
import { Autopista84Scene, GarageShowcase } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 820, height: 560 }, portrait: { width: 460, height: 740 } },
  background: '#17131c',
  font: '\'Audiowide\'',
  gesture: 'steer',
  voice: { wave: 'sawtooth', pitch: 0.7 },
  music: {
    bpm: 116, root: 55, scale: [0, 2, 3, 5, 7, 8, 10], bassWave: 'sawtooth', leadWave: 'sawtooth',
    bass: '0.00.00.5.55.55.3.33.33.6.66.66.',
    lead: '7...4...5.4.2...4.......7...9...8...7.5.4...2...4...............',
    drum: 'x...x...x...x...',
  },
  keys: { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowDown: 'brake', KeyS: 'brake', Space: 'nitro', ArrowUp: 'nitro', KeyW: 'nitro' },
  touchButtons: [{ action: 'nitro', label: 'Nitro', icon: 'up', side: 'right' }],
  bag: BAG,
  stage: createStage,
  showcase: (api) => new GarageShowcase(api),
  create: (api) => new Autopista84Scene(api),
});
