'use strict';
// traps, paint, big terrain, category colours
// Every gameplay number below comes from weapon-config.js (P = this weapon's numbers).
/* ===================== TRAPS, PAINT & BIG TERRAIN ===================== */
const PAINT_COL = ['#ff4fd8', '#4affc8'];
function paintSplat(w, p, r, tank) {
  r *= wtune(p.owner, p.cid, 'radius');
  const cx = tank ? tank.x : p.x, cy = tank ? tank.y - 6 : p.y, who = p.owner ? p.owner.id : 0, col = PAINT_COL[who];
  T.paintBounce(cx, cy, r, who);
  FX.ring(cx, cy, 4, r * 1.1, .3, col);
  for (let i = 0, n = 10 + (r / 4 | 0); i < n; i++) { const a = -Math.PI / 2 + rnd(-1.5, 1.5), sp = rnd(80, 60 + r * 5); FX.p({ x: cx, y: cy - 2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rnd(.5, 1), size: rnd(2, 3.8), size2: 1, color: col, g: 600, add: false, alpha: .95 }); }
  SFX.pop();
}
function buildMountain(w, cx, owner, P) {
  { let near = null, nd = P.snapRange + 1; for (const tk of w.tanks) { if (tk === owner || tk.entombed) continue; const d = Math.abs(tk.x - cx); if (d < nd) { nd = d; near = tk; } } if (near) cx = near.x; }
  const HW = P.halfWidth, H = P.height + rnd(0, P.heightRandom), ph = rnd(TAU); cx = clamp(cx | 0, 30, VW - 30);
  const x0 = Math.max(0, cx - HW), x1 = Math.min(VW - 1, cx + HW), base = [], hgt = [], cur = [];
  for (let x = x0; x <= x1; x++) {
    const u = Math.abs(x - cx) / HW, h = H * Math.pow(Math.max(0, 1 - u), 1.0) * (1 + .1 * Math.sin(x * .09 + ph) + .05 * Math.sin(x * .23 + ph * 2));
    base[x] = Math.min(VH - 1, T.surfaceY(x, 0)); hgt[x] = Math.min(h, Math.max(0, base[x] - 28)); cur[x] = base[x];
  }
  const tf = x => (x >= x0 && x <= x1) ? base[x] - hgt[x] : VH;
  for (const tk of w.tanks) if (tk !== owner && !tk.entombed && tf(tk.x) < tk.y - 32 && tf(tk.x - 11) < tk.y - 14 && tf(tk.x + 11) < tk.y - 14) {
    tk.entombed = { by: owner }; tk.air = false; tk.vx = tk.vy = 0; tk.lift = null; w.award(owner, tk, P.buryPts, false, owner.cid);
    FX.text(tk.x, tk.y - 74, 'BURIED!', '#e8c89a', 26, 1.5); FX.ring(tk.x, tk.y - 12, 10, 70, .5, '#e8c89a');
  }
  SFX.rumble(); SFX.thud(); FX.shake = Math.max(FX.shake, 12);
  w.effect({ t: 0, update(dt, w) {
      this.t += dt; const k = Math.min(1, this.t / P.riseTime), e = 1 - Math.pow(1 - k, 2);
      for (let x = x0; x <= x1; x++) { const ny = Math.max(20, Math.floor(base[x] - hgt[x] * e)); if (ny < cur[x]) { for (let y = ny; y < cur[x]; y++) { const i = y * VW + x; T.mask[i] = 1; T.mk[i] = 0; T.ft[i] = 0; T.bz[i] = 0; } cur[x] = ny; } }
      T.mark(x0, x1);
      if (Math.random() < dt * 60) { const x = rint(x0, x1); FX.dust(x, cur[x], 1, rgb(T.theme.d1), 8); FX.debris(x, cur[x], 1, rgb(T.theme.d1), 120); }
      if (Math.random() < dt * 12) SFX.rumble();
      FX.shake = Math.max(FX.shake, 5 * (1 - k));
      if (k >= 1) {
        // rocky mountain face: slanted, wobbly strata that get thicker toward the summit (no round polka-dot stones)
        for (let x = x0; x <= x1; x++) for (let y = cur[x]; y < base[x]; y++) {
          const i = y * VW + x, f = (base[x] - y) / Math.max(1, hgt[x]), nz = T.noise[i] / 255;
          const zone = smooth(.28, .62, f + Math.sin(x * .05 + ph) * .07 + Math.sin(x * .13 + ph * 2) * .04);
          if (zone > 0) {
            const band = Math.sin(y * .19 + x * .045 + Math.sin(x * .04 + ph) * 2.4 + Math.sin(y * .07 + x * .02) * 1.3), th = 1.05 - zone * .85;
            if (band > th && nz > .06) T.ft[i] = (band > th + .38 || nz < .14) ? 2 : 1;
          }
          if (hgt[x] > H * .45 && y - cur[x] < 11 + 6 * Math.sin(x * .3 + ph) + 4 * Math.sin(x * .11 + ph * 2) && f > .5) T.mk[i] = 2 | (31 << 3);
        }
        T.dirtyOnly(x0, x1); this.dead = true;
      } } });
}
function sliceLand(w, cx, cut, owner, P) {
  const R = P.reach, SP = P.sweepSpeed; cut += P.cutOffset; cut = clamp(cut | 0, 30, VH - 20); cx = clamp(cx | 0, 0, VW - 1);
  SFX.whoosh(); SFX.rumble(); FX.shake = Math.max(FX.shake, 8);
  w.effect({ t: 0, reach: 0, d: {}, update(dt, w) {
      this.t += dt; const nr = Math.min(R, this.reach + SP * dt);
      for (let x = (cx - nr) | 0; x <= cx + nr; x++) {
        if (x < 0 || x >= VW || this.d[x]) continue; this.d[x] = 1; let any = 0;
        for (let y = 0; y < Math.min(cut, BED_Y); y++) { const i = y * VW + x; if (T.mask[i]) { T.mask[i] = 0; T.mk[i] = 0; T.ft[i] = 0; T.bz[i] = 0; any++; } }
        if (any && Math.random() < .5) FX.debris(x, cut - rnd(0, Math.min(70, any)), 1 + (any > 40 ? 1 : 0), null, 130);
        if (any > 6 && Math.random() < .25) FX.dust(x, cut - rnd(0, 40), 1, '#c9b9a0', 8);
      }
      this.reach = nr; T.mark(Math.max(0, cx - R - 2), Math.min(VW - 1, cx + R + 2), 0, cut + 4);
      if (this.t > R / SP + .4) this.dead = true; },
    draw(c) { const k = Math.max(0, 1 - Math.max(0, this.t - R / SP) / .4), rr = this.reach; if (k <= 0) return; c.save(); c.globalCompositeOperation = 'lighter';
      const g = c.createLinearGradient(cx - rr, 0, cx + rr, 0); g.addColorStop(0, 'rgba(255,140,90,0)'); g.addColorStop(.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,140,90,0)');
      c.globalAlpha = k; c.fillStyle = g; c.fillRect(cx - rr, cut - 2, rr * 2, 4); c.globalAlpha = k * .35; c.fillRect(cx - rr, cut - 7, rr * 2, 14); c.restore(); } });
}

def('quicksand', 'Quicksand', { cat: 'Trap', color: '#e0b860', icon: 'quicksand', desc: 'Leaves a pit of quicksand that lasts {zoneVolleys:word} volleys. A tank in it is stuck and cannot move at all, and sinks a little deeper every turn. Points each time it sinks.',
  fire(w, t, a) { const P = WP.quicksand; w.proj(shot(t, a, { size: 4.4, color: '#e0b860', trail: '#b8903a', boom: { r: P.blastRadius, pts: P.blastPts },
    onHit(p, w, h) { const cx = h.tank ? h.tank.x : p.x; FX.dust(cx, p.y, 14, '#d8b060', 50); FX.debris(cx, p.y, 10, [216, 176, 96], 180); SFX.thud(); w.addZone('sand', cx, P.zoneRadius, p.owner); return false; } })); } });
def('glue', 'Glue Bomb', { cat: 'Trap', color: '#fff0a0', icon: 'glue', desc: 'Splats sticky glue for {zoneVolleys:word} volleys. A tank in it cannot drive and barely budges from blasts, so it makes a sitting duck.',
  fire(w, t, a) { const P = WP.glue; w.proj(shot(t, a, { size: 4.4, color: '#fff0a0', trail: '#e8d070', boom: { r: P.blastRadius, pts: P.blastPts },
    onHit(p, w, h) { const cx = h.tank ? h.tank.x : p.x; for (let i = 0; i < 18; i++) { const an = -Math.PI / 2 + rnd(-1.4, 1.4), sp = rnd(60, 260); FX.p({ x: cx, y: p.y - 3, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, life: rnd(.5, 1), size: rnd(2, 3.6), size2: 1, color: '#fff4b8', g: 500, add: false, alpha: .95 }); }
      FX.ring(cx, p.y, 4, 60, .3, '#fff0a0'); SFX.pop(); w.addZone('glue', cx, P.zoneRadius, p.owner); return false; } })); } });
def('digger', 'Digger', { cat: 'Terrain', color: '#c9d2e8', icon: 'digger', desc: 'A drill that bores a deep, wide shaft straight down. No blast, but a tank standing above it drops in and takes fall damage.',
  fire(w, t, a) { const P = WP.digger; w.proj(shot(t, a, { size: 4, color: '#c9d2e8', trail: '#8a94b8', boom: { r: P.blastRadius, pts: P.blastPts },
    onHit(p, w, h) { let x = h.tank ? h.tank.x : p.x, y0 = h.tank ? h.tank.y - 2 : p.y; SFX.rumble();
      if (!h.tank) { let near = null, bd = P.snapRange; for (const tk of w.tanks) { if (tk === p.owner || tk.air) continue; const d = Math.abs(tk.x - p.x); if (d < bd && Math.abs(tk.y - p.y) < P.snapHeight) { bd = d; near = tk; } } if (near) { x = near.x; y0 = near.y - 2; } }   // landed beside a tank: bore right under it so it really drops in
      if (p.owner) T.cause = p.owner;                                                                                                                                                                                                                  // whoever fell in gets credited to the digger
      w.effect({ t: 0, d: 0, update(dt, w) { this.t += dt; const nd = Math.min(P.depth, this.d + P.digSpeed * dt);
          for (let s = this.d; s < nd; s += 5) T.carve(x, y0 + s, P.shaftRadius);
          this.d = nd; if (Math.random() < dt * 30) FX.debris(x, y0 + this.d - 6, 1, null, 170); if (Math.random() < dt * 20) FX.dust(x, y0 - 2, 1, rgb(T.theme.d1), 14); if (Math.random() < dt * 24) FX.spark(x, y0 + this.d, rnd(TAU), rnd(40, 140), .3, 1.8, '#ffe9a0');
          if (Math.random() < dt * 8) SFX.rumble(); if (this.d >= P.depth) this.dead = true; },
        draw(c) { const yy = y0 + this.d; c.save(); c.translate(x, yy); c.fillStyle = '#c9d2e8'; c.beginPath(); c.moveTo(-15, -20); c.lineTo(15, -20); c.lineTo(0, 12); c.closePath(); c.fill();
          c.strokeStyle = '#3a4068'; c.lineWidth = 2; for (let i = 0; i < 3; i++) { const yy2 = -18 + ((this.t * 60 + i * 9) % 26), hw = 14 * (1 - (yy2 + 18) / 32); c.beginPath(); c.moveTo(-hw, yy2); c.lineTo(hw, yy2 + 4); c.stroke(); }
          c.fillStyle = '#4a5072'; rrect(c, -9, -34, 18, 16, 3); c.fill(); c.restore(); } });
      return false; } })); } });
def('mountain', 'Mountain', { cat: 'Terrain', color: '#98a4b8', icon: 'mountain', desc: 'Raises a huge snow-capped mountain where it lands. Land it near the enemy and it rises right under them, BURYING them. Far from any tank, it just builds cover or a wall.',
  fire(w, t, a) { const P = WP.mountain; w.proj(shot(t, a, { size: 5.4, color: '#a8b4c8', trail: '#7a869c', boom: { r: P.blastRadius, pts: P.blastPts },
    onHit(p, w, h) { buildMountain(w, h.tank ? h.tank.x : p.x, p.owner, P); return false; } })); } });
def('remover', 'Mountain Remover', { cat: 'Terrain', color: '#ff9a7a', icon: 'remover', desc: 'Slices off every bit of land above its impact height, {reach}px either way (over half the screen). Hills (and your Mountains) vanish, and tanks standing on them drop onto the flat. Hit the foot of the hill they stand on.', ai: { eval: 'remover' },
  fire(w, t, a) { const P = WP.remover; w.proj(shot(t, a, { size: 4.6, color: '#ff9a7a', trail: '#ff6a3a', boom: { r: P.blastRadius, pts: P.blastPts },
    onHit(p, w, h) { sliceLand(w, h.tank ? h.tank.x : p.x, h.tank ? h.tank.y : p.y, p.owner, P); return false; } })); } });
def('bpaint', 'Bouncy Paint', { cat: 'Paint', color: '#ff5ad8', icon: 'bpaint', desc: 'Coats the ground in springy paint. Shells ricochet off it (up to 8 times), and tanks that land on it bounce, with no fall damage. Great for deflecting shots.',
  fire(w, t, a) { const P = WP.bpaint; w.proj(shot(t, a, { size: 4.6, color: '#ff5ad8', trail: '#ff2ac8', boom: { r: P.blastRadius, pts: P.blastPts }, onHit(p, w, h) { paintSplat(w, p, P.splatRadius, h.tank); return false; } })); } });
def('springer', 'Springer Shell', { cat: 'Paint', color: '#ff8ae8', icon: 'springer', desc: 'A solid shell that leaves bouncy paint in its crater. Later shells ricochet off it and tanks bounce on it.',
  fire(w, t, a) { const P = WP.springer; w.proj(shot(t, a, { color: '#ff8ae8', trail: '#ff4ad0', boom: { r: P.blastRadius, pts: P.blastPts }, onHit(p, w, h) { BOOM(w, p); paintSplat(w, p, P.splatRadius, null); return false; } })); } });
def('pogo', 'Pogo Bomb', { cat: 'Paint', color: '#ff7ae0', icon: 'pogo', desc: 'Hops {hops:word} times; every landing blasts AND leaves bouncy paint, so it lays a trampoline trail.',
  fire(w, t, a) { const P = WP.pogo; w.proj(shot(t, a, { color: '#ff7ae0', trail: '#ff4ad0', boom: { r: P.blastRadius, pts: P.blastPts },
    onHit(p, w, h) { if (p.bounces >= P.hops) { BOOM(w, p, { r: P.finalRadius, pts: P.finalPts }); paintSplat(w, p, P.finalSplat, null); return false; }
      if (h.tank) { BOOM(w, p, { r: P.tankHitRadius, pts: P.tankHitPts }); paintSplat(w, p, P.hopSplat, null); p.hitTanks = false; } else { BOOM(w, p, { r: P.hopRadius, pts: P.hopPts, fx: 'small' }); paintSplat(w, p, P.hopSplat, null); p.hitTanks = true; }
      p.bounces++; p.vy = -(P.hopLift + rnd(P.hopLiftRandom)); p.vx *= P.hopSpeedKeep; return true; } })); } });
def('rubber', 'Rubber Cluster', { cat: 'Paint', color: '#ff9af0', icon: 'rubber', desc: 'Bursts at the top of its arc into {bomblets:word} bomblets. Each blasts and leaves a patch of bouncy paint.',
  fire(w, t, a) { const P = WP.rubber; w.proj(shot(t, a, { color: '#ff9af0', trail: '#ff6ae0', boom: { r: P.blastRadius, pts: P.blastPts },
    onApex(p, w) { SFX.pop(); FX.ring(p.x, p.y, 4, 34, .3, '#ff9af0');
      for (let i = 0; i < P.bomblets; i++) mini(w, p.owner, p.x, p.y, p.vx * P.inheritVx + (i - (P.bomblets - 1) / 2) * P.bombletSpread, p.vy * P.inheritVy + rnd(-P.vyRandom, P.vyRandom), { r: P.bombletRadius, pts: P.bombletPts }, { size: 3, color: '#ffb8f4', trail: '#ff6ae0', onHit(q, w) { BOOM(w, q); paintSplat(w, q, P.splatRadius, null); return false; } });
      p.dead = true; } })); } });

/* ---- helpers for UI / AI ------------------------------------------------ */
const CATEGORY_COLORS = { Blast: '#ffb347', Bounce: '#ff8ae0', Roll: '#ffd04a', Smart: '#ff8a8a', Spread: '#ffcf5a', Terrain: '#c89a6a', Utility: '#7affc8', Burrow: '#e0a070', Fire: '#ff6a3a', Energy: '#7ad8ff', Tactical: '#a8e8d8', Chaos: '#ff5adf', Sky: '#ffffff', Trap: '#e8c86a', Paint: '#ff6ad8' };
