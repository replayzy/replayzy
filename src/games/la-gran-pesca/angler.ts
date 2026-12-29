import { Group, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import type { BufferGeometry, Material } from 'three';
import { clamp } from '@/game-kit/math';
import { cable, Drag, join, orb, Person, pulse, ring, rod, smooth, Spring, strut, waver } from '@/game-kit/studio';
import type { Piece, Triple } from '@/game-kit/studio';
import { CREW } from './crew';

const LONG = 2.75;
const [WAY, SIDE, UP, OUT] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];

export interface Watch {
  time: number;
  phase: 'ready' | 'down' | 'up' | 'count';
  /** Peces enganchados, de 0 a 1. */
  load: number;
  /** Balanceo de la barca, de lado y de proa. */
  roll: number;
  pitch: number;
}

/** Quien pesca, con su caña. Mira a -z; la caña es una vara que se dobla de verdad. */
export class Angler {
  readonly group = new Group();
  /** Punta de la caña, dentro de `group`. */
  readonly tip = new Vector3();
  private readonly person: Person;
  private readonly blank: { mesh: Mesh<BufferGeometry>; rest: Float32Array; face: Float32Array }[] = [];
  private readonly reel = new Group();
  private readonly crank = new Group();
  private readonly lift = new Spring(6.5, 0.55, 0.5);
  private readonly bend = new Spring(13, 0.28, 0.2);
  private readonly aim = new Spring(5, 0.7, 0.2);
  private readonly back = new Spring(5.5, 0.6);
  private readonly sink = new Spring(8, 0.5);
  private readonly roll = new Spring(3.6, 0.45);
  private readonly pitch = new Spring(3.6, 0.45);
  private readonly look = new Spring(6, 0.75);
  private readonly nod = new Spring(6, 0.7);
  private readonly wind = new Spring(4, 1);
  private readonly hands = [new Drag(15, 0.8), new Drag(13, 0.75)] as const;
  private last = -Infinity;
  private turn = 0;
  private pump = 0;
  private since = 9;
  private proud = 9;

  constructor(id: string) {
    this.person = new Person(CREW[id] ?? CREW.abuelo!);
    this.group.add(this.person.group);
    const flex = (pieces: Piece[], material: Material) => {
      const geometry = join(pieces);
      const [spots, face] = [geometry.getAttribute('position'), geometry.getAttribute('normal')];
      const mesh = new Mesh(geometry as BufferGeometry, material);
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.blank.push({ mesh, rest: Float32Array.from(spots.array), face: Float32Array.from(face.array) });
    };
    const steel = new MeshStandardMaterial({ color: '#b4b8ba', roughness: 0.3, metalness: 0.9, vertexColors: true });
    const pole = cable(Array.from({ length: 7 }, (_, i): Triple => [0, 0, (-LONG * i) / 6]), 0.0165, { color: '#241c18' });
    const spots = pole.getAttribute('position');
    for (let i = 0; i < spots.count; i++) { const thin = 1 + (spots.getZ(i) / LONG) * 0.74; spots.setXY(i, spots.getX(i) * thin, spots.getY(i) * thin); }
    const cork = (from: number, to: number, r: number) => rod(r, r * 0.94, to - from, { at: [0, 0, -(from + to) / 2], turn: [Math.PI / 2, 0, 0], color: '#a88458' }, 14);
    flex([pole, cork(0, 0.3, 0.026), cork(0.46, 0.66, 0.024), orb(0.03, { color: '#241c18' }, 12), ...[0.3, 0.46, 0.66].map((z) => ring(0.024, 0.005, { at: [0, 0, -z], color: '#8c3428' }))], new MeshStandardMaterial({ roughness: 0.45, vertexColors: true }));
    flex([0.36, 0.52, 0.67, 0.8, 0.91, 0.995].map((t, i) => ring(0.028 - i * 0.0035, 0.0035, { at: [0, -0.036 + i * 0.004, -LONG * t] })), steel);
    // Carrete bajo la caña, con su manivela.
    const add = (parent: Group, pieces: Piece[], material: Material) => { const mesh = new Mesh(join(pieces), material); mesh.castShadow = true; parent.add(mesh); };
    add(this.reel, [rod(0.05, 0.05, 0.062, { at: [0, -0.085, 0], turn: [0, 0, Math.PI / 2] }), ...[-1, 1].map((k) => rod(0.062, 0.062, 0.009, { at: [k * 0.035, -0.085, 0], turn: [0, 0, Math.PI / 2] }, 24)), strut([0, -0.015, -0.03], [0, -0.05, 0], 0.012)], steel);
    add(this.crank, [strut([0, 0, 0], [0.02, 0.07, 0], 0.007), rod(0.012, 0.012, 0.03, { at: [-0.004, 0, 0], turn: [0, 0, Math.PI / 2] })], steel);
    add(this.crank, [rod(0.0135, 0.0135, 0.05, { at: [0.045, 0.07, 0], turn: [0, 0, Math.PI / 2], color: '#241c18' })], new MeshStandardMaterial({ roughness: 0.6, vertexColors: true }));
    this.crank.position.set(0.045, -0.085, 0);
    this.reel.add(this.crank);
    this.group.add(this.reel);
  }

  /** Lanza: la caña sale de atrás hacia delante y vibra. */
  cast() {
    this.since = 0;
    this.lift.speed += 5.5;
    this.back.speed += 2.2;
  }
  /** La captura sale del agua: tirón arriba y paso atrás. */
  land() {
    this.proud = 0;
    this.lift.speed += 3.2;
    this.back.speed += 1.6;
    this.bend.speed -= 5;
  }
  /** Un pez más en la caja. */
  sold() {
    this.sink.speed -= 0.35;
    this.nod.speed -= 0.8;
  }

  /** Punto de la caña a una distancia `t` (0 a 1) de la culata. */
  private at(t: number, curl: number, from: Triple, target: Vector3) {
    return target.copy(WAY).multiplyScalar(LONG * t * (1 - curl * curl * 0.13 * t * t)).add(OUT.set(...from)).setY(target.y - curl * t ** 2.3 * LONG * 0.42);
  }

  pose({ time, phase, load, roll, pitch }: Watch) {
    const gap = time - this.last;
    const dt = gap > 0 && gap < 0.5 ? Math.min(gap, 0.05) : 0;
    this.last = time;
    this.since += dt;
    this.proud += dt;
    const pulling = phase === 'up' ? 1 : 0;
    const winding = this.wind.to(pulling, dt);
    const strain = pulling * (0.4 + load * 0.6);

    // Sube la caña con el cuerpo y recoge al bajarla: tirones desiguales, no un vaivén.
    this.pump = pulling ? this.pump + dt * (0.95 + waver(time * 0.5, 4) * 0.3) : 0;
    const stroke = this.pump % 1;
    const heave = pulling * (smooth(stroke / 0.38) - smooth((stroke - 0.46) / 0.5));
    this.turn += dt * winding * (8 + (1 - heave) * 9);

    // Esperando, de vez en cuando pica algo pequeño y se tantea.
    const wait = phase === 'ready' ? 1 : 0;
    const bite = wait * pulse((time * 0.11 + 0.35) % 1, 0, 0.012, 0.09);
    const check = wait * pulse((time * 0.11 + 0.3) % 1, 0.03, 0.09, 0.2);
    // Al soltar, primero atrás y enseguida adelante.
    const whip = pulse(this.since, 0, 0.07, 0.2);
    const throwing = pulse(this.since, 0.1, 0.24, 0.7);
    const cheer = pulse(this.proud, 0, 0.25, 1.5);

    const lift = this.lift.to({ ready: 0.47, down: 0.2, up: 0.42 + heave * 0.42, count: 0.72 }[phase] + check * 0.2 + whip * 0.7 - throwing * 0.45 + cheer * 0.25 + waver(time * 0.4, 1) * 0.035, dt);
    const curl = this.bend.to(clamp(0.14 + strain * (0.5 + heave * 0.35) + bite * 0.12 + (phase === 'count' ? 0.3 * (1 - smooth(this.proud / 1.4)) : 0) - this.lift.speed * 0.07 + pulling * waver(time * 8, 2) * 0.07 * (0.5 + load), -0.35, 1.05), dt) + bite * waver(time * 14, 3) * 0.05;
    const swing = this.aim.to(0.2 + pulling * waver(time * 0.7, 5) * 0.12 + waver(time * 0.25, 6) * 0.04, dt);
    const back = this.back.to(strain * (0.45 + heave * 0.55) + whip * 0.5 - throwing * 0.6 + cheer * 0.35, dt);
    const sink = this.sink.to(strain * (0.35 + (1 - heave) * 0.3) + throwing * 0.4 + waver(time * 0.35, 7) * 0.1, dt);
    // El cuerpo compensa el balanceo con retraso, como quien lleva años a bordo.
    const [side, fore] = [this.roll.to(roll, dt), this.pitch.to(pitch, dt)];
    const breath = Math.sin(time * 1.5 + waver(time * 0.2, 8)) * 0.004;
    const shift = waver(time * 0.22, 9);

    const hip: Triple = [shift * 0.07 - side * 0.7, 0.925 - sink * 0.12 - Math.abs(shift) * 0.025 + breath, 0.02 + back * 0.16 + fore * 0.5];
    const lean: Triple = [0.1 - back * 0.42 + (phase === 'down' ? 0.16 : 0) * smooth(this.since / 0.6) + fore * 1.2 + check * 0.05, -0.12 + swing * 0.3 - back * 0.1, side * 2 - shift * 0.06];

    // La culata se apoya en la cadera y la vara manda sobre las manos.
    const butt: Triple = [hip[0] + 0.13, hip[1] + 0.1 + breath, hip[2] - 0.17 - back * 0.02];
    WAY.set(Math.sin(swing) * Math.cos(lift), Math.sin(lift), -Math.cos(swing) * Math.cos(lift));
    SIDE.set(Math.cos(swing), 0, Math.sin(swing));
    UP.crossVectors(SIDE, WAY).normalize();
    for (const { mesh, rest, face } of this.blank) {
      const { position, normal } = mesh.geometry.attributes as Record<string, { array: Float32Array; needsUpdate: boolean }>;
      for (let i = 0; i < rest.length; i += 3) {
        const [x, y, t] = [rest[i]!, rest[i + 1]!, -rest[i + 2]! / LONG];
        // Cuánto se ha torcido la vara en este punto.
        const dip = Math.max(0, curl) * 0.97 * Math.max(0, t) ** 1.3 + Math.min(0, curl) * 0.97 * Math.max(0, t) ** 1.3;
        const [c, s] = [Math.cos(dip), Math.sin(dip)];
        this.at(Math.max(0, t), curl, butt, OUT_AT);
        const extra = t < 0 ? t * LONG : 0;
        for (let j = 0; j < 3; j++) {
          const [side3, up3, way3] = [SIDE.getComponent(j), UP.getComponent(j), WAY.getComponent(j)];
          position!.array[i + j] = OUT_AT.getComponent(j) + side3 * x + (up3 * c + way3 * s) * y + way3 * extra;
          normal!.array[i + j] = side3 * face[i]! + (up3 * c + way3 * s) * face[i + 1]! - (way3 * c - up3 * s) * face[i + 2]!;
        }
      }
      position!.needsUpdate = normal!.needsUpdate = true;
    }
    this.at(1, curl, butt, this.tip);
    const seat = this.at(0.145, curl, butt, OUT_AT).clone();
    this.reel.position.copy(seat);
    this.reel.rotation.set(lift, -swing, 0, 'YXZ');
    this.crank.rotation.x = -this.turn;
    this.reel.updateMatrix();
    this.crank.updateMatrix();

    // La izquierda sostiene; la derecha da a la manivela o descansa en la culata.
    const hold = this.at(0.205, curl, butt, OUT_AT).addScaledVector(UP, -0.005);
    const left = this.hands[0].to([hold.x, hold.y, hold.z], dt);
    const knob = KNOB.set(0.055, 0.07, 0).applyMatrix4(this.crank.matrix).applyMatrix4(this.reel.matrix);
    const rest = this.at(0.055, curl, butt, OUT_AT);
    // Al soltar pez, un gesto corto con la mano libre.
    const grab = clamp(winding * 1.1, 0, 1);
    const right = this.hands[1].to([rest.x + (knob.x - rest.x) * grab, rest.y + (knob.y - rest.y) * grab + cheer * 0.03, rest.z + (knob.z - rest.z) * grab], dt);
    // Mano y vara no se separan: el muelle solo suaviza el cambio de una a otra.
    const tight = (hand: Triple, x: number, y: number, z: number): Triple => { const far = Math.hypot(hand[0] - x, hand[1] - y, hand[2] - z); const k = far > 0.03 ? 0.03 / far : 1; return [x + (hand[0] - x) * k, y + (hand[1] - y) * k, z + (hand[2] - z) * k]; };
    const way: Triple = [WAY.x, WAY.y, WAY.z];
    const glance = this.look.to((wait ? waver(time * 0.23, 10) * 0.75 : waver(time * 0.6, 11) * 0.18) - 0.1, dt);
    const gaze = this.nod.to({ ready: -0.06 - bite * 0.12, down: -0.42, up: -0.3 + heave * 0.1, count: 0.02 }[phase] + waver(time * 0.3, 12) * 0.06 + whip * 0.1, dt);
    this.person.pose({
      hip, lean, hands: [tight(left, hold.x, hold.y, hold.z), grab > 0.9 ? [knob.x, knob.y, knob.z] : right],
      feet: [[-0.13, 0.036, -0.13 - throwing * 0.02], [0.16, 0.036, 0.1 + back * 0.03]], soles: [[0, 0.12, 0], [0, -0.42, 0]],
      look: [gaze, glance], knees: [0.14, 0.34], elbows: [0.42 + heave * 0.2, 0.75 + heave * 0.15],
    }, [[-way[0], -way[1], -way[2]], grab > 0.5 ? [SIDE.x, SIDE.y, SIDE.z] : way], waver(time * 0.9, 13) * 0.16 + 0.12);
  }
}
const OUT_AT = new Vector3();
const KNOB = new Vector3();
