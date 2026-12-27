import { BackSide, Color, Mesh, ShaderMaterial, SphereGeometry } from 'three';

export interface Air {
  top: string; middle: string; horizon: string; sun: string;
  /** Color de los montes lejanos y altura. */
  ridge: string; tall: number;
  clouds: number; night: number;
  /** Cuánto del horizonte son edificios. */
  city: number;
  /** Altura del sol, de 0 a 1. */
  high: number;
}
const COLORS = ['top', 'middle', 'horizon', 'sun', 'ridge'] as const;
const LEVELS = ['tall', 'clouds', 'night', 'city', 'high'] as const;

/** Cielo con sol, nubes, estrellas y el perfil del horizonte, todo calculado en la gráfica. */
export class Sky {
  readonly mesh: Mesh;
  private readonly material: ShaderMaterial;
  constructor(radius: number) {
    this.material = new ShaderMaterial({
      side: BackSide, depthWrite: false, fog: false,
      uniforms: { ...Object.fromEntries(COLORS.map((key) => [key, { value: new Color() }])), ...Object.fromEntries(LEVELS.map((key) => [key, { value: 0 }])), yaw: { value: 0 }, time: { value: 0 } },
      vertexShader: 'varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec3 top, middle, horizon, sun, ridge; uniform float tall, clouds, night, city, high, yaw, time; varying vec3 way;
        float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
        float layers(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 6; i++) { s += soft(p) * a; p = p * 2.03 + 17.1; a *= .5; } return s; }
        void main() {
          vec3 w = normalize(way);
          float c0 = cos(yaw), s0 = sin(yaw);
          w = vec3(w.x * c0 - w.z * s0, w.y, w.x * s0 + w.z * c0);
          float h = w.y;
          vec3 c = mix(horizon, middle, smoothstep(0., .2, h));
          c = mix(c, top, smoothstep(.1, .75, h));
          vec3 at = normalize(vec3(-.42, mix(.09, .6, high), -1.));
          float d = max(dot(w, at), 0.);
          c += sun * (pow(d, 7.) * .16 + pow(d, 60.) * .3) * (1. - night * .9);
          c += sun * smoothstep(.99935, .9996, d) * mix(9., 1.4, night);
          if (night > .01) { vec2 g = w.xz / (abs(h) + .35) * 190.; float s = hash(floor(g)); c += night * smoothstep(.02, .3, h) * step(.991, s) * smoothstep(.5, .1, length(fract(g) - .5)) * (s - .988) * 60.; }
          if (h > .0) {
            vec2 p = w.xz / (h + .16) * vec2(1.1, 2.1) + time * .004;
            float n = layers(p + layers(p * .7) * .6);
            float cover = smoothstep(.62 - clouds * .3, .86 - clouds * .16, n) * smoothstep(.015, .16, h) * clouds;
            float lit = clamp(.55 + (n - layers(p + at.xz * .16)) * 3.2, 0., 1.);
            vec3 body = mix(mix(middle, horizon, .45) * .72, mix(vec3(1.), sun, .4) * 1.12, lit);
            c = mix(c, mix(body, middle * .7, night * .9), cover * .85);
          }
          vec2 a = normalize(w.xz);
          for (int i = 0; i < 3; i++) {
            float k = float(i);
            vec2 q = a * (2.4 + k * 1.9) + k * 13.7;
            float n = layers(q * 1.6) - .32;
            float r = (n * .34 + abs(layers(q * 5.) - .5) * .05) * tall * (1. - k * .25) - .004;
            vec3 rock = mix(horizon, ridge, .28 + k * .26);
            rock *= .92 + .2 * layers(q * vec2(20.) + h * 60.);
            c = mix(c, mix(horizon, rock, smoothstep(-.01, .07, h) * .7 + .3), smoothstep(r + .0016, r, h));
          }
          if (city > .01) for (int i = 0; i < 2; i++) {
            float k = float(i);
            float turn = atan(w.x, -w.z) * (34. + k * 22.) + 200.;
            float id = floor(turn);
            float r = (.03 + pow(hash(vec2(id, 3. + k)), 2.4) * .16) * (1. - k * .45) * city;
            float in0 = step(h, r) * step(.04, fract(turn));
            vec2 pane = vec2(fract(turn) * 7., h * 260.);
            float lamp = step(.72, hash(floor(pane) + id * 7.)) * step(.25, fract(pane.x)) * step(.35, fract(pane.y));
            c = mix(c, mix(horizon * .5, ridge, .55 + k * .25) + lamp * vec3(1., .68, .34) * .5 * night, in0);
          }
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new Mesh(new SphereGeometry(radius, 48, 32), this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -10;
  }

  set(a: Air, b: Air, t: number, yaw = 0, time = 0) {
    const { uniforms } = this.material;
    for (const key of COLORS) (uniforms[key]!.value as Color).set(a[key]).lerp(new Color(b[key]), t);
    for (const key of LEVELS) uniforms[key]!.value = a[key] + (b[key] - a[key]) * t;
    uniforms.yaw!.value = yaw;
    uniforms.time!.value = time;
  }
}
