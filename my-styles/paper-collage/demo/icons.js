// Paper Collage · cut-out subjects drawn in code (origin at centre). Each fills its silhouette in flat colour + halftone shading;
// cutout() then gives it the white paper margin, cut edge and shadow. Proper, recognisable objects: a house reads as a house,
// a bill as a dollar bill. Keys: see OBJECT_LIST at the bottom (grouped money / home / finance / office / people / misc).
import { PAL, FONT, halftone } from './collage.js';

// ---------- drawing helpers ----------
const path = (g, P) => { g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (const p of P.slice(1)) g.lineTo(p[0], p[1]); g.closePath(); };
const poly = (g, P, fill) => { path(g, P); g.fillStyle = fill; g.fill(); return P; };
const circ = (n, cx, cy, r) => Array.from({ length: n }, (_, i) => [cx + Math.cos(i / n * 6.283) * r, cy + Math.sin(i / n * 6.283) * r]);
const ell = (n, cx, cy, rx, ry, a0 = 0, a1 = 6.283) => Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / (n - (a1 - a0 >= 6.28 ? 0 : 1)); return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
const R = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const rr = (x, y, w, h, r, n = 6) => { const P = [], C = [[x + w - r, y + r, -1.571], [x + w - r, y + h - r, 0], [x + r, y + h - r, 1.571], [x + r, y + r, 3.142]];
  for (const [cx, cy, a0] of C) for (let i = 0; i <= n; i++) { const a = a0 + i / n * 1.571; P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return P; };
const smooth = (P, it = 3) => { for (let k = 0; k < it; k++) { const Q = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; Q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } P = Q; } return P; };
const line = (g, pts, w, c, cap = 'round') => { g.save(); g.lineWidth = w; g.strokeStyle = c; g.lineCap = cap; g.lineJoin = 'round'; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); g.stroke(); g.restore(); };
const txt = (g, s, x, y, size, c, { font = FONT.head, align = 'center', weight = '' } = {}) => { g.save(); g.font = `${weight} ${size}px ${font}`; g.fillStyle = c; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y); g.restore(); };
const hole = (g, P) => { g.save(); g.globalCompositeOperation = 'destination-out'; path(g, P); g.fill(); g.restore(); };
const clip = (g, P, f) => { g.save(); path(g, P); g.clip(); f(); g.restore(); };
// halftone shade: light from (lx,ly) (-1,-1 = top-left), darker on the far side
const shade = (g, P, lx = -1, ly = -1, color = PAL.ink, cell = 6, k = .55) => {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of P) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  halftone(g, P, (x, y) => k * (((x - x0) / (x1 - x0 || 1)) * -lx + ((y - y0) / (y1 - y0 || 1)) * -ly) - .1, { cell, color });
};
const fs = (g, P, fill, lx = -1, ly = -1, dot = PAL.ink, k = .5, cell = 6) => { poly(g, P, fill); shade(g, P, lx, ly, dot, cell, k); return P; };

// colours for objects (bold flat paper + darker dot inks)
const C = { money: '#b9d39a', moneyD: '#2f5b2e', moneyM: '#88b06c', gold: '#f2b83a', goldD: '#9a6a08', goldL: '#ffd977', wood: '#b9773e', woodD: '#6b3f1c',
  steel: '#b9bec4', steelD: '#4b5058', glass: '#cfe3ef', pinkD: '#b0476a', skin: '#d79a6b', skinD: '#7a4426', navy: '#2b3d66', brown: '#8a5a33', white: '#fbf8f0' };

// ---------- shared parts ----------
function bill(g, x, y, w, h, { val = '100', tilt = 0 } = {}) {
  g.save(); g.translate(x, y); g.rotate(tilt);
  const P = R(-w / 2, -h / 2, w, h); fs(g, P, C.money, -1, -1, C.moneyD, .32, 5);
  g.strokeStyle = C.moneyD; g.lineWidth = Math.max(2, w * .012); g.strokeRect(-w / 2 + w * .03, -h / 2 + h * .06, w * .94, h * .88);
  g.lineWidth = 1.2; g.strokeRect(-w / 2 + w * .05, -h / 2 + h * .1, w * .9, h * .8);
  // portrait oval
  const O = ell(36, 0, 0, w * .14, h * .34); poly(g, O, '#d9e8c4'); clip(g, O, () => {
    poly(g, ell(30, 0, -h * .06, w * .055, h * .13), C.moneyD); poly(g, ell(30, 0, h * .3, w * .12, h * .2), C.moneyD); });
  g.strokeStyle = C.moneyD; g.lineWidth = 2.5; path(g, O); g.stroke();
  // seals + values
  for (const sx of [-1, 1]) { const cx = sx * w * .3; poly(g, circ(24, cx, h * .05, h * .14), sx < 0 ? C.moneyM : C.moneyD); txt(g, '$', cx, h * .06, h * .2, '#e8f0dc', { font: FONT.serif, weight: 'bold' }); }
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) txt(g, val, sx * w * .38, sy * h * .3, h * .2, C.moneyD, { weight: 'bold' });
  txt(g, 'THE UNITED STATES OF AMERICA', 0, -h * .4, h * .075, C.moneyD, { font: FONT.serif });
  g.restore();
}
function coinFace(g, cx, cy, r, ry = r) {
  const O = ell(40, cx, cy, r, ry); fs(g, O, C.gold, -1, -1, C.goldD, .6, 5);
  g.strokeStyle = C.goldD; g.lineWidth = Math.max(2, r * .06); g.beginPath(); g.ellipse(cx, cy, r * .8, ry * .8, 0, 0, 7); g.stroke();
  g.save(); g.translate(cx, cy); g.scale(1, ry / r); txt(g, '$', 0, r * .05, r * 1.05, '#7a5206', { font: FONT.serif, weight: 'bold' }); g.restore();
}
function coinStack(g, cx, base, n, r = 90, th = 24) {
  const ry = r * .32;
  for (let i = 0; i < n; i++) {
    const yc = base - i * th;
    poly(g, ell(36, cx, yc, r, ry, 0, 3.1416), C.goldD); poly(g, R(cx - r, yc - th, r * 2, th), '#c98d17');
    g.save(); clip(g, R(cx - r, yc - th, r * 2, th + ry), () => { g.strokeStyle = 'rgba(90,60,5,.55)'; g.lineWidth = 2; for (let x = cx - r + 6; x < cx + r; x += 9) { g.beginPath(); g.moveTo(x, yc - th); g.lineTo(x, yc + ry); g.stroke(); } }); g.restore();
    poly(g, ell(36, cx, yc - th, r, ry), i === n - 1 ? C.gold : '#e5a92a');
  }
  coinFace(g, cx, base - n * th, r, ry);
}
function head(g, cx, cy, r, hair = 'short', hc = PAL.ink, skin = C.skin) {
  if (hair === 'long') poly(g, smooth([[-1.1, 1.45], [-1.15, -.2], [-.7, -1.15], [.7, -1.15], [1.15, -.2], [1.1, 1.45], [.62, 1.45], [.5, .75], [-.5, .75], [-.62, 1.45]].map(([x, y]) => [cx + x * r, cy + y * r]), 1), hc);
  const Hd = circ(40, cx, cy, r); fs(g, Hd, skin, -1, -1, C.skinD, .32, 5);
  if (hair === 'short') poly(g, [[cx - r, cy - r * .1], [cx - r * .95, cy - r * .7], [cx - r * .35, cy - r * 1.12], [cx + r * .5, cy - r * 1.08], [cx + r, cy - r * .6], [cx + r, cy - r * .15], [cx + r * .7, cy - r * .5], [cx - r * .5, cy - r * .55]], hc);
  if (hair === 'long') poly(g, smooth([[cx - r * 1.04, cy + r * .1], [cx - r * .85, cy - r * .85], [cx, cy - r * 1.15], [cx + r * .85, cy - r * .85], [cx + r * 1.04, cy + r * .1], [cx + r * .75, cy - r * .45], [cx + r * .1, cy - r * .62], [cx - r * .6, cy - r * .5], [cx - r * .85, cy - r * .2]], 2), hc);
  if (hair === 'bald') for (const sx of [-1, 1]) poly(g, smooth([[cx + sx * r * 1.03, cy + r * .15], [cx + sx * r * .98, cy - r * .45], [cx + sx * r * .8, cy - r * .5], [cx + sx * r * .86, cy + r * .05]], 1), hc);
  g.fillStyle = PAL.ink; for (const sx of [-1, 1]) { g.beginPath(); g.arc(cx + sx * r * .35, cy + r * .05, r * .09, 0, 7); g.fill(); }
  line(g, [[cx - r * .3, cy + r * .45], [cx, cy + r * .55], [cx + r * .3, cy + r * .45]], Math.max(2, r * .07), C.skinD);
}
function figure(g, { suit = PAL.teal, shirt = null, tie = null, hair = 'short', hc = PAL.ink, skin = C.skin, s = 1 } = {}) {
  g.save(); g.scale(s, s);
  const body = smooth([[-110, 150], [-108, 70], [-80, 30], [-40, 18], [40, 18], [80, 30], [108, 70], [110, 150]], 1); fs(g, body, suit, -1, -1, PAL.ink, .55, 6);
  poly(g, R(-22, -12, 44, 38), skin);
  if (shirt) { poly(g, [[-34, 20], [0, 95], [34, 20]], shirt); }
  if (tie) { poly(g, [[-9, 24], [9, 24], [14, 85], [0, 100], [-14, 85]], tie); }
  head(g, 0, -62, 62, hair, hc, skin);
  g.restore();
}

// ---------- the library ----------
export const ICONS = {
  // ===== money =====
  dollar: { w: 440, h: 210, draw: g => bill(g, 0, 0, 430, 200) },
  bills: { w: 470, h: 300, draw: g => { bill(g, -20, 30, 400, 190, { tilt: -.12 }); bill(g, 25, -20, 400, 190, { tilt: .08, val: '50' }); } },
  cash: { w: 430, h: 270, draw: g => {   // a banded brick of bills
    const side = R(-195, 40, 390, 70); poly(g, side, '#9fc283'); clip(g, side, () => { for (let y = 44; y < 110; y += 7) line(g, [[-195, y], [195, y]], 2, y % 14 ? C.moneyD : '#e8f0dc', 'butt'); });
    shade(g, side, -1, 0, C.moneyD, 5, .5);
    bill(g, 0, -40, 390, 160);
    const band = [[-40, -120], [40, -120], [40, 110], [-40, 110]]; poly(g, band, '#f3dfa0'); shade(g, band, -1, 0, C.goldD, 5, .35);
    txt(g, '$10K', 0, -40, 38, PAL.ink, { weight: 'bold' }); } },
  cashpile: { w: 520, h: 320, draw: g => {   // a pile of bricks
    const brick = (x, y) => { poly(g, R(x - 110, y, 220, 34), '#9fc283'); for (let yy = y + 4; yy < y + 34; yy += 7) line(g, [[x - 110, yy], [x + 110, yy]], 2, C.moneyD, 'butt'); bill(g, x, y - 42, 220, 84, { val: '100' }); poly(g, R(x - 22, y - 84, 44, 118), '#f3dfa0'); };
    brick(-120, 110); brick(120, 110); brick(0, 110); brick(-60, 2); brick(60, 2); brick(0, -106); } },
  coin: { w: 230, h: 230, draw: g => { const O = circ(48, 0, 0, 104); poly(g, circ(48, 0, 0, 108), C.goldD); coinFace(g, 0, 0, 100); for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283; g.fillStyle = C.goldD; g.fillRect(Math.cos(a) * 92 - 2, Math.sin(a) * 92 - 2, 4, 4); } } },
  coins: { w: 400, h: 330, draw: g => { coinStack(g, -95, 140, 8, 78, 22); coinStack(g, 85, 140, 5, 78, 22); coinStack(g, 20, 160, 2, 70, 20); } },
  moneybag: { w: 280, h: 320, draw: g => {
    const B = smooth([[-38, -80], [-60, -55], [-105, -5], [-122, 55], [-108, 118], [-55, 150], [0, 156], [55, 150], [108, 118], [122, 55], [105, -5], [60, -55], [38, -80]], 3);
    fs(g, B, '#c9a46a', -1, -1, C.woodD, .6, 6);
    poly(g, smooth([[-45, -78], [-75, -128], [-30, -108], [0, -138], [30, -108], [75, -128], [45, -78]], 1), '#c9a46a');
    poly(g, rr(-52, -92, 104, 22, 9), C.woodD);
    txt(g, '$', 0, 60, 150, C.moneyD, { font: FONT.serif, weight: 'bold' }); } },
  piggy: { w: 360, h: 280, draw: g => {
    for (const lx of [-80, -30, 45, 95]) fs(g, rr(lx - 20, 60, 40, 72, 10), '#e889a3', -1, 0, C.pinkD, .5, 5);
    const Bd = ell(48, 0, 0, 150, 108); fs(g, Bd, PAL.pink, -1, -1, C.pinkD, .55, 6);
    poly(g, [[60, -80], [75, -140], [115, -78]], '#e0738f');
    const Sn = ell(30, 150, 15, 34, 42); fs(g, Sn, '#f2a5ba', -1, -1, C.pinkD, .45, 5); g.fillStyle = C.pinkD; for (const dy of [0, 30]) { g.beginPath(); g.ellipse(150, dy, 6, 9, 0, 0, 7); g.fill(); }
    g.fillStyle = PAL.ink; g.beginPath(); g.arc(92, -28, 9, 0, 7); g.fill();
    poly(g, rr(-50, -112, 90, 14, 6), PAL.ink);
    line(g, [[-150, -10], [-172, -30], [-160, -48], [-146, -32], [-168, -14]], 6, C.pinkD);
    coinFace(g, -5, -142, 34); } },
  wallet: { w: 340, h: 250, draw: g => {
    bill(g, -10, -70, 250, 110, { tilt: -.06 }); bill(g, 25, -60, 250, 110, { tilt: .07, val: '20' });
    const W = rr(-160, -40, 320, 180, 22); fs(g, W, C.brown, -1, -1, C.woodD, .55, 6);
    g.save(); g.setLineDash([9, 7]); g.strokeStyle = '#e6c79a'; g.lineWidth = 3; path(g, rr(-148, -28, 296, 156, 16)); g.stroke(); g.restore();
    const F = rr(40, 0, 130, 74, 18); fs(g, F, '#734a29', -1, -1, PAL.ink, .4, 5); poly(g, circ(20, 140, 37, 12), C.gold); } },
  card: { w: 380, h: 250, draw: g => {
    const K = rr(-180, -115, 360, 230, 22); fs(g, K, PAL.blue, -1, -1, PAL.ink, .45, 6);
    clip(g, K, () => poly(g, [[60, -115], [180, -115], [180, 115], [-40, 115]], '#5a86c6'));
    const Ch = rr(-140, -50, 66, 50, 8); poly(g, Ch, C.gold); line(g, [[-140, -25], [-74, -25]], 2, C.goldD); line(g, [[-107, -50], [-107, 0]], 2, C.goldD);
    txt(g, '4821 0937 5520 1846', -150, 40, 25, C.white, { font: FONT.type, align: 'left', weight: 'bold' });
    txt(g, 'VALID 09/29', -150, 78, 20, '#dbe6f5', { font: FONT.type, align: 'left' });
    poly(g, circ(30, 110, 72, 28), PAL.red); poly(g, circ(30, 140, 72, 28), C.gold); } },
  // ===== home =====
  house: { w: 360, h: 340, draw: g => {
    fs(g, R(62, -150, 40, 90), '#a9402f', -1, 0, PAL.ink, .5, 5); poly(g, R(56, -158, 52, 14), PAL.ink);
    const Wl = R(-135, -30, 270, 185); fs(g, Wl, PAL.cream, -1, -.3, PAL.ink, .38, 6);
    clip(g, Wl, () => { for (let y = -12; y < 155; y += 17) line(g, [[-135, y], [135, y]], 1.6, 'rgba(29,27,26,.35)', 'butt'); });
    const Rf = [[-168, -18], [0, -162], [168, -18], [150, -2], [0, -130], [-150, -2]]; const Rf2 = [[-168, -18], [0, -162], [168, -18]];
    poly(g, Rf2, PAL.red); clip(g, Rf2, () => { for (let y = -150; y < -10; y += 16) line(g, [[-170, y], [170, y]], 2, '#a9402f', 'butt'); }); shade(g, Rf2, -1, -1, PAL.ink, 6, .35);
    poly(g, [[-168, -18], [168, -18], [168, -8], [-168, -8]], '#8f3324');
    const D = R(-30, 60, 60, 95); fs(g, D, PAL.teal, -1, -1, PAL.ink, .45, 5); poly(g, R(-22, 70, 44, 30), '#3aa8a1'); g.fillStyle = C.gold; g.beginPath(); g.arc(18, 112, 5, 0, 7); g.fill();
    for (const wx of [-108, 48]) { poly(g, R(wx - 6, 10, 72, 62), C.white); poly(g, R(wx, 16, 60, 50), C.glass); shade(g, R(wx, 16, 60, 50), 1, -1, PAL.blue, 5, .5); line(g, [[wx + 30, 16], [wx + 30, 66]], 4, C.white, 'butt'); line(g, [[wx, 41], [wx + 60, 41]], 4, C.white, 'butt'); poly(g, R(wx - 10, 72, 80, 8), PAL.grey); }
    poly(g, R(-48, 155, 96, 12), PAL.grey); } },
  house2: { w: 420, h: 400, draw: g => {   // two-storey family home with a garage
    const G = R(95, 40, 115, 140); fs(g, G, '#e9dcc0', -1, -.3, PAL.ink, .35, 6); poly(g, [[85, 48], [152, 0], [220, 48]], '#4d6f99');
    poly(g, R(110, 85, 85, 95), C.white); clip(g, R(110, 85, 85, 95), () => { for (let y = 97; y < 180; y += 12) line(g, [[110, y], [195, y]], 2, PAL.grey, 'butt'); });
    const Wl = R(-185, -70, 280, 250); fs(g, Wl, '#8fb3d9', -1, -.3, PAL.ink, .4, 6);
    clip(g, Wl, () => { for (let y = -55; y < 180; y += 16) line(g, [[-185, y], [95, y]], 1.6, 'rgba(29,27,26,.3)', 'butt'); });
    const Rf = [[-210, -60], [-45, -190], [120, -60]]; poly(g, Rf, '#3b4f73'); clip(g, Rf, () => { for (let y = -180; y < -55; y += 15) line(g, [[-210, y], [120, y]], 2, '#2a3854', 'butt'); });
    for (const [wx, wy] of [[-160, -40], [-20, -40], [-160, 65]]) { poly(g, R(wx - 5, wy - 5, 70, 70), C.white); fs(g, R(wx, wy, 60, 60), C.glass, 1, -1, PAL.blue, .5, 5); line(g, [[wx + 30, wy], [wx + 30, wy + 60]], 4, C.white, 'butt'); line(g, [[wx, wy + 30], [wx + 60, wy + 30]], 4, C.white, 'butt'); }
    poly(g, R(-80, -150, 40, 40), C.glass); poly(g, R(-35, 70, 70, 110), C.white); fs(g, R(-28, 78, 56, 102), PAL.red, -1, -1, PAL.ink, .45, 5); g.fillStyle = C.gold; g.beginPath(); g.arc(16, 132, 5, 0, 7); g.fill();
    poly(g, R(-200, 178, 420, 14), PAL.grey); } },
  key: { w: 400, h: 210, draw: g => {
    const bow = circ(40, -105, 0, 62); fs(g, bow, C.gold, -1, -1, C.goldD, .6, 5);
    poly(g, R(-50, -14, 200, 28), C.gold); shade(g, R(-50, -14, 200, 28), 0, -1, C.goldD, 5, .55);
    poly(g, [[95, 14], [110, 14], [110, 48], [126, 48], [126, 30], [142, 30], [142, 58], [150, 58], [150, 14], [95, 14]], C.gold);
    poly(g, [[150, -14], [175, 0], [150, 14]], C.gold);
    g.strokeStyle = C.goldD; g.lineWidth = 4; g.beginPath(); g.arc(-105, 0, 44, 0, 7); g.stroke();
    hole(g, circ(30, -128, 0, 15));
    // little house tag on the ring
    poly(g, [[-200, 30], [-200, -10], [-172, -38], [-144, -10], [-144, 30]], PAL.red); poly(g, R(-180, 6, 16, 24), C.white);
    line(g, [[-160, -24], [-128, 0]], 4, PAL.steelD); } },
  forsale: { w: 340, h: 400, draw: g => {
    fs(g, R(-140, -180, 26, 370), C.wood, -1, 0, C.woodD, .5, 5); fs(g, R(-140, -180, 270, 22), C.wood, 0, -1, C.woodD, .4, 5);
    for (const cx of [-80, 80]) line(g, [[cx, -158], [cx, -118]], 4, PAL.steelD);
    const S = R(-110, -120, 220, 150); fs(g, S, PAL.red, -1, -1, PAL.ink, .4, 6); g.strokeStyle = C.white; g.lineWidth = 5; g.strokeRect(-100, -110, 200, 130);
    txt(g, 'FOR', 0, -78, 50, C.white, { weight: 'bold' }); txt(g, 'SALE', 0, -22, 62, C.white, { weight: 'bold' });
    const Sm = R(-80, 50, 160, 50); poly(g, Sm, C.white); txt(g, 'CALL 555-0142', 0, 75, 22, PAL.ink, { font: FONT.type, weight: 'bold' });
    line(g, [[-50, 30], [-50, 50]], 3, PAL.steelD); line(g, [[50, 30], [50, 50]], 3, PAL.steelD);
    poly(g, smooth([[-175, 195], [-160, 170], [-100, 162], [-60, 178], [-70, 198]], 2), PAL.green); } },
  sold: { w: 300, h: 160, draw: g => { const S = rr(-140, -70, 280, 140, 14); fs(g, S, PAL.yellow, -1, -1, PAL.ink, .35, 6); txt(g, 'SOLD!', 0, 4, 96, PAL.red, { weight: 'bold' }); } },
  truck: { w: 500, h: 280, draw: g => {
    const Bx = R(-235, -120, 300, 200); fs(g, Bx, '#e98a3a', -1, -1, PAL.ink, .4, 6); poly(g, R(-235, 80, 445, 26), PAL.ink);
    poly(g, R(-215, -100, 260, 70), C.white); txt(g, 'MOVING', -85, -64, 54, PAL.ink, { weight: 'bold' }); txt(g, 'AND STORAGE', -85, 0, 28, C.white);
    const Cb = [[70, 80], [70, -70], [160, -70], [210, -10], [215, 80]]; fs(g, Cb, PAL.blue, -1, -1, PAL.ink, .45, 6);
    poly(g, [[86, -55], [150, -55], [190, -10], [86, -10]], C.glass); poly(g, R(200, 25, 18, 18), C.gold);
    for (const cx of [-150, -70, 150]) { poly(g, circ(30, cx, 105, 40), PAL.ink); poly(g, circ(20, cx, 105, 17), PAL.grey); } } },
  box: { w: 260, h: 240, draw: g => {
    const F = R(-115, -60, 170, 160), S = [[55, -60], [110, -95], [110, 65], [55, 100]], T = [[-115, -60], [-60, -95], [110, -95], [55, -60]];
    fs(g, F, '#c99a5e', -1, 0, C.woodD, .35, 6); fs(g, S, '#a97a42', 0, 0, C.woodD, .5, 6); poly(g, T, '#ddb47a');
    poly(g, [[-40, -60], [-12, -95], [12, -95], [-16, -60]], '#e9dcb0'); poly(g, R(-40, -60, 24, 70), '#e9dcb0');
    txt(g, 'HOME', -30, 50, 34, C.woodD, { weight: 'bold' }); } },
  sofa: { w: 420, h: 230, draw: g => {
    fs(g, rr(-170, -95, 340, 120, 26), PAL.teal, -1, -1, PAL.ink, .45, 6);
    fs(g, rr(-195, 0, 390, 70, 18), '#277a75', -1, -1, PAL.ink, .4, 6);
    for (const sx of [-1, 1]) fs(g, rr(sx * 175 - 35, -35, 70, 120, 24), '#2f8f8a', -1, -1, PAL.ink, .5, 5);
    for (const lx of [-160, 145]) poly(g, R(lx, 85, 16, 25), C.woodD);
    fs(g, rr(-120, -70, 90, 70, 18), PAL.yellow, -1, -1, C.goldD, .4, 5); } },
  plant: { w: 200, h: 300, draw: g => {
    for (const [a, l, c] of [[-.6, 140, PAL.green], [.6, 140, PAL.green], [-.2, 160, '#4f8a3e'], [.25, 150, '#4f8a3e'], [0, 120, PAL.green]]) {
      g.save(); g.translate(0, 40); g.rotate(a); poly(g, smooth([[0, 0], [-26, -l * .5], [0, -l], [26, -l * .5]], 2), c); line(g, [[0, 0], [0, -l * .9]], 2, '#2f5b2e'); g.restore(); }
    fs(g, [[-62, 40], [62, 40], [46, 140], [-46, 140]], '#c8643c', -1, 0, PAL.ink, .45, 5); poly(g, R(-70, 30, 140, 20), '#a9502f'); } },
  hammer: { w: 340, h: 200, draw: g => {
    fs(g, rr(-150, -10, 240, 30, 10), C.wood, 0, -1, C.woodD, .5, 5);
    fs(g, [[70, -70], [125, -70], [125, 70], [95, 50], [70, 50]], C.steel, -1, -1, C.steelD, .6, 5); poly(g, [[125, -50], [160, -40], [160, 40], [125, 50]], C.steelD); } },
  // ===== finance =====
  padlock: { w: 260, h: 320, draw: g => {
    g.save(); g.lineWidth = 30; g.strokeStyle = C.steel; g.beginPath(); g.arc(0, -40, 70, 3.1416, 0); g.lineTo(70, 10); g.moveTo(-70, 10); g.lineTo(-70, -40); g.stroke(); g.restore();
    const B = rr(-110, -10, 220, 170, 20); fs(g, B, C.gold, -1, -1, C.goldD, .6, 6);
    poly(g, circ(24, 0, 55, 20), PAL.ink); poly(g, [[-9, 60], [9, 60], [14, 110], [-14, 110]], PAL.ink); } },
  padlockOpen: { w: 280, h: 340, draw: g => {
    g.save(); g.lineWidth = 30; g.strokeStyle = C.steel; g.beginPath(); g.moveTo(-70, 10); g.lineTo(-70, -90); g.arc(0, -90, 70, 3.1416, 0); g.lineTo(70, -60); g.stroke(); g.restore();
    const B = rr(-110, -10, 220, 170, 20); fs(g, B, C.gold, -1, -1, C.goldD, .6, 6);
    poly(g, circ(24, 0, 55, 20), PAL.ink); poly(g, [[-9, 60], [9, 60], [14, 110], [-14, 110]], PAL.ink); } },
  bank: { w: 460, h: 380, draw: g => {
    const Pd = [[-215, -95], [0, -180], [215, -95]]; fs(g, Pd, '#e8e1cf', -1, -1, PAL.ink, .35, 6); poly(g, [[-150, -105], [0, -160], [150, -105]], '#d6cdb6');
    poly(g, circ(24, 0, -130, 18), C.gold);
    fs(g, R(-200, -95, 400, 50), '#ddd4bd', -1, 0, PAL.ink, .3, 6); txt(g, 'B A N K', 0, -70, 36, PAL.ink, { weight: 'bold' });
    for (let i = 0; i < 5; i++) { const x = -170 + i * 85; poly(g, R(x - 32, -45, 64, 14), '#cfc6ae'); const Cl = R(x - 22, -31, 44, 186); fs(g, Cl, '#f1ead8', -1, 0, PAL.ink, .45, 5); for (const dx of [-10, 0, 10]) line(g, [[x + dx, -28], [x + dx, 150]], 2, 'rgba(29,27,26,.3)', 'butt'); poly(g, R(x - 30, 150, 60, 12), '#cfc6ae'); }
    poly(g, R(-215, 162, 430, 16), '#bdb39a'); poly(g, R(-230, 178, 460, 16), '#a79d84'); } },
  scale: { w: 440, h: 360, draw: g => {
    fs(g, [[-90, 170], [90, 170], [60, 140], [-60, 140]], C.goldD, -1, 0, PAL.ink, .3, 5); fs(g, R(-12, -130, 24, 272), C.gold, -1, 0, C.goldD, .55, 5);
    poly(g, circ(24, 0, -140, 22), C.gold); fs(g, R(-180, -125, 360, 16), C.gold, 0, -1, C.goldD, .5, 5);
    for (const sx of [-1, 1]) { const cx = sx * 165; line(g, [[cx, -110], [cx - 60, 20]], 3, PAL.steelD); line(g, [[cx, -110], [cx + 60, 20]], 3, PAL.steelD); fs(g, ell(30, cx, 20, 80, 26, 0, 3.1416), C.gold, -1, 0, C.goldD, .55, 5); poly(g, R(cx - 80, 14, 160, 8), C.goldD); } } },
  calculator: { w: 260, h: 360, draw: g => {
    const B = rr(-120, -170, 240, 340, 24); fs(g, B, '#3d4148', -1, -1, PAL.ink, .5, 6);
    const S = rr(-95, -145, 190, 70, 8); poly(g, S, '#b8c9a3'); txt(g, '1,875.40', 84, -108, 34, PAL.ink, { font: FONT.type, align: 'right', weight: 'bold' });
    const K = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '0', '.', '=', '+'];
    K.forEach((k, i) => { const x = -95 + (i % 4) * 49, y = -55 + Math.floor(i / 4) * 52; const red = k === '='; poly(g, rr(x, y, 42, 44, 8), red ? PAL.red : (i % 4 === 3 ? PAL.yellow : '#efe9dc')); txt(g, k, x + 21, y + 23, 28, red ? C.white : PAL.ink, { weight: 'bold' }); }); } },
  contract: { w: 290, h: 380, draw: g => {
    const P = [[-130, -175], [80, -175], [130, -125], [130, 175], [-130, 175]]; fs(g, P, C.white, -1, -1, PAL.grey, .3, 6);
    poly(g, [[80, -175], [80, -125], [130, -125]], '#ddd5c4');
    txt(g, 'MORTGAGE', -105, -140, 38, PAL.ink, { align: 'left', weight: 'bold' }); txt(g, 'AGREEMENT', -105, -105, 24, PAL.grey, { align: 'left' });
    for (let y = -70; y < 80; y += 20) poly(g, R(-105, y, (y % 40 ? 190 : 210), 7), 'rgba(29,27,26,.45)');
    line(g, [[-105, 140], [40, 140]], 2, PAL.ink); line(g, [[-100, 128], [-80, 110], [-70, 132], [-50, 112], [-30, 130], [-5, 118], [20, 126]], 4, PAL.blue);
    g.save(); g.translate(80, 110); g.rotate(-.25); g.strokeStyle = PAL.red; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 36, 0, 7); g.stroke(); txt(g, 'OK', 0, 2, 30, PAL.red, { weight: 'bold' }); g.restore(); } },
  receipt: { w: 220, h: 360, draw: g => {
    const P = [[-95, -170], [95, -170]]; for (let i = 0; i <= 10; i++) P.push([95 - i * 19, 170 - (i % 2) * 16]); fs(g, P, C.white, -1, -1, PAL.grey, .25, 6);
    txt(g, 'RECEIPT', 0, -140, 30, PAL.ink, { font: FONT.type, weight: 'bold' });
    for (let y = -100; y < 70; y += 26) { poly(g, R(-75, y, 90, 6), 'rgba(29,27,26,.5)'); poly(g, R(40, y, 35, 6), 'rgba(29,27,26,.5)'); }
    line(g, [[-75, 90], [75, 90]], 2, PAL.ink); txt(g, 'TOTAL', -75, 118, 26, PAL.ink, { font: FONT.type, align: 'left', weight: 'bold' }); txt(g, '$$$', 75, 118, 26, PAL.red, { font: FONT.type, align: 'right', weight: 'bold' }); } },
  chartUp: { w: 360, h: 280, draw: g => {
    const P = R(-170, -130, 340, 260); fs(g, P, PAL.cream, -1, -1, PAL.grey, .2, 6); clip(g, P, () => { for (let x = -150; x < 170; x += 40) line(g, [[x, -130], [x, 130]], 1.5, 'rgba(62,111,182,.35)'); for (let y = -110; y < 130; y += 40) line(g, [[-170, y], [170, y]], 1.5, 'rgba(62,111,182,.35)'); });
    line(g, [[-140, -110], [-140, 105], [150, 105]], 5, PAL.ink); line(g, [[-130, 80], [-80, 50], [-40, 65], [10, 10], [50, 25], [120, -70]], 12, PAL.green);
    poly(g, [[95, -90], [140, -95], [130, -50]], PAL.green); } },
  chartDown: { w: 360, h: 280, draw: g => {
    const P = R(-170, -130, 340, 260); fs(g, P, PAL.cream, -1, -1, PAL.grey, .2, 6); clip(g, P, () => { for (let x = -150; x < 170; x += 40) line(g, [[x, -130], [x, 130]], 1.5, 'rgba(62,111,182,.35)'); for (let y = -110; y < 130; y += 40) line(g, [[-170, y], [170, y]], 1.5, 'rgba(62,111,182,.35)'); });
    line(g, [[-140, -110], [-140, 105], [150, 105]], 5, PAL.ink); line(g, [[-130, -80], [-80, -50], [-40, -65], [10, -10], [50, -25], [120, 60]], 12, PAL.red);
    poly(g, [[95, 75], [140, 85], [132, 38]], PAL.red); } },
  arrowUp: { w: 200, h: 300, draw: g => fs(g, [[0, -140], [90, -30], [38, -30], [38, 140], [-38, 140], [-38, -30], [-90, -30]], PAL.green, -1, -1, PAL.ink, .45, 6) },
  arrowDown: { w: 200, h: 300, draw: g => fs(g, [[0, 140], [90, 30], [38, 30], [38, -140], [-38, -140], [-38, 30], [-90, 30]], PAL.red, -1, -1, PAL.ink, .45, 6) },
  percent: { w: 260, h: 280, draw: g => { poly(g, [[60, -130], [100, -130], [-60, 130], [-100, 130]], PAL.red); for (const [x, y] of [[-60, -75], [60, 75]]) { poly(g, circ(30, x, y, 52), PAL.red); hole(g, circ(30, x, y, 24)); } } },
  safe: { w: 320, h: 330, draw: g => {
    const B = rr(-145, -150, 290, 280, 18); fs(g, B, '#5d6672', -1, -1, PAL.ink, .5, 6); fs(g, rr(-120, -125, 240, 230, 12), '#7b8592', 1, 1, PAL.ink, .35, 6);
    poly(g, circ(36, -20, -10, 56), '#c9ced4'); poly(g, circ(30, -20, -10, 40), '#3d4148'); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.fillStyle = C.white; g.fillRect(-20 + Math.cos(a) * 48 - 2, -10 + Math.sin(a) * 48 - 2, 4, 4); }
    line(g, [[70, -60], [70, 40]], 14, '#c9ced4'); for (const x of [-110, 100]) poly(g, R(x, 130, 30, 20), PAL.ink); } },
  shield: { w: 260, h: 300, draw: g => {
    const S = smooth([[0, -140], [115, -100], [110, 20], [60, 100], [0, 140], [-60, 100], [-110, 20], [-115, -100]], 2); fs(g, S, PAL.blue, -1, -1, PAL.ink, .5, 6);
    line(g, [[-50, 0], [-12, 40], [55, -45]], 22, C.white); } },
  umbrella: { w: 360, h: 340, draw: g => {
    const top = [[-165, -10]]; for (let i = 0; i <= 40; i++) { const a = 3.1416 + i / 40 * 3.1416; top.push([Math.cos(a) * 165, -10 + Math.sin(a) * 140]); }
    for (let k = 4; k >= 0; k--) top.push([-165 + k * 66 + 33, 8]), top.push([-165 + k * 66, -10]);
    poly(g, top, PAL.red); clip(g, top, () => { for (let k = 0; k < 5; k += 2) poly(g, [[0, -150], [-165 + k * 66, 20], [-165 + (k + 1) * 66, 20]], C.white); }); shade(g, top, -1, -1, PAL.ink, 6, .35);
    line(g, [[0, -150], [0, 140], [-8, 158], [-30, 160], [-40, 140]], 10, PAL.ink); } },
  hourglass: { w: 220, h: 330, draw: g => {
    poly(g, R(-95, -160, 190, 24), C.wood); poly(g, R(-95, 136, 190, 24), C.wood); for (const x of [-85, 75]) fs(g, R(x, -136, 10, 272), C.woodD, -1, 0, PAL.ink, .3, 4);
    const Gt = [[-65, -136], [65, -136], [8, 0], [-8, 0]], Gb = [[-8, 0], [8, 0], [65, 136], [-65, 136]];
    poly(g, Gt, C.glass); poly(g, Gb, C.glass); poly(g, [[-30, -60], [30, -60], [6, -2], [-6, -2]], C.gold); poly(g, [[-60, 136], [60, 136], [30, 80], [-30, 80]], C.gold); line(g, [[0, 0], [0, 85]], 3, C.gold); } },
  calendar: { w: 300, h: 320, draw: g => {
    const B = R(-135, -120, 270, 260); fs(g, B, C.white, -1, -1, PAL.grey, .3, 6); poly(g, R(-135, -120, 270, 64), PAL.red); txt(g, 'MONTHLY', 0, -86, 40, C.white, { weight: 'bold' });
    for (const x of [-80, 80]) { poly(g, rr(x - 9, -142, 18, 44, 8), PAL.steelD); }
    for (let i = 0; i < 20; i++) { const x = -110 + (i % 5) * 52, y = -40 + Math.floor(i / 5) * 44; txt(g, String(i + 1), x + 18, y + 16, 26, i === 0 ? PAL.red : PAL.ink, { font: FONT.type, weight: 'bold' }); }
    g.strokeStyle = PAL.red; g.lineWidth = 4; g.beginPath(); g.arc(-92, -24, 22, 0, 7); g.stroke(); } },
  magnifier: { w: 320, h: 320, draw: g => {
    line(g, [[50, 50], [135, 135]], 34, C.woodD); line(g, [[50, 50], [80, 80]], 30, PAL.steelD);
    poly(g, circ(48, -30, -30, 105), PAL.ink); fs(g, circ(48, -30, -30, 88), '#dcecf5', 1, 1, PAL.blue, .35, 6); poly(g, smooth([[-85, -50], [-70, -85], [-40, -100], [-55, -75]], 2), C.white); } },
  briefcase: { w: 360, h: 280, draw: g => {
    g.save(); g.lineWidth = 18; g.strokeStyle = C.woodD; g.beginPath(); g.moveTo(-55, -80); g.lineTo(-55, -110); g.lineTo(55, -110); g.lineTo(55, -80); g.stroke(); g.restore();
    const B = rr(-165, -85, 330, 210, 18); fs(g, B, '#7b4a28', -1, -1, PAL.ink, .5, 6); poly(g, R(-165, -10, 330, 12), '#5a3419');
    for (const x of [-90, 70]) poly(g, rr(x, -22, 22, 36, 4), C.gold); } },
  laptop: { w: 420, h: 300, draw: g => {
    const Sc = rr(-150, -135, 300, 200, 12); poly(g, Sc, '#2b2e34'); const In = R(-135, -120, 270, 170); poly(g, In, '#eaf2f7');
    for (let i = 0; i < 5; i++) { const h = [40, 70, 55, 95, 130][i]; poly(g, R(-110 + i * 48, 40 - h, 32, h), i === 4 ? PAL.green : PAL.blue); }
    fs(g, [[-185, 65], [185, 65], [205, 100], [-205, 100]], '#c3c8ce', -1, -1, C.steelD, .4, 5); poly(g, R(-40, 70, 80, 8), '#8b9099'); } },
  phone: { w: 200, h: 340, draw: g => {
    poly(g, rr(-85, -160, 170, 320, 24), '#25272c'); const S = R(-72, -130, 144, 260); poly(g, S, '#eef3f6');
    poly(g, R(-60, -115, 120, 40), PAL.blue); txt(g, '$2,140', 0, -95, 30, C.white, { weight: 'bold' });
    for (let i = 0; i < 6; i++) poly(g, rr(-60 + (i % 3) * 42, -55 + Math.floor(i / 3) * 44, 34, 34, 8), [PAL.green, PAL.yellow, PAL.red, PAL.teal, PAL.pink, PAL.blue][i]);
    for (let y = 50; y < 120; y += 18) poly(g, R(-60, y, 120, 8), 'rgba(29,27,26,.3)'); } },
  tag: { w: 300, h: 200, draw: g => {
    const P = [[-130, -10], [-80, -80], [130, -80], [130, 80], [-80, 80], [-130, 10]]; fs(g, P, PAL.yellow, -1, -1, C.goldD, .45, 6); hole(g, circ(20, -88, 0, 13));
    line(g, [[-88, 0], [-130, -30], [-145, -60]], 3, PAL.ink); } },
  stamp: { w: 300, h: 300, draw: g => { poly(g, circ(48, 0, 0, 130), PAL.red); hole(g, circ(48, 0, 0, 115)); poly(g, circ(48, 0, 0, 100), PAL.red); hole(g, circ(48, 0, 0, 92)); txt(g, 'APPROVED', 0, 4, 34, PAL.red, { weight: 'bold' }); } },
  // ===== people =====
  person: { w: 240, h: 300, draw: g => figure(g) },
  man: { w: 240, h: 300, draw: g => figure(g, { suit: PAL.blue, shirt: C.white, hair: 'short', hc: '#4a2f1d' }) },
  woman: { w: 260, h: 300, draw: g => figure(g, { suit: PAL.red, hair: 'long', hc: '#5a3318', skin: '#e0ad84' }) },
  banker: { w: 240, h: 300, draw: g => figure(g, { suit: C.navy, shirt: C.white, tie: PAL.red, hair: 'bald', hc: PAL.grey, skin: '#c98f63' }) },
  kid: { w: 170, h: 220, draw: g => { g.translate(0, 10); figure(g, { suit: PAL.yellow, hair: 'short', hc: '#2a1a10', skin: '#b97a50', s: .68 }); } },
  family: { w: 520, h: 330, draw: g => {
    g.save(); g.translate(-150, 0); figure(g, { suit: PAL.blue, shirt: C.white, hc: '#4a2f1d' }); g.restore();
    g.save(); g.translate(150, 0); figure(g, { suit: PAL.red, hair: 'long', hc: '#5a3318', skin: '#e0ad84' }); g.restore();
    g.save(); g.translate(0, 50); figure(g, { suit: PAL.yellow, hc: '#2a1a10', skin: '#c98f63', s: .7 }); g.restore(); } },
  // ===== misc (originals kept) =====
  bicycle: { w: 380, h: 230, draw: g => {
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const cx of [-115, 115]) { g.lineWidth = 16; g.strokeStyle = PAL.ink; g.beginPath(); g.arc(cx, 45, 68, 0, 7); g.stroke(); g.lineWidth = 3; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.beginPath(); g.moveTo(cx, 45); g.lineTo(cx + Math.cos(a) * 62, 45 + Math.sin(a) * 62); g.stroke(); } }
    g.strokeStyle = PAL.red; g.lineWidth = 14; g.beginPath(); g.moveTo(-115, 45); g.lineTo(-30, -45); g.lineTo(80, -45); g.lineTo(115, 45); g.moveTo(-115, 45); g.lineTo(5, 45); g.lineTo(-30, -45); g.moveTo(5, 45); g.lineTo(80, -45); g.stroke();
    g.strokeStyle = PAL.ink; g.lineWidth = 10; g.beginPath(); g.moveTo(80, -45); g.lineTo(70, -90); g.lineTo(110, -98); g.moveTo(-30, -45); g.lineTo(-40, -70); g.stroke(); g.fillStyle = PAL.ink; g.fillRect(-66, -82, 52, 14); } },
  skyline: { w: 560, h: 330, draw: g => {
    const B = [[-280, -60, 70, 225, PAL.blue], [-205, -150, 80, 315, PAL.cream], [-118, -90, 66, 255, PAL.teal], [-45, -200, 95, 365, PAL.grey], [56, -120, 70, 285, PAL.cream], [132, -170, 75, 335, PAL.blue], [212, -80, 68, 245, PAL.teal]];
    for (const [x, y, w, h, c] of B) { const P = R(x, y, w, h); poly(g, P, c); shade(g, P, -1, -.2, PAL.ink, 6, .45);
      g.fillStyle = 'rgba(29,27,26,.85)'; for (let yy = y + 14; yy < y + h - 14; yy += 22) for (let xx = x + 10; xx < x + w - 14; xx += 18) g.fillRect(xx, yy, 8, 11); }
    g.fillStyle = PAL.ink; g.fillRect(-36, -238, 6, 40); } },
  car: { w: 380, h: 190, draw: g => {
    const body = smooth([[-175, 45], [-178, 0], [-125, -18], [-80, -75], [70, -75], [118, -18], [175, -5], [178, 45]], 1); fs(g, body, PAL.blue, -1, -1, PAL.ink, .55, 6);
    poly(g, [[-70, -62], [-5, -62], [-5, -20], [-108, -20]], C.glass); poly(g, [[8, -62], [62, -62], [98, -20], [8, -20]], C.glass);
    poly(g, R(150, 0, 22, 14), C.gold); poly(g, R(-176, 2, 16, 14), PAL.red);
    for (const cx of [-100, 102]) { poly(g, circ(30, cx, 45, 38), PAL.ink); poly(g, circ(24, cx, 45, 16), PAL.grey); } } },
  bulb: { w: 200, h: 270, draw: g => {
    const glass = circ(40, 0, -30, 85); fs(g, glass, PAL.yellow, -1, -1, '#b07a0a', .6, 6);
    line(g, [[-20, 20], [-20, -30], [0, -50], [20, -30], [20, 20]], 4, C.goldD);
    g.fillStyle = PAL.grey; g.fillRect(-42, 50, 84, 60); g.fillStyle = PAL.ink; for (let i = 0; i < 4; i++) g.fillRect(-42, 56 + i * 14, 84, 4); } },
  globe: { w: 260, h: 260, draw: g => { const c = circ(48, 0, 0, 120); poly(g, c, PAL.blue); clip(g, c, () => { g.fillStyle = PAL.green; g.beginPath(); g.ellipse(-30, -30, 60, 40, .4, 0, 7); g.ellipse(50, 40, 45, 55, -.3, 0, 7); g.fill(); }); shade(g, c, -1, -1, PAL.ink, 6, .55); } },
  clock: { w: 230, h: 230, draw: g => { const c = circ(48, 0, 0, 105); poly(g, c, PAL.cream); g.strokeStyle = PAL.ink; g.lineWidth = 12; g.beginPath(); g.arc(0, 0, 100, 0, 7); g.stroke(); g.lineWidth = 9; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -70); g.moveTo(0, 0); g.lineTo(50, 22); g.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.fillStyle = PAL.ink; g.fillRect(Math.cos(a) * 82 - 4, Math.sin(a) * 82 - 4, 8, 8); } } },
  chart: { w: 300, h: 230, draw: g => { g.fillStyle = PAL.cream; g.fillRect(-140, -105, 280, 210); const H = [.3, .5, .45, .75, .95]; H.forEach((h, i) => { const P = R(-115 + i * 50, 90 - h * 170, 35, h * 170); poly(g, P, i === 4 ? PAL.red : PAL.teal); shade(g, P, -1, 0, PAL.ink, 5, .4); }); } },
};

export const OBJECT_LIST = {
  money: ['dollar', 'bills', 'cash', 'cashpile', 'coin', 'coins', 'moneybag', 'piggy', 'wallet', 'card'],
  home: ['house', 'house2', 'key', 'forsale', 'sold', 'truck', 'box', 'sofa', 'plant', 'hammer'],
  finance: ['padlock', 'padlockOpen', 'bank', 'scale', 'calculator', 'contract', 'receipt', 'chartUp', 'chartDown', 'arrowUp', 'arrowDown', 'percent', 'safe', 'shield', 'umbrella', 'hourglass', 'calendar', 'magnifier', 'tag', 'stamp'],
  office: ['briefcase', 'laptop', 'phone', 'clock', 'chart', 'bulb', 'globe'],
  people: ['person', 'man', 'woman', 'banker', 'kid', 'family'],
  places: ['skyline', 'car', 'bicycle'],
};
