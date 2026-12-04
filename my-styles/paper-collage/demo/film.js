// Paper Collage test film (20 s, 1920x1080): "How the bicycle built the city"
import { PAL, FONT, sheet, rect, cutout, place, tape, slip, ransom, clipping, marker, twos, jitter } from './collage.js';
import { ICONS } from './icons.js';
const cv = document.getElementById('cv'), W = cv.width = innerWidth, H = cv.height = innerHeight, g = cv.getContext('2d');
const spr = k => cutout(k, ICONS[k].w, ICONS[k].h, ICONS[k].draw, { margin: 11, seed: k.length });
export const DUR = 20;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, u) => a + (b - a) * u, ss = u => u * u * (3 - 2 * u);
const back = u => { u = clamp(u); const s = 1.9; return 1 + (s + 1) * Math.pow(u - 1, 3) + s * Math.pow(u - 1, 2); };

// a piece arrives at t0 from (dx,dy) over d seconds, on twos, with overshoot and hand jitter while moving
function arrive(t, t0, d = .5) { const tt = twos(t); return tt < t0 ? -1 : back((tt - t0) / d); }
function at(t, t0, x, y, dx, dy, d = .5, seed = 1) {
  const u = arrive(t, t0, d); if (u < 0) return null;
  const moving = twos(t) - t0 < d + .25, [jx, jy, jr] = moving ? jitter(t, seed, 1) : [0, 0, 0];
  return { x: x + dx * (1 - u) + jx, y: y + dy * (1 - u) + jy, r: jr };
}
function slap(t, t0) { const k = Math.floor((twos(t) - t0) * 12); return k < 0 ? -1 : k === 0 ? 1.18 : k === 1 ? 1.05 : 1; }

// camera keys: [t, cx, cy, zoom] on a 1920x1080 board (zoom 1 = whole board)
const CAM = [[0, 760, 300, 1.75], [4.6, 860, 360, 1.45], [5.4, 1010, 540, 1.35], [9.6, 940, 600, 1.4], [10.4, 1580, 830, 1.65], [14.8, 1570, 860, 1.55], [16.0, 960, 540, 1.04], [20, 960, 540, 1.0]];
function cam(t) { let i = 0; while (i < CAM.length - 2 && t >= CAM[i + 1][0]) i++; const a = CAM[i], b = CAM[i + 1], u = ss(clamp((t - a[0]) / (b[0] - a[0]))); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u), Math.exp(lerp(Math.log(a[3]), Math.log(b[3]), u))]; }

export function render(t) {
  const [cx, cy, z] = cam(t), k = W / 1920;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = PAL.teal; g.fillRect(0, 0, W, H);
  g.setTransform(k * z, 0, 0, k * z, W / 2 - k * z * cx, H / 2 - k * z * cy);
  g.fillStyle = PAL.teal; g.fillRect(-400, -300, 2800, 1700);
  sheet(g, rect(-40, -40, 1500, 900), PAL.yellow, { seed: 2, amp: 14 });
  const red = at(t, 10.2, 0, 0, 900, 0, .45, 5); if (red) { g.save(); g.translate(red.x, red.y); sheet(g, rect(1180, 520, 820, 620), PAL.red, { seed: 5, amp: 12 }); g.restore(); }
  const cr = at(t, 15.2, 0, 0, 0, 400, .45, 9); if (cr) { g.save(); g.translate(cr.x, cr.y); sheet(g, rect(-60, 860, 1300, 300), PAL.cream, { seed: 9, amp: 10 }); g.restore(); }
  // clipping slides in, then tape
  const cl = at(t, 1.5, 300, 360, -700, 60, .55, 3); if (cl) clipping(g, cl.x, cl.y, 330, 420, { title: 'CITY NEWS 1890', rot: -.07 + cl.r, seed: 4, photo: (x, y) => .35 + .3 * Math.sin(x * .04) * Math.cos(y * .05) });
  if (twos(t) >= 2.3) tape(g, 300, 160, 130, -.15, 3);
  // skyline rises, bicycle rolls in, marker circles it
  const sk = at(t, 5.4, 1150, 420, 0, 700, .6, 7); if (sk) place(g, spr('skyline'), sk.x, sk.y, { rot: .02 + sk.r, scale: 1.05, lift: .5 });
  const bk = at(t, 6.6, 820, 720, -1300, 0, .7, 8); if (bk) place(g, spr('bicycle'), bk.x, bk.y, { rot: -.04 + bk.r, scale: 1.25, lift: .9 });
  marker(g, 'circle', 820, 720, 2.1, clamp((twos(t) - 8.0) / .6), PAL.red);
  // headline slaps
  let s = slap(t, .4); if (s > 0) { g.save(); g.translate(960, 120); g.scale(s, s); slip(g, 'HOW THE BICYCLE', 0, 0, { size: 96, rot: -.02, seed: 11 }); g.restore(); }
  s = slap(t, .95); if (s > 0) { g.save(); g.translate(1010, 235); g.scale(s, s); slip(g, 'BUILT THE CITY', 0, 0, { size: 96, rot: .015, bg: PAL.ink, color: '#fff', seed: 12 }); g.restore(); }
  // the number, one letter per eighth note, then the slip types out
  if (twos(t) >= 10.8) ransom(g, '1,000,000', 1520, 860, { size: 92, seed: 21, n: Math.floor((twos(t) - 10.8) / .2) + 1 });
  if (twos(t) >= 12.8) { const txt = 'bikes sold in one year', n = Math.min(txt.length, Math.floor((t - 12.8) / .06) + 1); slip(g, txt.slice(0, n), 1530 - (txt.length - n) * 11, 975, { size: 40, font: FONT.type, bg: '#ffffff', seed: 22, rot: -.02 }); }
  if (twos(t) >= 13.9) tape(g, 1660, 790, 110, .4, 8);
  // person pops up, car slides in and gets crossed out
  const pr = at(t, 16.3, 300, 690, 0, 500, .5, 10); if (pr) place(g, spr('person'), pr.x, pr.y, { rot: -.05 + pr.r, scale: .8, lift: .6 });
  const car = at(t, 17.2, 1700, 300, 600, 0, .5, 11); if (car) { place(g, spr('car'), car.x, car.y, { rot: .05 + car.r, scale: .75, lift: .6 }); }
  if (twos(t) >= 18.0) { const p = clamp((twos(t) - 18.0) / .4); g.save(); g.strokeStyle = PAL.red; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(1590, 230); g.lineTo(1590 + 220 * Math.min(1, p * 2), 230 + 140 * Math.min(1, p * 2)); if (p > .5) { g.moveTo(1810, 230); g.lineTo(1810 - 220 * (p - .5) * 2, 230 + 140 * (p - .5) * 2); } g.stroke(); g.restore(); }
}
export const EV = [
  { t: .4, type: 'slap' }, { t: .95, type: 'slap' }, { t: 1.5, type: 'slide' }, { t: 2.3, type: 'tape' }, { t: 5.4, type: 'slide' }, { t: 6.6, type: 'slide' }, { t: 8.0, type: 'marker' },
  { t: 10.2, type: 'slide' }, ...Array.from({ length: 9 }, (_, i) => ({ t: 10.8 + i * .2, type: 'slap' })), { t: 12.8, type: 'type', d: 1.3 }, { t: 13.9, type: 'tape' },
  { t: 15.2, type: 'slide' }, { t: 16.3, type: 'slide' }, { t: 17.2, type: 'slide' }, { t: 18.0, type: 'marker' },
];
