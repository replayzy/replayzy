import { Group } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';

const W = '#ffffff';
const INK = '#2c2030';
const LEAF = '#5ab84a';
export const MOODS: readonly Mood[] = [
  { sky: '#8ed4f4', above: '#ffffff', below: '#a8b888', sun: '#fff2c8', ambient: 2, power: 2.1 }, { sky: '#ffc8d0', above: '#fff8f4', below: '#b8a088', sun: '#fff0d0', ambient: 2, power: 2.1 },
  { sky: '#78dcf0', above: '#ffffff', below: '#c8b890', sun: '#fff6d8', ambient: 2, power: 2.2 }, { sky: '#f8c890', above: '#fff4e4', below: '#a87850', sun: '#ffdca0', ambient: 2, power: 2.1 },
  { sky: '#c0def4', above: '#ffffff', below: '#a0b4d0', sun: '#fff8f0', ambient: 2, power: 2 }, { sky: '#28306a', above: '#c0ccff', below: '#4a5098', sun: '#dce4ff', ambient: 1.9, power: 1.6 },
];
export const GARDEN = [
  { ground: '#7cc850', road: ['#d8a468', '#ce985a'], edge: ['#ffffff', '#ff7a5a'] }, { ground: '#8ad068', road: ['#e0b080', '#d6a472'], edge: ['#ffffff', '#ff5a8a'] }, { ground: '#f4dc98', road: ['#e0b874', '#d6ac66'], edge: ['#ffffff', '#3ab0e0'] },
  { ground: '#d89a48', road: ['#a87048', '#9c643e'], edge: ['#ffe0a0', '#d84a2a'] }, { ground: '#f4faff', road: ['#b8d4ec', '#acc8e2'], edge: ['#ffffff', '#5a8ae0'] }, { ground: '#2e5a58', road: ['#6a6498', '#605a8c'], edge: ['#ffe88a', '#b07af0'] },
] as const;

const SHELL: Record<string, (a: string, b: string) => Part[]> = {
  rayada: (a, b) => [ball([0.44, 0.62, 0.62], a, [0, 0.8, -0.2], [0, 0, 0], 20), ...[0.44, 0.27, 0.12].flatMap((r, i) => [-1, 1].map((k) => tube(r, r, 0.06, i % 2 ? a : b, [k * (0.38 + i * 0.045), 0.8, -0.2], [0, 0, 1.571], 20)))], fresa: (a, b) => [ball([0.46, 0.6, 0.62], a, [0, 0.8, -0.2], [0, 0, 0], 20), ...[0, 1, 2, 3, 4].map((i) => ball([0.09, 0.05, 0.24], LEAF, [Math.sin(i * 1.257) * 0.18, 1.38, -0.2 + Math.cos(i * 1.257) * 0.18], [0.3, i * 1.257, 0])), ...[-1, 1].flatMap((k) => [0, 1, 2, 3, 4].map((i) => ball([0.03, 0.05, 0.03], b, [k * (0.42 - (i % 2) * 0.04), 0.55 + i * 0.13, -0.42 + ((i * 2) % 5) * 0.12])))],
  pelota: (a, b) => [ball([0.52, 0.62, 0.62], b, [0, 0.82, -0.2], [0, 0, 0], 20), ...[0, 1, 2].map((i) => tube(0.625, 0.625, 0.16, i === 1 ? '#ffd23f' : a, [0, 0.82, -0.2], [i * 1.047, 0, 1.571], 22)), ...[-1, 1].map((k) => ball([0.06, 0.13, 0.13], '#ff5a4a', [k * 0.5, 0.82, -0.2]))], casa: (a, b) => [box([0.86, 0.7, 0.9], a, [0, 0.72, -0.2]), box([0.72, 0.12, 1.02], b, [-0.25, 1.22, -0.2], [0, 0, 0.7]), box([0.72, 0.12, 1.02], b, [0.25, 1.22, -0.2], [0, 0, -0.7]), box([0.16, 0.4, 0.16], '#8a5a3a', [0.26, 1.42, -0.4]), ...[-1, 1].map((k) => box([0.04, 0.26, 0.26], '#a8e4ff', [k * 0.43, 0.78, -0.2])), box([0.26, 0.36, 0.04], '#8a5a3a', [0, 0.56, -0.66])],
  rosquilla: (a, b) => [...Array.from({ length: 14 }, (_, i) => ball([0.3, 0.2, 0.2], b, [0, 0.82 + Math.sin(i * 0.449) * 0.42, -0.2 + Math.cos(i * 0.449) * 0.42], [0, 0, 0], 10)), ...[-1, 1].flatMap((k) => Array.from({ length: 14 }, (_, i) => ball([0.12, 0.19, 0.19], a, [k * 0.21, 0.82 + Math.sin(i * 0.449) * 0.42, -0.2 + Math.cos(i * 0.449) * 0.42], [0, 0, 0], 10))), ...[-1, 1].flatMap((k) => [0, 1, 2, 3, 4, 5].map((i) => box([0.04, 0.04, 0.13], ['#ffd23f', '#5ad0ff', '#ffffff'][i % 3]!, [k * 0.33, 0.82 + Math.sin(i * 1.05) * 0.42, -0.2 + Math.cos(i * 1.05) * 0.42], [i, 0, 0])))], cohete: (a, b) => [tube(0.4, 0.44, 1, a, [0, 0.86, -0.25], [1.571, 0, 0], 20), cone(0.4, 0.5, b, [0, 0.86, 0.5], [1.571, 0, 0], 20), ...[0, 1, 2].map((i) => box([0.08, 0.5, 0.4], b, [Math.sin(i * 2.09) * 0.48, 0.86 + Math.cos(i * 2.09) * 0.48, -0.65], [0, 0, -i * 2.09])), tube(0.3, 0.22, 0.2, INK, [0, 0.86, -0.84], [1.571, 0, 0], 16), ...[-1, 1].map((k) => ball([0.05, 0.15, 0.15], '#5ad0ff', [k * 0.41, 0.92, 0]))],
  planeta: (a, b) => [ball(0.56, a, [0, 0.86, -0.2], [0, 0, 0], 22), ball([0.57, 0.12, 0.57], '#b88aff', [0, 0.96, -0.2], [0.2, 0, 0.1], 20), tube(0.9, 0.9, 0.05, b, [0, 0.86, -0.2], [0.35, 0, 0.25], 30), tube(0.74, 0.74, 0.06, '#fff4c0', [0, 0.86, -0.2], [0.35, 0, 0.25], 30)], trofeo: (a, b) => [ball([0.48, 0.62, 0.62], a, [0, 0.82, -0.2], [0, 0, 0], 20), ...[-1, 1].flatMap((k) => [tube(0.34, 0.34, 0.06, b, [k * 0.42, 0.82, -0.2], [0, 0, 1.571], 20), tube(0.2, 0.2, 0.08, a, [k * 0.44, 0.82, -0.2], [0, 0, 1.571], 5)]), tube(0.24, 0.2, 0.14, a, [0, 1.46, -0.2], [0, 0, 0], 16), ...[0, 1, 2, 3, 4].map((i) => cone(0.05, 0.16, a, [Math.sin(i * 1.257) * 0.2, 1.6, -0.2 + Math.cos(i * 1.257) * 0.2], [0, 0, 0], 4))],
};
/** Un caracol de carreras. Mira hacia +z. */
export class Snail {
  readonly group = new Group();
  private readonly head = new Group();
  constructor(skin: string, shell: string, trim: string, me: boolean) {
    const skinTone = me ? '#ffe0a8' : '#e8d4b0';
    this.group.add(model(fuse([
      ball([0.36, 0.2, 0.95], skinTone, [0, 0.19, 0.02], [0, 0, 0], 18), ball([0.4, 0.08, 0.99], '#f8c888', [0, 0.07, 0.02], [0, 0, 0], 18), ...(SHELL[skin] ?? SHELL.rayada!)(shell, trim),
    ])));
    this.head.add(model(fuse([
      ball([0.27, 0.42, 0.26], skinTone, [0, 0.28, 0], [0.25, 0, 0], 18), ball([0.3, 0.27, 0.28], skinTone, [0, 0.62, 0.1], [0, 0, 0], 18), ...(me ? [tube(0.29, 0.27, 0.1, '#e8384a', [0, 0.36, 0.02], [0.2, 0, 0], 18), ball([0.09, 0.08, 0.22], '#e8384a', [0.2, 0.36, -0.28], [0.3, -0.3, 0])] : []),
      ...[-1, 1].flatMap((k) => [tube(0.045, 0.055, 0.34, skinTone, [k * 0.14, 0.95, 0.08], [0, 0, -k * 0.2], 8), ball(0.15, W, [k * 0.19, 1.16, 0.1], [0, 0, 0], 14), ball([0.08, 0.09, 0.05], INK, [k * 0.18, 1.16, 0.21]), ball(0.025, W, [k * 0.15, 1.2, 0.26]), ball([0.06, 0.04, 0.03], '#ff9a80', [k * 0.2, 0.57, 0.33])]), ...[-2, -1, 0, 1, 2].map((i) => ball([0.024, 0.016, 0.02], INK, [i * 0.035, 0.53 + Math.abs(i) * 0.014, 0.375 - Math.abs(i) * 0.008])),
    ])));
    this.head.position.set(0, 0.16, 0.68);
    this.group.add(this.head);
  }
  /** `pull`: cuánto se está estirando; `dizzy`: mareo tras un golpe. */
  pose(time: number, speed: number, pull: number, dizzy: number) {
    const wave = Math.sin(time * 11) * 0.05 * Math.min(1, speed / 13);
    this.group.scale.set(1 - pull * 0.16, 1 - pull * 0.12 - wave, 1 + pull * 0.35 + wave * 1.6);
    this.head.position.z = 0.68 + pull * 0.4;
    this.head.rotation.set(pull * 0.35, dizzy > 0 ? Math.sin(time * 16) * 0.6 : 0, Math.sin(time * 5) * 0.06);
  }
}

export class Lane extends World {
  readonly bits;
  readonly deco: Batch[];
  constructor() {
    super({ mood: MOODS[0]!, near: 46, far: 92, sun: [-7, 14, -5], shadow: 20 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    const leaves = (n: number, r: number, color: string) => Array.from({ length: n }, (_, i) => ball([r * 0.5, r * 0.9, r * 0.14], i % 2 ? color : LEAF, [Math.sin(i * 6.283 / n) * r * 0.6, r * 0.7, Math.cos(i * 6.283 / n) * r * 0.6], [Math.cos(i * 6.283 / n) * 0.5, i * 6.283 / n, 0], 10));
    this.deco = [
      [...leaves(8, 1.6, '#8ae05a'), ball(0.95, '#b8f07a', [0, 1, 0], [0, 0, 0], 14)], [cone(0.5, 2.2, '#ff8a2a', [0, 0.7, 0], [3.14, 0, 0], 14), ...[0, 1, 2, 3, 4].map((i) => ball([0.14, 0.9, 0.08], LEAF, [Math.sin(i * 1.257) * 0.35, 2.4, Math.cos(i * 1.257) * 0.35], [Math.cos(i * 1.257) * 0.4, 0, -Math.sin(i * 1.257) * 0.4]))],
      [ball([1.1, 1.3, 1.1], '#f0405a', [0, 1.1, 0], [3.14, 0, 0], 18), ...leaves(5, 0.8, '#4aa83a').map((part) => part.translate(0, 1.9, 0)), ...Array.from({ length: 12 }, (_, i) => ball([0.06, 0.1, 0.06], '#ffe88a', [Math.sin(i * 2.4) * 1.02, 0.7 + (i % 4) * 0.3, Math.cos(i * 2.4) * 1.02]))], [tube(0.1, 0.12, 1.8, LEAF, [0, 0.9, 0]), ...[0, 1, 2, 3, 4, 5].map((i) => ball([0.42, 0.16, 0.42], W, [Math.sin(i * 1.047) * 0.55, 2, Math.cos(i * 1.047) * 0.55], [0, 0, 0], 12)), ball([0.38, 0.24, 0.38], '#ffd23f', [0, 2.08, 0])],
      [...[0, 1, 2, 3].map((i) => tube(0.2 - i * 0.02, 0.24 - i * 0.02, 0.9, i % 2 ? '#b87a48' : '#a86a3c', [i * 0.12, 0.45 + i * 0.85, 0], [0, 0, -0.13], 10)), ...[0, 1, 2, 3, 4, 5].map((i) => ball([0.3, 0.08, 1], '#4ac05a', [0.5 + Math.sin(i * 1.047) * 0.8, 3.45, Math.cos(i * 1.047) * 0.8], [0.35, i * 1.047, 0], 10)), ball(0.18, '#7a4a2a', [0.4, 3.2, 0.25])], [box([1.8, 0.9, 1.8], '#f0c878', [0, 0.45, 0]), ...[[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]].flatMap(([x, z]) => [tube(0.32, 0.36, 1.5, '#f8d488', [x!, 0.75, z!], [0, 0, 0], 12), cone(0.42, 0.55, '#ff6a5a', [x!, 1.75, z!], [0, 0, 0], 12)])],
      [ball([1.2, 0.85, 1.2], '#ff8a1a', [0, 0.8, 0], [0, 0, 0], 14), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => ball([0.4, 0.82, 0.4], i % 2 ? '#ff9a30' : '#f07a10', [Math.sin(i * 0.785) * 0.85, 0.8, Math.cos(i * 0.785) * 0.85], [0, 0, 0], 12)), tube(0.12, 0.18, 0.5, '#6a8a3a', [0, 1.75, 0], [0, 0, 0.25], 8)], [tube(0.22, 0.34, 1.7, '#7a4a30', [0, 0.85, 0], [0, 0, 0], 10), ball([1.3, 1.1, 1.3], '#e8602a', [0, 2.4, 0], [0, 0, 0], 12), ball(0.8, '#f0902a', [0.7, 3, 0.2], [0, 0, 0], 12), ball(0.75, '#d84a2a', [-0.7, 2.9, -0.1], [0, 0, 0], 12)],
      [ball(0.95, W, [0, 0.8, 0], [0, 0, 0], 16), ball(0.65, W, [0, 2, 0], [0, 0, 0], 16), cone(0.1, 0.5, '#ff8a2a', [0, 2, 0.8], [1.571, 0, 0], 8), ...[-1, 1].map((k) => ball(0.08, INK, [k * 0.22, 2.2, 0.58])), tube(0.5, 0.5, 0.2, '#e8384a', [0, 1.5, 0], [0, 0, 0], 16), tube(0.62, 0.62, 0.07, INK, [0, 2.5, 0], [0, 0, 0], 18), tube(0.38, 0.38, 0.5, INK, [0, 2.75, 0], [0, 0, 0], 18)], [tube(0.22, 0.3, 0.8, '#7a5038', [0, 0.4, 0]), ...[0, 1, 2].flatMap((i) => [cone(1.2 - i * 0.3, 1.2, '#4a9a80', [0, 1.3 + i * 0.75, 0], [0, 0, 0], 10), cone(0.85 - i * 0.22, 0.7, W, [0, 1.62 + i * 0.75, 0], [0, 0, 0], 10)])],
      [tube(0.08, 0.1, 2.6, '#8a6ab0', [0, 1.3, 0]), box([0.9, 0.08, 0.08], '#8a6ab0', [0.35, 2.55, 0]), ball([0.4, 0.46, 0.4], '#ffb03a', [0.7, 2, 0], [0, 0, 0], 14), tube(0.2, 0.2, 0.1, '#e8504a', [0.7, 2.45, 0]), tube(0.2, 0.2, 0.1, '#e8504a', [0.7, 1.55, 0])], [tube(0.34, 0.46, 1.1, '#e8dcf8', [0, 0.55, 0], [0, 0, 0], 14), ball([1.15, 0.75, 1.15], '#7a5af0', [0, 1.3, 0], [0, 0, 0], 18), ...[0, 1, 2, 3, 4, 5].map((i) => ball([0.2, 0.12, 0.2], '#8affea', [Math.sin(i * 1.05) * 0.8, 1.75, Math.cos(i * 1.05) * 0.8]))],
    ].map((parts) => batch(parts, 30));
    this.bits = {
      ground: batch([box([90, 0.02, 1], W, [0, -0.07, 0])], 70, { shadow: true }), road: batch([box([9.4, 0.04, 1], W, [0, 0, 0])], 70), edge: batch([box([0.5, 0.34, 1], W, [0, 0.03, 0])], 140), tuft: batch([-1, 0, 1].map((i) => cone(0.09, 0.7, W, [i * 0.16, 0.3, 0], [0, 0, -i * 0.3], 5)), 110), puddle: batch([ball([1.3, 0.05, 1.05], W, [0, 0.05, 0], [0, 0, 0], 20), ball([0.4, 0.06, 0.18], '#d8ffd0', [-0.4, 0.07, 0.35], [0, 0.4, 0]), ...[-1, 0, 1].map((k) => box([0.12, 0.05, 0.5], '#ffffff', [k * 0.22, 0.09, -Math.abs(k) * 0.2], [0, -k * 0.75, 0]))], 14, { shadow: false }), stone: batch([ball([0.85, 0.62, 0.72], '#9aa0ac', [0, 0.32, 0], [0, 0.4, 0], 8), ball([0.5, 0.42, 0.45], '#b4bac6', [0.6, 0.2, 0.3], [0, 0, 0], 8), ball([0.3, 0.06, 0.24], LEAF, [-0.1, 0.92, 0])], 16),
      mud: batch([ball([1.5, 0.05, 1.9], '#6a4630', [0, 0.05, 0], [0, 0, 0], 18), ball([0.3, 0.12, 0.3], '#7a543c', [0.5, 0.08, 0.6]), ball([0.22, 0.1, 0.22], '#7a543c', [-0.6, 0.08, -0.5])], 10, { shadow: false }), salt: batch([cone(0.8, 0.7, W, [0, 0.3, 0], [0, 0, 0], 12), ball([0.95, 0.12, 0.95], '#eef4fa', [0, 0.06, 0])], 10), box: batch([box([1, 1, 1], '#ffb82a', [0, 0.95, 0]), box([1.04, 0.24, 1.04], '#fff4d0', [0, 0.95, 0]), box([0.24, 1.04, 1.04], '#fff4d0', [0, 0.95, 0]), ...[-1, 1].map((k) => ball([0.24, 0.13, 0.13], '#ff5a7a', [k * 0.2, 1.56, 0], [0, 0, k * 0.5]))], 10), coin: batch([ball([0.32, 0.38, 0.32], '#ff4a5a', [0, 0.75, 0], [0, 0, 0], 12), ball([0.24, 0.07, 0.24], LEAF, [0, 1.1, 0]), ...[0, 1, 2, 3].map((i) => ball(0.04, '#ffe88a', [Math.sin(i * 1.571) * 0.29, 0.75 + (i % 2) * 0.14, Math.cos(i * 1.571) * 0.29]))], 40),
      ramp: batch([box([2.4, 0.14, 2.1], '#7ad04a', [0, 0.42, 0], [-0.38, 0, 0]), box([0.14, 0.16, 2.1], '#4a9a34', [0, 0.44, 0], [-0.38, 0, 0]), ...[-1, 1].flatMap((k) => [-0.5, 0, 0.5].map((z) => box([1, 0.16, 0.07], '#4a9a34', [k * 0.55, 0.44 + z * 0.4, z], [-0.38, k * 0.5, 0])))], 6), slime: batch([ball([0.46, 0.02, 0.6], W, [0, 0.045, 0], [0, 0, 0], 12)], 60, glow(0.5)), arch: batch([...[-1, 1].map((k) => tube(0.35, 0.45, 5, '#ff7a5a', [k * 5.6, 2.5, 0], [0, 0, 0], 14)), ...Array.from({ length: 24 }, (_, i) => box([0.95, 0.6, 0.3], (i + Math.floor(i / 12)) % 2 ? INK : W, [-5.2 + (i % 12) * 0.95, 4.6 + Math.floor(i / 12) * 0.6, 0])), ...[-1, 1].map((k) => ball(0.6, '#ffd23f', [k * 5.6, 5.3, 0], [0, 0, 0], 14))], 2), check: batch(Array.from({ length: 24 }, (_, i) => box([0.78, 0.04, 0.6], (i + Math.floor(i / 12)) % 2 ? INK : W, [-4.3 + (i % 12) * 0.78, 0.05, Math.floor(i / 12) * 0.6])), 2, { shadow: false }), bubble: batch([ball(1.45, W, [0, 0.75, 0], [0, 0, 0], 22)], 6, glow(0.28)), wing: batch([ball([1.3, 0.07, 0.8], '#8ae05a', [0, 2, -0.1], [0, 0, 0], 16), box([2.4, 0.09, 0.08], '#4a9a34', [0, 2.02, -0.1])], 6), cloud: batch([ball([0.6, 0.36, 0.5], '#6a7088', [0, 2.6, 0]), ball([0.42, 0.3, 0.4], '#7a8098', [0.45, 2.5, 0]), ball([0.42, 0.3, 0.4], '#7a8098', [-0.45, 2.5, 0]), box([0.12, 0.45, 0.08], '#ffd23f', [0.05, 2.2, 0], [0, 0, 0.4])], 6), pennant: batch([box([0.05, 0.05, 1], INK, [0, 3.4, 0]), ...[0, 1, 2].map((i) => cone(0.2, 0.42, ['#ff5a5a', '#ffd23f', '#5ac0f0'][i]!, [0, 3.18, -0.33 + i * 0.33], [3.14, 0, 0], 3))], 60),
    };
  }
  begin() { for (const b of [...Object.values(this.bits), ...this.deco]) b.begin(); }
  flush() { for (const b of [...Object.values(this.bits), ...this.deco]) b.flush(); }
}
