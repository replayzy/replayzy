import { BoxGeometry, CylinderGeometry, Group, InstancedBufferAttribute, InstancedMesh, Matrix4 } from 'three';
import type { BufferGeometry } from 'three';
import type { Building, Land } from '../land';
import type { Air } from './air';
import { outdoor } from './ground';

const SHAPES: readonly (() => BufferGeometry)[] = [
  () => new BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
  () => new CylinderGeometry(0.5, 0.5, 1, 28).translate(0, 0.5, 0),
  () => new CylinderGeometry(0.42, Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).toNonIndexed().translate(0, 0.5, 0),
];

/** Fachadas calculadas en el sombreador: ventanas de verdad en metros, con reflejo de día y luz de noche. */
export function town(air: Air, land: Land): Group {
  const group = new Group();
  const material = outdoor(air, { roughness: 0.8 }, {
    vertexHead: 'attribute vec3 bulk; attribute vec2 look; varying vec3 vBulk, vAt, vSide; varying vec2 vLook;',
    place: 'vBulk = bulk; vLook = look; vAt = position; vSide = normal;',
    head: /* glsl */`
      varying vec3 vBulk, vAt, vSide; varying vec2 vLook;
      float rnd(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`,
    color: /* glsl */`
      vec3 wall, lamp = vec3(0.); float shine = .8, metal = 0.;
      float seed = vLook.y;
      bool roof = vSide.y > .6;
      float up = vAt.y * vBulk.y;
      float across = abs(vSide.x) > abs(vSide.z) ? vAt.z * vBulk.z : vAt.x * vBulk.x;
      vec3 stone = mix(mix(vec3(.46, .4, .32), vec3(.52, .47, .4), rnd(vec2(seed, 1.))), mix(vec3(.4, .23, .15), vec3(.36, .36, .37), step(.6, rnd(vec2(seed, 2.)))), step(.62, rnd(vec2(seed, 3.))));
      float grime = texture2D(uWeather, vWorld.xz / 330. + vWorld.y / 270.).b;
      if (roof || vLook.x > 1.5) {
        wall = roof ? mix(vec3(.17, .165, .16), vec3(.3, .28, .255), rnd(vec2(seed, 5.))) : vec3(.3, .31, .32);
        if (roof && vLook.x > .5 && vLook.x < 1.5 && rnd(vec2(seed, 6.)) > .55) wall = vec3(.31, .145, .085);
        vec2 e = (.5 - abs(vAt.xz)) * vBulk.xz;
        if (roof) wall *= .72 + .28 * smoothstep(.4, .9, min(e.x, e.y));
        wall *= .7 + .6 * grime; shine = .9;
      } else {
        bool glass = vLook.x < .5;
        vec2 cell = glass ? vec2(1.7, 3.9) : vec2(3.1 + rnd(vec2(seed, 7.)) * 1.2, 3.3);
        vec2 q = vec2(across, up) / cell, id = floor(q), f = fract(q);
        vec2 px = fwidth(q) + 1e-4;
        vec2 gap = glass ? vec2(.05, .16) : vec2(.27, .24);
        vec2 a = smoothstep(gap - px * .6, gap + px * .6, f) * smoothstep(gap - px * .6, gap + px * .6, 1. - f);
        float pane = a.x * a.y;
        float blur = smoothstep(.35, 1.1, max(px.x, px.y));
        float mean = (1. - 2. * gap.x) * (1. - 2. * gap.y);
        pane = mix(pane, mean, blur);
        if (!glass && up < 4.2) pane *= .4;
        vec3 tint = mix(vec3(.05, .075, .095), vec3(.075, .085, .085), rnd(vec2(seed, 9.)));
        float blind = step(.72, rnd(id + seed * 91.)) * (1. - blur);
        vec3 pour = mix(tint, vec3(.24, .22, .19), blind * (glass ? .3 : .8));
        vec3 frame = glass ? mix(vec3(.16, .17, .18), vec3(.4, .39, .37), step(.6, rnd(vec2(seed, 11.)))) : stone * (.72 + .56 * grime);
        wall = mix(frame, pour, pane);
        shine = mix(glass ? .45 : .88, glass ? .07 + .05 * rnd(id) : .16, pane * (1. - blind * .6));
        metal = pane * (glass ? .72 : .3) * (1. - blind);
        // De noche, unas ventanas encendidas y otras no.
        float lively = .35 + .65 * rnd(vec2(seed, 21.));
        float on = step(1. - (glass ? .34 : .28) * lively, rnd(id * 1.7 + seed * 37.));
        float part = mix(on, .3 * lively, blur);
        vec3 bulb = mix(vec3(1., .72, .42), vec3(.8, .9, 1.), step(.72, rnd(vec2(seed, id.y * (glass ? 1. : 0.)))));
        lamp = bulb * pane * part * (.35 + .9 * mix(rnd(id + 3.), .5, blur)) * uNight * .7;
        if (!glass) lamp *= .8;
        wall *= mix(.55, 1., smoothstep(0., 16., up + vWorld.y - 9.));
      }
      // Balizas rojas en lo más alto.
      if (vLook.x > 1.5 && vWorld.y > 200.) lamp += vec3(1., .04, .02) * step(.93, vAt.y) * (.4 + .6 * step(.0, sin(uTime * 3. + seed * 6.))) * (3. + 9. * uNight);
      diffuseColor.rgb = wall;`,
    rough: 'roughnessFactor = shine;',
    metal: 'metalnessFactor = metal;',
    glow: 'totalEmissiveRadiance += lamp;',
    occlusion: 'float street = mix(.42, 1., smoothstep(0., 46., vWorld.y - 9.)); reflectedLight.indirectDiffuse *= street; reflectedLight.indirectSpecular *= mix(.35, 1., smoothstep(0., 60., vWorld.y));',
  });
  const spot = new Matrix4();
  SHAPES.forEach((make, shape) => {
    const list = land.buildings.filter((item: Building) => item.shape === shape);
    if (!list.length) return;
    const mesh = new InstancedMesh(make(), material, list.length);
    const bulk = new Float32Array(list.length * 3);
    const look = new Float32Array(list.length * 2);
    list.forEach(({ x, y, z, w, h, d, skin, seed }, i) => {
      // Hunde un poco la base para que no se vea hueco en las cuestas.
      mesh.setMatrixAt(i, spot.makeScale(w, h + (y < 60 ? 4 : 0), d).setPosition(x, y < 60 ? y - 4 : y, z));
      bulk.set([w, h, d], i * 3);
      look.set([skin, seed], i * 2);
    });
    mesh.geometry.setAttribute('bulk', new InstancedBufferAttribute(bulk, 3));
    mesh.geometry.setAttribute('look', new InstancedBufferAttribute(look, 2));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    group.add(mesh);
  });
  return group;
}
