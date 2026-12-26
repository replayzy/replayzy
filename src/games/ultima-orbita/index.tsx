import { createCanvasGame } from '@/game-kit';
import { OrbitScene } from './scene';

export default createCanvasGame({
  view: { landscape: { width: 760, height: 620 }, portrait: { width: 500, height: 720 } },
  background: '#0b0d18',
  keys: { Space: 'launch', ArrowUp: 'launch', KeyW: 'launch', Enter: 'launch' },
  create: (api) => new OrbitScene(api),
});
