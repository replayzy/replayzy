import { BufferAttribute, BufferGeometry, Color, CustomBlending, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Vector2, Vector3, ZeroFactor } from 'three';
import type { IUniform, Object3D, Texture } from 'three';
import { AIR } from './air';
import type { Air } from './air';

/** Lo que hace falta para que fuego y humo se corten solos contra lo sólido y queden detrás de las nubes. */
export const createDepth = () => ({ tDepth: { value: null as Texture | null }, tCloud: { value: null as Texture | null }, tCloudInfo: { value: null as Texture | null }, uScreen: { value: new Vector2(1, 1) }, uPlanes: { value: new Vector2(1, 2) } });
export type Depth = ReturnType<typeof createDepth>;
const SOFT = /* glsl */`
  uniform sampler2D tDepth, tCloud, tCloudInfo; uniform vec2 uScreen, uPlanes;
  float seen(float away, float soft) {
    vec2 uv = gl_FragCoord.xy / uScreen;
    float z = texture2D(tDepth, uv).r;
    float solid = uPlanes.x * uPlanes.y / (uPlanes.y - z * (uPlanes.y - uPlanes.x));
    float cloud = mix(1., texture2D(tCloud, uv).a, smoothstep(0., 400., away - texture2D(tCloudInfo, uv).r));
    return clamp((solid - away) / soft, 0., 1.) * cloud;
  }`;

const MAX = 14000;
export const PUFF = { smoke: 0, fire: 1, spark: 2, flash: 3, steam: 4 } as const;
export interface Burst {
  kind: keyof typeof PUFF; count: number; at: readonly [number, number, number]; drift?: readonly [number, number, number];
  /** Velocidad de salida en todas direcciones, y cuánto se frena. */
  speed?: number; drag?: number; size: readonly [from: number, to: number]; life: number; color?: string; glow?: number; spread?: number;
}

const paint = new Color();
/**
 * Partículas en GPU: aquí solo se apunta dónde y cuándo nace cada una. Su movimiento (freno, gravedad,
 * remolinos), su tamaño, su luz y su muerte los calcula la tarjeta gráfica en cada fotograma.
 */
export class Sparks {
  readonly mesh: Mesh;
  private readonly birth: InstancedBufferAttribute;
  private readonly push: InstancedBufferAttribute;
  private readonly look: InstancedBufferAttribute;
  private readonly tint: InstancedBufferAttribute;
  private next = 0;
  private fresh = 0;

  constructor(parent: Object3D, private readonly air: Air, depth: Depth) {
    const geometry = new InstancedBufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    const attribute = (name: string, size: number) => {
      const item = new InstancedBufferAttribute(new Float32Array(MAX * size), size).setUsage(DynamicDrawUsage);
      geometry.setAttribute(name, item);
      return item;
    };
    this.birth = attribute('birth', 4);
    this.push = attribute('push', 4);
    this.look = attribute('look', 4);
    this.tint = attribute('tint', 4);
    (this.birth.array as Float32Array).fill(-1e4);
    geometry.instanceCount = MAX;
    this.mesh = new Mesh(geometry, new ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
      uniforms: { ...air, ...depth } as Record<string, IUniform>,
      vertexShader: /* glsl */`
        attribute vec4 birth, push, look, tint;
        varying vec2 vAt; varying vec4 vTint; varying float vAge, vAway, vKind, vSeed, vSize; varying vec3 vSpot;
        ${AIR}
        vec3 swirl(vec3 p) { return vec3(sin(p.y * 1.7 + p.z) + sin(p.z * 2.3), sin(p.z * 1.9 + p.x) * .7, sin(p.x * 1.6 + p.y) + sin(p.y * 2.1)); }
        void main() {
          float t = uTime - birth.w, life = push.w, age = t / life;
          vAt = position.xy; vTint = tint; vAge = age; vKind = floor(look.z); vSeed = fract(look.z) * 8. ;
          if (t < 0. || age >= 1.) { gl_Position = vec4(0., 0., 2., 0.); return; }
          float drag = look.w;
          float reach = (1. - exp(-drag * t)) / drag;
          vec3 p = birth.xyz + push.xyz * reach;
          bool spark = vKind > 1.5 && vKind < 2.5;
          if (spark) p.y -= 9. * t * t; else p.y += (vKind < 1.5 ? 2.2 : .3) * t * t / (1. + t * .4);
          float size = mix(look.x, look.y, 1. - exp(-age * 2.6));
          p += swirl(birth.xyz * .06 + vSeed * 2. + t * .35) * size * .3 * age;
          vSpot = p; vSize = size;
          vec4 v = viewMatrix * vec4(p, 1.);
          if (spark) {
            vec3 way = (viewMatrix * vec4(push.xyz * exp(-drag * t) - vec3(0., 18. * t, 0.), 0.)).xyz;
            vec2 along = normalize(way.xy + 1e-4);
            v.xyz += vec3(along * position.y * (size + length(way.xy) * .018) + vec2(-along.y, along.x) * position.x * size * .35, 0.);
          } else {
            float a = vSeed * 6.28 + t * (fract(vSeed * 3.7) - .5) * .8;
            v.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy * size;
          }
          vAway = -v.z;
          gl_Position = vAway < 3. ? vec4(0., 0., 2., 0.) : projectionMatrix * v;
        }`,
      fragmentShader: /* glsl */`
        precision highp sampler3D;
        varying vec2 vAt; varying vec4 vTint; varying float vAge, vAway, vKind, vSeed, vSize; varying vec3 vSpot;
        uniform sampler3D uNoise;
        ${AIR}${SOFT}
        vec3 ember(float h) { return vec3(1., .32, .06) * smoothstep(0., .4, h) * 2. + vec3(1., .62, .2) * smoothstep(.35, .8, h) * 5. + vec3(1., .85, .6) * smoothstep(.75, 1., h) * 9.; }
        void main() {
          float r = length(vAt);
          if (r > 1.) discard;
          vec3 color; float alpha;
          if (vKind > 1.5 && vKind < 2.5) { float a = exp(-vAt.x * vAt.x * 5.) * (1. - vAt.y * vAt.y) * (1. - vAge); color = vTint.rgb * vTint.a * a; alpha = 0.; }
          else if (vKind > 2.5 && vKind < 3.5) { float a = pow(1. - r, 2.2) * (1. - vAge) * (1. - vAge); color = vTint.rgb * vTint.a * a; alpha = 0.; }
          else {
            vec4 n = texture(uNoise, vec3(vAt * .21 + vSeed * 1.37, vAge * .28 + vSeed * .7));
            float body = smoothstep(1., .15, r + (1. - n.g) * .95 - .3) * (.55 + .9 * n.b);
            float fade = smoothstep(0., .05, vAge) * pow(1. - vAge, vKind > 3.5 ? 1.4 : .8);
            // Bola iluminada por el sol: el humo tiene bulto.
            vec3 side = normalize(vec3(vAt, sqrt(max(0., 1. - r * r)) + .25) + (n.gba - .6) * 1.3);
            vec3 sun = (viewMatrix * vec4(uSun, 0.)).xyz;
            float lit = clamp(dot(side, sun) * .5 + .5, 0., 1.);
            vec3 day = uSunColor * (.03 + .17 * lit * lit) + skyAt(vec3(0., 1., 0.)) * .75;
            color = vTint.rgb * day; alpha = clamp(body * fade * (vKind > 3.5 ? .4 : .92), 0., 1.);
            color *= alpha;
            if (vKind > .5 && vKind < 1.5) {
              float heat = clamp((1.25 - vAge * 2.6) * (.45 + n.g * .8) - r * .45, 0., 1.);
              color = mix(color, ember(heat) * vTint.a * alpha, smoothstep(.02, .3, heat));
            }
          }
          float mask = seen(vAway, max(1., vSize * .6));
          vec3 clear = airPath(uEye, vSpot, vAway);
          color = color * clear + airGlow(normalize(vSpot - uEye)) * (1. - clear) * alpha;
          gl_FragColor = vec4(color * mask, alpha * mask);
        }`,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    parent.add(this.mesh);
  }

  burst({ kind, count, at, drift = [0, 0, 0], speed = 0, drag = 1, size, life, color = '#8a8a8a', glow = 1, spread = 0 }: Burst) {
    paint.set(color);
    const time = this.air.uTime.value;
    for (let i = 0; i < count; i++) {
      const n = this.next;
      this.next = (n + 1) % MAX;
      this.fresh = Math.min(MAX, this.fresh + 1);
      const a = Math.random() * Math.PI * 2;
      const up = Math.random() * 2 - 1;
      const flat = Math.sqrt(1 - up * up);
      const push = speed * (0.35 + Math.random() * 0.65);
      const k = 0.7 + Math.random() * 0.6;
      this.birth.setXYZW(n, at[0] + (Math.random() - 0.5) * spread, at[1] + (Math.random() - 0.5) * spread, at[2] + (Math.random() - 0.5) * spread, time);
      this.push.setXYZW(n, drift[0] + Math.cos(a) * flat * push, drift[1] + up * push, drift[2] + Math.sin(a) * flat * push, life * (0.7 + Math.random() * 0.6));
      this.look.setXYZW(n, size[0] * k, size[1] * k, PUFF[kind] + Math.random() * 0.98, drag);
      this.tint.setXYZW(n, paint.r, paint.g, paint.b, glow);
    }
  }
  /** Manda a la tarjeta gráfica solo las que acaban de nacer. */
  flush() {
    if (!this.fresh) return;
    const from = this.next - this.fresh;
    for (const item of [this.birth, this.push, this.look, this.tint]) {
      item.clearUpdateRanges();
      const n = item.itemSize;
      if (from >= 0) item.addUpdateRange(from * n, this.fresh * n);
      else {
        item.addUpdateRange(0, this.next * n);
        item.addUpdateRange((MAX + from) * n, -from * n);
      }
      item.needsUpdate = true;
    }
    this.fresh = 0;
  }
}

const BEAMS = 400;
/** Trazadoras: rayas de luz que siempre dan la cara a la cámara. */
export class Beams {
  private readonly from;
  private readonly to;
  private readonly tint;
  private readonly geometry = new InstancedBufferGeometry();
  private used = 0;

  constructor(parent: Object3D, air: Air, depth: Depth) {
    const { geometry } = this;
    geometry.setAttribute('position', new BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    this.from = new InstancedBufferAttribute(new Float32Array(BEAMS * 4), 4).setUsage(DynamicDrawUsage);
    this.to = new InstancedBufferAttribute(new Float32Array(BEAMS * 3), 3).setUsage(DynamicDrawUsage);
    this.tint = new InstancedBufferAttribute(new Float32Array(BEAMS * 3), 3).setUsage(DynamicDrawUsage);
    geometry.setAttribute('tail', this.from).setAttribute('head', this.to).setAttribute('tint', this.tint);
    const mesh = new Mesh(geometry, new ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor, uniforms: { ...air, ...depth } as Record<string, IUniform>,
      vertexShader: /* glsl */`attribute vec4 tail; attribute vec3 head, tint; varying vec3 vTint; varying vec2 vAt; varying float vAway;
        void main() {
          vec3 a = (viewMatrix * vec4(tail.xyz, 1.)).xyz, b = (viewMatrix * vec4(head, 1.)).xyz, p = mix(a, b, position.y);
          vec3 side = normalize(cross(b - a, -p));
          p += side * position.x * (tail.w + -p.z * .0011);
          vTint = tint; vAt = position.xy; vAway = -p.z;
          gl_Position = max(a.z, b.z) > -4. ? vec4(0., 0., 2., 0.) : projectionMatrix * vec4(p, 1.);
        }`,
      fragmentShader: `varying vec3 vTint; varying vec2 vAt; varying float vAway; ${SOFT}
        void main() { gl_FragColor = vec4(vTint * exp(-vAt.x * vAt.x * 4.) * smoothstep(0., .7, vAt.y) * seen(vAway, 2.), 0.); }`,
    }));
    mesh.frustumCulled = false;
    mesh.renderOrder = 3;
    parent.add(mesh);
  }
  begin() {
    this.used = 0;
  }
  put(x: number, y: number, z: number, dx: number, dy: number, dz: number, width: number, color: readonly [number, number, number]) {
    if (this.used >= BEAMS) return;
    const n = this.used++;
    this.from.setXYZW(n, x - dx, y - dy, z - dz, width);
    this.to.setXYZ(n, x, y, z);
    this.tint.setXYZ(n, ...color);
  }
  flush() {
    this.geometry.instanceCount = this.used;
    for (const item of [this.from, this.to, this.tint]) item.needsUpdate = true;
  }
}

const LONG = 56;
const TAILS = 24;
/** Estelas de vapor de las puntas de las alas: cintas que se deshacen. */
export class Tails {
  private readonly spots = new Float32Array(TAILS * LONG * 2 * 3);
  private readonly ways = new Float32Array(TAILS * LONG * 2 * 3);
  private readonly looks = new Float32Array(TAILS * LONG * 2 * 3);
  private readonly points: { x: number; y: number; z: number; force: number }[][] = Array.from({ length: TAILS }, () => []);
  private readonly geometry = new BufferGeometry();

  constructor(parent: Object3D, air: Air, depth: Depth) {
    const { geometry } = this;
    const faces: number[] = [];
    for (let t = 0; t < TAILS; t++) for (let i = 0; i < LONG - 1; i++) {
      const a = (t * LONG + i) * 2;
      faces.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    geometry.setIndex(faces);
    for (const [name, array] of [['position', this.spots], ['way', this.ways], ['look', this.looks]] as const) geometry.setAttribute(name, new BufferAttribute(array, 3).setUsage(DynamicDrawUsage));
    const mesh = new Mesh(geometry, new ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, side: 2, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
      uniforms: { ...air, ...depth } as Record<string, IUniform>,
      vertexShader: /* glsl */`attribute vec3 way, look; varying vec3 vLook; varying float vAway;
        void main() {
          vec3 p = (viewMatrix * vec4(position, 1.)).xyz, w = (viewMatrix * vec4(way, 0.)).xyz;
          vec3 side = normalize(cross(w, -p) + 1e-5);
          p += side * look.x * (look.y + -p.z * .0006);
          vLook = look; vAway = -p.z;
          gl_Position = projectionMatrix * vec4(p, 1.);
        }`,
      fragmentShader: /* glsl */`varying vec3 vLook; varying float vAway; ${AIR}${SOFT}
        void main() {
          float a = (1. - vLook.x * vLook.x) * vLook.z * seen(vAway, 1.5) * smoothstep(4., 12., vAway);
          vec3 c = uSunColor * .13 + skyAt(vec3(0., 1., 0.)) * .9;
          gl_FragColor = vec4(c * a, a);
        }`,
    }));
    mesh.frustumCulled = false;
    mesh.renderOrder = 1;
    parent.add(mesh);
  }
  /** Añade un punto a la cinta `n`. `force`: cuánto vapor sale. */
  feed(n: number, x: number, y: number, z: number, force: number) {
    const list = this.points[n]!;
    const last = list[0];
    if (last && Math.hypot(last.x - x, last.y - y, last.z - z) > 260) list.length = 0;
    list.unshift({ x, y, z, force });
    if (list.length > LONG) list.pop();
  }
  clear(n: number) {
    this.points[n]!.length = 0;
  }
  flush() {
    for (let t = 0; t < TAILS; t++) {
      const list = this.points[t]!;
      for (let i = 0; i < LONG; i++) {
        const k = (t * LONG + i) * 2;
        const p = list[Math.min(i, list.length - 1)];
        const q = list[Math.min(i + 1, list.length - 1)] ?? p;
        const o = list[Math.max(0, Math.min(i - 1, list.length - 1))] ?? p;
        for (const side of [0, 1]) {
          const at = (k + side) * 3;
          if (!p || list.length < 3) {
            this.spots.fill(0, at, at + 3);
            this.looks.fill(0, at, at + 3);
            continue;
          }
          this.spots.set([p.x, p.y, p.z], at);
          this.ways.set([o!.x - q!.x, o!.y - q!.y, o!.z - q!.z], at);
          this.looks.set([side ? 1 : -1, 0.1 + i * 0.012, i >= list.length - 1 ? 0 : p.force * (1 - i / (LONG - 1)) ** 1.6 * Math.min(1, i / 2)], at);
        }
      }
    }
    for (const name of ['position', 'way', 'look']) this.geometry.getAttribute(name).needsUpdate = true;
  }
}

/** Llama del motor con sus rombos de choque. */
export const flameMaterial = (depth: Depth, heat: IUniform<number>, air: Air) => new ShaderMaterial({
  transparent: true, depthWrite: false, depthTest: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor, side: 2,
  uniforms: { ...depth, heat, uTime: air.uTime } as Record<string, IUniform>,
  vertexShader: 'varying vec2 vAt; varying float vAway, vFace; uniform float heat; void main() { vAt = uv; vec3 q = position; q.z *= .35 + heat; vec4 p = modelViewMatrix * vec4(q, 1.); vAway = -p.z; vFace = abs(dot(normalize(normalMatrix * normal), normalize(-p.xyz))); gl_Position = projectionMatrix * p; }',
  fragmentShader: `varying vec2 vAt; varying float vAway, vFace; uniform float heat, uTime; ${SOFT}
    void main() {
      float t = vAt.y;
      float rings = .5 + .5 * pow(abs(cos(t * 17. - .4)), 5.) * exp(-t * 1.6) * 2.4;
      float flick = .9 + .1 * sin(uTime * 90. + t * 14.);
      float a = pow(1. - t, 1.7) * smoothstep(0., .06, t) * pow(vFace, 1.6) * rings * flick * heat;
      vec3 c = mix(vec3(1., .42, .13), vec3(.45, .5, 1.), smoothstep(.0, .35, t) * .55);
      gl_FragColor = vec4((c * 5. + vec3(1., .8, .6) * exp(-t * 7.) * 9.) * a * seen(vAway, .4), 0.);
    }`,
});
export const at3 = (v: Vector3) => [v.x, v.y, v.z] as const;
