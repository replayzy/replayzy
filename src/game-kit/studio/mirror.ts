import { HalfFloatType, LinearMipmapLinearFilter, Matrix4, PerspectiveCamera, Plane, Vector2, Vector3, Vector4, WebGLRenderTarget } from 'three';
import type { Camera, MeshStandardMaterial, Object3D, PerspectiveCamera as Lens, Scene, Texture, WebGLRenderer } from 'three';
import { fbm } from './noise';
import { surface } from './surface';

/** Reflejo plano: la escena vista desde debajo del suelo. Lo leen los materiales mojados. */
export class Mirror {
  readonly uniforms: { mirrorMap: { value: Texture | null }; mirrorMatrix: { value: Matrix4 }; mirrorLevel: { value: number }; mirrorOn: { value: number }; wetness: { value: number }; rainfall: { value: number }; rainTime: { value: number }; puddles: { value: Texture | null } } = {
    mirrorMap: { value: null }, mirrorMatrix: { value: new Matrix4() }, mirrorLevel: { value: 0 }, mirrorOn: { value: 0 }, wetness: { value: 0 }, rainfall: { value: 0 }, rainTime: { value: 0 }, puddles: { value: null },
  };
  /** Lo que no debe salir en el reflejo: el propio suelo y la lluvia. */
  readonly hidden: Object3D[] = [];
  private readonly target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter });
  private readonly eye = new PerspectiveCamera();
  private readonly plane = new Plane();
  private readonly clip = new Vector4();
  private readonly corner = new Vector4();
  private readonly look = new Vector3();
  private readonly size = new Vector2();

  constructor() {
    this.uniforms.puddles.value = surface('charcos', { size: 256, depth: 2, height: (u, v) => fbm(u * 5, v * 5, 5, { period: 5 }), color: (_, __, h) => [h, h, h] }).map;
  }

  render(renderer: WebGLRenderer, scene: Scene, camera: Lens, detail: number) {
    const { uniforms, eye, plane, clip, corner, look } = this;
    uniforms.mirrorOn.value = detail;
    if (!detail || uniforms.wetness.value < 0.02) return;
    renderer.getDrawingBufferSize(this.size).multiplyScalar(detail * 0.5).floor();
    if (this.target.width !== this.size.x || this.target.height !== this.size.y) this.target.setSize(this.size.x, this.size.y);
    const level = uniforms.mirrorLevel.value;
    camera.getWorldDirection(look).add(camera.position);
    eye.position.set(camera.position.x, 2 * level - camera.position.y, camera.position.z);
    eye.up.set(0, -1, 0);
    eye.lookAt(look.x, 2 * level - look.y, look.z);
    eye.updateMatrixWorld();
    eye.projectionMatrix.copy(camera.projectionMatrix);
    uniforms.mirrorMatrix.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
    // El plano cercano se inclina hasta el suelo: nada de debajo se cuela en el reflejo.
    plane.setComponents(0, 1, 0, -level).applyMatrix4(eye.matrixWorldInverse);
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const m = eye.projectionMatrix.elements;
    corner.set((Math.sign(clip.x) + m[8]!) / m[0]!, (Math.sign(clip.y) + m[9]!) / m[5]!, -1, (1 + m[10]!) / m[14]!);
    clip.multiplyScalar(2 / clip.dot(corner));
    [m[2], m[6], m[10], m[14]] = [clip.x, clip.y, clip.z + 1 - 0.003, clip.w];
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();

    const shown = this.hidden.map((item) => item.visible);
    for (const item of this.hidden) item.visible = false;
    uniforms.mirrorMap.value = null;
    const shadows = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(this.target);
    renderer.clear();
    renderer.render(scene, eye as Camera);
    renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate = shadows;
    uniforms.mirrorMap.value = this.target.texture;
    this.hidden.forEach((item, i) => (item.visible = shown[i]!));
  }
  dispose() {
    this.target.dispose();
  }

  /** Pule un material: piedra o barniz que refleja la escena sin charcos ni agua. Hace falta `wetness` a 1. */
  polish<T extends MeshStandardMaterial>(material: T, amount = 0.5): T {
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms, { gloss: { value: amount } });
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wetAt;')
        // La veta sigue de una losa a otra: la textura se mide sobre el suelo.
        .replace('#include <uv_vertex>', `#include <uv_vertex>
          #ifdef USE_INSTANCING
          vec2 slabAt = (instanceMatrix * vec4(position, 1.)).xz;
          #ifdef USE_MAP
          vMapUv = (mapTransform * vec3(slabAt, 1.)).xy;
          #endif
          #ifdef USE_ROUGHNESSMAP
          vRoughnessMapUv = (roughnessMapTransform * vec3(slabAt, 1.)).xy;
          #endif
          #endif`)
        .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wetSpot = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nwetSpot = instanceMatrix * wetSpot;\n#endif\nwetAt = (modelMatrix * wetSpot).xyz;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 wetAt; uniform sampler2D mirrorMap; uniform mat4 mirrorMatrix; uniform float mirrorLevel, mirrorOn, gloss;')
        .replace('#include <opaque_fragment>', `
          if (mirrorOn > 0.) {
            vec3 up = inverseTransformDirection(normal, viewMatrix);
            vec4 seen = mirrorMatrix * vec4(wetAt.x, mirrorLevel, wetAt.z, 1.);
            if (seen.w > 0. && up.y > .5) {
              vec2 at = clamp(seen.xy / seen.w + up.xz * .08, .002, .998);
              float grazing = 1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.);
              vec3 image = min(textureLod(mirrorMap, at, roughnessFactor * 7.).rgb, vec3(6.));
              outgoingLight += image * gloss * mix(.35, 1., pow(grazing, 2.));
            }
          }
          #include <opaque_fragment>`);
    };
    material.customProgramCacheKey = () => 'pulido';
    return material;
  }

  /** Moja un material del suelo: se oscurece, brilla, hace charcos con ondas y refleja la escena. `scale` ajusta los charcos a su textura. */
  wet<T extends MeshStandardMaterial>(material: T, scale: readonly [number, number], amount = 1): T {
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms, { puddleScale: { value: new Vector2(...scale) }, soaked: { value: amount } });
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wetAt;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wetSpot = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nwetSpot = instanceMatrix * wetSpot;\n#endif\nwetAt = (modelMatrix * wetSpot).xyz;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 wetAt;
        uniform sampler2D mirrorMap, puddles; uniform mat4 mirrorMatrix; uniform vec2 puddleScale;
        uniform float mirrorLevel, mirrorOn, wetness, rainfall, rainTime, soaked;
        float wetHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        vec2 rings(vec2 p) {
          vec2 cell = floor(p), f = fract(p) - .5, sum = vec2(0.);
          float r = wetHash(cell), beat = rainTime * (1.1 + r * .6) + r * 9.;
          vec2 off = vec2(wetHash(cell + floor(beat)), wetHash(cell + floor(beat) + 7.1)) * .5 - .25;
          float t = fract(beat), d = length(f - off);
          float wave = sin((d - t * .42) * 62.) * smoothstep(.09, 0., abs(d - t * .42)) * (1. - t);
          return normalize(f - off + 1e-4) * wave;
        }`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          float damp0 = wetness * soaked;
          float pool = smoothstep(.5, .58, texture2D(puddles, vMapUv * puddleScale).r + damp0 * .1 - .06) * damp0;
          diffuseColor.rgb *= mix(1., .5, damp0) * mix(1., .72, pool);
          roughnessFactor = mix(mix(roughnessFactor, roughnessFactor * .3, damp0), .03, pool);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          normal = normalize(mix(normal, nonPerturbedNormal, max(pool * .97, damp0 * .5)));
          float nearby = smoothstep(26., 5., length(vViewPosition)) * rainfall;
          vec2 ripple = vec2(0.);
          if (nearby > .01) ripple = (rings(wetAt.xz * 2.1) + rings(wetAt.xz * 3.3 + 4.7)) * nearby * (.05 + pool * .16);
          normal = normalize(normal + (viewMatrix * vec4(ripple.x, 0., ripple.y, 0.)).xyz);`)
        .replace('#include <opaque_fragment>', `
          if (mirrorOn > 0. && damp0 > .02) {
            vec3 up = inverseTransformDirection(normal, viewMatrix);
            vec4 seen = mirrorMatrix * vec4(wetAt.x, mix(wetAt.y, mirrorLevel, .5), wetAt.z, 1.);
            if (seen.w > 0.) {
              vec2 at = seen.xy / seen.w + up.xz * vec2(.16, .3);
              float blurry = roughnessFactor * 9.;
              vec3 image = vec3(0.);
              for (int i = 0; i < 5; i++) { float k = (float(i) - 2.) * roughnessFactor * .05; image += textureLod(mirrorMap, clamp(at + vec2(0., k), .002, .998), blurry * .55).rgb; }
              float grazing = 1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.);
              float shine = mix(.1 + .75 * pow(grazing, 3.2), .2 + .8 * pow(grazing, 2.6), pool) * damp0;
              shine *= 1. - smoothstep(.8, 4.5, abs(wetAt.y - mirrorLevel));
              outgoingLight = mix(outgoingLight, min(image * .2, vec3(6.)), clamp(shine, 0., .92));
            }
          }
          #include <opaque_fragment>`);
    };
    material.customProgramCacheKey = () => 'mojado';
    return material;
  }
}
