import { createCanvasGame } from '@/game-kit';
import { BotarinScene } from './scene';

export default createCanvasGame({
  view: { landscape: { width: 760, height: 660 }, portrait: { width: 500, height: 760 } },
  background: '#1c1238',
  create: (api) => new BotarinScene(api),
});
