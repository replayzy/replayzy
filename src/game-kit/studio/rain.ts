import { Color, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from 'three';
import type { Object3D, PerspectiveCamera } from 'three';

const BOX = 'vec3(34., 15., 34.)';
/** Lluvia alrededor de la cámara: trazos que caen y salpicaduras en el suelo. Todo se mueve en la gráfica. */
export class Rain {
  readonly meshes: Mesh[];
  private readonly shared = { eye: { value: new Vector3() }, ahead: { value: new Vector3() }, shift: { value: new Vector3() }, way: { value: new Vector3() }, ink: { value: new Color('#c8d4e0') }, amount: { value: 0 }, clock: { value: 0 }, level: { value: 0 } };

  constructor(parent: Object3D, drops = 2600, splashes = 420) {
    const sheet = (count: number) => {
      const geometry = new InstancedBufferGeometry();
      const plane = new PlaneGeometry(1, 1);
      geometry.setIndex(plane.index);
      geometry.setAttribute('position', plane.getAttribute('position'));
      const seeds = new Float32Array(count * 4);
      let s = 9;
      for (let i = 0; i < seeds.length; i++) seeds[i] = (s = (s * 16807) % 2147483647) / 2147483647;
      geometry.setAttribute('seed', new InstancedBufferAttribute(seeds, 4));
      geometry.instanceCount = count;
      return geometry;
    };
    const make = (geometry: InstancedBufferGeometry, vertexShader: string, fragmentShader: string) => {
      const mesh = new Mesh(geometry, new ShaderMaterial({ transparent: true, depthWrite: false, side: 2, uniforms: this.shared, vertexShader, fragmentShader }));
      mesh.frustumCulled = false;
      mesh.renderOrder = 6;
      parent.add(mesh);
      return mesh;
    };
    this.meshes = [
      make(sheet(drops), `attribute vec4 seed; uniform vec3 eye, ahead, shift, way; uniform float amount; varying vec2 at; varying float faint;
        void main() {
          at = position.xy;
          vec3 middle = eye + ahead * 14.;
          vec3 p = mod(seed.xyz * ${BOX} + shift - middle, ${BOX}) - ${BOX} * .5 + middle;
          vec3 streak = way * (.7 + seed.w * .6);
          vec3 side = normalize(cross(streak, p - eye));
          float d = length(p - eye);
          p += streak * position.y + side * position.x * (.007 + d * .0009);
          faint = step(seed.w, amount) * smoothstep(.8, 3., d) * smoothstep(20., 9., d);
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
        }`, `uniform vec3 ink; varying vec2 at; varying float faint;
        void main() { float a = faint * (1. - abs(at.x) * 2.) * (1. - pow(abs(at.y) * 2., 3.)) * .3; if (a < .004) discard; gl_FragColor = vec4(ink, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`),
      make(sheet(splashes), `attribute vec4 seed; uniform vec3 eye, ahead, shift; uniform float amount, clock, level; varying vec2 at; varying float faint, age;
        float h(float n) { return fract(sin(n) * 43758.5453); }
        void main() {
          at = position.xy;
          float beat = clock * 3.4 + seed.w * 13.; age = fract(beat); float id = floor(beat) + seed.x * 91.;
          vec3 box = vec3(22., 1., 22.), middle = eye + ahead * 10.;
          vec3 p = mod(vec3(h(id), 0., h(id + 3.7)) * box + vec3(shift.x, 0., shift.z) - middle, box) - box * .5 + middle;
          float size = .035 + age * .06;
          vec3 right = normalize(vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]));
          p = vec3(p.x, level + .012, p.z) + right * position.x * size * 1.5 + vec3(0., 1., 0.) * (position.y + .5) * size * .9;
          faint = step(seed.y, amount) * (1. - age);
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
        }`, `uniform vec3 ink; varying vec2 at; varying float faint, age;
        void main() { vec2 p = vec2(at.x * 2., at.y + .5); float a = 0.; for (int i = 0; i < 5; i++) { float k = float(i) * .4 - .8; vec2 q = vec2(k * (.25 + age * .8), age * (1.6 - abs(k) * .7) * (1. - age) * 2.2 + .05); a += smoothstep(.13, .02, length((p - q) * vec2(1., .7))); } a = min(a, 1.) * faint * .5; if (a < .004) discard; gl_FragColor = vec4(ink, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`),
    ];
  }

  /** `speed`: velocidad del aire respecto a la cámara, en m/s. `travel`: metros que se ha desplazado el suelo. */
  update(camera: PerspectiveCamera, { amount, time, level = 0, speed, travel = [0, 0, 0], color }: { amount: number; time: number; level?: number; speed: readonly [number, number, number]; travel?: readonly [number, number, number]; color: string }) {
    const { eye, ahead, shift, way, ink, clock } = this.shared;
    for (const mesh of this.meshes) mesh.visible = amount > 0.01;
    eye.value.copy(camera.position);
    camera.getWorldDirection(ahead.value).setY(0).normalize();
    shift.value.set((travel[0] + time * 1.2) % 34e3, -(time * 13) % 15e3, travel[2] % 34e3);
    way.value.set(speed[0] + 1.2, speed[1] - 13, speed[2]).multiplyScalar(1 / 42);
    ink.value.set(color);
    this.shared.amount.value = amount;
    this.shared.level.value = level;
    clock.value = time;
  }
}
