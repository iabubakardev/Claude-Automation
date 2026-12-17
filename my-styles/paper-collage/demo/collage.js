// Paper Collage (code-drawn) · engine: torn papers, cut-outs with white margins, halftone, tape, clippings, slips, marker.
// Everything is drawn on a 2D canvas in "board" units; a camera maps the board to the screen.
export const PAL = { yellow: '#f5c33b', teal: '#2f8f8a', red: '#e2553f', blue: '#3e6fb6', cream: '#f4ecd8', paper: '#efe6d0', ink: '#1d1b1a', pink: '#ee8fa8', green: '#6aa556', grey: '#9a968c', news: '#e9e4d6' };
export const FONT = { head: '"Bahnschrift SemiBold Condensed", "Bahnschrift", "Arial Narrow", sans-serif', body: '"Bahnschrift", "Arial", sans-serif', type: '"Courier New", monospace', serif: '"Georgia", serif' };

// deterministic noise
export const rng = seed => { let s = (seed * 9301 + 49297) % 233280 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise1 = (x, seed = 0) => { const i = Math.floor(x), f = x - i, a = hash(i, seed), b = hash(i + 1, seed), u = f * f * (3 - 2 * f); return a + (b - a) * u; };
const fbm = (x, seed) => noise1(x, seed) * .6 + noise1(x * 2.3, seed + 3) * .3 + noise1(x * 5.1, seed + 7) * .1;

// a polygon outline torn along its edges
export function torn(poly, { amp = 6, step = 5, seed = 1 } = {}) {
  const out = []; let t = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x0, y0] = poly[i], [x1, y1] = poly[(i + 1) % poly.length], L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(L / step));
    const nx = -(y1 - y0) / L, ny = (x1 - x0) / L;
    for (let k = 0; k < n; k++) { const u = k / n, d = (fbm(t / 18, seed) - .5) * 2 * amp + (hash(t, seed) - .5) * amp * .35; out.push([x0 + (x1 - x0) * u + nx * d, y0 + (y1 - y0) * u + ny * d]); t += step; }
  }
  return out;
}
export const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const path = (g, P) => { g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) g.lineTo(P[i][0], P[i][1]); g.closePath(); };

// paper grain, baked once
let GRAIN = null;
function grain() {
  if (GRAIN) return GRAIN;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), im = g.createImageData(256, 256), R = rng(3);
  for (let i = 0; i < im.data.length; i += 4) { const v = 128 + (R() - .5) * 40; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 22; }
  g.putImageData(im, 0, 0); return (GRAIN = c);
}
function grainFill(g, P) { g.save(); path(g, P); g.clip(); g.fillStyle = g.createPattern(grain(), 'repeat'); g.globalCompositeOperation = 'multiply'; g.fillRect(-5000, -5000, 10000, 10000); g.restore(); }

// paper shadow under a piece (height = lift)
function shadow(g, P, lift = 1) { g.save(); g.shadowColor = `rgba(20,15,10,${.18 + .12 * lift})`; g.shadowBlur = 6 + 14 * lift; g.shadowOffsetX = 2 + 5 * lift; g.shadowOffsetY = 3 + 7 * lift; path(g, P); g.fillStyle = '#000'; g.fill(); g.restore(); }

// a torn sheet of flat colour
export function sheet(g, poly, color, { seed = 1, amp = 9, lift = .4, fringe = true } = {}) {
  const P = torn(poly, { amp, seed }); shadow(g, P, lift);
  if (fringe) { g.save(); path(g, torn(poly, { amp: amp * 1.15, seed: seed + 50 })); g.fillStyle = '#f7f2e6'; g.fill(); g.restore(); }
  path(g, P); g.fillStyle = color; g.fill(); grainFill(g, P);
  return P;
}

// halftone dots inside a clip path; tone(x,y) 0..1 (1 = full dot)
export function halftone(g, clipP, tone, { cell = 7, color = PAL.ink, angle = .785 } = {}) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of clipP) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  g.save(); path(g, clipP); g.clip(); g.fillStyle = color;
  const ca = Math.cos(angle), sa = Math.sin(angle), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + cell;
  for (let u = -R; u <= R; u += cell) for (let v = -R; v <= R; v += cell) {
    const x = cx + u * ca - v * sa, y = cy + u * sa + v * ca; const t = tone(x, y); if (t <= .02) continue;
    g.beginPath(); g.arc(x, y, cell * .5 * Math.sqrt(Math.min(1, t)) * 1.05, 0, 7); g.fill();
  }
  g.restore();
}

// a cut-out: draw(g) paints the subject (any shapes, origin at the piece centre) — it is given a white paper margin, a cut edge and a shadow
// sprites are baked once per (id) for speed
const SPR = new Map();
export function cutout(id, w, h, draw, { margin = 10, seed = 1 } = {}) {
  if (SPR.has(id)) return SPR.get(id);
  const pad = margin * 3 + 20, c = document.createElement('canvas'); c.width = Math.ceil(w + pad * 2); c.height = Math.ceil(h + pad * 2);
  const g = c.getContext('2d'); g.translate(c.width / 2, c.height / 2);
  // subject alone on a temp canvas to get its silhouette
  const s = document.createElement('canvas'); s.width = c.width; s.height = c.height; const sg = s.getContext('2d'); sg.translate(c.width / 2, c.height / 2); draw(sg);
  // margin: dilate the silhouette by stamping it around a circle, then tear the edge a little
  const m = document.createElement('canvas'); m.width = c.width; m.height = c.height; const mg = m.getContext('2d');
  for (let a = 0; a < 24; a++) { const r = margin * (.85 + .3 * hash(a, seed)); mg.drawImage(s, Math.cos(a / 24 * 6.283) * r, Math.sin(a / 24 * 6.283) * r); }
  mg.globalCompositeOperation = 'source-in'; mg.fillStyle = '#fbf8f0'; mg.fillRect(0, 0, m.width, m.height);
  // cut edge (darker paper, offset) + the white card + subject
  const e = document.createElement('canvas'); e.width = c.width; e.height = c.height; const eg = e.getContext('2d'); eg.drawImage(m, 0, 0); eg.globalCompositeOperation = 'source-in'; eg.fillStyle = '#b8a888'; eg.fillRect(0, 0, e.width, e.height);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(e, 1.5, 2.5); g.drawImage(m, 0, 0); g.drawImage(s, 0, 0);
  const out = { c, w: c.width, h: c.height, m };
  SPR.set(id, out); return out;
}
// place a baked cut-out with a paper shadow
export function place(g, spr, x, y, { rot = 0, scale = 1, lift = .5, alpha = 1 } = {}) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(scale, scale); g.globalAlpha = alpha;
  g.shadowColor = `rgba(20,15,10,${.2 + .15 * lift})`; g.shadowBlur = 6 + 16 * lift; g.shadowOffsetX = 3 + 6 * lift; g.shadowOffsetY = 4 + 8 * lift;
  g.drawImage(spr.m, -spr.w / 2, -spr.h / 2); g.shadowColor = 'transparent';
  g.drawImage(spr.c, -spr.w / 2, -spr.h / 2); g.restore();
}

// masking tape
export function tape(g, x, y, w = 110, rot = -.3, seed = 1) {
  g.save(); g.translate(x, y); g.rotate(rot); const P = torn(rect(-w / 2, -16, w, 32), { amp: 2.5, step: 4, seed });
  path(g, P); g.fillStyle = 'rgba(238,226,190,.82)'; g.fill(); grainFill(g, P); g.restore();
}

// a headline strip: text on a torn paper slip (lettering never floats)
export function slip(g, text, x, y, { size = 72, font = FONT.head, color = PAL.ink, bg = PAL.cream, rot = 0, seed = 1, padX = .45, lift = .35, reveal = 1, align = 'center' } = {}) {
  g.save(); g.font = `${size}px ${font}`; const tw = g.measureText(text).width, w = tw + size * padX * 2, h = size * 1.25;
  g.translate(x, y); g.rotate(rot); const ox = align === 'left' ? 0 : -w / 2;
  const P = torn(rect(ox, -h / 2, w * Math.max(.02, reveal), h), { amp: 3, step: 4, seed });
  shadow(g, P, lift); path(g, P); g.fillStyle = bg; g.fill(); grainFill(g, P);
  g.save(); path(g, P); g.clip(); g.fillStyle = color; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(text, ox + size * padX, size * .04); g.restore();
  g.restore(); return { w, h };
}
// ransom letters: one slip per character, rotating papers and fonts
export function ransom(g, text, x, y, { size = 90, seed = 1, n = 1e9 } = {}) {
  const R = rng(seed), bgs = [PAL.cream, PAL.yellow, PAL.ink, PAL.red, '#ffffff', PAL.teal], fonts = [FONT.head, FONT.serif, FONT.type, FONT.body];
  g.save(); g.font = `${size}px ${FONT.head}`; let cx = x - text.length * size * .43 + size * .43;
  [...text].forEach((ch, i) => {
    const bg = bgs[Math.floor(R() * bgs.length)], f = fonts[Math.floor(R() * fonts.length)], r = (R() - .5) * .25, dy = (R() - .5) * size * .15, sz = size * (.85 + R() * .3);
    if (i < n && ch !== ' ') slip(g, ch, cx, y + dy, { size: sz, font: f, bg, color: (bg === PAL.ink || bg === PAL.red || bg === PAL.teal) ? '#fff' : PAL.ink, rot: r, seed: seed + i, padX: .22, lift: .3 });
    cx += size * (ch === "," || ch === "." ? .55 : .86);
  });
  g.restore();
}
// newspaper clipping: headline + grey text rows, optional halftone photo box
export function clipping(g, x, y, w, h, { title = '', rot = 0, seed = 1, photo = null, lift = .35 } = {}) {
  g.save(); g.translate(x, y); g.rotate(rot); const P = torn(rect(-w / 2, -h / 2, w, h), { amp: 4, step: 4, seed });
  shadow(g, P, lift); path(g, P); g.fillStyle = PAL.news; g.fill(); grainFill(g, P);
  g.save(); path(g, P); g.clip(); g.fillStyle = PAL.ink; g.font = `${Math.round(w * .09)}px ${FONT.serif}`; g.textAlign = 'left'; g.textBaseline = 'top';
  g.fillText(title, -w / 2 + 14, -h / 2 + 12); let yy = -h / 2 + 18 + w * .11;
  if (photo) { const ph = h * .42; const box = rect(-w / 2 + 14, yy, w - 28, ph); g.fillStyle = '#cfc8b6'; path(g, box); g.fill(); halftone(g, box, photo, { cell: 5 }); yy += ph + 10; }
  g.fillStyle = 'rgba(40,38,34,.55)'; const R = rng(seed);
  for (; yy < h / 2 - 12; yy += 11) { const col = (w - 40) / 2; for (const cx of [-w / 2 + 14, -w / 2 + 26 + col]) g.fillRect(cx, yy, col * (.75 + R() * .25), 5); }
  g.restore(); g.restore();
}
// marker: hand circle / arrow / underline, drawn on with progress p
export function marker(g, kind, x, y, s = 1, p = 1, color = PAL.red) {
  if (p <= 0) return; g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = color; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
  if (kind === 'circle') { const n = 60; for (let i = 0; i <= n * Math.min(1, p) * 1.1; i++) { const a = -2.2 + i / n * 6.9, r = 80 + Math.sin(i * .3) * 3; const px = Math.cos(a) * r * 1.35, py = Math.sin(a) * r; i ? g.lineTo(px, py) : g.moveTo(px, py); } }
  if (kind === 'arrow') { const L = 160 * Math.min(1, p); g.moveTo(0, 0); g.quadraticCurveTo(L * .5, -40, L, 0); if (p >= 1) { g.moveTo(L - 28, -22); g.lineTo(L, 0); g.lineTo(L - 30, 20); } }
  if (kind === 'under') { g.moveTo(-120, 0); g.quadraticCurveTo(0, 10, 240 * Math.min(1, p) - 120, -4); }
  g.stroke(); g.restore();
}
// "on twos": quantise time for paper pieces
export const twos = t => Math.floor(t * 12) / 12;
export const jitter = (t, seed, amp = 1) => [(hash(Math.floor(t * 12), seed) - .5) * 1.4 * amp, (hash(Math.floor(t * 12) + 7, seed) - .5) * 1.4 * amp, (hash(Math.floor(t * 12) + 3, seed) - .5) * .0087 * amp];
// slide-in with overshoot (u 0..1)
export const slideIn = u => u <= 0 ? 0 : u >= 1 ? 1 : 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2) * (u > .6 ? -1 : 0);
