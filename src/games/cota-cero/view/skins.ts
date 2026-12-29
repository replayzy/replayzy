import { LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, ShaderMaterial, WebGLArrayRenderTarget } from 'three';
import type { WebGLRenderTarget } from 'three';
import { QUAD_VERTEX } from './air';
import { TILE_NOISE } from './clouds';
import type { Paint } from './world';

/** Capas de material del suelo, en este orden. */
export const LAYERS = { rock: 0, grass: 1, gravel: 2, snow: 3, canopy: 4, paving: 5, waves: 6 } as const;
const COUNT = 7;

/** Texturas PBR hechas en la tarjeta gráfica: color y aspereza en una, relieve y oclusión en otra. */
const SKIN = /* glsl */`
  varying vec2 at; uniform float layer, side;
  ${TILE_NOISE}
  float n2(vec2 p, float f, int n) { return pfbm(vec3(p, .5), f, n) * .5 + .5; }
  float w2(vec2 p, float f) { return worley(vec3(p, .5), f); }
  float crest(vec2 p, float f, int n) { float a = 1., s = 0., t = 0.; for (int i = 0; i < n; i++) { float v = 1. - abs(perlin(vec3(p, .5) * f, f)) * 2.; s += v * v * a; t += a; f *= 2.; a *= .55; } return s / t; }
  float rise(vec2 p) {
    if (layer < .5) { vec2 q = p + .035 * vec2(n2(p, 5., 3), n2(p.yx, 5., 3)); float s = n2(vec2(q.x, q.y), 3., 5); float ledge = abs(fract(q.y * 9. + s * 2.6) - .5) * 2.; return crest(q, 4., 7) * .62 + smoothstep(.1, .7, ledge) * .2 + w2(q, 9.) * .22; }
    if (layer < 1.5) return n2(p, 22., 5) * .5 + n2(p, 5., 4) * .25 + w2(p, 40.) * .3;
    if (layer < 2.5) return max(w2(p, 26.) * .8, w2(p + .37, 48.) * .62) + n2(p, 6., 5) * .25;
    if (layer < 3.5) return n2(p + n2(p, 4., 3) * .06, 5., 6) * .6 + n2(p, 60., 2) * .08;
    if (layer < 4.5) { float a = w2(p, 13.), b = w2(p + .21, 21.); return max(smoothstep(.45, 1., a), smoothstep(.5, 1., b) * .8) * .8 + n2(p, 50., 3) * .16; }
    if (layer < 5.5) return n2(p, 70., 2) * .2 + n2(p, 6., 5) * .12;
    return n2(p + n2(p, 4., 2) * .08, 6., 6) * .7 + crest(p + .3, 5., 5) * .5;
  }
  void main() {
    vec2 p = at;
    float h = rise(p), e = 1. / 1024.;
    if (side > .5) {
      float dx = rise(p + vec2(e, 0.)) - rise(p - vec2(e, 0.)), dy = rise(p + vec2(0., e)) - rise(p - vec2(0., e));
      float k = layer < .5 ? 34. : layer < 1.5 ? 16. : layer < 2.5 ? 18. : layer < 3.5 ? 14. : layer < 4.5 ? 20. : layer < 5.5 ? 10. : 26.;
      vec2 n = -vec2(dx, dy) * k;
      n /= sqrt(1. + dot(n, n));
      gl_FragColor = vec4(n * .5 + .5, clamp(.35 + h * .8, 0., 1.), clamp(h, 0., 1.));
      return;
    }
    vec3 c; float r = .9;
    float big = n2(p, 3., 5), fine = n2(p + .5, 90., 2);
    if (layer < .5) { c = mix(vec3(.105, .1, .095), vec3(.36, .34, .315), smoothstep(.2, .95, h)); c = mix(c, vec3(.27, .22, .17), smoothstep(.5, .75, big) * .45); c *= .82 + .36 * fine; r = .82 + .1 * fine; }
    else if (layer < 1.5) { c = mix(vec3(.035, .05, .016), vec3(.13, .15, .05), smoothstep(.25, .85, h)); c = mix(c, vec3(.2, .17, .085), smoothstep(.52, .74, big) * .6); c *= .8 + .4 * fine; r = .95; }
    else if (layer < 2.5) { c = mix(vec3(.13, .115, .095), vec3(.42, .385, .33), smoothstep(.35, 1., h)); c *= .8 + .4 * fine; r = .92; }
    else if (layer < 3.5) { c = mix(vec3(.7, .76, .84), vec3(.9, .92, .94), smoothstep(.2, .7, h)); r = .62 + .2 * fine; }
    else if (layer < 4.5) { c = mix(vec3(.008, .014, .007), vec3(.05, .072, .026), smoothstep(.12, .85, h)); c = mix(c, vec3(.075, .075, .025), smoothstep(.55, .8, big) * .45); r = .93; }
    else if (layer < 5.5) { c = vec3(.9 + .2 * (big - .5)) * (.86 + .28 * fine); r = .88; }
    else { c = vec3(h); r = .1; }
    gl_FragColor = vec4(sqrt(clamp(c, 0., 1.)), r);
  }
`;

export interface Skins { color: WebGLArrayRenderTarget; bumps: WebGLArrayRenderTarget }
let made: { owner: Paint; skins: Skins } | null = null;
/** Se pintan una vez por lienzo y se aprovechan en todas las misiones. */
export function paintSkins(paint: Paint): Skins {
  if (made?.owner === paint) return made.skins;
  const target = (size: number) => {
    const item = new WebGLArrayRenderTarget(size, size, COUNT, { depthBuffer: false });
    Object.assign(item.texture, { wrapS: RepeatWrapping, wrapT: RepeatWrapping, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8 });
    return item;
  };
  const material = new ShaderMaterial({ vertexShader: QUAD_VERTEX, fragmentShader: SKIN, uniforms: { layer: { value: 0 }, side: { value: 0 } }, depthTest: false, depthWrite: false });
  const skins = { color: target(1024), bumps: target(1024) };
  for (const [side, item] of [skins.color, skins.bumps].entries()) for (let layer = 0; layer < COUNT; layer++) {
    material.uniforms.layer!.value = layer;
    material.uniforms.side!.value = side;
    paint(material, item as unknown as WebGLRenderTarget, layer);
  }
  material.dispose();
  made = { owner: paint, skins };
  return skins;
}
