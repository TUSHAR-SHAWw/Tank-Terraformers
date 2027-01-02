'use strict';
// tank driving step, projectile styles and drawing
/* =====================================================================
   WORLD — tanks, projectiles, blobs, explosions, effects, rendering
   ===================================================================== */
const SIM_DT = 1 / 180;

/* One small slice of driving (dir may be fractional, |dir| <= 1). Slope-following with no forward "head" probes,
   so crater rims, rubble and steep ramps are climbed instead of blocking. Returns the new position, or null if a wall stops it. */
function walkStep(x, y, dir, climb = 5) {
  const nx = x + dir;
  if ((dir < 0 && nx < 20) || (dir > 0 && nx > VW - 20)) return null;   // only block walking further out: a tank knocked past the margin can still walk back
  const lead = Math.sign(dir) * 6;
  let trail = true;   // whether the back of the hull counts as footing
  const foot = (xx, yy) => T.solid(xx, yy) || T.solid(xx + lead, yy) || (trail && T.solid(xx - lead, yy));
  const lim = Math.ceil(climb * Math.abs(dir)) + TUNE.movement.slopeBoost;                 // max rise / drop for this slice
  let ny = y;
  if (foot(nx, ny)) {
    let k = 0; while (foot(nx, ny) && k < lim) { ny--; k++; }   // step up the slope
    if (foot(nx, ny)) {                                          // only something behind us (a needle under the hull) must not pin the tank
      trail = false; ny = y; k = 0; while (foot(nx, ny) && k < lim) { ny--; k++; }
      if (foot(nx, ny)) return null;
    }
  }  else { let k = 0; while (!foot(nx, ny + 1) && k < lim) { ny++; k++; } }                                          // hug the ground downhill (a real cliff = fall)
  if (T.solid(nx, ny - 21)) return null;                                                                      // low ceiling right above the hull
  return { x: nx, y: ny };
}
function dropToGround(x, y) { let n = 0; while (!T.solid(x, y + 1) && y < VH && n++ < 700) y++; return y; }

const WSTY = {
  shell: { s: 'shell', c: '#ffd27a', t: 'smoke' }, bertha: { s: 'shell', c: '#ff9a5a', t: 'smoke', k: 1.6 }, triple: { s: 'shell', c: '#ffe27a', t: 'smoke', k: .8 }, fan: { s: 'shell', c: '#ffc04a', t: 'smoke', k: .75 },
  sniper: { s: 'slug', c: '#e8f4ff', t: 'streak' }, nuke: { s: 'nuke', c: '#ffee66', t: 'fire', k: 1.3 }, mega: { s: 'nuke', c: '#ff6a3a', t: 'fire', k: 1.7 },
  hopper: { s: 'ball', c: '#ffb0f0', t: 'spark' }, skipper: { s: 'disc', c: '#8ae8ff', t: 'spark' }, wreck: { s: 'iron', c: '#c0c8e0', t: 'dust' },
  seeker: { s: 'rocket', c: '#ff8a8a', t: 'rocket' }, quad: { s: 'rocket', c: '#ffa0d0', t: 'rocket' }, plumb: { s: 'bomb', c: '#b0ffb0', t: 'smoke' }, zapper: { s: 'orb', c: '#7ad8ff', t: 'elec' },
  cluster: { s: 'bomb', c: '#ffcf5a', t: 'smoke' }, crackers: { s: 'rocket', c: '#ff8a5a', t: 'rocket' }, scatter: { s: 'shell', c: '#ffb24a', t: 'smoke' }, chain: { s: 'bomb', c: '#ff7a7a', t: 'smoke' },
  carpet: { s: 'bomb', c: '#d8ff7a', t: 'smoke' }, frag: { s: 'shell', c: '#ffe05a', t: 'spark' }, split: { s: 'rocket', c: '#ff6aa8', t: 'rocket' }, kernel: { s: 'ball', c: '#fff0a0', t: 'spark', k: .8 },
  dirtball: { s: 'clod', c: '#c89a6a', t: 'dust' }, mud: { s: 'clod', c: '#a8825a', t: 'dust' }, tunneler: { s: 'drill', c: '#9ad8a0', t: 'smoke' }, piston: { s: 'block', c: '#c0b0ff', t: 'streak' },
  cratering: { s: 'shell', c: '#b08a6a', t: 'smoke' }, rampart: { s: 'block', c: '#9a8aff', t: 'spark' }, burrower: { s: 'drill', c: '#e0a070', t: 'dust' }, deep: { s: 'slug', c: '#ff9ad0', t: 'streak' },
  napalm: { s: 'fire', c: '#ff8a3a', t: 'fire' }, magma: { s: 'lava', c: '#ff4a2a', t: 'fire' }, acid: { s: 'glob', c: '#b6ff5a', t: 'acid' }, sleet: { s: 'ice', c: '#b8ecff', t: 'ice' },
  storm: { s: 'orb', c: '#7ad8ff', t: 'elec' }, well: { s: 'void', c: '#b07aff', t: 'void' }, wild: { s: 'wild', c: '#ff5adf', t: 'spark' }, meteor: { s: 'fire', c: '#ffc87a', t: 'fire', k: 1.2 },
  quicksand: { s: 'clod', c: '#e0b860', t: 'dust', k: 1.2 }, glue: { s: 'glob', c: '#fff0a0', t: 'spark', k: 1.3 }, digger: { s: 'drill', c: '#c9d2e8', t: 'dust', k: 1.2 },
  mountain: { s: 'clod', c: '#98a4b8', t: 'dust', k: 1.9 }, remover: { s: 'block', c: '#ff9a7a', t: 'spark', k: 1.2 }, bpaint: { s: 'glob', c: '#ff5ad8', t: 'spark', k: 1.3 },
  springer: { s: 'shell', c: '#ff8ae8', t: 'smoke', k: 1.1 }, pogo: { s: 'ball', c: '#ff7ae0', t: 'spark', k: 1.2 }, rubber: { s: 'bomb', c: '#ff9af0', t: 'smoke' }
};
function drawShot(c, p, st, t) {
  const ang = Math.atan2(p.vy, p.vx), k = (st.k || 1) * clamp(p.size / 3.2, .7, 1.5), col = st.c, sp = hyp(p.vx, p.vy), sh = st.s;
  c.save(); c.translate(p.x, p.y);
  c.globalCompositeOperation = 'lighter';
  const gl = c.createRadialGradient(0, 0, 0, 0, 0, 15 * k); gl.addColorStop(0, hexA(col, .5)); gl.addColorStop(1, hexA(col, 0)); c.fillStyle = gl; c.beginPath(); c.arc(0, 0, 15 * k, 0, TAU); c.fill();
  c.globalCompositeOperation = 'source-over';
  c.rotate(ang); c.scale(k, k); c.lineJoin = 'round'; c.lineCap = 'round';
  const grad = (x0, y0, x1, y1, a, b) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
  const sphere = (r, hi, mid, lo) => { const g = c.createRadialGradient(-r * .35, -r * .35, r * .1, 0, 0, r); g.addColorStop(0, hi); g.addColorStop(.45, mid); g.addColorStop(1, lo); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); };
  if (sh === 'shell') {
    c.fillStyle = grad(0, -2.4, 0, 2.4, '#eef1fa', '#6a7088'); rrect(c, -6, -2.3, 10, 4.6, 1.8); c.fill();
    c.fillStyle = col; c.beginPath(); c.moveTo(4, -2.3); c.quadraticCurveTo(8.5, -1.6, 10.5, 0); c.quadraticCurveTo(8.5, 1.6, 4, 2.3); c.closePath(); c.fill(); c.fillRect(-2.4, -2.3, 1.9, 4.6);
    c.fillStyle = '#4a4f66'; c.beginPath(); c.moveTo(-6, -2.3); c.lineTo(-8.6, -4.2); c.lineTo(-4.6, -2.3); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-6, 2.3); c.lineTo(-8.6, 4.2); c.lineTo(-4.6, 2.3); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(-4.5, -1.8, 7, .9);
  } else if (sh === 'rocket') {
    const fl = 7 + Math.random() * 6; c.globalCompositeOperation = 'lighter';
    c.fillStyle = grad(-6, 0, -7 - fl, 0, 'rgba(255,245,190,.95)', 'rgba(255,80,20,0)'); c.beginPath(); c.moveTo(-6, -2.2); c.lineTo(-7 - fl, 0); c.lineTo(-6, 2.2); c.closePath(); c.fill(); c.globalCompositeOperation = 'source-over';
    c.fillStyle = grad(0, -2.2, 0, 2.2, '#f2f4fb', '#8a90a8'); rrect(c, -7, -2.2, 12, 4.4, 1.5); c.fill();
    c.fillStyle = col; c.beginPath(); c.moveTo(5, -2.2); c.lineTo(10.5, 0); c.lineTo(5, 2.2); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(-7, -2.2); c.lineTo(-10, -5.2); c.lineTo(-3.5, -2.2); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-7, 2.2); c.lineTo(-10, 5.2); c.lineTo(-3.5, 2.2); c.closePath(); c.fill(); c.fillRect(-1, -2.2, 1.6, 4.4);
  } else if (sh === 'slug') {
    c.globalCompositeOperation = 'lighter'; c.strokeStyle = hexA(col, .45); c.lineWidth = 5; c.beginPath(); c.moveTo(-28, 0); c.lineTo(4, 0); c.stroke();
    c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(-14, 0); c.lineTo(7, 0); c.stroke(); c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(3, -1.6); c.lineTo(9, 0); c.lineTo(3, 1.6); c.closePath(); c.fill();
  } else if (sh === 'nuke') {
    const pu = .5 + .5 * Math.sin(t * 9); c.globalCompositeOperation = 'lighter'; ell(c, 0, 0, 12, 12, hexA(col, .1 + .12 * pu)); c.globalCompositeOperation = 'source-over';
    c.fillStyle = grad(0, -5.5, 0, 5.5, '#7a8096', '#2a2d3a'); c.beginPath(); c.ellipse(0, 0, 9, 5.5, 0, 0, TAU); c.fill();
    c.save(); c.beginPath(); c.ellipse(0, 0, 9, 5.5, 0, 0, TAU); c.clip(); c.fillStyle = col; c.fillRect(-2.5, -6, 4.5, 12); c.restore();
    c.fillStyle = '#3a3e52'; c.beginPath(); c.moveTo(-8, -3.5); c.lineTo(-12, -7); c.lineTo(-5, -4.5); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-8, 3.5); c.lineTo(-12, 7); c.lineTo(-5, 4.5); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(1, -2.6, 5, 1.2, 0, 0, TAU); c.fill();
  } else if (sh === 'ball') { sphere(4, '#ffffff', col, shade(col, .45)); }
  else if (sh === 'disc') { const ry = 1.6 + Math.abs(Math.sin(t * 10 + p.x * .02)) * 2.6; c.fillStyle = grad(0, -ry, 0, ry, '#ffffff', shade(col, .6)); c.beginPath(); c.ellipse(0, 0, 5.4, ry, 0, 0, TAU); c.fill(); c.strokeStyle = col; c.lineWidth = .8; c.stroke(); }
  else if (sh === 'iron') { sphere(5.5, '#f4f6ff', '#8a90a8', '#23252f'); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = .8; c.beginPath(); c.arc(0, 0, 4.4, 3.4, 5.2); c.stroke(); }
  else if (sh === 'bomb') {
    c.fillStyle = grad(0, -4.6, 0, 4.6, shade(col, 1.15), shade(col, .45)); c.beginPath(); c.ellipse(0, 0, 6, 4.6, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(20,20,40,.55)'; c.fillRect(-.8, -4.4, 1.8, 8.8); c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(1.5, -2.4, 2.4, 1, 0, 0, TAU); c.fill();
    c.strokeStyle = '#2a2d3a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-5.4, -1.2); c.quadraticCurveTo(-8, -3, -9.5, -2); c.stroke();
    c.globalCompositeOperation = 'lighter'; ell(c, -9.5, -2, 1.6 + Math.random() * 1.4, 1.6 + Math.random() * 1.4, '#ffd27a'); c.globalCompositeOperation = 'source-over';
  } else if (sh === 'orb') {
    c.globalCompositeOperation = 'lighter'; ell(c, 0, 0, 5.5, 5.5, hexA(col, .5)); ell(c, 0, 0, 2.8, 2.8, '#ffffff');
    c.strokeStyle = col; c.lineWidth = 1; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 0, 5 + i * 1.7, t * 6 + i * 2.1, t * 6 + i * 2.1 + 2); c.stroke(); }
    c.strokeStyle = '#fff'; c.lineWidth = .8; for (let i = 0; i < 2; i++) { const a = rnd(TAU); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a + .4) * 5, Math.sin(a + .4) * 5); c.lineTo(Math.cos(a) * 10, Math.sin(a) * 10); c.stroke(); }
    c.globalCompositeOperation = 'source-over';
  } else if (sh === 'clod') {
    c.rotate(t * 5 + p.x * .05); const cs = [[0, 0, 3.8, 1], [-2.8, 1.2, 2.5, .8], [2.6, -1.5, 2.3, 1.15], [1, 2.6, 1.9, .7]];
    for (const [x, y, r, b] of cs) { c.fillStyle = shade(col, b); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(-1, -1.4, 1.3, 0, TAU); c.fill();
  } else if (sh === 'drill') {
    c.fillStyle = grad(0, -3.8, 0, 3.8, shade(col, 1.2), shade(col, .5)); c.beginPath(); c.moveTo(-6, -3.8); c.lineTo(9, 0); c.lineTo(-6, 3.8); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(20,16,30,.55)'; c.lineWidth = 1; for (let i = 0; i < 3; i++) { const x = -5 + ((t * 40 + i * 5) % 13), h = 3.8 * (1 - (x + 6) / 15); c.beginPath(); c.moveTo(x - 1, -h); c.lineTo(x + 1, h); c.stroke(); }
    c.fillStyle = '#4a4f66'; rrect(c, -9, -4, 4, 8, 1.5); c.fill();
  } else if (sh === 'block') {
    c.fillStyle = grad(0, -3.6, 0, 3.6, shade(col, 1.2), shade(col, .55)); rrect(c, -5.5, -3.6, 11, 7.2, 1.6); c.fill(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-2, -2); c.lineTo(1, 0); c.lineTo(-2, 2); c.moveTo(2, -2); c.lineTo(5, 0); c.lineTo(2, 2); c.stroke();
  } else if (sh === 'fire') {
    const fl = 6 + Math.random() * 5; c.globalCompositeOperation = 'lighter';
    c.fillStyle = grad(5, 0, -9 - fl, 0, 'rgba(255,250,200,.95)', 'rgba(255,70,20,0)'); c.beginPath(); c.moveTo(5.5, 0); c.quadraticCurveTo(0, -5, -9 - fl, 0); c.quadraticCurveTo(0, 5, 5.5, 0); c.fill();
    ell(c, 0, 0, 3.2, 3.2, 'rgba(255,255,230,.9)'); c.globalCompositeOperation = 'source-over';
  } else if (sh === 'lava') {
    sphere(5, '#ffe08a', '#ff5a1a', '#3a1008'); c.strokeStyle = 'rgba(255,220,100,.9)'; c.lineWidth = .9; c.beginPath(); c.moveTo(-3, -1); c.lineTo(-.5, 1); c.lineTo(2.4, -.8); c.moveTo(0, 2); c.lineTo(1, 4); c.stroke();
  } else if (sh === 'glob') {
    c.fillStyle = hexA(col, .6); c.beginPath(); c.arc(0, 0, 4.6, 0, TAU); c.fill(); c.strokeStyle = 'rgba(235,255,190,.9)'; c.lineWidth = .9; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(-1.4, -1.6, 1.1, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(1.5, 1.3, 1, 0, TAU); c.fill();
  } else if (sh === 'ice') {
    c.rotate(t * 3 + p.y * .03); c.fillStyle = grad(0, -6, 0, 6, '#ffffff', col); c.beginPath(); c.moveTo(0, -6.5); c.lineTo(3.2, 0); c.lineTo(0, 6.5); c.lineTo(-3.2, 0); c.closePath(); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = .8; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.moveTo(0, -5); c.lineTo(1.4, -.5); c.lineTo(0, 1); c.lineTo(-1, -.5); c.closePath(); c.fill();
  } else if (sh === 'void') {
    c.globalCompositeOperation = 'lighter'; ell(c, 0, 0, 10, 10, hexA(col, .22)); c.globalCompositeOperation = 'source-over';
    c.save(); c.rotate(t * 3); c.strokeStyle = col; c.lineWidth = 1.8; c.beginPath(); c.ellipse(0, 0, 8.5, 3, 0, 0, TAU); c.stroke(); c.restore();
    c.fillStyle = '#07040f'; c.beginPath(); c.arc(0, 0, 4.3, 0, TAU); c.fill(); c.strokeStyle = hexA('#e6b8ff', .8); c.lineWidth = .8; c.stroke();
  } else if (sh === 'wild') {
    const h = (t * 420) % 360; sphere(4.4, '#ffffff', 'hsl(' + h + ',95%,62%)', 'hsl(' + ((h + 60) % 360) + ',80%,30%)');
    c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const a = t * 9 + i * 2.1; ell(c, Math.cos(a) * 8, Math.sin(a) * 8, 1.3, 1.3, 'hsl(' + ((h + i * 90) % 360) + ',100%,70%)'); } c.globalCompositeOperation = 'source-over';
  }
  c.restore();
}

/* ---- bundle weapons: in-flight looks ---- */
Object.assign(WSTY, {
  overcharge: { s: 'orb', c: '#ffef5a', t: 'spark' }, thornguard: { s: 'orb', c: '#8aff8a', t: 'spark' }, siphon: { s: 'glob', c: '#ffa0c0', t: 'spark' },
  firewall: { s: 'glob', c: '#ff8a2a', t: 'fire', k: 1.2 }, fuelspill: { s: 'glob', c: '#c89a4a', t: 'spark' }, volcano: { s: 'clod', c: '#ff5a1a', t: 'fire', k: 1.3 },
  windanchor: { s: 'orb', c: '#b8ecff', t: 'spark' }, balllightning: { s: 'orb', c: '#7ad8ff', t: 'elec', k: 1.2 }, thunderhead: { s: 'orb', c: '#9a9aff', t: 'elec' },
  sticky: { s: 'bomb', c: '#ffd24a', t: 'spark' }, bunkerbuster: { s: 'drill', c: '#e8b06a', t: 'dust' }, faultline: { s: 'clod', c: '#ff9a6a', t: 'dust', k: 1.1 },
  echo: { s: 'orb', c: '#ff8aff', t: 'spark' }, swap: { s: 'orb', c: '#b08aff', t: 'spark' }, triplebeam: { s: 'orb', c: '#c8a0ff', t: 'elec' },
  molten: { s: 'lava', c: '#ffb04a', t: 'fire' }, ironrain: { s: 'shell', c: '#b8c4e0', t: 'smoke', k: 1.2 }, steelstorm: { s: 'slug', c: '#c8d4f0', t: 'spark' },
  tether: { s: 'iron', c: '#7affc8', t: 'spark' }, sinkhole: { s: 'clod', c: '#b0906a', t: 'dust', k: 1.4 }, loanshot: { s: 'nuke', c: '#ff6a6a', t: 'spark' },
  sunspot: { s: 'orb', c: '#ffe27a', t: 'spark' }, plasmaarc: { s: 'orb', c: '#b08aff', t: 'elec' }, supernova: { s: 'nuke', c: '#ff8a4a', t: 'fire', k: 1.2 },
  mirrorwall: { s: 'slug', c: '#9ad8ff', t: 'spark' }, toxicbloom: { s: 'glob', c: '#8aff5a', t: 'acid' }, corrosionmine: { s: 'bomb', c: '#c8ff5a', t: 'spark' },
  cloakshell: { s: 'shell', c: '#b8a8ff', t: 'spark' }, decoybeacon: { s: 'orb', c: '#ff8aff', t: 'spark' }, phaseshift: { s: 'orb', c: '#a08aff', t: 'void' },
  bountymark: { s: 'orb', c: '#ffd24a', t: 'spark' }, glidebomb: { s: 'bomb', c: '#9ad8ff', t: 'ice' }, skyhook: { s: 'iron', c: '#ffd8a0', t: 'spark' }
});
