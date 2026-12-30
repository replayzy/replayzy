import { Group, MeshPhysicalMaterial, MeshStandardMaterial, Vector3 } from 'three';
import { clamp, damp, lerp } from '@/game-kit/math';
import { model } from '@/game-kit/three';
import { area, Drag, flight, Gait, jeans, join, Person, pullover, rod, shirt, slab, Spring, suit, tailor, turned, uniform, waver, zipped } from '@/game-kit/studio';
import type { Clothes, Print, Triple } from '@/game-kit/studio';

interface Role extends Clothes { bulk?: number; tall?: number }
const slacks = (color: string): Print => jeans(color, 'rgb(0 0 0 / .3)');
/** Traje de neopreno: paneles y costuras marcadas. */
const neoprene = (color: string, panel: string): Print => (ctx, back) => { zipped(color, '#0c1014', '#c8ccc8')(ctx, back); for (const k of [-1, 1]) area(ctx, panel, [[k * 0.12, 0.82], [k * 0.2, 0.82], [k * 0.24, 1.36], [k * 0.15, 1.3]]); };
const street = { shoes: 'deportiva', boots: '#2c2c30', sole: '#c8c4b8', socks: '#28282c' } as const;
const dressy = { shoes: 'zapato', boots: '#181412' } as const;
/** Mapi, con cada uno de sus trajes. */
const LOOKS: Record<string, Role> = {
  capucha: { ...street, id: 'museo-capucha', build: 'fina', skin: '#c08c6c', hair: '#38241a', eyes: '#4c3420', tail: true, shirt: pullover('#8c8478'), over: 'sudadera', coat: pullover('#7c2c28'), legs: jeans('#2c3440'), cuff: '#7c2c28' },
  boina: { ...dressy, id: 'museo-boina', build: 'fina', skin: '#d0a084', hair: '#241a14', eyes: '#54646c', style: 'melena', beanie: '#24508c', shirt: shirt('#e0dccc', { stripes: '#2c3c5c' }), over: 'abierta', coat: suit('#28344c', '#1c2438'), legs: slacks('#24262c'), kerchief: '#a83428', cuff: '#28344c' },
  momia: { ...street, id: 'museo-bata', build: 'fina', skin: '#a87454', hair: '#181210', eyes: '#3c2818', style: 'mono', glasses: '#28241f', shirt: shirt('#7c98a8'), over: 'abierta', coat: suit('#dcd8cc', '#ccc8bc'), legs: slacks('#54584c'), cuff: '#dcd8cc' },
  dino: { ...street, id: 'museo-paleo', build: 'fina', skin: '#c8987c', hair: '#8c4c24', eyes: '#54705c', tail: true, cap: ['#94804c', '#6c5c34'], shirt: shirt('#b0a47c'), over: 'chaleco', coat: zipped('#6c6438', '#38341c', '#a89468'), coatGrain: 'cotton', legs: slacks('#7c6c4c'), boots: '#5c4028', kerchief: '#3c6840', cuff: '#b0a47c' },
  buzo: { ...street, id: 'museo-buzo', build: 'fina', skin: '#b88468', hair: '#c0a068', eyes: '#4c7080', tail: true, shirt: pullover('#1c2428'), over: 'chaqueta', coat: neoprene('#1c2830', '#d8a424'), coatGrain: 'leather', legs: neoprene('#1c2830', '#1c2830'), cuff: '#1c2830' },
  cometa: { ...dressy, id: 'museo-vuelo', build: 'fina', skin: '#8c5c40', hair: '#181210', eyes: '#3c2818', style: 'mono', shirt: pullover('#d8d8d4'), over: 'chaqueta', coat: flight('#c8ccd0'), coatGrain: 'cotton', legs: slacks('#bcc0c4'), belt: '#38404c', cuff: '#c8ccd0' },
  espia: { ...dressy, id: 'museo-espia', build: 'fina', skin: '#d0a488', hair: '#1c1412', eyes: '#54646c', style: 'melena', shirt: uniform('#e8e4dc', '#18181c', { tie: '#18181c', badge: '#e8e4dc' }), over: 'abierta', coat: suit('#1c1c22', '#101014'), legs: slacks('#1c1c22'), gloves: '#141416', cuff: '#e8e4dc' },
  joya: { ...dressy, id: 'museo-gala', build: 'fina', skin: '#a87050', hair: '#201612', eyes: '#3c2818', style: 'mono', shirt: shirt('#e0c884', { button: '#fff0c0' }), over: 'abierta', coat: suit('#5c1c4c', '#c89c3c', 'rgb(240 200 110 / .16)'), legs: slacks('#2c1828'), kerchief: '#d8b050', belt: '#c89c3c', cuff: '#e0c884' },
};
const GUARDS: readonly Role[] = [
  { ...dressy, id: 'museo-guardia', build: 'ancha', bulk: 1.12, skin: '#b88468', hair: '#38281c', eyes: '#3c2818', whiskers: 'bigote', stubble: 1, cap: ['#1c2c4c', '#10182c'], shirt: uniform('#8ca4bc', '#d8c890', { tie: '#182034', badge: '#d8b050' }), over: 'chaqueta', coat: zipped('#24365c', '#141e38', '#c8b070', '#1c2a4a'), legs: slacks('#1c2438'), belt: '#141416', cuff: '#24365c' },
  { ...dressy, id: 'museo-guardia-2', build: 'seca', tall: 1.03, skin: '#8c5c40', hair: '#181210', eyes: '#28180c', cap: ['#1c2c4c', '#10182c'], shirt: uniform('#9cb0c4', '#d8c890', { tie: '#182034', badge: '#d8b050' }), legs: slacks('#1c2438'), belt: '#141416', cuff: '#9cb0c4' },
  { ...dressy, id: 'museo-guardia-3', build: 'fina', skin: '#d0a488', hair: '#7c4424', eyes: '#54705c', tail: true, cap: ['#1c2c4c', '#10182c'], shirt: uniform('#9cb0c4', '#d8c890', { tie: '#182034', badge: '#d8b050' }), over: 'chaleco', coat: zipped('#24365c', '#141e38', '#c8b070'), coatGrain: 'cotton', legs: slacks('#1c2438'), belt: '#141416', cuff: '#9cb0c4' },
];
const dress = (role: Role) => new Person({ id: role.id, jacket: role.shirt, trousers: role.legs, skin: role.skin, hair: role.hair, tail: role.tail ?? false, head: 'bare', cap: '#000', trim: '#000', gloves: '#000', boots: '#000', buff: '#000', bulk: role.bulk ?? 1, build: tailor(role) });
/** Una casilla mide un metro sesenta. */
const SIZE = 0.62;
const mix = (a: Triple, b: Triple, t: number): Triple => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** Cámara réflex, con su objetivo y su flash. */
function reflex(): Group {
  const group = new Group();
  const shell = new MeshPhysicalMaterial({ color: '#1c1c1e', roughness: 0.55, clearcoat: 0.2, vertexColors: true });
  group.add(model(join([slab(0.15, 0.095, 0.06, 0.012), slab(0.06, 0.04, 0.055, 0.01, { at: [0, 0.06, 0] }), rod(0.036, 0.04, 0.09, { at: [0, -0.004, -0.07], turn: [Math.PI / 2, 0, 0] }, 20), slab(0.034, 0.1, 0.05, 0.012, { at: [0.068, -0.002, -0.016] }), slab(0.05, 0.05, 0.05, 0.008, { at: [0, 0.105, 0.004] })]), shell));
  group.add(model(join([rod(0.031, 0.031, 0.006, { at: [0, -0.004, -0.117], turn: [Math.PI / 2, 0, 0], color: '#5c7ca0' }, 20), slab(0.042, 0.03, 0.006, 0.002, { at: [0, 0.108, -0.024], color: '#f0f0ec' })]), new MeshPhysicalMaterial({ roughness: 0.06, metalness: 0.3, clearcoat: 1, vertexColors: true })));
  return group;
}
export interface Sneak { speed: number; hidden: boolean; aim: number; caught: boolean; won: boolean }
/** Quien hace las fotos: anda agachada, con la cámara lista, y se encoge tras las plantas. */
export class Photographer {
  readonly group = new Group();
  private readonly person: Person;
  private readonly camera = reflex();
  private readonly gait = new Gait();
  private readonly low = new Spring(9, 0.8, 0.1);
  private readonly tilt = new Spring(10, 0.6, 0.2);
  private readonly lift = new Spring(13, 0.72);
  private readonly fright = new Spring(14, 0.5);
  private readonly look = [new Spring(7, 0.7), new Spring(6, 0.7)] as const;
  private readonly hands = [new Drag(20, 0.7), new Drag(18, 0.7)] as const;
  private moving = 0;
  constructor(skin: string) {
    this.person = dress(LOOKS[skin] ?? LOOKS.capucha!);
    this.group.add(this.person.group);
    this.person.group.add(this.camera);
    this.group.scale.setScalar(SIZE);
  }
  pose(time: number, dt: number, { speed, hidden, aim, caught, won }: Sneak) {
    this.moving = damp(this.moving, speed > 0.3 ? 1 : 0, 12, dt);
    const step = this.gait.step(clamp(speed / SIZE, 0, 5), dt, 0.35, 0.1);
    const low = this.low.to(hidden ? 1 : caught || won ? 0 : 0.28 + this.moving * 0.18, dt);
    const lift = this.lift.to(aim > 0 ? 1 : 0, dt);
    const fear = this.fright.to(caught ? 1 : 0, dt);
    const lean = this.tilt.to(hidden ? 0.5 : 0.1 + low * 0.35 + this.moving * 0.16 - fear * 0.4 - lift * 0.1, dt);
    const breath = Math.sin(time * 2) * 0.004;
    const hip: Triple = [step.sway * 0.018 * this.moving, 0.92 - low * 0.36 + step.sink * this.moving + breath, 0.04 + low * 0.1];
    const [c, s] = [Math.cos(lean), Math.sin(lean)];
    // Punto pegado al pecho, que se inclina con el tronco.
    const chest = (x: number, y: number, z: number): Triple => [hip[0] + x, hip[1] + y * c + z * s, hip[2] + z * c - y * s];
    const rest = chest(0.02, 0.3 + step.twist * 0.01, -0.3);
    const eye = chest(0.0, 0.655, -0.2);
    const at = mix(rest, eye, lift);
    const up = (k: number): Triple => chest(k * 0.36, 0.56 + waver(time * 3, k + 2) * 0.02, -0.16);
    const cheer = won ? Math.sin(time * 7) * 0.02 : 0;
    const hand = (i: 0 | 1): Triple => { const k = i ? 1 : -1; const hold: Triple = [at[0] + k * 0.085, at[1] - 0.012, at[2] + 0.03]; return this.hands[i].to(mix(won && i === 0 ? chest(-0.3, 0.62 + cheer, -0.2) : hold, up(k), fear), dt) as Triple; };
    const [left, right] = [hand(0), hand(1)];
    this.camera.position.set(...(fear > 0.4 || won ? [right[0], right[1] + 0.02, right[2] - 0.05] as Triple : at));
    this.camera.rotation.set(lerp(-0.35, 0.05, lift) - lean * 0.2, 0, fear * 0.7);
    const still = 1 - this.moving;
    const wide = hidden ? 0.05 : 0;
    const feet = step.feet.map((foot, i): Triple => mix(foot, [(i ? 1 : -1) * (0.12 + wide), 0.036, (i ? 0.16 : -0.14) * (0.4 + low)], still)) as [Triple, Triple];
    const nod = this.look[0].to(lift ? -lean * 0.2 : hidden ? 0.05 : 0.02 + waver(time * 0.6, 3) * 0.08, dt);
    const turn = this.look[1].to((1 - lift) * (1 - fear) * waver(time * (hidden ? 0.8 : 0.45), 6) * (hidden ? 0.8 : 0.5), dt);
    this.person.pose({ hip, lean: [lean, step.twist * 0.06 * this.moving, step.sway * 0.03 * this.moving], hands: [left, right], feet, soles: [mix(step.soles[0], [0, 0, 0], still), mix(step.soles[1], [low * -0.5, 0, 0], still)], look: [nod, turn], elbows: [0.7 - lift * 0.2, 0.7 - lift * 0.2], knees: [0.3 + low * 0.2, 0.3 + low * 0.2] }, [[0.2, 1, 0], [-0.2, 1, 0]], clamp(speed * 0.16, 0.02, 0.6));
  }
}

/** Vigilante de noche: anda con la linterna por delante. */
export class Guard {
  readonly group = new Group();
  /** Dónde está la bombilla, en el mundo. */
  readonly lamp = new Vector3();
  private readonly person: Person;
  private readonly torch: Group;
  private readonly gait = new Gait();
  private readonly tilt = new Spring(8, 0.6, 0.04);
  private readonly hand = new Drag(13, 0.6);
  private readonly look = new Spring(5, 0.7);
  private readonly seed: number;
  private moving = 0;
  constructor(index: number) {
    this.seed = index * 5 + 1;
    const role = GUARDS[index % GUARDS.length]!;
    this.person = dress(role);
    this.torch = new Group();
    this.torch.add(model(join([rod(0.017, 0.017, 0.17, { turn: [Math.PI / 2, 0, 0], color: '#1c1c1e' }, 14), turned([[0.017, 0.08], [0.031, 0.105], [0.031, 0.13], [0.027, 0.13]], { turn: [-Math.PI / 2, 0, 0], color: '#28282c' }, 18)]), new MeshStandardMaterial({ roughness: 0.35, metalness: 0.6, vertexColors: true })));
    const glass = model(rod(0.026, 0.026, 0.004, { at: [0, 0, -0.127], turn: [Math.PI / 2, 0, 0] }, 16), new MeshStandardMaterial({ color: '#fff4d8', emissive: '#fff0c8', emissiveIntensity: 7 }));
    glass.castShadow = false;
    this.torch.add(glass);
    this.person.group.add(this.torch);
    this.group.add(this.person.group);
    this.group.scale.setScalar(SIZE * (role.tall ?? 1));
  }
  pose(time: number, dt: number, speed: number, alert: boolean) {
    this.moving = damp(this.moving, speed > 0.2 ? 1 : 0, 9, dt);
    const step = this.gait.step(clamp(speed / SIZE, 0, 3.4), dt, 0, 0.1);
    const still = 1 - this.moving;
    const lean = this.tilt.to(alert ? 0.22 : 0.02 + this.moving * 0.07, dt);
    const sweep = waver(time * 0.5, this.seed) * 0.05 * still;
    const grip = this.hand.to(alert ? [0.13, 1.37, -0.46] : [0.21 + sweep, 1.16 + step.twist * 0.012, -0.34], dt) as Triple;
    this.torch.position.set(grip[0], grip[1] + 0.012, grip[2] - 0.05);
    this.torch.rotation.set(-0.16, -sweep * 2, 0);
    const swing = step.twist * 0.17 * this.moving;
    const idle = waver(time * 0.3, this.seed + 2);
    this.person.pose({
      hip: [step.sway * 0.02 * this.moving + idle * 0.012 * still, 0.905 + step.sink * this.moving + Math.sin(time * 1.6 + this.seed) * 0.003, 0], lean: [lean, step.twist * 0.05 * this.moving, step.sway * 0.02 * this.moving],
      hands: [alert ? [-0.3, 1.3, -0.4] : [-0.27, 0.8 + Math.abs(swing) * 0.1, 0.02 + swing], grip], feet: step.feet.map((foot, i): Triple => mix(foot, [(i ? 1 : -1) * 0.12, 0.036, i ? 0.03 : -0.04], still)) as [Triple, Triple], soles: [mix(step.soles[0], [0, 0.12, 0], still), mix(step.soles[1], [0, -0.12, 0], still)],
      look: [-0.1, this.look.to(alert ? 0 : waver(time * 0.35, this.seed + 7) * 0.3 * still, dt)], elbows: [0.45, 0.5], knees: 0.14,
    }, [[0.1, 1, 0], [0, 1, 0]], 0.02);
    this.group.updateMatrixWorld();
    this.torch.getWorldPosition(this.lamp);
  }
}
