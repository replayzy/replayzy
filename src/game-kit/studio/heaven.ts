import { BackSide, Color, Mesh, ShaderMaterial, SphereGeometry } from 'three';

/** Bóveda con nubes, y con estrellas y auroras si es de noche. Se ve al fondo y en los reflejos. */
export class Heaven extends Mesh<SphereGeometry, ShaderMaterial> {
  constructor(radius = 95) {
    super(new SphereGeometry(radius, 32, 24), new ShaderMaterial({
      side: BackSide, depthWrite: false,
      uniforms: { top: { value: new Color() }, middle: { value: new Color() }, low: { value: new Color() }, clouds: { value: 0.7 }, aurora: { value: 0 }, time: { value: 0 } },
      vertexShader: 'varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec3 top, middle, low; uniform float aurora, time, clouds; varying vec3 way;
        float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
        float layers(vec2 p) { return soft(p) * .5 + soft(p * 2.1 + 3.) * .27 + soft(p * 4.3 + 7.) * .15 + soft(p * 8.7) * .08; }
        void main() { vec3 w = normalize(way); float h = max(w.y, 0.); vec3 c = mix(middle, top, pow(h, .5)); vec2 p = w.xz / (h + .25);
          c = mix(c, vec3(dot(middle, vec3(.36))) * 1.5, smoothstep(.42, .8, layers(p * 1.6 + time * .01)) * clouds * (1. - abs(aurora)));
          float band = p.y * .9 + sin(p.x * 1.3 + time * .12) * .35 + layers(p * 1.4 + time * .05) * .8;
          float veil = pow(max(0., 1. - abs(fract(band) - .5) * 2.6), 2.) * (.55 + .45 * layers(vec2(p.x * 9., time * .3)));
          c += mix(vec3(.05, .8, .42), vec3(.1, .5, .62), layers(p + 4.)) * veil * max(aurora, 0.) * 2.6 * smoothstep(.02, .2, h);
          vec2 cell = floor(w.xz / (h + .4) * 90.); float star = hash(cell); vec2 spot = fract(w.xz / (h + .4) * 90.) - .5;
          c += vec3(.9, .95, 1.) * step(.985, star) * smoothstep(.3, 0., length(spot)) * abs(aurora) * (.4 + star);
          c = mix(low, c, smoothstep(.0, .16, w.y));
          gl_FragColor = vec4(c, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }`,
    }));
    this.renderOrder = -5;
    this.frustumCulled = false;
  }
  /** `aurora` en negativo deja solo las estrellas. `low` debe ser el color de la niebla para que el horizonte no se corte. */
  paint(top: string, middle: string, low: string | Color, aurora = 0, clouds = 0.7) {
    const { uniforms } = this.material;
    uniforms.top!.value.set(top);
    uniforms.middle!.value.set(middle);
    uniforms.low!.value.set(low);
    uniforms.aurora!.value = aurora;
    uniforms.clouds!.value = clouds;
    return this;
  }
  /** Mezcla dos cielos. */
  blend(a: readonly [string, string, number], b: readonly [string, string, number], t: number, low: Color) {
    const { uniforms } = this.material;
    uniforms.top!.value.set(a[0]).lerp(SPARE.set(b[0]), t);
    uniforms.middle!.value.set(a[1]).lerp(SPARE.set(b[1]), t);
    uniforms.low!.value.copy(low);
    uniforms.aurora!.value = a[2] + (b[2] - a[2]) * t;
  }
  update(time: number) {
    this.material.uniforms.time!.value = time;
  }
}
const SPARE = new Color();
