// Paper Collage object sheet: every cut-out in icons.js, 12 per board (t = board index)
import { PAL, FONT, sheet, rect, cutout, place, slip, tape } from './collage.js';
import { ICONS, OBJECT_LIST } from './icons.js';
const cv = document.getElementById('cv'), W = cv.width = innerWidth, H = cv.height = innerHeight, g = cv.getContext('2d');
const spr = k => cutout(k, ICONS[k].w, ICONS[k].h, ICONS[k].draw, { margin: 11, seed: k.length });
const ALL = Object.values(OBJECT_LIST).flat(), BG = [PAL.teal, PAL.yellow, PAL.blue, PAL.red, PAL.cream];
window.DUR = Math.ceil(ALL.length / 12);
window.render = t => {
  const b = Math.floor(t); g.setTransform(W / 1920, 0, 0, H / 1080, 0, 0);
  g.fillStyle = BG[b % 5]; g.fillRect(0, 0, 1920, 1080);
  sheet(g, rect(30, 30, 1860, 1020), PAL.cream, { seed: 3 + b, amp: 12 });
  ALL.slice(b * 12, b * 12 + 12).forEach((k, i) => {
    const cx = 200 + (i % 4) * 505, cy = 200 + Math.floor(i / 4) * 340, o = ICONS[k], s = Math.min(1, 260 / o.w, 240 / o.h);
    place(g, spr(k), cx, cy - 10, { rot: ((i * 37) % 7 - 3) * .012, scale: s, lift: .5 });
    slip(g, k, cx, cy + 135, { size: 30, font: FONT.type, bg: '#fff', seed: i + b * 20, rot: ((i * 13) % 5 - 2) * .01 });
  });
};
window.READY = true;
