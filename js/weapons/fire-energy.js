'use strict';
// fire, acid, ice and energy weapons
// Every gameplay number below comes from weapon-config.js (P = this weapon's numbers).
/* ===================== FIRE, ACID, ICE ===================== */
function spawnBlobs(w, p, n, kind, o) {
  for (let i = 0; i < n; i++) {
    const ang = -Math.PI / 2 + rnd(-1.5, 1.5), sp = rnd(o.sp0, o.sp);
    w.blob(Object.assign({ x: p.x + rnd(-8, 8), y: p.y - 4, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, owner: p.owner, cid: p.cid, kind }, o.b, { life: rnd(o.l0, o.l1), size: rnd(o.s0, o.s1) }));
  }
}
def('napalm', 'Napalm', { cat: 'Fire', color: '#ff8a3a', icon: 'fire', desc: 'Sprays burning goo that flows downhill and sets tanks alight.',
  fire(w, t, a) { const P = WP.napalm; w.proj(shot(t, a, { color: '#ff9a4a', trail: '#ff5a1a', boom: { r: P.blastRadius, pts: P.blastPts, fx: 'fire' },
    onHit(p, w) { BOOM(w, p); spawnBlobs(w, p, P.blobs, 'fire', { sp0: P.blobSpeedMin, sp: P.blobSpeed, l0: P.burnTimeMin, l1: P.burnTimeMax, s0: P.blobSizeMin, s1: P.blobSizeMax, b: { color: '#ff8a2a', core: '#ffe27a', dps: P.burnPerSecond, visc: P.viscosity } }); return false; } })); } });
def('magma', 'Magma Bomb', { cat: 'Fire', color: '#ff4a2a', icon: 'lava', desc: 'Molten rock that sticks, flows slowly and melts the ground beneath it.',
  fire(w, t, a) { const P = WP.magma; w.proj(shot(t, a, { color: '#ff5a2a', trail: '#ff2a0a', boom: { r: P.blastRadius, pts: P.blastPts, fx: 'fire' },
    onHit(p, w) { BOOM(w, p); spawnBlobs(w, p, P.blobs, 'lava', { sp0: P.blobSpeedMin, sp: P.blobSpeed, l0: P.burnTimeMin, l1: P.burnTimeMax, s0: P.blobSizeMin, s1: P.blobSizeMax, b: { color: '#ff5a1a', core: '#ffd04a', dps: P.burnPerSecond, visc: P.viscosity, erode: true, g: P.blobGravity } }); return false; } })); } });
def('acid', 'Acid Rain', { cat: 'Fire', color: '#b6ff5a', icon: 'cloud', desc: 'Conjures a toxic cloud over the impact point that rains corrosive drops.',
  fire(w, t, a) { const P = WP.acid; w.proj(shot(t, a, { color: '#b6ff5a', trail: '#7aff3a', boom: { r: P.blastRadius, pts: P.blastPts, fx: 'acid' },
    onHit(p, w) { BOOM(w, p); const cx = p.x, cy = clamp(p.y - P.cloudHeight, P.cloudMinY, P.cloudMaxY);
      w.effect({ t: 0, acc: 0, update(dt, w) { this.t += dt; this.acc += dt;
          while (this.acc > P.interval && this.t < P.duration) { this.acc -= P.interval; mini(w, p.owner, cx + rnd(-P.cloudHalfWidth, P.cloudHalfWidth), cy + rnd(0, 12), rnd(-8, 8), P.dropSpeed, { r: P.dropRadius, pts: P.dropPts, fx: 'tiny', quiet: true, kick: 0, carve: P.dropCarve }, { g: P.dropGravity, w: P.dropWind, cid: p.cid, color: '#c6ff6a', trail: '#7aff3a', tlen: 8, size: 2.2 }); if (Math.random() < .08) SFX.sizzle(); }
          if (this.t > P.duration) this.dead = true; },
        draw(c) { const k = Math.min(1, this.t * 3, (P.duration + .3 - this.t) * 2); c.save(); c.globalAlpha = .55 * Math.max(0, k);
          for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#4a6a3a' : '#6a8a4a'; c.beginPath(); c.ellipse(cx - 90 + i * 22 + Math.sin(this.t * 2 + i) * 4, cy - 6 + Math.cos(i * 1.7) * 10, 34, 20, 0, 0, TAU); c.fill(); } c.restore(); } });
      return false; } })); } });
def('sleet', 'Sleet Storm', { cat: 'Fire', color: '#b8ecff', icon: 'hail', desc: 'Dozens of bouncing ice pellets pepper the area and ricochet at tanks.',
  fire(w, t, a) { const P = WP.sleet; w.proj(shot(t, a, { color: '#b8ecff', trail: '#7ad8ff', boom: { r: P.blastRadius, pts: P.blastPts, fx: 'ice' },
    onHit(p, w) { BOOM(w, p); for (let i = 0; i < P.pellets; i++) { const ang = -Math.PI / 2 + rnd(-P.spreadAngle, P.spreadAngle), sp = rnd(P.speedMin, P.speedMax);
      w.blob({ x: p.x, y: p.y - 4, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, owner: p.owner, cid: p.cid, kind: 'hail', color: '#d8f6ff', size: rnd(2.6, 3.6), life: rnd(P.lifeMin, P.lifeMax), flow: false, bounce: P.bounciness, touch: P.touchPts, drag: P.drag }); } return false; } })); } });

/* ===================== ENERGY ===================== */
def('laser', 'Laser', { cat: 'Energy', color: '#ff5a8a', icon: 'laser', desc: 'Instant straight beam, no drop, no wind. Stopped by the first thing it touches.', ai: { mode: 'laser' },
  fire(w, t, a) { const P = WP.laser, r = w.ray(a.x, a.y, a.dx, a.dy, { owner: t });
    FX.beam([[a.x, a.y], [r.x, r.y]], '#ff4a8a', 3.4, .32, '#fff'); SFX.laser(); SFX.whit('laser', 24); muzzle(a, 10, '#ff8ab0');
    if (r.hits.length) { const tk = r.hits[0]; w.award(t, tk, P.hitPts, false, t.cid); tk.air = true; tk.vy = -P.hitLift; tk.vx += a.dx * P.hitPush; FX.explosion(r.x, r.y, 20, 'small'); }
    else w.explode(r.x, r.y, { owner: t, cid: t.cid, r: P.missRadius, pts: P.missPts, fx: 'small' }); } });
def('rail', 'Rail Cutter', { cat: 'Energy', color: '#c88aff', icon: 'laser', desc: 'Piercing beam that bores through up to {pierceDepth}px of rock to reach a tank.', ai: { mode: 'rail' },
  fire(w, t, a) { const P = WP.rail, r = w.ray(a.x, a.y, a.dx, a.dy, { owner: t, pierce: P.pierceDepth, carve: P.carveRadius, through: true });
    FX.beam([[a.x, a.y], [r.x, r.y]], '#b46aff', 5, .5, '#fff'); SFX.rail(); SFX.whit('rail', 30); muzzle(a, 14, '#d8aaff'); FX.shake = 4;
    for (const tk of r.hits) { w.award(t, tk, P.hitPts, false, t.cid); tk.air = true; tk.vy = -P.hitLift; FX.explosion(tk.x, tk.y - 12, 22, 'void'); }
    if (!r.hits.length) FX.explosion(r.x, r.y, 20, 'void'); } });
def('storm', 'Storm Burst', { cat: 'Energy', color: '#7ad8ff', icon: 'bolt', desc: '{bolts:Word} lightning bolts radiate from the impact in every direction.',
  fire(w, t, a) { const P = WP.storm; w.proj(shot(t, a, { color: '#aef', trail: '#4ab8ff', boom: { r: P.blastRadius, pts: P.blastPts, fx: 'elec' },
    onHit(p, w) { BOOM(w, p); SFX.zap(); FX.flash = .3; FX.flashC = '#cfeaff'; for (let i = 0; i < P.bolts; i++) bolt(w, p.owner, p.x, p.y - 4, i * TAU / P.bolts + rnd(-P.angleJitter, P.angleJitter), rnd(P.lengthMin, P.lengthMax), P.boltPts, P.carveRadius); return false; } })); } });
def('well', 'Black Hole', { cat: 'Energy', color: '#b07aff', icon: 'well', desc: 'A swirling gravity well drags tanks and shells toward its core, then implodes.',
  fire(w, t, a) { const P = WP.well; w.proj(shot(t, a, { color: '#c08aff', trail: '#8a4aff', boom: { r: P.blastRadius, pts: P.blastPts, fx: 'void' },
    onHit(p, w) { const cx = p.x, cy = p.y - P.centerOffsetY; BOOM(w, p); SFX.whoosh();
      w.effect({ t: 0, pa: [0, 0], update(dt, w) { this.t += dt;
          for (const tk of w.tanks) { const dx = cx - tk.x, d = hyp(dx, cy - (tk.y - 12)); if (d < P.pullRange) { const f = 1 - d / P.pullRange;
              if (tk.air) tk.vx += Math.sign(dx) * P.airPull * f * dt; else { this.pa[tk.id] += Math.sign(dx) * f * P.groundPull * dt; const n = this.pa[tk.id] | 0; if (n) { w.pushTank(tk, n); this.pa[tk.id] -= n; } }
              if (d < P.coreRange) w.awardDot(p.owner, tk, P.coreDps * dt, dt, p.cid); } }
          for (const q of w.projs) { if (q.frozen) continue; const dx = cx - q.x, dy = cy - q.y, d = hyp(dx, dy); if (d < P.shellPullRange && d > 4) { const f = 1 - d / P.shellPullRange; q.vx += dx / d * P.shellPull * f * dt; q.vy += dy / d * P.shellPull * f * dt; } }
          if (Math.random() < dt * 40) FX.spark(cx + rnd(-130, 130), cy + rnd(-130, 130), 0, 0, .5, 2, '#c08aff', 0);
          if (this.t > P.duration) { w.explode(cx, cy, { owner: p.owner, cid: p.cid, r: P.implodeRadius, pts: P.implodePts, fx: 'void', kick: P.implodeKick }); this.dead = true; } },
        draw(c) { const k = Math.min(1, this.t * 2.5, (P.duration + .2 - this.t) * 3); c.save(); c.globalCompositeOperation = 'lighter';
          for (let arm = 0; arm < 4; arm++) for (let i = 0; i < 26; i++) { const u = i / 26, ang = this.t * 5 + arm * TAU / 4 + u * 5.5, rad = 8 + u * 78 * (.6 + .4 * k);
            c.globalAlpha = (1 - u) * .8 * k; c.fillStyle = arm % 2 ? '#c08aff' : '#6a8aff'; c.beginPath(); c.arc(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad, 3.2 * (1 - u * .6), 0, TAU); c.fill(); }
          const g = c.createRadialGradient(cx, cy, 0, cx, cy, 34); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.5, 'rgba(160,100,255,.5)'); g.addColorStop(1, 'rgba(100,60,255,0)');
          c.globalAlpha = k; c.fillStyle = g; c.beginPath(); c.arc(cx, cy, 34, 0, TAU); c.fill(); c.restore(); } });
      return false; } })); } });
