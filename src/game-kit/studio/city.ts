import { CircleGeometry, Color, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry } from 'three';
import type { Object3D, Texture } from 'three';
import { clamp } from '../math';
import { block, piece, Prop, rod, slab } from './model';
import type { Piece } from './model';
import { facade } from './nature';
import { print } from './surface';

export const FACE = "'Barlow Condensed'";
export const smooth = (from: number, to: number, x: number) => {
  const t = clamp((x - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
};
export const steel = (color: string, roughness = 0.5) => new MeshStandardMaterial({ color, metalness: 0.85, roughness, vertexColors: true });
export const matte = (color: string, roughness = 0.85) => new MeshStandardMaterial({ color, roughness, vertexColors: true });
export const glow = (power: number, opacity = 1) => new MeshBasicMaterial({ color: new Color(power, power, power), vertexColors: true, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
export const sheet = (w: number, h: number, at: [number, number, number] = [0, 0, 0], turn: [number, number, number] = [0, 0, 0]) => piece(new PlaneGeometry(w, h), { at, turn }, true);
export const lying = (radius: number) => piece(new CircleGeometry(radius, 32), { turn: [-Math.PI / 2, 0, 0] }, true);
export const softDisc = (name: string, power: number) => print(name, 128, 128, (ctx) => {
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `rgb(255 255 255 / ${(1 - smooth(0, 1, i / 8)) * power})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
});
/** Rótulos de neón del bulevar. */
const NEONS = [['HOTEL', '#ff5a3c', '#ffd9a0'], ['BAR', '#ffb03a', '#ff6a4a'], ['CINE', '#4ad0d8', '#f4f0e0'], ['24 H', '#f4e6c8', '#ff5a3c']] as const;
const neon = ([word, ink, frame]: (typeof NEONS)[number]) => print(`neon-${word}`, 128, 512, (ctx) => {
  ctx.fillStyle = '#0c0d10';
  ctx.fillRect(0, 0, 128, 512);
  ctx.strokeStyle = frame;
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 108, 492);
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const letters = [...word].filter((c) => c !== ' ');
  ctx.font = `700 ${Math.min(130, 450 / letters.length)}px ${FACE}, Arial Narrow, sans-serif`;
  letters.forEach((c, i) => ctx.fillText(c, 64, 256 + (i - (letters.length - 1) / 2) * (460 / letters.length)));
}, `700 130px ${FACE}`);

/** Edificios y rótulos de neón. `lit` son los materiales que se encienden de noche. */
export function makeCity(s: Object3D, max: number, signMax = 14) {
  const lit: { material: MeshStandardMaterial; day: number; night: number }[] = [];
  const building = (name: string, wall: string, glass: string, band: boolean) => {
    const skin = facade(name, wall, glass, band);
    for (const map of Object.values(skin) as Texture[]) map.repeat.set(1 / 26, 1 / 27);
    const material = new MeshStandardMaterial({ map: skin.map, emissiveMap: skin.lights, emissive: '#ffffff', emissiveIntensity: 0, roughnessMap: skin.shine, roughness: 1, vertexColors: true });
    lit.push({ material, day: 0, night: 0.6 });
    return material;
  };
  const roof = matte('#55534f');
  const top = (w: number, h: number, d: number): Piece[] => [slab(w + 0.5, 0.7, d + 0.5, 0.05, { at: [0, h, 0] }), slab(2.6, 1.9, 2.2, 0.05, { at: [w * 0.16, h + 1.1, 0] }), rod(0.04, 0.06, 5, { at: [-w * 0.3, h + 2.5, 0] }, 6), rod(0.8, 0.8, 1.5, { at: [-w * 0.2, h + 1.3, d * 0.2] }, 14)];
const towers = [
    new Prop(s, [{ pieces: [block(13, 28, 12, { at: [0, 14, 0] })], material: building('ladrillo', '#8a5a44', '#1a2226', false), tint: true }, { pieces: top(13, 28, 12), material: roof }], max),
    new Prop(s, [{ pieces: [block(14, 44, 13, { at: [0, 22, 0] }), block(17, 9, 16, { at: [0, 4.5, 0] })], material: building('oficinas', '#8c8a84', '#1c2a34', true), tint: true }, { pieces: top(14, 44, 13), material: roof }], max),
    new Prop(s, [{ pieces: [block(18, 15, 12, { at: [0, 7.5, 0] })], material: building('bloque', '#cfc4ae', '#26343a', false), tint: true }, { pieces: [...top(18, 15, 12), ...[1, 2, 3, 4].map((i) => slab(18.6, 0.18, 1.5, 0.04, { at: [0, i * 3.38 - 0.2, 6.6] }))], material: matte('#c8bfae') }], max),
  ];
  const signs = NEONS.map((kind) => new Prop(s, [
    { pieces: [sheet(1.9, 7.6, [0, 7.4, 0.27]), sheet(1.9, 7.6, [0, 7.4, -0.27], [0, Math.PI, 0])], material: new MeshBasicMaterial({ map: neon(kind), color: new Color(1.7, 1.7, 1.7) }), shadow: false },
    { pieces: [slab(2.1, 7.8, 0.5, 0.05, { at: [0, 7.4, 0] }), rod(0.14, 0.18, 4, { at: [0, 1.8, 0] })], material: steel('#2b2d31') },
  ], signMax));
  return { towers, signs, lit };
}
