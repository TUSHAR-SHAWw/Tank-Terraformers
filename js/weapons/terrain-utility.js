'use strict';
// terrain, utility and burrowing weapons
// Every gameplay number below comes from weapon-config.js (P = this weapon's numbers).
/* ===================== TERRAIN ===================== */
def('dirtball', 'Dirtball', { cat: 'Terrain', color: '#c89a6a', icon: 'dirt', desc: 'Dumps a huge heap of dirt. Land it on the enemy to ENTOMB them: points, and they burn their fuel digging out. Also fills craters and builds cover.',
  fire(w, t, a) { const P = WP.dirtball; w.proj(shot(t, a, { size: 4.5, color: '#c89a6a', trail: '#8a6a4a', boom: { r: P.blastRadius, pts: P.blastPts }, onHit(p, w, h) { w.dirt(p.x, p.y, P.heapRadius, p.owner); if (h.tank) w.dirt(h.tank.x, h.tank.y - P.entombOffsetY, P.entombRadius, p.owner); return false; } })); } });
def('mud', 'Mud Rain', { cat: 'Terrain', color: '#a8825a', icon: 'dirt', desc: 'Conjures a muddy cloud over the impact point that rains clumps of dirt for a few seconds. Bury the enemy, or fill in a whole battlefield of craters.',
  fire(w, t, a) { const P = WP.mud; w.proj(shot(t, a, { size: 4.5, color: '#a8825a', trail: '#8a6a4a', boom: { r: P.blastRadius, pts: P.blastPts },
    onHit(p, w) { const cx = p.x, cy = clamp(p.y - P.cloudHeight, P.cloudMinY, P.cloudMaxY); SFX.pop(); FX.dust(p.x, p.y, 12, rgb(T.theme.d1), 30);
      w.effect({ t: 0, acc: 0, update(dt, w) { this.t += dt; this.acc += dt;
          while (this.acc > P.interval && this.t < P.duration) { this.acc -= P.interval; w.proj({ x: cx + rnd(-P.cloudHalfWidth, P.cloudHalfWidth), y: cy + rnd(0, 12), vx: rnd(-8, 8), vy: P.dropSpeed, owner: p.owner, cid: p.cid, size: 3.2, color: '#b88a5a', trail: '#8a6a4a', boom: { r: 0, pts: 0 }, onHit(q, w) { w.dirt(q.x, q.y, rnd(P.clumpMin, P.clumpMax), q.owner, true); return false; } }); }
          if (this.t > P.duration) this.dead = true; },
        draw(c) { const k = Math.min(1, this.t * 3, (P.duration + .3 - this.t) * 2); c.save(); c.globalAlpha = .6 * Math.max(0, k);
          for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#5a4632' : '#7a5e40'; c.beginPath(); c.ellipse(cx - 90 + i * 22 + Math.sin(this.t * 2 + i) * 4, cy - 6 + Math.cos(i * 1.7) * 10, 34, 20, 0, 0, TAU); c.fill(); } c.restore(); } });
      return false; } })); } });
def('tunneler', 'Sapper', { cat: 'Terrain', color: '#9ad8a0', icon: 'dig', desc: 'Drills fast along its path, then detonates deep inside the hill. Undermines tanks, drops cliffs on them.',
  fire(w, t, a) { const P = WP.tunneler; w.proj(shot(t, a, { color: '#9ad8a0', trail: '#5ad88a', boom: { r: P.blastRadius, pts: P.blastPts, carve: P.blastCarve },
    onHit(p, w, h) { if (h.tank) { BOOM(w, p); return false; } startBurrow(p, p.vx, p.vy, { blen: P.burrowLength, bsp: P.burrowSpeed, br: P.burrowRadius, prox: P.triggerDistance, endBoom: true }); return true; },
    update(p, dt, w) { if (p.mode === 'burrow') burrowUpdate(p, dt, w); } })); } });
def('piston', 'Piston', { cat: 'Terrain', color: '#c0b0ff', icon: 'dig', desc: 'Hammers a deep, wide shaft straight down. A tank above it plunges in with the ground, and the fall hurts.',
  fire(w, t, a) { const P = WP.piston; w.proj(shot(t, a, { color: '#c0b0ff', boom: { r: P.blastRadius, pts: P.blastPts },
    onHit(p, w, h) { let x0 = h.tank ? h.tank.x : p.x, y0 = h.tank ? h.tank.y - 2 : p.y;
      if (!h.tank) { let near = null, bd = P.snapRange; for (const tk of w.tanks) { if (tk === p.owner || tk.air) continue; const d = Math.abs(tk.x - p.x); if (d < bd && Math.abs(tk.y - p.y) < P.snapHeight) { bd = d; near = tk; } } if (near) { x0 = near.x; y0 = near.y - 2; } }   // beside a tank: shaft opens right under it
      for (let i = 0; i < P.segments; i++) w.after(i * P.delayStep, () => w.explode(x0, y0 + i * P.segmentSpacing, { owner: p.owner, cid: p.cid, r: P.segmentRadius, pts: i < P.topSegments ? P.topPts : P.restPts, fx: 'small', quiet: i % 3 !== 0, kick: 0, carve: P.segmentCarve })); return false; } })); } });   // blast stays small, but the hole is ~70px wide so a whole tank drops in
def('cratering', 'Cratering', { cat: 'Terrain', color: '#b08a6a', icon: 'crater', desc: 'Rips {craters:word} craters across a wide area, wrecking footing and cover.',
  fire(w, t, a) { const P = WP.cratering; w.proj(shot(t, a, { color: '#b08a6a', boom: { r: P.blastRadius, pts: P.blastPts },
    onHit(p, w) { const x0 = p.x, y0 = p.y; for (let i = 0; i < P.craters; i++) w.after(i * P.delayStep, () => { const ang = rnd(TAU), d = rnd(P.areaMin, P.areaMax); w.explode(x0 + Math.cos(ang) * d, y0 + Math.sin(ang) * d * P.areaSquash, { owner: p.owner, cid: p.cid, r: rnd(P.craterRadiusMin, P.craterRadiusMax), pts: P.craterPts, fx: 'small', kick: P.craterKick }); }); return false; } })); } });
def('rampart', 'Rampart', { cat: 'Terrain', color: '#9a8aff', icon: 'wall', desc: 'Raises a towering wall. Throw it up in front of your tank to block shots, or right on the enemy to wall them in.', ai: { eval: 'wall' },
  fire(w, t, a) { const P = WP.rampart; w.proj(shot(t, a, { color: '#9a8aff', boom: { r: P.blastRadius, pts: P.blastPts },
    onHit(p, w, h) { const ys = T.surfaceY(p.x, 0), top = Math.max(P.wallMinTop, ys - P.wallHeight); T.addRect(p.x - P.wallHalfWidth, top, p.x + P.wallHalfWidth, ys + P.wallSink); FX.dust(p.x, ys, 16, rgb(T.theme.d1), 30); FX.debris(p.x, ys - 20, 14, rgb(T.theme.d1), 200); SFX.thud(); FX.shake = 6; w.entombCheck(p.owner); return false; } })); } });
def('riser', 'Riser', { cat: 'Utility', color: '#7affc8', icon: 'up', self: true, desc: 'Lifts YOUR tank high on a pillar. HIGH GROUND: everything you hit from above scores +20%. Break the pillar under a tank and it falls.', ai: { eval: 'riser' },
  fire(w, t, a) { const P = WP.riser, h = P.pillarHeight; T.addRect(t.x - P.pillarHalfWidth, t.y - h, t.x + P.pillarHalfWidth, t.y + P.pillarDepth); t.lift = { to: t.y - h - 1, speed: P.liftSpeed }; FX.dust(t.x, t.y, 12, rgb(T.theme.d1), 26); SFX.rumble(); SFX.thud(); } });
def('dome', 'Aegis Shield', { cat: 'Utility', color: '#7ad8ff', icon: 'dome', self: true, desc: 'Wraps YOUR tank in an energy shield that soaks the next {shieldPoints} points of damage, from any source. Once it is spent, it is gone.', ai: { eval: 'shield' },
  fire(w, t, a) { const P = WP.dome; t.shield = P.shieldPoints; FX.ring(t.x, t.y - 12, 10, 64, .5, '#7ad8ff'); FX.ring(t.x, t.y - 12, 4, 40, .35, '#ffffff'); FX.text(t.x, t.y - 74, 'AEGIS ONLINE', '#7ad8ff', 22, 1.4); for (let i = 0; i < 20; i++) FX.spark(t.x, t.y - 12, rnd(TAU), rnd(80, 220), rnd(.3, .6), rnd(1.6, 3), '#7ad8ff', 0); SFX.zap(); } });
def('jets', 'Rocket Hop', { cat: 'Utility', color: '#ffaa5a', icon: 'jet', self: true, desc: 'Launches YOUR tank along your aim. Land beside the enemy for a STOMP shockwave, or leap to better ground.', ai: { eval: 'hop' },
  fire(w, t, a) { const P = WP.jets, sp = t.power * P.launchSpeed; t.air = true; t.walk = 0; t.vx = a.dx * sp; t.vy = a.dy * sp - P.launchLift; t.jets = P.jetTime; t.y -= 3; t.hop = true; t.fallBy = null; t.fallY = t.y; SFX.whoosh(); muzzle({ x: t.x, y: t.y, dx: 0, dy: 1 }, 18, '#ffcf6a'); } });

/* ===================== BURROWERS ===================== */
def('burrower', 'Burrow Bomb', { cat: 'Burrow', color: '#e0a070', icon: 'dig', desc: 'Digs under the surface, tunnels toward the enemy and bursts out beneath them.',
  fire(w, t, a) { const P = WP.burrower; w.proj(shot(t, a, { color: '#e0a070', boom: { r: P.blastRadius, pts: P.blastPts },
    onHit(p, w, h) { if (h.tank) { BOOM(w, p); return false; } startBurrow(p, Math.sign(p.vx) || 1, 0, { blen: P.burrowLength, bsp: P.burrowSpeed, br: P.burrowRadius, prox: P.triggerDistance, emerge: true, endBoom: true }); return true; },
    update(p, dt, w) { if (p.mode === 'burrow') burrowUpdate(p, dt, w); } })); } });
def('deep', 'Deep Striker', { cat: 'Burrow', color: '#ff9ad0', icon: 'pierce', desc: 'Armour-piercing. Punches through up to {pierceDepth} pixels of terrain before it detonates.',
  fire(w, t, a) { const P = WP.deep; w.proj(shot(t, a, { color: '#ff9ad0', trail: '#ff4aa8', pierce: P.pierceDepth, pr: P.tunnelRadius, size: 3.6, boom: { r: P.blastRadius, pts: P.blastPts } })); } });
