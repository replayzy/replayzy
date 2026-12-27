import { createCanvasGame } from '@/game-kit';
import { createStage } from '@/game-kit/three';
import { BAG } from './bag';
import { BotarinScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 760, height: 660 }, portrait: { width: 500, height: 760 } },
  background: '#fdf9ec',
  font: "'Gochi Hand'",
  gesture: 'swipe',
  voice: { wave: 'triangle', pitch: 1.25 },
  music: {
    bpm: 112, root: 130.8, scale: [0, 2, 4, 7, 9], leadWave: 'triangle',
    bass: '0...2...0...2...3...1...3...2...',
    lead: '5..3.2..3...2...4..3.2..1.......5..3.2..3...5...7..5.4..5.......',
  },
  bag: BAG,
  stage: createStage,
  showcase: (api) => new BotarinScene(api, true),
  create: (api) => new BotarinScene(api),
});
