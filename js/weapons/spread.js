'use strict';
// splitting and spreading weapons
// Every gameplay number below comes from weapon-config.js (P = this weapon's numbers).
/* ===================== SPLITTERS & SPREADERS ===================== */
def('cluster', 'Cluster Bomb', { cat: 'Spread', color: '#ffcf5a', icon: 'cluster', desc: 'Bursts into {bomblets:word} bomblets at the top of its arc.',
  fire(w, t, a) { const P = WP.cluster; w.proj(shot(t, a, { color: '#ffcf5a', boom: { r: P.blastRadius, pts: P.blastPts },
    onApex(p, w) { SFX.pop(); FX.ring(p.x, p.y, 4, 34, .3, '#ffcf5a');
      for (let i = 0; i < P.bomblets; i++) mini(w, p.owner, p.x, p.y, p.vx * P.inheritVx + (i - (P.bomblets - 1) / 2) * P.bombletSpread, p.vy * P.inheritVy + rnd(-P.vyRandom, P.vyRandom), { r: P.bombletRadius, pts: P.bombletPts }, { size: 3, color: '#ffe08a' }); p.dead = true; } })); } });
def('crackers', 'Cracker Line', { cat: 'Spread', color: '#ff8a5a', icon: 'line', desc: 'On impact, a line of blasts races out along the ground in both directions.',
  fire(w, t, a) { const P = WP.crackers; w.proj(shot(t, a, { color: '#ff8a5a', boom: { r: P.blastRadius, pts: P.blastPts },
    onHit(p, w, h) { const x0 = p.x, y0 = p.y;
      for (let i = -P.lineCount; i <= P.lineCount; i++) w.after(Math.abs(i) * P.delayStep, () => { const x = x0 + i * P.spacing, y = surfaceAt(x, y0 - P.searchHeight); w.explode(x, y, { owner: p.owner, cid: p.cid, r: P.segmentRadius, pts: P.segmentPts, fx: 'small', quiet: Math.abs(i) % 3 !== 0 }); });
      return false; } })); } });
def('scatter', 'Scatter Pop', { cat: 'Spread', color: '#ffb24a', icon: 'scatter', desc: 'On impact, {bullets:word} bullets leap upward and rain back down around the target.',
  fire(w, t, a) { const P = WP.scatter; w.proj(shot(t, a, { color: '#ffb24a', boom: { r: P.blastRadius, pts: P.blastPts },
    onHit(p, w, h) { BOOM(w, p); for (let i = 0; i < P.bullets; i++) { const ang = -Math.PI / 2 + (i - (P.bullets - 1) / 2) * P.fanSpread + rnd(-P.jitter, P.jitter), sp = rnd(P.speedMin, P.speedMax);
      mini(w, p.owner, p.x, p.y - 4, Math.cos(ang) * sp, Math.sin(ang) * sp, { r: P.bulletRadius, pts: P.bulletPts }); } return false; } })); } });
def('chain', 'Chain Blast', { cat: 'Spread', color: '#ff7a7a', icon: 'chain', desc: 'A burst of random explosions erupts around the impact point.',
  fire(w, t, a) { const P = WP.chain; w.proj(shot(t, a, { color: '#ff7a7a', boom: { r: P.blastRadius, pts: P.blastPts },
    onHit(p, w, h) { const x0 = p.x, y0 = p.y; for (let i = 0; i < P.blasts; i++) w.after(i * P.delayStep, () => w.explode(x0 + rnd(-P.areaX, P.areaX), y0 + rnd(-P.areaUp, P.areaDown), { owner: p.owner, cid: p.cid, r: rnd(P.radiusMin, P.radiusMax), pts: P.eachPts, fx: 'small' })); return false; } })); } });
def('carpet', 'Carpet Bomb', { cat: 'Spread', color: '#d8ff7a', icon: 'carpet', desc: 'After the peak it carpets the descent path with {bombs:word} bombs.',
  fire(w, t, a) { const P = WP.carpet; w.proj(shot(t, a, { color: '#d8ff7a', trail: '#a8ff3a', boom: { r: P.blastRadius, pts: P.blastPts }, nb: 0, ct: 0,
    onApex(p) { p.carpet = true; },
    update(p, dt, w) { if (!p.carpet) return; p.ct += dt;
      while (p.ct > P.interval && p.nb < P.bombs) { p.ct -= P.interval; p.nb++; SFX.pop(); mini(w, p.owner, p.x, p.y + 4, p.vx * P.inheritVx, P.dropSpeed, { r: P.bombRadius, pts: P.bombPts }, { size: 3, color: '#e6ff9a', hitTanks: true }); }
      if (p.nb >= P.bombs) p.dead = true; } })); } });
def('frag', 'Fragger', { cat: 'Spread', color: '#ffe05a', icon: 'frag', desc: 'Detonates near a tank, spraying {fragments} tiny shrapnel blasts everywhere.',
  fire(w, t, a) { const P = WP.frag; const pop = (p, w) => { BOOM(w, p, { r: P.blastRadius, pts: P.blastPts });
      for (let i = 0; i < P.fragments; i++) { const ang = rnd(TAU), sp = rnd(P.fragSpeedMin, P.fragSpeedMax); mini(w, p.owner, p.x, p.y, Math.cos(ang) * sp, Math.sin(ang) * sp - P.fragLift, { r: P.fragRadius, pts: P.fragPts, fx: 'tiny' }, { g: P.fragGravity, life: rnd(P.fragLifeMin, P.fragLifeMax), size: 2 }); } p.dead = true; };
    w.proj(shot(t, a, { color: '#ffe05a', boom: { r: P.blastRadius, pts: P.blastPts }, onHit(p, w) { pop(p, w); return false; },
      update(p, dt, w) { const e = w.enemyOf(p.owner); if (p.t > P.armDelay && hyp(p.x - e.x, p.y - (e.y - 12)) < P.triggerDistance) pop(p, w); } })); } });
def('split', 'Splitter Bomb', { cat: 'Spread', color: '#ff6aa8', icon: 'split', desc: '{rockets:Word} rockets leap from the impact and each splits into {bombs:word} bombs.',
  fire(w, t, a) { const P = WP.split; w.proj(shot(t, a, { color: '#ff6aa8', boom: { r: P.blastRadius, pts: P.blastPts },
    onHit(p, w, h) { BOOM(w, p); for (let i = 0; i < P.rockets; i++) { const ang = -Math.PI / 2 + (i - (P.rockets - 1) / 2) * P.fanSpread, sp = rnd(P.speedMin, P.speedMax);
      mini(w, p.owner, p.x, p.y - 4, Math.cos(ang) * sp, Math.sin(ang) * sp, { r: P.rocketRadius, pts: P.rocketPts }, { size: 3.4, color: '#ff8ac0', trail: '#ff4a90',
        onApex(q, w) { SFX.pop(); for (let k = 0; k < P.bombs; k++) mini(w, q.owner, q.x, q.y, (k - (P.bombs - 1) / 2) * P.bombSpread + q.vx * P.bombInheritVx, P.bombDrop, { r: P.bombRadius, pts: P.bombPts }, { size: 2.8 }); q.dead = true; } }); } return false; } })); } });
def('kernel', 'Kernel Burst', { cat: 'Spread', color: '#fff0a0', icon: 'scatter', desc: '{kernels:Word} popping kernels bounce {bounces:times} then blast. Chaotic and cheerful.',
  fire(w, t, a) { const P = WP.kernel; w.proj(shot(t, a, { color: '#fff0a0', boom: { r: P.blastRadius, pts: P.blastPts },
    onHit(p, w) { BOOM(w, p); for (let i = 0; i < P.kernels; i++) { const ang = -Math.PI / 2 + rnd(-P.spreadAngle, P.spreadAngle), sp = rnd(P.speedMin, P.speedMax);
      mini(w, p.owner, p.x, p.y - 4, Math.cos(ang) * sp, Math.sin(ang) * sp, { r: P.kernelRadius, pts: P.kernelPts, fx: 'tiny' }, { size: 2.4, color: '#fff3b0',
        onHit(q, w, h) { if (h.tank || q.bounces >= P.bounces) { BOOM(w, q); return false; } q.bounces++; w.bounce(q, P.bounciness); BOOM(w, q, { r: P.popRadius, pts: P.popPts, fx: 'tiny', quiet: true }); return true; } }); } return false; } })); } });
