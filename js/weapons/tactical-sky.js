'use strict';
// tactical, chaos and sky weapons
// Every gameplay number below comes from weapon-config.js (P = this weapon's numbers).
/* ===================== TACTICAL ===================== */
def('twister', 'Twister', { cat: 'Tactical', color: '#a8e8d8', icon: 'twister', desc: 'Skims the ground as a tornado, tearing up terrain and hurling tanks into the air.',
  fire(w, t, a) { const P = WP.twister; w.proj(shot(t, a, { color: '#a8e8d8', trail: '#6ad8c0', boom: { r: P.blastRadius, pts: P.blastPts },
    onHit(p, w, h) { if (h.tank) { BOOM(w, p); return false; } p.mode = 'crawl'; p.frozen = true; p.dir = Math.sign(p.vx) || 1; p.fuse = P.fuse; p.trl.length = 0; p.ct = 0; SFX.whoosh(); return true; },
    update(p, dt, w) { if (p.mode !== 'crawl') return; p.fuse -= dt; p.ct += dt;
      const r = crawlStep(p, P.crawlSpeed, dt);
      if (p.ct > P.carveInterval) { p.ct = 0; T.carve(p.x, p.y - 14, P.carveRadius); FX.debris(p.x, p.y - 10, 2, null, 160); FX.dust(p.x, p.y, 2, '#cfd8d8', 14); }
      for (const tk of w.tanks) if (Math.abs(tk.x - p.x) < P.reachX && Math.abs(tk.y - p.y) < P.reachY) { tk.air = true; tk.walk = 0; if (tk.vy > -P.liftMaxSpeed) tk.vy -= P.liftForce * dt; tk.vx += (p.x - tk.x) * P.suction * dt; w.awardDot(p.owner, tk, P.dps * dt, dt, p.cid); }
      if (r === 'wall' || r === 'edge' || p.fuse <= 0) { FX.dust(p.x, p.y, 10, '#cfd8d8', 30); p.dead = true; } },
    draw(c, p) { if (p.mode !== 'crawl') { w2draw(c, p); return; } c.save(); c.globalAlpha = .6;
      for (let i = 0; i < 9; i++) { const y = p.y - i * 9, rw = 6 + i * 4.4, x = p.x + Math.sin(w.time * 14 + i * 1.3) * (3 + i * .5);
        c.strokeStyle = i % 2 ? '#d8f4ee' : '#8adcc8'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, rw, 3.2, 0, 0, TAU); c.stroke(); } c.restore(); } })); } });
function w2draw(c, p) { c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.size, 0, TAU); c.fill(); }

def('wild', 'Wild Card', { cat: 'Chaos', color: '#ff5adf', icon: 'chaos', desc: 'A bouncing grenade that erupts into {weapons:word} RANDOM weapons, all thrown toward the enemy. Anything can happen.',
  fire(w, t, a) { const P = WP.wild; w.proj(shot(t, a, { size: 5, color: '#ff5adf', trail: '#ff2ac8', life: P.lifetime, boom: { r: P.blastRadius, pts: P.blastPts },
    onHit(p, w, h) {
      if (!(h.fuse || h.tank || p.bounces >= P.bounces)) { p.bounces++; w.bounce(p, P.bounciness); FX.dust(p.x, p.y + 3, 3); return true; }
      BOOM(w, p); const x = p.x, y = p.y - 8, owner = p.owner; const pool = WEAPONS.filter(q => !q.self && q.id !== 'wild');
      for (let i = 0; i < P.weapons; i++) w.after(P.firstDelay + i * P.delayStep, () => { const wp = pick(pool); let ang = -Math.PI / 2 + rnd(-1, 1), sp = rnd(380, 560), vx = Math.cos(ang) * sp, vy = Math.sin(ang) * sp, dx = Math.cos(ang), dy = Math.sin(ang);
        // the weapons are thrown TOWARD the enemy (with a little random scatter) instead of in random directions
        const en = w.enemyOf ? w.enemyOf(owner) : null;
        if (en) {
          const tx = en.x + rnd(-P.scatterX, P.scatterX), ty = en.y - 12 + rnd(-P.scatterY, P.scatterY), ddx = tx - x, ddy = ty - y, dist = Math.hypot(ddx, ddy) || 1, mode = wp.ai && wp.ai.mode;
          if (mode === 'laser' || mode === 'rail') { dx = ddx / dist; dy = ddy / dist; sp = P.beamSpeed; vx = dx * sp; vy = dy * sp; }   // beams go straight at the target
          else {
            const T = clamp(dist / P.flightTimeDistance, P.flightTimeMin, P.flightTimeMax), wnd = w.wind || 0;
            vx = (ddx - .5 * wnd * WINDK * T * T) / T; vy = (ddy - .5 * GRAV * T * T) / T; sp = Math.hypot(vx, vy); dx = vx / sp; dy = vy / sp;
          }
        }
        const ax = { x, y, dx, dy, vx, vy, speed: sp };
        FX.text(x, y - 24 - i * 20, wp.name, '#ff9aee', 17, 1.1);
        const sc = owner.cid, sw = w.cfgId; owner.cid = wp.id; w.cfgId = wp.id;   // the thrown weapon uses its OWN numbers from weapon-config.js
        SFX.wfire(wp.id); try { wp.fire(w, owner, ax); } finally { owner.cid = sc; w.cfgId = sw; } });
      return false; } })); } });
def('meteor', 'Starfall', { cat: 'Sky', color: '#ffc87a', icon: 'meteor', desc: 'Calls down a diagonal shower of {meteors:word} meteors across the target zone.',
  fire(w, t, a) { const P = WP.meteor; w.proj(shot(t, a, { color: '#ffc87a', trail: '#ff8a3a', boom: { r: P.blastRadius, pts: P.blastPts },
    onHit(p, w) { BOOM(w, p); const cx = p.x, dir = Math.random() < .5 ? -1 : 1; SFX.whoosh();
      for (let i = 0; i < P.meteors; i++) w.after(i * P.delayStep, () => { const x = cx + rnd(-P.areaHalfWidth, P.areaHalfWidth) - dir * P.areaShift;
        w.proj({ x, y: -30, vx: dir * P.fallVx, vy: P.fallVy, g: P.meteorGravity, w: P.meteorWind, owner: p.owner, cid: p.cid, r: P.meteorHitRadius, size: 4.6, color: '#ffd89a', trail: '#ff7a2a', tlen: 36, tsize: 1.1, boom: { r: P.meteorRadius, pts: P.meteorPts, fx: 'fire' } }); });
      return false; } })); } });
def('orbital', 'Orbital Strike', { cat: 'Sky', color: '#ffffff', icon: 'beam', desc: 'Marks the impact point, then fires a devastating beam from orbit {delay} seconds later.',
  fire(w, t, a) { const P = WP.orbital; w.proj(shot(t, a, { color: '#fff', trail: '#9ad8ff', boom: { r: P.blastRadius, pts: P.blastPts, fx: 'tiny' },
    onHit(p, w) { const x = p.x; SFX.pop();
      w.effect({ t: 0, st: 0, update(dt, w) { this.t += dt;
          if (this.st === 0 && this.t > P.delay) { this.st = 1; const ys = T.surfaceY(x, 0); T.carveRect(x - P.beamHalfWidth, 0, x + P.beamHalfWidth, ys + P.beamDepth); FX.explosion(x, ys, 60, 'nuke'); FX.flash = .8; FX.flashC = '#e8f6ff'; FX.shake = 18; SFX.boom(110); SFX.rail();
            for (const tk of w.tanks) { const dx = Math.abs(tk.x - x); if (dx < P.hitRange) { w.award(p.owner, tk, P.hitPts * (1 - dx / P.hitFalloff), false, p.cid); tk.air = true; tk.vy = -P.hitLift; } } }
          if (this.t > P.duration) this.dead = true; },
        draw(c) { const ys = T.surfaceY(x, 0); c.save(); c.globalCompositeOperation = 'lighter';
          if (this.st === 0) { const k = this.t / P.delay, pulse = .5 + .5 * Math.sin(this.t * 22); c.globalAlpha = .35 + .5 * pulse; c.strokeStyle = '#ff6a8a'; c.lineWidth = 2; c.setLineDash([6, 8]); c.beginPath(); c.moveTo(x, 0); c.lineTo(x, ys); c.stroke(); c.setLineDash([]);
            c.globalAlpha = .8; c.beginPath(); c.arc(x, ys - 2, 26 * (1.2 - k * .6), 0, TAU); c.stroke(); c.beginPath(); c.arc(x, ys - 2, 8, 0, TAU); c.fillStyle = '#ff6a8a'; c.fill(); }
          else { const k = 1 - (this.t - P.delay) / Math.max(.05, P.duration - P.delay), wd = 30 * Math.max(0, k); const g = c.createLinearGradient(x - wd, 0, x + wd, 0);
            g.addColorStop(0, 'rgba(120,200,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(120,200,255,0)'); c.globalAlpha = Math.max(0, k); c.fillStyle = g; c.fillRect(x - wd, 0, wd * 2, ys + 20); }
          c.restore(); } });
      return false; } })); } });
