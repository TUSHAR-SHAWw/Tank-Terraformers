'use strict';
// Blast, Bounce, Roll and Smart weapons
// Every gameplay number below comes from weapon-config.js (P = this weapon's numbers). Only the look (colours, sizes, icons) and the logic live here.
/* ===================== BLAST ===================== */
def('shell', 'Standard Shell', { cat: 'Blast', color: '#ffd27a', icon: 'shell', desc: 'The dependable all-rounder. Medium blast, solid points.',
  fire(w, t, a) { const P = WP.shell; w.proj(shot(t, a, { boom: { r: P.blastRadius, pts: P.blastPts } })); } });
def('bertha', 'Big Bertha', { cat: 'Blast', color: '#ff9a5a', icon: 'shell', desc: 'Fat shell, huge crater, modest damage. Hard to miss with.',
  fire(w, t, a) { const P = WP.bertha; w.proj(shot(t, a, { size: 5.5, color: '#ffb070', boom: { r: P.blastRadius, pts: P.blastPts, kick: P.blastKick } })); } });
def('triple', 'Triple Threat', { cat: 'Blast', color: '#ffe27a', icon: 'multi', desc: '{spreadAngles.length:Word} shells in a tight fan. Covers more ground.',
  fire(w, t, a) { const P = WP.triple; for (const o of P.spreadAngles) w.proj(Object.assign(shot(t, a, { size: 2.8, boom: { r: P.blastRadius, pts: P.blastPts } }), rotv(a, o))); muzzle(a); } });
def('fan', 'Fan Fire', { cat: 'Blast', color: '#ffc04a', icon: 'multi', desc: '{spreadAngles.length:Word} shells in a wide fan. Low points each, but one lands.',
  fire(w, t, a) { const P = WP.fan; for (const o of P.spreadAngles) w.proj(Object.assign(shot(t, a, { size: 2.6, boom: { r: P.blastRadius, pts: P.blastPts } }), rotv(a, o))); muzzle(a, 12); } });
def('sniper', 'Sniper', { cat: 'Blast', color: '#e8f4ff', icon: 'pierce', desc: 'Flat, fast slug. Tiny blast, enormous damage on a direct hit. Throws tanks.',
  fire(w, t, a) { const P = WP.sniper; w.proj(shot(t, a, { size: 2.4, color: '#fff', trail: '#9ad8ff', tlen: 40, boom: { r: P.blastRadius, pts: P.blastPts, kick: P.blastKick, fx: 'small' } })); muzzle(a, 14, '#fff'); SFX.rail(); } });
def('nuke', 'Nuke', { cat: 'Blast', color: '#ffee66', icon: 'nuke', desc: 'The hardest hitter in the game. Mushroom cloud included.',
  fire(w, t, a) { const P = WP.nuke; w.proj(shot(t, a, { size: 4.4, color: '#fff5a0', boom: { r: P.blastRadius, pts: P.blastPts, kick: P.blastKick, fx: 'nuke' } })); } });
def('mega', 'Mega Nuke', { cat: 'Blast', color: '#ff6a3a', icon: 'nuke', desc: 'A colossal blast. Not quite the punch of the Nuke, but nowhere to hide.',
  fire(w, t, a) { const P = WP.mega; w.proj(shot(t, a, { size: 6, color: '#ff9a6a', boom: { r: P.blastRadius, pts: P.blastPts, kick: P.blastKick, fx: 'nuke' } })); } });

/* ===================== BOUNCERS & ROLLERS ===================== */
def('hopper', 'Hopper', { cat: 'Bounce', color: '#ffb0f0', icon: 'bounce', desc: 'Hops {hops:word} times, blasting on every landing.',
  fire(w, t, a) { const P = WP.hopper; w.proj(shot(t, a, { color: '#ffb0f0', trail: '#ff7ae0', boom: { r: P.blastRadius, pts: P.blastPts },
    onHit(p, w, h) { if (p.bounces >= P.hops) { BOOM(w, p, { r: P.finalRadius, pts: P.finalPts }); return false; }
      if (h.tank) { BOOM(w, p, { r: P.tankHitRadius, pts: P.tankHitPts }); p.hitTanks = false; } else { BOOM(w, p, { r: P.hopRadius, pts: P.hopPts, fx: 'small' }); p.hitTanks = true; }   // a tank hit still counts as a jump; it keeps hopping
      p.bounces++; p.vy = -(P.hopLift + rnd(P.hopLiftRandom)); p.vx *= P.hopSpeedKeep; return true; } })); } });
def('skipper', 'Skipper', { cat: 'Bounce', color: '#8ae8ff', icon: 'bounce', desc: 'Skips along the terrain like a stone, exploding each time.',
  fire(w, t, a) { const P = WP.skipper; w.proj(shot(t, a, { color: '#8ae8ff', trail: '#4ac8ff', boom: { r: P.blastRadius, pts: P.blastPts },
    onHit(p, w, h) { if (p.bounces >= P.skips) { BOOM(w, p, { r: P.finalRadius, pts: P.finalPts }); return false; }
      if (h.tank) { BOOM(w, p, { r: P.tankHitRadius, pts: P.tankHitPts }); p.hitTanks = false; p.vy = -Math.max(P.tankSkipMinLift, Math.abs(p.vy) * P.tankSkipLiftKeep); p.vx = (Math.sign(p.vx) || 1) * Math.max(P.tankSkipMinSpeed, Math.abs(p.vx)); }   // skips off the tank and carries on
      else { BOOM(w, p, { r: P.skipRadius, pts: P.skipPts, fx: 'small' }); p.hitTanks = true; w.bounce(p, P.bounciness); p.vx *= P.skipSpeedGain; }
      p.bounces++; return true; } })); } });
def('crawler', 'Crawler', { cat: 'Roll', color: '#ffd04a', icon: 'roll', desc: 'Lands, then hugs the ground and creeps toward the enemy before blowing.',
  fire(w, t, a) { const P = WP.crawler; w.proj(shot(t, a, { color: '#ffd04a', boom: { r: P.blastRadius, pts: P.blastPts },
    onHit(p, w, h) { if (h.tank) { BOOM(w, p); return false; } p.mode = 'crawl'; p.frozen = true; p.dir = Math.sign(p.vx) || 1; p.fuse = P.fuse; p.trl.length = 0; return true; },
    update(p, dt, w) { if (p.mode !== 'crawl') return; p.fuse -= dt;
      const r = crawlStep(p, P.crawlSpeed, dt);
      if (Math.random() < dt * 20) FX.dust(p.x, p.y + 2, 1, '#b9a58a', 3);
      const e = w.enemyOf(p.owner);
      if (r === 'wall' || p.fuse <= 0 || hyp(p.x - e.x, p.y - (e.y - 12)) < P.triggerDistance) { BOOM(w, p); p.dead = true; }
      else if (r === 'edge') { p.mode = null; p.frozen = false; p.vx = p.dir * P.edgeFallSpeed; p.vy = 0; } } })); } });
def('wreck', 'Wrecking Ball', { cat: 'Roll', color: '#c0c8e0', icon: 'ball', desc: 'A heavy iron ball. No blast, but it smashes tanks for big points.',
  fire(w, t, a) { const P = WP.wreck; w.proj(shot(t, a, { size: 8, color: '#c8d0e8', trail: '#8a94b8', boom: { r: P.blastRadius, pts: P.blastPts }, wspd: 0,
    onHit(p, w, h) {
      if (h.tank) { w.award(p.owner, h.tank, h.tank === p.owner ? P.selfPts : P.tankPts, false, p.cid); const s = Math.sign(p.vx) || 1; h.tank.air = true; h.tank.vx += s * P.throwX; h.tank.vy = -P.throwY; FX.debris(p.x, p.y, 14, [170, 178, 205], 260); FX.shake = 8; SFX.boom(40); p.hitTanks = false; p.vx *= P.afterHitVx; p.vy = -P.afterHitVy; return true; }
      p.bounces++; w.bounce(p, P.groundBounce); p.vx *= P.groundFriction; T.carve(p.x, p.y + 3, P.craterRadius); FX.dust(p.x, p.y + 4, 4); SFX.thud();
      if (hyp(p.vx, p.vy) < P.stopSpeed || p.bounces > P.maxBounces) { FX.dust(p.x, p.y, 8); return false; } return true; } })); } });

/* ===================== HOMING & SMART ===================== */
def('seeker', 'Seeker', { cat: 'Smart', color: '#ff8a8a', icon: 'home', desc: 'Locks on when it gets close and steers for the tank.',
  fire(w, t, a) { const P = WP.seeker; w.proj(shot(t, a, { color: '#ff9a9a', trail: '#ff4a4a', boom: { r: P.blastRadius, pts: P.blastPts },
    update(p, dt, w) { const e = w.enemyOf(p.owner); if (!p.lock && p.t > P.lockDelay && hyp(p.x - e.x, p.y - e.y) < P.lockRange) { p.lock = true; p.g = P.lockGravity; p.w = P.lockWind; SFX.pop(); }
      if (p.lock) { w.steer(p, e.x, e.y - 12, P.turnRate, dt, P.minSpeed, P.maxSpeed); } } })); } });
def('quad', 'Quad Missile', { cat: 'Smart', color: '#ffa0d0', icon: 'split', desc: 'Splits into {missiles:word} homing missiles at the top of its arc.',
  fire(w, t, a) { const P = WP.quad; w.proj(shot(t, a, { color: '#ffa0d0', trail: '#ff6ab0', boom: { r: P.blastRadius, pts: P.blastPts },
    onApex(p, w) { SFX.pop(); FX.ring(p.x, p.y, 4, 30, .3, '#ffa0d0');
      for (let i = 0; i < P.missiles; i++) { const ang = Math.PI / 2 + (i - (P.missiles - 1) / 2) * P.missileSpread;
        mini(w, p.owner, p.x, p.y, Math.cos(ang) * P.missileSpeed + p.vx * P.inheritVx, Math.sin(ang) * P.missileSpeed, { r: P.missileRadius, pts: P.missilePts }, { g: 0, w: 0, color: '#ff8acb', trail: '#ff4aa0', life: P.missileLife,
          update(q, dt, w) { if (q.t > P.steerDelay) steerTo(q, w, P.turnRate, P.minSpeed, P.maxSpeed, dt); } }); } p.dead = true; } })); } });
def('plumb', 'Plumb Bomb', { cat: 'Smart', color: '#b0ffb0', icon: 'drop', desc: 'Kills its sideways speed when it passes over the enemy, then drops straight down.',
  fire(w, t, a) { const P = WP.plumb; w.proj(shot(t, a, { color: '#b0ffb0', trail: '#5aff8a', boom: { r: P.blastRadius, pts: P.blastPts },
    update(p, dt, w) { const e = w.enemyOf(p.owner);
      if (!p.dropped && p.t > P.armDelay && (p.px - e.x) * (p.x - e.x) <= 0 && p.y < e.y - P.minHeight) { p.dropped = true; p.vx = 0; p.vy = Math.max(p.vy, P.dropSpeed); p.w = 0; SFX.whoosh(); FX.ring(p.x, p.y, 4, 26, .25, '#b0ffb0'); } } })); } });
def('zapper', 'Arc Zapper', { cat: 'Smart', color: '#7ad8ff', icon: 'bolt', desc: 'Fires an electric arc at any tank that gets within range.',
  fire(w, t, a) { const P = WP.zapper; w.proj(shot(t, a, { color: '#aef', trail: '#4ab8ff', boom: { r: P.blastRadius, pts: P.blastPts, fx: 'elec' },
    update(p, dt, w) { const e = w.enemyOf(p.owner), d = hyp(p.x - e.x, p.y - (e.y - 12));
      if (p.t > P.armDelay && d < P.range) { const path = [[p.x, p.y]]; for (let i = 1; i < 7; i++) path.push([lerp(p.x, e.x, i / 7) + rnd(-9, 9), lerp(p.y, e.y - 12, i / 7) + rnd(-9, 9)]); path.push([e.x, e.y - 12]);
        FX.beam(path, '#7ad8ff', 3, .35); FX.explosion(e.x, e.y - 12, 16, 'elec'); SFX.zap(); w.award(p.owner, e, P.arcPts * (1 - d / P.arcFalloffRange), false, p.cid);
        e.air = true; e.vy = -P.arcLift; p.boom = { r: P.endRadius, pts: P.endPts, fx: 'elec' }; BOOM(w, p); p.dead = true; } } })); } });
