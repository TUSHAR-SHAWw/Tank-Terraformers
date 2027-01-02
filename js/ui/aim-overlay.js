'use strict';
// aim path drawn on the canvas
/* ---------------------------------------------------- aim overlay (canvas) */
const AIM_SHOW = 1;   // fraction of the predicted path shown while aiming (1 = the whole path, down to the landing spot)
/** World position of the round aim handle at the end of the power line (same maths as aimFrom in ui/input.js). */
function aimHandlePos(t) { const hpx = t.x + Math.sin(t.tilt) * 19, hpy = t.y - Math.cos(t.tilt) * 19, hD = Math.max(44, t.power * 2.3); return { x: hpx + Math.cos(t.angle * DEG) * hD, y: hpy - Math.sin(t.angle * DEG) * hD }; }
function drawAimOverlay(c) {
  if (G.st !== 'aim' && G.st !== 'ai') return;
  const t = G.me; if (!t) return;
  const a = aimOf(t);
  if (t.impact && !t.ai) { const q = t.impact; c.save(); c.globalAlpha = .55; c.strokeStyle = t.color; c.lineWidth = 2; c.beginPath(); c.moveTo(q.x - 7, q.y - 7); c.lineTo(q.x + 7, q.y + 7); c.moveTo(q.x + 7, q.y - 7); c.lineTo(q.x - 7, q.y + 7); c.stroke(); c.fillStyle = t.color; c.font = `700 ${Math.round(12 * Math.max(1, .8 / Stage.s))}px sans-serif`; c.textAlign = 'center'; c.fillText('last shot', q.x, q.y - 12); c.restore(); }
  if (t.ai && !(G.ai && G.ai.phase === 'aim')) return;   // the bot's guide shows while it aims
  // power meter line
  // the drag handle sits exactly where a finger/mouse would have to be to give the current aim (same maths as aimFrom), so grabbing it never makes the aim jump
  const hpx = t.x + Math.sin(t.tilt) * 19, hpy = t.y - Math.cos(t.tilt) * 19, hD = Math.max(44, t.power * 2.3), ex = hpx + Math.cos(t.angle * DEG) * hD, ey = hpy - Math.sin(t.angle * DEG) * hD;
  c.save(); c.lineCap = 'round'; c.setLineDash([2, 7]); c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(a.x + a.dx * 6, a.y + a.dy * 6); c.lineTo(ex, ey);
  c.save(); c.strokeStyle = 'rgba(0,0,0,.85)'; c.lineWidth = 7.5; c.stroke(); c.restore();                 // dark halo so it never washes out on bright sky
  c.stroke(); c.setLineDash([]);
  if (!t.ai) {                                                 // no drag handle on the bot: semi-transparent drag handle with a 4-way arrow icon
    const now = performance.now(), R = 18 + Math.sin(now / 320) * 1.2;
    if (!t.manual && (G.fired || 0) < 4) { const ph = (now % 1400) / 1400; c.globalAlpha = (1 - ph) * .5; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(ex, ey, R + ph * 16, 0, TAU); c.stroke(); }   // "grab me" pulse until the player aims
    c.globalAlpha = .3; c.fillStyle = t.color; c.beginPath(); c.arc(ex, ey, R, 0, TAU); c.fill();
    c.globalAlpha = .6; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(ex, ey, R, 0, TAU); c.stroke();
    c.globalAlpha = .75; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 2; c.beginPath();
    for (const [ux, uy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const tx = ex + ux * 10, ty = ey + uy * 10; c.moveTo(ex + ux * 3, ey + uy * 3); c.lineTo(tx, ty); c.moveTo(tx - ux * 3 - uy * 3, ty - uy * 3 + ux * 3); c.lineTo(tx, ty); c.lineTo(tx - ux * 3 + uy * 3, ty - uy * 3 - ux * 3); }
    c.stroke(); c.globalAlpha = 1;
  }
  // full trajectory preview up to the landing point
  const wp = WMAP[firingId(t)], mode = wp && wp.ai.mode;
  if (wp && wp.self && wp.ai.eval !== 'hop') { c.restore(); return; }
  if (mode === 'laser' || mode === 'rail') {
    let d = 0, ex = a.x, ey = a.y; while (d < 1600) { d += 6; ex = a.x + a.dx * d; ey = a.y + a.dy * d; if (ex < -20 || ex > VW + 20 || ey > VH || T.solid(ex, ey)) break; }
    ex = a.x + (ex - a.x) * AIM_SHOW; ey = a.y + (ey - a.y) * AIM_SHOW;
    c.globalAlpha = .55; c.strokeStyle = t.color; c.lineWidth = 2; c.setLineDash([3, 8]); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(ex, ey); c.stroke(); c.setLineDash([]);
    if (AIM_SHOW >= 1) { c.globalAlpha = .9; c.beginPath(); c.arc(ex, ey, 7, 0, TAU); c.stroke(); }
  } else if (!(wp && wp.ai.eval === 'hop') && !World.enemyOf(t).cloak) {
    const g = wp ? wp.flight.g : 1, en = World.enemyOf(t); let x = a.x, y = a.y, vx = a.vx, vy = a.vy; const dt = 1 / 60;
    const pts = [[a.x, a.y]]; let steps = 0;
    for (let i = 0; i < 420; i++) {
      vy += GRAV * g * dt; /* the aim preview ignores wind: players must read the wind bar themselves */ const bx = x; x += vx * dt; y += vy * dt; steps = i + 1;
      for (const e of World.traps) { const w = e.wall; if (w && y >= w.top && (bx - w.x) * (x - w.x) < 0) { x = 2 * w.x - x; vx = -vx; pts.push([w.x, y]); } }
      if (i % 4 === 3) pts.push([x, y]);
      if (x < -40 || x > VW + 40 || y > VH + 10 || (y > 0 && T.solid(x, y)) || (en && Math.hypot(x - en.x, y - (en.y - 12)) < en.r + 3)) break;
    }
    if (AIM_SHOW >= 1) pts.push([x, y]);   // make sure the path ends exactly on the landing spot
    else pts.length = Math.max(2, Math.floor(pts.length * AIM_SHOW));
    pts.forEach((q, i) => {                                       // dark halo + white dot: readable on any sky or ground
      const al = Math.max(.3, .95 - i / pts.length * .6);
      c.globalAlpha = Math.max(.75, al); c.fillStyle = '#000'; c.beginPath(); c.arc(q[0], q[1], 5.4, 0, TAU); c.fill();      // solid black outline
      c.fillStyle = '#fff'; c.beginPath(); c.arc(q[0], q[1], 3.5, 0, TAU); c.fill();
    });
    if (AIM_SHOW >= 1) {                                          // landing marker at the end of the path
      const lp = pts[pts.length - 1], pulse = 9 + Math.sin(performance.now() / 160) * 1.5, blocked = steps < 18;
      c.globalAlpha = .95; c.strokeStyle = '#000'; c.lineWidth = 6.5; c.beginPath(); c.arc(lp[0], lp[1], pulse, 0, TAU); c.stroke();
      c.strokeStyle = blocked ? '#ff6a5a' : t.color; c.lineWidth = 3; c.beginPath(); c.arc(lp[0], lp[1], pulse, 0, TAU); c.stroke();
      c.globalAlpha = .9; c.fillStyle = blocked ? '#ff6a5a' : '#fff'; c.beginPath(); c.arc(lp[0], lp[1], 2.6, 0, TAU); c.fill();
    } else if (steps < 18) { c.globalAlpha = .95; c.strokeStyle = '#ff6a5a'; c.lineWidth = 3; c.beginPath(); c.arc(a.x + a.dx * 14, a.y + a.dy * 14, 9, 0, TAU); c.stroke(); }   // blocked right at the barrel
  }
  c.restore();
}
