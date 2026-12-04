// Reference style · set kit: institutional interiors (two-tone walls, hazard stripes, steel doors, panels, strip lights).
import * as THREE from 'three';
import { outlined, mat } from './cast.js';

export const WALL_UP = '#e6dcc4', WALL_LOW = '#a9cdb5', FLOOR = '#b9bdb3', STEEL = '#9aa1a8', DARK = '#3c4148';

const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export const hazardTex = (rep = 4) => { const t = tex(256, 256, (g, w, h) => { g.fillStyle = '#f2c230'; g.fillRect(0, 0, w, h); g.fillStyle = '#26262b'; for (let i = -4; i < 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64 + 32, 0); g.lineTo(i * 64 + 32 + 256, 256); g.lineTo(i * 64 + 256, 256); g.fill(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, rep); return t; };
const wallTex = (wallH, bandH, up = WALL_UP, low = WALL_LOW) => tex(64, 512, (g, w, h) => { const b = h * (bandH / wallH); g.fillStyle = up; g.fillRect(0, 0, w, h); g.fillStyle = low; g.fillRect(0, h - b, w, b); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, h - b - 3, w, 3); });

const box = (w, h, d, m, ol = .01) => outlined(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), ol);

// a room: floor, back wall at z = -d/2, side walls, ceiling with strip lights. Origin at floor centre.
export function room(scene, { w = 12, d = 14, h = 3.4, band = 1.0, lights = 3, up, low, floor: fc = FLOOR } = {}) {
  const g = new THREE.Group(); scene.add(g);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(fc, { r: .9 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  const wt = wallTex(h, band, up, low);
  const wall = (W, x, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(W, h), new THREE.MeshStandardMaterial({ map: wt, roughness: .95 })); m.position.set(x, h / 2, z); m.rotation.y = ry; m.receiveShadow = true; g.add(m); return m; };
  wall(w, 0, -d / 2, 0); wall(d, -w / 2, 0, Math.PI / 2); wall(d, w / 2, 0, -Math.PI / 2);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color: '#d9d4c6', emissive: '#bdb7a8', emissiveIntensity: .8, roughness: 1 })); ceil.rotation.x = Math.PI / 2; ceil.position.y = h; g.add(ceil);
  for (let i = 0; i < lights; i++) {
    const z = -d / 2 + (i + .5) * d / lights;
    const L = new THREE.Mesh(new THREE.BoxGeometry(.25, .06, 1.6), new THREE.MeshStandardMaterial({ color: '#fffbe8', emissive: '#fff6dc', emissiveIntensity: 1.6 }));
    L.position.set(0, h - .04, z); g.add(L);
  }
  // skirting
  for (const [W, x, z, ry] of [[w, 0, -d / 2 + .01, 0], [d, -w / 2 + .01, 0, Math.PI / 2], [d, w / 2 - .01, 0, -Math.PI / 2]]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(W, .1, .02), mat('#7d9a87')); s.position.set(x, .05, z); s.rotation.y = ry; g.add(s);
  }
  return g;
}

// a hazard-striped post or frame
export function hazardPost(scene, x, z, h = 3.4, w = .3, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .12), new THREE.MeshStandardMaterial({ map: hazardTex(h / w / 1.2), roughness: .7 }));
  m.position.set(x, h / 2, z); m.rotation.y = ry; outlined(m, .008); scene.add(m); return m;
}

// big round vault door in a striped frame, on the wall plane z
export function vaultDoor(scene, x, z, r = 1.3) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  const fr = new THREE.Mesh(new THREE.BoxGeometry(r * 2 + .7, r * 2 + .5, .14), new THREE.MeshStandardMaterial({ map: hazardTex(3), roughness: .7 }));
  fr.material.map.repeat.set(3, 3); fr.position.set(0, r + .25, 0); g.add(outlined(fr, .01));
  const back = box(r * 2 + .3, r * 2 + .2, .16, mat(DARK)); back.position.set(0, r + .25, .02); g.add(back);
  const door = outlined(new THREE.Mesh(new THREE.CylinderGeometry(r, r, .3, 48), mat(STEEL, { r: .45, m: .35 })), .012);
  door.rotation.x = Math.PI / 2; door.position.set(0, r + .25, .2); g.add(door);
  const ring = outlined(new THREE.Mesh(new THREE.TorusGeometry(r * .82, .04, 10, 48), mat('#7e858c', { r: .4, m: .4 })), .006); ring.position.set(0, r + .25, .36); g.add(ring);
  const wheel = new THREE.Group(); wheel.position.set(0, r + .25, .42); g.add(wheel);
  wheel.add(outlined(new THREE.Mesh(new THREE.TorusGeometry(.42, .05, 12, 36), mat('#5c636b', { r: .35, m: .5 })), .006));
  for (let i = 0; i < 4; i++) { const s = box(.84, .05, .05, mat('#5c636b', { r: .35, m: .5 }), .005); s.rotation.z = i * Math.PI / 4; wheel.add(s); }
  wheel.add(outlined(new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .12, 20), mat('#4a5057')).rotateX(Math.PI / 2), .006));
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const b = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 6), mat('#6c737a', { m: .5 })); b.position.set(Math.cos(a) * r * .93, r + .25 + Math.sin(a) * r * .93, .36); g.add(b); }
  return { g, door, wheel };
}

// wall control panel with a big red button and a fuse box door
export function controlPanel(scene, x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
  g.add(box(.7, .95, .16, mat('#8d949b', { r: .5, m: .3 })));
  const btn = outlined(new THREE.Mesh(new THREE.CylinderGeometry(.11, .12, .08, 28), new THREE.MeshStandardMaterial({ color: '#e23b2e', emissive: '#7a0d06', emissiveIntensity: .6, roughness: .35 })), .006);
  btn.rotation.x = Math.PI / 2; btn.position.set(0, .22, .11); g.add(btn);
  const rim = outlined(new THREE.Mesh(new THREE.TorusGeometry(.14, .02, 8, 28), mat('#2b2f34')), .004); rim.position.set(0, .22, .09); g.add(rim);
  const fb = box(.5, .36, .04, mat('#5b6168', { r: .5, m: .3 }), .006); fb.position.set(0, -.18, .1); g.add(fb);
  for (let i = 0; i < 5; i++) { const f = box(.05, .22, .03, mat(i === 2 ? '#3b2b25' : '#eae6da'), .003); f.position.set(-.16 + i * .08, -.18, .13); g.add(f); }
  return { g, btn, fuse: new THREE.Vector3(x - .0, y - .18, z + .15) };
}

export function beacon(scene, x, y, z) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(.12, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#ff4b3a', emissive: '#ff2a18', emissiveIntensity: 2.2 }));
  m.position.set(x, y, z); scene.add(m);
  const l = new THREE.PointLight('#ff4030', 1.2, 4, 2); l.position.set(x, y - .1, z + .2); scene.add(l);
  return { m, l };
}

export function sign(scene, x, y, z, { w = .32, h = .32, draw }) {
  const t = tex(128, 128, (g, W, H) => { g.fillStyle = '#f7f5ee'; g.fillRect(0, 0, W, H); draw && draw(g, W, H); });
  const m = outlined(new THREE.Mesh(new THREE.BoxGeometry(w, h, .02), [mat('#ddd'), mat('#ddd'), mat('#ddd'), mat('#ddd'), new THREE.MeshStandardMaterial({ map: t, roughness: .8 }), mat('#ddd')]), .004);
  m.position.set(x, y, z); scene.add(m); return m;
}

// soft studio light for the whole film
export function lights(scene) {
  scene.add(new THREE.HemisphereLight('#fff8ea', '#9fb3a6', 1.25));
  const k = new THREE.DirectionalLight('#fff2dc', 1.4); k.position.set(3, 8, 6); k.castShadow = true;
  k.shadow.mapSize.set(2048, 2048); k.shadow.radius = 6; k.shadow.bias = -.0004;
  Object.assign(k.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: .5, far: 30 }); scene.add(k);
  const f = new THREE.DirectionalLight('#dfe9ff', .35); f.position.set(-5, 3, 4); scene.add(f);
  scene.add(k.target); return k;
}

// a row of school lockers against a wall (x0..x1 along x, at depth z, facing +z)
export function lockers(scene, x0, x1, z, { h = 1.9, c = '#7f9bb3' } = {}) {
  const g = new THREE.Group(); scene.add(g);
  const n = Math.round((x1 - x0) / .42);
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + .5) * (x1 - x0) / n;
    const L = box((x1 - x0) / n - .02, h, .45, mat(i % 7 === 3 ? '#c96b4f' : c, { r: .55, m: .15 }), .006); L.position.set(x, h / 2 + .08, z + .225); g.add(L);
    for (let k = 0; k < 3; k++) { const v = new THREE.Mesh(new THREE.BoxGeometry(.18, .015, .01), mat('#2e3642')); v.position.set(x, h - .12 - k * .05, z + .455); g.add(v); }
    const hd = new THREE.Mesh(new THREE.BoxGeometry(.03, .12, .03), mat('#d9dde2', { m: .6, r: .3 })); hd.position.set(x + .12, h * .55, z + .46); g.add(hd);
  }
  return g;
}

// vending machine at (x, z) facing +z. Returns { g, slot, tray, snacks:[mesh], shelfY:[...] } in world coords.
export function vendingMachine(scene, x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  const W = 1.05, H = 1.95, D = .8;
  { const body = box(W, H, D, mat('#2f7d7b', { r: .5, m: .1 }), .012); body.position.set(0, H / 2, 0); g.add(body); }
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(.66, 1.25), new THREE.MeshStandardMaterial({ color: '#cfe8ea', transparent: true, opacity: .28, roughness: .05, metalness: .1 }));
  glass.position.set(-.13, 1.18, D / 2 + .012); g.add(glass);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(.66, 1.25), mat('#f2efe6')); back.position.set(-.13, 1.18, D / 2 - .2); g.add(back);
  const frame = box(.7, .04, .25, mat('#24605e')); frame.position.set(-.13, 1.82, D / 2 - .1); g.add(frame);
  const cols = ['#e2523f', '#f0b429', '#4f86c6', '#7bb662', '#c55fa6'], snacks = [], shelfY = [1.62, 1.32, 1.02, .72];
  for (let r = 0; r < 4; r++) {
    const sh = box(.66, .02, .22, mat('#b9b4a8'), .003); sh.position.set(-.13, shelfY[r] - .07, D / 2 - .1); g.add(sh);
    for (let c = 0; c < 4; c++) {
      const sn = box(.12, .16, .07, mat(cols[(r * 2 + c) % 5], { r: .45 }), .005); sn.position.set(-.38 + c * .165, shelfY[r] + .02, D / 2 - .05); g.add(sn); snacks.push(sn);
    }
  }
  const panel = box(.24, 1.25, .03, mat('#20514f'), .005); panel.position.set(.36, 1.18, D / 2 + .01); g.add(panel);
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .02, 12), mat('#e9e4d8')); b.rotation.x = Math.PI / 2; b.position.set(.31 + (i % 3) * .05, 1.45 - Math.floor(i / 3) * .06, D / 2 + .03); g.add(b); }
  const slot = box(.07, .14, .02, mat('#151515'), .003); slot.position.set(.36, 1.08, D / 2 + .035); g.add(slot);
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(.17, .07), new THREE.MeshStandardMaterial({ color: '#1d2a1f', emissive: '#3cff78', emissiveIntensity: .35 })); disp.position.set(.36, 1.62, D / 2 + .03); g.add(disp);
  const tray = box(.7, .26, .06, mat('#1a1d20'), .006); tray.position.set(-.08, .3, D / 2 + .02); g.add(tray);
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(.66, .14), new THREE.MeshStandardMaterial({ color: '#f7d046', emissive: '#a77d00', emissiveIntensity: .4 })); logo.position.set(-.13, 1.88, D / 2 + .012); g.add(logo);
  const toW = m => m.getWorldPosition(new THREE.Vector3());
  return { g, slot, tray, snacks, slotW: () => toW(slot), trayW: () => toW(tray) };
}

// ---------- props for classrooms, bedrooms, libraries, labs, stages ----------
export function whiteboard(scene, x, y, z, { w = 3, h = 1.3, draw } = {}) {
  const t = tex(512, Math.round(512 * h / w), (c, W, H) => { c.fillStyle = '#fbfbf8'; c.fillRect(0, 0, W, H); draw && draw(c, W, H); });
  const m = outlined(new THREE.Mesh(new THREE.BoxGeometry(w, h, .04), [mat('#9aa1a8'), mat('#9aa1a8'), mat('#9aa1a8'), mat('#9aa1a8'), new THREE.MeshStandardMaterial({ map: t, roughness: .4 }), mat('#9aa1a8')]), .008);
  m.position.set(x, y, z); scene.add(m);
  const tray = box(w * .9, .04, .08, mat('#9aa1a8'), .004); tray.position.set(x, y - h / 2 - .03, z + .05); scene.add(tray);
  return m;
}
export function desk(scene, x, z, { w = 1.1, d = .6, h = .72, c = '#c9b48f', ry = 0 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  const top = box(w, .05, d, mat(c, { r: .6 }), .006); top.position.y = h; g.add(top);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = box(.04, h, .04, mat('#6d747b', { m: .3 }), .003); l.position.set(a * (w / 2 - .05), h / 2, b * (d / 2 - .05)); g.add(l); }
  return g;
}
export function wallClock(scene, x, y, z, r = .28) {
  const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
  const face = outlined(new THREE.Mesh(new THREE.CylinderGeometry(r, r, .05, 32), mat('#fbfbf6')), .008); face.rotation.x = Math.PI / 2; g.add(face);
  const rim = outlined(new THREE.Mesh(new THREE.TorusGeometry(r, .025, 8, 32), mat('#2b2f34')), .004); rim.position.z = .02; g.add(rim);
  const hand = (L, w) => { const p = new THREE.Group(); p.position.z = .035; const m = new THREE.Mesh(new THREE.BoxGeometry(w, L, .01), mat('#1c1a22')); m.position.y = L / 2; p.add(m); g.add(p); return p; };
  const hh = hand(r * .5, .025), mm = hand(r * .78, .016);
  return { g, set: (hours, mins) => { hh.rotation.z = -((hours % 12) + mins / 60) / 12 * Math.PI * 2; mm.rotation.z = -mins / 60 * Math.PI * 2; } };
}
const BOOKC = ['#c0503e', '#3e68b0', '#e0a830', '#3f8f5a', '#7a4f8c', '#d4703a', '#2f7d7b', '#a33b5e'];
export function bookshelf(scene, x, z, { w = 2, h = 2.2, ry = 0, seed = 1 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  const wood = mat('#8a5f3c', { r: .7 });
  const back = box(w, h, .05, wood, .008); back.position.set(0, h / 2, -.17); g.add(back);
  for (const sx of [-1, 1]) { const sd = box(.05, h, .36, wood, .006); sd.position.set(sx * w / 2, h / 2, 0); g.add(sd); }
  let s = seed * 9301;
  const R = () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;
  for (let r = 0; r < 5; r++) {
    const y = .05 + r * h / 5; const sh = box(w, .04, .36, wood, .004); sh.position.set(0, y, 0); g.add(sh);
    let xx = -w / 2 + .06;
    while (xx < w / 2 - .1) { const bw = .05 + R() * .05, bh = h / 5 * (.6 + R() * .3); const b = box(bw, bh, .26, mat(BOOKC[Math.floor(R() * BOOKC.length)], { r: .6 }), .003); b.position.set(xx + bw / 2, y + .02 + bh / 2, .02); b.rotation.z = R() < .08 ? .2 : 0; g.add(b); xx += bw + .008; }
  }
  return g;
}
export function bookStack(n = 12, seed = 2) {
  const g = new THREE.Group(); let s = seed * 7919; const R = () => (s = (s * 16807 + 11) % 2147483647) / 2147483647; const items = [];
  let y = 0;
  for (let i = 0; i < n; i++) { const h = .06 + R() * .04, b = box(.34 + R() * .08, h, .26, mat(BOOKC[Math.floor(R() * BOOKC.length)], { r: .6 }), .004); b.position.set((R() - .5) * .04, y + h / 2, 0); b.rotation.y = (R() - .5) * .25; b.userData.home = b.position.clone(); g.add(b); items.push(b); y += h; }
  g.userData.items = items; return g;
}
export function bigBook(scene, label = 'VOCABULARY') {
  const t = tex(512, 160, (c, W, H) => { c.fillStyle = '#7a2a2a'; c.fillRect(0, 0, W, H); c.fillStyle = '#f2d27a'; c.font = 'bold 64px Georgia'; c.textAlign = 'center'; c.fillText(label, W / 2, H / 2 + 22); });
  const side = mat('#7a2a2a');
  const b = outlined(new THREE.Mesh(new THREE.BoxGeometry(1.2, .38, .9), [mat('#f1ead8'), side, side, side, new THREE.MeshStandardMaterial({ map: t }), side]), .01);
  scene.add(b); return b;
}
export function bed(scene, x, z, { ry = 0, blanket = '#4f6fb0' } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  const frame = box(1.1, .35, 2.1, mat('#8a5f3c'), .008); frame.position.y = .2; g.add(frame);
  const head = box(1.1, .9, .08, mat('#8a5f3c'), .008); head.position.set(0, .45, -1.05); g.add(head);
  const mt = box(1.0, .16, 2.0, mat('#f3f0e6'), .006); mt.position.y = .45; g.add(mt);
  const pillow = outlined(new THREE.Mesh(new THREE.CapsuleGeometry(.14, .45, 6, 12), mat('#ffffff')), .006); pillow.rotation.z = Math.PI / 2; pillow.position.set(0, .6, -.78); g.add(pillow);
  const bl = box(1.04, .1, 1.35, mat(blanket, { r: .9 }), .007); bl.position.set(0, .6, .32); g.add(bl);
  return g;
}
export function nightWindow(scene, x, y, z, { w = 1.1, h = 1.2, ry = 0 } = {}) {
  const t = tex(256, 280, (c, W, H) => { const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#16224a'); gr.addColorStop(1, '#2d3f78'); c.fillStyle = gr; c.fillRect(0, 0, W, H); c.fillStyle = '#f7f0c8'; c.beginPath(); c.arc(W * .7, H * .3, 26, 0, 7); c.fill(); c.fillStyle = '#1b2850'; c.beginPath(); c.arc(W * .75, H * .27, 22, 0, 7); c.fill(); c.fillStyle = '#fff'; for (let i = 0; i < 14; i++) c.fillRect((i * 53) % W, (i * 37) % (H * .7), 2, 2); });
  const fr = mat('#e9e4d8');
  const m = outlined(new THREE.Mesh(new THREE.BoxGeometry(w, h, .05), [fr, fr, fr, fr, new THREE.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .6 }), fr]), .008);
  m.position.set(x, y, z); m.rotation.y = ry; scene.add(m);
  return m;
}
export function curtain(scene, x, z, { w = 8, h = 3.6, c = '#8c2a32' } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  const n = Math.round(w / .3);
  for (let i = 0; i < n; i++) { const f = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, h, 12, 1, false, 0, Math.PI), mat(c, { r: .9 })); f.rotation.y = Math.PI; f.position.set(-w / 2 + (i + .5) * w / n, h / 2, 0); g.add(f); }
  return g;
}
export function podium(scene, x, z, { c = '#5b3a29' } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  const b = box(.7, 1.05, .45, mat(c, { r: .6 }), .008); b.position.y = .52; g.add(b);
  const t = box(.8, .05, .55, mat('#3d271c'), .006); t.position.y = 1.07; t.rotation.x = -.2; g.add(t);
  return g;
}
export function stagePlatform(scene, x, z, { w = 6, d = 3, h = .4 } = {}) { const b = box(w, h, d, mat('#7a5a3c', { r: .6 }), .01); b.position.set(x, h / 2, z); scene.add(b); return b; }
export function trophy(scene) {
  const g = new THREE.Group(); scene.add(g); const gold = mat('#e4b43a', { r: .25, m: .7 });
  const base = box(.2, .08, .2, mat('#3a2a22'), .004); base.position.y = .04; g.add(base);
  const stem = outlined(new THREE.Mesh(new THREE.CylinderGeometry(.025, .04, .14, 12), gold), .004); stem.position.y = .15; g.add(stem);
  const cup = outlined(new THREE.Mesh(new THREE.CylinderGeometry(.11, .05, .16, 20), gold), .005); cup.position.y = .3; g.add(cup);
  for (const s of [-1, 1]) { const h = outlined(new THREE.Mesh(new THREE.TorusGeometry(.05, .012, 8, 16), gold), .003); h.position.set(s * .12, .31, 0); g.add(h); }
  return g;
}
export function spotlight(scene, x, z, target) {
  const sp = new THREE.SpotLight('#fff1cf', 18, 14, .32, .5, 1.2); sp.position.set(x, 6, z + 2); sp.target.position.copy(target); scene.add(sp, sp.target);
  return sp;
}
export function paperProp(scene, w = .3, h = .4) { const m = outlined(new THREE.Mesh(new THREE.BoxGeometry(w, .005, h), mat('#fbf8ef')), .002); scene.add(m); return m; }
