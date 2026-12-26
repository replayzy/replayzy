import { at, BaseScene, between, circle, clamp, damp, ellipse, line, paint, poly, rivalFace } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';

const INK = '#1d1026';
const SKY = ['#ffd27a', '#ff9e5e', '#ec6a5c', '#b4456b', '#6b2f63'] as const;
const LIGHT = '#ffe3a0';
const METER = 36;
const GRAVITY = 2300;

interface Roof { x: number; y: number; w: number; style: number; props: { x: number; h: number; kind: 'chimney' | 'aerial' }[] }
interface Fish { x: number; y: number; taken: boolean }
interface Dove { x: number; y: number; fly: number }

/** Carrera por los tejados: toca para saltar, mantén para llegar más lejos y toca en el aire para el doble salto. */
export class GatoDeAzoteaScene extends BaseScene {
  private x = 0;
  private y = 0;
  private vy = 0;
  private speed = 330;
  private jumps = 0;
  private coyote = 0;
  private buffer = 0;
  private holding = false;
  private roofs: Roof[] = [{ x: -500, y: 0, w: 1200, style: 0, props: [] }];
  private fish: Fish[] = [];
  private doves: Dove[] = [];
  private eaten = 0;
  private squash = 0;
  private stumble = 0;
  private camera = 0;

  constructor(api: SceneApi) {
    super(api);
    this.grow(3000);
  }

  private grow(until: number) {
    for (let last = this.roofs.at(-1)!; last.x + last.w < until; last = this.roofs.at(-1)!) {
      const hard = clamp(last.x / 22_000, 0, 1);
      const rise = between(this.rng, -70, 80);
      const gap = between(this.rng, 90, 170 + hard * (this.mode('gato-viejo') ? 20 : 90)) - Math.max(0, -rise) * 0.5;
      const y = clamp(last.y + rise, -130, 110);
      const w = between(this.rng, 420, 820 - hard * 220);
      const x = last.x + last.w + gap;
      const roof: Roof = { x, y, w, style: Math.floor(this.rng() * 4), props: [] };
      // Los obstáculos dejan siempre sitio para caer y volver a saltar.
      for (let px = 230; px < w - 130; px += between(this.rng, 300, 460)) if (this.rng() < 0.45 + hard * 0.35) roof.props.push({ x: px, h: between(this.rng, 34, 58 + hard * 18), kind: this.rng() < 0.7 ? 'chimney' : 'aerial' });
      this.roofs.push(roof);
      const arc = this.rng() < (this.mode('sardinada') ? 1 : 0.6);
      if (arc) for (let i = 0; i < 4; i++) this.fish.push({ x: x - gap + (i + 0.5) * (gap / 4), y: Math.min(y, last.y) - 88 - Math.sin(((i + 0.5) / 4) * Math.PI) * 52, taken: false });
      else for (const prop of roof.props.slice(0, 1)) this.fish.push({ x: x + prop.x, y: y - prop.h - 92, taken: false });
      if (this.rng() < 0.5) for (let i = 0; i < 3; i++) this.doves.push({ x: x + w * 0.4 + i * 26, y, fly: 0 });
    }
  }

  protected pointer({ type }: PointerInput) {
    if (type === 'down') this.press();
    else if (type !== 'move') this.holding = false;
  }

  protected action(_: string, down: boolean) {
    if (down) this.press();
    else this.holding = false;
  }

  private press() {
    this.holding = true;
    this.buffer = 0.12;
  }

  private under() {
    return this.roofs.find((roof) => this.x + 14 > roof.x && this.x - 14 < roof.x + roof.w);
  }

  protected step(dt: number) {
    this.speed = Math.min(610, 330 + this.x / 90) * (1 - this.stumble * 0.45);
    this.stumble = Math.max(0, this.stumble - dt * 1.4);
    this.x += this.speed * dt;
    this.buffer -= dt;
    this.coyote -= dt;
    if (this.buffer > 0 && (this.coyote > 0 || (this.jumps === 1 && !this.mode('gato-viejo')))) {
      const second = this.coyote <= 0;
      this.jumps = second ? 2 : 1;
      this.vy = second ? -650 : -700;
      this.coyote = this.buffer = 0;
      this.squash = -0.25;
      this.api.play('jump', second ? 1.3 : 1);
      this.particles.burst(this.x, this.y, { count: 6, color: [LIGHT, '#fff'], speed: 120, size: 5 });
    }
    // Soltar pronto recorta el salto.
    this.vy += GRAVITY * (this.vy < 0 && !this.holding ? 1.9 : 1) * dt;
    const before = this.y;
    this.y += this.vy * dt;
    const roof = this.under();
    if (roof && this.vy >= 0 && before <= roof.y + 12 && this.y >= roof.y) {
      if (this.vy > 260) {
        this.squash = clamp(this.vy / 2600, 0.12, 0.35);
        this.api.play('tap', 0.6);
      }
      this.y = roof.y;
      this.vy = 0;
      this.jumps = 0;
      this.coyote = 0.09;
    } else if (this.jumps === 0 && this.coyote <= 0) this.jumps = 1;
    if (roof) for (const prop of roof.props) {
      if (Math.abs(roof.x + prop.x - this.x) > 24 || this.y < roof.y - prop.h + 8 || prop.h === 0) continue;
      // Un tropiezo se perdona; dos seguidos, no.
      prop.h = 0;
      this.api.play('hit');
      this.shake.add(12);
      this.particles.burst(this.x + 16, this.y - 24, { count: 18, color: [INK, '#b4456b', LIGHT], speed: 280, size: 9 });
      if (this.stumble > 0) {
        this.fall('Dos tropiezos seguidos');
        return;
      }
      this.stumble = 1;
    }
    for (const fish of this.fish) if (!fish.taken && Math.hypot(fish.x - this.x, fish.y - this.y + 26) < 44) {
      fish.taken = true;
      this.eaten += 1;
      this.api.play('coin', 0.9 + (this.eaten % 6) * 0.08);
      this.particles.burst(fish.x, fish.y, { count: 8, color: LIGHT, speed: 150, size: 5 });
    }
    for (const dove of this.doves) if (dove.fly > 0 || dove.x - this.x < 170) dove.fly += dt;
    this.score = this.mode('sardinada') ? this.eaten : Math.floor(this.x / METER) + this.eaten * 4;
    this.grow(this.x + 2600);
    this.roofs = this.roofs.filter((item) => item.x + item.w > this.x - 900);
    this.fish = this.fish.filter((item) => item.x > this.x - 900);
    this.doves = this.doves.filter((item) => item.x > this.x - 900 && item.fly < 4);
    if (this.y > 330) this.fall('Cayó de pie, por supuesto');
  }

  private fall(title: string) {
    this.api.play('lose');
    this.end(title, { score: this.score, stats: [{ label: 'Metros', value: String(Math.floor(this.x / METER)) }, { label: 'Sardinas', value: String(this.eaten) }] });
  }

  override update(dt: number) {
    super.update(dt);
    this.squash = damp(this.squash, 0, 11, dt);
    this.camera = damp(this.camera, clamp(this.y, -170, 120) * 0.55, 4, dt);
  }

  ghost() {
    return [Math.round(this.x), Math.round(this.y)];
  }

  protected draw(ctx: CanvasRenderingContext2D, { width, height }: View) {
    SKY.toReversed().forEach((color, i) => {
      ctx.fillStyle = color;
      ctx.fillRect(0, (height * i) / 6.4, width, height);
    });
    circle(ctx, width * 0.7, height * 0.56, Math.min(width, height) * 0.2, '#fff0bd');
    // Ciudad lejana en dos planos
    for (const [k, color, base, seed] of [[0.08, '#c65069', 0.62, 3], [0.22, '#7a3464', 0.72, 8]] as const) {
      const from = Math.floor((this.x * k) / 74);
      for (let i = from - 1; i * 74 - this.x * k < width + 80; i++) {
        const n = Math.abs((i * 7919 + seed * 31) % 97);
        const [bx, by] = [i * 74 - this.x * k, height * base - n * 1.3];
        ctx.fillStyle = color;
        ctx.fillRect(bx, by, 76, height);
        if (n % 3 === 0) poly(ctx, [[bx, by], [bx + 38, by - 46], [bx + 76, by]], color);
        if (n % 5 === 1) {
          ellipse(ctx, bx + 38, by, 30, 36, color);
          line(ctx, [[bx + 38, by - 30], [bx + 38, by - 62]], color, 4);
        }
        if (k > 0.1) for (let w = 0; w < 4; w++) if ((n + w) % 3 === 0) {
          ctx.fillStyle = 'rgba(255,210,122,.6)';
          ctx.fillRect(bx + 14 + (w % 2) * 34, by + 22 + Math.floor(w / 2) * 36, 10, 16);
        }
      }
    }
    const unit = clamp(width / 820, 0.68, 1.15);
    ctx.save();
    this.shake.apply(ctx);
    ctx.translate(width * 0.26, height * 0.66 - this.camera * unit);
    ctx.scale(unit, unit);
    ctx.translate(-this.x, 0);
    const [from, to] = [this.x - (width * 0.3) / unit, this.x + (width * 0.8) / unit];
    for (const roof of this.roofs) if (roof.x < to && roof.x + roof.w > from) this.roof(ctx, roof, height / unit);
    for (const fish of this.fish) if (!fish.taken && fish.x < to) at(ctx, fish.x, fish.y + Math.sin(this.time * 4 + fish.x) * 4, () => {
      ellipse(ctx, 0, 0, 15, 8, LIGHT, INK, 3);
      poly(ctx, [[-12, 0], [-24, -9], [-24, 9]], LIGHT, INK, 3);
      circle(ctx, 8, -2, 2, INK);
    }, -0.3);
    for (const dove of this.doves) if (dove.x < to) {
      const f = dove.fly;
      at(ctx, dove.x + f * 190, dove.y - 9 - f * 210, () => {
        ellipse(ctx, 0, 0, 10, 7, INK);
        circle(ctx, 8, -7, 5, INK);
        poly(ctx, [[12, -8], [18, -6], [12, -5]], '#ff9e5e');
        if (f > 0) poly(ctx, [[-6, -2], [4, -2], [-8, -20 * Math.sin(this.time * 30)]], INK);
      });
    }
    this.cat(ctx);
    for (const rival of this.api.rivals()) rivalFace(ctx, rival, rival.pos[0]!, rival.pos[1]! - 26, 15);
    this.particles.render(ctx);
    ctx.restore();
    if (this.x < 700) {
      ctx.globalAlpha = clamp(2 - this.x / 350, 0, 1);
      line(ctx, [[width * 0.5, height * 0.2 + 34], [width * 0.5, height * 0.2]], LIGHT, 6);
      line(ctx, [[width * 0.5 - 13, height * 0.2 + 13], [width * 0.5, height * 0.2], [width * 0.5 + 13, height * 0.2 + 13]], LIGHT, 6);
      ctx.globalAlpha = 1;
    }
  }

  private roof(ctx: CanvasRenderingContext2D, { x, y, w, style, props }: Roof, depth: number) {
    ctx.fillStyle = INK;
    ctx.fillRect(x + 8, y + 16, w - 16, depth);
    ctx.fillRect(x, y, w, 20);
    // Remate modernista de cada tejado
    ctx.fillStyle = '#3a1c43';
    if (style % 2) for (let i = 10; i < w - 26; i += 34) {
      ctx.beginPath();
      ctx.arc(x + i + 14, y + 20, 14, 0, Math.PI);
      ctx.fill();
    } else ctx.fillRect(x + 8, y + 26, w - 16, 5);
    line(ctx, [[x, y + 1.5], [x + w, y + 1.5]], '#ff9e5e', 3);
    for (let row = 0; row < 5; row++) for (let i = 46; i < w - 60; i += 78) {
      const lit = Math.abs(Math.floor(x) + i * 3 + row * 41) % 5 < 2;
      ctx.beginPath();
      ctx.roundRect(x + i, y + 62 + row * 84, 28, 46, [14, 14, 2, 2]);
      ctx.fillStyle = lit ? '#ffc766' : '#321a3d';
      ctx.fill();
      if (lit) line(ctx, [[x + i + 14, y + 62 + row * 84], [x + i + 14, y + 108 + row * 84]], INK, 3);
    }
    for (const prop of props) {
      if (prop.h === 0) continue;
      const px = x + prop.x;
      if (prop.kind === 'chimney') {
        ctx.fillStyle = INK;
        ctx.fillRect(px - 17, y - prop.h, 34, prop.h + 4);
        ctx.fillRect(px - 22, y - prop.h, 44, 10);
        line(ctx, [[px - 22, y - prop.h], [px + 22, y - prop.h]], '#ff9e5e', 3);
        for (let i = 0; i < 3; i++) {
          const t = (this.time * 0.5 + i / 3) % 1;
          circle(ctx, px + Math.sin(t * 5 + px) * 8, y - prop.h - 10 - t * 60, 5 + t * 12, `rgba(255,227,160,${0.4 * (1 - t)})`);
        }
      } else {
        line(ctx, [[px, y], [px, y - prop.h]], INK, 7);
        for (const i of [0, 1, 2]) line(ctx, [[px - 20 + i * 4, y - prop.h + i * 12], [px + 20 - i * 4, y - prop.h + i * 12]], INK, 5);
        circle(ctx, px, y - prop.h - 4, 4, '#ff9e5e');
      }
    }
  }

  private cat(ctx: CanvasRenderingContext2D) {
    const air = this.jumps > 0;
    const run = this.x / 17;
    if (this.stumble > 0 && Math.sin(this.time * 40) > 0.3) return;
    at(ctx, this.x, this.y, () => {
      const tail = Math.sin(run * 0.6) * 8;
      ctx.beginPath();
      ctx.moveTo(-24, -26);
      ctx.bezierCurveTo(-48, -24, -44, -54 + tail, -62, -52 + tail);
      ctx.lineCap = 'round';
      paint(ctx, null, INK, 8);
      const legs = air ? [[-22, 1.1], [-12, 0.9], [14, -0.9], [22, -1.1]] : [[-22, Math.sin(run)], [-13, Math.sin(run + 0.7)], [12, Math.sin(run + 3)], [21, Math.sin(run + 3.7)]];
      for (const [lx, a] of legs as [number, number][]) line(ctx, [[lx, -20], [lx - Math.sin(a) * 17, -3 - Math.max(0, Math.cos(a)) * (air ? 2 : 0)]], INK, 8);
      ctx.beginPath();
      ctx.ellipse(0, -25, 31, 13, air ? -0.1 : Math.sin(run) * 0.05, 0, Math.PI * 2);
      paint(ctx, INK);
      at(ctx, 30, -42, () => {
        circle(ctx, 0, 0, 14.5, INK);
        poly(ctx, [[-13, -6], [-10, -25], [1, -13]], INK);
        poly(ctx, [[3, -13], [12, -25], [14, -5]], INK);
        ellipse(ctx, 6, -1, 3.6, 5, LIGHT);
        ellipse(ctx, 7, -1, 1.4, 4, INK);
        line(ctx, [[8, 5], [24, 2]], INK, 1.8);
        line(ctx, [[8, 7], [23, 9]], INK, 1.8);
      });
      // Pañuelo al viento, para que se vea sobre los tejados
      line(ctx, [[18, -31], [27, -28]], '#ff5a4d', 7);
      poly(ctx, [[18, -32], [-4, -42 + tail * 0.5], [0, -30 + tail * 0.4]], '#ff5a4d');
    }, air ? clamp(this.vy / 2600, -0.28, 0.35) : 0, 1 + this.squash, 1 - this.squash);
  }
}
