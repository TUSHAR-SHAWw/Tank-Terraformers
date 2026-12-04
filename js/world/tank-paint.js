'use strict';
// tank paint finishes
/* ---- tank art helpers: shapes + paint finishes ---- */
const polyPath = pts => { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); return p; };
const CAMO = (() => { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; return Array.from({ length: 24 }, () => [r() * 66 - 33, -r() * 34, 3 + r() * 6, 2 + r() * 4.5, r() < .5 ? 1 : 0]); })();
const STARS = (() => { let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; return Array.from({ length: 30 }, () => [r() * 62 - 31, -r() * 33, .5 + r() * 1.1, r() * 6]); })();
const LAVA_H = [[[-22, -10], [-15, -13], [-10, -10.5], [-3, -15], [3, -12], [9, -16.5], [16, -12]], [[8, -9.5], [12, -12.5], [20, -11]]];
const LAVA_T = [[[-9, -18], [-4, -22], [0, -20], [4, -26]], [[2, -19], [8, -22]]];
function glowStroke(c, path, col, time) { c.save(); c.shadowColor = col; c.shadowBlur = 8 + 4 * Math.sin(time * 4); c.strokeStyle = col; c.lineWidth = 1.5; c.stroke(path); c.restore(); }
function paintFinish(c, P, path, part, time) {
  const hull = part === 'hull';
  c.save(); c.clip(path);
  switch (P.fin) {
    case 'metal': { const g = c.createLinearGradient(-26, -30, 26, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.32, 'rgba(255,255,255,.7)'); g.addColorStop(.42, 'rgba(255,255,255,0)'); g.addColorStop(.66, 'rgba(255,255,255,.32)'); g.addColorStop(.74, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.3)'); c.fillStyle = g; c.fillRect(-40, -40, 80, 50); break; }
    case 'camo': for (const b of CAMO) { c.fillStyle = b[4] ? P.c3 : P.c2; c.beginPath(); c.ellipse(b[0], b[1], b[2], b[3], b[0] * .21, 0, TAU); c.fill(); } break;
    case 'stripe': c.fillStyle = P.c2; if (hull) { c.fillRect(-40, -17, 80, 2.4); c.fillRect(-40, -13.6, 80, 1.3); } else c.fillRect(-2.4, -40, 4.8, 40); break;
    case 'flame': if (hull) { for (const [y, len] of [[-9.5, 36], [-13.5, 28], [-16.5, 19]]) { const L = len + Math.sin(time * 12 + y) * 2.5, g = c.createLinearGradient(26, 0, 26 - L, 0); g.addColorStop(0, '#fff2a8'); g.addColorStop(.4, '#ffa030'); g.addColorStop(1, 'rgba(255,50,20,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(27, y - 3.6); c.quadraticCurveTo(26 - L * .55, y - 3, 26 - L, y + Math.sin(time * 9 + y) * 1.2); c.quadraticCurveTo(26 - L * .55, y + 3, 27, y + 3.6); c.closePath(); c.fill(); } } break;
    case 'rainbow': { const g = c.createLinearGradient(-30, 0, 30, 0); for (let k = 0; k <= 6; k++) g.addColorStop(k / 6, 'hsl(' + ((k * 60 + time * 140) % 360) + ',90%,58%)'); c.globalAlpha = .9; c.fillStyle = g; c.fillRect(-40, -40, 80, 50); c.globalAlpha = 1; const v = c.createLinearGradient(0, -30, 0, 0); v.addColorStop(0, 'rgba(255,255,255,.38)'); v.addColorStop(.5, 'rgba(255,255,255,0)'); v.addColorStop(1, 'rgba(0,0,0,.38)'); c.fillStyle = v; c.fillRect(-40, -40, 80, 50); break; }
    case 'lava': { const lines = hull ? LAVA_H : LAVA_T, pu = .7 + .3 * Math.sin(time * 3);
      for (const ln of lines) { c.beginPath(); ln.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.strokeStyle = 'rgba(255,90,20,' + (.4 * pu) + ')'; c.lineWidth = 4; c.stroke(); c.strokeStyle = '#ffc040'; c.lineWidth = 1.3; c.stroke(); } break; }
    case 'galaxy': { let g = c.createRadialGradient(-8, -14, 1, -8, -14, 24); g.addColorStop(0, 'rgba(255,110,210,.55)'); g.addColorStop(1, 'rgba(255,110,210,0)'); c.fillStyle = g; c.fillRect(-40, -40, 80, 50);
      g = c.createRadialGradient(12, -9, 1, 12, -9, 20); g.addColorStop(0, 'rgba(90,200,255,.5)'); g.addColorStop(1, 'rgba(90,200,255,0)'); c.fillStyle = g; c.fillRect(-40, -40, 80, 50);
      for (const s of STARS) { c.globalAlpha = .45 + .55 * Math.sin(time * 3 + s[3]); c.fillStyle = '#fff'; c.fillRect(s[0], s[1], s[2], s[2]); } c.globalAlpha = 1; break; }
  }
  c.restore();
}
