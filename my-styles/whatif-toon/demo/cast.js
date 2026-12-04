// Reference style · cast: soft 3D cartoon people, our own design in the reference's visual family.
// makePerson({ skin, hoodie, pants, hat, hatColor, hair, adult, mood }) → { root, head, armL, armR, eyes, set(pose) }
import * as THREE from 'three';

// ---- toon outline: an inverted hull pushed out along normals ----
const OUTLINE = new THREE.ShaderMaterial({
  uniforms: { w: { value: .012 }, col: { value: new THREE.Color('#1c1a22') } },
  vertexShader: `uniform float w; void main(){ vec3 p = position + normal * w; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
  fragmentShader: `uniform vec3 col; void main(){ gl_FragColor = vec4(col, 1.); }`,
  side: THREE.BackSide,
});
export function outlined(mesh, w = .012) {
  const m = OUTLINE.clone(); m.uniforms.w.value = w; m.uniforms.col.value = OUTLINE.uniforms.col.value;
  const h = new THREE.Mesh(mesh.geometry, m); h.raycast = () => {}; mesh.add(h); mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}
export const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: o.r ?? .72, metalness: o.m ?? 0, ...o.extra });
const M = (g, m, w) => outlined(new THREE.Mesh(g, m), w);

export const SKIN = ['#8a5a3c', '#c98f63', '#6b4430', '#e8b48f', '#a86e4a', '#f1c7a5'];
export const HOODIE = { hero: '#f5c518', teal: '#3f9d9b', red: '#d4553f', green: '#3f8f5a', orange: '#e58a2e', blue: '#3e68b0', slate: '#5d6a7a', plum: '#8c4f7a' };

function eye(side) {
  const g = new THREE.Group();
  const white = new THREE.Mesh(new THREE.SphereGeometry(.075, 24, 16), mat('#fbfbf7', { r: .25 }));
  white.scale.set(.82, 1.12, .45); g.add(outlined(white, .006));
  const pupil = new THREE.Mesh(new THREE.SphereGeometry(.034, 16, 12), mat('#16141a', { r: .2 }));
  pupil.scale.set(1, 1.15, .5); pupil.position.set(0, -.005, .03); g.add(pupil);
  const hi = new THREE.Mesh(new THREE.SphereGeometry(.011, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  hi.position.set(.012, .014, .045); g.add(hi);
  g.userData = { pupil, hi };
  g.position.set(side * .085, .03, .27);
  return g;
}

export function makePerson(o = {}) {
  const skin = o.skin || SKIN[0], hoodie = o.hoodie || HOODIE.teal, pants = o.pants || '#2b3245';
  const k = o.adult ? 1.25 : 1;                      // adults: longer legs and body, same head
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  // legs + sneakers
  const legL = M(new THREE.CylinderGeometry(.042, .046, .5 * k, 12), mat(pants)); legL.position.set(-.075, .27 * k, 0);
  const legR = legL.clone(); legR.position.x = .075; body.add(legL, legR);
  for (const s of [-1, 1]) {
    const sh = M(new THREE.CapsuleGeometry(.05, .07, 6, 12), mat('#f4f4f0', { r: .5 }));
    sh.rotation.x = Math.PI / 2; sh.position.set(s * .075, .045, .03); body.add(sh);
  }
  // torso: a rounded hoodie
  const torso = M(new THREE.CapsuleGeometry(.17, .26 * k, 8, 20), mat(hoodie, { r: .85 }));
  torso.scale.set(1.08, 1, .82); torso.position.y = .5 * k + .2; body.add(torso);
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(.2, .07, .02), mat(new THREE.Color(hoodie).multiplyScalar(.85)));
  pocket.position.set(0, .5 * k + .12, .14); body.add(pocket);
  const hood = M(new THREE.TorusGeometry(.115, .035, 10, 24), mat(new THREE.Color(hoodie).multiplyScalar(.9)));
  hood.rotation.x = Math.PI / 2.3; hood.position.set(0, .5 * k + .42 + .04 * (k - 1), -.01); body.add(hood);
  for (const s of [-1, 1]) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .1, 6), mat('#f4f4f0')); cord.position.set(s * .035, .5 * k + .34, .15); body.add(cord);
  }
  // arms (shoulder pivots) + hands
  const arm = side => {
    const piv = new THREE.Group(); piv.position.set(side * .2, .5 * k + .36, 0);
    const a = M(new THREE.CylinderGeometry(.04, .036, .4 * k, 10), mat(hoodie, { r: .85 })); a.position.y = -.2 * k; piv.add(a);
    const h = M(new THREE.SphereGeometry(.058, 16, 12), mat(skin)); h.position.y = -.42 * k; piv.add(h);
    piv.rotation.z = side * .12; body.add(piv); return piv;
  };
  const armL = arm(-1), armR = arm(1);
  // head
  const head = new THREE.Group(); head.position.y = .5 * k + .74; body.add(head);
  const skull = M(new THREE.SphereGeometry(.3, 40, 28), mat(skin, { r: .55 })); skull.scale.set(1, 1.04, .96); head.add(skull);
  const eyes = [eye(-1), eye(1)]; head.add(...eyes);
  const brow = side => { const b = new THREE.Mesh(new THREE.TorusGeometry(.045, .008, 6, 16, Math.PI * .7), mat('#1c1a22')); b.position.set(side * .085, .13, .275); b.rotation.z = Math.PI * .15; return b; };
  const browL = brow(-1), browR = brow(1); head.add(browL, browR);
  for (const s of [-1, 1]) {
    const ch = new THREE.Mesh(new THREE.SphereGeometry(.04, 12, 8), new THREE.MeshBasicMaterial({ color: '#ff7f8a', transparent: true, opacity: .45 }));
    ch.scale.set(1.2, .7, .3); ch.position.set(s * .16, -.07, .25); head.add(ch);
  }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(.035, .008, 6, 16, Math.PI), mat('#1c1a22'));
  mouth.rotation.z = Math.PI; mouth.position.set(0, -.11, .29); head.add(mouth);
  const ear = side => { const e = M(new THREE.SphereGeometry(.055, 12, 10), mat(skin)); e.scale.set(.5, 1, .8); e.position.set(side * .295, 0, 0); return e; };
  head.add(ear(-1), ear(1));
  // hats / hair
  const hc = o.hatColor || '#2f3a56';
  if (o.hat === 'beanie') {
    const b = M(new THREE.SphereGeometry(.31, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat(hc, { r: .95 })); b.position.y = .03; head.add(b);
    const rim = M(new THREE.TorusGeometry(.29, .04, 10, 32), mat(new THREE.Color(hc).multiplyScalar(.85), { r: .95 })); rim.rotation.x = Math.PI / 2; rim.position.y = .06; head.add(rim);
  } else if (o.hat === 'cap') {
    const b = M(new THREE.SphereGeometry(.305, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2.1), mat(hc)); b.position.y = .05; head.add(b);
    const bill = M(new THREE.CylinderGeometry(.18, .18, .02, 24, 1, false, -Math.PI / 2, Math.PI), mat(hc)); bill.position.set(0, .09, .2); bill.rotation.x = .08; head.add(bill);
  } else if (o.hair) {
    const hm = mat(o.hairColor || '#2a1a12', { r: .9 });
    const b = M(new THREE.SphereGeometry(.315, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2.3), hm); b.position.y = .02; b.rotation.x = -.25; head.add(b);
    if (o.hair === 'bun') { const bun = M(new THREE.SphereGeometry(.09, 16, 12), hm); bun.position.set(0, .3, -.08); head.add(bun); }
    if (o.hair === 'curly') for (let i = 0; i < 9; i++) { const c = M(new THREE.SphereGeometry(.08, 12, 8), hm); const a = i / 9 * Math.PI * 2; c.position.set(Math.cos(a) * .22, .2 + Math.sin(i) * .03, Math.sin(a) * .2 - .03); head.add(c); }
  }
  if (o.glasses) {
    for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.075, .011, 8, 24), mat('#1c1a22', { r: .3 })); r.position.set(s * .085, .03, .3); head.add(r); }
    const br = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .04, 6), mat('#1c1a22')); br.rotation.z = Math.PI / 2; br.position.set(0, .04, .31); head.add(br);
  }
  if (o.lanyard) { const l = new THREE.Mesh(new THREE.TorusGeometry(.12, .008, 6, 20, Math.PI), mat('#c0392b')); l.rotation.z = Math.PI; l.position.set(0, .5 * k + .38, .14); body.add(l); }

  const P = { root, body, head, armL, armR, eyes, browL, browR, mouth, k };
  // pose: { look:[x,y] pupils (-1..1), armL, armR (shoulder rotation z, x), brow: 'up'|'flat'|'angry', mouth: 'smile'|'o'|'flat', lean }
  P.set = (p = {}) => {
    for (const e of eyes) { e.userData.pupil.position.x = (p.look?.[0] ?? 0) * .025; e.userData.pupil.position.y = -.005 + (p.look?.[1] ?? 0) * .03; }
    if (p.armL) { armL.rotation.z = p.armL[0]; armL.rotation.x = p.armL[1] ?? 0; }
    if (p.armR) { armR.rotation.z = p.armR[0]; armR.rotation.x = p.armR[1] ?? 0; }
    const by = { up: .15, flat: .13, angry: .12 }[p.brow || 'flat'];
    browL.position.y = browR.position.y = by; browL.rotation.z = p.brow === 'angry' ? -.35 : Math.PI * .15; browR.rotation.z = p.brow === 'angry' ? Math.PI * .3 + .35 : Math.PI * .15;
    if (p.mouth === 'o') { mouth.geometry = new THREE.TorusGeometry(.025, .01, 6, 16); mouth.rotation.z = 0; }
    else if (p.mouth === 'flat') { mouth.geometry = new THREE.TorusGeometry(.03, .007, 6, 16, Math.PI * .3); mouth.rotation.z = Math.PI * 1.35; }
    body.rotation.x = p.lean ?? 0;
    head.rotation.set(p.headX ?? 0, p.headY ?? 0, p.headZ ?? 0);
    const bl = 1 - .92 * (p.blink ?? 0); for (const e of eyes) e.scale.y = bl;
    body.position.y = p.bob ?? 0;
  };
  return P;
}
