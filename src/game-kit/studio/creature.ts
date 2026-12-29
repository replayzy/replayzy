import { BufferAttribute, BufferGeometry, Vector2 } from 'three';
import type { MeshStandardMaterial } from 'three';
import { clamp } from '../math';
import { piece } from './model';
import type { Piece, Pose, Triple } from './model';
import { fbm, noise } from './noise';
import { surface } from './surface';
import type { Tone } from './surface';

/** Corte del cuerpo: posición de 0 (cola) a 1 (morro), lomo, vientre y medio ancho. */
export type Slice = readonly [number, number, number, number];
const curve = (rows: readonly Slice[], t: number, k: 1 | 2 | 3) => {
  const i = clamp(rows.findIndex((row) => row[0] >= t), 1, rows.length - 1);
  const at = (j: number) => rows[clamp(j, 0, rows.length - 1)]![k];
  const [a, b] = [rows[i - 1]!, rows[i]!];
  const f = clamp((t - a[0]) / (b[0] - a[0]), 0, 1);
  const [p, q, r, s] = [at(i - 2), at(i - 1), at(i), at(i + 1)];
  return q + 0.5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - s + f * (3 * (q - r) + s - p)));
};

/** Cuerpo de animal hecho por cortes, con el morro hacia +x. `paint` da el color según lo largo, la altura (-1 vientre, 1 lomo) y el ángulo. */
export function loft(long: number, rows: readonly Slice[], paint: (t: number, up: number, a: number) => Tone, pose: Pose = {}, [nx, na] = [56, 28]): Piece {
  const [spots, uv, index] = [[] as number[], [] as number[], [] as number[]];
  for (let i = 0; i <= nx; i++) {
    const t = 0.5 - Math.cos((i / nx) * Math.PI) / 2;
    const [top, low, wide] = [curve(rows, t, 1), curve(rows, t, 2), Math.max(0.001, curve(rows, t, 3))];
    for (let j = 0; j <= na; j++) {
      const a = (j / na) * Math.PI * 2 - Math.PI / 2;
      spots.push((t - 0.5) * long, (top + low) / 2 + (Math.sin(a) * (top - low)) / 2, Math.cos(a) * wide);
      uv.push(t, j / na);
      if (i < nx && j < na) { const k = i * (na + 1) + j; index.push(k, k + na + 1, k + 1, k + 1, k + na + 1, k + na + 2); }
    }
  }
  const body = new BufferGeometry();
  body.setAttribute('position', new BufferAttribute(new Float32Array(spots), 3)).setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)).setIndex(index);
  body.computeVertexNormals();
  const made = piece(body, pose, true);
  const [at, colors] = [made.getAttribute('uv'), made.getAttribute('color')];
  for (let i = 0; i < at.count; i++) {
    const a = at.getY(i) * Math.PI * 2 - Math.PI / 2;
    const [r, g, b] = paint(at.getX(i), Math.sin(a), a);
    colors.setXYZ(i, clamp(r, 0, 1) ** 2.2, clamp(g, 0, 1) ** 2.2, clamp(b, 0, 1) ** 2.2);
    at.setXY(i, at.getX(i) * long * 1.6, at.getY(i) * 2);
  }
  return made;
}

/** Aleta: de la raíz (dos puntos) al borde (dos puntos), con radios. `bulge` curva el borde hacia fuera. */
export function fin(root: readonly [Triple, Triple], tip: readonly [Triple, Triple], color: Tone, { bulge = 0.1, rays = 11, edge = 1 }: { bulge?: number; rays?: number; edge?: number } = {}): Piece {
  const [nu, nv] = [rays * 3, 6];
  const [spots, uv, index] = [[] as number[], [] as number[], [] as number[]];
  const mix = (a: Triple, b: Triple, t: number) => a.map((n, i) => n + (b[i]! - n) * t) as [number, number, number];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const [u, v] = [i / nu, j / nv];
    const [a, b] = [mix(root[0], root[1], u), mix(tip[0], tip[1], u)];
    const reach = v * (1 + Math.sin(u * Math.PI) * bulge + (j === nv ? Math.sin(u * rays * Math.PI * 2) * 0.025 : 0));
    spots.push(...mix(a, b, reach));
    uv.push(u, v);
    if (i < nu && j < nv) { const k = i * (nv + 1) + j; index.push(k, k + nv + 1, k + 1, k + 1, k + nv + 1, k + nv + 2); }
  }
  const sheet = new BufferGeometry();
  sheet.setAttribute('position', new BufferAttribute(new Float32Array(spots), 3)).setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)).setIndex(index);
  sheet.computeVertexNormals();
  const made = piece(sheet, {}, true);
  const [at, colors] = [made.getAttribute('uv'), made.getAttribute('color')];
  for (let i = 0; i < at.count; i++) {
    const k = (0.82 + Math.cos(at.getX(i) * rays * Math.PI * 2) * 0.18) * (1 + (edge - 1) * at.getY(i) ** 2);
    colors.setXYZ(i, clamp(color[0] * k, 0, 1) ** 2.2, clamp(color[1] * k, 0, 1) ** 2.2, clamp(color[2] * k, 0, 1) ** 2.2);
  }
  return made;
}

const scales = () => surface('escamas', {
  size: 256, depth: 2.4,
  height: (u, v) => {
    const row = Math.floor(v * 26);
    const [x, y] = [(u * 26 + (row % 2) * 0.5) % 1, (v * 26) % 1];
    return clamp(1 - Math.hypot(x - 0.5, y - 0.2) * 1.1, 0, 1) * 0.7 + noise(u * 60, v * 60, 3, 60) * 0.3;
  },
});
const net = () => surface('causticas', {
  size: 256, depth: 1,
  height: () => 0.5,
  color: (u, v) => { const line = (z: number) => 1 - Math.abs(fbm(u * 5, v * 5, 3, { period: 5, z }) - 0.5) * 7; const k = clamp(Math.max(line(1), line(9)), 0, 1) ** 2.5; return [k, k, k]; },
});

/** Reloj, reflejos y color del agua según lo hondo (`depths`, hasta `floor` metros). Comunes a todo lo que está bajo el agua. */
export const undersea = { tide: { value: 0 }, caustic: { value: null as unknown }, glint: { value: 0.8 }, depths: { value: null as unknown }, floor: { value: 200 }, axis: { value: new Vector2(0, -1) }, level: { value: 0 }, fade: { value: 0.055 }, rise: { value: 0 }, thick: { value: 0.085 } };
/** Prepara el agua de un juego. Por defecto el color cambia hacia abajo desde la superficie; `cave` lo cambia hacia +x, sin superficie, y más claro hacia arriba. */
export function dive(depths: unknown, floor: number, { cave = false, thick = 0.085 } = {}) {
  undersea.depths.value = depths;
  undersea.floor.value = floor;
  undersea.axis.value.set(cave ? 1 : 0, cave ? 0 : -1);
  undersea.level.value = cave ? 1e4 : 0;
  undersea.fade.value = cave ? 0 : 0.055;
  undersea.rise.value = cave ? 0.04 : 0;
  undersea.thick.value = thick;
  undersea.glint.value = 0.8;
}
/** Material sumergido: le llegan los reflejos movedizos del sol cerca de la superficie. `swim` hace nadar a lo que mira a +x. */
export function submerged<T extends MeshStandardMaterial>(material: T, { swim = 0, scaly = false }: { swim?: number; scaly?: boolean } = {}): T {
  undersea.caustic.value ??= net().map;
  if (scaly) {
    material.normalMap = scales().normalMap;
    material.normalScale = new Vector2(0.45, 0.45);
  }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, undersea, { floor_: undersea.floor });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float tide; varying vec3 wetAt;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${swim ? `float beat = 0.;
        #ifdef USE_INSTANCING
        beat = instanceMatrix[3].y * 2.;
        #endif
        transformed.z += sin(tide * ${(6 + swim * 14).toFixed(1)} + position.x * 2.6 + beat) * ${swim.toFixed(3)} * smoothstep(.55, -1., position.x);` : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wetSpot = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
        wetSpot = instanceMatrix * wetSpot;
        #endif
        wetAt = (modelMatrix * wetSpot).xyz;`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float tide, glint, floor_, level, fade, rise, thick; uniform vec2 axis; uniform sampler2D caustic, depths; varying vec3 wetAt;')
      .replace('#include <opaque_fragment>', `
        vec2 sunny = wetAt.xz * .16 + wetAt.y * vec2(.05, .11);
        float dance = min(texture2D(caustic, sunny + tide * vec2(.021, .013)).r, texture2D(caustic, sunny * 1.3 - tide * vec2(.017, .024) + .4).r);
        float up = clamp((vec4(normal, 0.) * viewMatrix).y * .7 + .45, 0., 1.);
        outgoingLight += diffuseColor.rgb * dance * up * glint * 2.6 * exp(min(wetAt.y, 0.) * fade) * step(wetAt.y, level + .1);
        #include <opaque_fragment>`)
      // El agua se come el color con la distancia; al aire libre manda la niebla de siempre.
      .replace('#include <fog_fragment>', `
        if (wetAt.y < level) gl_FragColor.rgb = mix(textureLod(depths, vec2(axis.x > .5 ? fract(wetAt.x / floor_) : clamp(-wetAt.y / floor_, .002, .998), .5), 0.).rgb * max(.3, 1. + wetAt.y * rise), gl_FragColor.rgb, exp(-max(0., 1.5 - wetAt.z) * thick));
        else {
          #include <fog_fragment>
        }`);
  };
  material.customProgramCacheKey = () => `bajo-el-agua--${swim}--${scaly}`;
  return material;
}
