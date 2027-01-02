'use strict';
// bundle weapons: the 30 weapons sold in the 10 shop bundles (numbers in weapon-config.js, packs in data/bundles.js)
// Every gameplay number below comes from weapon-config.js (P = this weapon's numbers).
/* Traps (Sunspot, Corrosion Mine) wait for the whole match. They are kept apart from World.effects, which hold the turn open until they end. */
const setTrap = e => { e.dead = false; World.traps.push(e); };
World.traps = [];
/* ===================== INFERNO PACK ===================== */
def('firewall', 'Firewall', { cat: 'Fire', color: '#ff7a2a', desc: 'On landing, a line of flame spreads both ways along the ground and keeps burning. Good against a tank that sits still.',
  fire(w, t, a) { const P = WP.firewall; w.proj(shot(t, a, { color: '#ff9a4a', trail: '#ff5a1a', boom: { r: P.blastRadius, pts: P.blastPts, fx: 'fire' },
    onHit(p, w) { const x0 = p.x, y0 = Math.max(0, p.y - 60); BOOM(w, p);
      w.effect({ t: 0, reach: 0, nextD: 0, update(dt, w) { this.t += dt; const nr = Math.min(P.flameHalfWidth, this.reach + P.flameSpeed * dt);
          while (this.nextD <= nr) { const d = this.nextD; this.nextD += P.flameStep;
            for (const s of [-1, 1]) { if (d === 0 && s < 0) continue; const x = clamp(x0 + s * d, 4, VW - 4), sy = T.surfaceY(x, y0); if (sy >= VH - 2) continue;
              w.blob({ x, y: sy - 3, vx: 0, vy: 0, flow: false, owner: p.owner, cid: p.cid, kind: 'fire', color: '#ff8a2a', core: '#ffe27a', dps: P.burnPerSecond, visc: P.viscosity, life: rnd(P.burnTime, P.burnTime + P.burnTimeRandom), size: rnd(P.blobSize * .8, P.blobSize) }); } }
          this.reach = nr; if (this.reach >= P.flameHalfWidth) this.dead = true; },
        draw(c) { c.save(); c.globalCompositeOperation = 'lighter'; for (const s of [-1, 1]) { const xx = clamp(x0 + s * this.reach, 4, VW - 4), sy = T.surfaceY(xx, y0); if (sy >= VH - 2) continue; c.globalAlpha = .55; c.fillStyle = '#ff7a2a'; c.beginPath(); c.arc(xx, sy - 4, 7, 0, TAU); c.fill(); } c.restore(); } });
      return false; } })); } });
def('volcano', 'Volcano', { cat: 'Fire', color: '#ff5a1a', desc: 'Opens a vent that throws out lava for about {duration} seconds. The lava flows downhill and melts the ground.',
  fire(w, t, a) { const P = WP.volcano; w.proj(shot(t, a, { color: '#ff6a2a', trail: '#ff2a0a', boom: { r: P.blastRadius, pts: P.blastPts, fx: 'fire' },
    onHit(p, w) { BOOM(w, p); const vx = clamp(p.x, 16, VW - 16), vy = T.surfaceY(vx, Math.max(0, p.y - 30));       w.effect({ t: 0, acc: 0, update(dt, w) { this.t += dt; this.acc += dt;
          while (this.acc > P.interval && this.t < P.duration) { this.acc -= P.interval; const ang = -Math.PI / 2 + rnd(-P.spread, P.spread), sp = rnd(P.lavaSpeedMin, P.lavaSpeedMax);
            w.blob({ x: vx + rnd(-6, 6), y: vy - 4, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, owner: p.owner, cid: p.cid, kind: 'lava', color: '#ff5a1a', core: '#ffd04a', dps: P.burnPerSecond, visc: P.viscosity, erode: true, g: 1, life: rnd(P.burnTime * .7, P.burnTime), size: P.blobSize }); }
          if (Math.random() < dt * 22) FX.spark(vx + rnd(-8, 8), vy - 6, -Math.PI / 2 + rnd(-.6, .6), rnd(80, 240), rnd(.3, .6), rnd(1.6, 3), '#ffb04a');
          if (Math.random() < dt * 5) FX.smoke(vx + rnd(-10, 10), vy - 12, rnd(4, 8), '#3a2a2a', 1.4, -40);
          if (this.t > P.duration) this.dead = true; },
        draw(c) { const k = Math.max(0, Math.min(1, this.t * 6, (P.duration + .2 - this.t) * 4)); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .7 * k; c.fillStyle = '#ff7a2a'; c.beginPath(); c.ellipse(vx, vy - 2, 16, 6, 0, 0, TAU); c.fill(); c.restore(); } });
      return false; } })); } });

/* ===================== TEMPEST PACK ===================== */
def('balllightning', 'Ball Lightning', { cat: 'Energy', color: '#7ad8ff', desc: 'A slow bouncing orb that shocks any tank it drifts near, including yours.',
  fire(w, t, a) { const P = WP.balllightning; w.proj(shot(t, a, { size: 4.2, color: '#aef', trail: '#4ab8ff', life: P.life, boom: { r: P.blastRadius, pts: P.blastPts, fx: 'elec' },
    onHit(p, w, h) { if (h.tank || p.bounces >= P.bounces) { BOOM(w, p); return false; } p.bounces++; w.bounce(p, P.bounciness); FX.ring(p.x, p.y, 3, 20, .2, '#7ad8ff'); return true; },
    update(p, dt, w) { p.shockT = Math.max(0, (p.shockT || 0) - dt); if (p.t < P.armDelay || p.shockT > 0) return;
      for (const tk of w.tanks) { const d = hyp(p.x - tk.x, p.y - (tk.y - 12)); if (d < P.shockRange + tk.r) { p.shockT = P.shockCd; const pts = P.shockPts * clamp(1 - d / (P.shockRange + tk.r), .25, 1);
          w.award(p.owner, tk, pts, false, p.cid); FX.beam([[p.x, p.y], [tk.x + rnd(-6, 6), tk.y - 12 + rnd(-6, 6)]], '#7ad8ff', 2.4, .25, '#fff'); FX.explosion(tk.x, tk.y - 12, 14, 'elec'); SFX.zap();
          if (!tk.air) { tk.air = true; tk.vy = Math.min(tk.vy, -P.shockLift); tk.fallBy = null; } break; } } } })); } });
def('thunderhead', 'Thunderhead', { cat: 'Sky', color: '#9a9aff', desc: 'Forms a storm cloud above the impact that drops lightning bolts for a few seconds.',
  fire(w, t, a) { const P = WP.thunderhead; w.proj(shot(t, a, { color: '#b8c0ff', trail: '#6a7aff', boom: { r: P.blastRadius, pts: P.blastPts, fx: 'elec' },
    onHit(p, w) { BOOM(w, p); const cx = p.x, cy = clamp(p.y - P.cloudHeight, P.cloudMinY, P.cloudMaxY); SFX.whoosh();
      w.effect({ t: 0, acc: 0, update(dt, w) { this.t += dt; this.acc += dt;
          while (this.acc > P.interval && this.t < P.duration) { this.acc -= P.interval; const bx = clamp(cx + rnd(-P.cloudHalfWidth, P.cloudHalfWidth), 8, VW - 8), sy = T.surfaceY(bx, Math.max(0, cy));
            bolt(w, p.owner, bx, cy + 10, Math.PI / 2 + rnd(-.25, .25), Math.max(70, Math.min(P.boltLength, sy - cy + 20)), P.boltPts, P.boltCarve); SFX.zap(); if (Math.random() < .4) FX.flash = Math.max(FX.flash, .15); }
          if (this.t > P.duration) this.dead = true; },
        draw(c) { const k = Math.max(0, Math.min(1, this.t * 3, (P.duration + .3 - this.t) * 2)); c.save(); c.globalAlpha = .6 * k;
          for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#3a4270' : '#5a6498'; c.beginPath(); c.ellipse(cx - 88 + i * 22 + Math.sin(this.t * 2 + i) * 4, cy - 6 + Math.cos(i * 1.7) * 9, 34, 19, 0, 0, TAU); c.fill(); } c.restore(); } });
      return false; } })); } });

/* ===================== DEMOLITION PACK ===================== */
def('sticky', 'Sticky Charge', { cat: 'Trap', color: '#ffd24a', desc: 'Sticks to the ground or a tank, beeps, then explodes. It moves with a tank it is stuck to.',
  fire(w, t, a) { const P = WP.sticky; w.proj(shot(t, a, { size: 3.2, color: '#ffe27a', trail: '#ffb347', boom: { r: P.blastRadius, pts: P.blastPts },
    onHit(p, w, h) { for (const tk of w.tanks) tk.stickyBy = null; if (h.tank) { h.tank.stickyBy = p.owner; p.mode = 'stick'; p.stickTo = h.tank; p.side = (p.x < h.tank.x ? -1 : 1) * 14; } else { p.mode = 'stick'; p.stickTo = null; p.x = p.px; p.y = p.py; }
      p.fuse = P.fuse; p.beep = 0; p.frozen = true; p.vx = p.vy = 0; p.hitTanks = false; p.trl.length = 0; return true; },
    update(p, dt, w) { if (p.mode !== 'stick') return; if (p.stickTo) { p.x = p.stickTo.x + p.side; p.y = p.stickTo.y - 16; }
      p.fuse -= dt; p.beep -= dt; if (p.beep <= 0) { p.beep = P.beepInterval; SFX.tick(); FX.ring(p.x, p.y, 2, 12, .15, '#ffd24a'); }
      if (p.fuse <= 0) { BOOM(w, p); p.dead = true; } },
    draw(c, p) { c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(p.x, p.y, p.size + 1, 0, TAU); c.fill(); c.fillStyle = p.fuse < P.fuse * .4 ? '#ff4a4a' : '#7a5a1a'; c.beginPath(); c.arc(p.x, p.y, 2, 0, TAU); c.fill(); } })); } });
def('bunkerbuster', 'Bunker Buster', { cat: 'Burrow', color: '#e8b06a', desc: 'Digs down, then sets off {blasts:word} blasts, each bigger than the last. Made for tanks behind hills.',
  fire(w, t, a) { const P = WP.bunkerbuster; w.proj(shot(t, a, { size: 4, color: '#e8b06a', trail: '#a87a4a', boom: { r: P.blastRadius, pts: P.blastPts },
    onHit(p, w, h) { const x = clamp(h.tank ? h.tank.x : p.x, 10, VW - 10), y0 = h.tank ? h.tank.y - 2 : p.y; BOOM(w, p);
      const digT = P.digDepth / P.digSpeed;
      w.effect({ t: 0, d: 0, update(dt, w) { this.t += dt; const nd = Math.min(P.digDepth, this.d + P.digSpeed * dt);
          for (let s = this.d; s < nd; s += 5) T.carve(x, y0 + s, P.digRadius);
          this.d = nd; if (Math.random() < dt * 30) FX.debris(x, y0 + this.d, 1, null, 160); if (Math.random() < dt * 8) SFX.rumble();
          if (this.d >= P.digDepth) this.dead = true; },
        draw(c) { const yy = y0 + this.d; c.save(); c.fillStyle = '#e8b06a'; c.beginPath(); c.moveTo(x - 8, yy - 12); c.lineTo(x + 8, yy - 12); c.lineTo(x, yy + 8); c.closePath(); c.fill(); c.restore(); } });
      const deep = (radius, pts, fx, quiet) => { const by = y0 + P.digDepth; w.explode(x, by, { owner: p.owner, cid: p.cid, r: radius, pts: 0, fx, quiet });   // an underground blast goes through the hill: award the points without cover
        for (const tk of w.tanks) { const d = hyp(tk.x - x, (tk.y - 12) - by); if (d < radius + tk.r) w.award(p.owner, tk, pts * Math.pow(1 - d / (radius + tk.r), .8), false, p.cid); } };
      w.after(digT + P.delay, () => deep(P.blast2Radius, P.blast2Pts, 'small', true));
      w.after(digT + P.delay * 2, () => deep(P.blast3Radius, P.blast3Pts, 'std', false));
      w.after(digT + P.delay * 3, () => deep(P.blast4Radius, P.blast4Pts, 'std', false));
      return false; } })); } });
def('faultline', 'Faultline', { cat: 'Terrain', color: '#ff9a6a', desc: 'A crack races toward the enemy and collapses the ground along the way, so the tank also takes fall damage.',
  fire(w, t, a) { const P = WP.faultline; w.proj(shot(t, a, { size: 4, color: '#ff9a6a', boom: { r: P.blastRadius, pts: P.blastPts },
    onHit(p, w) { BOOM(w, p); const en = w.enemyOf(p.owner), dir = Math.sign(en.x - p.x) || Math.sign(p.vx) || 1;
      w.effect({ t: 0, x: p.x, paid: {}, update(dt, w) { this.t += dt; T.cause = p.owner; const nx = this.x + dir * P.crackSpeed * dt, xa = Math.min(this.x, nx), xb = Math.max(this.x, nx);
          for (let x = xa; x <= xb; x += 5) { const sx = clamp(x, 4, VW - 4), sy = T.surfaceY(sx, 0); if (sy >= VH - 4) continue; T.carve(sx, sy + P.crackDepth, P.crackRadius);
            for (const tk of w.tanks) if (!this.paid[tk.id] && Math.abs(tk.x - sx) < P.crackWidth) { this.paid[tk.id] = 1; w.award(p.owner, tk, P.crackPts, false, p.cid); FX.text(tk.x, tk.y - 64, 'FAULTLINE!', '#ff9a6a', 21, 1.2); } }
          if (Math.random() < dt * 40) { const sx = clamp(this.x, 4, VW - 4), sy = T.surfaceY(sx, 0); if (sy < VH - 2) { FX.dust(sx, sy, 1, rgb(T.theme.d1), 12); if (Math.random() < .3) FX.debris(sx, sy, 1, null, 140); } }
          this.x = nx; if (Math.abs(nx - p.x) > P.maxCrack || nx < 4 || nx > VW - 4) this.dead = true; },
        draw(c) { const sx = clamp(this.x, 4, VW - 4), sy = T.surfaceY(sx, 0); if (sy >= VH - 2) return; c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = '#ff9a6a'; c.lineWidth = 2.5; c.globalAlpha = .8; c.beginPath(); c.moveTo(sx - dir * 26, sy + 1); c.lineTo(sx, sy + P.crackDepth); c.stroke(); c.restore(); } });
      return false; } })); } });

/* ===================== ORBIT PACK ===================== */
def('triplebeam', 'Triple Beam', { cat: 'Sky', color: '#c8a0ff', desc: 'Marks {beams:word} spots, then fires a narrow beam from orbit at each in turn.',
  fire(w, t, a) { const P = WP.triplebeam; w.proj(shot(t, a, { color: '#e8d8ff', trail: '#b07aff', boom: { r: P.blastRadius, pts: P.blastPts, fx: 'tiny' },
    onHit(p, w) { BOOM(w, p); const spots = []; for (let i = 0; i < P.beams; i++) spots.push(clamp(p.x + (i - (P.beams - 1) / 2) * P.spotSpread + rnd(-6, 6), 12, VW - 12));
      const firedAt = [];
      w.effect({ t: 0, n: 0, next: P.markDelay, spots, firedAt,
        update(dt, w) { this.t += dt;
          while (this.n < P.beams && this.t >= this.next) { const x = this.spots[this.n++], ys = T.surfaceY(x, 0); this.firedAt.push(this.t);
            T.carveRect(x - P.beamHalfWidth, 0, x + P.beamHalfWidth, Math.min(BED_Y - 1, ys + P.beamDepth)); FX.explosion(x, Math.min(ys, VH - 1), 40, 'void'); FX.flash = Math.max(FX.flash, .25); FX.flashC = '#f0e8ff'; FX.shake = Math.max(FX.shake, 8); SFX.rail(); SFX.boom(70);
            for (const tk of w.tanks) { const dx = Math.abs(tk.x - x); if (dx < P.hitRange) { w.award(p.owner, tk, P.hitPts * clamp(1 - dx / P.hitRange, .3, 1), false, p.cid); if (!tk.air) { tk.air = true; tk.vy = Math.min(tk.vy, -P.hitLift); tk.fallBy = null; } } }
            this.next += P.beamDelay; }
          if (this.n >= P.beams && this.t > this.next + .2) this.dead = true; },
        draw(c) { c.save(); c.globalCompositeOperation = 'lighter';
          for (let i = 0; i < P.beams; i++) { const x = this.spots[i], ys = T.surfaceY(x, 0);
            if (i < this.n) { const k = Math.max(0, 1 - (this.t - this.firedAt[i]) / .35); if (k > 0) { c.globalAlpha = k; c.fillStyle = '#fff'; c.fillRect(x - P.beamHalfWidth * k, 0, P.beamHalfWidth * 2 * k, ys + 8); } }
            else { const pulse = .5 + .5 * Math.sin(this.t * 24); c.globalAlpha = .4 + .5 * pulse; c.strokeStyle = '#ff6a8a'; c.lineWidth = 2; c.setLineDash([5, 7]); c.beginPath(); c.moveTo(x, 0); c.lineTo(x, ys); c.stroke(); c.setLineDash([]); c.beginPath(); c.arc(x, ys - 2, 16, 0, TAU); c.stroke(); } }
          c.restore(); } });
      return false; } })); } });

/* ===================== FOUNDRY PACK ===================== */
def('molten', 'Molten Drop', { cat: 'Terrain', color: '#ffb04a', desc: 'A slow blob of liquid metal that cools into a hard ramp where it lands, blocking or deflecting later shots.',
  fire(w, t, a) { const P = WP.molten; w.proj(shot(t, a, { size: 5, color: '#ffd27a', trail: '#ff9a3a', boom: { r: P.blastRadius, pts: P.blastPts, fx: 'fire' },
    onHit(p, w, h) { const cx = clamp(h.tank ? h.tank.x : p.x, 40, VW - 40); BOOM(w, p);
      for (let i = -P.rampHalfWidth; i <= P.rampHalfWidth; i++) { const x = clamp(Math.round(cx + i), 2, VW - 3), f = 1 - Math.abs(i) / P.rampHalfWidth; if (f <= .05) continue; const sy = T.surfaceY(x, 0); T.addRect(x, Math.max(6, Math.floor(sy - P.rampHeight * f)), x, sy); }
      const base = T.surfaceY(cx, 0); FX.dust(cx, base - 10, 16, '#c8c0b8', 50); FX.debris(cx, base - 20, 12, [200, 190, 170], 180); SFX.thud(); SFX.rumble(); FX.shake = Math.max(FX.shake, 6);
      w.effect({ t: 0, update(dt, w) { this.t += dt; if (Math.random() < dt * 30) { const x = cx + rnd(-P.rampHalfWidth, P.rampHalfWidth); FX.spark(x, T.surfaceY(x, 0) - rnd(0, P.rampHeight), -Math.PI / 2 + rnd(-.5, .5), rnd(30, 100), rnd(.3, .6), 1.6, '#ffb04a'); } if (this.t > .7) this.dead = true; },
        draw(c) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .35 * Math.max(0, 1 - this.t / .7); c.fillStyle = '#ff8a3a'; for (let i = -P.rampHalfWidth; i <= P.rampHalfWidth; i += 6) { const x = clamp(cx + i, 2, VW - 3), f = 1 - Math.abs(i) / P.rampHalfWidth; if (f > .05) c.fillRect(x - 3, T.surfaceY(x, 0) - P.rampHeight * f, 6, 3); } c.restore(); } });
      return false; } })); } });
def('ironrain', 'Iron Rain', { cat: 'Sky', color: '#b8c4e0', desc: 'Opens a hatch overhead and drops a row of iron slugs around where the shot lands.',
  fire(w, t, a) { const P = WP.ironrain; w.proj(shot(t, a, { color: '#c8d0e8', trail: '#8a94b8', boom: { r: P.blastRadius, pts: P.blastPts },
    onHit(p, w) { BOOM(w, p); const cx = clamp(p.x, 20, VW - 20);   // the row is centred on the impact point
      const xs = [];
      for (let i = 0; i < P.slugs; i++) xs.push(clamp(cx + (i - (P.slugs - 1) / 2) * (P.rowWidth / Math.max(1, P.slugs - 1)) + rnd(-P.slugJitter, P.slugJitter), 12, VW - 12));
      for (let i = 0; i < P.slugs; i++) w.after(i * P.slugInterval, () => { const x = xs[i]; FX.ring(x, 30, 2, 16, .3, '#c8d0e8');
        w.proj({ x, y: 26, vx: rnd(-12, 12), vy: P.slugSpeed, g: 1, w: .1, owner: p.owner, cid: p.cid, r: 2.6, size: 3.4, color: '#d8e0f4', trail: '#8a94b8', boom: { r: P.slugRadius, pts: P.slugPts, fx: 'small' } }); });
      return false; } })); } });
def('steelstorm', 'Steel Storm', { cat: 'Spread', color: '#a8b8d8', desc: 'Fires a fan of {bolts:word} steel bolts that ricochet off slopes.',
  fire(w, t, a) { const P = WP.steelstorm;
    for (let i = 0; i < P.bolts; i++) { const off = (i - (P.bolts - 1) / 2) * (P.fanAngle / Math.max(1, P.bolts - 1)) + rnd(-P.jitter, P.jitter);
      w.proj(Object.assign(shot(t, a, { size: 2.5, color: '#d8e2f8', trail: '#8a94b8', tlen: 22, boom: { r: P.blastRadius, pts: P.blastPts, fx: 'small' },
        onHit(p, w, h) { if (h.tank || p.bounces >= P.bounces) { BOOM(w, p); return false; } p.bounces++; w.bounce(p, P.bounciness); FX.spark(p.x, p.y, rnd(TAU), 60, .2, 1.6, '#d8e2f8'); return true; } }), rotv(a, off))); }
    muzzle(a, 10, '#d8e2f8'); } });

/* ===================== QUAKE PACK ===================== */
def('sinkhole', 'Sinkhole', { cat: 'Terrain', color: '#b0906a', desc: 'Turns the ground under the impact into a hole that slowly swallows whatever sits above it.',
  fire(w, t, a) { const P = WP.sinkhole; w.proj(shot(t, a, { color: '#c8a880', trail: '#8a6a4a', boom: { r: P.blastRadius, pts: P.blastPts },
    onHit(p, w) { const cx = clamp(p.x, P.holeWidth + 4, VW - P.holeWidth - 4), y0 = T.surfaceY(cx, 0); BOOM(w, p); SFX.rumble();
      w.effect({ t: 0, d: 0, paid: {}, update(dt, w) { this.t += dt; T.cause = p.owner; const nd = Math.min(P.holeDepth, this.d + P.sinkSpeed * dt);
          for (let s = this.d; s < nd; s += 4) T.carve(cx, y0 + P.holeWidth * .35 + s, P.holeWidth * .55);
          this.d = nd; if (Math.random() < dt * 26) { const xx = cx + rnd(-P.holeWidth * .6, P.holeWidth * .6); FX.dust(xx, T.surfaceY(xx, 0), 1, '#8a6a4a', 16); } if (Math.random() < dt * 8) SFX.rumble();
          for (const tk of w.tanks) { const dx = Math.abs(tk.x - cx); if (dx < P.holeWidth && !tk.air && !this.paid[tk.id]) { this.paid[tk.id] = 1; w.award(p.owner, tk, P.sinkPts * clamp(1 - dx / P.holeWidth, .3, 1), false, p.cid); FX.text(tk.x, tk.y - 64, 'SINKHOLE!', '#c8a880', 21, 1.3); } }
          if (this.d >= P.holeDepth) this.dead = true; },
        draw(c) { const yy = Math.min(VH - 2, y0 + this.d), r = P.holeWidth * .55; const g = c.createRadialGradient(cx, yy, 2, cx, yy, r); g.addColorStop(0, 'rgba(20,10,10,.6)'); g.addColorStop(1, 'rgba(20,10,10,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(cx, yy, r, r * .6, 0, 0, TAU); c.fill(); } });
      return false; } })); } });
/* ===================== NOVA PACK ===================== */
def('sunspot', 'Sunspot', { cat: 'Trap', color: '#ffe27a', desc: 'Leaves a bright flare on the ground for the rest of the match. It fires once at any tank that comes near it.',
  fire(w, t, a) { const P = WP.sunspot; w.proj(shot(t, a, { color: '#fff0a0', trail: '#ffb347', boom: { r: P.blastRadius, pts: P.blastPts },
    onHit(p, w) { BOOM(w, p); const x = clamp(p.x, 20, VW - 20), y0 = T.surfaceY(x, Math.max(0, p.y - 30)); let y = y0;
      setTrap({ t: 0, update(dt, w) { this.t += dt; y = T.surfaceY(x, 0);   // the flare stays on the ground as it is dug away or piled up
          for (const tk of w.tanks) { const d = hyp(tk.x - x, (tk.y - 12) - (y - 10)); if (d < P.flareRange + tk.r) { SFX.zap(); FX.beam([[x, y - 10], [tk.x, tk.y - 12]], '#ffe27a', 3, .3, '#ffffff'); FX.explosion(tk.x, tk.y - 12, 22, 'std'); FX.flash = Math.max(FX.flash, .2); FX.flashC = '#fff6c8';
              w.award(p.owner, tk, P.flarePts * clamp(1 - d / (P.flareRange + tk.r), .4, 1), false, p.cid); if (!tk.air) { tk.air = true; tk.walk = 0; tk.vy = Math.min(tk.vy, -P.flareLift); tk.fallBy = null; } this.dead = true; break; } } },
        draw(c) { const pulse = .7 + .3 * Math.sin(this.t * 12); c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y - 8, 0, x, y - 8, 34 * pulse); g.addColorStop(0, 'rgba(255,246,190,.95)'); g.addColorStop(.5, 'rgba(255,200,90,.45)'); g.addColorStop(1, 'rgba(255,160,60,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y - 8, 34 * pulse, 0, TAU); c.fill();
          c.strokeStyle = '#fff3b0'; c.lineWidth = 2; for (let i = 0; i < 6; i++) { const an = this.t * 2 + i * Math.PI / 3; c.beginPath(); c.moveTo(x + Math.cos(an) * 8, y - 8 + Math.sin(an) * 8); c.lineTo(x + Math.cos(an) * (20 + 6 * pulse), y - 8 + Math.sin(an) * (20 + 6 * pulse)); c.stroke(); } c.restore(); } });
      return false; } })); } });
def('plasmaarc', 'Plasma Arc', { cat: 'Energy', color: '#b08aff', desc: 'Chains a bolt from the impact to the nearest tank, then to the next one.',
  fire(w, t, a) { const P = WP.plasmaarc; w.proj(shot(t, a, { color: '#d0b0ff', trail: '#8a4aff', boom: { r: P.blastRadius, pts: P.blastPts, fx: 'elec' },
    onHit(p, w) { BOOM(w, p); const hits = []; let sx = p.x, sy = p.y;
      for (let n = 0; n < P.links; n++) { let best = null, bd = P.chainRange;
        for (const tk of w.tanks) { if (hits.includes(tk)) continue; const d = hyp(tk.x - sx, (tk.y - 12) - sy); if (d < bd) { bd = d; best = tk; } }
        if (!best) break; hits.push(best);
        const path = [[sx, sy]]; for (let i = 1; i < 8; i++) path.push([lerp(sx, best.x, i / 8) + rnd(-12, 12), lerp(sy, best.y - 12, i / 8) + rnd(-12, 12)]); path.push([best.x, best.y - 12]);
        FX.beam(path, '#c8a0ff', 3, .35, '#ffffff'); FX.explosion(best.x, best.y - 12, 20, 'elec'); SFX.zap();
        w.award(p.owner, best, P.chainPts * Math.pow(P.chainFalloff, n), false, p.cid); if (!best.air) { best.air = true; best.vy = Math.min(best.vy, -P.chainLift); best.fallBy = null; }
        sx = best.x; sy = best.y - 12; }
      return false; } })); } });
def('supernova', 'Supernova', { cat: 'Energy', color: '#ff8a4a', desc: 'Charges for a moment, then bursts in a wide ring that pushes tanks outward.',
  fire(w, t, a) { const P = WP.supernova; w.proj(shot(t, a, { color: '#ffd0a0', trail: '#ff6a2a', boom: { r: P.blastRadius, pts: P.blastPts, fx: 'tiny' },
    onHit(p, w) { const x = p.x, y = p.y; BOOM(w, p); SFX.whoosh();
      w.effect({ t: 0, update(dt, w) { this.t += dt; if (Math.random() < dt * 40) FX.spark(x + rnd(-30, 30), y + rnd(-30, 30), rnd(TAU), rnd(40, 120), .3, 2, '#ffb04a', 0);
          if (this.t > P.chargeTime) { w.explode(x, y, { owner: p.owner, cid: p.cid, r: P.burstRadius, pts: P.burstPts, kick: P.burstKick, fx: 'nuke' }); FX.ring(x, y, 10, P.burstRadius * 1.6, .5, '#ffd0a0'); SFX.boom(90); this.dead = true; } },
        draw(c) { const k = Math.min(1, this.t / P.chargeTime); c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, 0, x, y, 20 + k * 34); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.5, 'rgba(255,170,90,.6)'); g.addColorStop(1, 'rgba(255,90,40,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 20 + k * 34, 0, TAU); c.fill(); c.restore(); } });
      return false; } })); } });

/* ===================== VENOM PACK ===================== */
def('toxicbloom', 'Toxic Bloom', { cat: 'Fire', color: '#8aff5a', desc: 'Bursts into a spreading cloud that hurts any tank inside it, including yours.',
  fire(w, t, a) { const P = WP.toxicbloom; w.proj(shot(t, a, { color: '#a0ff6a', trail: '#4ad83a', boom: { r: P.blastRadius, pts: P.blastPts, fx: 'acid' },
    onHit(p, w) { BOOM(w, p); const cx = p.x, cy = p.y - 8; SFX.sizzle();
      w.effect({ t: 0, update(dt, w) { this.t += dt; const r = P.gasRadius * Math.min(1, (this.t * P.gasSpeed) / P.gasRadius + .35);
          for (const tk of w.tanks) if (hyp(tk.x - cx, (tk.y - 12) - cy) < r) w.awardDot(p.owner, tk, P.gasDps * dt, dt, p.cid);
          if (this.t > P.gasTime) this.dead = true; },
        draw(c) { const r = P.gasRadius * Math.min(1, (this.t * P.gasSpeed) / P.gasRadius + .35), k = Math.max(0, Math.min(1, this.t * 4, (P.gasTime + .3 - this.t) * 3)); c.save(); c.globalAlpha = .34 * k;
          for (let i = 0; i < 12; i++) { const an = i * 2.1 + this.t * .6, d = r * .55 * ((i % 3) / 2 + .3); c.fillStyle = i % 2 ? '#3a7a2a' : '#5aa83a'; c.beginPath(); c.arc(cx + Math.cos(an) * d, cy + Math.sin(an * 1.3) * d * .6, r * .34, 0, TAU); c.fill(); } c.restore(); } });
      return false; } })); } });
def('corrosionmine', 'Corrosion Mine', { cat: 'Trap', color: '#c8ff5a', desc: 'A mine that clings to the ground for the rest of the match and sprays acid in a cone when a tank drives past.',
  fire(w, t, a) { const P = WP.corrosionmine; w.proj(shot(t, a, { color: '#d8ff8a', trail: '#8aff3a', boom: { r: P.blastRadius, pts: P.blastPts, fx: 'acid' },
    onHit(p, w) { const x = clamp(p.x, 20, VW - 20); BOOM(w, p); let y = T.surfaceY(x, 0);
      setTrap({ t: 0, update(dt, w) { this.t += dt; y = T.surfaceY(x, 0);
          for (const tk of w.tanks) { if (Math.abs(tk.x - x) > P.triggerRange || Math.abs(tk.y - y) > 90) continue;
            const dir = Math.sign(tk.x - x) || 1; SFX.sizzle();
            for (let i = 0; i < 18; i++) { const an = (dir > 0 ? 0 : Math.PI) + rnd(-P.coneSpread, P.coneSpread) - .25, sp = rnd(P.coneSpeedMin, P.coneSpeedMax);
              FX.p({ x, y: y - 8, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, life: rnd(.6, 1.1), size: rnd(2, 3.6), size2: 1, color: '#b6ff5a', g: 260, add: true, alpha: .9 }); }
            for (const t2 of w.tanks) { const dx = (t2.x - x) * dir; if (dx >= 0 && dx < P.coneRange && Math.abs(t2.y - y) < 90) w.award(p.owner, t2, P.conePts * clamp(1 - dx / P.coneRange, .3, 1), false, p.cid); }
            T.carve(clamp(x + dir * P.coneRange * .5, 4, VW - 4), T.surfaceY(clamp(x + dir * P.coneRange * .5, 4, VW - 4), 0) + 8, P.coneCarve); FX.explosion(clamp(x + dir * 26, 4, VW - 4), y - 10, 20, 'acid');
            this.dead = true; break; } },
        draw(c) { const k = .6 + .4 * Math.sin(this.t * 8); c.save(); c.fillStyle = '#2a3a1a'; c.beginPath(); c.arc(x, y - 4, 9, Math.PI, 0); c.fill(); c.fillStyle = '#c8ff5a'; c.globalAlpha = k; c.beginPath(); c.arc(x, y - 8, 3.4, 0, TAU); c.fill(); c.restore(); } });
      return false; } })); } });

/* ===================== MIRAGE PACK ===================== */
def('cloakshell', 'Cloak Shell', { cat: 'Tactical', color: '#b8a8ff', desc: 'Hides your tank for one turn: the enemy gets no aim guide, and the bot aims wide.',
  fire(w, t, a) { const P = WP.cloakshell; w.proj(shot(t, a, { color: '#d0c8ff', trail: '#8a7aff', boom: { r: P.blastRadius, pts: P.blastPts },
    onHit(p, w) { BOOM(w, p); const o = p.owner; if (o) { o.cloak = { error: rnd(P.aimErrorMin, P.aimErrorMax), turns: 2 }; FX.ring(o.x, o.y - 12, 8, 64, .5, '#b8a8ff'); FX.text(o.x, o.y - 74, 'CLOAKED', '#c8b8ff', 22, 1.4); SFX.wfire('cloakshell'); for (let i = 0; i < 16; i++) FX.spark(o.x + rnd(-16, 16), o.y - 14 + rnd(-10, 10), rnd(TAU), rnd(60, 180), rnd(.3, .6), 2, '#c8b8ff', 0); } return false; } })); } });
def('decoybeacon', 'Decoy Beacon', { cat: 'Smart', color: '#ff8aff', desc: 'Plants a fake tank that draws the bot\'s fire for a turn.',
  fire(w, t, a) { const P = WP.decoybeacon; w.proj(shot(t, a, { color: '#ffb0ff', trail: '#ff4ad8', boom: { r: P.blastRadius, pts: P.blastPts },
    onHit(p, w) { BOOM(w, p); const x = clamp(p.x, 30, VW - 30), y = T.surfaceY(x, 0); World.decoy = { x, y, owner: p.owner, turns: 2 };
      FX.ring(x, y - 12, 8, 56, .5, '#ff8aff'); FX.text(x, y - 70, 'DECOY UP', '#ff8aff', 22, 1.3); SFX.pop(); SFX.wfire('decoybeacon'); return false; } })); } });
def('phaseshift', 'Phase Shift', { cat: 'Burrow', color: '#a08aff', desc: 'A shot that passes through the ground for a short stretch, then turns solid again.',
  fire(w, t, a) { const P = WP.phaseshift; w.proj(shot(t, a, { size: 3.4, color: '#d0c0ff', trail: '#8a6aff', tlen: 30, pierce: P.pierceDepth, pr: P.tunnelRadius, boom: { r: P.blastRadius, pts: P.blastPts, fx: 'void' } })); } });

/* ===================== SKYFALL PACK ===================== */
def('glidebomb', 'Glide Bomb', { cat: 'Sky', color: '#9ad8ff', desc: 'Glides in a long flat arc and dives into the target late.',
  fire(w, t, a) { const P = WP.glidebomb; w.proj(shot(t, a, { size: 4, color: '#c8ecff', trail: '#6ac8ff', boom: { r: P.blastRadius, pts: P.blastPts },
    update(p, dt, w) { if (p.dived) return; const e = w.enemyOf(p.owner); if (p.t > P.armDelay && Math.abs(p.x - e.x) < P.diveRange && p.y < e.y - P.diveHeight) { p.dived = true; p.g = P.diveGravity; p.w = .1;
        const dy = Math.max(20, (e.y - 12) - p.y), gv = GRAV * P.diveGravity, fall = Math.max(.18, (-P.diveSpeed + Math.sqrt(P.diveSpeed * P.diveSpeed + 2 * gv * dy)) / gv);   // aim the dive so gravity still lands it on the tank
        p.vx = (e.x - p.x) / fall; p.vy = P.diveSpeed; SFX.whoosh(); FX.ring(p.x, p.y, 4, 26, .25, '#9ad8ff'); } } })); } });
def('skyhook', 'Skyhook', { cat: 'Sky', color: '#ffd8a0', desc: 'Grabs a tank and lifts it, then drops it from height for fall damage.',
  fire(w, t, a) { const P = WP.skyhook; w.proj(shot(t, a, { size: 3.6, color: '#ffe8c0', trail: '#ffb04a', boom: { r: P.blastRadius, pts: P.blastPts, fx: 'tiny' },
    onHit(p, w, h) { BOOM(w, p); let tk = h.tank; if (!tk || tk === p.owner) { tk = null; let bd = P.grabRange; for (const q of w.tanks) { if (q === p.owner) continue; const d = Math.abs(q.x - p.x); if (d < bd) { bd = d; tk = q; } } }
      if (!tk) return false; tk.entombed = null; tk.air = true; tk.walk = 0; tk.vx = 0; tk.vy = -P.liftSpeed; tk.fallY = tk.y; tk.fallBy = null; tk.hop = false;
      FX.ring(tk.x, tk.y - 12, 6, 34, .3, '#ffd8a0'); SFX.whoosh();
      w.effect({ t: 0, top: tk.y, start: tk.y, update(dt, w) { this.t += dt; if (tk.y < this.top) this.top = tk.y;
          if (!tk.air || this.t > P.timeout) { const lift = Math.max(0, this.start - this.top); if (lift > P.minLift) { const f = clamp((lift - P.minLift) / P.fullLift, 0, 1); w.award(p.owner, tk, P.fallPts * f, false, p.cid); FX.explosion(tk.x, tk.y - 6, 24, 'std'); FX.text(tk.x, tk.y - 60, 'DROPPED!', '#ffd8a0', 22, 1.3); SFX.boom(30); } this.dead = true; } },
        draw(c) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = '#ffe0b0'; c.lineWidth = 1.6; c.globalAlpha = .7; c.beginPath(); c.moveTo(tk.x, Math.max(6, tk.y - 120)); c.lineTo(tk.x, tk.y - 22); c.stroke(); c.beginPath(); c.arc(tk.x, tk.y - 18, 6, 0, TAU); c.stroke(); c.restore(); } });
      return false; } })); } });

/* ===================== STRATEGY WEAPONS ===================== */
const newShot = (w, t, a, color, P, onHit) => w.proj(shot(t, a, { color, trail: color, boom: { r: P.blastRadius, pts: P.blastPts }, onHit(p, w) { onHit(p, w); return false; } }));
def('tether', 'Tether', { cat: 'Tactical', color: '#7affc8', desc: 'Hooks an enemy you land near. Your next hit on it scores extra for every step it has moved or been thrown since.',
  fire(w, t, a) { const P = WP.tether; newShot(w, t, a, '#7affc8', P, (p, w) => { BOOM(w, p); const o = p.owner, en = w.enemyOf(o);
    if (hyp(en.x - p.x, (en.y - 12) - p.y) > P.catchRange) { FX.text(p.x, p.y - 40, 'TETHER MISSED', '#7affc8', 20, 1.2); return; }
    en.tether = { x: en.x, owner: o }; FX.text(en.x, en.y - 64, 'TETHERED', '#7affc8', 22, 1.4); }); } });
def('fuelspill', 'Fuel Spill', { cat: 'Trap', color: '#c89a4a', desc: 'Leaves a pool of fuel that does nothing until fire or electricity touches it. Then it burns, whoever is standing there.',
  fire(w, t, a) { const P = WP.fuelspill; newShot(w, t, a, '#c89a4a', P, (p, w) => { BOOM(w, p); const x = clamp(p.x, P.halfWidth, VW - P.halfWidth);
    setTrap({ spill: { x, half: P.halfWidth }, update() { }, ignite(owner, w) { if (this.dead) return; this.dead = true; SFX.rumble();
        for (let dx = -P.halfWidth; dx <= P.halfWidth; dx += 14) { const bx = x + dx; w.blob({ x: bx, y: T.surfaceY(bx, 0) - 4, vx: 0, vy: 0, flow: false, owner, cid: 'fuelspill', kind: 'fire', color: '#ff8a2a', core: '#ffe27a', dps: P.burnPerSecond, visc: .05, life: P.burnTime, size: P.blobSize }); } },
      draw(c) { c.save(); c.strokeStyle = 'rgba(200,154,74,.9)'; c.lineWidth = 5; c.beginPath(); for (let dx = -P.halfWidth; dx <= P.halfWidth; dx += 6) { const y = T.surfaceY(x + dx, 0) - 1; if (dx === -P.halfWidth) c.moveTo(x + dx, y); else c.lineTo(x + dx, y); } c.stroke(); c.restore(); } }); }); } });
def('windanchor', 'Wind Anchor', { cat: 'Tactical', color: '#b8ecff', desc: 'Sets the wind for the next two turns. It blows the way you fired, harder the more power you used.',
  fire(w, t, a) { const P = WP.windanchor, value = Math.round((a.vx < 0 ? -1 : 1) * P.maxWind * t.power / 10) / 10; newShot(w, t, a, '#b8ecff', P, (p, w) => { BOOM(w, p);
    w.windLock = { value, turns: P.turns }; w.wind = value; w.windMax = Math.max(w.windMax, Math.abs(value)); FX.text(p.x, p.y - 46, 'WIND SET', '#b8ecff', 22, 1.4); }); } });
def('mirrorwall', 'Mirror Wall', { cat: 'Tactical', color: '#9ad8ff', desc: 'Raises a thin barrier that bounces every shell back, yours too. Lasts four turns.',
  fire(w, t, a) { const P = WP.mirrorwall; newShot(w, t, a, '#9ad8ff', P, (p, w) => { BOOM(w, p); const x = clamp(p.x, 30, VW - 30), base = T.surfaceY(x, 0);
    setTrap({ wall: { x, top: base - P.height }, turns: P.turns + 1, update() { }, onTurn() { if (--this.turns <= 0) this.dead = true; },
      draw(c) { c.save(); c.globalAlpha = .75; c.fillStyle = '#9ad8ff'; c.fillRect(x - 3, base - P.height, 6, Math.max(0, T.surfaceY(x, 0) - base + P.height)); c.restore(); } }); SFX.pop(); }); } });
def('bountymark', 'Bounty Mark', { cat: 'Trap', color: '#ffd24a', desc: 'Marks a patch of ground. If the enemy is still on it after their next turn, you score big.',
  fire(w, t, a) { const P = WP.bountymark; newShot(w, t, a, '#ffd24a', P, (p, w) => { BOOM(w, p); const o = p.owner, x = clamp(p.x, 20, VW - 20);
    setTrap({ turns: 2, x, owner: o, update() { }, pay(w) { this.dead = true; const en = w.enemyOf(o); if (Math.abs(en.x - x) <= P.markHalfWidth) { w.award(o, en, P.bountyPts, false, 'bountymark'); FX.text(en.x, en.y - 70, 'BOUNTY!', '#ffd24a', 24, 1.6); } },
      onTurn(w) { if (--this.turns <= 0) this.pay(w); },
      draw(c) { const y = T.surfaceY(x, 0); c.save(); c.strokeStyle = '#ffd24a'; c.lineWidth = 3; c.setLineDash([8, 6]); c.beginPath(); c.moveTo(x - P.markHalfWidth, y - 3); c.lineTo(x + P.markHalfWidth, y - 3); c.stroke(); c.beginPath(); c.moveTo(x, y - 3); c.lineTo(x, y - 34); c.stroke(); c.setLineDash([]); c.fillStyle = '#ffd24a'; c.fillRect(x, y - 34, 14, 9); c.restore(); } }); }); } });
def('swap', 'Swap', { cat: 'Tactical', color: '#b08aff', desc: 'Land near the enemy and you trade places, holes, traps and all.',
  fire(w, t, a) { const P = WP.swap; newShot(w, t, a, '#b08aff', P, (p, w) => { BOOM(w, p); const o = p.owner, en = w.enemyOf(o);
    if (hyp(en.x - p.x, (en.y - 12) - p.y) > P.catchRange) { FX.text(p.x, p.y - 40, 'SWAP MISSED', '#b08aff', 20, 1.2); return; }
    const A = { x: o.x, y: o.y, e: o.entombed }, B = { x: en.x, y: en.y, e: en.entombed };
    for (const [tk, to] of [[o, B], [en, A]]) { tk.x = to.x; tk.y = tk.fallY = to.y; tk.entombed = to.e; tk.air = !to.e; tk.vx = tk.vy = 0; tk.walk = 0; tk.fallBy = null; FX.ring(tk.x, tk.y - 12, 8, 60, .4, '#b08aff'); } SFX.whoosh(); }); } });
def('loanshot', 'Loan Shot', { cat: 'Blast', color: '#ff6a6a', desc: 'A huge blast now. On your next turn, whatever weapon you give up fires as a Standard Shell. Half strength as your last shot.',
  fire(w, t, a) { const P = WP.loanshot, last = !G.practice && !t.weapons.length; t.loan = !last;   // with no next turn to repay it, the loan is only half as strong
    newShot(w, t, a, '#ff6a6a', P, (p, w) => BOOM(w, p, last ? { pts: P.blastPts * P.lastShare } : null)); } });
def('echo', 'Echo', { cat: 'Smart', color: '#ff8aff', desc: 'Fires a copy of the last weapon your enemy used. With nothing to copy, it is a Standard Shell.',
  fire(w, t, a) { WMAP.shell.fire(w, t, a); } });   // fireNow resolves Echo to the copied weapon (firingId); this is only for the title demo

/* ===================== GAMBIT PACK ===================== */
def('overcharge', 'Overcharge', { cat: 'Tactical', color: '#ffef5a', desc: 'A light shot that charges your barrel: your next hit scores much more.',
  fire(w, t, a) { const P = WP.overcharge; newShot(w, t, a, '#ffef5a', P, (p, w) => { BOOM(w, p); const o = p.owner; o.charged = true; FX.text(o.x, o.y - 74, 'OVERCHARGED', '#ffef5a', 22, 1.4); }); } });
def('thornguard', 'Thorn Guard', { cat: 'Tactical', color: '#8aff8a', desc: 'Until your next turn, an enemy who hits you loses points for it. A bait: stay where they can reach you.',
  fire(w, t, a) { const P = WP.thornguard; newShot(w, t, a, '#8aff8a', P, (p, w) => { BOOM(w, p); const o = p.owner; o.thorns = { turns: 2 }; FX.ring(o.x, o.y - 12, 8, 50, .5, '#8aff8a'); FX.text(o.x, o.y - 74, 'THORNS UP', '#8aff8a', 22, 1.4); }); } });
def('siphon', 'Fuel Siphon', { cat: 'Smart', color: '#ffa0c0', desc: 'Land near the enemy to drain its tank: it cannot drive on its next turn.',
  fire(w, t, a) { const P = WP.siphon; newShot(w, t, a, '#ffa0c0', P, (p, w) => { BOOM(w, p); const en = w.enemyOf(p.owner);
    if (hyp(en.x - p.x, (en.y - 12) - p.y) > P.catchRange) { FX.text(p.x, p.y - 40, 'SIPHON MISSED', '#ffa0c0', 20, 1.2); return; }
    en.siphoned = true; FX.text(en.x, en.y - 64, 'SIPHONED', '#ffa0c0', 22, 1.4); }); } });

/* ---- extras: cloak ring, decoy tank, and what the bot aims at for a cloaked or decoyed enemy ---- */
function bundleAimTarget(me, enemy) {
  if (!enemy) return null;
  if (enemy.cloak) {   // the guess is off to one side of the real tank, flipped if that would leave the map
    const err = enemy.cloak.error; enemy.cloak = null; let dir = Math.random() < .5 ? -1 : 1;
    if (enemy.x + dir * err < 20 || enemy.x + dir * err > VW - 20) dir = -dir;
    const x = clamp(enemy.x + dir * err, 20, VW - 20);
    return Object.assign({}, enemy, { x, y: T.surfaceY(x, 0) });
  }
  const d = World.decoy;
  if (d && d.owner === enemy) { World.decoy = null; return Object.assign({}, enemy, { x: d.x, y: d.y }); }
  return null;
}
function drawBundleExtras(c) {
  const W = World;
  if (W.decoy && (!W.decoy.owner || !W.tanks.includes(W.decoy.owner))) W.decoy = null;
  const v = W.view;
  c.save();
  if (v && v.z > 1.001) { c.translate(v.ax, v.ay); c.scale(v.z, v.z); c.translate(-v.cx, -v.cy); }
  for (const tk of W.tanks) if (tk.cloak) { c.save(); c.globalAlpha = .25 + .15 * Math.sin(W.time * 6); c.strokeStyle = '#c8b8ff'; c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); c.arc(tk.x, tk.y - 12, 30, 0, TAU); c.stroke(); c.setLineDash([]); c.restore(); }
  const d = W.decoy;
  if (d) {
    c.save(); c.globalAlpha = .55 + .15 * Math.sin(W.time * 7);
    W.tankBody(c, { x: d.x, y: d.y, color: '#ff8aff', paint: null, mdl: MODELS[0], angle: 90, tilt: 0, recoil: 0, face: d.owner && d.owner.x > d.x ? 1 : -1, squash: 0, hurt: 0, tr: 0, active: false, sink: 0 }, false);
    c.restore();
    c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = '#ff8aff';
    for (let i = 0; i < 4; i++) { const an = W.time * 3 + i * TAU / 4; c.beginPath(); c.arc(d.x + Math.cos(an) * 34, d.y - 12 + Math.sin(an) * 8, 2.6, 0, TAU); c.fill(); }
    c.restore();
  }
  for (const e of W.traps) if (!e.dead) e.draw(c);
  for (const tk of W.tanks) if (tk.tether) { c.save(); c.strokeStyle = '#7affc8'; c.lineWidth = 2; c.setLineDash([4, 5]); c.beginPath(); c.moveTo(tk.tether.x, T.surfaceY(tk.tether.x, 0)); c.lineTo(tk.x, tk.y - 12); c.stroke(); c.restore(); }
  c.restore();
}
{ const _reset = World.reset; World.reset = function (o) { this.traps.length = 0; this.windLock = null; this.decoy = null; return _reset.call(this, o); }; }
{ const _update = World.update; World.update = function (dt) { _update.call(this, dt); if (!this.traps.length || G.st === 'over') return; this.litSpills(); for (const e of this.traps) if (!e.dead) e.update(dt, this); this.traps = this.traps.filter(e => !e.dead); }; }
{ const _canGrow = World.canGrow; World.canGrow = function () { return !this.traps.length && _canGrow.call(this); }; }   // a screen resize must not move the map out from under a trap
/* ---- tactic bonuses: these weapons score extra when the board is set up for them (size: tacticBonus in weapon-config.js) ---- */
const inPit = t => [-70, 70].every(d => T.surfaceY(clamp(t.x + d, 4, VW - 4), 0) < t.y - 18);
const cannotMove = t => !!(t.siphoned || t.entombed || World.inZone('sand', t) || World.inZone('glue', t));
const apart = (a, b) => Math.abs(a.x - b.x);
const TACTICS = {
  firewall:      ['if the enemy did not drive on its last turn',     (o, t) => t.stayed],
  volcano:       ['if the enemy is down in a pit or crater',         (o, t) => inPit(t)],
  toxicbloom:    ['if the enemy cannot drive (glue, sand, siphon)',  (o, t) => cannotMove(t)],
  balllightning: ['if the enemy is close to a Mirror Wall',          (o, t) => World.traps.some(e => e.wall && Math.abs(e.wall.x - t.x) < 160)],
  thunderhead:   ['if the enemy is higher than you',                 (o, t) => t.y < o.y - 40],
  sticky:        ['if the charge sticks straight onto the tank',     (o, t) => t.stickyBy === o],
  faultline:     ['if the enemy is near the edge of the map',        (o, t) => Math.min(t.x, VW - t.x) < 220],
  triplebeam:    ['if the enemy is hiding behind a hill',            (o, t) => !clearLine(o.x, o.y - 19, t.x, t.y - 12, 0)],
  ironrain:      ['in a strong wind',                                (o, t) => World.windMax > 0 && Math.abs(World.wind) >= World.windMax * .6],
  steelstorm:    ['at close range',                                  (o, t) => apart(o, t) < 380],
  glidebomb:     ['at long range',                                   (o, t) => apart(o, t) > 600],
  plasmaarc:     ['while you are behind on score',                   (o, t) => o.score < t.score],
  supernova:     ['if it is one of your last three weapons',         (o, t, held) => held <= 3],
};
for (const id in TACTICS) if (WMAP[id]) WMAP[id].desc += ` Advantage: ${Math.round(WP[id].tacticBonus * 100)}% more damage ${TACTICS[id][0]}.`;
/* the other new weapons: their advantage in words, with the numbers read from weapon-config.js */
const ADVANTAGES = {
  bunkerbuster:  P => 'its deep blasts hit through hills and cover',
  molten:        P => 'leaves a hard ramp that can block the enemy\'s shots',
  sinkhole:      P => 'works from under the tank and drops it into a deep hole',
  sunspot:       P => 'waits on the map for the whole match',
  corrosionmine: P => 'waits on the map for the whole match and catches a tank driving past',
  phaseshift:    P => `passes through ${P.pierceDepth} px of ground to reach a hidden tank`,
  skyhook:       P => `adds up to ${P.fallPts} drop points to the blast`,
  cloakshell:    P => `the enemy gets no aim guide on its next turn, and the bot aims ${P.aimErrorMin} to ${P.aimErrorMax} px wide`,
  decoybeacon:   P => 'the bot and auto-aim go for the fake tank on the next turn',
  fuelspill:     P => `stays all match, then burns for ${P.burnTime} seconds when fire or electricity lights it`,
  windanchor:    P => `you choose the wind (up to ${P.maxWind}) for the next ${P.turns} turns`,
  echo:          P => 'uses the enemy\'s weapons, even ones you do not own',
  swap:          P => 'takes the enemy\'s position and puts it in yours',
  tether:        P => `your next hit gains up to ${P.maxBonus} points`,
  loanshot:      P => 'one of the strongest blasts in the game',
  mirrorwall:    P => `blocks and returns shells for ${P.turns} turns`,
  bountymark:    P => `${P.bountyPts} points, and the enemy must spend fuel to escape`,
  overcharge:    P => `your next hit scores ${Math.round(P.bonus * 100)}% more`,
  thornguard:    P => `an enemy who hits you loses ${Math.round(P.reflect * 100)}% of what it scores`,
  siphon:        P => 'pins the enemy in place, ready for your traps',
};
for (const id in ADVANTAGES) if (WMAP[id]) WMAP[id].desc += ` Advantage: ${ADVANTAGES[id](WP[id])}.`;
/** score multiplier of weapon `id` for `owner` against `tk`; `held` = weapons in hand counting this one */
const tacticMult = (id, owner, tk, held) => { const T_ = TACTICS[id]; return T_ && owner && tk !== owner && T_[1](owner, tk, held) ? 1 + WP[id].tacticBonus : 1; };

/* ---- hooks for the strategy weapons ---- */
const trapReach = (x, o) => (o.r || 40) + x;
{ const _award = World.award; World.award = function (owner, tk, pts, cont, cid) {
    const th = tk.tether; if (th && th.owner === owner && !cont && pts > 0 && cid !== 'tether') { const P = WP.tether, bonus = Math.min(P.maxBonus, Math.abs(tk.x - th.x) * P.bonusPerPx); tk.tether = null; if (bonus >= 1) { pts += bonus; FX.text(tk.x, tk.y - 80, 'TETHER +' + Math.round(bonus), '#7affc8', 22, 1.4); } }
    const hit = !cont && pts > 0 && owner && tk !== owner;
    if (hit && owner.charged && cid !== 'overcharge') { owner.charged = false; pts *= 1 + WP.overcharge.bonus; FX.text(tk.x, tk.y - 96, 'OVERCHARGE!', '#ffef5a', 22, 1.4); }
    const m = tacticMult(cid, owner, tk, owner && owner.weapons ? owner.weapons.length + 1 : 99);
    if (m > 1 && pts > 0) { pts *= m; if (!cont) FX.text(tk.x, tk.y - 112, 'TACTIC BONUS!', '#ffd24a', 20, 1.3); }
    const before = owner ? owner.score : 0, r = _award.call(this, owner, tk, pts, cont, cid);
    if (hit && tk.thorns && owner.score > before) { const back = (owner.score - before) * WP.thornguard.reflect; owner.score -= back; owner.turnPts -= back; FX.text(owner.x, owner.y - 70, 'THORNS -' + Math.round(back), '#8aff8a', 22, 1.4); }
    return r; }; }
{ const _dot = World.awardDot; World.awardDot = function (owner, tk, pts, dt, cid) { return _dot.call(this, owner, tk, pts * tacticMult(cid, owner, tk, owner && owner.weapons ? owner.weapons.length + 1 : 99), dt, cid); }; }
{ const _explode = World.explode; World.explode = function (x, y, o) { const r = _explode.call(this, x, y, o);
    if (o && ['fire', 'elec', 'nuke'].includes(o.fx)) for (const e of this.traps) if (e.spill && Math.abs(e.spill.x - x) < trapReach(e.spill.half, o)) e.ignite(o.owner, this);
    return r; }; }
World.litSpills = function () { for (const e of this.traps) if (e.spill) for (const b of this.blobs) if ((b.kind === 'fire' || b.kind === 'lava') && !b.dead && Math.abs(b.x - e.spill.x) < e.spill.half && Math.abs(b.y - T.surfaceY(b.x, 0)) < 16) { e.ignite(b.owner, this); break; } };
World.bounceOffWalls = function (p) { for (const e of this.traps) { const W = e.wall; if (!W || e.dead || p.y < W.top) continue;
    if ((p.px - W.x) * (p.x - W.x) < 0) { p.x = 2 * W.x - p.x; p.vx = -p.vx; SFX.bounce(); FX.ring(W.x, p.y, 3, 24, .2, '#9ad8ff'); } } };
{ const _zoneTurn = World.zoneTurn; World.zoneTurn = function () { _zoneTurn.call(this); for (const t of this.tanks) { if (t.thorns && --t.thorns.turns <= 0) t.thorns = null; if (t.cloak && --t.cloak.turns <= 0) t.cloak = null; } if (this.decoy && --this.decoy.turns <= 0) this.decoy = null; for (const e of this.traps) if (!e.dead && e.onTurn) e.onTurn(this); this.traps = this.traps.filter(e => !e.dead); }; }
World.settleBounties = function () { for (const e of this.traps) if (!e.dead && e.pay && e.turns === 1) e.pay(this); };
{ const _setWind = World.setWind; World.setWind = function (mode, first) { if (first) this.windLock = null; _setWind.call(this, mode, first); const L = this.windLock; if (L && L.turns > 0) { L.turns--; this.wind = L.value; this.windMax = Math.max(this.windMax, Math.abs(L.value)); } }; }
{ const _worldDraw = World.draw; World.draw = function (c) { _worldDraw.call(this, c); drawBundleExtras(c); }; }
