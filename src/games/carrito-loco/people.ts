import { Group } from 'three';
import { clamp, damp, lerp } from '@/game-kit/math';
import { apron, area, Drag, fill, Gait, jeans, line, Person, pullover, shirt, smooth, Spring, tailor, uniform, waver, zipped } from '@/game-kit/studio';
import type { Clothes, Print, Triple } from '@/game-kit/studio';

interface Role extends Clothes { bulk?: number; tall?: number; /** Color del carro. */ cart: string }
const slacks = (color: string): Print => jeans(color, 'rgb(0 0 0 / .3)');
/** Falda de cuadros o lisa, con tablas. */
const skirt = (color: string, check = ''): Print => (ctx) => {
  fill(ctx, color);
  if (check) for (let v = 0.4; v < 1; v += 0.06) { line(ctx, check, 0.014, [[-0.5, v], [0.5, v]]); line(ctx, check, 0.014, [[v - 0.7, 0.4], [v - 0.7, 1]]); }
  for (let x = -0.4; x < 0.4; x += 0.07) line(ctx, 'rgb(0 0 0 / .2)', 0.004, [[x, 0.4], [x * 0.5, 0.95]]);
};
/** Rebeca de punto con botones. */
const cardigan = (color: string, button: string): Print => (ctx, back) => {
  fill(ctx, color);
  for (let y = 0.83; y < 1.48; y += 0.011) line(ctx, 'rgb(0 0 0 / .13)', 0.0035, [[-0.64, y], [0.64, y]]);
  if (back) return;
  for (const k of [-1, 1]) line(ctx, 'rgb(0 0 0 / .3)', 0.003, [[k * 0.045, 0.84], [k * 0.045, 1.1], [k * 0.09, 1.42]]);
  for (let y = 0.88; y < 1.1; y += 0.055) { ctx.fillStyle = button; ctx.beginPath(); ctx.arc(-0.032, y, 0.0075, 0, 7); ctx.fill(); }
};
/** Traje con solapas y raya diplomática. */
const suit = (color: string, dark: string, stripe = ''): Print => (ctx, back) => {
  fill(ctx, color);
  if (stripe) for (let x = -0.62; x < 0.62; x += 0.022) line(ctx, stripe, 0.0014, [[x, 0.8], [x, 1.5]]);
  if (back) { line(ctx, 'rgb(0 0 0 / .4)', 0.003, [[0, 0.83], [0, 1.45]]); return; }
  for (const k of [-1, 1]) { area(ctx, dark, [[k * 0.018, 1.08], [k * 0.05, 1.42], [k * 0.12, 1.36], [k * 0.105, 1.29], [k * 0.125, 1.27]]); line(ctx, 'rgb(0 0 0 / .45)', 0.006, [[k * 0.08, 0.94], [k * 0.15, 0.95]]); }
  for (const y of [0.98, 1.06]) { ctx.fillStyle = '#181614'; ctx.beginPath(); ctx.arc(-0.03, y, 0.0085, 0, 7); ctx.fill(); }
};
/** Mono de vuelo: parches, bandera y bolsillos con cremallera. */
const flight = (color: string): Print => (ctx, back) => {
  zipped(color, 'rgb(0 0 0 / .4)', '#d8d4c8')(ctx, back);
  for (const k of [-1, 1]) line(ctx, '#d8d8d0', 0.012, [[k * 0.16, 0.84], [k * 0.17, 1.4]]);
  if (back) return;
  area(ctx, '#24406c', [[0.05, 1.25], [0.12, 1.25], [0.12, 1.31], [0.05, 1.31]]); line(ctx, '#e8e4d8', 0.006, [[0.058, 1.28], [0.112, 1.28]]);
  ctx.fillStyle = '#e8e4d8'; ctx.beginPath(); ctx.arc(-0.09, 1.28, 0.034, 0, 7); ctx.fill(); ctx.fillStyle = '#24406c'; ctx.beginPath(); ctx.arc(-0.09, 1.28, 0.027, 0, 7); ctx.fill(); ctx.fillStyle = '#e8e4d8'; ctx.beginPath(); ctx.arc(-0.082, 1.285, 0.013, 0, 7); ctx.fill();
};
const flat = { shoes: 'zapato', boots: '#2c2420' } as const;
const sport = { shoes: 'deportiva', boots: '#d0ccc4', sole: '#e4e0d8', socks: '#d8d4cc' } as const;
const ROLES: Record<string, Role> = {
  abuela: { ...flat, id: 'super-abuela', build: 'fina', tall: 0.94, bulk: 1.08, cart: '#b42820', skin: '#c89880', hair: '#b8b4ac', eyes: '#54646c', style: 'mono', glasses: '#2c2420', shirt: shirt('#d8ccb8'), over: 'abierta', coat: cardigan('#74384c', '#c8a868'), legs: slacks('#a08474'), skirt: skirt('#3c3840', 'rgb(150 90 100 / .35)'), kerchief: '#b89450', cuff: '#74384c' },
  peque: { ...sport, id: 'super-nico', build: 'fina', tall: 0.9, bulk: 0.94, cart: '#d8a428', skin: '#c89070', hair: '#5c3820', eyes: '#54402c', cap: ['#24508c', '#1c3c68'], shirt: pullover('#d8d4c8'), over: 'sudadera', coat: pullover('#2c5c94', { band: '#d8a83c' }), legs: jeans('#3c4c64'), boots: '#a83028', cuff: '#2c5c94' },
  chef: { ...flat, id: 'super-chef', build: 'ancha', bulk: 1.18, cart: '#2c6c40', skin: '#b07c5c', hair: '#28201c', eyes: '#3c2818', stubble: 1, whiskers: 'bigote', style: 'calvo', beanie: '#e4e0d8', shirt: uniform('#dcd8d0', '#282420'), over: 'mandil', coat: apron('#e0dcd4', 'rgb(0 0 0 / .16)'), coatGrain: 'cotton', legs: slacks('#50545c'), kerchief: '#9c2820', cuff: '#dcd8d0' },
  perro: { ...sport, id: 'super-paseadora', build: 'fina', cart: '#c86428', skin: '#8c5c40', hair: '#201612', eyes: '#3c2818', tail: true, shirt: pullover('#d8d0bc'), over: 'chaqueta', coat: zipped('#3c6848', '#24402c', '#c8c4b8', '#28483a'), coatGrain: 'cotton', legs: slacks('#38383c'), cuff: '#3c6848' },
  ninja: { ...flat, id: 'super-cajera', build: 'fina', cart: '#54545c', skin: '#c89c7c', hair: '#14100e', eyes: '#241814', style: 'melena', shirt: uniform('#24262c', '#b83028', { badge: '#d8d0c0' }), over: 'chaleco', coat: (ctx) => { fill(ctx, '#a02820'); area(ctx, '#e4dccc', [[0.05, 1.22], [0.12, 1.22], [0.12, 1.25], [0.05, 1.25]]); }, coatGrain: 'cotton', legs: slacks('#202228'), gloves: '#28282c', cuff: '#24262c' },
  astronauta: { ...flat, id: 'super-luna', build: 'seca', cart: '#d87830', skin: '#bc8868', hair: '#8c8478', eyes: '#4c6470', style: 'melena', shirt: pullover('#2c3444'), over: 'chaqueta', coat: flight('#c0642c'), coatGrain: 'cotton', legs: slacks('#b45c28'), belt: '#24211e', boots: '#1c1a18', cuff: '#c0642c' },
  dino: { ...sport, id: 'super-rexi', build: 'ancha', tall: 1.07, cart: '#5c4878', skin: '#c8987c', hair: '#8c4c24', eyes: '#54705c', stubble: 1, whiskers: 'barba', beanie: '#b08834', shirt: shirt('#3c6040', { checks: 'rgb(12 20 14 / .5)' }), over: 'abierta', coat: zipped('#5c5038', '#38301f', '#a89468'), legs: jeans('#48505c'), boots: '#5c4c3c', sole: '#d0c8b8', cuff: '#5c5038' },
  rey: { ...flat, id: 'super-rey', build: 'ancha', bulk: 1.16, cart: '#b8903c', skin: '#c49074', hair: '#807870', eyes: '#54646c', whiskers: 'bigote', gray: '#989088', shirt: uniform('#e4e0d8', '#c8c4bc', { tie: '#c89c34' }), over: 'abierta', coat: suit('#6c1c24', '#54141c', 'rgb(255 220 200 / .12)'), legs: slacks('#5c1a20'), belt: '#1c1614', cuff: '#e4e0d8' },
};
/** Los clientes que se cruzan sin mirar. */
const ELDERS: readonly Role[] = [
  { ...flat, id: 'super-vecina', build: 'fina', tall: 0.9, bulk: 1.12, cart: '', skin: '#cca08c', hair: '#c8c4bc', eyes: '#54646c', style: 'mono', glasses: '#54382c', shirt: shirt('#c8c0b0'), over: 'chaqueta', coat: cardigan('#3c6864', '#d8ccb0'), legs: slacks('#a88c7c'), skirt: skirt('#54443c'), kerchief: '#a84c3c', cuff: '#3c6864' },
  { ...flat, id: 'super-vecino', build: 'seca', tall: 0.96, cart: '', skin: '#b88870', hair: '#a8a49c', gray: '#b0aca4', eyes: '#54646c', whiskers: 'bigote', cap: ['#6c6454', '#54503f'], shirt: shirt('#b0b8bc'), over: 'abierta', coat: suit('#7c6c50', '#64563f'), legs: slacks('#44423c'), boots: '#4c3020', cuff: '#b0b8bc' },
];
export const cartColor = (id: string) => (ROLES[id] ?? ROLES.abuela!).cart;
const dress = (role: Role) => new Person({ id: role.id, jacket: role.shirt, trousers: role.legs, skin: role.skin, hair: role.hair, head: 'bare', cap: '#000', trim: '#000', gloves: '#000', boots: '#000', buff: '#000', bulk: role.bulk ?? 1, build: tailor(role) });

/** Lo que mide una persona en el mundo del juego. */
export const SIZE = 1.32;
const mix = (a: Triple, b: Triple, t: number): Triple => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** Quien compra: corre empujando, se sube a la barra para saltar y se inclina en las curvas. */
export class Pusher {
  readonly group = new Group();
  private readonly person: Person;
  private readonly tall: number;
  private readonly gait = new Gait();
  private readonly lean = new Spring(9, 0.62, 0.2);
  private readonly bank = new Spring(8, 0.5);
  private readonly dip = new Spring(12, 0.5);
  private readonly head = [new Spring(7, 0.7), new Spring(6, 0.7)] as const;
  private readonly soles = [new Drag(20, 0.75), new Drag(17, 0.75)] as const;
  private ride = 0;
  constructor(id: string) {
    const role = ROLES[id] ?? ROLES.abuela!;
    this.tall = role.tall ?? 1;
    this.person = dress(role);
    this.person.group.scale.setScalar(SIZE * this.tall);
    this.group.add(this.person.group);
  }
  pose(time: number, dt: number, { speed, air, side, rocket, hurt, over }: { speed: number; air: number; side: number; rocket: boolean; hurt: number; over: boolean }) {
    const riding = rocket || air > 0.05;
    this.ride = damp(this.ride, riding ? 1 : 0, riding ? 16 : 9, dt);
    const { ride } = this;
    const s = 1 / (SIZE * this.tall);
    const step = this.gait.step(clamp(speed / SIZE, 0, 6.4), dt, undefined, 0.085);
    const calm = clamp(speed / 6, 0, 1);
    const go = (1 - ride) * calm;
    const lean = this.lean.to(over ? 0.75 : 0.16 + go * 0.24 + ride * (rocket ? -0.16 : 0.12) + hurt * 0.4, dt);
    const bank = this.bank.to(side, dt);
    const dip = this.dip.to(step.sink * go - ride * (0.03 + clamp(air, 0, 1) * 0.05) - hurt * 0.08 - (over ? 0.05 : 0), dt);
    // Montado en el carro, los pies van sobre la barra de abajo.
    const rail = (k: number): Triple => [k * 0.12, 0.46 * s, -0.36 * s];
    const feet = ([0, 1] as const).map((i) => this.soles[i].to(mix(over ? [(i ? 1 : -1) * 0.13, 0.036, i ? 0.12 : -0.1] : step.feet[i], rail(i ? 1 : -1), ride), dt)) as [Triple, Triple];
    const sole = (i: 0 | 1): Triple => mix(step.soles[i], [-0.15, 0, 0], Math.max(ride, 1 - calm));
    // Las manos no sueltan la barra del carro.
    const bar: Triple = [0, 1.43 * s, -0.66 * s];
    const nod = this.head[0].to(-0.16 - lean * 0.2 + waver(time * 0.7, 2) * 0.06 + (over ? 0.5 : 0) + hurt * 0.3, dt);
    const glance = this.head[1].to(-side * 0.5 + waver(time * 0.4, 5) * 0.12, dt);
    const breath = Math.sin(time * 2.2) * 0.004;
    this.person.pose({
      hip: [step.sway * 0.016 * go + bank * 0.05, 0.9 + dip + breath + ride * (0.46 * s - 0.03), -0.02 - lean * 0.1 - ride * 0.13],
      lean: [lean, step.twist * 0.09 * go - bank * 0.12, -bank * 0.22 + step.sway * 0.025 * go],
      hands: [[-0.31, bar[1] + 0.03, bar[2]], [0.31, bar[1] + 0.03, bar[2]]], feet, soles: [sole(0), sole(1)], look: [nod, glance], elbows: [0.75, 0.75], knees: [0.16, 0.16],
    }, [[1, 0, 0], [1, 0, 0]], clamp(speed * 0.05, 0.05, 0.9));
  }
}

/** Vecinos que cruzan el pasillo con su bastón. Se reparten entre los que se ven. */
export class Elder {
  readonly group: Group;
  private readonly person: Person;
  private readonly gait = new Gait();
  private readonly turn = new Spring(6, 0.8);
  private readonly fright = new Spring(10, 0.5);
  constructor(kind: number) {
    this.person = dress(ELDERS[kind % ELDERS.length]!);
    this.group = this.person.group;
    this.group.scale.setScalar(SIZE * (ELDERS[kind % ELDERS.length]!.tall ?? 1));
    this.group.visible = false;
  }
  /** `scare` va de 0 a 1: se encoge cuando el carro está encima. Devuelve dónde apoya el bastón. */
  pose(x: number, z: number, vx: number, time: number, dt: number, seed: number, scare: number): { hand: Triple; tip: Triple } {
    const speed = Math.abs(vx) / SIZE;
    const step = this.gait.step(speed, dt, 0, 0.1);
    const fear = this.fright.to(smooth(scare), dt);
    const facing = this.turn.to(vx ? -Math.sign(vx) * 1.35 : Math.PI + 0.5 + waver(time * 0.2, seed) * 0.4, dt);
    this.group.position.set(x, 0, z);
    this.group.rotation.y = facing;
    const tap = this.gait.phase * Math.PI * 2;
    const hand: Triple = [0.27, 0.8 + fear * 0.12, -0.17 - Math.cos(tap) * 0.09 * (vx ? 1 : 0)];
    const reading = vx ? 0 : 1;
    const other: Triple = mix([-0.23, 0.82, -0.12 + step.twist * 0.1], [-0.14, 1.2 + waver(time * 0.5, seed) * 0.03, -0.3], Math.max(reading, fear));
    this.person.pose({
      hip: [step.sway * 0.02, 0.885 + step.sink * 0.6 - fear * 0.06, 0.02], lean: [0.2 - fear * 0.24 + waver(time * 0.3, seed) * 0.03, step.twist * 0.08, step.sway * 0.04],
      hands: [other, hand], feet: step.feet, soles: step.soles, look: [-0.05 - reading * 0.25 * (1 - fear), waver(time * 0.33, seed + 3) * 0.3 + fear * (vx ? Math.sign(vx) * 0.9 : 0)], elbows: [0.4, 0.5],
    }, [[1, 0, 0], [1, 0, 0.2]], 0.03);
    const [c, s, k] = [Math.cos(facing), Math.sin(facing), this.group.scale.x];
    const put = ([a, b, d]: Triple): Triple => [x + (a * c + d * s) * k, b * k, z + (-a * s + d * c) * k];
    return { hand: put([hand[0], hand[1] + 0.03, hand[2]]), tip: put([0.3, 0.01, hand[2] - 0.05]) };
  }
}
