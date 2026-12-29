import { clamp, createRng, lerp } from '@/game-kit';
import type { Rng } from '@/game-kit';

export type ZoneId = 'sierra' | 'ciudad' | 'canon' | 'islas';

/** El terreno se repite sin costuras: volar en línea recta nunca llega a un borde. */
export const GRID = 1024;
export const CELL = 24;
export const PERIOD = GRID * CELL;
/** La ciudad ocupa un cuadrado de manzanas alrededor del origen. */
export const BLOCK = 128;
export const STREET = 24;
export const TOWN = 20;
export const TOWN_RADIUS = TOWN * BLOCK;

/** Trozo de edificio. `shape`: 0 caja, 1 cilindro, 2 caja que se estrecha. `skin`: 0 vidrio, 1 piedra con ventanas, 2 azotea y maquinaria. */
export interface Building { x: number; z: number; y: number; w: number; d: number; h: number; shape: 0 | 1 | 2; skin: 0 | 1 | 2; seed: number }
export interface Land { zone: ZoneId; heights: Float32Array; buildings: Building[]; town: Map<number, Building[]> }

const wrap = (i: number, n: number) => ((i % n) + n) % n;
/** Coordenada llevada al cuadrado central, para medir distancias en un mundo que se repite. */
const near = (v: number) => v - PERIOD * Math.round(v / PERIOD);
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Ruido de gradiente periódico con derivadas, que permiten alisar las laderas como lo hace el agua. */
class Field {
  private readonly gx = new Float32Array(4096);
  private readonly gz = new Float32Array(4096);
  private readonly order = new Uint16Array(8192);
  v = 0;
  dx = 0;
  dz = 0;

  constructor(rng: Rng) {
    for (let i = 0; i < 4096; i++) {
      const a = rng() * Math.PI * 2;
      this.gx[i] = Math.cos(a);
      this.gz[i] = Math.sin(a);
      this.order[i] = i;
    }
    for (let i = 4095; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [this.order[i], this.order[j]] = [this.order[j]!, this.order[i]!];
    }
    this.order.copyWithin(4096, 0, 4096);
  }

  /** `u` y `w` van de 0 a 1 en un periodo; `cells` es el número entero de ondas. */
  sample(u: number, w: number, cells: number, layer: number) {
    const [x, z] = [u * cells, w * cells];
    const [ix, iz] = [Math.floor(x), Math.floor(z)];
    const [fx, fz] = [x - ix, z - iz];
    const [x0, z0] = [wrap(ix, cells), wrap(iz, cells)];
    const [x1, z1] = [x0 + 1 === cells ? 0 : x0 + 1, z0 + 1 === cells ? 0 : z0 + 1];
    const { gx, gz, order } = this;
    const row = (layer * 977) & 4095;
    const [h0, h1] = [order[(x0 + row) & 4095]!, order[(x1 + row) & 4095]!];
    const [a, b, c, d] = [order[h0 + (z0 & 4095)]!, order[h1 + (z0 & 4095)]!, order[h0 + (z1 & 4095)]!, order[h1 + (z1 & 4095)]!];
    const va = gx[a]! * fx + gz[a]! * fz;
    const vb = gx[b]! * (fx - 1) + gz[b]! * fz;
    const vc = gx[c]! * fx + gz[c]! * (fz - 1);
    const vd = gx[d]! * (fx - 1) + gz[d]! * (fz - 1);
    const ux = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
    const uz = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
    const dux = 30 * fx * fx * (fx * (fx - 2) + 1);
    const duz = 30 * fz * fz * (fz * (fz - 2) + 1);
    const k = va - vb - vc + vd;
    this.v = va + ux * (vb - va) + uz * (vc - va) + ux * uz * k;
    this.dx = gx[a]! + ux * (gx[b]! - gx[a]!) + uz * (gx[c]! - gx[a]!) + ux * uz * (gx[a]! - gx[b]! - gx[c]! + gx[d]!) + dux * (uz * k + vb - va);
    this.dz = gz[a]! + ux * (gz[b]! - gz[a]!) + uz * (gz[c]! - gz[a]!) + ux * uz * (gz[a]! - gz[b]! - gz[c]! + gz[d]!) + duz * (ux * k + vc - va);
    return this.v;
  }

  fbm(u: number, w: number, cells: number, octaves: number, layer = 0) {
    let [sum, size] = [0, 1];
    for (let i = 0; i < octaves; i++) {
      sum += this.sample(u, w, cells << i, layer + i) * size;
      size *= 0.5;
    }
    return sum;
  }

  /** Montaña: crestas grandes, y detalle solo donde la ladera no es ya muy empinada. */
  peaks(u: number, w: number, cells: number, octaves: number, layer = 0, sharp = 0.65) {
    let [sum, size, dx, dz] = [0, 1, 0, 0];
    for (let i = 0; i < octaves; i++) {
      const n = this.sample(u, w, cells << i, layer + i);
      const crest = 1 - Math.sqrt(n * n + 0.0012) * 2;
      dx += this.dx * 0.5;
      dz += this.dz * 0.5;
      sum += (lerp(n + 0.5, crest * crest, i < 3 ? sharp : sharp * 0.18) * size) / (1 + (dx * dx + dz * dz) * 0.75);
      size *= 0.49;
    }
    return sum;
  }
}

/** Gotas de lluvia que arrancan tierra en las pendientes y la dejan en los valles. */
function erode(heights: Float32Array, drops: number, rng: Rng, scale: number) {
  const at = (x: number, z: number) => heights[(z & (GRID - 1)) * GRID + (x & (GRID - 1))]!;
  for (let n = 0; n < drops; n++) {
    let [x, z, vx, vz, speed, water, load] = [rng() * GRID, rng() * GRID, 0, 0, 1, 1, 0];
    for (let step = 0; step < 42; step++) {
      const [ix, iz] = [Math.floor(x), Math.floor(z)];
      const [fx, fz] = [x - ix, z - iz];
      const [a, b, c, d] = [at(ix, iz), at(ix + 1, iz), at(ix, iz + 1), at(ix + 1, iz + 1)];
      const gx = ((b - a) * (1 - fz) + (d - c) * fz) / scale;
      const gz = ((c - a) * (1 - fx) + (d - b) * fx) / scale;
      vx = vx * 0.12 - gx * 0.88;
      vz = vz * 0.12 - gz * 0.88;
      const length = Math.hypot(vx, vz);
      if (length < 1e-5) break;
      vx /= length;
      vz /= length;
      x += vx;
      z += vz;
      const old = a * (1 - fx) * (1 - fz) + b * fx * (1 - fz) + c * (1 - fx) * fz + d * fx * fz;
      const [jx, jz] = [Math.floor(x), Math.floor(z)];
      const [ex, ez] = [x - jx, z - jz];
      const now = at(jx, jz) * (1 - ex) * (1 - ez) + at(jx + 1, jz) * ex * (1 - ez) + at(jx, jz + 1) * (1 - ex) * ez + at(jx + 1, jz + 1) * ex * ez;
      const drop = (now - old) / scale;
      const room = Math.max(-drop, 0.01) * speed * water * 4;
      let move: number;
      if (drop > 0 || load > room) move = drop > 0 ? Math.min(drop, load) : (load - room) * 0.3;
      else move = -Math.min((room - load) * 0.3, -drop);
      load -= move;
      const put = move * scale;
      const cell = (cx: number, cz: number, k: number) => {
        heights[(cz & (GRID - 1)) * GRID + (cx & (GRID - 1))]! += put * k;
      };
      cell(ix, iz, (1 - fx) * (1 - fz));
      cell(ix + 1, iz, fx * (1 - fz));
      cell(ix, iz + 1, (1 - fx) * fz);
      cell(ix + 1, iz + 1, fx * fz);
      speed = Math.sqrt(Math.max(0, speed * speed - drop * 4));
      water *= 0.985;
    }
  }
}

/** Centro del cañón principal a cada altura del mapa: por aquí se vuela bajo. */
export const canyonAt = (z: number) => {
  const a = (z / PERIOD) * Math.PI * 2;
  return Math.sin(a * 2) * 1500 + Math.sin(a * 5 + 1.3) * 620 + Math.sin(a * 11 + 0.4) * 190;
};
const canyonSlope = (z: number) => (canyonAt(z + 20) - canyonAt(z - 20)) / 40;

const strata = (h: number, step: number, hard: number) => {
  const n = h / step;
  const f = n - Math.floor(n);
  return (Math.floor(n) + lerp(f, smooth(0.55, 0.98, f), hard)) * step;
};

const RECIPES: Record<ZoneId, (field: Field, u: number, w: number, x: number, z: number) => number> = {
  sierra(field, u, w) {
    const warp = field.fbm(u, w, 5, 3, 40) * 0.045;
    const mass = smooth(-0.32, 0.4, field.fbm(u + warp, w - warp, 3, 3, 60));
    const rock = field.peaks(u + warp, w + warp, 6, 8);
    return -30 + mass * rock * 2050 + field.fbm(u, w, 12, 4, 20) * 190 * (1 - mass * 0.6) + mass * 220;
  },
  ciudad(field, u, w, x, z) {
    const coast = 2650 + field.fbm(u, w, 9, 4, 11) * 900 * smooth(500, 2900, Math.abs(x));
    const sea = smooth(-40, 210, z - coast) * (1 - smooth(9300, 10800, z + field.fbm(u, w, 6, 3, 5) * 1500));
    const away = Math.hypot(x * 0.92, Math.min(0, z) * 1.05 + Math.max(0, z) * 0.7);
    const hills = smooth(3300, 7400, away) * (1 - smooth(-900, 100, z - coast) * (1 - smooth(10200, 11800, z)));
    const land = 9 + smooth(2800, 3600, away) * field.fbm(u, w, 24, 4, 30) * 34 + hills * (field.peaks(u + field.fbm(u, w, 6, 3, 44) * 0.03, w, 7, 8, 2, 0.6) * 1180 + 60);
    return lerp(land, -46, sea);
  },
  canon(field, u, w, x, z) {
    const wide = Math.abs(near(x - canyonAt(z))) / Math.hypot(1, canyonSlope(z));
    const rough = field.fbm(u, w, 48, 4, 8) * 70;
    const main = smooth(150, 330, wide + rough * 0.8);
    const side = smooth(0.012, 0.075, Math.abs(field.fbm(u, w, 5, 4, 70)) + smooth(0, 260, wide) * 0.004);
    const table = 560 + field.fbm(u, w, 4, 5, 20) * 420;
    const butte = smooth(0.1, 0.16, field.fbm(u, w, 9, 3, 90)) * 260;
    const top = table + butte + rough * 0.5;
    return strata(lerp(26, top, Math.min(main, side) * 0.94 + main * side * 0.06), 74, 0.72) + field.fbm(u, w, 96, 3, 33) * 14;
  },
  islas(field, u, w) {
    const warp = field.fbm(u, w, 10, 3, 40) * 0.02;
    const where = field.fbm(u + warp, w + warp, 6, 5, 3);
    const isle = smooth(0.1, 0.3, where);
    const karst = smooth(0.12, 0.2, field.fbm(u - warp, w, 26, 3, 50) + isle * 0.05) * smooth(-0.18, 0.12, where);
    return -60 + smooth(-0.02, 0.13, where) * 72 + isle * field.peaks(u + warp, w, 14, 7, 9, 0.4) * 560 + karst * (170 + field.fbm(u, w, 30, 3, 80) * 160);
  },
};

/** Distancia al centro de Puerto Alba, 1 en el borde. El contorno crece por unas calles más que por otras. */
export const townReach = (x: number, z: number) => {
  const a = Math.atan2(z + 300, x);
  return (Math.hypot(x, z + 300) / TOWN_RADIUS) * (1.08 + Math.sin(a * 3 + 1.1) * 0.13 + Math.sin(a * 7 + 0.4) * 0.09 + Math.sin(a * 13 + 2) * 0.05);
};
const blockKey = (bx: number, bz: number) => (bx + 512) * 1024 + bz + 512;

/** Manzanas de Puerto Alba: torres en el centro, bloques alrededor y casas en las afueras. */
function build(heights: Float32Array): Building[] {
  const rng = createRng(8407);
  const list: Building[] = [];
  const add = (x: number, z: number, y: number, w: number, d: number, h: number, shape: Building['shape'], skin: Building['skin']) => list.push({ x, z, y, w, d, h, shape, skin, seed: rng() });
  for (let bz = -TOWN; bz < TOWN; bz++) for (let bx = -TOWN; bx < TOWN; bx++) {
    const [cx, cz] = [(bx + 0.5) * BLOCK, (bz + 0.5) * BLOCK];
    const reach = townReach(cx, cz);
    if (reach > 1 + (rng() - 0.5) * 0.16 || isPark(bx, bz)) continue;
    const base = sampleHeight(heights, cx, cz);
    if (base < 5 || base > 60) continue;
    const middle = Math.exp(-(((cx - 260) / 620) ** 2) - ((cz + 340) / 680) ** 2);
    const second = Math.exp(-(((cx + 1250) / 380) ** 2) - ((cz - 900) / 420) ** 2) * 0.62;
    const tall = Math.max(middle, second);
    const side = BLOCK - STREET - 10;
    if (tall > 0.16 && rng() < 0.42 + tall * 0.6) {
      // Torre con zócalo, retranqueos y remate.
      const h = 70 + tall * 235 * (0.55 + rng() * 0.75);
      const [w, d] = [side * (0.44 + rng() * 0.3), side * (0.44 + rng() * 0.3)];
      const foot = 14 + rng() * 14;
      const skin = rng() < 0.72 ? 0 : 1;
      add(cx, cz, base, side, side * (0.82 + rng() * 0.18), foot, 0, 1);
      const kind = rng();
      if (kind < 0.18) {
        add(cx, cz, base + foot, w * 1.1, w * 1.1, h, 1, 0);
        add(cx, cz, base + foot + h, w * 0.7, w * 0.7, 7, 1, 2);
      } else if (kind < 0.36) {
        add(cx, cz, base + foot, w * 1.15, d * 1.15, h * 1.08, 2, skin);
        add(cx, cz, base + foot + h * 1.08, 3, 3, h * 0.16, 1, 2);
      } else {
        const tiers = 1 + Math.floor(rng() * 3);
        let [y, k] = [base + foot, 1];
        for (let i = 0; i < tiers; i++) {
          const part = (h / tiers) * (1.25 - i * 0.25);
          add(cx, cz, y, w * k * 1.12, d * k * 1.12, part, 0, skin);
          y += part;
          k *= 0.72 + rng() * 0.14;
        }
        add(cx + w * 0.1, cz, y, w * k * 0.6, d * k * 0.5, 6 + rng() * 5, 0, 2);
        if (h > 190 && rng() < 0.6) add(cx, cz, y, 1.8, 1.8, 26 + rng() * 30, 1, 2);
      }
      continue;
    }
    // Manzana de vecinos: edificios pegados alrededor de un patio.
    const rise = lerp(34, 9, smooth(0.25, 1, reach)) * (0.75 + rng() * 0.5) + tall * 60;
    const deep = side * 0.3;
    for (const [ox, oz, w, d] of [[0, -1, side, deep], [0, 1, side, deep], [-1, 0, deep, side - deep * 2], [1, 0, deep, side - deep * 2]] as const) {
      const parts = reach > 0.75 ? 3 : 2;
      for (let i = 0; i < parts; i++) {
        if (reach > 0.8 && rng() < 0.3) continue;
        const slide = (i + 0.5) / parts - 0.5;
        const [px, pz] = [cx + (ox * (side - deep)) / 2 + (ox ? 0 : slide * w), cz + (oz * (side - deep)) / 2 + (ox ? slide * d : 0)];
        const h = rise * (0.7 + rng() * 0.65);
        const [pw, pd] = [(ox ? w : w / parts) - 0.6, (ox ? d / parts : d) - 0.6];
        add(px, pz, base, pw, pd, h, 0, 1);
        if (rng() < 0.55) add(px + (rng() - 0.5) * pw * 0.5, pz + (rng() - 0.5) * pd * 0.5, base + h, 5 + rng() * 5, 4 + rng() * 4, 2.6 + rng() * 2, 0, 2);
      }
    }
  }
  // Pueblos y caseríos repartidos por la vega, cada uno alrededor de su calle.
  for (let n = 0, tries = 0; n < 22 && tries < 400; tries++) {
    const a = rng() * Math.PI * 2;
    const far = TOWN_RADIUS * (1.22 + rng() * 1.5);
    const [vx, vz] = [Math.cos(a) * far, Math.sin(a) * far - 300];
    const flat = sampleHeight(heights, vx, vz);
    if (flat < 6 || flat > 90) continue;
    n += 1;
    const turn = rng() * Math.PI;
    const houses = 14 + Math.floor(rng() * 46);
    for (let i = 0; i < houses; i++) {
      const along = (rng() - 0.5) * houses * 9;
      const off = (rng() < 0.5 ? -1 : 1) * (13 + rng() ** 2 * 70);
      const [x, z] = [vx + Math.cos(turn) * along - Math.sin(turn) * off, vz + Math.sin(turn) * along + Math.cos(turn) * off];
      const y = sampleHeight(heights, x, z);
      if (y < 5 || Math.abs(y - flat) > 14) continue;
      const barn = rng() < 0.14;
      add(x, z, y, barn ? 22 + rng() * 16 : 9 + rng() * 6, barn ? 13 : 8 + rng() * 5, barn ? 8 : 5.5 + rng() * 5, 0, barn ? 2 : 1);
    }
    add(vx, vz, flat, 7, 7, 27, 0, 1);
  }
  // La Aguja: el edificio que se ve desde cualquier parte.
  add(320, -448, 9, 96, 96, 22, 1, 1);
  add(320, -448, 31, 74, 74, 210, 2, 0);
  add(320, -448, 241, 44, 44, 150, 2, 0);
  add(320, -448, 391, 5, 5, 74, 1, 2);
  return list;
}
export const isPark = (bx: number, bz: number) => (bx >= -7 && bx <= -4 && bz >= -5 && bz <= 0) || (bx * 7 + bz * 13) % 29 === 0 || ((bx === 2 || bx === 1) && bz === -4);

function sampleHeight(heights: Float32Array, x: number, z: number) {
  const [u, w] = [x / CELL, z / CELL];
  const [ix, iz] = [Math.floor(u), Math.floor(w)];
  const [fx, fz] = [u - ix, w - iz];
  const at = (i: number, j: number) => heights[(j & (GRID - 1)) * GRID + (i & (GRID - 1))]!;
  return (at(ix, iz) * (1 - fx) + at(ix + 1, iz) * fx) * (1 - fz) + (at(ix, iz + 1) * (1 - fx) + at(ix + 1, iz + 1) * fx) * fz;
}
/** Altura del suelo. El mar está en cero y puede quedar por encima. */
export const groundAt = (land: Land, x: number, z: number) => sampleHeight(land.heights, x, z);
/** Altura de lo primero con lo que se choca al bajar: suelo o agua. */
export const floorAt = (land: Land, x: number, z: number) => Math.max(0, sampleHeight(land.heights, x, z));

/** Edificio que ocupa un punto, con un margen alrededor. `thick` deja pasar antenas y mástiles más finos. */
export function buildingAt(land: Land, x: number, y: number, z: number, margin = 0, thick = 0): Building | null {
  if (land.town.size === 0 || y > 480) return null;
  const [bx, bz] = [Math.floor(x / BLOCK), Math.floor(z / BLOCK)];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    for (const item of land.town.get(blockKey(bx + i, bz + j)) ?? []) {
      if (item.w >= thick && y < item.y + item.h + margin && Math.abs(x - item.x) < item.w / 2 + margin && Math.abs(z - item.z) < item.d / 2 + margin) return item;
    }
  }
  return null;
}
/** ¿Hay algo sólido entre dos puntos? */
export function blocked(land: Land, ax: number, ay: number, az: number, bx: number, by: number, bz: number, steps = 14) {
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const [x, y, z] = [lerp(ax, bx, t), lerp(ay, by, t), lerp(az, bz, t)];
    if (y < floorAt(land, x, z) || buildingAt(land, x, y, z)) return true;
  }
  return false;
}

const made = new Map<ZoneId, Land>();
/** Zona de juego. Se calcula una vez y se guarda. */
export function landOf(zone: ZoneId): Land {
  const known = made.get(zone);
  if (known) return known;
  const field = new Field(createRng(1907 + zone.length * 131));
  const heights = new Float32Array(GRID * GRID);
  const recipe = RECIPES[zone];
  for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
    const [x, z] = [near(i * CELL), near(j * CELL)];
    heights[j * GRID + i] = recipe(field, i / GRID, j / GRID, x, z);
  }
  if (zone === 'sierra') erode(heights, 130_000, createRng(77), CELL);
  if (zone === 'islas') erode(heights, 40_000, createRng(78), CELL);
  const buildings = zone === 'ciudad' ? build(heights) : [];
  const town = new Map<number, Building[]>();
  for (const item of buildings) {
    const key = blockKey(Math.floor(item.x / BLOCK), Math.floor(item.z / BLOCK));
    town.set(key, [...(town.get(key) ?? []), item]);
  }
  const land: Land = { zone, heights, buildings, town };
  made.set(zone, land);
  return land;
}
