// winter.ts — the New Year 2027 scene behind every screen. No libraries.
//
// Depth comes from separate planes: mountains, a far ridge, a hill with a lit
// kirana shop, near pines and a shaded snowbank. Each is painted once to its own
// canvas, then only moved by the GPU, further planes less. Snow is a cloud of
// points with real depth, projected through the same camera.
//
// On touch screens there is no camera. On weak phones, or with reduced motion,
// the scene is painted once and left still.

type Ctx = CanvasRenderingContext2D;
type Rand = () => number;

const seeded = (a: number): Rand => () => {
  a = (a + 0x6d2b79f5) >>> 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

// --- painting --------------------------------------------------------------

/** One snow-laden pine. `base` is where it meets the snow. */
function pine(c: Ctx, x: number, base: number, h: number, rand: Rand, dark: string, mid: string, snow: string): void {
  const tiers = Math.round(clamp(h / 26, 5, 10));
  const half = h * (0.21 + rand() * 0.05);
  c.fillStyle = '#1a1826';
  c.fillRect(x - h * 0.018, base - h * 0.12, h * 0.036, h * 0.13);
  for (let t = 0; t < tiers; t++) {
    const k = t / (tiers - 1);               // 0 is the bottom tier
    const top = base - h * (0.3 + 0.7 * k);
    const bottom = base - h * (0.07 + 0.74 * k);
    const w = half * (1 - k * 0.8);
    const teeth = 7;
    const tips: [number, number][] = [];
    for (let i = 0; i <= teeth; i++) {
      const u = i / teeth;
      const droop = Math.abs(u - 0.5) * 2;
      tips.push([x - w + 2 * w * u, bottom + h * 0.022 * droop + (i % 2 ? -h * 0.03 : 0) + (rand() - 0.5) * h * 0.012]);
    }
    const body = new Path2D();
    body.moveTo(x, top);
    body.quadraticCurveTo(x - w * 0.32, (top + bottom) / 2, tips[0][0], tips[0][1]);
    for (const [px, py] of tips) body.lineTo(px, py);
    body.quadraticCurveTo(x + w * 0.32, (top + bottom) / 2, x, top);
    const g = c.createLinearGradient(x - w, 0, x + w, 0);
    g.addColorStop(0, mid);
    g.addColorStop(0.55, dark);
    g.addColorStop(1, dark);
    c.fillStyle = g;
    c.fill(body);

    // Snow lies on the upper face of each bough and thins towards the tips.
    c.save();
    c.clip(body);
    c.fillStyle = snow;
    c.beginPath();
    c.moveTo(x, top - 1);
    c.quadraticCurveTo(x - w * 0.32, (top + bottom) / 2 - 1, tips[0][0], tips[0][1] - 1);
    const depth = (bottom - top) * 0.36;
    for (let i = 1; i < 8; i++) {
      const u = i / 8;
      const px = x - w + 2 * w * u;
      const edge = bottom - (bottom - top) * (1 - Math.abs(u - 0.5) * 2);
      c.lineTo(px, edge + depth * (0.35 + rand() * 0.9));
    }
    c.lineTo(tips[teeth][0], tips[teeth][1] - 1);
    c.quadraticCurveTo(x + w * 0.32, (top + bottom) / 2 - 1, x, top - 1);
    c.fill();
    c.restore();
  }
}

type Ground = (x: number) => number;
const hill = (y: number, amp: number, wave: number, shift: number): Ground => (x) =>
  y + Math.sin(x / wave + shift) * amp + Math.sin(x / (wave * 0.41) + shift * 2.3) * amp * 0.35;

function fillGround(c: Ctx, w: number, h: number, at: Ground, top: string, low: string): void {
  let highest = h;
  c.beginPath();
  c.moveTo(0, h);
  for (let x = 0; x <= w + 8; x += 8) { const y = at(x); highest = Math.min(highest, y); c.lineTo(x, y); }
  c.lineTo(w, h);
  const g = c.createLinearGradient(0, highest, 0, h);
  g.addColorStop(0, top);
  g.addColorStop(1, low);
  c.fillStyle = g;
  c.fill();
}

function glow(c: Ctx, x: number, y: number, r: number, rgb: string, a: number): void {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(0.35, `rgba(${rgb},${a * 0.38})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

function mountains(c: Ctx, w: number, rand: Rand, y: number, size: number): void {
  const step = size * 1.05;
  for (let i = -1; i * step < w + step; i++) {
    const px = i * step + (rand() - 0.5) * step * 0.5;
    const top = y - size * (0.62 + rand() * 0.6);
    const half = size * (0.95 + rand() * 0.35);
    const base = y + size * 0.35;
    // The ridge line that splits the lit face from the shaded one.
    const spine: [number, number][] = [[px, top]];
    for (let k = 1; k <= 6; k++) spine.push([px + (rand() - 0.42) * half * 0.26 * (k / 3), top + ((base - top) * k) / 6]);
    const face = (side: -1 | 1, colour: string) => {
      c.fillStyle = colour;
      c.beginPath();
      c.moveTo(px, top);
      for (let k = 1; k <= 6; k++) {
        c.lineTo(px + side * half * (k / 6) + (rand() - 0.5) * half * 0.07, top + ((base - top) * k) / 6);
      }
      for (let k = 6; k >= 0; k--) c.lineTo(spine[k][0], spine[k][1]);
      c.fill();
    };
    face(-1, '#6c90c8');
    face(1, '#3c5e98');
    // Bare rock showing through, which gives the faces their slope.
    for (let n = 0; n < 9; n++) {
      const k = 0.25 + rand() * 0.7;
      const side = rand() < 0.5 ? -1 : 1;
      const rx = px + side * half * k * (0.15 + rand() * 0.65);
      const ry = top + (base - top) * k;
      c.fillStyle = side < 0 ? 'rgba(62,92,146,.5)' : 'rgba(31,54,99,.55)';
      c.beginPath();
      c.moveTo(rx, ry - size * 0.13);
      c.lineTo(rx + side * size * 0.07, ry + size * 0.05);
      c.lineTo(rx - side * size * 0.015, ry + size * 0.01);
      c.fill();
    }
  }
}

/** The neighbourhood shop, still open. Everything warm in the scene starts here. */
function shop(c: Ctx, x: number, y: number, s: number): void {
  glow(c, x, y - s * 0.4, s * 2.3, '255,184,77', 0.55);
  // Light spilling over the snow in front.
  c.save();
  c.translate(x, y + s * 0.05);
  c.scale(1, 0.24);
  glow(c, 0, 0, s * 1.7, '255,190,90', 0.85);
  c.restore();

  const w = s * 1.25, h = s * 0.78;
  const l = x - w / 2, t = y - h;
  c.fillStyle = '#5a2b24';
  c.fillRect(l, t, w, h);
  c.fillStyle = '#3d1c1d';
  for (let i = 1; i < 9; i++) c.fillRect(l + (w * i) / 9, t, s * 0.008, h);
  // side wall, so the shop is a box
  c.fillStyle = '#33181d';
  c.beginPath();
  c.moveTo(l + w, t); c.lineTo(l + w + s * 0.24, t - s * 0.03); c.lineTo(l + w + s * 0.24, y - s * 0.07); c.lineTo(l + w, y);
  c.fill();

  // the open counter, with shelves of packets
  const wl = l + w * 0.09, wt = t + h * 0.3, ww = w * 0.82, wh = h * 0.42;
  const g = c.createLinearGradient(0, wt, 0, wt + wh);
  g.addColorStop(0, '#fff0b8');
  g.addColorStop(1, '#ffa62e');
  c.fillStyle = g;
  c.fillRect(wl, wt, ww, wh);
  const packs = ['#d92f1c', '#15803f', '#5b2bd9', '#e0741b', '#0f6f8f'];
  for (let r = 0; r < 2; r++) {
    const sy = wt + wh * (0.47 + r * 0.42);
    c.fillStyle = '#7a4222';
    c.fillRect(wl, sy, ww, s * 0.018);
    for (let i = 0; i < 13; i++) {
      const ph = wh * (0.2 + ((i * 7 + r * 5) % 4) * 0.04);
      c.fillStyle = packs[(i * 3 + r * 2) % 5];
      c.fillRect(wl + ww * (0.03 + i * 0.073), sy - ph, ww * 0.05, ph);
    }
  }
  c.fillStyle = '#2a1217';
  c.fillRect(l - s * 0.03, wt + wh, w + s * 0.06, s * 0.05);

  // striped awning
  const at = t + h * 0.12, ah = h * 0.24, n = 10, aw = w * 1.08, al = x - aw / 2;
  for (let i = 0; i < n; i++) {
    c.fillStyle = i % 2 ? '#fff3dc' : '#d92f1c';
    const a = al + (aw * i) / n, b = al + (aw * (i + 1)) / n;
    c.beginPath();
    c.moveTo(x + (a - x) * 0.92, at); c.lineTo(x + (b - x) * 0.92, at); c.lineTo(b, at + ah);
    c.arc((a + b) / 2, at + ah, (b - a) / 2, 0, Math.PI);
    c.fill();
  }

  // thick snow on the roof
  c.fillStyle = '#dcebff';
  c.beginPath();
  c.moveTo(l - s * 0.1, t + s * 0.09);
  c.quadraticCurveTo(l - s * 0.12, t - s * 0.16, x - w * 0.2, t - s * 0.19);
  c.quadraticCurveTo(x + w * 0.35, t - s * 0.25, l + w + s * 0.3, t - s * 0.1);
  c.quadraticCurveTo(l + w + s * 0.34, t + s * 0.04, l + w + s * 0.24, t + s * 0.03);
  for (let i = 0; i <= 6; i++) c.quadraticCurveTo(l + w - (w * (i - 0.5)) / 6, t + s * (i % 2 ? 0.13 : 0.06), l + w - (w * i) / 6, t + s * 0.07);
  c.fill();
  c.fillStyle = 'rgba(74,110,170,.4)';
  c.fillRect(l, t + s * 0.075, w, s * 0.02);
}

/** A sagging string of bulbs. */
function bulbs(c: Ctx, x0: number, y0: number, x1: number, y1: number, sag: number, n: number, r: number): void {
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + sag * 2;
  c.strokeStyle = 'rgba(10,18,44,.8)';
  c.lineWidth = Math.max(1, r * 0.4);
  c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x1, y1); c.stroke();
  for (let i = 1; i < n; i++) {
    const t = i / n, u = 1 - t;
    const x = u * u * x0 + 2 * u * t * mx + t * t * x1;
    const y = u * u * y0 + 2 * u * t * my + t * t * y1 + r;
    glow(c, x, y, r * 6.5, '255,190,84', 0.6);
    c.fillStyle = '#fff1c4';
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
}

interface Plane { depth: number; blur?: number; paint: (c: Ctx, w: number, h: number, wide: boolean) => void }

const PLANES: Plane[] = [
  { depth: 6, paint: (c, w, h, wide) => {
    const rand = seeded(27);
    for (let i = 0; i < w / 9; i++) {
      c.fillStyle = `rgba(255,255,255,${0.15 + rand() * 0.6})`;
      const r = rand() * 1.1 + 0.3;
      c.fillRect(rand() * w, rand() * h * 0.5, r, r);
    }
    const mx = w * (wide ? 0.9 : 0.85), my = h * (wide ? 0.13 : 0.075), r = clamp(h * 0.032, 17, 34);
    glow(c, mx, my, r * 7, '190,214,255', 0.5);
    c.fillStyle = '#f4f8ff';
    c.beginPath(); c.arc(mx, my, r, 0, 7); c.fill();
    c.fillStyle = 'rgba(160,188,232,.45)';
    for (const [a, b, k] of [[-0.3, -0.2, 0.22], [0.25, 0.3, 0.28], [0.3, -0.4, 0.13]]) { c.beginPath(); c.arc(mx + a * r, my + b * r, k * r, 0, 7); c.fill(); }
  } },
  { depth: 14, paint: (c, w, h, wide) => mountains(c, w, seeded(11), h * 0.7, h * (wide ? 0.27 : 0.17)) },
  { depth: 24, paint: (c, w, h) => {
    const rand = seeded(5);
    const at = hill(h * 0.725, h * 0.018, w / 5 + 60, 1);
    for (let x = 0; x < w; x += 9 + rand() * 12) pine(c, x, at(x) + 4, h * (0.035 + rand() * 0.04), rand, '#2c4a80', '#385b96', 'rgba(190,212,245,.55)');
    fillGround(c, w, h, at, '#7fa2d6', '#4a70ad');
  } },
  { depth: 40, paint: (c, w, h, wide) => {
    const rand = seeded(19);
    const at = hill(h * 0.795, h * 0.022, w / 4 + 80, 2.6);
    const s = h * (wide ? 0.15 : 0.1);
    const sx = w * (wide ? 0.545 : 0.6);
    for (let x = 0; x < w; x += 26 + rand() * 46) {
      const edge = Math.abs(x / w - 0.5) * 2;
      if (Math.abs(x - sx) < s * 1.5) continue;
      pine(c, x, at(x) + 6, h * (0.07 + edge * 0.1 + rand() * 0.04), rand, '#1a3360', '#28497f', 'rgba(208,226,252,.8)');
    }
    fillGround(c, w, h, at, '#a3c0ea', '#4d73b0');
    const y = at(sx) + s * 0.16;
    const pole = (px: number) => { c.fillStyle = '#1d1a3f'; c.fillRect(px - 1.5, at(px) - s * 1.15, 3, s * 1.2); return at(px) - s * 1.12; };
    const a = sx - s * 2.1, b = sx + s * 2.2;
    const ya = pole(a), yb = pole(b);
    shop(c, sx, y, s);
    bulbs(c, a, ya, sx - s * 0.6, y - s * 0.95, s * 0.16, 9, s * 0.024);
    bulbs(c, sx + s * 0.8, y - s * 0.9, b, yb, s * 0.16, 9, s * 0.024);
  } },
  { depth: 66, paint: (c, w, h, wide) => {
    const rand = seeded(42);
    const at = hill(h * 0.885, h * 0.02, w / 3 + 90, 0.4);
    const span = wide ? 0.2 : 0.17;
    const trees: [number, number][] = [];
    for (let i = 0; i < (wide ? 5 : 3); i++) {
      const u = i / (wide ? 5 : 3);
      const size = h * ((wide ? 0.44 : 0.25) * (1 - u * 0.62) + rand() * 0.03);
      trees.push([w * (0.045 + u * span), size], [w * (0.965 - u * span * 0.8), size * 0.93]);
    }
    trees.sort((p, q) => p[1] - q[1]);
    for (const [x, size] of trees) pine(c, x, at(x) + size * 0.05, size, rand, '#0c1f42', '#1b3a69', 'rgba(222,235,255,.92)');
    fillGround(c, w, h, at, '#6f94cd', '#22437d');
  } },
  { depth: 110, blur: 3, paint: (c, w, h, wide) => {
    const rand = seeded(8);
    if (wide) {
      pine(c, -w * 0.012, h * 1.08, h * 0.86, rand, '#06122c', '#0d2145', 'rgba(150,180,226,.6)');
      pine(c, w * 1.02, h * 1.1, h * 0.76, rand, '#06122c', '#0d2145', 'rgba(150,180,226,.6)');
    }
    fillGround(c, w, h, hill(h * 0.95, h * 0.014, w / 2 + 70, 3.7), '#28497f', '#122a57');
  } },
];

// --- snow ------------------------------------------------------------------

function dot(size: number, soft: number): HTMLCanvasElement {
  const el = document.createElement('canvas');
  el.width = el.height = size;
  const c = el.getContext('2d')!;
  const g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, '#fff');
  g.addColorStop(soft, 'rgba(255,255,255,.85)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, size, size);
  return el;
}

function crystal(size: number): HTMLCanvasElement {
  const el = document.createElement('canvas');
  el.width = el.height = size;
  const c = el.getContext('2d')!;
  c.translate(size / 2, size / 2);
  c.strokeStyle = 'rgba(240,247,255,.95)';
  c.lineCap = 'round';
  c.lineWidth = size * 0.035;
  const r = size * 0.44;
  for (let i = 0; i < 6; i++) {
    c.rotate(Math.PI / 3);
    c.beginPath();
    c.moveTo(0, 0); c.lineTo(0, -r);
    for (const [at, len] of [[0.45, 0.24], [0.7, 0.18]]) {
      c.moveTo(0, -r * at); c.lineTo(-r * len, -r * (at + len * 0.8));
      c.moveTo(0, -r * at); c.lineTo(r * len, -r * (at + len * 0.8));
    }
    c.stroke();
  }
  return el;
}

interface Flake { x: number; y: number; z: number; fall: number; sway: number; phase: number; crystal: boolean }
interface Mote { x: number; y: number; phase: number; size: number; pace: number }
interface Spark { x: number; y: number; vx: number; vy: number; life: number; hue: number }

// --- the scene -------------------------------------------------------------

export function startWinter(): void {
  const root = document.createElement('div');
  root.id = 'winter';
  root.setAttribute('aria-hidden', 'true');
  const planes = PLANES.map((p, i) => {
    const el = document.createElement('canvas');
    el.className = 'plane';
    root.append(el);
    // Mist lies between the planes, which is what makes them read as distance.
    if (i === 1 || i === 2 || i === 3) {
      const fog = document.createElement('i');
      fog.className = `fog fog-${i}`;
      root.append(fog);
    }
    return { ...p, el };
  });
  const air = document.createElement('canvas');
  air.className = 'plane air';
  root.append(air);
  document.body.prepend(root);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = matchMedia('(hover: hover) and (pointer: fine)');
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const weak = !mouse.matches && ((nav.deviceMemory ?? 8) <= 3 || nav.hardwareConcurrency <= 4 || !!nav.connection?.saveData);

  const app = document.querySelector('#app')!;
  const c = air.getContext('2d')!;
  const rand = seeded(2027);
  const small = dot(16, 0.45), soft = dot(48, 0.12), star = crystal(72);
  const gold = document.createElement('canvas');
  gold.width = gold.height = 48;
  glow(gold.getContext('2d')!, 24, 24, 24, '255,205,105', 1);

  let w = 0, h = 0, dpr = 1;
  let flakes: Flake[] = [];
  let motes: Mote[] = [];
  let sparks: Spark[] = [];
  let tx = 0, ty = 0, cx = 0, cy = 0;
  let frame = 0, last = 0, nextShow = 2600;
  let slow = 0, seen = 0, thin = 1;

  /** Home and the MRP front page show the whole scene; a question is the focus elsewhere. */
  const open = () => /\b(home-screen|start)\b/.test(app.className);
  const covered = () => !open() && innerWidth < 600;

  function populate(): void {
    const n = Math.round(clamp((w * h) / 7600, 45, 190) * (mouse.matches ? 1 : 0.7));
    flakes = Array.from({ length: n }, (_, i) => ({
      x: rand(), y: rand(), z: 0.15 + Math.pow(rand(), 1.7) * 0.85,
      fall: 0.75 + rand() * 0.5, sway: 0.4 + rand(), phase: rand() * 7, crystal: i % 17 === 0,
    }));
    motes = Array.from({ length: w > 900 ? 26 : 12 }, () => ({
      x: rand(), y: 0.4 + rand() * 0.55, phase: rand() * 7, size: 5 + rand() * 13, pace: 0.4 + rand() * 0.8,
    }));
  }

  function paint(): void {
    w = innerWidth;
    h = Math.max(innerHeight, 480);
    dpr = Math.min(devicePixelRatio || 1, w < 600 ? 1.75 : 1.5);
    const wide = w >= 900;
    for (const p of planes) {
      // Spare width on both sides, so the camera never finds an edge.
      const pad = p.depth + 8;
      const pw = w + pad * 2, ph = h + pad;
      p.el.width = Math.round(pw * dpr);
      p.el.height = Math.round(ph * dpr);
      p.el.style.cssText = `width:${pw}px;height:${ph}px;left:${-pad}px;top:${-pad / 2}px`;
      const k = p.el.getContext('2d')!;
      k.scale(dpr, dpr);
      if (p.blur) k.filter = `blur(${p.blur * dpr}px)`;
      p.paint(k, pw, ph, wide);
    }
    air.width = Math.round(w * dpr);
    air.height = Math.round(h * dpr);
    air.style.cssText = `width:${w}px;height:${h}px`;
    populate();
    place();
    draw(0, 0);
  }

  function place(): void {
    for (const p of planes) p.el.style.transform = `translate3d(${(-cx * p.depth).toFixed(2)}px,${(-cy * p.depth * 0.35).toFixed(2)}px,0)`;
    document.documentElement.style.setProperty('--mx', cx.toFixed(3));
    document.documentElement.style.setProperty('--my', cy.toFixed(3));
  }

  function firework(): void {
    const x = w * (0.12 + rand() * 0.76), y = h * (0.08 + rand() * 0.16);
    const count = w > 900 ? 46 : 26, speed = clamp(h * 0.1, 55, 105), hue = rand() < 0.7 ? 44 : 14;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2, v = speed * (i % 2 ? 1 : 0.62) * (0.92 + rand() * 0.16);
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, hue });
    }
  }

  function draw(now: number, dt: number): void {
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    const t = now / 1000;
    const calm = open() ? 1 : 0.55;

    for (const m of motes) {
      const a = 0.25 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(t * m.pace + m.phase), 2);
      c.globalAlpha = a * calm;
      const x = m.x * w - cx * 50 + Math.sin(t * 0.3 + m.phase) * 14, y = m.y * h - cy * 16 + Math.cos(t * 0.24 + m.phase) * 10;
      c.drawImage(gold, x - m.size, y - m.size, m.size * 2, m.size * 2);
      // Now and then one catches the light.
      if (a > 0.77) {
        const r = m.size * 1.1;
        c.fillStyle = '#fff4cf';
        c.fillRect(x - r, y - 0.5, r * 2, 1);
        c.fillRect(x - 0.5, y - r, 1, r * 2);
      }
    }

    c.lineWidth = 2;
    c.lineCap = 'round';
    for (const s of sparks) {
      s.x += s.vx * dt; s.y += s.vy * dt;
      s.vx *= 1 - 1.5 * dt; s.vy = s.vy * (1 - 1.5 * dt) + 26 * dt;
      s.life -= dt / 2.1;
      if (s.life <= 0) continue;
      c.globalAlpha = Math.min(1, s.life * 1.6);
      c.strokeStyle = `hsl(${s.hue} 100% ${62 + s.life * 24}%)`;
      c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - s.vx * 0.16, s.y - s.vy * 0.16); c.stroke();
    }
    if (sparks.length) sparks = sparks.filter((s) => s.life > 0);

    const count = Math.round(flakes.length * thin * calm);
    for (let i = 0; i < count; i++) {
      const f = flakes[i];
      f.y += (f.fall * (0.022 + f.z * 0.1)) * dt;
      f.x += (0.006 + 0.012 * f.z + Math.sin(t * f.sway + f.phase) * 0.008 * f.z) * dt;
      if (f.y > 1.04) { f.y = -0.04; f.x = rand(); }
      if (f.x > 1.04) f.x = -0.04;
      const x = f.x * w - cx * 120 * f.z, y = f.y * h - cy * 40 * f.z;
      if (f.crystal) {
        const s = 11 + f.z * 24;
        c.globalAlpha = 0.35 + f.z * 0.45;
        c.save();
        c.translate(x, y);
        c.rotate(t * 0.25 * f.fall + f.phase);
        // Tumbling: a flake seen nearly edge-on is narrow.
        c.scale(0.45 + 0.55 * Math.abs(Math.cos(t * 0.5 * f.sway + f.phase)), 1);
        c.drawImage(star, -s / 2, -s / 2, s, s);
        c.restore();
        continue;
      }
      const near = f.z > 0.82;
      const s = near ? 9 + f.z * 9 : 1.5 + f.z * 6;
      c.globalAlpha = near ? 0.4 : 0.35 + f.z * 0.6;
      c.drawImage(near ? soft : small, x - s / 2, y - s / 2, s, s);
    }
    c.globalAlpha = 1;
  }

  function loop(now: number): void {
    frame = requestAnimationFrame(loop);
    const gap = now - last;
    last = now;
    const dt = Math.min(0.05, gap / 1000);
    // Struggling? Halve the snow, and if that isn't enough, hold still.
    if (gap < 250 && ++seen > 20) {
      slow = slow * 0.96 + gap * 0.04;
      if (seen > 110 && slow > 30) {
        if (thin === 1) { thin = 0.5; seen = 0; } else return stop();
      }
    }
    if (mouse.matches && (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001)) {
      const ease = 1 - Math.exp(-dt * 3.2);
      cx += (tx - cx) * ease; cy += (ty - cy) * ease;
      place();
    }
    if (open()) {
      nextShow -= gap;
      if (nextShow <= 0) { firework(); nextShow = 7000 + rand() * 7000; }
    }
    draw(now, dt);
  }

  function stop(): void { cancelAnimationFrame(frame); frame = 0; }
  function run(): void {
    const go = !still.matches && !weak && !document.hidden && !covered();
    root.classList.toggle('still', still.matches || weak);
    if (go && !frame) { last = performance.now(); slow = seen = 0; frame = requestAnimationFrame(loop); }
    if (!go && frame) stop();
    if (still.matches) { sparks = []; cx = cy = tx = ty = 0; place(); draw(0, 0); }
  }

  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || still.matches) return;
    tx = (e.clientX / innerWidth) * 2 - 1;
    ty = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });

  let timer = 0;
  addEventListener('resize', () => {
    // Phones resize when the address bar hides; that needs no repaint.
    if (innerWidth === w && innerHeight <= h * 1.12 && innerHeight > h * 0.8) return;
    clearTimeout(timer);
    timer = window.setTimeout(() => { paint(); run(); }, 120);
  });
  document.addEventListener('visibilitychange', run);
  still.addEventListener('change', run);
  new MutationObserver(run).observe(app, { attributes: true, attributeFilter: ['class'] });

  paint();
  run();
  requestAnimationFrame(() => root.classList.add('ready'));
}
