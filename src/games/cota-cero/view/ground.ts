import { BufferGeometry, Color, ConeGeometry, DataTexture, DoubleSide, FloatType, Float32BufferAttribute, HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshStandardMaterial, NearestFilter, RedFormat, RepeatWrapping, ShaderMaterial, WebGLRenderTarget } from 'three';
import type { IUniform, Material, MeshStandardMaterialParameters, WebGLProgramParametersWithUniforms } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BLOCK, CELL, GRID, PERIOD, STREET, TOWN_RADIUS } from '../land';
import type { Land, ZoneId } from '../land';
import { AIR, QUAD_VERTEX } from './air';
import type { Air } from './air';
import type { Skins } from './skins';

/** Alturas del mapa leídas en el vértice. */
export const LAND_GLSL = /* glsl */`
  float landAt(vec2 p) {
    vec2 q = p / ${CELL.toFixed(1)}, i = floor(q), f = q - i;
    ivec2 a = ivec2(i) & ${GRID - 1}, b = (a + 1) & ${GRID - 1};
    return mix(mix(texelFetch(uHeights, a, 0).r, texelFetch(uHeights, ivec2(b.x, a.y), 0).r, f.x), mix(texelFetch(uHeights, ivec2(a.x, b.y), 0).r, texelFetch(uHeights, b, 0).r, f.x), f.y);
  }
`;

interface Hook { vertexHead?: string; normal?: string; place?: string; head?: string; color?: string; rough?: string; metal?: string; bump?: string; glow?: string; occlusion?: string; ego?: boolean; uniforms?: Record<string, IUniform> }
/** Material PBR al aire libre: el sol se apaga tras las montañas y bajo las nubes. */
export function outdoor(air: Air, parameters: MeshStandardMaterialParameters, hook: Hook = {}, make: (p: MeshStandardMaterialParameters) => MeshStandardMaterial = (p) => new MeshStandardMaterial(p)): MeshStandardMaterial {
  const material = make(parameters);
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, air, hook.uniforms);
    const swap = (text: string, pairs: [string, string][]) => pairs.reduce((all, [from, to]) => all.replace(from, to), text);
    shader.vertexShader = swap(shader.vertexShader, [
      ['#include <common>', `#include <common>\nvarying vec3 vWorld;\n${AIR}${LAND_GLSL}${hook.vertexHead ?? ''}`],
      ['#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${hook.normal ?? ''}`],
      ['#include <begin_vertex>', `#include <begin_vertex>\n${hook.place ?? ''}`],
      ['#include <project_vertex>', `#include <project_vertex>
        vec4 spot = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          spot = instanceMatrix * spot;
        #endif
        vWorld = (modelMatrix * spot).xyz;`],
    ]);
    shader.fragmentShader = swap(shader.fragmentShader, [
      ['#include <common>', `#include <common>\nvarying vec3 vWorld;\n${AIR}${hook.head ?? ''}`],
      ['#include <map_fragment>', `#include <map_fragment>\n${hook.color ?? ''}`],
      ['#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${hook.rough ?? ''}`],
      ['#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${hook.metal ?? ''}`],
      ['#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${hook.bump ?? ''}`],
      ['#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${hook.glow ?? ''}\nfloat sunShare = sunAt(vWorld);`],
      ['#include <lights_fragment_begin>', LIGHTS],
      ['#include <aomap_fragment>', `#include <aomap_fragment>\n${hook.occlusion ?? ''}`],
      ['#include <opaque_fragment>', `#include <opaque_fragment>\ngl_FragColor.a = ${hook.ego ? '0.' : '1.'};`],
    ]);
  };
  // Dos materiales con los mismos parámetros y distinto código no deben compartir programa.
  const key = JSON.stringify([hook.vertexHead, hook.place, hook.head, hook.color, hook.bump, hook.glow, hook.ego]);
  material.customProgramCacheKey = () => key;
  return material;
}
import { ShaderChunk } from 'three';
const LIGHTS = ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= sunShare;');

/** Relieve en una textura: normal, hueco y altura hasta la que llega la sombra de las montañas. */
const RELIEF = /* glsl */`
  ${AIR}${LAND_GLSL}
  varying vec2 at;
  void main() {
    vec2 p = at * PERIOD;
    float e = 15., h = landAt(p);
    float dx = landAt(p + vec2(e, 0.)) - landAt(p - vec2(e, 0.)), dz = landAt(p + vec2(0., e)) - landAt(p - vec2(0., e));
    vec3 n = normalize(vec3(-dx, 2. * e, -dz));
    float hollow = 0.;
    for (int i = 0; i < 24; i++) {
      float a = float(i) * 2.399963, r = 20. * pow(1.17, float(i));
      hollow += clamp((landAt(p + vec2(cos(a), sin(a)) * r) - h) / r, -.35, 1.3);
    }
    vec2 way = normalize(uSun.xz);
    float climb = uSun.y / length(uSun.xz), shade = -1e4, t = 40.;
    for (int i = 0; i < 110; i++) { shade = max(shade, landAt(p + way * t) - climb * t - t * .012); t += 14. + t * .045; }
    gl_FragColor = vec4(n.xz, clamp(1. - hollow / 24. * 1.5, .12, 1.), shade);
  }
`;

export function heightTexture(land: Land) {
  const texture = new DataTexture(land.heights as Float32Array<ArrayBuffer>, GRID, GRID, RedFormat, FloatType);
  texture.minFilter = texture.magFilter = NearestFilter;
  texture.needsUpdate = true;
  return texture;
}
export function reliefTarget() {
  return new WebGLRenderTarget(2048, 2048, { type: HalfFloatType, depthBuffer: false, wrapS: RepeatWrapping, wrapT: RepeatWrapping, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8 });
}
export const reliefPass = (air: Air) => new ShaderMaterial({ vertexShader: QUAD_VERTEX, fragmentShader: RELIEF, uniforms: { ...air, uRelief: { value: null } }, depthTest: false, depthWrite: false });

const SIDE = 128;
const RINGS = 8;
const FINEST = 10;
/** Rejillas una dentro de otra, cada cual el doble de grande: mucho detalle cerca y horizonte a 60 km. */
function rings(): InstancedBufferGeometry {
  const geometry = new InstancedBufferGeometry();
  const spots: number[] = [];
  const faces: number[] = [];
  for (let z = 0; z <= SIDE; z++) for (let x = 0; x <= SIDE; x++) spots.push(x - SIDE / 2, 0, z - SIDE / 2);
  for (let z = 0; z < SIDE; z++) for (let x = 0; x < SIDE; x++) {
    const a = z * (SIDE + 1) + x;
    faces.push(a, a + SIDE + 1, a + 1, a + 1, a + SIDE + 1, a + SIDE + 2);
  }
  geometry.setAttribute('position', new Float32BufferAttribute(spots, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(spots.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  geometry.setIndex(faces);
  geometry.setAttribute('ring', new InstancedBufferAttribute(new Float32Array(Array.from({ length: RINGS }, (_, i) => i)), 1));
  geometry.instanceCount = RINGS;
  return geometry;
}
const RING_HEAD = 'attribute float ring; varying float vHole;';
const RING_PLACE = (height: string) => /* glsl */`
  float s = ${FINEST.toFixed(1)} * exp2(ring);
  vec2 g = position.xz;
  float bend = smoothstep(.72, .97, max(abs(g.x), abs(g.y)) / ${SIDE / 2}.);
  vec2 w = floor(uEye.xz / (2. * s)) * 2. * s + (g - mod(g, 2.) * bend) * s;
  transformed = vec3(w.x, ${height}, w.y);
  vec2 inner = abs(w - floor(uEye.xz / s) * s) / (s * ${SIDE / 4}.);
  vHole = ring < .5 ? 2. : max(inner.x, inner.y);`;
const RING_CUT = 'if (vHole < .994) discard;';

const SKIN_HEAD = /* glsl */`
  precision highp sampler2DArray;
  varying float vHole;
  uniform sampler2DArray uSkins, uBumps;
  struct Skin { vec3 c; float r; vec2 n; float o; float h; };
  Skin grab(float layer, vec2 uv) {
    vec4 a = texture(uSkins, vec3(uv, layer)), b = texture(uBumps, vec3(uv, layer));
    return Skin(a.rgb * a.rgb, a.a, b.xy * 2. - 1., b.z, b.w);
  }
  Skin blend(Skin a, Skin b, float t) {
    float k = clamp((t * 1.6 - .3) + (b.h - a.h) * .5 * step(.001, t) * step(t, .999), 0., 1.);
    k = t <= 0. ? 0. : t >= 1. ? 1. : k;
    return Skin(mix(a.c, b.c, k), mix(a.r, b.r, k), mix(a.n, b.n, k), mix(a.o, b.o, k), mix(a.h, b.h, k));
  }
  float pick(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  /** Cada textura a dos tamaños para que no se note que se repite. */
  Skin wide(float layer, vec2 p, float size) {
    Skin a = grab(layer, p / size), b = grab(layer, p.yx / (size * 7.3) + .31);
    a.c *= .45 + b.c / max(vec3(.02), textureLod(uSkins, vec3(.5, .5, layer), 9.).rgb * textureLod(uSkins, vec3(.5, .5, layer), 9.).rgb) * .55;
    a.n += b.n * .7; a.o *= mix(1., b.o * 1.4, .5);
    return a;
  }
`;

/** Qué hay en cada sitio: nieve en lo alto, roca en lo empinado, estratos en el cañón, calles en la ciudad. */
const COVER: Record<ZoneId, string> = {
  sierra: /* glsl */`
    Skin skin = wide(1., wp.xz, 26.);
    skin = blend(skin, wide(4., wp.xz, 95.), wood);
    skin = blend(skin, wide(2., wp.xz, 34.), smoothstep(1250., 1700., high) * .9);
    skin = blend(skin, wide(2., wp.xz, 22.), smoothstep(16., 5., wp.y));
    skin = blend(skin, cliff, smoothstep(.2, .34, steep + (patches - .5) * .1));
    skin = blend(skin, wide(3., wp.xz, 60.), smoothstep(1560., 1860., high) * smoothstep(.46, .3, steep));`,
  ciudad: /* glsl */`
    Skin skin = wide(1., wp.xz, 24.);
    skin.c = mix(skin.c, skin.c * vec3(1.35, 1.1, .8), .6);
    skin = blend(skin, wide(4., wp.xz, 80.), wood);
    skin = blend(skin, cliff, smoothstep(.2, .34, steep + (patches - .5) * .1));
    skin = blend(skin, wide(2., wp.xz, 16.), smoothstep(6.5, 4., wp.y));
    // La vega: parcelas orientadas por fincas, con lindes, surcos y caminos.
    float farm = smoothstep(.045, .02, steep) * smoothstep(6.5, 9., wp.y) * (1. - wood);
    if (farm > 0.) {
      vec2 g = wp.xz + (vec2(texture2D(uWeather, wp.xz / 5200.).b, texture2D(uWeather, wp.zx / 5200. + .4).b) - .5) * 150.;
      vec2 estate = floor(g / 940.), inEstate = abs(fract(g / 940.) - .5) * 940.;
      float turn = pick(estate) * 1.5;
      vec2 plot = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * g / vec2(118. + 90. * pick(estate + 3.), 215.);
      plot.x += .37 * mod(floor(plot.y), 2.);
      vec2 id = floor(plot) + estate * 17., f = fract(plot);
      float kind = pick(id), px = fwidth(wp.x) + fwidth(wp.z);
      vec3 crop = kind < .24 ? vec3(.3, .22, .085) : kind < .46 ? vec3(.085, .125, .032) : kind < .62 ? vec3(.17, .16, .055) : kind < .78 ? vec3(.15, .098, .058) : kind < .92 ? vec3(.05, .083, .025) : vec3(.36, .3, .13);
      crop *= .78 + .44 * pick(id + 9.);
      float rows = sin(plot.x * (150. + 60. * kind)) * smoothstep(3., .5, px);
      crop *= 1. + rows * (kind > .62 && kind < .78 ? .2 : .1);
      crop *= .7 + .6 * texture2D(uWeather, wp.xz / 420.).b;
      vec2 rim = min(f, 1. - f) * vec2(150., 215.);
      float hedge = smoothstep(4. + px, 1.5, min(rim.x, rim.y)) * step(.35, pick(id + 21.));
      crop = mix(crop, vec3(.022, .036, .013), hedge * .85);
      float lane = smoothstep(5. + px, 3.2, 470. - max(inEstate.x, inEstate.y));
      crop = mix(crop, vec3(.26, .235, .19), lane * .8);
      skin.c = mix(skin.c, crop * (.6 + .4 * skin.o), farm); skin.n *= 1. - farm * .6; skin.r = mix(skin.r, .93, farm);
      if (uNight > .05) glowing += vec3(1., .6, .28) * lane * exp(-pow(mod(g.x + g.y, 90.) - 45., 2.) / 60.) * uNight * .35 * farm;
    }
    vec2 fromTown = wp.xz + vec2(0., 300.);
    float bearing = atan(fromTown.y, fromTown.x);
    float reach = length(fromTown) / ${TOWN_RADIUS.toFixed(1)} * (1.08 + sin(bearing * 3. + 1.1) * .13 + sin(bearing * 7. + .4) * .09 + sin(bearing * 13. + 2.) * .05);
    float urban = smoothstep(1.07, 1.03, reach + (patches - .5) * .16) * smoothstep(.06, .02, steep) * step(5.5, wp.y);
    if (urban > 0.) {
      vec2 q = mod(wp.xz, ${BLOCK}.), edge = min(q, ${BLOCK}. - q), cell = floor(wp.xz / ${BLOCK}.);
      float e = min(edge.x, edge.y), far = max(edge.x, edge.y), px = fwidth(wp.x) + fwidth(wp.z);
      Skin tar = grab(5., wp.xz / 9.);
      bool park = (cell.x >= -7. && cell.x <= -4. && cell.y >= -5. && cell.y <= 0.) || mod(cell.x * 7. + cell.y * 13., 29.) == 0. || ((cell.x == 1. || cell.x == 2.) && cell.y == -4.);
      vec3 road = vec3(.042, .043, .046) * tar.c;
      float along = edge.x < edge.y ? wp.z : wp.x;
      float fade = smoothstep(1.6, .3, px);
      float dash = step(.5, fract(along / 9.)) * smoothstep(.16 + px * .5, .1, abs(e - 5.4)) + smoothstep(.16 + px * .5, .1, abs(e - .2));
      float zebra = step(.5, fract((edge.x < edge.y ? wp.x : wp.z) / 1.3)) * step(12.6, far) * step(far, 16.) * step(e, 10.);
      road = mix(road, vec3(.5), clamp(dash, 0., 1.) * step(16., far) * fade * .7 + zebra * fade * .6);
      vec3 walk = vec3(.2, .195, .185) * tar.c * (.9 + .1 * step(.06, fract(wp.x / 2.)) * step(.06, fract(wp.z / 2.)));
      float curb = smoothstep(${STREET / 2}. - .2 - px * .5, ${STREET / 2}. + .2 + px * .5, e);
      Skin yard = grab(1., wp.xz / 14.);
      vec3 inside = park ? yard.c * vec3(.9, 1.25, .8) : mix(vec3(.13, .125, .115) * tar.c, yard.c, step(.55, fract(sin(dot(cell, vec2(12.98, 78.23))) * 43758.5)));
      vec3 c = mix(road, mix(walk, inside, smoothstep(17., 17.6, e)), curb);
      skin.c = mix(skin.c, c, urban); skin.r = mix(skin.r, mix(.62, .9, curb), urban); skin.n *= 1. - urban * .8; skin.o = mix(skin.o, 1., urban);
      // Farolas y coches con los faros encendidos.
      if (uNight > .05 && !park) {
        vec2 lamp = vec2(e - 11., mod(along, 32.) - 16.);
        vec3 pool = vec3(1., .62, .3) * exp(-dot(lamp, lamp) / 90.) * 1.5;
        float lane = e < 5.4 ? 2.7 : 8.2, dir = (edge.x < edge.y ? step(${BLOCK / 2}., q.x) : step(${BLOCK / 2}., q.y)) * 2. - 1.;
        float run = along * dir + uTime * (11. + mod(cell.x * 3. + cell.y, 4.)), slot = floor(run / 27.), at0 = mod(run, 27.) - 13.5;
        float car = step(.42, fract(sin(slot * 91.7 + cell.x * 7.1 + cell.y * 3.3) * 4375.5)) * step(e, 11.) * step(${STREET / 2}., far);
        float soft = 1. + px * 1.4;
        vec3 beam = (dir > 0. ? vec3(1., .93, .8) : vec3(1., .06, .03)) * exp(-(pow(e - lane, 2.) * .8 + at0 * at0 * .12) / soft) * 6. / soft * car;
        glowing += (pool * .5 + beam) * uNight * urban;
      }
    }`,
  canon: /* glsl */`
    float bend0 = texture(uBumps, vec3(wp.xz / 1900., 6.)).w * 46. + patches * 16.;
    float band = (wp.y + bend0) / 74., b1 = texture(uBumps, vec3(.17, (wp.y + bend0) / 260., 0.)).w, b2 = texture(uBumps, vec3(.61, (wp.y + bend0) / 63., 0.)).w;
    vec3 red = mix(vec3(.42, .165, .075), vec3(.62, .36, .2), smoothstep(.25, .75, b1));
    red = mix(red, vec3(.66, .5, .36), smoothstep(.62, .85, b2) * .7);
    red = mix(red, vec3(.23, .085, .05), smoothstep(.42, .2, b2) * .55);
    cliff.c = red * (.35 + cliff.c / vec3(.27, .255, .235) * .65);
    cliff.c *= mix(1., .62, smoothstep(.45, .7, texture(uBumps, vec3(wp.xz / 47., 0.)).w) * smoothstep(.4, .7, steep) * .8);
    Skin skin = wide(2., wp.xz, 24.);
    skin.c = skin.c * mix(vec3(1.2, .74, .46), vec3(1.25, .92, .66), patches) * .95;
    skin.n *= .4; skin.c = mix(skin.c, vec3(.4, .235, .13), .5) * (.8 + .4 * texture2D(uWeather, wp.xz / 260.).b);
    Skin bush = wide(4., wp.xz, 60.);
    skin.c = mix(skin.c, bush.c * vec3(2.6, 2.1, 1.7), smoothstep(.55, .75, bush.h) * smoothstep(.42, .62, patches) * smoothstep(.12, .04, steep) * .38);
    skin = blend(skin, cliff, smoothstep(.1, .2, steep));`,
  islas: /* glsl */`
    cliff.c = mix(cliff.c * vec3(1.65, 1.6, 1.45), cliff.c * .75, smoothstep(.5, .72, texture(uBumps, vec3(wp.xz / 60., wp.y / 400.)).w));
    Skin skin = wide(1., wp.xz, 24.);
    skin.c *= vec3(.8, 1.15, .75);
    Skin jungle = wide(4., wp.xz, 85.);
    jungle.c *= vec3(1.1, 1.7, .9);
    skin = blend(skin, jungle, wood);
    skin = blend(skin, cliff, smoothstep(.3, .46, steep + (patches - .5) * .14));
    Skin sand = wide(2., wp.xz, 30.);
    sand.c = mix(sand.c * vec3(1.6, 1.45, 1.2), vec3(.62, .54, .42), .55); sand.n *= .4;
    skin = blend(skin, sand, smoothstep(8., 4.5, wp.y + patches * 3.) * smoothstep(.3, .2, steep));
    skin.c *= mix(1., .55, smoothstep(1.2, .2, wp.y)); skin.r = mix(skin.r, .35, smoothstep(1.2, .2, wp.y));`,
};
/** Dónde crece el bosque: la misma cuenta pinta el suelo y planta los árboles. */
const WOODS: Record<ZoneId, string> = {
  sierra: 'smoothstep(.42, .56, w0) * smoothstep(1420., 1120., h0 + w1 * 260.) * smoothstep(.36, .26, s0) * smoothstep(12., 26., h0)',
  ciudad: 'smoothstep(.44, .6, w0) * smoothstep(.36, .26, s0) * smoothstep(12., 40., h0) * smoothstep(2900., 3400., length(p0))',
  canon: '0.',
  islas: 'smoothstep(.3, .42, w0) * smoothstep(.44, .32, s0) * smoothstep(7., 14., h0)',
};
const WOOD_GLSL = (zone: ZoneId) => /* glsl */`
  float woodAt(vec2 p0, float h0, float s0) {
    float w0 = texture2D(uWeather, p0 / 2600.).b, w1 = texture2D(uWeather, p0.yx / 5200.).b;
    return ${WOODS[zone]};
  }
`;

export function terrain(air: Air, skins: Skins, zone: ZoneId): Mesh {
  const material = outdoor(air, { roughness: 1, metalness: 0 }, {
    uniforms: { uSkins: { value: skins.color.texture }, uBumps: { value: skins.bumps.texture } },
    vertexHead: RING_HEAD,
    place: RING_PLACE('landAt(w)'),
    head: SKIN_HEAD + WOOD_GLSL(zone),
    color: /* glsl */`
      ${RING_CUT}
      vec3 wp = vWorld, glowing = vec3(0.);
      vec4 relief = texture2D(uRelief, wp.xz / PERIOD);
      vec3 N = vec3(relief.x, sqrt(max(.02, 1. - dot(relief.xy, relief.xy))), relief.y);
      float steep = 1. - N.y;
      float patches = texture2D(uWeather, wp.xz / 1500.).b;
      float high = wp.y + (texture2D(uWeather, wp.zx / 4200.).b - .5) * 700.;
      float wood = woodAt(wp.xz, wp.y, steep);
      vec3 k = pow(abs(N), vec3(5.)); k /= k.x + k.y + k.z;
      Skin rx = grab(0., wp.zy / 74.), ry = grab(0., wp.xz / 74.), rz = grab(0., wp.xy / 74.);
      Skin big = grab(0., (k.x > k.z ? wp.zy : wp.xy) / 430. + .2);
      Skin cliff = Skin((rx.c * k.x + ry.c * k.y + rz.c * k.z) * (.45 + big.c / vec3(.27, .255, .235) * .55), rx.r, vec2(0.), (rx.o * k.x + ry.o * k.y + rz.o * k.z) * mix(1., big.o * 1.3, .6), rx.h * k.x + ry.h * k.y + rz.h * k.z);
      vec3 cut = vec3(0., rx.n.y, rx.n.x) * k.x + vec3(ry.n.x, 0., ry.n.y) * k.y + vec3(rz.n.x, rz.n.y, 0.) * k.z;
      cut += (k.x > k.z ? vec3(0., big.n.y, big.n.x) : vec3(big.n.x, big.n.y, 0.)) * .8;
      ${COVER[zone]}
      float rocky = smoothstep(.16, .36, steep);
      N = normalize(N + mix(vec3(skin.n.x, 0., skin.n.y) * .75, cut * .9, rocky));
      diffuseColor.rgb = skin.c;`,
    rough: 'roughnessFactor = skin.r;',
    bump: 'normal = normalize((viewMatrix * vec4(N, 0.)).xyz);',
    glow: 'totalEmissiveRadiance += glowing;',
    occlusion: 'float hollow = relief.z * mix(1., skin.o, .75); reflectedLight.indirectDiffuse *= hollow; reflectedLight.indirectSpecular *= hollow * .4; reflectedLight.directSpecular *= .5;',
  });
  const mesh = new Mesh(rings(), material);
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  return mesh;
}

const SEAS: Record<ZoneId, readonly [deep: string, shallow: string]> = { sierra: ['#04141a', '#1c4a48'], ciudad: ['#04121c', '#1b4a50'], canon: ['#101a14', '#3a4a34'], islas: ['#02202e', '#2f9c94'] };
/** Mar y lagos: olas a varias escalas, orilla que se aclara y espuma. */
export function water(air: Air, skins: Skins, zone: ZoneId): Mesh {
  const [deep, shallow] = SEAS[zone].map((css) => new Color(css));
  const material = outdoor(air, { roughness: 0.1, metalness: 0 }, {
    uniforms: { uBumps: { value: skins.bumps.texture }, uDeep: { value: deep }, uShallow: { value: shallow } },
    vertexHead: RING_HEAD,
    place: RING_PLACE('0.'),
    head: `precision highp sampler2DArray; varying float vHole; uniform sampler2DArray uBumps; uniform vec3 uDeep, uShallow; ${LAND_GLSL}`,
    color: /* glsl */`
      ${RING_CUT}
      vec2 p = vWorld.xz;
      float depth = -landAt(p), away = length(uEye - vWorld);
      if (depth < -6.) discard;
      vec4 a = texture(uBumps, vec3(p / 41. + uTime * vec2(.021, .013), 6.)), b = texture(uBumps, vec3(p.yx / 163. - uTime * vec2(.011, .006), 6.)), c = texture(uBumps, vec3(p / 890. + uTime * .002, 6.));
      vec2 slope = ((a.xy * 2. - 1.) * .13 + (b.xy * 2. - 1.) * .11 + (c.xy * 2. - 1.) * .05) * mix(1., .55, smoothstep(2000., 14000., away));
      vec3 N = normalize(vec3(slope.x, 1., slope.y));
      float edge = smoothstep(34., 0., depth);
      vec3 tint = mix(uDeep, uShallow, edge * edge * .9 + .05 * b.w);
      float foam = smoothstep(2.6, .2, depth + (a.w - .5) * 3.4 + sin(uTime * .7 + b.w * 9.) * .6) * smoothstep(.35, .7, a.w);
      foam += smoothstep(.79, .9, b.w * .6 + a.w * .5) * .3 * smoothstep(5000., 300., away);
      diffuseColor.rgb = mix(tint, vec3(.72, .76, .78), clamp(foam, 0., 1.));`,
    rough: 'roughnessFactor = mix(mix(.07, .24, smoothstep(300., 9000., away)), .8, clamp(foam, 0., 1.));',
    bump: 'normal = normalize((viewMatrix * vec4(N, 0.)).xyz);',
  });
  const mesh = new Mesh(rings(), material);
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  return mesh;
}

const FOREST = 190;
const GAP = 12;
/** Árboles plantados por la propia tarjeta gráfica en una rejilla que sigue a la cámara. */
export function forest(air: Air, zone: ZoneId): Mesh | null {
  if (zone === 'canon') return null;
  const pine = zone === 'sierra';
  const parts: BufferGeometry[] = pine
    ? [new ConeGeometry(2.7, 6.2, 6, 1, true).translate(0, 4.4, 0), new ConeGeometry(2, 5.4, 6, 1, true).rotateY(0.5).translate(0, 7.6, 0), new ConeGeometry(1.2, 4.6, 5, 1, true).translate(0, 10.6, 0)]
    : [new ConeGeometry(3.6, 3.4, 7, 1, true).translate(0, 6.6, 0), new ConeGeometry(3.6, 3, 7, 1, true).rotateX(Math.PI).translate(0, 3.5, 0), new ConeGeometry(0.4, 4, 4, 1, true).translate(0, 1.4, 0)];
  const base = mergeGeometries(parts)!;
  const geometry = new InstancedBufferGeometry();
  geometry.setIndex(base.index);
  for (const name of ['position', 'normal'] as const) geometry.setAttribute(name, base.getAttribute(name));
  const cells: [number, number][] = [];
  const half = FOREST / 2;
  for (let z = -half; z < half; z++) for (let x = -half; x < half; x++) if (Math.hypot(x, z) < half) cells.push([x, z]);
  cells.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
  geometry.setAttribute('cell', new InstancedBufferAttribute(new Float32Array(cells.flat()), 2));
  geometry.instanceCount = cells.length;
  geometry.userData.full = cells.length;
  const material = outdoor(air, { roughness: 0.95, side: DoubleSide }, {
    uniforms: { uReach: { value: half * GAP } },
    vertexHead: `attribute vec2 cell; uniform float uReach; varying vec3 vLeaf; ${WOOD_GLSL(zone)} float rnd(vec2 p) { return fract(sin(dot(mod(p, 1024.), vec2(12.9898, 78.233))) * 43758.5453); }`,
    normal: 'objectNormal = normalize(objectNormal + vec3(0., .55, 0.));',
    place: /* glsl */`
      vec2 id = floor(uEye.xz / ${GAP}.) + cell;
      vec2 w = (id + vec2(rnd(id), rnd(id + 41.)) * .95) * ${GAP}.;
      float h = landAt(w);
      vec2 r = texture2D(uRelief, w / PERIOD).xy;
      float size = smoothstep(.25, .75, woodAt(w, h, 1. - sqrt(max(0., 1. - dot(r, r)))) + rnd(id + 7.) * .2) * (.6 + .75 * rnd(id + 13.));
      size *= smoothstep(1., .82, length(w - uEye.xz) / uReach);
      vLeaf = mix(vec3(${pine ? '.014, .026, .014' : '.024, .045, .014'}), vec3(${pine ? '.045, .062, .026' : '.085, .11, .032'}), rnd(id + 23.)) * (.35 + .1 * position.y);
      float a = rnd(id + 3.) * 6.28;
      transformed.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * position.xz;
      transformed = size < .05 ? vec3(0., -1e5, 0.) : transformed * size * vec3(1., 1. + rnd(id + 5.) * .4, 1.) + vec3(w.x, h - .4, w.y);`,
    head: 'varying vec3 vLeaf;',
    color: 'diffuseColor.rgb = vLeaf;',
    occlusion: 'reflectedLight.directSpecular *= .2; reflectedLight.indirectSpecular *= .3;',
  });
  const mesh = new Mesh(geometry, material as Material);
  mesh.frustumCulled = false;
  return mesh;
}
export { PERIOD };
