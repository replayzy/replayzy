import { Group } from 'three';
import { clamp, damp, lerp } from '@/game-kit/math';
import { apron, area, Drag, flight, Gait, jeans, Person, pullover, shirt, Spring, suit, tailor, uniform, waver, zipped } from '@/game-kit/studio';
import type { Clothes, Print, Triple } from '@/game-kit/studio';

interface Role extends Clothes { bulk?: number }
const slacks = (color: string): Print => jeans(color, 'rgb(0 0 0 / .3)');
/** Peto con sus tirantes y el bolsillo del metro. */
const dungarees = (under: Print, color: string, dark: string): Print => (ctx, back) => {
  under(ctx, back);
  area(ctx, color, [[-0.5, 0.8], [0.5, 0.8], [0.5, 1.06], [-0.5, 1.06]]);
  if (!back) { area(ctx, color, [[-0.13, 1.05], [0.13, 1.05], [0.105, 1.3], [-0.105, 1.3]]); area(ctx, dark, [[-0.06, 1.16], [0.06, 1.16], [0.06, 1.25], [-0.06, 1.25]]); }
  for (const k of [-1, 1]) area(ctx, color, [[k * 0.075, 1.28], [k * 0.105, 1.28], [k * 0.12, 1.5], [k * 0.085, 1.5]]);
};
const work = { shoes: 'deportiva', boots: '#3c3228', sole: '#a89c88', socks: '#5c5c58', build: 'fina', gloves: '#a88c5c' } as const;
/** Berta, con cada uno de sus uniformes. */
const LOOKS: Record<string, Role> = {
  gorra: { ...work, id: 'mudanza-gorra', bulk: 1.05, skin: '#c08c6c', hair: '#4c2c1c', eyes: '#4c3420', tail: true, cap: ['#1c4c84', '#143860'], shirt: pullover('#d8d4c8'), over: 'chaleco', coat: zipped('#1c4c84', '#143860', '#c8ccc8'), coatGrain: 'cotton', legs: slacks('#2c3440'), belt: '#5c4028', cuff: '#d8d4c8' },
  casco: { ...work, id: 'mudanza-obra', bulk: 1.05, skin: '#8c5c40', hair: '#181210', eyes: '#3c2818', style: 'mono', cap: ['#d8a424', '#b08418'], shirt: pullover('#54585c'), over: 'chaleco', coat: (ctx) => { zipped('#c8641c', '#94440c', '#d8d8d0')(ctx, false); area(ctx, '#d8dcd0', [[-0.5, 1.08], [0.5, 1.08], [0.5, 1.13], [-0.5, 1.13]]); }, coatGrain: 'cotton', legs: slacks('#50545c'), belt: '#5c4028', cuff: '#54585c' },
  jardinera: { ...work, id: 'mudanza-jardin', bulk: 1.04, skin: '#d0a084', hair: '#a4643c', eyes: '#54705c', tail: true, beanie: '#7c8c5c', shirt: dungarees(shirt('#c8c0a4', { checks: 'rgb(120 60 40 / .35)' }), '#3c5c44', '#2c4634'), legs: slacks('#3c5c44'), boots: '#54682c', kerchief: '#a83c30', cuff: '#c8c0a4' },
  verano: { ...work, id: 'mudanza-agosto', bulk: 1, skin: '#c89070', hair: '#c0a068', eyes: '#4c7080', tail: true, cap: ['#d4ccb8', '#a89c84'], shirt: pullover('#2c8088', { band: '#e0d8c4' }), legs: slacks('#b0a484'), boots: '#d8d4c8', cuff: '#2c8088' },
  detective: { ...work, id: 'mudanza-gabardina', shoes: 'zapato', bulk: 1, skin: '#d0a488', hair: '#28180f', eyes: '#54646c', style: 'melena', cap: ['#6c5c44', '#54462f'], shirt: uniform('#dcd8cc', '#3c2c24', { tie: '#5c2420' }), over: 'abierta', coat: suit('#a08860', '#847048'), legs: slacks('#38322c'), boots: '#2c1c14', gloves: '#3c2c20', cuff: '#dcd8cc' },
  chef: { ...work, id: 'mudanza-cocina', bulk: 1.1, skin: '#a87454', hair: '#201612', eyes: '#3c2818', style: 'mono', beanie: '#e4e0d8', shirt: uniform('#dcdcd8', '#383838'), over: 'mandil', coat: apron('#3c4450', 'rgb(0 0 0 / .2)'), coatGrain: 'cotton', legs: slacks('#5c6068'), kerchief: '#9c2820', cuff: '#dcdcd8' },
  astronauta: { ...work, id: 'mudanza-luna', bulk: 1.03, skin: '#8c5c40', hair: '#181210', eyes: '#3c2818', style: 'mono', shirt: pullover('#2c3444'), over: 'chaqueta', coat: flight('#ccd0d4'), coatGrain: 'cotton', legs: slacks('#bcc0c4'), belt: '#38404c', boots: '#2c2c30', cuff: '#ccd0d4' },
  dorada: { ...work, id: 'mudanza-honor', shoes: 'zapato', bulk: 1.05, skin: '#b88468', hair: '#1c1412', eyes: '#3c2818', tail: true, cap: ['#6c1c38', '#c89c3c'], shirt: uniform('#e4dcc8', '#c89c3c', { badge: '#d8b050', tie: '#6c1c38' }), over: 'chaleco', coat: zipped('#6c1c38', '#4c1024', '#d8b050'), coatGrain: 'cotton', legs: slacks('#2c2024'), belt: '#c89c3c', boots: '#1c1414', gloves: '#e4e0d8', cuff: '#e4dcc8' },
};
const dress = (role: Role) => new Person({ id: role.id, jacket: role.shirt, trousers: role.legs, skin: role.skin, hair: role.hair, tail: role.tail ?? false, head: 'bare', cap: '#000', trim: '#000', gloves: '#000', boots: '#000', buff: '#000', bulk: role.bulk ?? 1, build: tailor(role) });
const SIZE = 0.72;
const mix = (a: Triple, b: Triple, t: number): Triple => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

export interface Effort { speed: number; /** 0 a 1: manos en el mueble. */ push: number; /** Empuja y no cede. */ stuck: number; done: boolean }
/** Berta empuja con las piernas: hinca los pies, estira los brazos y mete el hombro. Mira hacia -z. */
export class Mover {
  readonly group = new Group();
  private readonly person: Person;
  private readonly gait = new Gait();
  private readonly lean = new Spring(9, 0.7, 0.04);
  private readonly drive = new Spring(12, 0.8);
  private readonly happy = new Spring(7, 0.6);
  private readonly look = [new Spring(7, 0.7), new Spring(5, 0.7)] as const;
  private readonly hands = [new Drag(17, 0.72), new Drag(15, 0.72)] as const;
  private moving = 0;
  constructor(skin: string) {
    this.person = dress(LOOKS[skin] ?? LOOKS.gorra!);
    this.group.add(this.person.group);
    this.group.scale.setScalar(SIZE);
  }
  pose(time: number, dt: number, { speed, push, stuck, done }: Effort) {
    this.moving = damp(this.moving, speed > 0.25 ? 1 : 0, 11, dt);
    const { moving } = this;
    const step = this.gait.step(clamp(speed / SIZE, 0, 5), dt, 0.2, 0.1);
    const drive = this.drive.to(push, dt);
    const joy = this.happy.to(done ? 1 : 0, dt);
    const strain = stuck * Math.sin(time * 38) * 0.004;
    const lean = this.lean.to(0.04 + moving * 0.09 + push * 0.42 + stuck * 0.12 - joy * 0.06, dt);
    const still = 1 - moving;
    const shift = waver(time * 0.35, 3) * 0.02 * still * (1 - push);
    const hip: Triple = [step.sway * 0.02 * moving + shift, 0.91 - drive * 0.11 + step.sink * moving + Math.sin(time * 1.9) * 0.003, 0.04 + drive * 0.06];
    const swing = step.twist * 0.2 * moving;
    const breath = Math.sin(time * 1.9) * 0.006;
    const hand = (i: 0 | 1): Triple => {
      const k = i ? 1 : -1;
      const loose: Triple = [k * 0.27, 0.82 + Math.abs(swing) * 0.12 + breath, -0.05 - k * swing];
      const flat: Triple = [k * 0.21 + strain, 0.97 + strain, -0.66];
      const hips: Triple = [k * 0.2, 0.99, -0.02];
      const wave: Triple = [0.36 + Math.sin(time * 9) * 0.05, 1.72, -0.12];
      return this.hands[i].to(mix(mix(loose, flat, drive), i ? wave : hips, joy), dt) as Triple;
    };
    const stance = (i: 0 | 1): Triple => mix([(i ? 1 : -1) * 0.12, 0.036, i ? 0.03 : -0.04], [(i ? 1 : -1) * 0.13, 0.036, i ? 0.42 : -0.02], drive);
    const plant = still;
    this.person.pose({
      hip, lean: [lean, step.twist * 0.08 * moving, step.sway * 0.03 * moving - shift * 1.4], hands: [hand(0), hand(1)],
      feet: [mix(step.feet[0], stance(0), plant), mix(step.feet[1], stance(1), plant)], soles: [mix(step.soles[0], [0, 0.1, 0], plant), mix(step.soles[1], [drive * -0.4, -0.1, 0], plant)],
      look: [this.look[0].to(done ? 0.12 : -lean * 0.45 - 0.1 * (1 - push), dt), this.look[1].to(waver(time * 0.32, 6) * 0.5 * still * (1 - push) * (1 - joy), dt)], elbows: [0.45 + joy * 0.5, 0.45], knees: [0.18 + drive * 0.1, 0.18 + drive * 0.1],
    }, [[lerp(0.1, 1, drive), 1 - drive * 0.7, 0], [lerp(-0.1, -1, drive), 1 - drive * 0.7, 0]], clamp(speed * 0.12, 0.02, 0.5));
  }
}
