import { ACESFilmicToneMapping, Color, DepthTexture, HalfFloatType, Material, Mesh, PCFShadowMap, PMREMGenerator, Points, ShaderMaterial, Vector2, WebGLRenderer, WebGLRenderTarget } from 'three';
import type { Object3D, Scene } from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type { Stage } from '../types';
import { World } from '../three/world';
import { ContactPass } from './contact';
import type { Contact } from './contact';
import { HazePass } from './haze';
import type { Haze } from './haze';
import type { Mirror } from './mirror';

const SLOW_FRAME = 27;

/** Revelado de la imagen, como en una foto: luz, resplandor, viñeta y grano. */
export interface Look { exposure: number; bloom: number; threshold: number; vignette: number; grain: number; contrast: number; saturation: number;
  /** Etalonaje: tinte de las sombras y de las luces. */
  shades?: string; lights?: string }
const NEUTRAL: Look = { exposure: 1, bloom: 0.25, threshold: 1, vignette: 0.35, grain: 0.03, contrast: 1.04, saturation: 1 };

/** Mundo con materiales reales. `surroundings` es lo que se refleja en ellos; cambia `reflection` para rehacerlo. */
export class StudioWorld extends World {
  surroundings: Scene | null = null;
  reflection = 0;
  look: Look = NEUTRAL;
  /** Suelo mojado que refleja la escena, y niebla con volumen. */
  mirror: Mirror | null = null;
  haze: Haze | null = null;
  /** Sombras de contacto en rincones y apoyos. */
  contact: Contact | null = null;
  /** Lo que saldrá pronto: sus materiales se preparan en segundo plano para que no dé un tirón. */
  readonly soon: Object3D[] = [];
}

const GRADE = {
  uniforms: { tDiffuse: { value: null }, vignette: { value: 0 }, grain: { value: 0 }, contrast: { value: 1 }, saturation: { value: 1 }, seed: { value: 0 }, shades: { value: new Color('#ffffff') }, lights: { value: new Color('#ffffff') } },
  vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float vignette, grain, contrast, saturation, seed; uniform vec3 shades, lights; varying vec2 at;
    float speck(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed) * 43758.5453); }
    void main() {
      vec3 c = texture2D(tDiffuse, at).rgb;
      c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, saturation);
      float l = dot(c, vec3(.2126, .7152, .0722));
      c *= mix(shades, lights, smoothstep(0., .85, l));
      c = (c - .5) * contrast + .5;
      vec2 d = at - .5;
      c *= 1. - vignette * smoothstep(.18, .82, dot(d, d) * 2.2);
      c += (speck(gl_FragCoord.xy) - .5) * grain;
      gl_FragColor = vec4(c, 1.);
    }`,
};

function release(world: StudioWorld) {
  world.mirror?.dispose();
  for (const root of [world.scene, world.surroundings]) root?.traverse((item) => {
    if (!(item instanceof Mesh || item instanceof Points)) return;
    item.geometry.dispose();
    for (const material of [item.material].flat()) if (material instanceof Material) material.dispose();
    if ('dispose' in item) (item as unknown as { dispose(): void }).dispose();
  });
}

/** Pintor para los juegos con acabado de estudio. Si el dispositivo va justo, quita efectos antes que velocidad. */
export function createStudioStage(canvas: HTMLCanvasElement): Stage {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  // En la web no: preguntar por errores obliga a esperar a la gráfica cada vez que sale un material nuevo.
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = ACESFilmicToneMapping;
  const composer = new EffectComposer(renderer, new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4, depthTexture: new DepthTexture(1, 1) }));
  const bloom = new UnrealBloomPass(new Vector2(1, 1), 0.25, 0.5, 1);
  const grade = new ShaderPass(new ShaderMaterial(GRADE));
  const pass = new RenderPass(new World({ mood: { sky: '#000', above: '#000', below: '#000', sun: '#000', ambient: 0, power: 0 }, near: 1, far: 2 }).scene, null!);
  const contact = new ContactPass();
  const haze = new HazePass(contact);
  for (const step of [pass, contact, haze, bloom, new OutputPass(), grade]) composer.addPass(step);
  const pmrem = new PMREMGenerator(renderer);
  let shown: StudioWorld | null = null;
  let mirror: WebGLRenderTarget | null = null;
  let reflected = -1;
  let [quality, slow, last] = [0, 0, 0];
  let size = { width: 1, height: 1 };

  const apply = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, [2, 1.35, 1][quality]!);
    renderer.setPixelRatio(ratio);
    renderer.setSize(size.width, size.height, false);
    composer.setPixelRatio(ratio);
    composer.setSize(size.width, size.height);
  };
  return {
    resize(width, height) {
      size = { width, height };
      apply();
    },
    render(next, moving) {
      const world = next as StudioWorld;
      if (shown !== world) {
        if (shown) release(shown);
        shown = world;
        reflected = -1;
      }
      if (world.surroundings && reflected !== world.reflection) {
        mirror?.dispose();
        mirror = pmrem.fromScene(world.surroundings, 0.02, 0.1, 500);
        world.scene.environment = mirror.texture;
        reflected = world.reflection;
      }
      const { look } = world;
      renderer.toneMappingExposure = look.exposure;
      const buffer = renderer.getDrawingBufferSize(new Vector2()).y;
      world.scene.traverse((item) => {
        if (item instanceof Points && item.material instanceof ShaderMaterial && item.material.uniforms.tall) item.material.uniforms.tall.value = buffer;
      });
      world.mirror?.render(renderer, world.scene, world.camera, [1, 0.6, 0][quality]!);
      const coming = world.soon.pop();
      if (coming) {
        if (quality < 2) renderer.setRenderTarget(composer.readBuffer);
        // Si falla, ya se prepararán al salir en pantalla.
        void renderer.compileAsync(coming, world.camera, world.scene).catch(() => {});
        renderer.setRenderTarget(null);
      }
      if (quality < 2) {
        Object.assign(contact, { contact: world.contact, camera: world.camera, enabled: quality === 0 && world.contact !== null });
        Object.assign(haze, { haze: world.haze, camera: world.camera, enabled: world.haze !== null });
        pass.scene = world.scene;
        pass.camera = world.camera;
        Object.assign(bloom, { strength: look.bloom, threshold: look.threshold });
        const { uniforms } = grade.material as ShaderMaterial;
        uniforms.vignette!.value = look.vignette;
        uniforms.grain!.value = look.grain;
        uniforms.contrast!.value = look.contrast;
        uniforms.saturation!.value = look.saturation;
        (uniforms.shades!.value as Color).set(look.shades ?? '#ffffff').convertLinearToSRGB();
        (uniforms.lights!.value as Color).set(look.lights ?? '#ffffff').convertLinearToSRGB();
        uniforms.seed!.value = (performance.now() % 1000) / 100;
        composer.render();
      } else renderer.render(world.scene, world.camera);
      const now = performance.now();
      const gap = now - last;
      last = now;
      if (!moving || gap > 250) return;
      slow = gap > SLOW_FRAME ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 45 && quality < 2) {
        quality += 1;
        slow = 0;
        haze.steps(8);
        if (quality === 2) renderer.shadowMap.enabled = false;
        apply();
      }
    },
    dispose() {
      if (shown) release(shown);
      mirror?.dispose();
      pmrem.dispose();
      composer.dispose();
      renderer.dispose();
    },
  };
}
