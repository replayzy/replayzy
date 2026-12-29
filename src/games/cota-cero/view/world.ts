import { BackSide, DirectionalLight, Group, MathUtils, Matrix4, Mesh, PerspectiveCamera, PMREMGenerator, Quaternion, Scene, ShaderMaterial, SphereGeometry, Vector3 } from 'three';
import type { Material, Texture, WebGLRenderer, WebGLRenderTarget } from 'three';
import type { View } from '@/game-kit';
import type { Land } from '../land';
import { AIR, createAir, sunlight } from './air';
import type { Air, Weather } from './air';
import { Beams, createDepth, Sparks, Tails } from './fx';
import { forest, heightTexture, outdoor, reliefPass, reliefTarget, terrain, water } from './ground';
import { buildJet, buildSite, missileGeometry } from './jets';
import type { Jet, Paint as JetPaint } from './jets';
import { paintSkins } from './skins';
import { release } from './stage';
import { town } from './town';

export type Paint = (material: Material, target: WebGLRenderTarget | null, layer?: number) => void;
const SUN = 20;

/** Zona de vuelo: lo que se ve, y las piezas que la partida coloca en cada fotograma. */
export class SkyWorld {
  readonly scene = new Scene();
  /** Fuego, humo y luz: se pinta después de las nubes. */
  readonly fx = new Scene();
  readonly camera = new PerspectiveCamera(60, 1, 3, 70000);
  readonly air: Air = createAir();
  readonly depth = createDepth();
  readonly sparks: Sparks;
  readonly beams: Beams;
  readonly tails: Tails;
  /** Un salto de cámara: no hay que mezclar con el fotograma anterior. */
  cut = true;
  blur = 0.55;
  hurt = 0;
  flash = 1;
  private readonly sun = new DirectionalLight('#ffffff', 1);
  private readonly jets = new Map<string, { jet: Jet; used: boolean }>();
  private readonly sites = new Map<string, { group: Group; used: boolean }>();
  private readonly darts: Mesh[] = [];
  private dartsUsed = 0;
  private trees: Mesh | null = null;
  private readonly held: { dispose(): void }[] = [];
  private readonly reach: number;

  constructor(readonly land: Land, readonly weather: Weather) {
    const { air, sun } = this;
    const [height, bearing] = weather.sun.map(MathUtils.degToRad) as [number, number];
    air.uSun.value.set(Math.sin(bearing) * Math.cos(height), Math.sin(height), -Math.cos(bearing) * Math.cos(height));
    sun.color.copy(sunlight(height, weather.haze));
    if (weather.night > 0.5) sun.color.set('#a9bfe6').multiplyScalar(0.8);
    sun.intensity = SUN * weather.power;
    air.uSunColor.value.copy(sun.color).multiplyScalar(sun.intensity);
    air.uHaze.value = weather.haze;
    air.uNight.value = weather.night;
    air.uCover.value = weather.cover;
    air.uLayer.value.set(weather.base, weather.top);
    this.reach = land.zone === 'ciudad' ? 620 : 60;
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -this.reach, right: this.reach, top: this.reach, bottom: -this.reach, near: 10, far: 3000 });
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = land.zone === 'ciudad' ? 0.6 : 0.05;
    this.scene.add(sun, sun.target);
    if (land.buildings.length) this.scene.add(town(air, land));
    this.sparks = new Sparks(this.fx, air, this.depth);
    this.beams = new Beams(this.fx, air, this.depth);
    this.tails = new Tails(this.fx, air, this.depth);
  }

  /** Lo que se calcula en la tarjeta gráfica al abrir la zona: texturas, relieve y reflejos. */
  prepare(renderer: WebGLRenderer, paint: Paint) {
    const { air, land, scene } = this;
    const skins = paintSkins(paint);
    const heights = heightTexture(land);
    air.uHeights.value = heights;
    const relief = reliefTarget();
    const pass = reliefPass(air);
    paint(pass, relief);
    pass.dispose();
    air.uRelief.value = relief.texture;
    this.held.push(heights, relief);
    scene.add(terrain(air, skins, land.zone));
    if (land.zone !== 'canon') scene.add(water(air, skins, land.zone));
    this.trees = forest(air, land.zone);
    if (this.trees) scene.add(this.trees);

    const dome = new Scene();
    const material = new ShaderMaterial({
      side: BackSide, depthWrite: false, uniforms: { ...air, ground: { value: GROUNDS[land.zone] } },
      vertexShader: 'varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `${AIR} varying vec3 way; uniform vec3 ground; void main() { vec3 d = normalize(way); vec3 low = ground * (uSunColor * max(uSun.y, 0.) * .32 + skyAt(vec3(0., 1., 0.)) * .8); gl_FragColor = vec4(mix(airGlow(d), low, smoothstep(.02, -.22, d.y)), 1.); }`,
    });
    dome.add(new Mesh(new SphereGeometry(50, 48, 32), material));
    const maker = new PMREMGenerator(renderer);
    const mirror = maker.fromScene(dome, 0, 0.1, 100);
    scene.environment = mirror.texture;
    this.held.push(mirror, material, maker);
  }
  /** Árboles según lo que aguante el dispositivo, de 0 a 1. */
  detail(trees: number) {
    if (this.trees) {
      const geometry = this.trees.geometry as unknown as { instanceCount: number; userData: { full: number } };
      geometry.instanceCount = Math.round(geometry.userData.full * trees);
    }
  }

  begin(time: number) {
    this.air.uTime.value = time;
    this.air.uWind.value.set(time * 9, time * 4);
    this.beams.begin();
    this.dartsUsed = 0;
    for (const item of [...this.jets.values(), ...this.sites.values()]) item.used = false;
  }
  /** Avión con nombre propio: se crea la primera vez y después solo se mueve. */
  jet(id: string, kind: string, paint: JetPaint, ego = false): Jet {
    let item = this.jets.get(id);
    if (!item) {
      const jet = buildJet(kind, paint, this.air, this.depth, ego);
      this.scene.add(jet.group);
      this.fx.add(jet.flames);
      this.jets.set(id, (item = { jet, used: true }));
    }
    item.used = true;
    return item.jet;
  }
  site(id: string, kind: string): Group {
    let item = this.sites.get(id);
    if (!item) {
      const group = buildSite(kind, this.air);
      this.scene.add(group);
      this.sites.set(id, (item = { group, used: true }));
    }
    item.used = true;
    return item.group;
  }
  private dart: { body: ReturnType<typeof missileGeometry>; skin: Material } | null = null;
  missile(): Mesh {
    this.dart ??= { body: missileGeometry(2.2), skin: outdoor(this.air, { color: '#cfd0cc', roughness: 0.5 }) };
    const n = this.dartsUsed++;
    if (!this.darts[n]) {
      this.darts.push(new Mesh(this.dart.body, this.dart.skin));
      this.scene.add(this.darts[n]!);
    }
    return this.darts[n]!;
  }
  flush() {
    for (const { jet, used } of this.jets.values()) {
      jet.group.visible = jet.flames.visible = used;
      jet.flames.position.copy(jet.group.position);
      jet.flames.quaternion.copy(jet.group.quaternion);
      jet.flames.scale.copy(jet.group.scale);
    }
    for (const { group, used } of this.sites.values()) group.visible = used;
    this.darts.forEach((mesh, i) => (mesh.visible = i < this.dartsUsed));
    this.beams.flush();
    this.sparks.flush();
    this.tails.flush();
  }

  /** La sombra sigue a quien juega, a saltos de un punto para que no tiemble. */
  light(x: number, y: number, z: number) {
    const step = (this.reach * 2) / 2048;
    const snap = (v: number) => Math.round(v / (step * 4)) * step * 4;
    this.sun.target.position.set(snap(x), this.reach > 100 ? 40 : snap(y), snap(z));
    this.sun.position.copy(this.sun.target.position).addScaledVector(this.air.uSun.value, 1500);
  }

  private readonly basis = new Matrix4();
  private readonly turn = new Quaternion();
  aim(view: View, fov: number, eye: Vector3, look: Vector3, up: Vector3) {
    const { camera } = this;
    const aspect = view.width / view.height;
    camera.aspect = aspect;
    camera.fov = MathUtils.radToDeg(2 * Math.atan(Math.tan(MathUtils.degToRad(fov / 2)) * Math.max(1, 1 / aspect)));
    camera.updateProjectionMatrix();
    camera.position.copy(eye);
    this.basis.lookAt(eye, look, up);
    camera.quaternion.copy(this.turn.setFromRotationMatrix(this.basis));
    camera.updateMatrixWorld();
  }
  private readonly spot = new Vector3();
  project(view: View, x: number, y: number, z: number) {
    this.spot.set(x, y, z).applyMatrix4(this.camera.matrixWorldInverse);
    const ahead = this.spot.z < -1;
    this.spot.applyMatrix4(this.camera.projectionMatrix);
    return { x: ((this.spot.x + 1) / 2) * view.width, y: ((1 - this.spot.y) / 2) * view.height, ahead };
  }

  effects(depth: Texture, cloud: Texture, info: Texture, width: number, height: number) {
    const { tDepth, tCloud, tCloudInfo, uScreen, uPlanes } = this.depth;
    tDepth.value = depth;
    tCloud.value = cloud;
    tCloudInfo.value = info;
    uScreen.value.set(width, height);
    uPlanes.value.set(this.camera.near, this.camera.far);
  }
  dispose() {
    release(this.scene);
    release(this.fx);
    for (const item of this.held) item.dispose();
  }
}
const GROUNDS = { sierra: new Vector3(0.11, 0.12, 0.08), ciudad: new Vector3(0.13, 0.13, 0.12), canon: new Vector3(0.34, 0.18, 0.1), islas: new Vector3(0.04, 0.1, 0.12) };
