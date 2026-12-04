// Style frame for the reference style: bunker hallway, a dead button, hero + crowd, one callout, a DAY stamp, a bubble.
import * as THREE from 'three';
import { makePost } from '/core/three/post.js';
import { makePerson, SKIN, HOODIE } from './cast.js';
import { room, hazardPost, vaultDoor, controlPanel, beacon, sign, lights } from './set.js';
import { callout, dayStamp, speech, toScreen } from './overlay.js';

const W = innerWidth, H = innerHeight;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const ov = document.getElementById('ov'); ov.width = W; ov.height = H; const g = ov.getContext('2d');

const scene = new THREE.Scene(); scene.background = new THREE.Color('#d9d4c6');
const camera = new THREE.PerspectiveCamera(W > H ? 38 : 58, W / H, .1, 80);
const post = makePost(renderer, scene, camera, W, H, { ssaa: 2, ao: true, aoRadius: .6, aoThickness: .5, aoAmt: .8 });
post.dof.focus = 4.2; post.dof.aper = 2.2; post.dof.maxCoc = 6;
post.bloom.strength = .12; post.bloom.threshold = 1.2;
post.vig.uniforms.amt.value = .42; post.vig.uniforms.warm.value = .25; post.vig.uniforms.contrast.value = .05; post.vig.uniforms.sat.value = .92;

lights(scene);
room(scene, { w: 12, d: 16, h: 3.6, band: 1.05 });
const D = -7.95;
const vault = vaultDoor(scene, 1.6, D, 1.35);
hazardPost(scene, -.35, D + .08); hazardPost(scene, 3.55, D + .08);
const panel = controlPanel(scene, -1.35, 1.35, D + .09);
beacon(scene, 1.6, 3.35, D + .1);
sign(scene, 4.6, 2.1, D + .02, { draw: (c, w, h) => { c.fillStyle = '#f2c230'; c.beginPath(); c.moveTo(w / 2, 14); c.lineTo(w - 14, h - 18); c.lineTo(14, h - 18); c.fill(); c.fillStyle = '#222'; c.font = 'bold 60px Arial'; c.textAlign = 'center'; c.fillText('!', w / 2, h - 30); } });
sign(scene, -3.6, 2.2, D + .02, { w: .5, h: .34, draw: (c, w, h) => { c.fillStyle = '#2f8a57'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = 'bold 28px Arial'; c.textAlign = 'center'; c.fillText('EXIT', w / 2, h / 2 + 10); } });

// caretaker at the panel
const care = makePerson({ adult: true, skin: SKIN[1], hoodie: HOODIE.slate, pants: '#3b4150', hat: 'beanie', hatColor: '#34405e', lanyard: true });
care.root.position.set(-.75, 0, D + .75); care.root.rotation.y = -1.05; scene.add(care.root);
care.set({ armL: [-.2, -1.5], armR: [.12, 0], brow: 'angry', mouth: 'o', headY: -.55, look: [-.2, .1] });

// the hero
const hero = makePerson({ skin: SKIN[0], hoodie: HOODIE.hero, pants: '#23293a' });
hero.root.position.set(-.05, 0, -5.9); hero.root.rotation.y = -.55; scene.add(hero.root);
hero.set({ look: [-.8, .15], brow: 'flat', mouth: 'flat', headY: -.45, armL: [-.25], armR: [.25] });

// the crowd
let s = 11; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
const HC = Object.values(HOODIE).filter(c => c !== HOODIE.hero);
const hats = ['beanie', 'cap', null, null, 'beanie'], hairs = ['curly', 'bun', 'short', null];
for (let i = 0; i < 34; i++) {
  const x = .8 + R() * 4.6, z = -7.3 + R() * 3.8;
  if (Math.hypot(x + .05, z + 5.9) < .8 || (x > .2 && x < 3 && z < -7.0)) continue;
  const hat = hats[Math.floor(R() * hats.length)];
  const p = makePerson({ skin: SKIN[Math.floor(R() * SKIN.length)], hoodie: HC[Math.floor(R() * HC.length)], hat, hatColor: HC[Math.floor(R() * HC.length)], hair: hat ? null : hairs[Math.floor(R() * hairs.length)], hairColor: ['#2a1a12', '#5a3a22', '#141010'][Math.floor(R() * 3)] });
  p.root.position.set(x, 0, z); p.root.rotation.y = Math.atan2(-1.05 - x, D + .7 - z) + (R() - .5) * .5 + .5; scene.add(p.root);
  p.set({ look: [(R() - .5) * 1.6, R() * .6], mouth: R() < .3 ? 'o' : 'smile', brow: R() < .4 ? 'up' : 'flat', headY: (R() - .5) * .6, armL: [-.12 - R() * .2], armR: [.12 + R() * .2] });
}

camera.position.set(-2.9, 1.5, -2.6); camera.lookAt(.35, 1.2, -6.6); camera.updateProjectionMatrix();
post.dof.uniforms ? null : null;

window.DUR = 1;
window.render = () => {
  post.composer.render();
  g.clearRect(0, 0, W, H);
  const [fx, fy] = toScreen(panel.fuse, camera, W, H);
  callout(g, 'DOOR POWER: 0%', Math.max(40 * W / 1920, fx - 330 * W / 1920), fy + 170 * W / 1920, fx, fy);
  dayStamp(g, 'DAY 1');
  const hd = care.head.getWorldPosition(new THREE.Vector3()); const [hx, hy] = toScreen(hd.add(new THREE.Vector3(0, .3, 0)), camera, W, H);
  speech(g, ['It worked', 'last spring!'], hx - 30 * W / 1920, hy - 150 * W / 1920, hx, hy - 20 * W / 1920);
};
window.READY = true;
