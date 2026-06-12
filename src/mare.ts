// Das Meer: ein Canvas für Himmel, Sonne, Glitzerpfad und Mauersegler.
// ~24 fps reichen, Pause offscreen, reduced-motion → statisches Standbild.
// Deterministischer Seed (Mulberry32), damit das Meer bei jedem Resize dasselbe bleibt.

import { prefersReducedMotion } from './utils';

interface Sparkle { x: number; y: number; w: number; a: number; phase: number; speed: number; }
interface Bird { x: number; y: number; vx: number; wob: number; phase: number; size: number; }

const SKY_TOP = '#f9eecf';
const SKY_MID = '#f7dcab';
const SKY_LOW = '#efb87c';
const SEA_TOP = '#e8b070';
const SEA_MID = '#9c9c74';
const SEA_DEEP = '#33707f';
const INK = '#33261c';

export class Mare {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private sparkles: Sparkle[] = [];
  private birds: Bird[] = [];
  private running = false;
  private visible = true;
  private raf = 0;
  private t = 0;
  private last = 0;
  private acc = 0;
  private reduced = prefersReducedMotion();

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.resize();
    let rt = 0;
    window.addEventListener('resize', () => {
      window.clearTimeout(rt);
      rt = window.setTimeout(() => { this.resize(); if (this.reduced) this.draw(); }, 150);
    });
    const io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; this.toggle(); });
    io.observe(canvas);
    document.addEventListener('visibilitychange', () => this.toggle());
    if (this.reduced) this.draw();
    else this.toggle();
  }

  private get horizon() { return this.canvas.height * 0.76; }
  private get sunX() { return this.canvas.width * 0.64; }
  private get sunY() { return this.canvas.height * 0.62; }

  private resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.seed();
  }

  private seed() {
    let s = 0x1f1e33;
    const rnd = () => {
      s |= 0; s = (s + 0x6d2b79f5) | 0;
      let x = Math.imul(s ^ (s >>> 15), 1 | s);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
    const w = this.canvas.width;
    const h = this.canvas.height;
    const hor = this.horizon;
    const seaH = h - hor;

    // Glitzer: dichter Lichtpfad unter der Sonne, dazu verstreute Funken
    this.sparkles = [];
    const count = Math.round(w / 6);
    for (let i = 0; i < count; i++) {
      const inPath = rnd() < 0.62;
      const depth = rnd(); // 0 = Horizont, 1 = Unterkante
      const spread = inPath
        ? (rnd() - 0.5) * (0.05 + depth * 0.22) * w
        : (rnd() - 0.5) * 0.95 * w;
      this.sparkles.push({
        x: this.sunX + spread * (inPath ? 1 : 2),
        y: hor + depth * seaH,
        w: (1.5 + rnd() * 5) * (0.5 + depth),
        a: (inPath ? 0.5 : 0.18) * (0.4 + rnd() * 0.6),
        phase: rnd() * Math.PI * 2,
        speed: 0.6 + rnd() * 2.2,
      });
    }

    // Mauersegler: wenige, gleiten langsam durch den oberen Himmel
    this.birds = [];
    const nBirds = w > 900 ? 4 : 3;
    for (let i = 0; i < nBirds; i++) {
      this.birds.push({
        x: rnd() * w,
        y: h * (0.08 + rnd() * 0.3),
        vx: (8 + rnd() * 14) * (rnd() < 0.5 ? 1 : -1),
        wob: 4 + rnd() * 10,
        phase: rnd() * Math.PI * 2,
        size: 4 + rnd() * 3.5,
      });
    }
  }

  private toggle() {
    const should = this.visible && !document.hidden && !this.reduced;
    if (should && !this.running) {
      this.running = true;
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.loop);
    } else if (!should && this.running) {
      this.running = false;
      cancelAnimationFrame(this.raf);
    }
  }

  private loop = (now: number) => {
    if (!this.running) return;
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    this.acc += dt;
    if (this.acc >= 1 / 24) {
      this.t += this.acc;
      this.moveBirds(this.acc);
      this.acc = 0;
      this.draw();
    }
    this.raf = requestAnimationFrame(this.loop);
  };

  private moveBirds(dt: number) {
    const w = this.canvas.width;
    for (const b of this.birds) {
      b.x += b.vx * dt * (w / 800);
      if (b.x < -40) b.x = w + 40;
      if (b.x > w + 40) b.x = -40;
    }
  }

  private draw() {
    const c = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const hor = this.horizon;
    c.clearRect(0, 0, w, h);

    // Himmel
    const sky = c.createLinearGradient(0, 0, 0, hor);
    sky.addColorStop(0, SKY_TOP);
    sky.addColorStop(0.55, SKY_MID);
    sky.addColorStop(1, SKY_LOW);
    c.fillStyle = sky;
    c.fillRect(0, 0, w, hor);

    // Sonne: weicher Halo + Scheibe, tief über dem Horizont
    const sx = this.sunX;
    const sy = this.sunY;
    const r = Math.max(26, w * 0.034);
    const pulse = this.reduced ? 1 : 0.96 + 0.04 * Math.sin(this.t * 0.5);
    const halo = c.createRadialGradient(sx, sy, r * 0.4, sx, sy, r * 7);
    halo.addColorStop(0, 'rgba(255, 230, 180, 0.85)');
    halo.addColorStop(0.35, 'rgba(248, 200, 120, 0.32)');
    halo.addColorStop(1, 'rgba(248, 200, 120, 0)');
    c.fillStyle = halo;
    c.fillRect(0, 0, w, hor);
    c.beginPath();
    c.arc(sx, sy, r * pulse, 0, Math.PI * 2);
    c.fillStyle = '#fff3d8';
    c.fill();

    // Meer
    const sea = c.createLinearGradient(0, hor, 0, h);
    sea.addColorStop(0, SEA_TOP);
    sea.addColorStop(0.35, SEA_MID);
    sea.addColorStop(1, SEA_DEEP);
    c.fillStyle = sea;
    c.fillRect(0, hor, w, h - hor);

    // Horizontlinie: heller Saum
    c.fillStyle = 'rgba(255, 238, 200, 0.55)';
    c.fillRect(0, hor - 1, w, 2);

    // Glitzerpfad
    c.fillStyle = '#fff0cf';
    for (const s of this.sparkles) {
      const tw = this.reduced ? 0.8 : 0.45 + 0.55 * Math.sin(this.t * s.speed + s.phase);
      c.globalAlpha = Math.max(0, s.a * tw);
      c.fillRect(s.x - s.w / 2, s.y, s.w, Math.max(1, s.w * 0.18));
    }
    c.globalAlpha = 1;

    // Mauersegler: zwei Bögen, je nach Flugrichtung gespiegelt
    c.strokeStyle = INK;
    c.lineWidth = Math.max(1.1, w / 1300);
    c.lineCap = 'round';
    for (const b of this.birds) {
      const y = b.y + (this.reduced ? 0 : Math.sin(this.t * 0.7 + b.phase) * b.wob);
      const flap = this.reduced ? 0.5 : 0.3 + 0.7 * Math.abs(Math.sin(this.t * 2.2 + b.phase));
      const s = b.size * (w / 1000);
      c.globalAlpha = 0.6;
      c.beginPath();
      c.moveTo(b.x - s, y);
      c.quadraticCurveTo(b.x - s * 0.4, y - s * flap, b.x, y);
      c.quadraticCurveTo(b.x + s * 0.4, y - s * flap, b.x + s, y);
      c.stroke();
    }
    c.globalAlpha = 1;
  }
}
