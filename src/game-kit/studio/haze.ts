import { Color, HalfFloatType, Matrix4, ShaderMaterial, Vector3, Vector4, WebGLRenderTarget } from 'three';
import type { DepthTexture, PerspectiveCamera, WebGLRenderer } from 'three';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';

const LAMPS = 8;
/** Niebla con volumen: densidad, altura a la que se disipa y luces que la atraviesan. */
export class Haze {
  density = 0.02;
  /** Metros delante de la cámara donde no hay niebla: junta las muestras donde importa. */
  start = 0;
  /** Metros que tarda en aclararse hacia arriba. */
  height = 5;
  readonly color = new Color('#8899aa');
  readonly sun = new Color('#000000');
  readonly toSun = new Vector3(0, 1, 0);
  /** Desplazamiento del aire, para que la niebla se quede atrás al avanzar. */
  readonly drift = new Vector3();
  /** Suelo desde el que se mide la altura. */
  level = 0;
  readonly spots = Array.from({ length: LAMPS }, () => new Vector4());
  readonly ways = Array.from({ length: LAMPS }, () => new Vector4());
  readonly tints = Array.from({ length: LAMPS }, () => new Color());
  private used = 0;

  begin() {
    this.used = 0;
  }
  /** Luz dentro de la niebla. `cone` es el coseno del ángulo: -1 alumbra hacia todos lados. */
  lamp(x: number, y: number, z: number, color: string, power: number, reach: number, way: readonly [number, number, number] = [0, -1, 0], cone = -1) {
    if (this.used >= LAMPS || power <= 0) return;
    const size = Math.hypot(...way) || 1;
    this.spots[this.used]!.set(x, y, z, reach);
    this.ways[this.used]!.set(way[0] / size, way[1] / size, way[2] / size, cone);
    this.tints[this.used]!.set(color).multiplyScalar(power);
    this.used += 1;
  }
  get count() {
    return this.used;
  }
}

const COVER = 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0., 1.); }';

/** Recorre el aire de cada punto de la imagen, a media resolución, y lo funde con la escena. */
export class HazePass extends Pass {
  haze: Haze | null = null;
  camera: PerspectiveCamera | null = null;
  private readonly air = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
  private readonly march = new ShaderMaterial({
    depthTest: false, depthWrite: false, defines: { LAMPS },
    uniforms: {
      depth: { value: null as DepthTexture | null }, back: { value: new Matrix4() }, eye: { value: new Vector3() }, color: { value: new Color() }, sun: { value: new Color() }, toSun: { value: new Vector3() }, drift: { value: new Vector3() },
      density: { value: 0 }, start: { value: 0 }, height: { value: 1 }, level: { value: 0 }, seed: { value: 0 }, count: { value: 0 }, spots: { value: [] as Vector4[] }, ways: { value: [] as Vector4[] }, tints: { value: [] as Color[] },
    },
    vertexShader: COVER,
    fragmentShader: `uniform sampler2D depth; uniform mat4 back; uniform vec3 eye, color, sun, toSun, drift; uniform float density, start, height, level, seed; uniform int count; uniform vec4 spots[LAMPS], ways[LAMPS]; uniform vec3 tints[LAMPS]; varying vec2 at;
      float hash(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      float soft(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
      void main() {
        vec4 end = back * vec4(at * 2. - 1., texture2D(depth, at).r * 2. - 1., 1.);
        vec3 ray = end.xyz / end.w - eye;
        float far = length(ray); ray /= far; far = min(far, 120.);
        float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy + seed * 5.588, vec2(.06711056, .00583715))));
        float mu = dot(ray, toSun);
        float phase = .09 + .5 * pow(max(mu, 0.), 6.) + 1.6 * pow(max(mu, 0.), 48.);
        vec3 light = vec3(0.); float clear = 1., last = min(start, far);
        for (int i = 0; i < STEPS; i++) {
          float t = (float(i) + jitter) / float(STEPS); t = min(start, far) + max(far - start, 0.) * t * t;
          float span = max(t - last, .001); last = t;
          vec3 p = eye + ray * t;
          vec3 q = (p + drift) * vec3(.075, .2, .075);
          float thick = density * exp(-max(p.y - level, 0.) / height) * (.25 + 1.5 * smoothstep(.25, .8, soft(q) * .68 + soft(q * 2.7 + 8.) * .32));
          vec3 lit = color + sun * phase;
          for (int k = 0; k < LAMPS; k++) { if (k >= count) break;
            vec3 to = p - spots[k].xyz; float d = length(to) + .001;
            float beam = ways[k].w < -.99 ? 1. : smoothstep(ways[k].w, mix(ways[k].w, 1., .55), dot(to / d, ways[k].xyz));
            lit += tints[k] * beam / (1. + d * d * .12) * smoothstep(spots[k].w, 0., d); }
          float gone = exp(-thick * span);
          light += clear * lit * (1. - gone); clear *= gone;
        }
        gl_FragColor = vec4(light, clear);
      }`,
  });
  private readonly blend = new ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: { tDiffuse: { value: null as unknown }, air: { value: this.air.texture }, texel: { value: new Vector3() } }, vertexShader: COVER,
    fragmentShader: `uniform sampler2D tDiffuse, air; uniform vec3 texel; varying vec2 at;
      void main() { vec4 a = vec4(0.); for (int x = -1; x <= 2; x++) for (int y = -1; y <= 2; y++) a += texture2D(air, at + (vec2(float(x), float(y)) - .5) * texel.xy) / 16.; vec4 c = texture2D(tDiffuse, at); gl_FragColor = vec4(c.rgb * a.a + a.rgb, 1.); }`,
  });
  private readonly quad = new FullScreenQuad(this.march);

  /** `before` es una pasada previa que ya ha cambiado de lienzo: la profundidad buena es la que ella leyó. */
  constructor(private readonly before: { enabled: boolean; depth: DepthTexture | null }) {
    super();
    this.steps(14);
  }
  steps(count: number) {
    this.march.defines.STEPS = count;
    this.march.needsUpdate = true;
  }
  override setSize(width: number, height: number) {
    this.air.setSize(Math.max(1, Math.round(width / 2)), Math.max(1, Math.round(height / 2)));
    this.blend.uniforms.texel!.value.set(2 / width, 2 / height, 0);
  }
  override render(renderer: WebGLRenderer, write: WebGLRenderTarget, read: WebGLRenderTarget) {
    const { haze, camera, march, quad } = this;
    if (!haze || !camera) return;
    const { uniforms } = march;
    uniforms.depth!.value = this.before.enabled ? this.before.depth : read.depthTexture;
    (uniforms.back!.value as Matrix4).copy(camera.matrixWorld).multiply(camera.projectionMatrixInverse);
    (uniforms.eye!.value as Vector3).copy(camera.position);
    for (const key of ['color', 'sun', 'toSun', 'drift', 'density', 'start', 'height', 'level', 'count', 'spots', 'ways', 'tints'] as const) uniforms[key]!.value = haze[key];
    uniforms.seed!.value = Math.floor(performance.now() / 16) % 64;
    quad.material = march;
    renderer.setRenderTarget(this.air);
    quad.render(renderer);
    this.blend.uniforms.tDiffuse!.value = read.texture;
    quad.material = this.blend;
    renderer.setRenderTarget(this.renderToScreen ? null : write);
    quad.render(renderer);
  }
  override dispose() {
    for (const item of [this.air, this.march, this.blend, this.quad]) item.dispose();
  }
}
