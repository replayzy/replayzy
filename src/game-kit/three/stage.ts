import { ACESFilmicToneMapping, Mesh, PCFShadowMap, WebGLRenderer } from 'three';
import type { Material } from 'three';
import type { Stage } from '../types';
import type { World } from './world';

const MAX_RATIO = 1.75;
const SLOW_FRAME = 27;

function release(world: World) {
  world.scene.traverse((item) => {
    if (!(item instanceof Mesh)) return;
    item.geometry.dispose();
    for (const material of [item.material].flat() as Material[]) material.dispose();
    if ('dispose' in item) (item as unknown as { dispose(): void }).dispose();
  });
}

/** Pinta los mundos 3D. Si el dispositivo va justo, baja la calidad antes que la velocidad. */
export function createStage(canvas: HTMLCanvasElement): Stage {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  let shown: World | null = null;
  let quality = 0;
  let slow = 0;
  let last = 0;
  let size = { width: 1, height: 1 };

  const apply = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, [MAX_RATIO, 1.25, 1][quality]!);
    renderer.setPixelRatio(ratio);
    renderer.setSize(size.width, size.height, false);
  };
  return {
    resize(width, height) {
      size = { width, height };
      apply();
    },
    render(next, moving) {
      const world = next as World;
      if (shown !== world) {
        if (shown) release(shown);
        shown = world;
      }
      renderer.render(world.scene, world.camera);
      const now = performance.now();
      const gap = now - last;
      last = now;
      if (!moving || gap > 250) return;
      slow = gap > SLOW_FRAME ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 45 && quality < 2) {
        quality += 1;
        slow = 0;
        if (quality === 2) renderer.shadowMap.enabled = false;
        apply();
      }
    },
    dispose() {
      if (shown) release(shown);
      renderer.dispose();
    },
  };
}
