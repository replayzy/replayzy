import { at, BaseScene, circle, damp, glow, line, paint, roundRect, text } from '@/game-kit';
import type { PointerInput, View } from '@/game-kit';

const LANES = ['#ff3d8b', '#ffd23f', '#3de0c8', '#8d6bff'] as const;
const DEEP = '#0b0f2e';
const LEAD = 1.5;
const GOOD = 0.13;
const PERFECT = 0.055;
const SCALE = [1, 1.122, 1.335, 1.498, 1.782, 2, 2.245, 2.67] as const;

interface Note { at: number; lane: number; pitch: number; hit: boolean }

/** La melodía la tocas tú: cada nota acertada suena. Si fallas, el pulpo se queda sin luz. */
export class PulpoDjScene extends BaseScene {
  private notes: Note[] = [];
  private beatAt = LEAD;
  private beats = 0;
  private song = 0;
  private degree = 3;
  private energy = 1;
  private combo = 0;
  private bestCombo = 0;
  private perfects = 0;
  private flash = LANES.map(() => 0);
  private pulse = 0;
  private nextPulse = LEAD;

  private get gap() {
    return 60 / (96 + Math.min(this.beats, 260) * 0.24);
  }

  /** Escribe la canción sobre la marcha, compás a compás. */
  private compose() {
    while (this.beatAt < this.song + 3) {
      const { rng } = this;
      const level = Math.min(1, this.beats / 160);
      const lane = Math.floor(rng() * 4);
      this.degree = Math.max(0, Math.min(7, this.degree + Math.round((rng() - 0.5) * 4)));
      this.notes.push({ at: this.beatAt, lane, pitch: SCALE[this.degree]!, hit: false });
      if (rng() < (this.mode('sesion-loca') ? 0.55 : 0.12) + level * 0.4) this.notes.push({ at: this.beatAt + this.gap / 2, lane: (lane + 1 + Math.floor(rng() * 3)) % 4, pitch: SCALE[(this.degree + 2) % 8]!, hit: false });
      if (this.beats > 40 && this.beats % 8 === 0) this.notes.push({ at: this.beatAt, lane: (lane + 2) % 4, pitch: SCALE[(this.degree + 4) % 8]!, hit: false });
      this.beatAt += this.gap;
      this.beats += 1;
    }
  }

  private stage({ width, height, bottom }: View) {
    const w = Math.min(width * 0.94, 460);
    return { left: width / 2 - w / 2, lane: w / 4, hitY: height - bottom - 92 };
  }

  protected pointer({ type, x }: PointerInput) {
    if (type !== 'down') return;
    const { left, lane } = this.stage(this.api.view);
    this.press(Math.max(0, Math.min(3, Math.floor((x - left) / lane))));
  }

  protected action(action: string, down: boolean) {
    const lane = ['a', 'b', 'c', 'd'].indexOf(action);
    if (down && lane >= 0) this.press(lane);
  }

  private press(lane: number) {
    this.flash[lane] = 1;
    const note = this.notes.find((item) => !item.hit && item.lane === lane && Math.abs(item.at - this.song) < (this.mode('oido-fino') ? PERFECT * 1.25 : GOOD));
    const { left, lane: w, hitY } = this.stage(this.api.view);
    const x = left + (lane + 0.5) * w;
    if (!note) {
      this.combo = 0;
      this.energy -= 0.05;
      this.api.play('hit', 1.6);
      return;
    }
    note.hit = true;
    const perfect = Math.abs(note.at - this.song) < PERFECT;
    this.combo += 1;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    if (perfect) this.perfects += 1;
    this.score += (perfect ? 20 : 10) * (this.mode('oido-fino') ? 2 : 1) * Math.min(4, 1 + Math.floor(this.combo / 12));
    this.energy = Math.min(1, this.energy + (perfect ? 0.03 : 0.018));
    this.api.play('catch', note.pitch * 1.2);
    this.popups.add(x, hitY - 54, perfect ? '¡Perfecto!' : 'Bien', LANES[lane]!, perfect ? 25 : 20);
    this.particles.burst(x, hitY, { count: perfect ? 16 : 8, color: [LANES[lane]!, '#fff'], speed: 230, size: 5 });
    if (this.combo % 24 === 0) this.api.play('lap');
  }

  protected step(dt: number) {
    this.song += dt;
    this.compose();
    if (this.song >= this.nextPulse) {
      this.pulse = 1;
      this.nextPulse += this.gap;
      this.api.play('bounce', 0.38);
    }
    for (const note of this.notes) {
      if (note.hit || note.at > this.song - GOOD) continue;
      note.hit = true;
      this.combo = 0;
      this.energy -= 0.11;
    }
    this.notes = this.notes.filter((note) => !(note.hit && note.at < this.song + GOOD));
    if (this.energy <= 0) {
      this.end('Se fue la luz', {
        score: this.score, detail: this.beats < 40 ? 'Toca cada carril cuando la burbuja llegue a su aro.' : undefined,
        stats: [{ label: 'Mejor racha', value: String(this.bestCombo) }, { label: 'Perfectas', value: String(this.perfects) }],
      });
    }
  }

  override update(dt: number) {
    super.update(dt);
    this.pulse = damp(this.pulse, 0, 6, dt);
    this.flash = this.flash.map((v) => damp(v, 0, 8, dt));
  }

  override hud() {
    return [...this.scoreHud(), { label: 'Racha', value: `${this.combo} ×${Math.min(4, 1 + Math.floor(this.combo / 12))}`, hot: this.combo >= 12 }];
  }

  protected draw(ctx: CanvasRenderingContext2D, view: View) {
    const { width, height, top } = view;
    ctx.fillStyle = DEEP;
    ctx.fillRect(0, 0, width, height);
    // Focos que barren el agua
    for (let i = 0; i < 4; i++) {
      const x = width * (0.14 + i * 0.24);
      const swing = Math.sin(this.time * 0.9 + i * 1.7) * 230;
      ctx.globalAlpha = 0.08 + this.pulse * 0.08;
      ctx.fillStyle = LANES[i]!;
      ctx.beginPath();
      ctx.moveTo(x - 8, 0);
      ctx.lineTo(x + 8, 0);
      ctx.lineTo(x + swing + 130, height);
      ctx.lineTo(x + swing - 130, height);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 26; i++) {
      const y = height - ((this.time * (24 + (i % 5) * 9) + i * 97) % (height + 60));
      ctx.strokeStyle = 'rgba(160,190,255,.3)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(((i * 89) % 101) / 101 * width + Math.sin(this.time + i) * 8, y, 3 + (i % 4) * 3, 0, 7);
      ctx.stroke();
    }
    const { left, lane, hitY } = this.stage(view);
    const horizon = top + 128;
    this.octopus(ctx, width / 2, top + 62, left, lane, horizon);
    // Tentáculos: cada carril es uno
    for (let i = 0; i < 4; i++) {
      const x = left + (i + 0.5) * lane;
      ctx.globalAlpha = 0.16 + this.flash[i]! * 0.3;
      roundRect(ctx, x - lane * 0.42, horizon, lane * 0.84, height - horizon + 30, 26, LANES[i]!);
      ctx.globalAlpha = 1;
      for (let y = horizon + ((this.song * 60) % 40); y < height; y += 40) circle(ctx, x, y, 3, 'rgba(255,255,255,.18)');
      glow(ctx, x, hitY, lane * (0.62 + this.flash[i]! * 0.4), LANES[i]!, 0.35 + this.pulse * 0.3);
      ctx.beginPath();
      ctx.arc(x, hitY, lane * 0.33 + this.flash[i]! * 6, 0, 7);
      paint(ctx, DEEP, LANES[i]!, 6);
    }
    for (const note of this.notes) {
      if (note.hit) continue;
      const t = 1 - (note.at - this.song) / LEAD;
      if (t < 0) continue;
      const x = left + (note.lane + 0.5) * lane;
      const y = horizon + (hitY - horizon) * t;
      circle(ctx, x, y, lane * 0.29, '#fff');
      circle(ctx, x, y, lane * 0.24, LANES[note.lane]!);
      // Forma distinta por carril: no hace falta ver el color
      at(ctx, x, y, () => {
        ctx.beginPath();
        if (note.lane === 0) ctx.arc(0, 0, 9, 0, 7);
        else if (note.lane === 1) ctx.rect(-8, -8, 16, 16);
        else if (note.lane === 2) for (const k of [0, 1, 2]) ctx.lineTo(Math.sin(k * 2.094) * 12, -Math.cos(k * 2.094) * 12);
        else for (const k of [0, 1, 2, 3]) ctx.lineTo(Math.sin(k * 1.571) * 13, -Math.cos(k * 1.571) * 13);
        ctx.closePath();
        paint(ctx, DEEP);
      });
    }
    // Energía
    roundRect(ctx, left, height - 26, lane * 4, 12, 6, 'rgba(255,255,255,.18)');
    roundRect(ctx, left, height - 26, Math.max(12, lane * 4 * this.energy), 12, 6, this.energy < 0.3 ? LANES[0] : LANES[2]);
    this.particles.render(ctx);
    this.popups.render(ctx);
  }

  private octopus(ctx: CanvasRenderingContext2D, x: number, y: number, left: number, lane: number, horizon: number) {
    const bob = this.pulse * 9;
    for (let i = 0; i < 4; i++) {
      const goal = left + (i + 0.5) * lane;
      ctx.beginPath();
      ctx.moveTo(x + (i - 1.5) * 16, y + 24);
      ctx.bezierCurveTo(x + (i - 1.5) * 60, y + 80, goal, y + 30, goal, horizon + 8);
      ctx.lineCap = 'round';
      paint(ctx, null, '#ff7a5c', 17);
    }
    at(ctx, x, y + bob, () => {
      ctx.beginPath();
      ctx.moveTo(-46, 32);
      ctx.bezierCurveTo(-76, -58, 76, -58, 46, 32);
      ctx.closePath();
      paint(ctx, '#ff7a5c', '#ffb199', 3);
      // Gafas de sol y cascos
      ctx.beginPath();
      ctx.arc(0, -10, 53, Math.PI * 1.08, Math.PI * 1.92);
      paint(ctx, null, '#e8ecff', 8);
      for (const s of [-1, 1]) roundRect(ctx, s * 52 - 10, -18, 20, 34, 8, LANES[3]);
      roundRect(ctx, -36, -10, 32, 20, 7, DEEP);
      roundRect(ctx, 4, -10, 32, 20, 7, DEEP);
      line(ctx, [[-6, -4], [6, -4]], DEEP, 5);
      line(ctx, [[-28, -5], [-20, 3]], LANES[2], 3);
      ctx.beginPath();
      ctx.arc(0, 16, 10, 0.2, Math.PI - 0.2);
      paint(ctx, null, DEEP, 4);
    }, Math.sin(this.song * 3) * 0.07);
    if (this.combo >= 24) text(ctx, '♪', x + 86, y - 10 + bob, 34, LANES[1]);
  }
}
