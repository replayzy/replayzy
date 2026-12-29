import { Color, DepthTexture, GLSL3, HalfFloatType, LinearFilter, Material, Matrix4, Mesh, NearestFilter, NoToneMapping, PCFShadowMap, RepeatWrapping, ShaderMaterial, Vector2, Vector3, WebGL3DRenderTarget, WebGLRenderTarget, WebGLRenderer } from 'three';
import type { IUniform, Texture } from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import type { Stage } from '@/game-kit/types';
import { AIR, QUAD_VERTEX, SKY_FRAGMENT } from './air';
import { CLOUD_FRAGMENT, NOISE_FRAGMENT, WEATHER_FRAGMENT } from './clouds';
import type { SkyWorld } from './world';

const SLOW_FRAME = 25;
const LEVELS = [
  { ratio: 1.6, clouds: 0.5, steps: 96, blur: 12, samples: 4, trees: 1 },
  { ratio: 1.2, clouds: 0.45, steps: 72, blur: 8, samples: 4, trees: 0.6 },
  { ratio: 1, clouds: 0.38, steps: 54, blur: 6, samples: 2, trees: 0.35 },
  { ratio: 0.75, clouds: 0.34, steps: 40, blur: 5, samples: 0, trees: 0.18 },
] as const;
const GLOWS = 5;

const VIEW_VERTEX = `out vec2 at; out vec3 ray; uniform mat4 unproject; uniform vec3 uEye0;
  void main() { at = uv; vec4 p = unproject * vec4(position.xy, 1., 1.); ray = p.xyz / p.w - uEye0; gl_Position = vec4(position.xy, 0., 1.); }`;

/** Une cielo, aire y nubes con lo que ya está pintado. */
const JOIN = `
  uniform sampler2D tColor, tDepth, tCloud, tCloudInfo;
  uniform vec3 fwd; uniform vec2 planes, small; uniform float stars;
  in vec2 at; in vec3 ray;
  layout(location = 0) out vec4 oColor;
  float hash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  void main() {
    vec3 d = normalize(ray);
    vec4 c = texture(tColor, at);
    float z = texture(tDepth, at).r;
    float view = planes.x * planes.y / (planes.y - z * (planes.y - planes.x));
    float far = view / dot(d, fwd);
    vec3 col;
    if (z >= 1.) {
      far = 60000.;
      col = skyAt(d);
      float mu = dot(d, uSun);
      float disc = mix(.99996, .99990, step(.5, uNight));
      col += uSunColor * (smoothstep(disc - .00003, disc + .00001, mu) * mix(160., 7., uNight) + pow(max(mu, 0.), 900.) * .5 * (1. - uNight * .85));
      if (uNight > .2 && d.y > 0.) {
        vec3 g = d * 190.; vec3 id = floor(g); vec3 f = fract(g) - .5;
        float s = hash(id);
        vec3 o = (vec3(hash(id + 3.), hash(id + 7.), hash(id + 11.)) - .5) * .6;
        col += step(.988, s) * smoothstep(.14, .0, length(f - o)) * (s - .986) * 90. * smoothstep(0., .25, d.y) * uNight * mix(vec3(.7, .8, 1.), vec3(1., .85, .7), hash(id + 5.));
      }
    } else {
      vec3 p = uEye + d * far;
      vec3 clear = airPath(uEye, p, far);
      col = c.rgb * clear + airGlow(d) * (1. - clear);
    }
    // Las nubes van a menos resolución: se elige el vecino que está a la misma distancia.
    vec2 g = at / small - .5, b = floor(g), f = g - b;
    vec4 sum = vec4(0.); float total = 0.;
    for (int i = 0; i < 4; i++) {
      vec2 o = vec2(i & 1, i >> 1);
      vec2 uv = (b + o + .5) * small;
      float w = mix(1. - f.x, f.x, o.x) * mix(1. - f.y, f.y, o.y) + 1e-3;
      w *= 1. / (1e-3 + abs(texture(tCloudInfo, uv).g - far) / far);
      sum += texture(tCloud, uv) * w; total += w;
    }
    sum /= total;
    col = col * sum.a + sum.rgb;
    oColor = vec4(col, z >= 1. ? 1. : c.a);
  }`;

/** Desenfoque de movimiento: cada punto se estira hacia donde estaba en el fotograma anterior. El avión propio queda nítido. */
const SMEAR = (taps: number) => `
  uniform sampler2D tColor, tDepth; uniform vec3 fwd, eye; uniform vec2 planes; uniform mat4 past; uniform float amount, frame;
  in vec2 at; in vec3 ray;
  layout(location = 0) out vec4 oColor;
  float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
  void main() {
    vec4 c = texture(tColor, at);
    float z = texture(tDepth, at).r;
    vec3 d = normalize(ray);
    float far = min(planes.x * planes.y / (planes.y - z * (planes.y - planes.x)) / dot(d, fwd), 50000.);
    vec4 q = past * vec4(eye + d * far, 1.);
    vec2 v = (at - (q.xy / q.w * .5 + .5)) * amount * step(0., q.w);
    float size = length(v);
    v *= min(1., .05 / max(size, 1e-5));
    float world = smoothstep(.4, .9, c.a);
    if (size < 4e-4 || world <= 0.) { oColor = c; return; }
    vec3 sum = c.rgb; float total = 1.;
    float j = grain(gl_FragCoord.xy + frame) - .5;
    for (int i = 0; i < ${taps}; i++) {
      vec2 uv = at + v * ((float(i) + .5 + j) / ${taps}. - .5);
      vec4 s = texture(tColor, clamp(uv, vec2(.001), vec2(.999)));
      float w = smoothstep(.4, .9, s.a);
      sum += min(s.rgb, vec3(60.)) * w; total += w;
    }
    oColor = vec4(mix(c.rgb, sum / total, world), 1.);
  }`;

const GLOW_DOWN = `varying vec2 at; uniform sampler2D tColor; uniform vec2 texel; uniform float cut;
  vec3 s(float x, float y) { return min(texture2D(tColor, at + texel * vec2(x, y)).rgb, vec3(90.)); }
  void main() {
    vec3 a = s(-1., -1.) + s(1., -1.) + s(-1., 1.) + s(1., 1.);
    vec3 b = s(-2., -2.) + s(2., -2.) + s(-2., 2.) + s(2., 2.);
    vec3 e = s(0., -2.) + s(-2., 0.) + s(2., 0.) + s(0., 2.);
    vec3 c = a * .125 + b * .03125 + e * .0625 + s(0., 0.) * .125;
    if (cut > 0.) { float l = max(c.r, max(c.g, c.b)); c *= max(0., l - cut) / max(l, 1e-4); c /= 1. + max(c.r, max(c.g, c.b)) * .03; }
    gl_FragColor = vec4(max(c, 0.), 1.);
  }`;
const GLOW_UP = `varying vec2 at; uniform sampler2D tColor, tMore; uniform vec2 texel; uniform float mixing;
  vec3 s(float x, float y) { return texture2D(tMore, at + texel * vec2(x, y)).rgb; }
  void main() {
    vec3 c = s(-1., -1.) + s(1., -1.) + s(-1., 1.) + s(1., 1.) + 2. * (s(0., -1.) + s(-1., 0.) + s(1., 0.) + s(0., 1.)) + 4. * s(0., 0.);
    gl_FragColor = vec4(texture2D(tColor, at).rgb + c / 16. * mixing, 1.);
  }`;

/** Revelado: exposición, resplandor, curva de película, etalonaje, viñeta y grano. */
const DEVELOP = `varying vec2 at; uniform sampler2D tColor, tGlow; uniform vec2 size; uniform float exposure, glow, saturation, seed, hurt; uniform vec3 shades, lights;
  vec3 film(vec3 c) {
    c = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777) * c;
    c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .432951) + .238081);
    return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * c, 0., 1.);
  }
  float speck(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed) * 43758.5453); }
  void main() {
    vec3 c = texture2D(tColor, at).rgb;
    c = mix(c, texture2D(tGlow, at).rgb, glow) * exposure;
    c = film(c * 1.35);
    float l = dot(c, vec3(.2126, .7152, .0722));
    c = mix(vec3(l), c, saturation);
    c *= mix(shades, lights, smoothstep(.02, .8, l));
    c = mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c));
    vec2 d = (at - .5) * vec2(min(1.2, size.x / size.y), 1.);
    float edge = dot(d, d);
    c *= 1. - .42 * smoothstep(.12, .95, edge * 1.5);
    c = mix(c, vec3(.42, .02, .01) * (.4 + l), hurt * smoothstep(.1, .8, edge * 1.7));
    c += (speck(gl_FragCoord.xy) - .5) * .014;
    gl_FragColor = vec4(c, 1.);
  }`;

/** Suaviza los bordes que quedan dentados donde el relieve corta el cielo. */
const SMOOTH = `varying vec2 at; uniform sampler2D tColor; uniform vec2 texel;
  float luma(vec3 c) { return dot(c, vec3(.299, .587, .114)); }
  void main() {
    vec3 m = texture2D(tColor, at).rgb;
    float a = luma(texture2D(tColor, at + texel * vec2(-.5, -.5)).rgb), b = luma(texture2D(tColor, at + texel * vec2(.5, -.5)).rgb);
    float c = luma(texture2D(tColor, at + texel * vec2(-.5, .5)).rgb), d = luma(texture2D(tColor, at + texel * vec2(.5, .5)).rgb), l = luma(m);
    float low = min(l, min(min(a, b), min(c, d))), high = max(l, max(max(a, b), max(c, d)));
    gl_FragColor = vec4(m, 1.);
    if (high - low < max(.045, high * .11)) return;
    vec2 way = vec2(-((a + b) - (c + d)), (a + c) - (b + d));
    way = clamp(way / (min(abs(way.x), abs(way.y)) + max((a + b + c + d) * .03, .008)), -8., 8.) * texel;
    vec3 near = .5 * (texture2D(tColor, at - way / 6.).rgb + texture2D(tColor, at + way / 6.).rgb);
    vec3 wide = near * .5 + .25 * (texture2D(tColor, at - way * .5).rgb + texture2D(tColor, at + way * .5).rgb);
    float w = luma(wide);
    gl_FragColor.rgb = w < low || w > high ? near : wide;
  }`;

type Uniforms = Record<string, IUniform>;

/** Pintor del juego: relieve y ciudad, aire y nubes, partículas, movimiento y revelado. */
export function createSkyStage(canvas: HTMLCanvasElement): Stage {
  const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  renderer.toneMapping = NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.autoClear = false;
  const quad = new FullScreenQuad();
  const half = { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false } as const;
  const targets: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(item: T) => {
    targets.push(item);
    return item;
  };
  const pass = (fragmentShader: string, uniforms: Uniforms = {}) => keep(new ShaderMaterial({ vertexShader: QUAD_VERTEX, fragmentShader, uniforms, depthTest: false, depthWrite: false }));
  const paint = (material: Material, target: WebGLRenderTarget | null, layer = 0) => {
    quad.material = material;
    renderer.setRenderTarget(target, layer);
    quad.render(renderer);
  };

  // Ruido de las nubes: se pinta una vez, rebanada a rebanada.
  const noise = keep(new WebGL3DRenderTarget(96, 96, 96, { depthBuffer: false }));
  Object.assign(noise.texture, { wrapS: RepeatWrapping, wrapT: RepeatWrapping, wrapR: RepeatWrapping, minFilter: LinearFilter, magFilter: LinearFilter });
  const slicer = pass(NOISE_FRAGMENT, { slice: { value: 0 } });
  for (let i = 0; i < 96; i++) {
    slicer.uniforms.slice!.value = (i + 0.5) / 96;
    paint(slicer, noise as unknown as WebGLRenderTarget, i);
  }
  const map = keep(new WebGLRenderTarget(512, 512, { depthBuffer: false, wrapS: RepeatWrapping, wrapT: RepeatWrapping }));
  paint(pass(WEATHER_FRAGMENT), map);
  const sky = keep(new WebGLRenderTarget(256, 192, half));
  const skyPass = pass(SKY_FRAGMENT, { height: { value: 0 }, haze: { value: 1 }, power: { value: 20 }, night: { value: 0 } });

  let shown: SkyWorld | null = null;
  let level = 0;
  let [slow, last, frame, fresh] = [0, 0, 0, true];
  let size = { width: 1, height: 1 };
  const scene = keep(new WebGLRenderTarget(1, 1, { ...half, depthBuffer: true, samples: 4, depthTexture: new DepthTexture(1, 1) }));
  const joined = keep(new WebGLRenderTarget(1, 1, half));
  const smeared = keep(new WebGLRenderTarget(1, 1, half));
  const clouds = [0, 1].map(() => {
    const target = keep(new WebGLRenderTarget(1, 1, { ...half, count: 2 }));
    target.textures[1]!.minFilter = target.textures[1]!.magFilter = NearestFilter;
    return target;
  });
  const downs = Array.from({ length: GLOWS }, () => keep(new WebGLRenderTarget(1, 1, half)));
  const ups = Array.from({ length: GLOWS - 1 }, () => keep(new WebGLRenderTarget(1, 1, half)));

  const camera: Uniforms = {
    unproject: { value: new Matrix4() }, uEye0: { value: new Vector3() }, fwd: { value: new Vector3() }, planes: { value: new Vector2() },
    past: { value: new Matrix4() }, frame: { value: 0 },
  };
  let cloudPass: ShaderMaterial | null = null;
  let joinPass: ShaderMaterial | null = null;
  let smearPass: ShaderMaterial | null = null;
  const down = pass(GLOW_DOWN, { tColor: { value: null }, texel: { value: new Vector2() }, cut: { value: 0 } });
  const up = pass(GLOW_UP, { tColor: { value: null }, tMore: { value: null }, texel: { value: new Vector2() }, mixing: { value: 0.85 } });
  const develop = pass(DEVELOP, { tColor: { value: null }, tGlow: { value: null }, size: { value: new Vector2(1, 1) }, exposure: { value: 1 }, glow: { value: 0.12 }, saturation: { value: 1 }, seed: { value: 0 }, hurt: { value: 0 }, shades: { value: new Color() }, lights: { value: new Color() } });
  const final = keep(new WebGLRenderTarget(1, 1, { depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter }));
  const smooth = pass(SMOOTH, { tColor: { value: final.texture }, texel: { value: new Vector2() } });
  const view3 = (fragmentShader: string, uniforms: Uniforms) => new ShaderMaterial({ glslVersion: GLSL3, vertexShader: VIEW_VERTEX, fragmentShader, uniforms: { ...camera, ...uniforms }, depthTest: false, depthWrite: false });

  const apply = () => {
    const q = LEVELS[level]!;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.ratio));
    renderer.setSize(size.width, size.height, false);
    const { x: w, y: h } = renderer.getDrawingBufferSize(new Vector2());
    if (scene.samples !== q.samples) {
      scene.samples = q.samples;
      scene.dispose();
    }
    for (const target of [scene, joined, smeared, final]) target.setSize(w, h);
    for (const target of clouds) target.setSize(Math.max(1, Math.round(w * q.clouds)), Math.max(1, Math.round(h * q.clouds)));
    downs.forEach((target, i) => target.setSize(Math.max(1, w >> (i + 1)), Math.max(1, h >> (i + 1))));
    ups.forEach((target, i) => target.setSize(Math.max(1, w >> (i + 1)), Math.max(1, h >> (i + 1))));
    (develop.uniforms.size!.value as Vector2).set(w, h);
    (smooth.uniforms.texel!.value as Vector2).set(1 / w, 1 / h);
    fresh = true;
  };

  /** Primera vez que se ve un mundo: cielo, relieve y texturas se calculan en la tarjeta gráfica. */
  const open = (world: SkyWorld) => {
    shown?.dispose();
    shown = world;
    const { air, weather } = world;
    air.uNoise.value = noise.texture;
    air.uWeather.value = map.texture;
    air.uSky.value = sky.texture;
    Object.assign(skyPass.uniforms, { height: { value: Math.asin(air.uSun.value.y) }, haze: { value: weather.haze }, power: { value: 20 * weather.power }, night: { value: weather.night } });
    paint(skyPass, sky);
    for (const old of [cloudPass, joinPass, smearPass]) old?.dispose();
    const q = LEVELS[level]!;
    cloudPass = view3(AIR + CLOUD_FRAGMENT(q.steps), { ...air, tDepth: { value: scene.depthTexture }, tPast: { value: null }, tPastInfo: { value: null }, dense: { value: weather.dense }, keep: { value: 0 }, texel: { value: new Vector2() }, pastEye: { value: new Vector3() } });
    joinPass = view3(AIR + JOIN, { ...air, tColor: { value: scene.texture }, tDepth: { value: scene.depthTexture }, tCloud: { value: null }, tCloudInfo: { value: null }, small: { value: new Vector2() }, stars: { value: 0 } });
    smearPass = view3(SMEAR(q.blur), { tColor: { value: joined.texture }, tDepth: { value: scene.depthTexture }, eye: air.uEye, amount: { value: 0 } });
    world.prepare(renderer, paint);
    world.detail(q.trees);
    fresh = true;
  };

  const past = new Matrix4();
  const now = new Matrix4();
  return {
    resize(width, height) {
      size = { width, height };
      apply();
    },
    render(next, moving) {
      const world = next as SkyWorld;
      if (shown !== world) open(world);
      const { camera: eye, air, weather } = world;
      const time = performance.now();
      const gap = time - last;
      last = time;
      frame = (frame + 1) % 64;

      eye.updateMatrixWorld();
      now.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse);
      if (fresh || world.cut) past.copy(now);
      (camera.unproject!.value as Matrix4).copy(now).invert();
      (camera.uEye0!.value as Vector3).copy(eye.position);
      air.uEye.value.copy(eye.position);
      eye.getWorldDirection(camera.fwd!.value as Vector3);
      (camera.planes!.value as Vector2).set(eye.near, eye.far);
      (camera.past!.value as Matrix4).copy(past);
      camera.frame!.value = frame;

      // 1. Lo sólido.
      renderer.setRenderTarget(scene);
      renderer.setClearColor(0x000000, 1);
      renderer.clear();
      renderer.render(world.scene, eye);
      // 2. Nubes, a menos resolución.
      const [target, old] = [clouds[frame & 1]!, clouds[(frame + 1) & 1]!];
      Object.assign(cloudPass!.uniforms, { tPast: { value: old.textures[0] }, tPastInfo: { value: old.textures[1] } });
      cloudPass!.uniforms.keep!.value = fresh || world.cut ? 0 : 0.88;
      paint(cloudPass!, target);
      // 3. Aire, cielo y nubes juntos.
      const join = joinPass!.uniforms;
      join.tCloud!.value = target.textures[0];
      join.tCloudInfo!.value = target.textures[1];
      (join.small!.value as Vector2).set(1 / target.width, 1 / target.height);
      paint(joinPass!, joined);
      // 4. Fuego, humo y estelas, que se cortan solos contra lo sólido.
      world.effects(scene.depthTexture as Texture, target.textures[0]!, target.textures[1]!, joined.width, joined.height);
      renderer.setRenderTarget(joined);
      renderer.render(world.fx, eye);
      // 5. Movimiento.
      let image: Texture = joined.texture;
      if (world.blur > 0 && !fresh && !world.cut && moving) {
        smearPass!.uniforms.amount!.value = world.blur * Math.min(2, 16.7 / Math.max(4, gap));
        paint(smearPass!, smeared);
        image = smeared.texture;
      }
      // 6. Resplandor.
      let from = image;
      let [w, h] = [joined.width, joined.height];
      downs.forEach((to, i) => {
        down.uniforms.tColor!.value = from;
        (down.uniforms.texel!.value as Vector2).set(1 / w, 1 / h);
        down.uniforms.cut!.value = i ? 0 : 0.9 / weather.exposure;
        paint(down, to);
        from = to.texture;
        [w, h] = [to.width, to.height];
      });
      let more: Texture = downs[GLOWS - 1]!.texture;
      for (let i = GLOWS - 2; i >= 0; i--) {
        up.uniforms.tColor!.value = downs[i]!.texture;
        up.uniforms.tMore!.value = more;
        (up.uniforms.texel!.value as Vector2).set(1 / downs[i + 1]!.width, 1 / downs[i + 1]!.height);
        paint(up, ups[i]!);
        more = ups[i]!.texture;
      }
      // 7. Revelado.
      const { uniforms } = develop;
      uniforms.tColor!.value = image;
      uniforms.tGlow!.value = more;
      uniforms.exposure!.value = weather.exposure * world.flash;
      uniforms.saturation!.value = weather.saturation;
      uniforms.seed!.value = frame / 7;
      uniforms.hurt!.value = world.hurt;
      (uniforms.shades!.value as Color).set(weather.shades).convertLinearToSRGB();
      (uniforms.lights!.value as Color).set(weather.lights).convertLinearToSRGB();
      paint(develop, final);
      paint(smooth, null);

      past.copy(now);
      fresh = false;
      world.cut = false;
      if (!moving || gap > 250) return;
      slow = gap > SLOW_FRAME ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 40 && level < LEVELS.length - 1) {
        level += 1;
        slow = 0;
        apply();
        const q = LEVELS[level]!;
        cloudPass!.fragmentShader = AIR + CLOUD_FRAGMENT(q.steps);
        smearPass!.fragmentShader = SMEAR(q.blur);
        cloudPass!.needsUpdate = smearPass!.needsUpdate = true;
        world.detail(q.trees);
        if (level === LEVELS.length - 1) renderer.shadowMap.enabled = false;
      }
    },
    dispose() {
      shown?.dispose();
      for (const item of [...targets, cloudPass, joinPass, smearPass]) item?.dispose();
      quad.dispose();
      renderer.dispose();
    },
  };
}

/** Suelta de la memoria lo que ya no se va a ver. */
export function release(root: { traverse(visit: (item: unknown) => void): void }) {
  root.traverse((item) => {
    if (!(item instanceof Mesh)) return;
    item.geometry.dispose();
    for (const material of [item.material].flat()) if (material instanceof Material) material.dispose();
    if ('dispose' in item) (item as unknown as { dispose(): void }).dispose();
  });
}
