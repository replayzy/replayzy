import { BufferAttribute, Color, Mesh, MeshStandardMaterial, PlaneGeometry, Vector2 } from 'three';
import type { Mirror } from './mirror';
import { fbm, ridge } from './noise';
import { surface } from './surface';

interface Sea {
  deep: string;
  /** Color donde hay poca agua o entra la luz. */
  shallow: string;
  foam?: string;
  /** Olas por metro y cuánto se levantan. */
  scale?: number; choppy?: number;
  /** Hacia dónde corre, en metros por segundo. */
  flow?: readonly [number, number];
  /** Fuerza del reflejo mirando desde arriba. */
  gloss?: number;
}
const swell = () => surface('oleaje-mar', {
  size: 512, depth: 7,
  height: (u, v) => fbm(u * 6, v * 6, 5, { period: 6 }) * 0.7 + (1 - Math.abs(fbm(u * 9, v * 9, 4, { period: 9, z: 3 }) - 0.5) * 2) * 0.3,
  // Rojo: espuma en hebras. Verde: manchas de color.
  color: (u, v) => { const k = 1 - Math.abs(fbm(u * 12, v * 12, 5, { period: 12, z: 8, gain: 0.6 }) - 0.5) * 6; return [Math.max(0, k) * 0.6 + fbm(u * 24, v * 24, 3, { period: 24, z: 5 }) * 0.4, fbm(u * 4, v * 4, 4, { period: 4, z: 14 }), ridge(u * 3 + 3, v * 3 + 3, 2)]; },
});

/** Agua con olas, reflejo de la escena y espuma. `foam` dice cuánta hay en cada punto, de 0 a 1, y `shoal` lo clara que es. */
export class Water {
  readonly mesh: Mesh<PlaneGeometry, MeshStandardMaterial>;
  readonly uniforms;
  constructor(mirror: Mirror, [width, depth]: readonly [number, number], [nx, nz]: readonly [number, number], level: number, at: readonly [number, number], sea: Sea, foam: (x: number, z: number) => number = () => 0, shoal: (x: number, z: number) => number = () => 0) {
    const waves = swell();
    this.uniforms = {
      swell: { value: waves.normalMap }, froth: { value: waves.map }, waterTime: { value: 0 }, flow: { value: new Vector2(...(sea.flow ?? [0.12, 0.2])) },
      deep: { value: new Color(sea.deep) }, shallow: { value: new Color(sea.shallow) }, froths: { value: new Color(sea.foam ?? '#e8f0f2') },
      sway: { value: new Vector2(sea.scale ?? 0.2, sea.choppy ?? 0.3) }, gloss: { value: sea.gloss ?? 0.1 },
    };
    mirror.uniforms.wetness.value = 1;
    mirror.uniforms.mirrorLevel.value = level;
    const geometry = new PlaneGeometry(width, depth, nx, nz).rotateX(-Math.PI / 2).translate(at[0], level, at[1]);
    const spots = geometry.getAttribute('position');
    const mix = new Float32Array(spots.count * 2);
    for (let i = 0; i < spots.count; i++) mix.set([foam(spots.getX(i), spots.getZ(i)), shoal(spots.getX(i), spots.getZ(i))], i * 2);
    geometry.setAttribute('brew', new BufferAttribute(mix, 2));
    const material = new MeshStandardMaterial({ roughness: 0.16, metalness: 0, envMapIntensity: 0.25 });
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, mirror.uniforms, this.uniforms);
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 brew; varying vec2 brewAt; varying vec3 seaAt;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nbrewAt = brew; seaAt = (modelMatrix * vec4(transformed, 1.)).xyz;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
        varying vec2 brewAt; varying vec3 seaAt; uniform sampler2D swell, froth, mirrorMap; uniform mat4 mirrorMatrix;
        uniform vec3 deep, shallow, froths; uniform vec2 flow, sway; uniform float waterTime, gloss, mirrorOn;`)
        .replace('#include <map_fragment>', `
          // Dos fotos del mismo mar que se turnan: corre sin estirarse.
          vec2 run = vec2(flow * waterTime);
          vec3 stain = texture2D(froth, (seaAt.xz - run) * sway.x * .35).rgb;
          float lace = texture2D(froth, (seaAt.xz - run * 1.15) * sway.x * 1.3).r * .6 + texture2D(froth, (seaAt.xz - run * .8) * sway.x * 2.9 + .4).r * .55;
          float crest = clamp(brewAt.x, 0., 1.);
          float spume = smoothstep(1.02 - crest, 1.32 - crest, lace + crest * .12) * step(.004, crest);
          diffuseColor.rgb = mix(mix(deep, shallow, clamp(brewAt.y + (stain.g - .5) * .5, 0., 1.)), froths, spume);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .95, spume);')
        .replace('#include <normal_fragment_maps>', `
          vec2 lean = (texture2D(swell, (seaAt.xz - run) * sway.x).xy * 2. - 1.) + (texture2D(swell, (seaAt.xz - run * 1.4 + vec2(waterTime * .13, -waterTime * .09)) * sway.x * 2.6 + .3).xy * 2. - 1.) * .55 + (texture2D(swell, (seaAt.xz + vec2(waterTime * -.21, waterTime * .16)) * sway.x * .41).xy * 2. - 1.) * .8;
          vec3 upright = normalize(vec3(lean.x * sway.y, 1., lean.y * sway.y));
          normal = normalize((viewMatrix * vec4(upright, 0.)).xyz);`)
        .replace('#include <opaque_fragment>', `
          float facing = clamp(dot(normalize(vViewPosition), normal), 0., 1.);
          float bounce = (gloss + (1. - gloss) * pow(1. - facing, 4.)) * (1. - spume);
          if (mirrorOn > 0.) {
            vec4 seen = mirrorMatrix * vec4(seaAt, 1.);
            if (seen.w > 0.) outgoingLight = mix(outgoingLight, min(textureLod(mirrorMap, clamp(seen.xy / seen.w + upright.xz * .16, .002, .998), 1.2).rgb, vec3(5.)), bounce);
          }
          #include <opaque_fragment>`);
    };
    material.customProgramCacheKey = () => 'agua-viva';
    this.mesh = new Mesh(geometry, material);
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    mirror.hidden.push(this.mesh);
  }
  update(time: number) {
    this.uniforms.waterTime.value = time;
  }
}
