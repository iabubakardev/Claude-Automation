// Paper Collage · cut-out subjects drawn in code (origin at centre). Each fills its silhouette in flat ink + halftone shading.
import { PAL, halftone } from './collage.js';
const poly = (g, P, fill) => { g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (const p of P.slice(1)) g.lineTo(p[0], p[1]); g.closePath(); g.fillStyle = fill; g.fill(); return P; };
const circ = (n, cx, cy, r) => Array.from({ length: n }, (_, i) => [cx + Math.cos(i / n * 6.283) * r, cy + Math.sin(i / n * 6.283) * r]);
const shade = (g, P, lx = -1, ly = -1, color = PAL.ink, cell = 6, k = .55) => {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of P) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  halftone(g, P, (x, y) => k * (((x - x0) / (x1 - x0 || 1)) * -lx + ((y - y0) / (y1 - y0 || 1)) * -ly + (lx < 0 ? 1 : 0) * 0) - .1, { cell, color });
};

export const ICONS = {
  bicycle: { w: 380, h: 230, draw: g => {
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const cx of [-115, 115]) { g.lineWidth = 16; g.strokeStyle = PAL.ink; g.beginPath(); g.arc(cx, 45, 68, 0, 7); g.stroke(); g.lineWidth = 3; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.beginPath(); g.moveTo(cx, 45); g.lineTo(cx + Math.cos(a) * 62, 45 + Math.sin(a) * 62); g.stroke(); } }
    g.strokeStyle = PAL.red; g.lineWidth = 14; g.beginPath(); g.moveTo(-115, 45); g.lineTo(-30, -45); g.lineTo(80, -45); g.lineTo(115, 45); g.moveTo(-115, 45); g.lineTo(5, 45); g.lineTo(-30, -45); g.moveTo(5, 45); g.lineTo(80, -45); g.stroke();
    g.strokeStyle = PAL.ink; g.lineWidth = 10; g.beginPath(); g.moveTo(80, -45); g.lineTo(70, -90); g.lineTo(110, -98); g.moveTo(-30, -45); g.lineTo(-40, -70); g.stroke(); g.fillStyle = PAL.ink; g.fillRect(-66, -82, 52, 14); } },
  skyline: { w: 560, h: 330, draw: g => {
    const B = [[-280, -60, 70, 225, PAL.blue], [-205, -150, 80, 315, PAL.cream], [-118, -90, 66, 255, PAL.teal], [-45, -200, 95, 365, PAL.grey], [56, -120, 70, 285, PAL.cream], [132, -170, 75, 335, PAL.blue], [212, -80, 68, 245, PAL.teal]];
    for (const [x, y, w, h, c] of B) { const P = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; poly(g, P, c); shade(g, P, -1, -.2, PAL.ink, 6, .45);
      g.fillStyle = 'rgba(29,27,26,.85)'; for (let yy = y + 14; yy < y + h - 14; yy += 22) for (let xx = x + 10; xx < x + w - 14; xx += 18) g.fillRect(xx, yy, 8, 11); }
    g.fillStyle = PAL.ink; g.fillRect(-36, -238, 6, 40); } },
  person: { w: 240, h: 300, draw: g => {
    const body = [[-110, 150], [-100, 60], [-60, 25], [60, 25], [100, 60], [110, 150]]; poly(g, body, PAL.teal); shade(g, body, -1, -1, PAL.ink, 6, .6);
    g.fillStyle = '#c98f63'; g.fillRect(-22, -10, 44, 40);
    const head = circ(40, 0, -60, 62); poly(g, head, '#c98f63'); shade(g, head, -1, -1, '#6b3f25', 5, .7);
    const hair = [[-62, -66], [-58, -110], [-20, -128], [30, -126], [62, -100], [62, -70], [40, -92], [-30, -96]]; poly(g, hair, PAL.ink); } },
  car: { w: 360, h: 170, draw: g => {
    const body = [[-170, 40], [-170, -5], [-120, -15], [-80, -70], [70, -70], [115, -15], [170, -5], [170, 40]]; poly(g, body, PAL.blue); shade(g, body, -1, -1, PAL.ink, 6, .6);
    poly(g, [[-70, -60], [-5, -60], [-5, -18], [-105, -18]], '#cfe3ef'); poly(g, [[8, -60], [62, -60], [95, -18], [8, -18]], '#cfe3ef');
    for (const cx of [-95, 100]) { g.fillStyle = PAL.ink; g.beginPath(); g.arc(cx, 42, 36, 0, 7); g.fill(); g.fillStyle = PAL.grey; g.beginPath(); g.arc(cx, 42, 14, 0, 7); g.fill(); } } },
  bulb: { w: 200, h: 270, draw: g => {
    const glass = circ(40, 0, -30, 85); poly(g, glass, PAL.yellow); shade(g, glass, -1, -1, '#b07a0a', 6, .6);
    g.fillStyle = PAL.grey; g.fillRect(-42, 50, 84, 60); g.fillStyle = PAL.ink; for (let i = 0; i < 4; i++) g.fillRect(-42, 56 + i * 14, 84, 4); } },
  coin: { w: 220, h: 220, draw: g => { const c = circ(48, 0, 0, 100); poly(g, c, PAL.yellow); shade(g, c, -1, -1, '#9a6a08', 6, .7); g.strokeStyle = '#9a6a08'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 80, 0, 7); g.stroke(); g.fillStyle = '#7a5206'; g.font = 'bold 110px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', 0, 6); } },
  globe: { w: 260, h: 260, draw: g => { const c = circ(48, 0, 0, 120); poly(g, c, PAL.blue); g.fillStyle = PAL.green; g.beginPath(); g.ellipse(-30, -30, 60, 40, .4, 0, 7); g.ellipse(50, 40, 45, 55, -.3, 0, 7); g.fill(); shade(g, c, -1, -1, PAL.ink, 6, .55); } },
  clock: { w: 230, h: 230, draw: g => { const c = circ(48, 0, 0, 105); poly(g, c, PAL.cream); g.strokeStyle = PAL.ink; g.lineWidth = 12; g.beginPath(); g.arc(0, 0, 100, 0, 7); g.stroke(); g.lineWidth = 9; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -70); g.moveTo(0, 0); g.lineTo(50, 22); g.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.fillStyle = PAL.ink; g.fillRect(Math.cos(a) * 82 - 4, Math.sin(a) * 82 - 4, 8, 8); } } },
  house: { w: 260, h: 250, draw: g => { const wall = [[-100, -20], [100, -20], [100, 110], [-100, 110]]; poly(g, wall, PAL.cream); shade(g, wall, -1, -.3, PAL.ink, 6, .4); poly(g, [[-125, -10], [0, -115], [125, -10]], PAL.red); g.fillStyle = PAL.ink; g.fillRect(-25, 40, 50, 70); g.fillStyle = PAL.blue; g.fillRect(-80, 10, 40, 36); g.fillRect(40, 10, 40, 36); } },
  chart: { w: 300, h: 230, draw: g => { g.fillStyle = PAL.cream; g.fillRect(-140, -105, 280, 210); const H = [.3, .5, .45, .75, .95]; H.forEach((h, i) => { const P = [[-115 + i * 50, 90], [-80 + i * 50, 90], [-80 + i * 50, 90 - h * 170], [-115 + i * 50, 90 - h * 170]]; poly(g, P, i === 4 ? PAL.red : PAL.teal); shade(g, P, -1, 0, PAL.ink, 5, .4); }); } },
};
