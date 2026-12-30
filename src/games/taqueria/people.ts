import { BufferAttribute, Group, Mesh, MeshPhysicalMaterial, Vector3 } from 'three';
import type { BufferGeometry } from 'three';
import { clamp, damp, lerp } from '@/game-kit/math';
import { model } from '@/game-kit/three';
import { apron, cable, cardigan, cut, Drag, Gait, jeans, join, Person, pullover, rod, shirt, slab, Spring, suit, tailor, tone, turned, uniform, waver, zipped } from '@/game-kit/studio';
import type { Clothes, Print, Tone, Triple } from '@/game-kit/studio';
import type { GuestKind } from './days';

interface Role extends Clothes { bulk?: number; tall?: number; hat?: readonly [string, string]; mask?: readonly [string, string]; guitar?: boolean }
const slacks = (color: string): Print => jeans(color, 'rgb(0 0 0 / .3)');
const sport = { shoes: 'deportiva', boots: '#d0ccc4', sole: '#e4e0d8', socks: '#d8d4cc' } as const;
const dressy = { shoes: 'zapato', boots: '#1c1614' } as const;
const wrestler = (id: string, mask: readonly [string, string], coat: string): Role => ({ ...dressy, id, build: 'ancha', bulk: 1.24, tall: 1.04, skin: '#a87050', hair: '#1c1412', eyes: '#28180c', style: 'calvo', shirt: pullover(mask[0], { band: mask[1] }), over: 'abierta', coat: suit(coat, mask[1]), legs: slacks(mask[0]), belt: mask[1], cuff: coat, mask });
const mariachi = (id: string, extra: Partial<Role>): Role => ({ ...dressy, id, build: 'ancha', skin: '#a87450', hair: '#181210', eyes: '#28180c', whiskers: 'bigote', shirt: uniform('#e4e0d8', '#c89c4c', { tie: '#a02820' }), over: 'chaqueta', coat: zipped('#1c1c20', '#0c0c0e', '#d8b050', '#24242a'), legs: slacks('#1c1c20'), belt: '#c89c4c', cuff: '#e4e0d8', hat: ['#1c1a1c', '#c8a050'], guitar: true, ...extra });
const ROLES: Record<GuestKind, readonly Role[]> = {
  n: [
    { ...sport, id: 'taco-mostaza', build: 'seca', skin: '#c08c68', hair: '#38241a', eyes: '#3c2818', stubble: 1, shirt: pullover('#d8d0bc'), over: 'chaqueta', coat: zipped('#b8842c', '#8c6420', '#d8d0bc'), coatGrain: 'cotton', legs: jeans('#34445c'), cuff: '#b8842c' },
    { ...sport, id: 'taco-trenza', build: 'fina', skin: '#a06c4c', hair: '#181210', eyes: '#28180c', tail: true, shirt: pullover('#1c6c6c', { band: '#e4d8bc' }), legs: jeans('#2c3850'), cuff: '#1c6c6c' },
    { ...dressy, id: 'taco-flores', build: 'fina', skin: '#8c5a3c', hair: '#181210', eyes: '#28180c', style: 'melena', shirt: shirt('#b8542c', { stripes: 'rgb(255 220 180 / .3)' }), legs: slacks('#d0c4a8'), cuff: '#b8542c' },
    { ...sport, id: 'taco-lila', build: 'fina', skin: '#d0a488', hair: '#a8743c', eyes: '#54705c', tail: true, glasses: '#38241c', shirt: pullover('#e0d8c8'), over: 'abierta', coat: cardigan('#54486c', '#c8b88c'), legs: jeans('#3c4c64'), cuff: '#54486c' },
    { ...dressy, id: 'taco-palma', build: 'ancha', bulk: 1.12, skin: '#a87450', hair: '#241814', eyes: '#28180c', whiskers: 'bigote', shirt: shirt('#e0d8c4', { checks: 'rgb(120 60 40 / .3)' }), legs: jeans('#3c4454'), belt: '#5c3c24', cuff: '#e0d8c4', hat: ['#c8a868', '#5c3424'] },
    { ...sport, id: 'taco-gorra', build: 'seca', skin: '#c89070', hair: '#3c281c', eyes: '#54402c', cap: ['#a02c24', '#741c18'], shirt: pullover('#2c6444', { word: '10', ink: '#e8e0cc' }), legs: jeans('#48505c'), cuff: '#2c6444' },
  ],
  a: [
    { ...dressy, id: 'taco-abuela', build: 'fina', tall: 0.93, bulk: 1.1, skin: '#c89c84', hair: '#c4c0b8', eyes: '#54646c', style: 'mono', glasses: '#8c6c34', shirt: shirt('#e0d4c4'), over: 'chaqueta', coat: cardigan('#6c4468', '#d8c49c'), legs: slacks('#a08474'), kerchief: '#b8842c', cuff: '#6c4468' },
    { ...dressy, id: 'taco-abuela-2', build: 'fina', tall: 0.92, bulk: 1.14, skin: '#a87858', hair: '#a8a49c', eyes: '#3c2818', style: 'mono', shirt: shirt('#d8ccb8'), over: 'chaqueta', coat: cardigan('#2c5c5c', '#d8c49c'), legs: slacks('#a08474'), kerchief: '#8c2c34', cuff: '#2c5c5c' },
  ],
  p: [
    { ...dressy, id: 'taco-oficina', build: 'seca', skin: '#d0a484', hair: '#5c3820', eyes: '#54646c', shirt: uniform('#dce0e4', '#c8ccd0', { tie: '#8c2420' }), over: 'abierta', coat: suit('#3c4454', '#303848'), legs: slacks('#38404e'), belt: '#241814', cuff: '#dce0e4' },
    { ...dressy, id: 'taco-reparto', build: 'fina', skin: '#a87050', hair: '#1c1412', eyes: '#28180c', tail: true, shirt: shirt('#dcd8d0'), over: 'abierta', coat: suit('#6c6454', '#5c5444'), legs: slacks('#28282c'), cuff: '#dcd8d0' },
    { ...sport, id: 'taco-mensajero', build: 'seca', skin: '#8c5c40', hair: '#181210', eyes: '#28180c', cap: ['#c0642c', '#94481c'], shirt: pullover('#38383c'), over: 'chaleco', coat: zipped('#c0642c', '#94481c', '#d8d8d0'), coatGrain: 'cotton', legs: slacks('#303034'), cuff: '#38383c' },
  ],
  l: [wrestler('taco-azul', ['#1c4490', '#d8ac3c'], '#7c1c24'), wrestler('taco-rojo', ['#a0201c', '#dcd8cc'], '#24242a'), wrestler('taco-verde', ['#1c6848', '#dcc070'], '#38285c')],
  m: [mariachi('taco-mariachi', {}), mariachi('taco-mariachi-2', { build: 'seca', skin: '#c08c68', gray: '#a8a098', hair: '#8c847c', bulk: 1.04 })],
  c: [{ ...dressy, id: 'taco-critica', build: 'fina', tall: 1.03, skin: '#d0a890', hair: '#1c1210', eyes: '#54646c', style: 'melena', glasses: '#141214', beanie: '#8c1c3c', shirt: pullover('#1c1a1e'), over: 'abierta', coat: suit('#8c1c3c', '#6c142c'), legs: slacks('#1c1a1e'), kerchief: '#dcd4c0', cuff: '#1c1a1e' }],
};
const TAQUERO: Role = { ...dressy, id: 'taco-taquero', build: 'ancha', bulk: 1.14, skin: '#a87450', hair: '#241814', eyes: '#28180c', whiskers: 'bigote', stubble: 1, cap: ['#e0dcd0', '#c8c0b0'], shirt: shirt('#d8d0bc'), over: 'mandil', coat: apron('#8c2820', 'rgb(0 0 0 / .2)'), coatGrain: 'cotton', legs: slacks('#38383c'), kerchief: '#b8842c', cuff: '#d8d0bc' };

/** Sombrero de ala ancha: jarano de charro o de palma. */
function brimmed([color, band]: readonly [string, string]): Mesh {
  const rim = Array.from({ length: 9 }, (_, i) => [0.098 + i * 0.0185, 0.062 + (i / 8) ** 2.4 * 0.05] as const);
  const g = join([turned([[0.1, 0.066], ...rim, [0.25, 0.118], ...rim.toReversed().map(([r, y]) => [r, y - 0.006] as const)], { color }, 48), turned([[0.106, 0.06], [0.1, 0.13], [0.074, 0.205], [0.04, 0.226], [0, 0.216]], { color }, 40), turned([[0.112, 0.064], [0.11, 0.094], [0.104, 0.094], [0.104, 0.064]], { color: band }, 40), turned([[0.243, 0.112], [0.252, 0.116], [0.252, 0.122], [0.243, 0.12]], { color: band }, 48)]);
  return model(g, new MeshPhysicalMaterial({ roughness: 0.82, vertexColors: true, side: 2 }));
}
/** Máscara de lucha: sale de la propia cara, con huecos en ojos, nariz y boca. */
function masked(person: Person, [color, trim]: readonly [string, string]) {
  const face = person.head.children.find((child): child is Mesh => child instanceof Mesh);
  if (!face) return;
  const g = (face.geometry as BufferGeometry).clone();
  const [spot, normal] = [g.getAttribute('position'), g.getAttribute('normal')];
  const tint = new Float32Array(spot.count * 3);
  const [base, line] = [tone(color), tone(trim)];
  for (let i = 0; i < spot.count; i++) {
    const [x, y, z] = [spot.getX(i), spot.getY(i), spot.getZ(i)];
    const s = Math.abs(x);
    const front = z < -0.03;
    const eye = front ? Math.hypot((s - 0.032) / 1.35, (y - 0.006 - (s - 0.032) * 0.25) / 0.85) : 1;
    const mouth = front ? Math.hypot(x / 1.6, y + 0.064) : 1;
    const nose = front ? Math.hypot(x, (y + 0.03) * 0.9) : 1;
    const hole = Math.min(eye - 0.016, mouth - 0.018, nose - 0.012);
    const out = hole > 0 ? 0.0045 : -0.004;
    spot.setXYZ(i, x + normal.getX(i) * out, y + normal.getY(i) * out, z + normal.getZ(i) * out);
    const c: Tone = hole < 0.0085 || (front && Math.abs(x) < 0.006 + Math.max(0, y - 0.03) * 0.35 && y > 0.03) ? line : base;
    tint.set(c, i * 3);
  }
  g.setAttribute('color', new BufferAttribute(tint, 3));
  person.head.add(model(g, new MeshPhysicalMaterial({ roughness: 0.42, sheen: 0.5, clearcoat: 0.2, vertexColors: true })));
}
/** Guitarra a la espalda. */
function guitar(): Group {
  const at = new Group();
  const outline = Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * Math.PI * 2; const r = 0.15 + 0.032 * Math.cos(a * 2) - 0.022 * Math.sin(a) ; return [Math.cos(a) * r * 0.9, Math.sin(a) * r * 1.35] as const; });
  at.add(model(join([cut(outline, 0.08, 0.006, { color: '#a8642c' }), cut(outline.map(([x, y]) => [x * 0.97, y * 0.97] as const), 0.086, 0.002, { color: '#d09c54' }), slab(0.045, 0.5, 0.02, 0.005, { at: [0, 0.42, 0.036], color: '#38241a' }), slab(0.06, 0.12, 0.018, 0.006, { at: [0, 0.71, 0.03], color: '#241610' }), rod(0.042, 0.042, 0.09, { at: [0, 0.05, 0], turn: [Math.PI / 2, 0, 0], color: '#180f0b' }, 24)]), new MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 0.8, vertexColors: true })));
  at.add(model(cable([[0.0, 0.62, 0.02], [0.18, 0.4, -0.2], [0.12, 0.0, -0.26], [0, -0.18, 0]], 0.008, { color: '#241a14' }), new MeshPhysicalMaterial({ roughness: 0.8, vertexColors: true })));
  at.position.set(0.02, 0.36, 0.25);
  at.rotation.set(0.1, Math.PI, 0.6);
  return at;
}
/** Una persona de metro setenta, en las medidas del puesto. */
export const SIZE = 1.72;
export type Doing = 'queue' | 'wait' | 'eat' | 'angry';
const mix = (a: Triple, b: Triple, t: number): Triple => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** Cliente: hace cola con el móvil, se apoya en el mostrador, mira el reloj y se va con su taco. */
export class Customer {
  readonly group = new Group();
  /** Dónde lleva el taco, en el mundo. */
  readonly grip = new Vector3();
  private readonly person: Person;
  private readonly gait = new Gait();
  private readonly blends = { queue: new Spring(7, 0.85), wait: new Spring(7, 0.85), eat: new Spring(8, 0.7), angry: new Spring(12, 0.6), worry: new Spring(5, 0.8), jump: new Spring(13, 0.5) };
  private readonly look = [new Spring(6, 0.75), new Spring(5, 0.7)] as const;
  private readonly tilt = new Spring(8, 0.65, 0.04);
  private readonly hands = [new Drag(13, 0.68), new Drag(12, 0.68)] as const;
  private moving = 0;
  readonly tall: number;
  constructor(role: Role, readonly seed: number) {
    this.person = new Person({ id: role.id, jacket: role.shirt, trousers: role.legs, skin: role.skin, hair: role.hair, tail: role.tail ?? false, head: 'bare', cap: '#000', trim: '#000', gloves: '#000', boots: '#000', buff: '#000', bulk: role.bulk ?? 1, build: tailor(role) });
    if (role.hat) this.person.hat.add(brimmed(role.hat));
    if (role.mask) masked(this.person, role.mask);
    if (role.guitar) this.person.torso.add(guitar());
    this.tall = role.tall ?? 1;
    this.group.add(this.person.group);
    this.group.scale.setScalar(SIZE * this.tall);
  }
  /** `worry` y `cheer` van de 0 a 1. */
  pose(time: number, dt: number, { speed, doing, worry, cheer, music = false }: { speed: number; doing: Doing; worry: number; cheer: number; music?: boolean }) {
    const { blends, seed } = this;
    this.moving = damp(this.moving, speed > 0.3 ? 1 : 0, 10, dt);
    const { moving } = this;
    const step = this.gait.step(clamp(speed / SIZE, 0, 4.6), dt, undefined, 0.09);
    const on = (name: 'queue' | 'wait' | 'eat' | 'angry') => clamp(blends[name].to(doing === name ? 1 : 0, dt), 0, 1.1);
    const [queue, wait, eat, angry] = [on('queue') * (1 - moving), on('wait') * (1 - moving), on('eat'), on('angry') * (1 - moving * 0.6)];
    const fret = blends.worry.to(worry, dt) * wait;
    const joy = blends.jump.to(cheer, dt);
    const still = 1 - moving;
    const beat = music ? Math.sin(time * 7 + seed) * 0.5 : 0;
    const shift = (waver(time * 0.3, seed) * 0.03 + beat * 0.02) * still;
    const lean = this.tilt.to(0.02 + moving * 0.08 + wait * 0.17 - angry * 0.16 + fret * 0.05 - joy * 0.08, dt);
    const swing = step.twist * 0.19 * moving;
    const breath = Math.sin(time * 1.7 + seed) * 0.004;
    const hip: Triple = [step.sway * 0.02 * moving + shift, 0.9 + step.sink * moving + joy * 0.02 + Math.abs(beat) * 0.012 * still + breath, wait * 0.02];
    const bite = (Math.sin(time * 3.2) * 0.5 + 0.5) ** 3;
    const tap = Math.max(0, Math.sin(time * 13)) * 0.025 * fret;
    const hand = (i: 0 | 1): Triple => {
      const k = i ? 1 : -1;
      let at: Triple = [k * 0.27, 0.8 + Math.abs(swing) * 0.12 + breath, -0.04 - k * swing];
      // En la cola, el móvil en una mano; en el mostrador, las dos encima.
      at = mix(at, i ? [0.12, 1.16 + breath, -0.3] : seed % 2 ? [-0.02, 1.02, -0.2] : [-0.27, 0.82, 0], queue * (seed % 3 === 2 ? 0 : 1));
      at = mix(at, [k * (0.24 + waver(time * 0.25, seed + i) * 0.03), 0.955 + (i ? tap : 0), -0.6 + (i ? 0 : 0.04)], wait);
      if (!i) at = mix(at, [-0.08, 1.24, -0.3], fret * clamp(waver(time * 0.5, seed + 4) * 4, 0, 1));
      at = mix(at, i ? [0.07 + bite * 0.01, 1.28 + bite * 0.15, -0.3 + bite * 0.09] : [-0.24, 1.0, -0.2], eat);
      at = mix(at, [k * (0.4 + Math.sin(time * 11 + i) * 0.03), 1.42 + Math.sin(time * 9 + i * 2) * 0.05, -0.28], angry);
      return this.hands[i].to(at, dt) as Triple;
    };
    const [left, right] = [hand(0), hand(1)];
    const reading = queue * (seed % 3 === 2 ? 0 : 1);
    const nod = this.look[0].to(-0.02 - reading * 0.32 - wait * (0.2 + waver(time * 0.4, seed) * 0.22) + eat * bite * 0.1 - angry * 0.02 - fret * 0.05, dt);
    const turn = this.look[1].to((waver(time * 0.33, seed + 2) * (reading ? 0.15 : 0.45) + beat * 0.1) * still * (1 - angry) + Math.sin(time * 9) * 0.22 * angry, dt);
    this.person.pose({
      hip, lean: [lean, step.twist * 0.07 * moving + shift, step.sway * 0.03 * moving - shift * 1.5], hands: [left, right],
      feet: step.feet.map((foot, i): Triple => mix(foot, [(i ? 1 : -1) * 0.115, 0.036, i ? 0.03 : -0.05], still)) as [Triple, Triple], soles: [mix(step.soles[0], [0, 0.13, 0], still), mix(step.soles[1], [0, -0.13, 0], still)],
      look: [nod, turn], elbows: [0.45, 0.45], knees: 0.13,
    }, [[1 - wait * 0.2, wait ? 0.1 : 0.4, 0], [-1 + wait * 0.2, wait ? 0.1 : 0.4, 0]], clamp(speed * 0.06, 0.02, 0.4));
    this.group.updateMatrixWorld();
    this.grip.set(right[0] - 0.05, right[1] + 0.045, right[2] - 0.05).applyMatrix4(this.group.matrixWorld);
  }
}
/** Reparte la gente: cada tipo tiene sus caras y no se repiten mientras haya otra libre. */
export class Cast {
  private readonly pool: { kind: GuestKind; variant: number; one: Customer; busy: boolean }[] = [];
  constructor(private readonly join: (one: Customer) => void) {}
  take(kind: GuestKind, look: number): Customer {
    const roles = ROLES[kind];
    const free = this.pool.filter((item) => item.kind === kind && !item.busy);
    const used = new Set(this.pool.filter((item) => item.kind === kind && item.busy).map(({ variant }) => variant));
    const wanted = roles.map((_, i) => (look + i) % roles.length).find((i) => !used.has(i)) ?? look % roles.length;
    let item = free.find(({ variant }) => variant === wanted);
    if (!item) {
      item = { kind, variant: wanted, one: new Customer(roles[wanted]!, look * 1.7 + this.pool.length), busy: true };
      this.pool.push(item);
      this.join(item.one);
    }
    item.busy = true;
    item.one.group.visible = true;
    return item.one;
  }
  /** Prepara a alguien antes de que haga falta. Devuelve a quien ha preparado, si quedaba alguien. */
  ready(kinds: readonly GuestKind[]): Customer | null {
    for (const kind of kinds) for (let variant = 0; variant < ROLES[kind].length; variant++) {
      if (this.pool.some((item) => item.kind === kind && item.variant === variant)) continue;
      const one = new Customer(ROLES[kind][variant]!, variant * 1.7 + this.pool.length);
      one.pose(0, 1 / 60, { speed: 0, doing: 'queue', worry: 0, cheer: 0 });
      one.group.visible = false;
      this.pool.push({ kind, variant, one, busy: false });
      this.join(one);
      return one;
    }
    return null;
  }
  drop(one: Customer) {
    const item = this.pool.find((other) => other.one === one);
    if (item) item.busy = false;
    one.group.visible = false;
  }
}
export const cook = () => new Customer(TAQUERO, 5);
