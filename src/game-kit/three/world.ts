import { Color, DirectionalLight, Fog, HemisphereLight, MathUtils, PerspectiveCamera, Scene, Vector3 } from 'three';
import type { View } from '../types';

export interface Mood {
  sky: string;
  /** Luz que llega del cielo y la que rebota en el suelo. */
  above: string;
  below: string;
  sun: string;
  /** Fuerza de la luz de ambiente y del sol. */
  ambient: number;
  power: number;
}

interface WorldOptions { mood: Mood; near: number; far: number; sun?: readonly [number, number, number]; shadow?: number; detail?: number }

const mixed = new Color();

/** Escena con cielo, niebla, sol con sombra y cámara. */
export class World {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(60, 1, 0.1, 400);
  protected readonly sky: Color;
  protected readonly fog: Fog;
  protected readonly hemisphere: HemisphereLight;
  protected readonly sun: DirectionalLight;
  private readonly from: Vector3;

  constructor({ mood, near, far, sun = [-9, 18, 7], shadow = 22, detail = 1024 }: WorldOptions) {
    this.sky = new Color(mood.sky);
    this.fog = new Fog(mood.sky, near, far);
    this.scene.background = this.sky;
    this.scene.fog = this.fog;
    this.camera.far = far + 40;
    this.hemisphere = new HemisphereLight(mood.above, mood.below, mood.ambient);
    this.sun = new DirectionalLight(mood.sun, mood.power);
    this.from = new Vector3(...sun);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(detail, detail);
    this.sun.shadow.bias = -0.0012;
    this.sun.shadow.normalBias = 0.04;
    Object.assign(this.sun.shadow.camera, { left: -shadow, right: shadow, top: shadow, bottom: -shadow, near: 1, far: 70 });
    this.scene.add(this.hemisphere, this.sun, this.sun.target);
  }

  /** Mezcla dos ambientes: para pasar del atardecer a la noche. */
  blend(a: Mood, b: Mood, t: number) {
    const mix = (target: Color, key: 'sky' | 'above' | 'below' | 'sun') => target.set(a[key]).lerp(mixed.set(b[key]), t);
    mix(this.sky, 'sky');
    this.fog.color.copy(this.sky);
    mix(this.hemisphere.color, 'above');
    mix(this.hemisphere.groundColor, 'below');
    mix(this.sun.color, 'sun');
    this.hemisphere.intensity = MathUtils.lerp(a.ambient, b.ambient, t);
    this.sun.intensity = MathUtils.lerp(a.power, b.power, t);
  }

  /** La sombra sigue a quien juega. */
  light(x: number, y: number, z: number) {
    this.sun.target.position.set(x, y, z);
    this.sun.position.set(x + this.from.x, y + this.from.y, z + this.from.z);
  }

  /** `fov` es el ángulo vertical en apaisado; en vertical se abre para que se vea lo mismo a los lados. */
  aim(view: View, fov: number, eye: readonly [number, number, number], look: readonly [number, number, number], exact = false) {
    const aspect = view.width / view.height;
    const wide = MathUtils.radToDeg(2 * Math.atan(Math.tan(MathUtils.degToRad(fov / 2)) * (exact ? 1 : Math.max(1, 0.82 / aspect))));
    if (this.camera.aspect !== aspect || this.camera.fov !== wide) {
      this.camera.aspect = aspect;
      this.camera.fov = wide;
      this.camera.updateProjectionMatrix();
    }
    this.camera.position.set(...eye);
    this.camera.lookAt(...look);
    this.camera.updateMatrixWorld();
  }

  /** Punto del suelo (a la altura `level`) que hay debajo de un punto de la pantalla. */
  floorAt(view: View, x: number, y: number, level = 0) {
    this.spot.set((x / view.width) * 2 - 1, 1 - (y / view.height) * 2, 0.5).unproject(this.camera).sub(this.camera.position);
    if (this.spot.y > -1e-4) return null;
    const t = (level - this.camera.position.y) / this.spot.y;
    return { x: this.camera.position.x + this.spot.x * t, z: this.camera.position.z + this.spot.z * t };
  }

  private readonly spot = new Vector3();
  /** Dónde cae en la pantalla un punto del mundo. */
  project(view: View, x: number, y: number, z: number) {
    this.spot.set(x, y, z).project(this.camera);
    return { x: ((this.spot.x + 1) / 2) * view.width, y: ((1 - this.spot.y) / 2) * view.height, ahead: this.spot.z < 1 };
  }

  private framed: { key: string; distance: number; shift: number } | null = null;
  /**
   * Coloca la cámara lo más cerca posible sin que `points` se salgan de la zona libre (entre `top` y `low`).
   * `place` recibe la distancia y el desplazamiento hacia el espectador, y devuelve dónde está la cámara y adónde mira.
   */
  frame(view: View, fov: number, free: { top: number; low: number; margin?: number }, points: readonly Point3[], place: (distance: number, shift: number) => readonly [Point3, Point3]) {
    const key = `${view.width}|${view.height}|${free.top}|${free.low}|${points.length}`;
    if (this.framed?.key !== key) {
      let [distance, shift] = [6, 0];
      for (let i = 0; i < 160; i++) {
        this.aim(view, fov, ...place(distance, shift), true);
        const spots = points.map((point) => this.project(view, ...point));
        const [xs, ys] = [spots.map(({ x }) => x), spots.map(({ y }) => y)];
        const [y0, y1] = [Math.min(...ys), Math.max(...ys)];
        const off = (y0 + y1) / 2 - (free.top + free.low) / 2;
        shift += (off / (view.height / (2 * distance * Math.tan(MathUtils.degToRad(fov / 2))))) * 0.8;
        if (y1 - y0 > free.low - free.top || Math.max(...xs) - Math.min(...xs) > view.width - (free.margin ?? 8) || spots.some(({ ahead }) => !ahead)) distance *= 1.025;
        else if (Math.abs(off) < 3) break;
      }
      this.framed = { key, distance, shift };
    }
    this.aim(view, fov, ...place(this.framed.distance, this.framed.shift), true);
  }
}

type Point3 = readonly [number, number, number];
