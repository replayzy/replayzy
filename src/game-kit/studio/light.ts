import { BackSide, Color, Mesh, MeshBasicMaterial, PlaneGeometry, Scene, ShaderMaterial, SphereGeometry, Vector3 } from 'three';
import type { Triple } from './model';

/** Cúpula con dos colores y horizonte. */
export function dome(top: string, middle: string, low: string, power = 1): Mesh {
  return new Mesh(new SphereGeometry(200, 32, 24), new ShaderMaterial({
    side: BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new Color(top) }, middle: { value: new Color(middle) }, low: { value: new Color(low) }, power: { value: power } },
    vertexShader: 'varying vec3 way; void main() { way = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform vec3 top, middle, low; uniform float power; varying vec3 way; void main() { float h = normalize(way).y; vec3 c = h > 0. ? mix(middle, top, pow(h, .55)) : mix(middle, low, smoothstep(0., .25, -h)); gl_FragColor = vec4(c * power, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }',
  }));
}
/** Plató para los reflejos: una cúpula y paneles de luz (`at`, ancho, alto, color, fuerza). */
export function studio(sky: Mesh, panels: readonly (readonly [at: Triple, width: number, height: number, color: string, power: number])[]): Scene {
  const scene = new Scene();
  scene.add(sky);
  for (const [at, width, height, color, power] of panels) {
    const material = new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: 2 });
    const panel = new Mesh(new PlaneGeometry(width, height), material);
    panel.position.copy(new Vector3(...at));
    panel.lookAt(0, 0, 0);
    scene.add(panel);
  }
  return scene;
}
