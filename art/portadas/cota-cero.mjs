/**
 * Portada de Cota Cero: el propio juego, con la cámara puesta donde interesa.
 *
 *     npm run dev:es -- --port 5299     (en otra ventana)
 *     PLAYWRIGHT=<carpeta de playwright> node art/portadas/cota-cero.mjs
 */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright');
const SHOT = {
  "level": "3",
  "fov": 42,
  "eye": [
    1056,
    302.6,
    1518
  ],
  "look": [
    1044,
    301.4,
    1500
  ],
  "up": [
    0,
    1,
    0
  ],
  "jets": [
    {
      "kind": "vencejo",
      "at": [
        1050,
        300,
        1500
      ],
      "speed": 170,
      "trail": 0.45,
      "heat": 1.1,
      "yaw": 3.641592653589793,
      "pitch": 0.1,
      "roll": -0.75
    },
    {
      "kind": "alcaudon",
      "speed": 170,
      "trail": 0.35,
      "heat": 1,
      "yaw": 3.641592653589793,
      "pitch": 0.1,
      "roll": -0.75,
      "at": [
        1016,
        307,
        1452
      ]
    }
  ],
  "weather": {
    "sun": [
      8,
      245
    ],
    "exposure": 1.15,
    "cover": 0.5
  }
};

const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
await page.goto('http://localhost:5299/es/');
await page.setContent('<body style="margin:0"><canvas id="c" style="width:1280px;height:800px;display:block"></canvas>');
await page.evaluate(async (s) => {
  const base = '/src/games/cota-cero/';
  const [{ SkyWorld }, { createSkyStage }, { landOf }, { LEVELS }, { PAINTS }] = await Promise.all(['view/world.ts', 'view/stage.ts', 'land.ts', 'levels.ts', 'bag.ts'].map((file) => import(base + file)));
  const level = LEVELS.find(({ id }) => id === s.level);
  const stage = createSkyStage(document.getElementById('c'));
  stage.resize(1280, 800);
  const world = new SkyWorld(landOf(level.zone), { ...level.weather, ...s.weather });
  const Vector = world.camera.position.constructor;
  // Unos fotogramas de vuelo para que haya estelas y las nubes se asienten.
  for (let i = 0; i <= 70; i++) {
    const t = (i - 70) / 60;
    world.begin(20 + t);
    s.jets.forEach((q, k) => {
      const jet = world.jet(`j${k}`, q.kind, PAINTS[q.kind], k === 0);
      const [cp, go] = [Math.cos(q.pitch), q.speed * t];
      jet.group.position.set(q.at[0] - Math.sin(q.yaw) * cp * go, q.at[1] + Math.sin(q.pitch) * go, q.at[2] - Math.cos(q.yaw) * cp * go);
      jet.group.rotation.set(q.pitch, q.yaw, q.roll, 'YXZ');
      jet.group.updateMatrixWorld();
      jet.heat.value = q.heat;
      if (i % 2 === 0) for (const side of [-1, 1]) {
        const tip = new Vector(jet.tips[0] * side, jet.tips[1], jet.tips[2]).applyMatrix4(jet.group.matrixWorld);
        world.tails.feed(k * 2 + (side > 0 ? 1 : 0), tip.x, tip.y, tip.z, q.trail);
      }
    });
    world.aim({ width: 1280, height: 800 }, s.fov, new Vector(...s.eye), new Vector(...s.look), new Vector(...s.up));
    world.light(...s.jets[0].at);
    world.flush();
    stage.render(world, false);
    await new Promise(requestAnimationFrame);
  }
}, SHOT);
const image = await page.screenshot();
await browser.close();
await sharp(image).resize(1280, 800).webp({ quality: 86 }).toFile(fileURLToPath(new URL('../../src/games/cota-cero/cover.webp', import.meta.url)));
