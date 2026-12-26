import { at, BaseScene, circle, clamp, ellipse, glow, line, paint, poly, roundRect, TAU, text } from '@/game-kit';
import type { PointerInput, SceneApi, View } from '@/game-kit';

const INK = '#1a0f1f';
const NIGHT = '#33204a';
const ORANGE = '#ff8a1e';
const LIME = '#a8e04a';
const PAPER = '#fff0d6';
const TEAL = '#38c6b4';
/** La noche termina al amanecer. */
const DAWN = 180;

type Kind = 'pumpkin' | 'bat' | 'mummy' | 'king';
const FOES: Record<Kind, { hp: number; speed: number; r: number; hit: number }> = {
  pumpkin: { hp: 3, speed: 58, r: 19, hit: 1 },
  bat: { hp: 2, speed: 108, r: 14, hit: 1 },
  mummy: { hp: 11, speed: 42, r: 23, hit: 1 },
  king: { hp: 90, speed: 48, r: 44, hit: 2 },
};
interface Foe { kind: Kind; x: number; y: number; hp: number; hurt: number; phase: number }
interface Shot { x: number; y: number; vx: number; vy: number; left: number; pierce: number; seen: Foe[] }
interface Gem { x: number; y: number; value: number }

const POWERS = {
  candy: { name: 'Más caramelos', text: 'Lanzas uno más cada vez', max: 4 },
  speed: { name: 'Mano rápida', text: 'Lanzas más a menudo', max: 5 },
  broom: { name: 'Escoba loca', text: 'Una escoba gira a tu alrededor', max: 4 },
  lantern: { name: 'Farol', text: 'Tu luz deshace a los de cerca', max: 4 },
  boots: { name: 'Botas nuevas', text: 'Corres más', max: 3 },
  sour: { name: 'Caramelo ácido', text: 'Los caramelos hacen más daño', max: 4 },
  magnet: { name: 'Bolsa grande', text: 'Recoges de más lejos', max: 3 },
  heart: { name: 'Chocolate', text: 'Recuperas dos corazones', max: 99 },
} as const;
type Power = keyof typeof POWERS;

/** Aguanta hasta el amanecer: tú te mueves, los caramelos se lanzan solos. */
export class NocheDeCalabazasScene extends BaseScene {
  private x = 0;
  private y = 0;
  private readonly look = { x: 1, y: 0 };
  private moving = false;
  private hp = 6;
  private readonly full = 6;
  private safe = 0;
  private foes: Foe[] = [];
  private shots: Shot[] = [];
  private gems: Gem[] = [];
  private clock = this.mode('madrugada') ? 70 : 0;
  private next = 1;
  private wait = 0.4;
  private xp = this.mode('madrugada') ? 33 : 0;
  private level = 1;
  private down = 0;
  private stick: { x: number; y: number; dx: number; dy: number } | null = null;
  private readonly powers: Record<Power, number> = { candy: 0, speed: 0, broom: this.mode('escobas') ? 2 : 0, lantern: 0, boots: 0, sour: 0, magnet: 0, heart: 0 };
  private choices: Power[] = [];
  private pick = 0;
  private lamp = 0;
  private kings = this.mode('madrugada') ? 1 : 0;
  private tick = 0;

  constructor(api: SceneApi) {
    super(api);
    for (let i = 0; i < 3; i++) this.spawn('pumpkin');
  }

  private zoom() {
    const { width, height } = this.api.view;
    return clamp(Math.min(width, height) / 560, 0.75, 1.35);
  }

  private card(i: number) {
    const { width, height, top } = this.api.view;
    const wide = width > 640;
    const w = wide ? 196 : Math.min(330, width - 40);
    const h = wide ? 220 : 98;
    return wide ? { x: width / 2 + (i - 1) * (w + 16) - w / 2, y: height / 2 - h / 2 + 24, w, h, wide } : { x: width / 2 - w / 2, y: top + (height - top) / 2 - 130 + i * (h + 12), w, h, wide };
  }

  protected pointer({ type, x, y }: PointerInput) {
    if (this.choices.length > 0) {
      this.stick = null;
      if (type !== 'down') return;
      const i = this.choices.findIndex((_, n) => {
        const { x: cx, y: cy, w, h } = this.card(n);
        return x > cx && x < cx + w && y > cy && y < cy + h;
      });
      if (i >= 0) this.choose(i);
      return;
    }
    if (type === 'down') this.stick = { x, y, dx: 0, dy: 0 };
    else if (type === 'move' && this.stick) {
      this.stick.dx = x - this.stick.x;
      this.stick.dy = y - this.stick.y;
      // El centro sigue al dedo si se aleja mucho.
      const d = Math.hypot(this.stick.dx, this.stick.dy);
      if (d > 64) {
        this.stick.x += (this.stick.dx / d) * (d - 64);
        this.stick.y += (this.stick.dy / d) * (d - 64);
      }
    } else if (type !== 'move') this.stick = null;
  }

  protected action(action: string, down: boolean) {
    if (!down || this.choices.length === 0) return;
    if (action === 'left' || action === 'up') this.pick = (this.pick + this.choices.length - 1) % this.choices.length;
    else if (action === 'right' || action === 'down') this.pick = (this.pick + 1) % this.choices.length;
    else this.choose(this.pick);
  }

  private choose(i: number) {
    const power = this.choices[i];
    if (!power) return;
    this.powers[power] += 1;
    if (power === 'heart') this.hp = Math.min(this.full, this.hp + 2);
    this.choices = [];
    this.safe = Math.max(this.safe, 0.8);
    this.api.play('coin', 1.2);
  }

  private spawn(kind: Kind) {
    const { width, height } = this.api.view;
    const far = Math.hypot(width, height) / 2 / this.zoom() + 50;
    const a = this.rng() * TAU;
    this.foes.push({ kind, x: this.x + Math.cos(a) * far, y: this.y + Math.sin(a) * far, hp: FOES[kind].hp * (1 + this.clock / 150), hurt: 0, phase: this.rng() * 6 });
  }

  protected step(dt: number) {
    if (this.choices.length > 0) return;
    this.clock += dt;
    this.safe = Math.max(0, this.safe - dt);
    let [mx, my] = [Number(this.api.isHeld('right')) - Number(this.api.isHeld('left')), Number(this.api.isHeld('down')) - Number(this.api.isHeld('up'))];
    if (this.stick && Math.hypot(this.stick.dx, this.stick.dy) > 10) [mx, my] = [this.stick.dx, this.stick.dy];
    const m = Math.hypot(mx, my);
    this.moving = m > 0;
    if (m > 0) {
      const speed = 158 + this.powers.boots * 24;
      this.x += (mx / m) * speed * dt;
      this.y += (my / m) * speed * dt;
      if (mx) this.look.x = Math.sign(mx);
    }
    this.arrive(dt);
    this.attack(dt);
    this.tick += 1;
    this.foes.forEach((foe, i) => this.chase(foe, dt, (this.tick + i) % 4 === 0));
    this.foes = this.foes.filter((foe) => foe.hp > 0);
    const reach = 62 + this.powers.magnet * 45;
    for (const gem of this.gems) {
      const [dx, dy] = [this.x - gem.x, this.y - gem.y];
      const d = Math.hypot(dx, dy);
      if (d < reach) {
        gem.x += (dx / d) * 380 * dt;
        gem.y += (dy / d) * 380 * dt;
      }
      if (d < 20) {
        this.xp += gem.value;
        gem.value = 0;
        this.api.play('tap', 1.5 + this.rng() * 0.4);
      }
    }
    this.gems = this.gems.filter((gem) => gem.value > 0);
    const need = 1 + this.level * 5;
    if (this.xp >= need && !this.over) {
      this.xp -= need;
      this.level += 1;
      const open = (Object.keys(POWERS) as Power[]).filter((power) => this.powers[power] < POWERS[power].max && (power !== 'heart' || this.hp < this.full));
      this.choices = Array.from({ length: 3 }, () => open.splice(Math.floor(this.rng() * open.length), 1)[0]).filter((power) => power !== undefined);
      this.pick = 0;
      this.api.play('lap');
    }
    if (this.clock >= DAWN) this.finish(true);
  }

  private arrive(dt: number) {
    this.next -= dt;
    if (this.next > 0) return;
    const t = this.clock;
    this.next = Math.max(0.2, 1.05 - t / 190);
    if (this.foes.length > 110) return;
    const roll = this.rng();
    this.spawn(t > 45 && roll < 0.16 ? 'mummy' : t > 20 && roll < 0.42 ? 'bat' : 'pumpkin');
    if (t > 60 + this.kings * 55) {
      this.kings += 1;
      this.spawn('king');
    }
  }

  private attack(dt: number) {
    this.wait -= dt;
    if (this.wait <= 0 && !this.mode('escobas')) {
      const near = this.foes.map((foe) => ({ foe, d: Math.hypot(foe.x - this.x, foe.y - this.y) })).filter(({ d }) => d < 380).toSorted((a, b) => a.d - b.d);
      const count = 1 + this.powers.candy;
      if (near.length > 0) {
        for (let i = 0; i < count; i++) {
          const { foe } = near[i % near.length]!;
          const a = Math.atan2(foe.y - this.y, foe.x - this.x) + (i >= near.length ? (this.rng() - 0.5) * 0.7 : 0);
          this.shots.push({ x: this.x, y: this.y - 12, vx: Math.cos(a) * 430, vy: Math.sin(a) * 430, left: 1, pierce: this.powers.sour > 2 ? 1 : 0, seen: [] });
        }
        this.api.play('tap', 1.2);
      }
      this.wait = 0.62 * 0.83 ** this.powers.speed;
    }
    for (const shot of this.shots) {
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
      shot.left -= dt;
      const foe = this.foes.find((item) => item.hp > 0 && !shot.seen.includes(item) && Math.hypot(item.x - shot.x, item.y - shot.y) < FOES[item.kind].r + 9);
      if (!foe) continue;
      this.hurt(foe, 2 + this.powers.sour * 1.2);
      shot.seen.push(foe);
      if (shot.pierce-- <= 0) shot.left = 0;
    }
    this.shots = this.shots.filter((shot) => shot.left > 0);
    for (let i = 0; i < this.powers.broom; i++) {
      const [bx, by] = this.broom(i);
      for (const foe of this.foes) if (foe.hurt < 0.4 && Math.hypot(foe.x - bx, foe.y - by) < FOES[foe.kind].r + 17) this.hurt(foe, 2.5);
    }
    if (this.powers.lantern > 0) {
      this.lamp -= dt;
      if (this.lamp <= 0) {
        this.lamp = 0.5;
        const r = this.light();
        for (const foe of this.foes) if (Math.hypot(foe.x - this.x, foe.y - this.y) < r + FOES[foe.kind].r) this.hurt(foe, 0.7 + this.powers.lantern * 0.5);
      }
    }
  }

  private light() {
    return 62 + this.powers.lantern * 19;
  }

  private broom(i: number) {
    const a = this.clock * 3.1 + (i / this.powers.broom) * TAU;
    return [this.x + Math.cos(a) * 92, this.y + Math.sin(a) * 92] as const;
  }

  private hurt(foe: Foe, damage: number) {
    if (foe.hp <= 0) return;
    foe.hp -= damage;
    foe.hurt = 1;
    if (foe.hp > 0) return;
    this.down += 1;
    this.score += foe.kind === 'king' ? 50 : foe.kind === 'mummy' ? 3 : 1;
    this.particles.burst(foe.x, foe.y, { count: foe.kind === 'king' ? 40 : 7, color: [ORANGE, LIME, PAPER], speed: 200, size: 7, life: 0.5 });
    this.gems.push({ x: foe.x, y: foe.y, value: foe.kind === 'king' ? 15 : foe.kind === 'mummy' ? 3 : 1 });
    this.api.play(foe.kind === 'king' ? 'boost' : 'catch', 0.8 + this.rng() * 0.5);
  }

  private chase(foe: Foe, dt: number, apart: boolean) {
    foe.hurt = Math.max(0, foe.hurt - dt * 4);
    const { speed, r, hit } = FOES[foe.kind];
    const [dx, dy] = [this.x - foe.x, this.y - foe.y];
    const d = Math.hypot(dx, dy) || 1;
    const weave = foe.kind === 'bat' ? Math.sin(this.clock * 5 + foe.phase) * 0.9 : 0;
    const go = speed * (1 + this.clock / 420) * (foe.hurt > 0.6 ? -0.5 : 1) * dt;
    foe.x += ((dx / d) - (dy / d) * weave) * go;
    foe.y += ((dy / d) + (dx / d) * weave) * go;
    // Se empujan un poco para no amontonarse; por turnos, que son muchos.
    if (apart) for (const other of this.foes) {
      const ox = foe.x - other.x;
      const oy = foe.y - other.y;
      const room = (r + FOES[other.kind].r) * 0.8;
      if (other === foe || Math.abs(ox) > room || Math.abs(oy) > room) continue;
      const gap = Math.hypot(ox, oy);
      if (gap === 0 || gap > room) continue;
      foe.x += (ox / gap) * 112 * dt;
      foe.y += (oy / gap) * 112 * dt;
    }
    if (d > 760) Object.assign(foe, { x: this.x - dx * 0.5, y: this.y - dy * 0.5 });
    if (d > r + 12 || this.safe > 0) return;
    this.hp = Math.max(0, this.hp - hit);
    this.safe = 0.9;
    this.shake.add(12);
    this.api.play('hit');
    if (this.hp === 0) this.finish(false);
  }

  private finish(won: boolean) {
    this.score += Math.floor(this.clock) + (won ? 200 : 0);
    if (won) this.api.play('lap');
    this.end(won ? '¡Ha salido el sol!' : 'Truco… y no trato', { score: this.score, detail: won ? 'Has aguantado la noche entera.' : `Quedaban ${Math.ceil(DAWN - this.clock)} segundos para el amanecer.`, stats: [{ label: 'Espantos', value: String(this.down) }, { label: 'Nivel', value: String(this.level) }] });
  }

  override hud() {
    const left = Math.max(0, Math.ceil(DAWN - this.clock));
    return [{ label: 'Amanece en', value: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` }, { label: 'Vida', value: '♥'.repeat(this.hp) || '–', hot: this.hp <= 2 }, { label: 'Nivel', value: String(this.level) }];
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { width, height, top } = view;
    ctx.fillStyle = NIGHT;
    ctx.fillRect(0, 0, width, height);
    const zoom = this.zoom();
    ctx.save();
    this.shake.apply(ctx);
    ctx.translate(width / 2, height / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-this.x, -this.y);
    const [hw, hh] = [width / 2 / zoom + 90, height / 2 / zoom + 90];
    // Suelo de papel: hojas, tumbas y árboles recortados
    const S = 150;
    const props: (() => void)[] = [];
    for (let gx = Math.floor((this.x - hw) / S); gx * S < this.x + hw; gx++) for (let gy = Math.floor((this.y - hh) / S); gy * S < this.y + hh; gy++) {
      const n = Math.abs(Math.imul(gx * 73_856_093 ^ gy * 19_349_663, 83_492_791)) % 1000;
      const [px, py] = [gx * S + (n % 90), gy * S + ((n * 7) % 90)];
      if (n % 2) ellipse(ctx, px + 40, py + 30, 58, 30, '#3a2553');
      for (let k = 0; k < n % 4; k++) at(ctx, px + ((n * (k + 3)) % 130), py + ((n * (k + 5)) % 110), () => poly(ctx, [[-8, 0], [0, -6], [9, 0], [0, 5]], k % 2 ? '#8a4a2a' : '#a8642c'), n + k);
      if (n % 7 === 1) props.push(() => tomb(ctx, px, py));
      else if (n % 7 === 4) props.push(() => tree(ctx, px, py, n));
    }
    for (const prop of props) prop();
    glow(ctx, this.x, this.y, 210, '#ff8a1e', 0.35);
    if (this.powers.lantern > 0) {
      const r = this.light() + Math.sin(this.time * 6) * 3;
      ellipse(ctx, this.x, this.y, r, r, 'rgba(255,214,110,.2)', '#ffd66e', 3);
    }
    for (const gem of this.gems) at(ctx, gem.x, gem.y + Math.sin(this.time * 5 + gem.x) * 2, () => {
      const s = gem.value > 5 ? 1.9 : gem.value > 1 ? 1.35 : 1;
      for (const k of [-1, 1]) poly(ctx, [[k * 4 * s, 0], [k * 12 * s, -5 * s], [k * 12 * s, 5 * s]], TEAL, INK, 2);
      circle(ctx, 0, 0, 6.5 * s, INK);
      circle(ctx, 0, 0, 4.6 * s, gem.value > 1 ? ORANGE : LIME);
    }, 0.5);
    const order = [...this.foes.map((foe) => ({ y: foe.y, draw: () => foeArt(ctx, foe, this.time, this.x) })), { y: this.y, draw: () => this.hero(ctx) }];
    for (const item of order.toSorted((a, b) => a.y - b.y)) item.draw();
    for (const shot of this.shots) at(ctx, shot.x, shot.y, () => {
      for (const k of [-1, 1]) poly(ctx, [[k * 5, 0], [k * 14, -6], [k * 14, 6]], '#ff5f8f', INK, 2.5);
      circle(ctx, 0, 0, 8, INK);
      circle(ctx, 0, 0, 5.8, '#ff5f8f');
      line(ctx, [[-3, -3], [3, 3]], PAPER, 2.5);
    }, this.time * 14);
    for (let i = 0; i < this.powers.broom; i++) {
      const [bx, by] = this.broom(i);
      at(ctx, bx, by, () => {
        line(ctx, [[-24, 0], [10, 0]], INK, 8);
        line(ctx, [[-24, 0], [10, 0]], '#a8642c', 4);
        poly(ctx, [[6, -6], [28, -12], [28, 12], [6, 6]], '#e8b04a', INK, 3);
      }, this.clock * 9);
    }
    this.particles.render(ctx);
    ctx.restore();
    // El cielo clarea según se acerca el amanecer
    const dawn = clamp((this.clock - DAWN * 0.6) / (DAWN * 0.4), 0, 1);
    if (dawn > 0) {
      ctx.fillStyle = `rgba(255,150,80,${dawn * 0.24})`;
      ctx.fillRect(0, 0, width, height);
    }
    const w = Math.min(420, width - 40);
    const need = 1 + this.level * 5;
    roundRect(ctx, width / 2 - w / 2 - 4, height - 28, w + 8, 18, 5, INK);
    roundRect(ctx, width / 2 - w / 2, height - 24, Math.max(4, w * clamp(this.xp / need, 0, 1)), 10, 3, LIME);
    if (this.stick && this.choices.length === 0) {
      ellipse(ctx, this.stick.x, this.stick.y, 48, 48, 'rgba(255,240,214,.12)', 'rgba(255,240,214,.5)', 3);
      const d = Math.max(1, Math.hypot(this.stick.dx, this.stick.dy));
      const k = Math.min(48, d) / d;
      circle(ctx, this.stick.x + this.stick.dx * k, this.stick.y + this.stick.dy * k, 22, 'rgba(255,240,214,.65)');
    }
    if (this.choices.length > 0) this.menu(ctx, view, top);
  }

  private menu(ctx: CanvasRenderingContext2D, { width, height }: View, top: number) {
    ctx.fillStyle = 'rgba(26,15,31,.8)';
    ctx.fillRect(0, 0, width, height);
    const first = this.card(0);
    text(ctx, 'Elige una mejora', width / 2, Math.max(top + 24, first.y - 42), Math.min(34, width / 13), ORANGE);
    this.choices.forEach((power, i) => {
      const { x, y, w, h, wide } = this.card(i);
      const on = i === this.pick;
      roundRect(ctx, x - 5, y - 5, w + 10, h + 10, 12, on ? ORANGE : INK);
      roundRect(ctx, x, y, w, h, 8, PAPER);
      const { name, text: about, max } = POWERS[power];
      const [ix, iy] = wide ? [x + w / 2, y + 58] : [x + 48, y + h / 2];
      circle(ctx, ix, iy, 34, NIGHT);
      at(ctx, ix, iy, () => icon(ctx, power));
      const tx = wide ? x + w / 2 : x + 94;
      text(ctx, name, tx, wide ? y + 116 : y + 26, wide ? 19 : 18, INK, wide ? 'center' : 'left');
      ctx.font = "600 15px 'Figtree Variable', system-ui, sans-serif";
      const words = about.split(' ');
      let row = '';
      let ty = wide ? y + 146 : y + 50;
      for (const word of [...words, '']) {
        if (word === '' || ctx.measureText?.(`${row} ${word}`)?.width > (wide ? w - 30 : w - 110)) {
          ctx.fillText(row, tx, ty);
          ty += 19;
          row = word;
        } else row = row ? `${row} ${word}` : word;
      }
      if (max < 10) for (let k = 0; k < max; k++) circle(ctx, (wide ? x + w / 2 - ((max - 1) * 14) / 2 : x + 100) + k * 14, y + h - (wide ? 18 : 12), 4.5, k <= this.powers[power] ? ORANGE : '#d8c5a8');
    });
  }

  private hero(ctx: CanvasRenderingContext2D) {
    if (this.safe > 0 && Math.sin(this.time * 34) > 0.3) return;
    const step = this.moving ? Math.sin(this.time * 15) : 0;
    ellipse(ctx, this.x, this.y + 19, 19, 6, 'rgba(26,15,31,.45)');
    at(ctx, this.x, this.y - Math.abs(step) * 3, () => {
      for (const s of [-1, 1]) line(ctx, [[s * 6, 8], [s * 6 + step * s * 6, 19]], INK, 7);
      poly(ctx, [[-13, -12], [13, -12], [20, 12], [-20, 12]], TEAL, INK, 4);
      circle(ctx, 0, -20, 16, INK);
      circle(ctx, 0, -20, 12.5, '#f3c9a2');
      for (const x of [2, 9]) circle(ctx, x, -21, 2.2, INK);
      ctx.beginPath();
      ctx.arc(5, -17, 4, 0.2, Math.PI - 0.2);
      paint(ctx, null, INK, 2.2);
      poly(ctx, [[-20, -28], [20, -28], [9, -34], [-5, -58], [-10, -33]], '#7b46b0', INK, 4);
      line(ctx, [[-11, -32], [10, -32]], ORANGE, 5);
      circle(ctx, -19, 2, 9, INK);
      circle(ctx, -19, 2, 6.5, ORANGE);
    }, step * 0.05, this.look.x, 1);
  }
}

function foeArt(ctx: CanvasRenderingContext2D, { kind, x, y, hurt, phase }: Foe, time: number, hero: number) {
  const t = time * 5 + phase;
  const c = (color: string) => (hurt > 0.5 ? '#fff' : color);
  const { r } = FOES[kind];
  if (kind !== 'bat') ellipse(ctx, x, y + r * 0.95, r * 0.9, r * 0.28, 'rgba(26,15,31,.4)');
  at(ctx, x, y, () => {
    if (kind === 'pumpkin' || kind === 'king') {
      const hop = Math.abs(Math.sin(t));
      at(ctx, 0, -hop * 6, () => {
        for (const [dx, w] of [[-9, 11], [9, 11], [0, 12]] as const) ellipse(ctx, dx, 0, w, 16, c(ORANGE), INK, 3.5);
        line(ctx, [[0, -15], [3, -22]], '#4f8f3a', 6);
        for (const s of [-1, 1]) poly(ctx, [[s * 4, -2], [s * 13, -2], [s * 8, -9]], INK);
        poly(ctx, [[-11, 4], [-5, 7], [0, 4], [5, 7], [11, 4], [6, 12], [-6, 12]], INK);
        if (kind === 'king') poly(ctx, [[-13, -16], [-15, -30], [-6, -22], [0, -33], [6, -22], [15, -30], [13, -16]], '#ffd23e', INK, 3);
      }, Math.sin(t) * 0.08, kind === 'king' ? 2.4 : 1);
    } else if (kind === 'bat') {
      const f = Math.sin(t * 3) * 10;
      for (const s of [-1, 1]) poly(ctx, [[s * 5, -3], [s * 17, -14 - f], [s * 30, -4 - f], [s * 22, -1 - f * 0.4], [s * 16, 6], [s * 8, 6]], c('#8d5fc4'), INK, 3);
      circle(ctx, 0, 0, 11, INK);
      circle(ctx, 0, 0, 8.2, c('#8d5fc4'));
      for (const s of [-1, 1]) {
        poly(ctx, [[s * 2, -8], [s * 8, -16], [s * 9, -5]], c('#8d5fc4'), INK, 2.5);
        circle(ctx, s * 3.4, -1, 2.5, '#ffe45e');
      }
    } else {
      at(ctx, 0, 0, () => {
        for (const s of [-1, 1]) line(ctx, [[s * 6, 16], [s * 7 + Math.sin(t) * s * 4, 25]], INK, 9);
        line(ctx, [[8, -2], [27, -5 + Math.sin(t) * 3]], INK, 12);
        line(ctx, [[8, -2], [27, -5 + Math.sin(t) * 3]], c('#e6dcc2'), 7);
        ctx.beginPath();
        ctx.roundRect(-14, -28, 28, 47, 12);
        paint(ctx, c('#e6dcc2'), INK, 4);
        for (const [a, b] of [[-20, -17], [-6, -9], [2, 5], [12, 9]] as const) line(ctx, [[-12, a], [12, b]], '#a89b7c', 2.5);
        ctx.fillStyle = INK;
        ctx.fillRect(-9, -18, 20, 8);
        for (const dx of [-2, 6]) circle(ctx, dx, -14, 2.4, LIME);
      }, Math.sin(t) * 0.1);
    }
  }, 0, hero < x ? -1 : 1, 1);
}

function icon(ctx: CanvasRenderingContext2D, power: Power) {
  if (power === 'candy' || power === 'sour') for (const dx of power === 'candy' ? [-10, 10] : [0]) at(ctx, dx, dx * 0.6, () => {
    for (const k of [-1, 1]) poly(ctx, [[k * 7, 0], [k * 18, -8], [k * 18, 8]], power === 'candy' ? '#ff5f8f' : LIME, INK, 2.5);
    circle(ctx, 0, 0, 10, power === 'candy' ? '#ff5f8f' : LIME);
  }, -0.5);
  else if (power === 'speed') poly(ctx, [[6, -22], [-13, 4], [-1, 4], [-6, 22], [13, -5], [1, -5]], '#ffd23e');
  else if (power === 'broom') at(ctx, 0, 0, () => {
    line(ctx, [[-22, 0], [6, 0]], '#c98242', 6);
    poly(ctx, [[2, -6], [24, -12], [24, 12], [2, 6]], '#e8b04a');
  }, -0.8);
  else if (power === 'lantern') {
    ctx.beginPath();
    ctx.roundRect(-11, -10, 22, 27, 5);
    paint(ctx, '#ffd66e', PAPER, 3.5);
    ctx.beginPath();
    ctx.arc(0, -11, 8, Math.PI, 0);
    paint(ctx, null, PAPER, 3.5);
  } else if (power === 'boots') {
    ctx.beginPath();
    ctx.moveTo(-10, -18);
    ctx.lineTo(4, -18);
    ctx.lineTo(4, 2);
    ctx.quadraticCurveTo(20, 4, 20, 16);
    ctx.lineTo(-10, 16);
    ctx.closePath();
    paint(ctx, ORANGE, PAPER, 3);
  } else if (power === 'magnet') {
    ctx.beginPath();
    ctx.moveTo(-8, -14);
    ctx.quadraticCurveTo(-26, 18, 0, 19);
    ctx.quadraticCurveTo(26, 18, 8, -14);
    ctx.closePath();
    paint(ctx, '#c98242', PAPER, 3);
    line(ctx, [[-10, -12], [10, -12]], ORANGE, 5);
  } else {
    ctx.beginPath();
    ctx.moveTo(0, 19);
    ctx.bezierCurveTo(-32, -4, -16, -26, 0, -9);
    ctx.bezierCurveTo(16, -26, 32, -4, 0, 19);
    paint(ctx, '#ff5f5f', PAPER, 3);
  }
}

function tomb(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ellipse(ctx, x, y + 2, 28, 8, 'rgba(26,15,31,.35)');
  ctx.beginPath();
  ctx.roundRect(x - 19, y - 42, 38, 44, [19, 19, 2, 2]);
  paint(ctx, '#6d5a85', INK, 4);
  line(ctx, [[x, y - 31], [x, y - 12]], '#4b3a63', 5);
  line(ctx, [[x - 8, y - 24], [x + 8, y - 24]], '#4b3a63', 5);
}

function tree(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number) {
  ellipse(ctx, x, y + 2, 26, 8, 'rgba(26,15,31,.35)');
  const s = seed % 2 ? 1 : -1;
  for (const [points, w] of [[[[0, 0], [2, -48], [-3, -84]], 15], [[[1, -40], [s * 24, -64], [s * 28, -88]], 9], [[[0, -56], [-s * 21, -76], [-s * 34, -74]], 8]] as const) line(ctx, points.map(([px, py]) => [x + px, y + py] as const), INK, w);
}

