/** Ruido de Perlin y de Worley que se repite sin costuras: la forma de las nubes. */
export const TILE_NOISE = /* glsl */`
  vec3 h3(vec3 p) {
    uvec3 q = uvec3(ivec3(p)) * uvec3(1597334673u, 3812015801u, 2798796415u);
    q = (q.x ^ q.y ^ q.z) * uvec3(1597334673u, 3812015801u, 2798796415u);
    return -1. + 2. * vec3(q) * (1. / 4294967295.);
  }
  float perlin(vec3 x, float f) {
    vec3 p = floor(x), w = fract(x), u = w * w * w * (w * (w * 6. - 15.) + 10.);
    #define GR(a) dot(h3(mod(p + a, f)), w - a)
    return mix(mix(mix(GR(vec3(0, 0, 0)), GR(vec3(1, 0, 0)), u.x), mix(GR(vec3(0, 1, 0)), GR(vec3(1, 1, 0)), u.x), u.y),
               mix(mix(GR(vec3(0, 0, 1)), GR(vec3(1, 0, 1)), u.x), mix(GR(vec3(0, 1, 1)), GR(vec3(1, 1, 1)), u.x), u.y), u.z);
  }
  float worley(vec3 x, float f) {
    x *= f;
    vec3 id = floor(x), p = fract(x);
    float best = 1e4;
    for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) for (int k = -1; k <= 1; k++) {
      vec3 o = vec3(i, j, k), h = h3(mod(id + o, f)) * .5 + .5;
      vec3 d = p - h - o;
      best = min(best, dot(d, d));
    }
    return 1. - best;
  }
  float pfbm(vec3 p, float f, int n) { float a = 1., s = 0.; for (int i = 0; i < n; i++) { s += a * perlin(p * f, f); f *= 2.; a *= .55; } return s; }
  float wfbm(vec3 p, float f) { return worley(p, f) * .625 + worley(p, f * 2.) * .25 + worley(p, f * 4.) * .125; }
  float remap(float x, float a, float b, float c, float d) { return c + (x - a) / (b - a) * (d - c); }
`;
export const NOISE_FRAGMENT = /* glsl */`
  varying vec2 at; uniform float slice;
  ${TILE_NOISE}
  void main() {
    vec3 p = vec3(at, slice);
    float pn = mix(1., pfbm(p, 4., 6), .5);
    pn = abs(pn * 2. - 1.);
    float w0 = wfbm(p, 4.), w1 = wfbm(p, 8.), w2 = wfbm(p, 16.);
    gl_FragColor = vec4(clamp(remap(pn, 0., 1., w0, 1.), 0., 1.), w0, w1, w2);
  }
`;
export const WEATHER_FRAGMENT = /* glsl */`
  varying vec2 at;
  ${TILE_NOISE}
  void main() {
    vec3 p = vec3(at, .37);
    float a = pfbm(p, 5., 5) * .62 + .5;
    float b = worley(p, 7.) * .55 + worley(p + .5, 14.) * .25;
    float t = pfbm(p.yxz + .3, 3., 3) * .8 + .5;
    gl_FragColor = vec4(clamp(mix(a, b, .5) * 1.12, 0., 1.), clamp(t, 0., 1.), clamp(pfbm(p, 24., 4) * .5 + .5, 0., 1.), 1.);
  }
`;

/** Marcha a través de las nubes: densidad, sombra propia y luz que se cuela por los bordes. */
export const CLOUD_FRAGMENT = (steps: number) => /* glsl */`
  #define PI 3.14159265
  precision highp sampler3D;
  uniform sampler3D uNoise;
  uniform sampler2D tDepth, tPast, tPastInfo;
  uniform vec3 fwd;
  uniform vec2 planes, texel;
  uniform float frame, dense, keep;
  uniform mat4 past;
  uniform vec3 pastEye;
  in vec2 at;
  in vec3 ray;
  layout(location = 0) out vec4 oColor;
  layout(location = 1) out vec4 oInfo;

  float density(vec3 p, bool fine) {
    float h = (p.y - uLayer.x) / (uLayer.y - uLayer.x);
    if (h <= 0. || h >= 1.) return 0.;
    vec2 q = p.xz + uWind;
    vec4 w = texture(uWeather, q / 26000.);
    float cover = clamp((w.r - (1. - uCover)) / max(uCover, .05), 0., 1.);
    if (cover <= 0.) return 0.;
    float tall = mix(.32, 1., w.g * cover);
    float shape = smoothstep(0., .09, h) * smoothstep(tall, tall * .35, h);
    vec4 n = texture(uNoise, vec3(q.x, p.y * 1.25, q.y) / 3600.);
    float body = clamp((n.r * shape - (1. - cover * 1.05)) / max(cover, .05), 0., 1.) ;
    if (body <= 0. || !fine) return body * dense;
    vec4 e = texture(uNoise, (vec3(q.x, p.y - uTime * 6., q.y) + vec3(uTime * 4., 0., 0.)) / 620.);
    float wisp = dot(e.gba, vec3(.6, .27, .13));
    float edge = mix(wisp, 1. - wisp, clamp(h * 6., 0., 1.));
    return clamp((body - edge * .36) / .64, 0., 1.) * dense;
  }
  float hg(float mu, float g) { return (1. - g * g) / (4. * PI * pow(1. + g * g - 2. * g * mu, 1.5)); }
  float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }

  void main() {
    vec3 d = normalize(ray);
    float z = texture(tDepth, at).r;
    float view = planes.x * planes.y / (planes.y - z * (planes.y - planes.x));
    float limit = z >= 1. ? 1e6 : view / dot(d, fwd);
    float a = (uLayer.x - uEye.y) / d.y, b = (uLayer.y - uEye.y) / d.y;
    float t0 = max(0., min(a, b)), t1 = max(a, b);
    if (uEye.y > uLayer.x && uEye.y < uLayer.y) t0 = 0.;
    t1 = min(min(t1, limit), 42000.);
    vec3 light = vec3(0.);
    float through = 1., where = 0., weight = 0.;
    if (t1 > t0 && t0 < 40000.) {
      float mu = dot(d, uSun);
      float phase = mix(hg(mu, .72), hg(mu, -.18), .38) + hg(mu, .97) * .02;
      vec3 above = skyAt(vec3(0., 1., 0.)) * 1.05 + skyAt(normalize(vec3(-uSun.x, .35, -uSun.z))) * .55, below = airGlow(vec3(d.x, 0., d.z)) * .32;
      float t = t0, size = 0.;
      float jitter = grain(gl_FragCoord.xy + frame * 5.588238);
      t += jitter * (38. + t0 * .016);
      int empty = 0;
      for (int i = 0; i < ${steps}; i++) {
        if (t >= t1 || through < .012) break;
        size = 38. + t * .016;
        vec3 p = uEye + d * t;
        float n = density(p, true);
        if (n > .001) {
          float od = 0.;
          float ls = 45.;
          vec3 q = p;
          for (int j = 0; j < 5; j++) { q += uSun * ls; od += density(q, false) * ls; ls *= 1.75; }
          float h = (p.y - uLayer.x) / (uLayer.y - uLayer.x);
          // Varias dispersiones: cada una entra más hondo y pierde dirección.
          float sun = exp(-od * .036) * phase + exp(-od * .0105) * .055 + exp(-od * .0028) * .022;
          float powder = 1. - exp(-n * size * .05 - od * .02);
          vec3 lit = uSunColor * sun * mix(1., powder, .55) * 1.15 + mix(below, above, .25 + .75 * h) * (.18 + .1 * exp(-od * .01));
          float sigma = n * .036;
          float pass = exp(-sigma * size);
          light += through * lit * (1. - pass);
          where += t * through * (1. - pass);
          weight += through * (1. - pass);
          through *= pass;
          empty = 0;
        } else empty++;
        t += size * (empty > 3 ? 1.9 : 1.);
      }
    }
    // Por debajo del horizonte la capa queda detrás: sin este tope la distancia sale negativa.
    float dist = weight > 1e-3 ? where / weight : clamp(t1, 1., 30000.);
    vec3 spot = uEye + d * dist;
    // El aire también se pone entre la cámara y la nube.
    vec3 clear = airPath(uEye, spot, dist);
    light = light * clear + airGlow(d) * (1. - clear) * (1. - through);
    vec4 now = vec4(light, through);
    // Se apoya en los fotogramas anteriores para quitar el grano.
    vec4 q = past * vec4(spot, 1.);
    vec2 uv0 = q.xy / q.w * .5 + .5;
    if (keep > 0. && q.w > 0. && all(greaterThan(uv0, vec2(0.))) && all(lessThan(uv0, vec2(1.)))) {
      vec4 old = texture(tPast, uv0);
      vec4 info = texture(tPastInfo, uv0);
      float ok = step(.5, info.b) * (abs(min(info.g, 45000.) - min(limit, 45000.)) < 400. + limit * .12 ? 1. : .0);
      if (ok > 0.) now = mix(now, old, keep);
    }
    oColor = now;
    oInfo = vec4(dist, min(limit, 60000.), 1., 1.);
  }
`;
