import { CanvasTexture, Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat, SRGBColorSpace } from 'three';
import type { Texture } from 'three';
import { clamp } from '../math';

export type Tone = readonly [number, number, number];
/** Color CSS como tres números de 0 a 1, tal y como se ven. */
export const tone = (css: string): Tone => {
  const { r, g, b } = new Color(css).convertLinearToSRGB();
  return [r, g, b];
};
export const blendTone = (a: Tone, b: Tone, t: number): Tone => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

interface Recipe {
  size?: number;
  /** Relieve de 0 a 1 en cada punto. `u` y `v` van de 0 a 1. */
  height: (u: number, v: number) => number;
  color?: (u: number, v: number, h: number) => Tone;
  /** Aspereza de 0 (espejo) a 1 (mate). */
  rough?: (u: number, v: number, h: number) => number;
  /** Cuánto se marca el relieve. */
  depth?: number;
}
export interface Surface { map: Texture | null; normalMap: Texture; roughnessMap: Texture | null }

function finish(texture: Texture, color = false) {
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  if (color) texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
export const data = (pixels: Uint8Array<ArrayBuffer>, width: number, height: number, color = false) => finish(new DataTexture(pixels, width, height, RGBAFormat), color);

const made = new Map<string, Surface>();
/** Material pintado por código: color, relieve y brillo. Se hace una vez y se guarda. */
export function surface(name: string, { size = 512, height, color, rough, depth = 4 }: Recipe): Surface {
  const known = made.get(name);
  if (known) return known;
  const relief = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) relief[y * size + x] = height(x / size, y / size);
  const at = (x: number, y: number) => relief[((y + size) % size) * size + ((x + size) % size)]!;
  const paint = (write: (x: number, y: number, h: number) => Tone) => {
    const pixels = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const [r, g, b] = write(x, y, relief[i]!);
      pixels.set([clamp(r, 0, 1) * 255, clamp(g, 0, 1) * 255, clamp(b, 0, 1) * 255, 255], i * 4);
    }
    return pixels;
  };
  const strength = (depth * size) / 512;
  const result: Surface = {
    map: color ? data(paint((x, y, h) => color(x / size, y / size, h)), size, size, true) : null,
    normalMap: data(paint((x, y) => {
      const [dx, dy] = [(at(x - 1, y) - at(x + 1, y)) * strength, (at(x, y - 1) - at(x, y + 1)) * strength];
      const length = Math.hypot(dx, dy, 1);
      return [dx / length / 2 + 0.5, dy / length / 2 + 0.5, 1 / length / 2 + 0.5];
    }), size, size),
    roughnessMap: rough ? data(paint((x, y, h) => [1, rough(x / size, y / size, h), 0]), size, size) : null,
  };
  made.set(name, result);
  return result;
}

const drawn = new Map<string, Texture>();
/** Dibujo en 2D como textura: rótulos, chapas y carteles. Si usa una letra propia, se repinta al cargarla. */
export function print(name: string, width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void, font?: string): Texture {
  const known = drawn.get(name);
  if (known) return known;
  // Sin página (en las pruebas) basta con un punto blanco.
  if (typeof document === 'undefined') return data(new Uint8Array(4).fill(255), 1, 1, true);
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width, height });
  const ctx = canvas.getContext('2d');
  const texture = finish(new CanvasTexture(canvas), true);
  if (ctx) {
    ctx.save();
    draw(ctx);
    ctx.restore();
    if (font) void document.fonts.load(font).then(() => {
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      draw(ctx);
      ctx.restore();
      texture.needsUpdate = true;
    });
  }
  drawn.set(name, texture);
  return texture;
}
