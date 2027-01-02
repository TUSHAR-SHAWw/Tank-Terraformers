'use strict';
// def() and shared weapon behaviours (load before other weapon files)
/* =====================================================================
   WEAPONS — 55 weapons built on a handful of engine behaviours (every gameplay number is in weapon-config.js)
   fire(world, ownerTank, aim)   aim = {x,y,dx,dy,vx,vy,speed}
   ===================================================================== */
const WEAPONS = [], WMAP = {};
/* WP[id] = that weapon's gameplay numbers (counts, radii, speeds, fuses...). They live in weapon-config.js; a weapon's code reads them as `const P = WP.<id>;` */
const WP = {};
function def(id, name, o) { o.id = id; o.name = name; if (!applyWeaponCfg(o)) return; WEAPONS.push(o); WMAP[id] = o; }   // weapon-config.js applies the tuning and drops switched-off weapons

const pivOf = t => t && t.mdl ? (t.mdl.pvw || t.mdl.pv) * (t.mdl.sc || 1) : 19, barOf = t => t && t.mdl ? t.mdl.bl * (t.mdl.sc || 1) : 26;
/** the weapon that really fires: an unpaid Loan Shot forces a Standard Shell, and Echo copies the enemy's last weapon */
const firingId = (t, id = t.sel) => { if (t.loan) return 'shell'; if (id !== 'echo') return id; const f = World.enemyOf(t); return f && f.lastWid && WMAP[f.lastWid] ? f.lastWid : 'shell'; };
const aimOf = (t, off = 0) => {
  const wp = WMAP[firingId(t)], a = (t.angle + off) * DEG, sp = t.power * SPEED * (wp ? wp.flight.s : 1), pv = pivOf(t), bl = barOf(t);   // wp.flight.s: this weapon's muzzle-speed multiplier
  const px = t.x + Math.sin(t.tilt) * pv, py = t.y - Math.cos(t.tilt) * pv;
  return { x: px + Math.cos(a) * bl, y: py - Math.sin(a) * bl, dx: Math.cos(a), dy: -Math.sin(a), vx: Math.cos(a) * sp, vy: -Math.sin(a) * sp, speed: sp };
};
/** the main projectile of a weapon: position/velocity from the aim, plus the weapon's own gravity / wind / hit radius from weapon-config.js */
const shot = (t, a, props) => {
  const P = WP[t.cid] || {}, o = Object.assign({ x: a.x, y: a.y, vx: a.vx, vy: a.vy, owner: t }, props);
  if (o.g === undefined && P.gravity !== undefined) o.g = P.gravity;
  if (o.w === undefined && P.wind !== undefined) o.w = P.wind;
  if (o.r === undefined && P.hitRadius !== undefined) o.r = P.hitRadius;
  return o;
};
const rotv = (a, deg, mul = 1) => { const ang = Math.atan2(a.vy, a.vx) + deg * DEG, sp = hyp(a.vx, a.vy) * mul; return { vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp }; };
const BOOM = (w, p, o) => w.explode(p.x, p.y, Object.assign({ owner: p.owner, direct: p.hitTank, cid: p.cid }, p.boom, o || {}));
const muzzle = (a, n = 8, col = '#ffe29a') => { for (let i = 0; i < n; i++) FX.spark(a.x, a.y, Math.atan2(a.dy, a.dx) + rnd(-.5, .5), rnd(80, 260), rnd(.12, .3), rnd(1.5, 3), col); };
const mini = (w, owner, x, y, vx, vy, boom, extra) => w.proj(Object.assign({ x, y, vx, vy, owner, boom, size: 2.4, r: 2, trail: '#ffb347', tlen: 14, color: '#ffe9a0' }, extra || {}));

/* ---- shared behaviours ------------------------------------------------ */
function crawlStep(p, sp, dt) {
  const nx = p.x + p.dir * sp * dt; let ny = p.y;
  if (T.solid(nx, ny)) { let k = 0; while (T.solid(nx, ny) && k < 18) { ny--; k++; } if (k >= 18) return 'wall'; }
  else { let k = 0; while (!T.solid(nx, ny + 2) && k < 22) { ny++; k++; } if (k >= 22) { p.x = nx; p.y = ny; return 'edge'; } }
  p.x = nx; p.y = ny; return 'ok';
}
function startBurrow(p, bx, by, o) {
  p.mode = 'burrow'; p.frozen = true; p.bx = bx; p.by = by; p.bd = 0; p.bin = 0;
  Object.assign(p, { blen: 300, bsp: 240, br: 7, prox: 0, emerge: false, endBoom: false }, o || {});
  const l = hyp(p.bx, p.by) || 1; p.bx /= l; p.by /= l;
  p.trl.length = 0; SFX.rumble();
}
function burrowUpdate(p, dt, w) {
  const d = p.bsp * dt, ahead = T.solid(p.x + p.bx * (p.br + 3), p.y + p.by * (p.br + 3));
  p.x += p.bx * d; p.y += p.by * d; p.bd += d; T.carve(p.x, p.y, p.br);
  if (Math.random() < .5) FX.debris(p.x, p.y, 1, null, 110);
  if (Math.random() < .03) SFX.rumble();
  let fin = p.bd > p.blen;
  if (ahead) p.bin += d; else if (p.emerge && p.bin > 30) fin = true;
  if (p.prox) { const e = w.enemyOf(p.owner); if (hyp(p.x - e.x, p.y - (e.y - 12)) < p.prox) fin = true; }
  if (p.x < 0 || p.x > VW || p.y > VH) fin = true;
  if (fin) { if (p.endBoom) BOOM(w, p); p.dead = true; }
}
function steerTo(p, w, turn, minSp, maxSp, dt) { const e = w.enemyOf(p.owner); w.steer(p, e.x, e.y - 12, turn, dt, minSp, maxSp); }
function bolt(w, owner, x, y, ang, len, pts, carveR = 7) {
  const path = [[x, y]]; let cx = x, cy = y; const hit = new Set();
  for (let d = 0; d < len; d += 13) {
    ang += rnd(-.38, .38); cx += Math.cos(ang) * 13; cy += Math.sin(ang) * 13; path.push([cx, cy]);
    for (const tk of w.tanks) if (!hit.has(tk) && hyp(cx - tk.x, cy - (tk.y - 12)) < tk.r + 9) { hit.add(tk); w.award(owner, tk, pts); FX.explosion(tk.x, tk.y - 12, 14, 'elec'); }
    if (T.solid(cx, cy)) { T.carve(cx, cy, carveR); FX.explosion(cx, cy, 10, 'tiny'); break; }
  }
  FX.beam(path, '#7ad8ff', 2.4, .38, '#ffffff');
}
const surfaceAt = (x, from) => T.surfaceY(x, Math.max(0, from)) - 3;
