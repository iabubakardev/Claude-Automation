// Paper Collage style frame: "How the bicycle built the city"
import { PAL, FONT, sheet, rect, cutout, place, tape, slip, ransom, clipping, marker, halftone } from './collage.js';
import { ICONS } from './icons.js';
const cv = document.getElementById('cv'), W = cv.width = innerWidth, H = cv.height = innerHeight, g = cv.getContext('2d');
const spr = k => cutout(k, ICONS[k].w, ICONS[k].h, ICONS[k].draw, { margin: 11, seed: k.length });
window.DUR = 1;
window.render = () => {
  g.setTransform(W / 1920, 0, 0, H / 1080, 0, 0);
  g.fillStyle = PAL.teal; g.fillRect(0, 0, 1920, 1080);
  sheet(g, rect(-40, -40, 1500, 900), PAL.yellow, { seed: 2, amp: 14 });
  sheet(g, rect(1180, 520, 820, 620), PAL.red, { seed: 5, amp: 12 });
  sheet(g, rect(-60, 860, 1300, 300), PAL.cream, { seed: 9, amp: 10 });
  clipping(g, 300, 360, 330, 420, { title: 'CITY NEWS 1890', rot: -.07, seed: 4, photo: (x, y) => .35 + .3 * Math.sin(x * .04) * Math.cos(y * .05) });
  tape(g, 300, 160, 130, -.15, 3);
  place(g, spr('skyline'), 1150, 420, { rot: .02, scale: 1.05, lift: .5 });
  place(g, spr('person'), 300, 690, { rot: -.05, scale: .8, lift: .6 });
  place(g, spr('bicycle'), 820, 720, { rot: -.04, scale: 1.25, lift: .9 });
  marker(g, 'circle', 820, 720, 2.1, 1, PAL.red);
  slip(g, 'HOW THE BICYCLE', 960, 120, { size: 96, rot: -.02, seed: 11 });
  slip(g, 'BUILT THE CITY', 1010, 235, { size: 96, rot: .015, bg: PAL.ink, color: '#fff', seed: 12 });
  ransom(g, '1,000,000', 1520, 860, { size: 92, seed: 21 });
  slip(g, 'bikes sold in one year', 1530, 975, { size: 40, font: FONT.type, bg: '#ffffff', seed: 22, rot: -.02 });
  tape(g, 1660, 790, 110, .4, 8);
};
window.READY = true;
