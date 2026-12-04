// Reference style · on-screen graphics: callout tags with leaders, DAY stamps, speech and thought bubbles.
// All drawn on a 2D canvas above the 3D frame, sized from the canvas (works for 16:9 and 9:16).
export const PINK = '#ff3d8b', TAG_BG = 'rgba(24,22,32,.88)';
export const SCALE = g => Math.min(g.canvas.width, g.canvas.height) / 1080 * (g.canvas.height > g.canvas.width ? 1.3 : 1.45);
const MONO = '"Consolas", "Nirmala UI", "Courier New", monospace', SANS = '"Segoe UI", "Nirmala UI", "Arial", sans-serif';

function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const ease = u => 1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 3);

// callout: tag at (x,y) (its left-centre), leader to anchor (ax,ay). p 0..1 = build-in progress
export function callout(g, text, x, y, ax, ay, { p = 1, s = 1 } = {}) {
  if (p <= 0) return;
  const S = SCALE(g) * s, fs = 34 * S;
  g.save(); g.font = `600 ${fs}px ${MONO}`;
  const tw = g.measureText(text).width, padX = 16 * S, w = tw + padX * 2, h = fs * 1.5;
  const u = ease(p / .5), v = ease((p - .3) / .7);
  // leader + anchor dot
  const ex = x + (ax < x ? 0 : w), ey = y;
  g.strokeStyle = PINK; g.lineWidth = 2.4 * S; g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex + (ax - ex) * u, ey + (ay - ey) * u); g.stroke();
  g.fillStyle = PINK; g.beginPath(); g.arc(ax, ay, 5 * S * u, 0, 7); g.fill();
  if (v > 0) {
    g.globalAlpha = v; const sc = .85 + .15 * v;
    g.translate(x + w / 2, y); g.scale(sc, sc); g.translate(-(x + w / 2), -y);
    rr(g, x, y - h / 2, w, h, 8 * S); g.fillStyle = TAG_BG; g.fill(); g.lineWidth = 3 * S; g.strokeStyle = PINK; g.stroke();
    g.fillStyle = '#ffffff'; g.textBaseline = 'middle'; g.fillText(text, x + padX, y + 1 * S);
  }
  g.restore();
  return { w, h };
}

// "DAY 3" stamp, top-left
export function dayStamp(g, text, { p = 1 } = {}) {
  if (p <= 0) return;
  const S = SCALE(g), fs = 26 * S;
  g.save(); g.globalAlpha = Math.min(1, p * 3); g.font = `700 ${fs}px ${SANS}`;
  const w = g.measureText(text).width + 26 * S, h = fs * 1.55, x = 34 * S, y = 30 * S;
  rr(g, x, y, w, h, 5 * S); g.fillStyle = 'rgba(28,26,34,.9)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5 * S; g.stroke();
  g.fillStyle = '#f3efe4'; g.textBaseline = 'middle'; g.fillText(text, x + 13 * S, y + h / 2 + 1 * S);
  g.restore();
}

// speech bubble: centred at (x,y), tail pointing to (tx,ty). Lines are typed on by p.
export function speech(g, lines, x, y, tx, ty, { p = 1, w = null } = {}) {
  if (p <= 0) return;
  const S = SCALE(g), fs = 32 * S;
  g.save(); g.font = `700 ${fs}px ${SANS}`;
  const bw = w ? w * S : Math.max(...lines.map(l => g.measureText(l).width)) + 56 * S, bh = lines.length * fs * 1.25 + 34 * S;
  const sc = .6 + .4 * ease(p / .35), a = Math.min(1, p / .2);
  g.globalAlpha = a; g.translate(tx, ty); g.scale(sc, sc); g.translate(-tx, -ty);
  const x0 = x - bw / 2, y0 = y - bh / 2;
  g.fillStyle = '#ffffff'; g.strokeStyle = '#1c1a22'; g.lineWidth = 3 * S;
  rr(g, x0, y0, bw, bh, 14 * S); g.fill(); g.stroke();
  // tail
  const bx = Math.min(Math.max(tx, x0 + 30 * S), x0 + bw - 30 * S), by = ty > y ? y0 + bh : y0;
  g.beginPath(); g.moveTo(bx - 14 * S, by); g.lineTo(tx, ty); g.lineTo(bx + 14 * S, by); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(bx - 14 * S, by); g.lineTo(tx, ty); g.lineTo(bx + 14 * S, by); g.stroke();
  g.fillStyle = '#ffffff'; g.fillRect(bx - 12 * S, by - (ty > y ? 3 : -1) * S, 24 * S, 4 * S);
  g.fillStyle = '#16141a'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const total = lines.join('').length, shown = Math.floor(total * Math.min(1, (p - .15) / .5));
  let n = 0;
  lines.forEach((l, i) => { const k = Math.max(0, Math.min(l.length, shown - n)); n += l.length; g.fillText(l.slice(0, k), x, y0 + 17 * S + fs * .62 + i * fs * 1.25); });
  g.restore();
}

// screen projection of a 3D point (THREE.Vector3) for a canvas of size W x H
export function toScreen(v, camera, W, H) { const p = v.clone().project(camera); return [(p.x * .5 + .5) * W, (-p.y * .5 + .5) * H]; }

// thought bubble: a cloud with text, small circles trailing to (tx,ty)
export function thought(g, lines, x, y, tx, ty, { p = 1 } = {}) {
  if (p <= 0) return;
  const S = SCALE(g), fs = 30 * S;
  g.save(); g.font = `700 ${fs}px ${SANS}`;
  const bw = Math.max(...lines.map(l => g.measureText(l).width)) + 80 * S, bh = lines.length * fs * 1.25 + 60 * S;
  const a = Math.min(1, p / .25), sc = .7 + .3 * ease(p / .4);
  g.globalAlpha = a; g.translate(x, y); g.scale(sc, sc); g.translate(-x, -y);
  g.fillStyle = '#fff'; g.strokeStyle = '#1c1a22'; g.lineWidth = 3 * S;
  const n = 10; g.beginPath();
  for (let i = 0; i <= n; i++) { const t0 = i / n * Math.PI * 2; const cx = x + Math.cos(t0) * bw * .5, cy = y + Math.sin(t0) * bh * .5; g.moveTo(cx + bh * .22, cy); g.arc(cx, cy, bh * .22, 0, Math.PI * 2); }
  g.fill(); g.stroke();
  g.beginPath(); g.ellipse(x, y, bw * .5, bh * .5, 0, 0, Math.PI * 2); g.fill();
  for (let k = 1; k <= 3; k++) { const u = k / 4, r = (9 - k * 2) * S; const cx = x + (tx - x) * (.55 + u * .45), cy = y + bh * .5 * (1 - u) + (ty - y) * u; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.stroke(); }
  g.fillStyle = '#16141a'; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l, i) => g.fillText(l, x, y - (lines.length - 1) * fs * .62 + i * fs * 1.25));
  g.restore();
}

// a paper card (insert text): centred at (x,y), width w (in 1080 units), lines; strike = index of a struck line; hi = highlighted line
export function paperCard(g, lines, x, y, { w = 760, p = 1, title = null, strike = -1, hi = -1, rot = -.02 } = {}) {
  if (p <= 0) return;
  const S = SCALE(g), fs = 30 * S, W = w * S, H = (lines.length * fs * 1.5 + (title ? fs * 2 : 0) + 60 * S);
  g.save(); g.globalAlpha = Math.min(1, p / .25); g.translate(x, y + (1 - ease(p / .4)) * 40 * S); g.rotate(rot);
  g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 18 * S; g.shadowOffsetY = 6 * S;
  g.fillStyle = '#fbf8ef'; g.fillRect(-W / 2, -H / 2, W, H); g.shadowColor = 'transparent';
  g.strokeStyle = 'rgba(120,150,200,.35)'; g.lineWidth = 1.5 * S;
  for (let yy = -H / 2 + 40 * S; yy < H / 2; yy += fs * 1.5) { g.beginPath(); g.moveTo(-W / 2 + 20 * S, yy); g.lineTo(W / 2 - 20 * S, yy); g.stroke(); }
  let yy = -H / 2 + 30 * S + fs;
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  if (title) { g.font = `700 ${fs * .9}px ${SANS}`; g.fillStyle = '#16141a'; g.fillText(title, -W / 2 + 30 * S, yy); yy += fs * 2; }
  lines.forEach((l, i) => {
    g.font = `500 ${fs}px ${SANS}`;
    if (i === hi) { const tw = g.measureText(l).width; g.fillStyle = 'rgba(255,61,139,.22)'; g.fillRect(-W / 2 + 26 * S, yy - fs, tw + 10 * S, fs * 1.25); }
    g.fillStyle = '#16141a'; g.fillText(l, -W / 2 + 30 * S, yy);
    if (i === strike) { const tw = g.measureText(l).width; g.strokeStyle = PINK; g.lineWidth = 4 * S; g.beginPath(); g.moveTo(-W / 2 + 26 * S, yy - fs * .35); g.lineTo(-W / 2 + 34 * S + tw, yy - fs * .35); g.stroke(); }
    yy += fs * 1.5;
  });
  g.restore();
}
