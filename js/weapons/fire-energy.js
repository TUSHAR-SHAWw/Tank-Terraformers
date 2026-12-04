'use strict';
// fire, acid, ice and energy weapons
/* ===================== FIRE, ACID, ICE ===================== */
function spawnBlobs(w, p, n, kind, o) {
  for (let i = 0; i < n; i++) {
    const ang = -Math.PI / 2 + rnd(-1.5, 1.5), sp = rnd(60, o.sp || 260);
    w.blob(Object.assign({ x: p.x + rnd(-8, 8), y: p.y - 4, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, owner: p.owner, kind }, o.b, { life: rnd(o.l0, o.l1), size: rnd(o.s0, o.s1) }));
  }
}
def('napalm', 'Napalm', { cat: 'Fire', color: '#ff8a3a', icon: 'fire', pts: 90, rad: 26, desc: 'Sprays burning goo that flows downhill and sets tanks alight.', ai: { val: 56, aoe: 100 },
  fire(w, t, a) { w.proj(shot(t, a, { color: '#ff9a4a', trail: '#ff5a1a', boom: { r: 26, pts: 8, fx: 'fire' },
    onHit(p, w) { BOOM(w, p); spawnBlobs(w, p, 38, 'fire', { sp: 250, l0: 3.8, l1: 5.4, s0: 2.6, s1: 3.8, b: { color: '#ff8a2a', core: '#ffe27a', dps: 1.9, visc: .035 } }); return false; } })); } });
def('magma', 'Magma Bomb', { cat: 'Fire', color: '#ff4a2a', icon: 'lava', pts: 100, rad: 30, desc: 'Molten rock that sticks, flows slowly and melts the ground beneath it.', ai: { val: 62, aoe: 90 },
  fire(w, t, a) { w.proj(shot(t, a, { color: '#ff5a2a', trail: '#ff2a0a', boom: { r: 34, pts: 14, fx: 'fire' },
    onHit(p, w) { BOOM(w, p); spawnBlobs(w, p, 28, 'lava', { sp: 220, l0: 4.5, l1: 6.2, s0: 3.6, s1: 5, b: { color: '#ff5a1a', core: '#ffd04a', dps: 4, visc: .07, erode: true, g: 1 } }); return false; } })); } });
def('acid', 'Acid Rain', { cat: 'Fire', color: '#b6ff5a', icon: 'cloud', pts: 70, rad: 110, desc: 'Conjures a toxic cloud over the impact point that rains corrosive drops.', ai: { val: 50, aoe: 120 },
  fire(w, t, a) { w.proj(shot(t, a, { color: '#b6ff5a', trail: '#7aff3a', boom: { r: 20, pts: 6, fx: 'acid' },
    onHit(p, w) { BOOM(w, p); const cx = p.x, cy = clamp(p.y - 190, 50, 400);
      w.effect({ t: 0, acc: 0, update(dt, w) { this.t += dt; this.acc += dt;
          while (this.acc > .045 && this.t < 3.8) { this.acc -= .045; mini(w, p.owner, cx + rnd(-105, 105), cy + rnd(0, 12), rnd(-8, 8), 60, { r: 10, pts: 4, fx: 'tiny', quiet: true, kick: 0, carve: 1.3 }, { g: 1.1, w: .15, color: '#c6ff6a', trail: '#7aff3a', tlen: 8, size: 2.2 }); if (Math.random() < .08) SFX.sizzle(); }
          if (this.t > 3.8) this.dead = true; },
        draw(c) { const k = Math.min(1, this.t * 3, (4.1 - this.t) * 2); c.save(); c.globalAlpha = .55 * Math.max(0, k);
          for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#4a6a3a' : '#6a8a4a'; c.beginPath(); c.ellipse(cx - 90 + i * 22 + Math.sin(this.t * 2 + i) * 4, cy - 6 + Math.cos(i * 1.7) * 10, 34, 20, 0, 0, TAU); c.fill(); } c.restore(); } });
      return false; } })); } });
def('sleet', 'Sleet Storm', { cat: 'Fire', color: '#b8ecff', icon: 'hail', pts: 96, rad: 24, desc: 'Dozens of bouncing ice pellets pepper the area and ricochet at tanks.', ai: { val: 60, aoe: 120 },
  fire(w, t, a) { w.proj(shot(t, a, { color: '#b8ecff', trail: '#7ad8ff', boom: { r: 22, pts: 6, fx: 'ice' },
    onHit(p, w) { BOOM(w, p); for (let i = 0; i < 26; i++) { const ang = -Math.PI / 2 + rnd(-1.15, 1.15), sp = rnd(180, 430);
      w.blob({ x: p.x, y: p.y - 4, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, owner: p.owner, kind: 'hail', color: '#d8f6ff', size: rnd(2.6, 3.6), life: rnd(3.5, 5), flow: false, bounce: .55, touch: 2.4, drag: .1 }); } return false; } })); } });

/* ===================== ENERGY ===================== */
def('laser', 'Laser', { cat: 'Energy', color: '#ff5a8a', icon: 'laser', pts: 80, rad: 20, desc: 'Instant straight beam, no drop, no wind. Stopped by the first thing it touches.', ai: { val: 80, aoe: 20, mode: 'laser' },
  fire(w, t, a) { const r = w.ray(a.x, a.y, a.dx, a.dy, { owner: t });
    FX.beam([[a.x, a.y], [r.x, r.y]], '#ff4a8a', 3.4, .32, '#fff'); SFX.laser(); muzzle(a, 10, '#ff8ab0');
    if (r.hits.length) { const tk = r.hits[0]; w.award(t, tk, 80); tk.air = true; tk.vy = -160; tk.vx += a.dx * 120; FX.explosion(r.x, r.y, 20, 'small'); }
    else w.explode(r.x, r.y, { owner: t, r: 22, pts: 10, fx: 'small' }); } });
def('rail', 'Rail Cutter', { cat: 'Energy', color: '#c88aff', icon: 'laser', pts: 56, rad: 20, desc: 'Piercing beam that bores through up to 260px of rock to reach a tank.', ai: { val: 66, aoe: 20, mode: 'rail' },
  fire(w, t, a) { const r = w.ray(a.x, a.y, a.dx, a.dy, { owner: t, pierce: 260, carve: 9, through: true });
    FX.beam([[a.x, a.y], [r.x, r.y]], '#b46aff', 5, .5, '#fff'); SFX.rail(); muzzle(a, 14, '#d8aaff'); FX.shake = 4;
    for (const tk of r.hits) { w.award(t, tk, 56); tk.air = true; tk.vy = -200; FX.explosion(tk.x, tk.y - 12, 22, 'void'); }
    if (!r.hits.length) FX.explosion(r.x, r.y, 20, 'void'); } });
def('storm', 'Storm Burst', { cat: 'Energy', color: '#7ad8ff', icon: 'bolt', pts: 100, rad: 60, desc: 'Ten lightning bolts radiate from the impact in every direction.', ai: { val: 70, aoe: 150 },
  fire(w, t, a) { w.proj(shot(t, a, { color: '#aef', trail: '#4ab8ff', boom: { r: 26, pts: 10, fx: 'elec' },
    onHit(p, w) { BOOM(w, p); SFX.zap(); FX.flash = .3; FX.flashC = '#cfeaff'; for (let i = 0; i < 10; i++) bolt(w, p.owner, p.x, p.y - 4, i * TAU / 10 + rnd(-.2, .2), rnd(190, 270), 11); return false; } })); } });
def('well', 'Black Hole', { cat: 'Energy', color: '#b07aff', icon: 'well', pts: 50, rad: 60, desc: 'A swirling gravity well drags tanks and shells toward its core, then implodes.', ai: { val: 40, aoe: 150 },
  fire(w, t, a) { w.proj(shot(t, a, { color: '#c08aff', trail: '#8a4aff', boom: { r: 10, pts: 0, fx: 'void' },
    onHit(p, w) { const cx = p.x, cy = p.y - 24; BOOM(w, p); SFX.whoosh();
      w.effect({ t: 0, pa: [0, 0], update(dt, w) { this.t += dt;
          for (const tk of w.tanks) { const dx = cx - tk.x, d = hyp(dx, cy - (tk.y - 12)); if (d < 290) { const f = 1 - d / 290;
              if (tk.air) tk.vx += Math.sign(dx) * 700 * f * dt; else { this.pa[tk.id] += Math.sign(dx) * f * 100 * dt; const n = this.pa[tk.id] | 0; if (n) { w.pushTank(tk, n); this.pa[tk.id] -= n; } }
              if (d < 48) w.awardDot(p.owner, tk, 6 * dt, dt); } }
          for (const q of w.projs) { if (q.frozen) continue; const dx = cx - q.x, dy = cy - q.y, d = hyp(dx, dy); if (d < 230 && d > 4) { const f = 1 - d / 230; q.vx += dx / d * 900 * f * dt; q.vy += dy / d * 900 * f * dt; } }
          if (Math.random() < dt * 40) FX.spark(cx + rnd(-130, 130), cy + rnd(-130, 130), 0, 0, .5, 2, '#c08aff', 0);
          if (this.t > 4.2) { w.explode(cx, cy, { owner: p.owner, r: 52, pts: 26, fx: 'void', kick: 1.2 }); this.dead = true; } },
        draw(c) { const k = Math.min(1, this.t * 2.5, (4.4 - this.t) * 3); c.save(); c.globalCompositeOperation = 'lighter';
          for (let arm = 0; arm < 4; arm++) for (let i = 0; i < 26; i++) { const u = i / 26, ang = this.t * 5 + arm * TAU / 4 + u * 5.5, rad = 8 + u * 78 * (.6 + .4 * k);
            c.globalAlpha = (1 - u) * .8 * k; c.fillStyle = arm % 2 ? '#c08aff' : '#6a8aff'; c.beginPath(); c.arc(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad, 3.2 * (1 - u * .6), 0, TAU); c.fill(); }
          const g = c.createRadialGradient(cx, cy, 0, cx, cy, 34); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.5, 'rgba(160,100,255,.5)'); g.addColorStop(1, 'rgba(100,60,255,0)');
          c.globalAlpha = k; c.fillStyle = g; c.beginPath(); c.arc(cx, cy, 34, 0, TAU); c.fill(); c.restore(); } });
      return false; } })); } });
