'use strict';
// scenery drawing
const ell = (c, x, y, rx, ry, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); };
const PROP_DRAW = {
  tuft(c, p, pal, sw) { c.lineCap = 'round'; c.lineWidth = 1.3; for (let i = -2; i <= 2; i++) { const h = 6 + (i & 1 ? 0 : 3) + (i === 0 ? 2 : 0); c.strokeStyle = i & 1 ? pal.g2 : pal.g1; c.beginPath(); c.moveTo(i * 1.5, 0); c.quadraticCurveTo(i * 2.2 + sw * h * .4, -h * .6, i * 3 + sw * h, -h); c.stroke(); } },
  flower(c, p, pal, sw) { const h = 11, x = sw * 9; c.strokeStyle = pal.g2; c.lineWidth = 1.3; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(sw * 5, -h * .5, x, -h); c.stroke(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; ell(c, x + Math.cos(a) * 2.4, -h + Math.sin(a) * 2.4, 1.9, 1.9, p.c); } ell(c, x, -h, 1.5, 1.5, '#ffe27a'); },
  bush(c, p, pal) { ell(c, -5, -4, 6, 5, pal.g2); ell(c, 5, -4, 6, 5, pal.g2); ell(c, 0, -7, 7, 6, pal.g2); ell(c, -2, -9, 4, 3, pal.g1); },
  tree(c, p, pal, sw) { c.fillStyle = pal.trunk; c.fillRect(-1.8, -14, 3.6, 14); const x = sw * 3; ell(c, x - 6, -19, 7, 6.5, pal.g2); ell(c, x + 6, -19, 7, 6.5, pal.g2); ell(c, x, -25, 8.5, 7.5, pal.g2); ell(c, x - 2, -27, 5, 4, pal.g1); },
  pine(c, p, pal, sw) {
    c.fillStyle = pal.trunk; c.fillRect(-1.5, -6, 3, 6);
    for (let i = 0; i < 3; i++) { const y = -5 - i * 9, w = 11 - i * 3, x = sw * (2 + i * 2); c.fillStyle = '#4f8a9c'; c.beginPath(); c.moveTo(-w + x * .3, y); c.lineTo(x, y - 14); c.lineTo(w + x * .3, y); c.closePath(); c.fill(); c.fillStyle = pal.g1; c.beginPath(); c.moveTo(-w * .55 + x * .3, y - 6.5); c.lineTo(x, y - 14); c.lineTo(w * .55 + x * .3, y - 6.5); c.quadraticCurveTo(x, y - 9, -w * .55 + x * .3, y - 6.5); c.fill(); }
  },
  cactus(c, p, pal) { c.fillStyle = pal.acc; rrect(c, -3, -26, 6, 26, 3); c.fill(); rrect(c, -10, -13, 8, 3.5, 1.7); c.fill(); rrect(c, -10, -21, 3.5, 11, 1.7); c.fill(); rrect(c, 2, -10, 8, 3.5, 1.7); c.fill(); rrect(c, 6.5, -17, 3.5, 10, 1.7); c.fill(); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(-1.5, -24, 1.4, 22); },
  rock(c, p, pal, sw, t) {
    c.fillStyle = pal.rock; c.beginPath(); c.moveTo(-8, 1); c.lineTo(-6, -6); c.lineTo(-1, -9); c.lineTo(5, -7); c.lineTo(8, 0); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.moveTo(-6, -6); c.lineTo(-1, -9); c.lineTo(1, -4); c.lineTo(-4, -2); c.closePath(); c.fill();
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.moveTo(5, -7); c.lineTo(8, 0); c.lineTo(0, 1); c.lineTo(2, -4); c.closePath(); c.fill();
    if (World.ti === 3) { c.strokeStyle = pal.acc; c.lineWidth = 1; c.globalAlpha = .55 + .3 * Math.sin(t * 3 + p.ph); c.beginPath(); c.moveTo(-3, -1); c.lineTo(0, -4); c.lineTo(3, -2); c.stroke(); c.globalAlpha = 1; }
  },
  dead(c, p, pal) { c.strokeStyle = pal.trunk; c.lineCap = 'round'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-2, -12, 1, -24); c.stroke(); c.lineWidth = 1.8; c.beginPath(); c.moveTo(-1, -12); c.lineTo(-8, -19); c.moveTo(0, -17); c.lineTo(7, -25); c.moveTo(1, -22); c.lineTo(-3, -30); c.stroke(); },
  vent(c, p, pal, sw, t) { c.fillStyle = pal.rock; c.beginPath(); c.moveTo(-7, 1); c.lineTo(-3, -8); c.lineTo(3, -8); c.lineTo(7, 1); c.closePath(); c.fill(); ell(c, 0, -8, 3.2, 1.4, '#1a0c0c'); c.globalCompositeOperation = 'lighter'; ell(c, 0, -8, 4, 2, 'rgba(255,110,40,' + (.45 + .25 * Math.sin(t * 5 + p.ph)) + ')'); c.globalCompositeOperation = 'source-over'; },
  mush(c, p, pal, sw, t) {
    const gl = World.ti === 4; c.fillStyle = gl ? '#d8c8ff' : '#e8dcc8'; c.fillRect(-1.6, -7, 3.2, 7);
    c.fillStyle = gl ? pal.g2 : '#e0524a'; c.beginPath(); c.ellipse(0, -7, 7, 5.5, 0, Math.PI, 0); c.fill();
    const dot = gl ? pal.acc : '#fff'; ell(c, -2.5, -9, 1.2, 1.2, dot); ell(c, 2.5, -8, 1, 1, dot); ell(c, 0, -11, 1, 1, dot);
    if (gl) { c.globalCompositeOperation = 'lighter'; ell(c, 0, -7, 11, 8, 'rgba(160,110,255,' + (.14 + .08 * Math.sin(t * 2 + p.ph)) + ')'); c.globalCompositeOperation = 'source-over'; }
  },
  crystal(c, p, pal, sw, t) {
    for (const [x, h, w] of [[-4, 9, 2.6], [0, 15, 3.2], [4.5, 10, 2.4]]) { c.fillStyle = pal.acc; c.beginPath(); c.moveTo(x - w, 0); c.lineTo(x - w * .7, -h * .7); c.lineTo(x, -h); c.lineTo(x + w * .7, -h * .7); c.lineTo(x + w, 0); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.moveTo(x - w * .6, -1); c.lineTo(x - w * .5, -h * .65); c.lineTo(x, -h); c.lineTo(x - w * .1, -h * .5); c.closePath(); c.fill(); }
    c.globalCompositeOperation = 'lighter'; ell(c, 0, -7, 12, 9, hexA(pal.acc, .1 + .06 * Math.sin(t * 2.4 + p.ph))); c.globalCompositeOperation = 'source-over';
  },
  coral(c, p, pal, sw) { const col = p.ph > 3 ? pal.g1 : pal.acc; c.lineCap = 'round'; c.lineWidth = 2.4; c.strokeStyle = col; for (const i of [-1, 0, 1]) { const ex = i * 8 + sw * 7, ey = -14 - (i === 0 ? 5 : 0); c.beginPath(); c.moveTo(i * 3, 0); c.quadraticCurveTo(i * 6 + sw * 5, -8, ex, ey); c.stroke(); ell(c, ex, ey, 2.4, 2.4, col); } },
  skull(c) { ell(c, 0, -4, 4.5, 4, '#efe6d2'); c.fillStyle = '#efe6d2'; c.fillRect(-2.5, -2, 5, 4); ell(c, -1.7, -4.2, 1.1, 1.3, '#2a2230'); ell(c, 1.7, -4.2, 1.1, 1.3, '#2a2230'); },
  mound(c, p, pal) { c.fillStyle = pal.g1; c.beginPath(); c.ellipse(0, 1, 11, 6, 0, Math.PI, 0); c.fill(); c.fillStyle = 'rgba(120,160,200,.35)'; c.beginPath(); c.ellipse(3, 1, 8, 3, 0, 0, Math.PI); c.fill(); }
};
