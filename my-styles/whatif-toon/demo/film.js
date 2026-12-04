// Reference style · test film (20 s): "The Snack Machine". A hallway vending machine eats a coin; the hero spots why.
import * as THREE from 'three';
import { makePost } from '/core/three/post.js';
import { clamp, lerp, ss, eo, mulberry } from '/core/lib.js';
import { makePerson, SKIN, HOODIE } from './cast.js';
import { room, hazardPost, lockers, vendingMachine, sign, lights } from './set.js';
import { callout, dayStamp, speech, toScreen } from './overlay.js';

const W = innerWidth, H = innerHeight, SC = W / 1920;
export const DUR = 20;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const ov = document.getElementById('ov'); ov.width = W; ov.height = H; const g = ov.getContext('2d');

const scene = new THREE.Scene(); scene.background = new THREE.Color('#d9d4c6');
const camera = new THREE.PerspectiveCamera(38, W / H, .05, 80);
const post = makePost(renderer, scene, camera, W, H, { ssaa: 2, ao: true, aoRadius: .6, aoThickness: .5, aoAmt: .8 });
post.dof.aper = 2.0; post.dof.maxCoc = 6;
post.bloom.strength = .12; post.bloom.threshold = 1.2;
post.vig.uniforms.amt.value = .42; post.vig.uniforms.warm.value = .25; post.vig.uniforms.contrast.value = .05; post.vig.uniforms.sat.value = .92;

lights(scene);
room(scene, { w: 14, d: 12, h: 3.4, band: 1.0, lights: 3 });
const BZ = -5.95;
lockers(scene, -6.8, -1.2, BZ); lockers(scene, 1.4, 6.8, BZ);
const vm = vendingMachine(scene, .1, BZ + .42);
hazardPost(scene, -1.0, BZ + .08, 3.4, .22); hazardPost(scene, 1.2, BZ + .08, 3.4, .22);
sign(scene, 2.4, 2.5, BZ + .02, { w: .6, h: .3, draw: (c, w, h) => { c.fillStyle = '#2f8a57'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = 'bold 30px Arial'; c.textAlign = 'center'; c.fillText('EXIT', w / 2, h / 2 + 11); } });
sign(scene, -3.2, 2.45, BZ + .02, { w: .9, h: .4, draw: (c, w, h) => { c.fillStyle = '#f6f1e2'; c.fillRect(0, 0, w, h); c.fillStyle = '#c0392b'; c.font = 'bold 26px Arial'; c.textAlign = 'center'; c.fillText('NO RUNNING', w / 2, h / 2 + 9); } });

// cast
const hero = makePerson({ skin: SKIN[0], hoodie: HOODIE.hero, pants: '#23293a' });
hero.root.position.set(1.55, 0, -3.3); hero.root.rotation.y = -.75; scene.add(hero.root);
const kid = makePerson({ skin: SKIN[3], hoodie: HOODIE.red, hair: 'bun', hairColor: '#5a3a22' });     // the one who lost the coin
kid.root.position.set(-.62, 0, -4.6); kid.root.rotation.y = Math.PI * .92; scene.add(kid.root);
const crowd = [];
const CLEAR = [[.6, -2.2, 1.1], [-1.2, -2.15, 1.1], [-.9, -2.9, .7], [-.6, -3.6, .7], [-.3, -4.3, .6], [1.1, -3.9, .7]];
const R = mulberry(19), HC = [HOODIE.teal, HOODIE.green, HOODIE.orange, HOODIE.blue, HOODIE.slate, HOODIE.plum];
for (let i = 0; i < 26; i++) {
  const x = -4.6 + R() * 9, z = -5.2 + R() * 3.3;
  if (Math.abs(x - .1) < 1.0 && z < -3.6) continue;
  if (Math.hypot(x - 1.55, z + 3.3) < .8) continue;
  if (CLEAR.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r)) continue;
  const hat = ['beanie', 'cap', null, null][Math.floor(R() * 4)];
  const p = makePerson({ skin: SKIN[Math.floor(R() * SKIN.length)], hoodie: HC[Math.floor(R() * HC.length)], hat, hatColor: HC[Math.floor(R() * HC.length)], hair: hat ? null : ['curly', 'bun', 'short'][Math.floor(R() * 3)] });
  p.root.position.set(x, 0, z); p.root.rotation.y = Math.atan2(.1 - x, BZ + .4 - z) + (R() - .5) * .5; scene.add(p.root);
  p.seed = R() * 100; crowd.push(p);
}
// the hero's tapping hand for the insert (a sleeve and a hand)
const handRig = new THREE.Group(); scene.add(handRig);
{
  const sl = new THREE.Mesh(new THREE.CylinderGeometry(.042, .046, .36, 12), new THREE.MeshStandardMaterial({ color: HOODIE.hero, roughness: .85 }));
  sl.rotation.z = Math.PI / 2; sl.position.x = .18; handRig.add(sl);
  const hd = new THREE.Mesh(new THREE.SphereGeometry(.065, 16, 12), new THREE.MeshStandardMaterial({ color: SKIN[0], roughness: .55 })); handRig.add(hd);
}
// falling snacks: indices that drop, with start times
const DROPS = [[1, 13.0], [6, 13.15], [9, 13.3], [12, 13.45], [3, 13.6], [14, 13.75], [5, 13.9]];
const home = vm.snacks.map(s => s.position.clone());

// ---- helpers ----
const blinkAt = (t, seed) => { const per = 2.6 + (seed % 1.7), ph = (t + seed) % per; return ph < .12 ? Math.sin(ph / .12 * Math.PI) : 0; };
function idle(p, t, seed, extra = {}) {
  p.set({ look: extra.look ?? [Math.sin(t * .7 + seed) * .3, .1], blink: blinkAt(t, seed), bob: Math.abs(Math.sin(t * 1.6 + seed)) * .012,
    headY: extra.headY ?? Math.sin(t * .5 + seed) * .15, headX: extra.headX ?? 0, armL: extra.armL ?? [-.12], armR: extra.armR ?? [.12],
    brow: extra.brow ?? 'flat', mouth: extra.mouth ?? 'smile' });
}

// ---- shots: [t0, t1, camFrom, camTo, lookFrom, lookTo, focus] ----
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const SHOTS = [
  [0, 5.0, V(-3.4, 1.7, 1.2), V(-2.6, 1.55, -.2), V(.2, 1.1, -5.2), V(.2, 1.15, -5.3), 5.5],      // wide, slow push
  [5.0, 8.5, V(.55, 1.4, -2.15), V(.65, 1.38, -2.3), V(1.55, 1.3, -3.3), V(1.55, 1.32, -3.3), 1.2], // hero close-up
  [8.5, 12.5, V(1.35, 1.2, -3.75), V(1.25, 1.18, -3.95), V(.35, 1.05, -5.15), V(.35, 1.05, -5.15), 1.3],     // insert: coin slot
  [12.5, 17.0, V(-1.3, 1.3, -2.0), V(-1.1, 1.3, -2.3), V(.0, .9, -5.2), V(.05, .95, -5.2), 3.0],    // medium: snacks fall, crowd cheers
  [17.0, 20.0, V(-2.6, 1.6, .2), V(-3.6, 1.9, 1.6), V(.3, 1.0, -4.8), V(.3, 1.0, -4.9), 5.5],       // pull back
];
const shotAt = t => SHOTS.find(s => t >= s[0] && t < s[1]) || SHOTS[SHOTS.length - 1];

export function render(t) {
  const sh = shotAt(t), u = ss(clamp((t - sh[0]) / (sh[1] - sh[0])));
  camera.position.lerpVectors(sh[2], sh[3], u); camera.lookAt(new THREE.Vector3().lerpVectors(sh[4], sh[5], u));
  post.dof.focus = sh[6];

  // crowd: idle, then cheer at 13.6
  for (const p of crowd) {
    const ch = eo(clamp((t - 13.6 - (p.seed % .4)) / .3));
    idle(p, t, p.seed, { armL: [lerp(-.12, -2.6, ch)], armR: [lerp(.12, 2.6, ch)], mouth: ch > .5 ? 'o' : 'smile', brow: ch > .5 ? 'up' : 'flat', look: [.0, .2 + .2 * ch] });
    p.body.position.y += ch * Math.abs(Math.sin(t * 9 + p.seed)) * .06;
  }
  // the kid: presses the button (0.8–2.2), then turns to us, then cheers
  {
    const press = Math.sin(clamp((t - .8) / 1.4) * Math.PI);
    const ch = eo(clamp((t - 13.5) / .3));
    kid.root.rotation.y = lerp(Math.PI * .92, -.55, eo(clamp((t - 13.2) / .5)));
    idle(kid, t, 3, { armR: [lerp(.12, .35, press) + lerp(0, 2.5, ch), -1.5 * press], armL: [lerp(-.12, -2.5, ch)], brow: t > 2.2 && t < 13.5 ? 'angry' : 'up', mouth: t > 2.2 && t < 13.5 ? 'o' : 'smile', headY: t > 2.3 && t < 13 ? Math.PI * .55 : 0 });
  }
  // the hero: looks at the machine, eyes scan in the close-up, then a calm nod
  {
    const scan = t > 5.4 && t < 8.3 ? Math.sin((t - 5.4) * 2.4) * .9 : -.3;
    idle(hero, t, 7, { look: [scan, .15], headY: -.25, brow: t > 6.8 ? 'up' : 'flat', mouth: t > 15 ? 'smile' : 'flat' });
  }
  // the insert hand: enters 9.6, taps at 11.0 and 11.35, leaves 12.2
  {
    const s = vm.slotW(); const inn = eo(clamp((t - 9.6) / .6)) - eo(clamp((t - 12.1) / .4));
    const tap = Math.max(0, Math.sin(clamp((t - 10.9) / .25) * Math.PI)) + Math.max(0, Math.sin(clamp((t - 11.3) / .25) * Math.PI));
    handRig.position.set(s.x + .1 + lerp(.6, .06, inn) + tap * .05, s.y + .02, s.z + .08);
    handRig.visible = t > 9.4 && t < 12.6;
  }
  // snacks fall
  for (const [i, t0] of DROPS) {
    const sn = vm.snacks[i], h = home[i], k = clamp(t - t0, 0, 2);
    const yFloor = .38; let y = h.y - 4.9 * k * k; if (y < yFloor) y = yFloor;
    sn.position.set(h.x, y, h.z + (y <= yFloor ? .12 : 0)); sn.rotation.z = y <= yFloor ? .3 * (i % 2 ? 1 : -1) : k * 2;
  }

  post.composer.render();

  // ---- overlay ----
  g.clearRect(0, 0, W, H);
  if (t >= .4) dayStamp(g, 'MONDAY', { p: (t - .4) / .3 });
  if (sh === SHOTS[0]) {
    const hd = kid.head.getWorldPosition(new THREE.Vector3()).add(V(0, .34, 0)); const [x, y] = toScreen(hd, camera, W, H);
    if (t > 2.4) speech(g, ['It ate my', 'quarter!'], x + 40 * SC, y - 120 * SC, x, y, { p: (t - 2.4) / 1.0 });
  }
  if (sh === SHOTS[2]) {
    const [x, y] = toScreen(vm.slotW(), camera, W, H);
    callout(g, 'COIN SLOT: BENT 2 mm', x - 760 * SC, y - 260 * SC, x, y, { p: (t - 8.9) / .6 });
  }
  if (sh === SHOTS[3]) {
    const [x, y] = toScreen(vm.trayW(), camera, W, H);
    if (t > 14.0) callout(g, 'SNACKS: 7', x + 260 * SC, y + 150 * SC, x, y, { p: (t - 14.0) / .6 });
    const hd = kid.head.getWorldPosition(new THREE.Vector3()).add(V(.1, .36, 0)); const [hx, hy] = toScreen(hd, camera, W, H);
    if (t > 14.6) speech(g, ['LEGEND.'], hx + 170 * SC, hy - 120 * SC, hx + 30 * SC, hy, { p: (t - 14.6) / .8 });
  }
}

export const EV = [
  { t: .4, type: 'stamp' }, { t: 1.5, type: 'button' }, { t: 1.75, type: 'button' }, { t: 2.0, type: 'buzz' }, { t: 2.4, type: 'pop' },
  { t: 5.0, type: 'cut' }, { t: 8.5, type: 'cut' }, { t: 8.9, type: 'tag' }, { t: 11.0, type: 'tap' }, { t: 11.35, type: 'tap' },
  { t: 11.6, type: 'whirr' }, { t: 12.5, type: 'cut' }, ...DROPS.map(([, t0]) => ({ t: t0 + .55, type: 'clunk' })),
  { t: 13.6, type: 'cheer' }, { t: 14.0, type: 'tag' }, { t: 14.6, type: 'pop' }, { t: 17.0, type: 'cut' },
];
