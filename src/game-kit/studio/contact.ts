import { HalfFloatType, Matrix4, ShaderMaterial, Vector2, WebGLRenderTarget } from 'three';
import type { DepthTexture, PerspectiveCamera, WebGLRenderer } from 'three';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';

/** Sombra de contacto: `reach` en metros y `power`, de 0 a 1. */
export interface Contact { reach: number; power: number }
const COVER = 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const PLACE = `uniform sampler2D depth; uniform mat4 back; uniform vec2 texel;
  vec3 place(vec2 p) { vec4 q = back * vec4(p * 2. - 1., texture2D(depth, p).r * 2. - 1., 1.); return q.xyz / q.w; }`;

/** Oscurece rincones, juntas y lo que apoya en el suelo, mirando la profundidad de alrededor. */
export class ContactPass extends Pass {
  contact: Contact | null = null;
  camera: PerspectiveCamera | null = null;
  /** La profundidad que ha usado, para las pasadas que vengan detrás. */
  depth: DepthTexture | null = null;
  private readonly soft = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
  private readonly probe = new ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { depth: { value: null as DepthTexture | null }, back: { value: new Matrix4() }, texel: { value: new Vector2() }, lens: { value: 1 }, reach: { value: 0.5 } },
    vertexShader: COVER,
    fragmentShader: `${PLACE} uniform float lens, reach; varying vec2 at;
      void main() {
        vec3 p = place(at);
        if (p.z < -60.) { gl_FragColor = vec4(1.); return; }
        vec3 l = place(at - vec2(texel.x, 0.)), r = place(at + vec2(texel.x, 0.)), d = place(at - vec2(0., texel.y)), u = place(at + vec2(0., texel.y));
        vec3 dx = abs(r.z - p.z) < abs(p.z - l.z) ? r - p : p - l, dy = abs(u.z - p.z) < abs(p.z - d.z) ? u - p : p - d;
        vec3 n = normalize(cross(dx, dy));
        float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832;
        float size = clamp(reach * lens / -p.z, texel.y * 3., .16), dark = 0.;
        for (int i = 0; i < 14; i++) {
          float a = turn + float(i) * 2.39996, far = (float(i) + .5) / 14.;
          vec2 q = at + vec2(cos(a) * texel.x / texel.y, sin(a)) * size * far;
          vec3 v = place(q) - p; float gap = length(v) + 1e-4;
          dark += max(0., dot(v / gap, n) - .12) * smoothstep(reach * 1.6, reach * .3, gap);
        }
        gl_FragColor = vec4(vec3(clamp(1. - dark / 14. * 2.6, 0., 1.)), 1.);
      }`,
  });
  private readonly blend = new ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { tDiffuse: { value: null as unknown }, soft: { value: this.soft.texture }, texel: { value: new Vector2() }, power: { value: 1 }, depth: { value: null as DepthTexture | null }, back: { value: new Matrix4() } },
    vertexShader: COVER,
    fragmentShader: `${PLACE} uniform sampler2D tDiffuse, soft; uniform float power; varying vec2 at;
      void main() {
        float z = place(at).z, sum = 0., all = 0.;
        for (int x = -2; x <= 1; x++) for (int y = -2; y <= 1; y++) { vec2 q = at + (vec2(float(x), float(y)) + .5) * texel; float w = exp(-abs(place(q).z - z) * 9.) + 1e-3; sum += texture2D(soft, q).r * w; all += w; }
        vec4 c = texture2D(tDiffuse, at); float open = pow(sum / all, 1.35), light = clamp(dot(c.rgb, vec3(.33)) * .5, 0., .5);
        gl_FragColor = vec4(c.rgb * mix(vec3(1.), mix(vec3(open * .94, open * .97, open), vec3(1.), light), power), 1.);
      }`,
  });
  private readonly quad = new FullScreenQuad(this.probe);
  override setSize(width: number, height: number) {
    this.soft.setSize(Math.max(1, Math.round(width / 2)), Math.max(1, Math.round(height / 2)));
    for (const { uniforms } of [this.probe, this.blend]) uniforms.texel!.value.set(2 / width, 2 / height);
  }
  override render(renderer: WebGLRenderer, write: WebGLRenderTarget, read: WebGLRenderTarget) {
    const { contact, camera, probe, blend, quad } = this;
    if (!contact || !camera) return;
    this.depth = read.depthTexture;
    for (const { uniforms } of [probe, blend]) { uniforms.depth!.value = this.depth; uniforms.back!.value.copy(camera.projectionMatrixInverse); }
    Object.assign(probe.uniforms.reach!, { value: contact.reach });
    Object.assign(probe.uniforms.lens!, { value: camera.projectionMatrix.elements[5]! / 2 });
    quad.material = probe;
    renderer.setRenderTarget(this.soft);
    quad.render(renderer);
    blend.uniforms.tDiffuse!.value = read.texture;
    blend.uniforms.power!.value = contact.power;
    quad.material = blend;
    renderer.setRenderTarget(this.renderToScreen ? null : write);
    quad.render(renderer);
  }
  override dispose() {
    for (const item of [this.soft, this.probe, this.blend, this.quad]) item.dispose();
  }
}
