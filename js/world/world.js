'use strict';
// World: tanks, projectiles, explosions, rendering
const World = {
  zones: [], tanks: [], projs: [], blobs: [], effects: [], timers: [], mz: 1, mx: VW / 2, my: VH / 2, panFree: false, view: null, props: [], ti: 0,
  wind: 0, windMax: 0, theme: THEMES[0], time: 0, acc: 0,
  bg: null, cloud: null, clouds: [], amb: [], overlay: null, lastLand: [null, null],

  /* ------------------------------------------------------------ setup */
  reset(opts) {
    applyWorldSize();   // pick up the current window size (VW x VH) and rebuild the terrain buffers if it changed
    this.mx = VW / 2; this.my = VH / 2;
    const ox = Math.max(0, (VW - 1280) / 2);   // tanks keep the original 1280-wide spacing, centred; the extra map on both sides is scenery they may drive into
    const s1 = Math.round(ox + rint(130, 230)), s2 = Math.round(VW - ox - rint(130, 230));
    this.theme = opts.theme || pick(THEMES);
    this.terrainType = T.generate(opts.terrain || 'random', this.theme, [s1, s2]);
    T.decorate(); this.makeProps(s1, s2);
    this.tanks = [this.mkTank(0, s1, opts.p0), this.mkTank(1, s2, opts.p1)];
    this.projs.length = 0; this.blobs.length = 0; this.effects.length = 0; this.timers.length = 0; this.zones = [];
    this.lastLand = [null, null]; this.time = 0; this.acc = 0; this.cam = null; this.mz = 1; this.panFree = false; this.manual = false;
    FX.reset(); this.bgInfo = null;
    this.renderBackground();
    this.initAmbient();
    this.setWind(opts.windMode || 'breezy', true);
  },
  mkTank(id, x, o) {
    const M = MODEL_BY_ID[o.model] || MODELS[0];
    return {
      id, name: o.name, color: o.color, ai: !!o.ai, x, y: T.surfaceY(x, 0) - 1, vx: 0, vy: 0, air: false,
      angle: id ? 125 : 55, power: 55, score: 0, tilt: 0, r: M.r, mdl: M, model: M.id, paint: PAINT_BY_ID[o.paint] || null, climb: M.climb, sink: 0, sandN: 0, flash: 0, recoil: 0, weapons: [], moves: 4,
      walk: 0, walkDir: 1, walkAcc: 0, drive: 0, fuel: 0, fuelMax: 0, vo: 0, dustAcc: 0, blocked: false, lift: null, jets: 0, shield: 0, shieldHit: 0, entombed: null, hop: false, fallBy: null, dotAcc: 0, dotT: 0, turnPts: 0, face: id ? -1 : 1,
      stats: { shots: 0, hits: 0, best: 0, dmg: 0 }
    };
  },
  enemyOf(t) { return this.tanks[1 - t.id]; },
  setWind(mode, first) {
    this.windMode = mode;
    const max = TUNE.wind[mode] || 0;
    this.windMax = max;
    if (max === 0) this.wind = 0;
    else if (mode === 'chaotic' || first) this.wind = Math.round((Math.random() * 2 - 1) * max * 10) / 10;
    else this.wind = clamp(Math.round((this.wind + (Math.random() * 2 - 1) * max * .5) * 10) / 10, -max, max);
  },

  /* ------------------------------------------------------- background */
  renderBackground() {
    const th = this.theme, c = document.createElement('canvas'), sc = Math.min(2, 3200 / VW, Math.max(1, (typeof Stage !== 'undefined' && Stage.k) || 1)), oy = VH - 720;   // oy: extra sky above the 720-row playfield
    c.width = Math.round(VW * sc); c.height = Math.round(VH * sc);
    const g = c.getContext('2d'); g.scale(c.width / VW, c.height / VH);
    // the random parts (stars, sun, mountain shapes) are remembered so a map that grows keeps the same sky
    const B = this.bgInfo || (this.bgInfo = { stars: null, sx: th.sun.x * VW, sy: oy + th.sun.y * 576, mt: [0, 1].map(() => { const ph = rnd(TAU); return { ph, ph2: ph * 2 }; }) });
    if (th.stars && !B.stars) B.stars = Array.from({ length: Math.round(160 * VW * VH / 921600) }, () => ({ x: rnd(VW), y: rnd(VH * .55), a: rnd(.2, .9), s: rnd(.5, 1.7) }));
    const sg = g.createLinearGradient(0, 0, 0, VH * .85);
    th.sky.forEach(s => sg.addColorStop(s[0], s[1]));
    g.fillStyle = sg; g.fillRect(0, 0, VW, VH);
    if (th.stars) { g.fillStyle = '#fff'; for (const st of B.stars) { g.globalAlpha = st.a; g.fillRect(st.x, st.y, st.s, st.s); } g.globalAlpha = 1; }
    const sx = B.sx, sy = B.sy;
    const sgl = g.createRadialGradient(sx, sy, 0, sx, sy, th.sun.r * 4.4);
    sgl.addColorStop(0, th.sun.c + 'cc'); sgl.addColorStop(.25, th.sun.c + '55'); sgl.addColorStop(1, th.sun.c + '00');
    g.fillStyle = sgl; g.fillRect(0, 0, VW, VH);
    g.fillStyle = th.sun.c; g.beginPath(); g.arc(sx, sy, th.sun.r * .55, 0, TAU); g.fill();
    // far mountains
    for (let L = 0; L < 2; L++) {
      const { ph, ph2 } = B.mt[L], base = oy + 720 * (L ? .66 : .56), amp = L ? 70 : 110;
      g.fillStyle = th.mtn[L]; g.beginPath(); g.moveTo(0, VH);
      for (let x = 0; x <= VW; x += 8) g.lineTo(x, base - Math.abs(Math.sin(x * .006 + ph)) * amp - Math.sin(x * .021 + ph2) * 18 * (L + 1));
      g.lineTo(VW, VH); g.closePath(); g.fill();
    }
    const hz = g.createLinearGradient(0, oy + 396, 0, oy + 576); hz.addColorStop(0, 'rgba(255,255,255,0)'); hz.addColorStop(1, 'rgba(255,255,255,.12)');
    g.fillStyle = hz; g.fillRect(0, oy + 396, VW, 180);
    this.bg = c;
    // cloud sprite
    const cc = document.createElement('canvas'); cc.width = 480; cc.height = 160; const k = cc.getContext('2d'); k.scale(2, 2);
    k.fillStyle = '#fff';
    for (let i = 0; i < 9; i++) { k.globalAlpha = .22; k.beginPath(); k.ellipse(40 + i * 20 + rnd(-6, 6), 46 + rnd(-10, 6), rnd(24, 44), rnd(12, 24), 0, 0, TAU); k.fill(); }
    this.cloud = cc;
    this.clouds = Array.from({ length: Math.round(5 * VW / 1280) }, () => ({ x: rnd(-200, VW), y: rnd(30, 250 + (VH - 720)), s: rnd(.8, 1.7), v: rnd(4, 14) }));
  },
  initAmbient() {
    const n = Math.round((this.theme.amb === 'snow' ? 90 : 46) * VW / 1280);
    this.amb = Array.from({ length: n }, () => ({ x: rnd(VW), y: rnd(VH * .8), ph: rnd(TAU), s: rnd(.6, 1.6) }));
    this.wl = Array.from({ length: Math.round(18 * VW / 1280) }, () => ({ x: rnd(VW), y: rnd(30, VH * .78), l: rnd(.6, 1.4) }));   // wind streaks
  },
  makeProps(s1, s2, x0 = 0, x1 = VW) {   // scenery for columns x0..x1 (the whole map, or just the new sides after the map grew)
    this.ti = Math.max(0, THEMES.indexOf(this.theme)); if (x0 === 0 && x1 === VW) this.props = [];
    const sky = T.getSky(true), W = PW[this.ti], tot = W.reduce((a, b) => a + b[1], 0);
    for (let x = x0 + rint(6, 20); ;) {
      x += rint(7, 26); if (x > x1 - 10) break;
      const y = sky[x]; if (y >= VH - 4) continue;
      let r = Math.random() * tot, k = W[0][0]; for (const [n, w] of W) { if ((r -= w) <= 0) { k = n; break; } }
      const small = k === 'tuft' || k === 'flower';
      if (!small && (Math.abs(x - s1) < 34 || Math.abs(x - s2) < 34 || Math.abs(sky[Math.max(0, x - 6)] - sky[Math.min(VW - 1, x + 6)]) > 14)) continue;
      this.props.push({ k, x, y, s: rnd(.8, 1.25), ph: rnd(TAU), c: pick(FLOWER), fg: small });
    }
  },
  propsUpdate(dt) {   // props that lose their footing get blown away
    const ps = this.props; if (!ps) return; const pal = PAL[this.ti];
    for (let i = ps.length - 1; i >= 0; i--) {
      const p = ps[i], gx = p.x | 0, gy = p.y | 0;
      if (T.solid(gx, gy) && !T.solid(gx, gy - 1)) { if (p.k === 'vent' && Math.random() < dt * 2.5) FX.smoke(p.x, p.y - 8, 3, '#3a3036', 1.1, -26); continue; }
      ps[i] = ps[ps.length - 1]; ps.pop();
      for (let n = 0; n < 6; n++) FX.p({ x: p.x, y: p.y - 4, vx: rnd(-70, 70), vy: rnd(-150, -30), life: rnd(.4, .9), size: 2.2, size2: 1, color: pick([pal.g1, pal.g2]), g: 520, add: false, alpha: 1, square: true });
    }
  },
  drawProps(c, fg) {
    const ps = this.props; if (!ps) return; const pal = PAL[this.ti], t = this.time;
    for (const p of ps) {
      if (p.fg !== fg) continue;
      if (!fg && this.tanks.some(tk => Math.abs(tk.x - p.x) < 22 && Math.abs(tk.y - p.y) < 30)) continue;
      c.save(); c.translate(p.x + .5, p.y + 1); c.scale(p.s, p.s);
      PROP_DRAW[p.k](c, p, pal, Math.sin(t * 1.8 + p.x * .045 + p.ph) * .5 + this.wind * .04, t);
      c.restore();
    }
  },
  drawSkyline(c) {    // crisp outline, highlight and grass fringe along the ground, drawn at screen resolution
    const sky = T.getSky(), pal = PAL[this.ti], H = this.theme.hi, t = this.time;
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    c.beginPath(); let on = false;
    let py = 0;
    for (let x = 0; x < VW; x += 2) { const y = sky[x]; if (y >= VH) { on = false; continue; } if (on && Math.abs(y - py) > 3) on = false;   // never join a cliff / overhang: that drew a dark line through empty air
      if (!on) { c.moveTo(x + .5, y + .1); on = true; } else c.lineTo(x + .5, y + .1); py = y; }
    c.strokeStyle = 'rgba(8,6,20,.5)'; c.lineWidth = 2; c.stroke();
    const s0 = T.sky0;   // grass only where the ground is still at its original height: craters and fresh dirt stay bare
    c.beginPath(); on = false;
    for (let x = 0; x < VW; x += 2) { if (sky[x] >= VH || Math.abs(sky[x] - s0[x]) > 1 || T.bz[sky[x] * VW + x]) { on = false; continue; } if (!on) { c.moveTo(x + .5, sky[x] + 1.6); on = true; } else c.lineTo(x + .5, sky[x] + 1.6); }
    c.strokeStyle = 'rgba(' + (H[0] | 0) + ',' + (H[1] | 0) + ',' + (H[2] | 0) + ',.8)'; c.lineWidth = 1.3; c.stroke();
    c.lineWidth = 1.1;
    for (let pass = 0; pass < 2; pass++) {
      c.beginPath();
      for (let x = pass; x < VW; x += 3) {
        const y = sky[x]; if (y >= VH || Math.abs(y - s0[x]) > 1 || T.bz[y * VW + x]) continue;
        const h = 3 + ((x * 7919 + pass * 31) % 5), sw = Math.sin(t * 2.2 + x * .05) * 1.2 + this.wind * .12, lean = ((x * 13) % 5 - 2) * .5;
        c.moveTo(x + .5, y + 1); c.quadraticCurveTo(x + .5 + lean * .5, y - h * .6, x + .5 + lean + sw, y - h);
      }
      c.strokeStyle = pass ? pal.g2 : pal.g1; c.stroke();
    }
    c.restore();
  },
  shotTrail(p, st) {   // per-ammo exhaust / sparkle trail
    const r = Math.random(), bx = p.x - p.vx * .004, by = p.y - p.vy * .004;
    switch (st.t) {
      case 'smoke': if (r < .16) FX.smoke(bx, by, 1.8 + Math.random() * 1.2, '#8a8498', .55, -6); break;
      case 'rocket': if (r < .5) FX.p({ x: bx, y: by, vx: rnd(-14, 14) - p.vx * .05, vy: rnd(-14, 14) - p.vy * .05, life: rnd(.18, .35), size: rnd(1.6, 2.6), size2: .4, color: pick(['#ffd27a', '#ff9a3a', '#fff0b0']), add: true, alpha: .9 }); if (r < .18) FX.smoke(bx, by, 2.2, '#9a94a8', .8, -4); break;
      case 'fire': if (r < .55) FX.p({ x: bx + rnd(-2, 2), y: by + rnd(-2, 2), vx: rnd(-14, 14), vy: rnd(-50, -15), life: rnd(.3, .6), size: rnd(2.5, 4), size2: .5, color: pick(['#ffe27a', '#ff9a3a', '#ff5a1a']), add: true, alpha: .85 }); if (r < .07) FX.smoke(bx, by, 3, '#3a3036', .8, -22); break;
      case 'spark': if (r < .3) FX.spark(bx, by, rnd(TAU), rnd(20, 70), rnd(.15, .35), 1.4, st.c, 120); break;
      case 'dust': if (r < .25) FX.p({ x: bx, y: by, vx: rnd(-20, 20), vy: rnd(-10, 20), life: rnd(.25, .5), size: rnd(1.2, 2.4), size2: .5, color: pick(['#8a6a4a', '#a8825a', '#6a4a30']), g: 300, add: false, alpha: .9, square: true }); break;
      case 'elec': if (r < .35) FX.spark(p.x + rnd(-5, 5), p.y + rnd(-5, 5), rnd(TAU), rnd(40, 120), rnd(.08, .2), 1.5, pick(['#ffffff', '#9ae8ff', '#5aa8ff']), 0); break;
      case 'ice': if (r < .3) FX.p({ x: bx + rnd(-3, 3), y: by + rnd(-3, 3), vx: rnd(-10, 10), vy: rnd(5, 30), life: rnd(.35, .7), size: rnd(1, 2), size2: .3, color: pick(['#ffffff', '#b8f0ff', '#8adfff']), add: true, alpha: .9 }); break;
      case 'acid': if (r < .25) FX.p({ x: bx, y: by, vx: rnd(-10, 10), vy: rnd(0, 20), life: rnd(.4, .8), size: rnd(1.2, 2.2), size2: .6, color: pick(['#b6ff5a', '#8aff3c']), g: 380, add: true, alpha: .9 }); break;
      case 'void': if (r < .3) { const a = rnd(TAU), d = rnd(8, 16); FX.p({ x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, vx: -Math.cos(a) * 60, vy: -Math.sin(a) * 60, life: .22, size: 1.6, size2: .3, color: pick(['#d08aff', '#7a3aff', '#ffffff']), add: true, alpha: .9 }); } break;
    }
  },
  /* Phone camera: on touch phones the view zooms in by itself as far as both tanks still fit, until the player zooms by hand (⌂ gives it back). */
  autoCam() { return Stage.phone && COARSE && !this.manual && G.st !== 'title' && G.tanks.length > 1; },
  autoZoom() { const xs = G.tanks.map(t => t.x); return clamp(VW / (Math.max(...xs) - Math.min(...xs) + 240), 1, 1.3); },
  zoomNow() { return this.autoCam() && this.cam ? Math.min(this.cam.z, this.autoZoom()) : this.mz; },   // not counting the extra zoom while following a shot
  takeZoom() { this.mz = this.zoomNow(); this.manual = true; },
  zoomBy(f) { if (G.st === 'title') return; this.takeZoom(); this.mz = clamp(this.mz * f, 1, 3); if (this.mz < 1.02) { this.mz = 1; this.panFree = false; } },
  zoomReset() { this.mz = 1; this.panFree = false; this.manual = false; },
  zoomAt(f, sx, sy) {   // wheel zoom: keep the world point under the cursor fixed
    if (G.st === 'title') return;
    const v = this.view, ax = v ? v.ax : VW / 2, ay = v ? v.ay : (this.cam ? this.cam.ay : camAY());
    const wx = v ? v.cx + (sx - ax) / v.z : sx, wy = v ? v.cy + (sy - ay) / v.z : sy; this.takeZoom();
    const nz = clamp(this.mz * f, 1, 3);
    if (nz < 1.02) { this.mz = 1; this.panFree = false; return; }
    this.mz = nz; this.mx = clamp(wx - (sx - ax) / nz, 0, VW); this.my = clamp(wy - (sy - ay) / nz, 0, VH); this.panFree = true;
  },
  panBy(dx, dy) { const v = this.view; if (this.mz < 1.02 || !v) return; if (!this.panFree) { this.mx = v.cx; this.my = v.cy; this.panFree = true; } this.mx = clamp(this.mx - dx / v.z, 0, VW); this.my = clamp(this.my - dy / v.z, 0, VH); },
  camUpdate(dt) {
    const c = this.cam || (this.cam = { z: 1, x: VW / 2, y: VH / 2, tx: VW / 2, ty: VH / 2, hold: 0, ay: camAY() });
    const fz = (G.practice && G.rapid) ? 0 : ({ off: 0, wide: 1.25, close: 1.5 }[Cfg.follow] || 0), mz = G.st === 'title' ? 1 : this.mz;
    if (G.cur !== c.lastCur) { c.lastCur = G.cur; this.panFree = false; }
    const auto = this.autoCam(), base = auto ? this.autoZoom() : mz;
    const ps = (G.st === 'title' || (!fz && !auto)) ? [] : this.projs.filter(p => !p.dead && p.x > -100 && p.x < VW + 100);
    let tz = base, tx = VW / 2, ty = VH / 2;
    if (auto) {   // centre between the tanks, keeping the ground at about the same height on screen
      const xs = G.tanks.map(t => t.x), y = G.tanks.reduce((s, t) => s + t.y, 0) / G.tanks.length;
      tx = (Math.min(...xs) + Math.max(...xs)) / 2; ty = y - (clamp(y, VH * .35, VH * .57) - c.ay) / base;
    }
    if (mz > 1.001) { const f = this.panFree ? { x: this.mx, y: this.my } : (G.me ? { x: G.me.x, y: G.me.y - 20 } : { x: VW / 2, y: VH / 2 }); tx = f.x; ty = f.y; }
    if (ps.length) {
      let sx = 0, sy = 0; for (const p of ps) { sx += p.x; sy += p.y; }
      c.tx = sx / ps.length; c.ty = sy / ps.length; c.hold = .9; tz = Math.max(base, fz); tx = c.tx; ty = c.ty;
    } else if (c.hold > 0) { c.hold -= dt; tz = Math.max(base, fz * .9); tx = c.tx; ty = c.ty; }   // linger on the impact
    c.z += (tz - c.z) * (1 - Math.exp(-dt * (ps.length ? 6 : 3)));
    const kp = 1 - Math.exp(-dt * 11); c.x += (tx - c.x) * kp; c.y += (ty - c.y) * kp;
    c.ay += ((G.st === 'busy' && Cfg.hidePanel ? VH / 2 : camAY()) - c.ay) * (1 - Math.exp(-dt * 8));   // panel hidden → centre the view on the whole screen
  },
  updateAmbient(dt) {
    const k = this.theme.amb;
    for (const a of this.amb) {
      a.ph += dt * rnd(.6, 1.6);
      if (k === 'snow') { a.y += (28 + a.s * 22) * dt; a.x += (this.wind * 6 + Math.sin(a.ph) * 14) * dt; if (a.y > VH * .9) { a.y = -5; a.x = rnd(VW); } }
      else if (k === 'embers') { a.y -= (20 + a.s * 28) * dt; a.x += Math.sin(a.ph) * 18 * dt + this.wind * 3 * dt; if (a.y < -5) { a.y = VH * .85; a.x = rnd(VW); } }
      else if (k === 'dust') { a.x += (this.wind * 8 + 14) * dt; a.y += Math.sin(a.ph) * 6 * dt; if (a.x > VW + 5) a.x = -5; if (a.x < -5) a.x = VW; }
      else { a.x += Math.sin(a.ph * .7) * 14 * dt; a.y += Math.cos(a.ph * .6) * 10 * dt; }
    }
    for (const s of this.wl || []) { s.x += this.wind * 30 * s.l * dt; if (s.x > VW + 80) s.x = -80; else if (s.x < -80) s.x = VW + 80; }
    for (const c of this.clouds) { c.x += (c.v + this.wind * 2) * dt; if (c.x > VW + 40) c.x = -280; if (c.x < -300) c.x = VW + 20; }
  },

  /* ---------------------------------------------------------- spawning */
  proj(o) {
    const p = Object.assign({
      x: 0, y: 0, vx: 0, vy: 0, r: 3, g: 1, w: 1, t: 0, owner: null, color: '#ffe29a', trail: '#ffb347', size: 3.2,
      boom: { r: 36, pts: 30 }, dead: false, bounces: 0, trl: []
    }, o);
    if (!p.wid) p.wid = this.curWid; if (!p.cid) p.cid = this.cfgId; p.px = p.x; p.py = p.y; this.projs.push(p); return p;
  },
  blob(o) {
    const b = Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 1, life: 4, size: 3, color: '#ff8a2a', kind: 'fire', dps: 0, flow: true, bounce: 0, visc: .04, dir: Math.random() < .5 ? -1 : 1, ft: 0, owner: null, touch: 0, cd: 0, dead: false }, o);
    b.max = b.life; if (!b.cid) b.cid = this.cfgId; this.blobs.push(b); return b;
  },
  after(sec, fn) { this.timers.push({ t: sec, fn }); },
  effect(e) { e.dead = false; this.effects.push(e); return e; },
  dirt(x, y, r, owner, quiet) { r *= wtune(owner, null, 'radius'); T.addCircle(x, y, r); FX.dust(x, y, quiet ? 3 : 10, rgb(T.theme.d1), r * .6); if (!quiet) { FX.debris(x, y, 8, rgb(T.theme.d1), 160); SFX.thud(); } if (owner) this.entombCheck(owner); },
  /** is this tank covered by terrain on all sides? */
  isBuried(tk) { const y = tk.y - 12; return T.solid(tk.x, y) && T.solid(tk.x, tk.y - 28) && T.solid(tk.x - 11, y) && T.solid(tk.x + 11, y); },
  /** an enemy tank buried under dirt is ENTOMBED: points now, and a crippled next turn while it digs out */
  entombCheck(owner) {
    const tk = this.enemyOf(owner);
    if (!tk || tk.entombed || !this.isBuried(tk)) return;
    tk.entombed = { by: owner }; tk.air = false; tk.vx = tk.vy = 0; tk.lift = null;
    this.award(owner, tk, 28);
    FX.text(tk.x, tk.y - 74, 'ENTOMBED!', '#e8c89a', 26, 1.5); FX.ring(tk.x, tk.y - 12, 10, 70, .5, '#e8c89a'); FX.shake = Math.max(FX.shake, 8);
  },
  /** a falling chunk of terrain that passes through a tank crushes it */
  crush(c) {
    if (!c.owner) return;
    for (const tk of this.tanks) {
      if (c.crushed.includes(tk)) continue;
      const r0 = Math.max(0, Math.floor(tk.x - 12 - c.x0)), r1 = Math.min(c.w - 1, Math.floor(tk.x + 12 - c.x0));
      for (let rx = r0; rx <= r1; rx++) {
        const b = c.bot[rx]; if (b < 0) continue;
        const yb = c.y0 + c.oy + b;
        if (yb > tk.y - 24 && yb < tk.y + 4) {
          c.crushed.push(tk);
          const pts = clamp(c.n / 45, 8, 65);
          this.award(c.owner, tk, pts);
          if (c.owner !== tk) { tk.squash = .35; FX.text(tk.x, tk.y - 74, 'CRUSHED!', c.owner.color, 26, 1.4); FX.dust(tk.x, tk.y - 8, 10, '#b9a58a', 26); FX.shake = Math.max(FX.shake, 8); this.hitstop = Math.max(this.hitstop || 0, .1); }
          break;
        }
      }
    }
  },
  /** energy shield: soaks points before they count; returns what is left */
  soak(tk, pts) {
    if (!(tk.shield > 0)) return pts;
    const ab = Math.min(pts, tk.shield); tk.shield -= ab; tk.shieldHit = .45;
    FX.ring(tk.x, tk.y - 12, 26, 44, .3, '#7ad8ff', 'wave');
    if (tk.shield <= .5) { tk.shield = 0; FX.text(tk.x, tk.y - 74, 'SHIELD DOWN', '#7ad8ff', 22, 1.3); for (let i = 0; i < 18; i++) FX.spark(tk.x, tk.y - 12, rnd(TAU), rnd(120, 320), rnd(.3, .6), rnd(1.6, 3), '#7ad8ff', 0); SFX.deny(); }
    return pts - ab;
  },

  /* --------------------------------------------------------- explosions */
  explode(x, y, o) {
    const W = WTUNE[o.cid || (o.owner && o.owner.cid)] || WT1, B = TUNE.blast, r = o.r * W.radius; if (o.owner) T.cause = o.owner;   // W: this weapon's tuning (weapon-config.js)
    if (o.owner && !o.owner.impactSet && (o.r >= 10 || o.pts > 0)) { o.owner.impactSet = true; o.owner.impact = { x, y }; }
    if (!o.noCarve) { const cr = r * (o.carve === undefined ? 1 : o.carve); T.carve(x, y, cr); if (o.fx !== 'none') T.scorch(x, y, cr, o.fx || (r < 24 ? 'small' : 'std')); }
    if (o.fx !== 'none') FX.explosion(x, y, r, o.fx || (r < 24 ? 'small' : 'std'));
    this._ex = true; if (!o.quiet) { SFX.boom(r); SFX.whit(o.cid || this._sid, r); }
    if (o.pts > 0 || o.kick) {
      for (const tk of this.tanks) {
        if (o.noSelf && tk === o.owner) continue;
        const cy = tk.y - 12, reach = r + tk.r, d = hyp(x - tk.x, y - cy);
        if (d >= reach) continue;
        // terrain shielding
        let blocked = 0; const n = Math.max(1, Math.floor(d / 4));
        for (let i = 1; i < n; i++) if (T.solid(lerp(x, tk.x, i / n), lerp(y, cy, i / n))) blocked += 4;
        const shield = clamp(1 - blocked / B.terrainShield, B.terrainShieldMin, 1);
        let frac = Math.pow(1 - d / reach, B.falloffPower); if (o.direct === tk) frac = Math.max(frac, B.directHitMin);
        const pts = (o.pts || 0) * frac * shield * (d < tk.r * B.pointBlankRange ? B.pointBlankBonus : 1);
        if (pts > .4) { this.award(o.owner, tk, pts, false, o.cid); if (o.owner && tk !== o.owner) o.owner.hitThisShot = true; }
        const kick = (o.kick === undefined ? B.defaultKick : o.kick) * W.kick * frac * shield * (tk.mdl ? tk.mdl.kick : 1) * (tk.inGlue ? .2 : 1);
        if (kick > .02 && r >= 14) {
          const l = d || 1, kv = Math.min(B.kickMax, kick * B.kickForce);
          tk.air = true; tk.vx += (tk.x - x) / l * kv * .7; tk.vy = Math.min(tk.vy, 0) - Math.abs(kv) * .5 - 60 * kick;
        }
      }
    }
    if (o.dirtFx) this.dirt(x, y, o.dirtFx);
  },
  award(owner, tk, pts, cont, cid) {
    pts *= wtune(owner, cid, 'damage'); if (pts <= 0) return;   // per-weapon damage multiplier (weapon-config.js)
    const hg = owner && tk !== owner && owner.y < tk.y - TUNE.score.highGroundHeight;            // high ground bonus from above
    if (hg) pts *= TUNE.score.highGroundBonus;
    if (owner && tk !== owner) pts *= (tk.mdl ? tk.mdl.armor : 1) * (owner.mdl ? owner.mdl.dealt : 1) * TUNE.score.damage;
    else if (owner) pts *= TUNE.score.selfDamage;
    if (tk.shield > 0) { pts = this.soak(tk, pts); if (pts <= .4) { if (!cont) { FX.text(tk.x, tk.y - 48, 'BLOCKED', '#7ad8ff', 21); SFX.bounce(); } return; } }
    tk.flash = .35; tk.hurt = 1;
    if (!cont && owner) {
      this.hitstop = Math.max(this.hitstop || 0, Math.min(.16, .03 + pts / 450)); FX.zoom = Math.max(FX.zoom, .02); FX.shake = Math.max(FX.shake, 6);
      for (let i = 0; i < 12; i++) FX.spark(tk.x, tk.y - 14, rnd(TAU), rnd(100, 300), rnd(.2, .5), rnd(1.6, 3), tk === owner ? '#ff6a6a' : owner.color);
    }
    if (!owner || tk === owner) {   // friendly fire costs you points
      if (owner) { owner.score = Math.max(0, owner.score - pts); owner.stats.self = (owner.stats.self || 0) + pts; owner.turnPts -= pts; }
      if (!cont) { FX.text(tk.x, tk.y - 48, '-' + Math.round(pts), '#ff5a6a', pts >= 40 ? 32 : pts >= 20 ? 26 : 21); SFX.deny(); }
      return;
    }
    owner.score += pts; owner.stats.dmg += pts; owner.turnPts += pts; owner.hitThisShot = true;
    if (!cont) { FX.text(tk.x, tk.y - 48, '+' + Math.round(pts) + (hg ? ' ▲' : ''), owner.color, pts >= 50 ? 32 : pts >= 25 ? 26 : 21); SFX.hit(pts >= 45); }
  },
  awardDot(owner, tk, pts, dt, cid) {
    pts *= wtune(owner, cid, 'damage');
    if (tk.shield > 0) { pts = this.soak(tk, pts); if (pts <= 0) return; }
    if (owner && tk !== owner && owner.y < tk.y - TUNE.score.highGroundHeight) pts *= TUNE.score.highGroundBonus;
    if (owner && tk !== owner) pts *= (tk.mdl ? tk.mdl.armor : 1) * (owner.mdl ? owner.mdl.dealt : 1) * TUNE.score.damage;
    else if (owner) pts *= TUNE.score.selfDamage;
    tk.flash = Math.max(tk.flash, .22);
    tk.hurt = Math.max(tk.hurt || 0, .4);
    if (!owner) return;
    const self = tk === owner;
    if (self) { owner.score = Math.max(0, owner.score - pts); owner.turnPts -= pts; owner.stats.self = (owner.stats.self || 0) + pts; } else { owner.score += pts; owner.stats.dmg += pts; owner.turnPts += pts; owner.hitThisShot = true; }
    tk.dotAcc += pts;
    if (this.time - (tk.dotLast || 0) > .4 && tk.dotAcc >= .5) { FX.text(tk.x + rnd(-10, 10), tk.y - 48, (self ? '-' : '+') + Math.max(1, Math.round(tk.dotAcc)), self ? '#ff5a6a' : owner.color, 20, 1); tk.dotAcc = 0; tk.dotLast = this.time; }
  },
  bounce(p, e = .5) {
    const n = T.normal(p.px !== undefined ? p.px : p.x, p.py !== undefined ? p.py : p.y);
    const vn = p.vx * n.x + p.vy * n.y;
    if (vn < 0) { p.vx -= (1 + e) * vn * n.x; p.vy -= (1 + e) * vn * n.y; }
    let k = 0; while (T.solid(p.x, p.y) && k++ < 12) { p.x += n.x; p.y += n.y; }
    SFX.bounce();
  },
  steer(p, tx, ty, turn, dt, minSp, maxSp) {
    let sp = hyp(p.vx, p.vy); sp = clamp(Math.max(sp, minSp), minSp, maxSp || 900);
    const cur = Math.atan2(p.vy, p.vx), want = Math.atan2(ty - p.y, tx - p.x);
    let d = want - cur; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
    const a = cur + clamp(d, -turn * dt, turn * dt);
    p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp;
  },
  ray(x, y, dx, dy, o) {
    const step = 3, max = o.len || 2300; let d = 0, budget = o.pierce || 0, ex = x, ey = y; const hits = [];
    while (d < max) {
      d += step; const px = x + dx * d, py = y + dy * d; ex = px; ey = py;
      if (px < -30 || px > VW + 30 || py > VH + 30) break;
      let stop = false;
      for (const tk of this.tanks) {
        if (tk === o.owner || hits.includes(tk)) continue;
        if (hyp(px - tk.x, py - (tk.y - 12)) < tk.r + 2) { hits.push(tk); if (!o.through) stop = true; }
      }
      if (stop) break;
      if (T.solid(px, py)) {
        if (budget > 0) { budget -= step; if (o.carve) T.carve(px, py, o.carve); }
        else { if (o.hitSelf === false) {} break; }
      }
    }
    return { x: ex, y: ey, hits, d };
  },
  pushTank(t, px) { // slide a grounded tank sideways by px pixels (sign = dir)
    const dir = Math.sign(px); let n = Math.abs(px) | 0;
    while (n-- > 0 && !t.air) { const s = walkStep(t.x, t.y, dir); if (!s) break; t.x = s.x; t.y = s.y; }
  },
  digOut(t) {
    if (T.solid(t.x, t.y - 12) || T.solid(t.x, t.y - 5) || T.solid(t.x, t.y - 20)) {
      T.carve(t.x, t.y - 12, 30); FX.debris(t.x, t.y - 14, 14, null, 200); FX.dust(t.x, t.y - 8, 8);
      SFX.thud(); t.entombed = null; return true;
    }
    return false;
  },

  /* --------------------------------------------------------- simulation */
  /* ------------------------------------------------ traps: quicksand & glue */
  addZone(kind, cx, r, owner) {
    r *= wtune(owner, this.cfgId, 'radius'); const Z = WP[this.cfgId] || {};   // Z: this trap's numbers (weapon-config.js)
    const z = { kind, cx: clamp(cx, 20, VW - 20), r, owner, cid: this.cfgId, life: Z.zoneVolleys !== undefined ? Z.zoneVolleys * 2 : 6, t: 0, base: new Int16Array(VW) }; this.zones.push(z);
    { const sky = T.getSky(); for (let x = Math.max(0, (z.cx - r - 2) | 0); x <= Math.min(VW - 1, (z.cx + r + 2) | 0); x++) z.base[x] = sky[x]; }   // the surface this patch lies on
    for (const tk of this.tanks) if (!tk.air && Math.abs(tk.x - z.cx) < r) {
      if (tk !== owner) this.award(owner, tk, Z.entryPts !== undefined ? Z.entryPts : kind === 'sand' ? 12 : 10);
      FX.text(tk.x, tk.y - 74, kind === 'sand' ? 'QUICKSAND!' : 'GLUED!', kind === 'sand' ? '#e8c070' : '#fff0a0', 24, 1.4);
    }
    return z;
  },
  zoneCol(z, x, sky) { x = clamp(x | 0, 0, VW - 1); const y = sky[x]; return y < VH && Math.abs(y - z.base[x]) <= 5; },   // false once the ground under this column was blasted away (or buried)
  inZone(kind, tk) { if (tk.air) return null; const sky = T.getSky(); for (const z of this.zones) if (z.kind === kind && z.life > 0 && Math.abs(tk.x - z.cx) < z.r && this.zoneCol(z, tk.x, sky)) return z; return null; },
  zoneTurn() { for (const z of this.zones) z.life--; this.zones = this.zones.filter(z => z.life > 0); },
  zoneTick(dt) {
    for (const tk of this.tanks) {
      const zs = this.zones.length ? this.inZone('sand', tk) : null; tk.inSand = !!zs; tk.inGlue = this.zones.length ? !!this.inZone('glue', tk) : false;
      const tgt = zs ? Math.min(22, 5 + 6 * (tk.sandN || 0)) : 0; tk.sink += (tgt - tk.sink) * Math.min(1, dt * (zs ? 2.5 : 16)); if (tk.sink < .05 || tk.air) tk.sink = 0;   // leaving the sand (or the ground vanishing) pops the tank out at once
    }
    if (!this.zones.length) return;
    const sky = T.getSky();
    for (const z of this.zones) {
      z.t += dt;
      if (Math.random() < dt * 16) { const x = clamp((z.cx + rnd(-z.r, z.r)) | 0, 1, VW - 2), y = sky[x]; if (y >= VH || !this.zoneCol(z, x, sky)) continue;
        if (z.kind === 'sand') FX.p({ x, y: y - 1, vx: rnd(-6, 6), vy: rnd(-30, -10), life: rnd(.5, 1), size: 1.7, size2: .4, color: pick(['#e6c27a', '#c89a4a', '#fff0b0']), g: 120, add: false, alpha: .9 });
        else FX.p({ x, y: y - 6, vx: rnd(-4, 4), vy: rnd(-18, -6), life: rnd(.6, 1.1), size: rnd(1.6, 2.8), size2: .6, color: 'rgba(255,255,225,.9)', add: false, alpha: .9 }); }
    }
  },
  tankBounce(t) {
    if (t.vy < 170 || !(T.bzAt(t.x, t.y + 1) || T.bzAt(t.x - 6, t.y + 1) || T.bzAt(t.x + 6, t.y + 1))) return false;
    t.vy = -t.vy * .8; t.vx *= .9; t.squash = .3; t.fallBy = null; t.y -= 3;
    FX.ring(t.x, t.y, 4, 40, .25, '#ff6ae0'); for (let i = 0; i < 8; i++) FX.spark(t.x + rnd(-14, 14), t.y, -Math.PI / 2 + rnd(-.9, .9), rnd(60, 180), rnd(.2, .4), 2, '#ff8ae8', 300);
    SFX.bounce(); if (!t.boingT || this.time - t.boingT > 1) { FX.text(t.x, t.y - 74, 'BOING!', '#ff8ae8', 22, .9); t.boingT = this.time; }
    return true;
  },
  bouncePaint(p) {
    this.bounce(p, .93); FX.ring(p.x, p.y, 2, 18, .2, '#ff8ae8');
    for (let i = 0; i < 4; i++) FX.spark(p.x, p.y, rnd(TAU), rnd(40, 140), rnd(.15, .3), 1.8, '#ff9af0', 200);
  },
  drawZones(c) {
    if (!this.zones.length) return;
    const sky = T.getSky(), t = this.time;
    for (const z of this.zones) {
      const x0 = Math.max(1, (z.cx - z.r) | 0), x1 = Math.min(VW - 2, (z.cx + z.r) | 0), sand = z.kind === 'sand';
      const prof = x => Math.pow(Math.sin(Math.PI * clamp((x - z.cx + z.r) / (2 * z.r), 0, 1)), .6);
      c.save(); c.globalAlpha = z.life <= 1 ? .55 : 1; c.lineJoin = 'round';
      const runs = []; let run = [];                                                    // only the stretches of ground that still exist get drawn
      for (let x = x0; x <= x1; x += 2) { if (this.zoneCol(z, x, sky)) run.push(x); else { if (run.length > 1) runs.push(run); run = []; } }
      if (run.length > 1) runs.push(run);
      for (const rn of runs) {
        c.beginPath();
        rn.forEach((x, n) => { const yy = sky[x] - (sand ? 1.5 : 2 + 7 * prof(x)); n ? c.lineTo(x, yy) : c.moveTo(x, yy); });
        for (let n = rn.length - 1; n >= 0; n--) { const x = rn[n]; c.lineTo(x, sky[x] + (sand ? 2 + 5 * prof(x) : 4)); }
        c.closePath();
        c.fillStyle = sand ? '#dcb86e' : 'rgba(255,240,165,.96)'; c.fill(); c.strokeStyle = sand ? 'rgba(138,90,34,.7)' : '#c8a030'; c.lineWidth = sand ? 1.2 : 1.6; c.stroke();
        if (sand) {
          c.strokeStyle = 'rgba(122,82,30,.4)'; c.lineWidth = 1;
          for (let k = 0; k < 2; k++) { c.beginPath(); let m = 0; for (let n = 2; n < rn.length - 2; n += 1) { const x = rn[n], yy = sky[x] + 2 + k * 3 + Math.sin(x * .12 + t * 1.8 + k * 2) * 1.1; m ? c.lineTo(x, yy) : c.moveTo(x, yy); m++; } c.stroke(); }
        }
      }
      if (!sand) {
        c.fillStyle = 'rgba(255,255,255,.75)';
        for (let k = 0; k < 6; k++) { const x = (z.cx - z.r * .8 + k * z.r * .32) | 0; if (!this.zoneCol(z, x, sky)) continue; const y = sky[clamp(x, 0, VW - 1)]; c.beginPath(); c.ellipse(x, y - 3 - 4 * prof(x) + Math.sin(t * 2 + k) * .8, 4, 1.4, 0, 0, TAU); c.fill(); }
      }
      c.restore();
    }
  },
  drawGoo(c, t) {
    const tm = this.time; c.save(); c.translate(t.x, t.y);
    c.fillStyle = 'rgba(255,240,160,.92)'; c.strokeStyle = 'rgba(190,150,40,.9)'; c.lineWidth = 1.2;
    c.beginPath(); c.ellipse(0, -1, 30, 5.5, 0, 0, TAU); c.fill(); c.stroke();
    for (let i = -2; i <= 2; i++) { const x = i * 11 + Math.sin(tm * 2 + i) * 1.5, h = 12 + (i & 1 ? 6 : 0) + Math.sin(tm * 3 + i * 2) * 2;
      c.strokeStyle = 'rgba(255,244,180,.75)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, -2); c.quadraticCurveTo(x + (i % 2 ? 3 : -3), -h * .6, x * .8, -h); c.stroke();
      c.fillStyle = 'rgba(255,248,200,.95)'; c.beginPath(); c.arc(x * .8, -h, 2, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(-9, -3, 7, 1.4, 0, 0, TAU); c.fill();
    c.restore();
  },
  drawSandCover(c, t) {
    c.save(); c.translate(t.x, t.y + 1);
    const g = c.createLinearGradient(0, -8, 0, 4); g.addColorStop(0, '#f0d28a'); g.addColorStop(1, '#b8883a'); c.fillStyle = g;
    c.beginPath(); c.moveTo(-32, 3); c.quadraticCurveTo(-18, -6 - t.sink * .2, 0, -5 - t.sink * .25); c.quadraticCurveTo(18, -6 - t.sink * .2, 32, 3); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(120,80,20,.6)'; c.lineWidth = 1; for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(0, -1, 10 + k * 8 + Math.sin(this.time * 2 + k) * 1.5, 2 + k * .8, 0, Math.PI, TAU); c.stroke(); }
    c.restore();
  },
  /** Live window resize: enlarge the map to nw x nh (never smaller). Extra width is split over both sides, extra height is sky on top.
      Needs a quiet moment (see canGrow); tanks, scenery and camera are moved so nothing visibly jumps. */
  grow(nw, nh) {
    nw = Math.max(nw, VW); nh = Math.max(nh, VH); if (nw === VW && nh === VH) return false;
    const ow = VW, addL = (nw - ow) >> 1, addT = nh - VH;
    T.grow(nw, nh, addL, addT);
    const mv = o => { if (o) { o.x += addL; o.y += addT; } };
    for (const t of this.tanks) { mv(t); mv(t.impact); }
    for (const l of this.lastLand) mv(l);
    for (const p of this.props) mv(p);
    for (const a of [this.clouds, this.amb, this.wl]) for (const o of a || []) mv(o);
    if (this.cam) { this.cam.x += addL; this.cam.y += addT; this.cam.tx += addL; this.cam.ty += addT; }
    this.mx += addL; this.my += addT;
    FX.reset();
    if (this.bgInfo) {
      const B = this.bgInfo; B.sx += addL; B.sy += addT;
      for (const m of B.mt) { m.ph -= addL * .006; m.ph2 -= addL * .021; }
      if (B.stars) {
        for (const st of B.stars) { st.x += addL; st.y += addT; }
        const want = Math.round(160 * VW * VH / 921600), inOld = (x, y) => x >= addL && x < addL + ow && y >= addT + 0 && y < addT + (nh - addT) * .55;
        for (let tries = 0; B.stars.length < want && tries < want * 6; tries++) { const x = rnd(VW), y = rnd(VH * .55); if (!inOld(x, y)) B.stars.push({ x, y, a: rnd(.2, .9), s: rnd(.5, 1.7) }); }
      }
    }
    this.renderBackground();
    const sa = [this.tanks[0].x, this.tanks[1].x];
    if (addL > 0) this.makeProps(sa[0], sa[1], 0, addL);
    if (nw - ow - addL > 0) this.makeProps(sa[0], sa[1], addL + ow, nw);
    this.clouds.push(...Array.from({ length: Math.round(5 * (nw - ow) / 1280) }, () => ({ x: rnd(-200, nw), y: rnd(30, 250 + (nh - 720)), s: rnd(.8, 1.7), v: rnd(4, 14) })));
    this.initAmbient();
    return true;
  },
  /** true when nothing is moving, so the map can be enlarged without breaking a shot in flight or a burning patch */
  canGrow() { return this.isQuiet() && !this.zones.length && !this.effects.length && !this.hitstop; },
  isQuiet() {
    if (this.projs.length || this.blobs.length || this.timers.length || T.chunks.length || T.need) return false;
    for (const e of this.effects) if (!e.dead) return false;
    for (const t of this.tanks) if (t.air || t.walk > 0 || t.lift) return false;
    return true;
  },
  update(dt) {
    if (this.hitstop > 0) { if (G.practice && G.rapid) this.hitstop = 0; else { this.hitstop -= dt; dt *= .06; } }
    this.acc += dt; let n = 0;
    while (this.acc >= SIM_DT && n < 14) { this.sim(SIM_DT); this.acc -= SIM_DT; n++; }
    if (n >= 14) this.acc = 0;
    FX.update(dt); this.updateAmbient(dt); this.camUpdate(dt); this.propsUpdate(dt);
  },
  sim(dt) {
    this.time += dt;
    for (let i = this.timers.length - 1; i >= 0; i--) { const tm = this.timers[i]; tm.t -= dt; if (tm.t <= 0) { this.timers.splice(i, 1); tm.fn(this); } }
    for (const t of this.tanks) this.simTank(t, dt);
    this.zoneTick(dt);
    for (const p of this.projs) this.simProj(p, dt);
    this.projs = this.projs.filter(p => !p.dead);
    for (const b of this.blobs) this.simBlob(b, dt);
    this.blobs = this.blobs.filter(b => !b.dead);
    for (const e of this.effects) if (!e.dead) e.update(dt, this);
    this.effects = this.effects.filter(e => !e.dead);
    T.settleTick(dt);
  },
  simTank(t, dt) {
    t.flash = Math.max(0, t.flash - dt * 3); t.recoil = Math.max(0, t.recoil - dt * 4); t.squash = Math.max(0, (t.squash || 0) - dt * 3); t.hurt = Math.max(0, (t.hurt || 0) - dt * 2.4); t.shieldHit = Math.max(0, (t.shieldHit || 0) - dt * 2.2);
    if (t.lift) {
      t.y -= t.lift.speed * dt; t.air = false; t.vx = t.vy = 0;
      if (t.y <= t.lift.to) { t.y = t.lift.to; t.lift = null; FX.text(t.x, t.y - 60, 'HIGH GROUND', '#7affc8', 22, 1.4); FX.ring(t.x, t.y - 12, 10, 52, .45, '#7affc8'); }
      return;
    }
    t.vo = (t.vo || 0) * Math.max(0, 1 - TUNE.movement.smoothing * dt);                   // ease the sprite over bumps
    let moved = 0; t.blocked = false;
    if (t.drive && !t.air && !t.entombed && t.fuel > 0) {
      let rem = Math.min(TUNE.movement.speed * dt, t.fuel);
      while (rem > 1e-4) {
        const d = Math.min(1, rem), s = walkStep(t.x, t.y, t.drive * d, t.climb);
        if (!s) { t.blocked = true; break; }
        t.vo += s.y - t.y; if (t.vo > 14) t.vo = 14; if (t.vo < -14) t.vo = -14;       // sprite stays where it was, then glides to the new height
        t.x = s.x; t.y = s.y; rem -= d; moved += d;
      }
      t.fuel = Math.max(0, t.fuel - moved);
      if (moved > 0) { t.face = t.drive; t.walkDir = t.drive; t.tr = (t.tr || 0) + t.walkDir * moved; t.dustAcc = (t.dustAcc || 0) + moved; if (t.dustAcc >= 9) { t.dustAcc = 0; FX.dust(t.x - t.walkDir * 14, t.y, 1, '#b9a58a', 4); } }
    }
    t.walk = moved > 0 ? 1 : 0;
    const gr = () => T.solid(t.x, t.y + 1) || T.solid(t.x - 8, t.y + 1) || T.solid(t.x + 8, t.y + 1) || T.solid(t.x - 6, t.y + 1) || T.solid(t.x + 6, t.y + 1);   // same probes as the body test below, or a 1px ledge makes the tank flicker air/ground forever
    if (!t.air && !gr()) { t.air = true; t.vy = 0; t.walk = 0; t.fallY = t.y; t.fallBy = T.cause && T.cause !== t ? T.cause : null; }
    if (t.air) {
      t.vo = 0;
      if (t.jets > 0) { t.jets -= dt; if (Math.random() < .5) FX.spark(t.x, t.y, Math.PI / 2 + rnd(-.4, .4), rnd(120, 260), rnd(.2, .45), rnd(2, 4), pick(['#ffe27a', '#ff9a3c', '#fff']), 0); }
      t.vy += GRAV * TUNE.physics.tankGravity * dt;
      let nx = t.x + t.vx * dt, ny = t.y + t.vy * dt; const sx = Math.sign(t.vx);
      if (sx && (T.solid(nx + sx * 11, ny - 10) || T.solid(nx + sx * 11, ny - 3))) { t.vx *= -.25; nx = t.x; }
      if (t.vy < 0 && T.solid(nx, ny - 30)) { t.vy = 0; ny = t.y; }
      t.x = clamp(nx, 18, VW - 18); t.y = ny;
      if (t.y > VH - 1) t.y = VH - 1;
      if (t.vy > 0 && gr() && !this.tankBounce(t)) {
        let k = 0; while ((T.solid(t.x, t.y) || T.solid(t.x - 6, t.y) || T.solid(t.x + 6, t.y)) && k++ < 24) t.y--;
        const imp = t.vy; t.squash = Math.min(.35, imp / 1400); t.air = false; t.vx = 0; t.vy = 0; t.jets = 0;
        if (t.fallBy && !t.hop && !(t.mdl && t.mdl.noFall)) {                                   // knocked off a ledge: the drop hurts
          const drop = t.y - (t.fallY || t.y);
          if (drop > TUNE.score.fallStart) { const pts = Math.min(TUNE.score.fallMax, (drop - TUNE.score.fallStart) / TUNE.score.fallDivisor); this.award(t.fallBy, t, pts); FX.text(t.x, t.y - 74, 'FALL DAMAGE', t.fallBy.color, 20, 1.2); }
        }
        t.fallBy = null;
        if (t.hop) {                                                  // Rocket Hop stomp
          t.hop = false; const e = this.enemyOf(t);
          FX.ring(t.x, t.y - 4, 8, 90, .4, '#ffaa5a'); FX.dust(t.x, t.y, 14, '#b9a58a', 40);
          if (hyp(t.x - e.x, t.y - e.y) < TUNE.stomp.range) { this.explode(t.x, t.y - 4, { owner: t, noSelf: true, r: TUNE.stomp.radius, pts: TUNE.stomp.points, kick: TUNE.stomp.kick, carve: TUNE.stomp.carve, fx: 'std' }); FX.text(t.x, t.y - 74, 'STOMP!', '#ffaa5a', 26, 1.3); }
          else if (imp > 200) { SFX.thud(); }
        }
        if (imp > 200) { FX.dust(t.x, t.y, 8, '#b9a58a', 22); SFX.thud(); FX.shake = Math.max(FX.shake, 3); }
      }
    } else {
      if (!t.entombed && (T.solid(t.x, t.y) || T.solid(t.x - 6, t.y) || T.solid(t.x + 6, t.y))) {
        let up = 1; while (up < 170 && (T.solid(t.x, t.y - up) || T.solid(t.x - 6, t.y - up) || T.solid(t.x + 6, t.y - up))) up++;
        if (up >= 170) this.digOut(t);                       // sealed in a pocket: blast a hole instead
        else { t.y -= Math.min(up, 70 * dt + up * 7 * dt); if (Math.random() < dt * 45) FX.dust(t.x, t.y + 2, 1, '#b9a58a', 14); }
      }
    }
    // tilt
    if (!t.air) {
      const hl = T.surfaceY(t.x - 13, t.y - 16), hr = T.surfaceY(t.x + 13, t.y - 16);
      const want = clamp(Math.atan2(hr - hl, 26), -.7, .7);
      t.tilt += (want - t.tilt) * Math.min(1, dt * 14);
    } else t.tilt += (0 - t.tilt) * Math.min(1, dt * 4);
  },
  simProj(p, dt) {
    if (p.dead) return;
    p.t += dt;
    if (p.update) { p.update(p, dt, this); if (p.dead) return; }
    SFX.wfly(p, dt);
    if (p.life && p.t >= p.life) { this.hitProj(p, { fuse: true }); return; }
    if (p.frozen) return;
    p.vy += GRAV * p.g * dt; p.vx += this.wind * WINDK * p.w * dt;
    p.px = p.x; p.py = p.y; p.x += p.vx * dt; p.y += p.vy * dt;
    if (this.bounceOffWalls) this.bounceOffWalls(p);
    if (p.trail && ((p.t * 180 | 0) & 1) === 0) { p.trl.push(p.x, p.y); if (p.trl.length > (p.tlen || 28)) p.trl.splice(0, 2); }
    if (WSTY[p.wid]) this.shotTrail(p, WSTY[p.wid]); else if (p.size > 3 && Math.random() < .35) FX.spark(p.x, p.y, rnd(TAU), rnd(10, 40), rnd(.15, .3), 1.4, p.color, 0);
    if (p.onApex && !p.apexed && p.vy > 0 && p.t > .06) { p.apexed = true; p.onApex(p, this); if (p.dead) return; }
    if (p.x < -90 || p.x > VW + 90 || p.y > VH + 60 || p.y < -2600) { p.dead = true; return; }
    if (p.hitTanks !== false) {
      for (const tk of this.tanks) {
        if (tk === p.owner && p.t < .3) continue;
        if (hyp(p.x - tk.x, p.y - (tk.y - 12)) < tk.r + p.r) { this.hitProj(p, { tank: tk }); if (p.dead) return; break; }
      }
    }
    if (p.hitTerrain !== false && T.solid(p.x, p.y)) {
      if (p.pierce > 0) {
        p.pierce -= hyp(p.vx, p.vy) * dt; T.carve(p.x, p.y, p.pr || 7);
        if (((p.t * 180) | 0) % 6 === 0) { FX.debris(p.x, p.y, 2, null, 120); SFX.rumble(); }
        if (p.pierce <= 0) { p.pierce = 0; p.x = p.px; p.y = p.py; this.hitProj(p, { terrain: true }); }
        return;
      }
      if (T.bzAt(p.x, p.y) && (p.bzN = (p.bzN || 0) + 1) <= 8) { this.bouncePaint(p); return; }
      p.x = p.px; p.y = p.py;
      this.hitProj(p, { terrain: true });
    }
  },
  hitProj(p, hit) {
    let keep = false; p.hitTank = hit.tank || null; this._ex = false; this._sid = p.cid || p.wid;   // _sid/_ex: which weapon's impact sound to play
    if (p.onHit) keep = p.onHit(p, this, hit);
    else this.explode(p.x, p.y, Object.assign({ owner: p.owner, direct: p.hitTank }, p.boom));
    if (!this._ex) SFX.whit(this._sid, 24);   // hit without a blast (zones, bounces, burrowing...) still gets its impact voice
    this._sid = null;
    if (!keep) p.dead = true;
  },
  simBlob(b, dt) {
    b.life -= dt; if (b.life <= 0) { b.dead = true; return; }
    b.cd = Math.max(0, b.cd - dt); SFX.blob(b, dt);
    if (b.kind === 'fire' || b.kind === 'lava') {
      if (Math.random() < dt * 14) FX.p({ x: b.x + rnd(-2, 2), y: b.y - 2, vx: rnd(-8, 8), vy: rnd(-40, -90), life: rnd(.25, .55), size: b.size * rnd(.8, 1.4), size2: 0, color: b.kind === 'lava' ? pick(['#ffd04a', '#ff7a1a']) : pick(['#ffcf5a', '#ff7a1a', '#ff3a1a']), add: true, alpha: .8 });
      if (b.kind === 'fire' && Math.random() < dt * 1.5) FX.smoke(b.x, b.y - 4, 3, '#2d2630', .9, -28);
    }
    const free = !(b.resting);
    if (free || !T.solid(b.x, b.y + 1)) {
      b.resting = false;
      b.vy += GRAV * b.g * dt; b.vx *= (1 - Math.min(1, (b.drag || 0) * dt));
      const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt;
      if (T.solid(nx, ny)) {
        const bb = b.bounce || (T.bzAt(nx, ny) ? .8 : 0);
        if (bb) {
          const n = T.normal(b.x, b.y), vn = b.vx * n.x + b.vy * n.y;
          if (vn < 0) { if (b.kind === 'hail') SFX.tink(); b.vx -= (1 + bb) * vn * n.x; b.vy -= (1 + bb) * vn * n.y; b.vx *= .88; }
          if (hyp(b.vx, b.vy) < 40) { b.vx = b.vy = 0; b.resting = true; }
        } else { b.vx = 0; b.vy = 0; b.resting = true; if (b.kind === 'acid' || b.kind === 'lava') T.carve(b.x, b.y + 2, 3); if (b.kind === 'fire' || b.kind === 'lava') T.scorch(b.x, b.y + 2, 3, 'fire'); else if (b.kind === 'acid') T.scorch(b.x, b.y + 2, 3, 'acid'); }
      } else { b.x = nx; b.y = ny; }
    }
    if (b.resting && b.flow) {
      b.ft += dt;
      if (b.ft > b.visc) {
        b.ft = 0;
        const here = T.surfaceY(b.x, b.y - 6), L = T.surfaceY(b.x - 2, b.y - 6), Rr = T.surfaceY(b.x + 2, b.y - 6);
        let d = 0; if (L > here + 1 && L >= Rr) d = -1; else if (Rr > here + 1) d = 1;
        if (d) { b.x += d * 2; b.resting = false; b.vx = d * 30; b.vy = 0; }
        else if (Math.random() < .03) { b.life -= .15; }
      }
    }
    if (b.erode && b.resting) { b.et = (b.et || 0) + dt; if (b.et > .14) { b.et = 0; T.carve(b.x, b.y + 2, 3); b.y += 1; b.resting = false; } }
    if (b.x < -20 || b.x > VW + 20 || b.y > VH + 20) { b.dead = true; return; }
    // damage
    for (const tk of this.tanks) {
      const d = hyp(b.x - tk.x, b.y - (tk.y - 12));
      if (d < tk.r + b.size) {
        if (b.dps) this.awardDot(b.owner, tk, b.dps * dt, dt, b.cid);
        if (b.touch && b.cd <= 0 && tk !== b.owner) { this.award(b.owner, tk, b.touch, false, b.cid); b.cd = .5; if (b.dieOnTouch) b.dead = true; FX.spark(b.x, b.y, rnd(TAU), 80, .3, 2, '#fff'); }
      }
    }
  },

  /* ------------------------------------------------------------ drawing */
  draw(c) {
    const sh = FX.shake * (Cfg.shake / 100);
    c.save();
    const cm = this.cam, z = (cm ? cm.z : 1) * (1 + FX.zoom);
    if (z > 1.001) { const ax = VW / 2, ay = cm ? cm.ay : camAY(), cx = cm ? clamp(cm.x, ax / z, VW - (VW - ax) / z) : ax, cy = cm ? clamp(cm.y, ay / z, VH - (VH - ay) / z) : ay; c.translate(ax, ay); c.scale(z, z); c.translate(-cx, -cy); this.view = { z, cx, cy, ax, ay }; } else this.view = null;   // anchor on the gap between the top bar and the bottom panel
    if (sh > .1) c.translate(rnd(-sh, sh), rnd(-sh, sh));
    // sky and clouds are soft images: cheap filtering looks the same and is much faster while the camera zooms or shakes
    const q = c.imageSmoothingQuality; c.imageSmoothingQuality = 'low';
    c.drawImage(this.bg, 0, 0, VW, VH);
    c.globalAlpha = .5; for (const cl of this.clouds) c.drawImage(this.cloud, cl.x, cl.y, 240 * cl.s, 80 * cl.s); c.globalAlpha = 1;
    c.imageSmoothingQuality = q;
    this.drawAmbient(c);
    T.draw(c); this.drawSkyline(c); this.drawZones(c); this.drawProps(c, false); this.drawProps(c, true);
    for (const t of this.tanks) this.drawTank(c, t);
    if (this.overlay) this.overlay(c);
    for (const e of this.effects) if (e.draw && !e.dead) e.draw(c, this);
    this.drawBlobs(c);
    for (const p of this.projs) this.drawProj(c, p);
    FX.drawNorm(c); FX.drawAdd(c); FX.drawStreaks(c); FX.drawFloats(c);
    this.drawOffscreen(c);
    c.restore();
    if (FX.flash > 0.01) { c.globalAlpha = Math.min(.85, FX.flash); c.fillStyle = FX.flashC; c.fillRect(0, 0, VW, VH); c.globalAlpha = 1; }
  },
  drawAmbient(c) {
    const th = this.theme, k = th.amb; c.save();
    const aw = Math.abs(this.wind);
    if (aw > .4 && this.wl) {                                    // wind streaks: longer and brighter the stronger the wind
      c.lineCap = 'round'; c.lineWidth = 1.6; c.strokeStyle = '#fff'; const sg = Math.sign(this.wind);
      for (const s of this.wl) { c.globalAlpha = Math.min(.4, .08 + aw * .03) * (.6 + .4 * s.l); c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - sg * (10 + aw * 5.5) * s.l, s.y); c.stroke(); }
      c.globalAlpha = 1;
    }
    if (k === 'snow' || k === 'dust') { c.fillStyle = th.ambC; for (const a of this.amb) { c.globalAlpha = k === 'snow' ? .8 : .35; c.fillRect(a.x, a.y, a.s * (k === 'snow' ? 2.2 : 1.4), a.s * (k === 'snow' ? 2.2 : 1.4)); } }
    else {
      c.globalCompositeOperation = 'lighter'; c.fillStyle = th.ambC;
      for (const a of this.amb) { c.globalAlpha = k === 'embers' ? .6 : (.25 + .6 * Math.max(0, Math.sin(a.ph * 2))) * .8; c.beginPath(); c.arc(a.x, a.y, a.s * 1.6, 0, TAU); c.fill(); }
    }
    c.restore();
  },
  drawTank(c, t) {
    if (t.entombed) c.globalAlpha = .5;
    this.tankBody(c, t, false);
    c.globalAlpha = 1;
    if (t.inGlue) this.drawGoo(c, t);
    if (t.sink > .8 && !t.air) this.drawSandCover(c, t);
    if (t.shield > 0) this.drawShield(c, t);
    if ((t.hurt || 0) > .02) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(.7, t.hurt * .9); this.tankBody(c, t, true); c.restore(); }   // additive hit flash, only on the tank's own pixels
  },
  drawShield(c, t) {
    const f = Math.min(1, t.shield / 40), cx = t.x, cy = t.y - 13, R = 35 + Math.sin(this.time * 3) * 1, hit = t.shieldHit || 0;
    c.save(); c.translate(cx, cy);
    const g = c.createRadialGradient(0, 0, R * .55, 0, 0, R);
    g.addColorStop(0, 'rgba(122,216,255,0)'); g.addColorStop(1, `rgba(122,216,255,${.14 + .2 * f + hit * .4})`);
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
    c.lineWidth = 1.6 + hit * 2; c.strokeStyle = `rgba(190,240,255,${.35 + .4 * f + hit * .5})`;
    c.beginPath(); c.arc(0, 0, R, 0, TAU); c.stroke();
    const a0 = this.time * 1.6; c.lineWidth = 2.4; c.strokeStyle = `rgba(255,255,255,${.35 + hit})`;
    for (let k = 0; k < 2; k++) { c.beginPath(); c.arc(0, 0, R - 1, a0 + k * Math.PI, a0 + k * Math.PI + .7); c.stroke(); }
    c.restore();
  },
  tankBody(c, t, ghost) {
    const M = t.mdl || MODELS[0], P = t.paint || null, time = this.time, fin = !ghost && P && P.fin ? P.fin : null;
    const wob = Math.sin(time * 42) * (t.hurt || 0) * .08;
    const f = t.face || 1, sq = t.squash || 0, a = t.angle * DEG, tr = t.tr || 0;
    const base = (P && P.body) || t.color, dk = shade(base, .55), md = shade(base, .85), lt = shade(base, 1.3), ol = fin === 'neon' ? shade(P.c, .45) : shade(base, .3);
    c.save(); c.translate(t.x + Math.sin(time * 55) * (t.hurt || 0) * 2.2, t.y + (t.vo || 0));
    if (!ghost) { c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(0, 1, M.id === 'bulldog' ? 31 : 27, 4.5, 0, 0, TAU); c.fill(); }
    if (t.sink > .4 && !t.air) { c.beginPath(); c.rect(-90, -160, 180, 160); c.clip(); c.translate(0, t.sink); }
    c.rotate(t.tilt + wob); c.scale(1 + sq * .4, 1 - sq * .5); if (M.sc) c.scale(M.sc, M.sc); c.translate(-Math.cos(a) * t.recoil * 2.5, 0);
    c.lineJoin = 'round';
    // ---- running gear
    if (M.run === 'wheels') {
      for (const wx of [-16, 0, 16]) {
        const R = 7.2, sa = tr / R; c.fillStyle = '#12141c'; c.beginPath(); c.arc(wx, -7.2, R, 0, TAU); c.fill();
        c.strokeStyle = '#2b2f42'; c.lineWidth = 2; for (let k = 0; k < 10; k++) { const an = sa + k * TAU / 10; c.beginPath(); c.moveTo(wx + Math.cos(an) * R * .82, -7.2 + Math.sin(an) * R * .82); c.lineTo(wx + Math.cos(an) * R * 1.02, -7.2 + Math.sin(an) * R * 1.02); c.stroke(); }
        c.fillStyle = '#7c86ac'; c.beginPath(); c.arc(wx, -7.2, R * .58, 0, TAU); c.fill(); c.strokeStyle = '#0c0d14'; c.lineWidth = 1; c.stroke();
        c.strokeStyle = '#c4ccec'; c.lineWidth = 1.4; for (let k = 0; k < 3; k++) { const an = sa + k * Math.PI / 1.5; c.beginPath(); c.moveTo(wx, -7.2); c.lineTo(wx + Math.cos(an) * R * .55, -7.2 + Math.sin(an) * R * .55); c.stroke(); }
        c.fillStyle = '#2a2d3d'; c.beginPath(); c.arc(wx, -7.2, 1.6, 0, TAU); c.fill();
      }
    } else if (M.run === 'legs') {
      const lk = t.legK = (t.legK || 0) + ((t.walk > 0 && !t.air ? 1 : 0) - (t.legK || 0)) * .15; c.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const hx = -13 + i * 8.7, ph = tr * .1 + (i & 1 ? Math.PI : 0) + i * .35, fx = hx + Math.sin(ph) * 7 * lk, fy = -Math.max(0, Math.cos(ph)) * 5 * lk, sg = i < 2 ? -1 : 1;
        const mx = (hx + fx) / 2 + sg * 6, my = (-11 + fy) / 2 - 6;
        c.strokeStyle = '#10121b'; c.lineWidth = 5; c.beginPath(); c.moveTo(hx, -11); c.lineTo(mx, my); c.lineTo(fx, fy); c.stroke();
        c.strokeStyle = i & 1 ? '#5a6490' : '#7782ac'; c.lineWidth = 3; c.beginPath(); c.moveTo(hx, -11); c.lineTo(mx, my); c.lineTo(fx, fy); c.stroke();
        c.fillStyle = '#aab4e0'; c.beginPath(); c.arc(mx, my, 2.2, 0, TAU); c.fill();
        c.fillStyle = '#10121b'; c.beginPath(); c.ellipse(fx, fy, 3.8, 1.8, 0, 0, TAU); c.fill();
      }
    } else if (M.run === 'hover') {
      c.save(); c.globalCompositeOperation = 'lighter'; const hg0 = c.createRadialGradient(0, 1, 2, 0, 1, 34); hg0.addColorStop(0, 'rgba(130,225,255,.55)'); hg0.addColorStop(1, 'rgba(130,225,255,0)'); c.fillStyle = hg0; c.beginPath(); c.ellipse(0, 1, 34, 7, 0, 0, TAU); c.fill(); c.restore();
      c.fillStyle = '#171a26'; rrect(c, -27, -10, 54, 8, 4); c.fill(); for (let k = 0; k < 9; k++) { c.beginPath(); c.arc(-24 + k * 6, -3, 3.2, 0, Math.PI); c.fill(); }
      c.translate(0, -3.5 + Math.sin(time * 5 + t.x * .05) * 1);
    } else {
      const K = M.trk;
      c.save(); rrect(c, K[0], K[1], K[2], K[3], K[4]); c.fillStyle = '#14161f'; c.fill(); c.clip();
      c.fillStyle = '#2b2f42'; for (let x = K[0] - 5 + (((tr % 6) + 6) % 6); x < K[0] + K[2] + 3; x += 6) c.fillRect(x, K[1], 2.4, K[3]);
      c.restore();
      for (let i = 0; i < M.wn; i++) {
        const wx = M.wx0 + i * M.wdx, wr = (i === 0 || i === M.wn - 1) ? M.wr + .8 : M.wr, sa = tr / wr;
        c.fillStyle = '#4a5072'; c.beginPath(); c.arc(wx, M.wy, wr, 0, TAU); c.fill();
        c.strokeStyle = '#0c0d14'; c.lineWidth = 1; c.stroke();
        c.strokeStyle = '#9aa3c7'; c.beginPath(); c.moveTo(wx + Math.cos(sa) * wr * .8, M.wy + Math.sin(sa) * wr * .8); c.lineTo(wx - Math.cos(sa) * wr * .8, M.wy - Math.sin(sa) * wr * .8); c.stroke();
      }
    }
    // ---- hull
    c.save(); c.scale(f, 1);
    const hp = M._hp || (M._hp = polyPath(M.hull)), hy0 = M._ht || (M._ht = Math.min(...M.hull.map(q => q[1])));
    const hg = c.createLinearGradient(0, hy0, 0, -8); hg.addColorStop(0, lt); hg.addColorStop(.5, base); hg.addColorStop(1, dk);
    c.fillStyle = hg; c.fill(hp);
    if (fin) paintFinish(c, P, hp, 'hull', time);
    c.lineWidth = 1.6; c.strokeStyle = ol; c.stroke(hp);
    if (fin === 'neon') { glowStroke(c, hp, P.c, time); c.save(); c.shadowColor = P.c; c.shadowBlur = 6; c.strokeStyle = P.c; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-16, -12); c.lineTo(14, -12); c.stroke(); c.restore(); }
    switch (M.id) {
      case 'bulldog':
        c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-9, -22); c.lineTo(-9, -10); c.moveTo(6, -22); c.lineTo(8, -10); c.stroke();
        c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-17, -21, 30, 1.6);
        c.fillStyle = 'rgba(0,0,0,.35)'; for (const q of [[-22, -16], [-14, -19.5], [-3, -19.5], [12, -19.5], [22, -14]]) { c.beginPath(); c.arc(q[0], q[1], 1.1, 0, TAU); c.fill(); }
        c.fillStyle = shade(base, .62); rrect(c, -29, -13, 57, 5.5, 2); c.fill(); c.strokeStyle = ol; c.lineWidth = 1; c.stroke();
        c.fillStyle = '#2a2d3d'; c.fillRect(-31, -19, 5, 3); c.fillRect(-31, -15.5, 5, 2.2);
        c.fillStyle = '#fff3b0'; c.beginPath(); c.arc(26, -14.5, 1.8, 0, TAU); c.fill(); break;
      case 'gecko':
        c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(-10, -19, 16, 1.3); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(-16, -14.5, 8, 1.8);
        c.fillStyle = '#ff5a5a'; c.fillRect(-20, -16, 2, 3); c.fillStyle = '#fff3b0'; c.beginPath(); c.arc(19, -13.5, 1.8, 0, TAU); c.fill(); break;
      case 'strider':
        c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-11, -19.5, 20, 1.3);
        c.save(); c.shadowColor = '#7af0ff'; c.shadowBlur = 6; c.fillStyle = '#7af0ff'; rrect(c, 8, -17, 9, 2.4, 1.2); c.fill(); c.restore();
        c.fillStyle = '#2a2d3d'; c.fillRect(-19, -17, 4, 3); break;
      case 'howitzer':
        c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-7, -17); c.lineTo(-7, -9); c.stroke();
        c.fillStyle = 'rgba(255,255,255,.38)'; c.fillRect(-11, -16.5, 21, 1.4);
        c.fillStyle = '#6a5a3a'; rrect(c, -27, -21, 9, 8, 1.5); c.fill(); c.strokeStyle = '#2a2010'; c.lineWidth = 1; c.stroke(); c.beginPath(); c.moveTo(-22.5, -21); c.lineTo(-22.5, -13); c.stroke();
        IP.star(c, 2, -12.5, 3.2, 5, 'rgba(255,255,255,.85)'); c.fillStyle = '#fff3b0'; c.beginPath(); c.arc(21, -11, 1.6, 0, TAU); c.fill(); break;
      case 'hover':
        c.fillStyle = 'rgba(160,235,255,.6)'; c.beginPath(); c.moveTo(2, -20); c.lineTo(10, -20); c.lineTo(21, -14); c.lineTo(6, -14); c.closePath(); c.fill(); c.strokeStyle = 'rgba(10,20,40,.6)'; c.lineWidth = 1; c.stroke();
        c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.moveTo(4, -19); c.lineTo(7, -19); c.lineTo(12, -16); c.lineTo(8, -16); c.closePath(); c.fill();
        c.fillStyle = '#2b2f42'; c.fillRect(-27, -21, 7, 9); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1; for (let k = 0; k < 3; k++) { const yy = -20.5 + ((time * 40 + k * 3) % 8); c.beginPath(); c.moveTo(-26.5, yy); c.lineTo(-20.5, yy); c.stroke(); } break;
      default:
        c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-6, -18); c.lineTo(-6, -9); c.moveTo(8, -17.5); c.lineTo(10, -9.5); c.stroke();
        c.fillStyle = 'rgba(255,255,255,.38)'; c.fillRect(-12, -17, 22, 1.5);
        c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(-17, -13, 9, 2);
        c.fillStyle = '#2a2d3d'; c.fillRect(-24, -14, 4, 3);
        c.fillStyle = '#fff3b0'; c.beginPath(); c.arc(21, -11, 1.6, 0, TAU); c.fill();
    }
    c.restore();
    // ---- barrel
    const B = M.bar, th = B.w / 6;
    c.save(); c.translate(0, -M.pv); c.rotate(-a - t.tilt - wob);
    const len = B.len - t.recoil * 6, bk = B.brake || 6, bg = c.createLinearGradient(0, -3 * th, 0, 3 * th); bg.addColorStop(0, lt); bg.addColorStop(1, dk);
    c.fillStyle = '#10121b'; rrect(c, -2, -4.2 * th, len + 2, 8.4 * th, 3); c.fill();
    c.fillStyle = bg; rrect(c, -1, -3 * th, len, 6 * th, 2.5); c.fill();
    if (B.sleeve) { c.fillStyle = '#10121b'; rrect(c, -3, -5.4 * th, B.sleeve + 3, 10.8 * th, 3); c.fill(); c.fillStyle = md; rrect(c, -2, -4.4 * th, B.sleeve + 1, 8.8 * th, 2.5); c.fill(); }
    c.fillStyle = '#10121b'; rrect(c, len - 4, -4.8 * th, bk, 9.6 * th, 2); c.fill();
    c.fillStyle = md; c.fillRect(len - 3, -3.6 * th, bk - 2.6, 7.2 * th);
    c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(2, -2.4 * th, Math.max(2, len - 9), 1.2);
    c.restore();
    // ---- turret
    const U = M.tur, tp = M._tp || (M._tp = M.turPoly ? polyPath(M.turPoly) : (() => { const p = new Path2D(); p.moveTo(-U.w, U.base); p.bezierCurveTo(-U.w, U.top, U.w, U.top, U.w, U.base); p.closePath(); return p; })());
    const tg = c.createRadialGradient(-3, U.base - 7, 1, 0, -M.pv, 13); tg.addColorStop(0, lt); tg.addColorStop(.6, md); tg.addColorStop(1, dk);
    c.fillStyle = tg; c.fill(tp);
    if (fin) paintFinish(c, P, tp, 'tur', time);
    c.lineWidth = 1.6; c.strokeStyle = ol; c.stroke(tp);
    if (fin === 'neon') glowStroke(c, tp, P.c, time);
    switch (M.id) {
      case 'bulldog':
        c.fillStyle = '#10121b'; c.beginPath(); c.ellipse(-4 * f, -28, 4.2, 1.6, 0, 0, TAU); c.fill();
        c.fillStyle = 'rgba(0,0,0,.35)'; for (const x of [-9, 9]) { c.beginPath(); c.arc(x, -23, 1.1, 0, TAU); c.fill(); } break;
      case 'gecko':
        for (const [x, y] of [[3, -24.5], [8, -23.5]]) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x * f, y, 2.7, 0, TAU); c.fill(); c.strokeStyle = '#10121b'; c.lineWidth = 1; c.stroke(); c.fillStyle = '#10121b'; c.beginPath(); c.arc((x + 1) * f, y, 1.3, 0, TAU); c.fill(); }
        break;
      case 'strider': { const pu = .6 + .4 * Math.sin(time * 4); c.fillStyle = '#10121b'; c.beginPath(); c.arc(4 * f, -26, 3.6, 0, TAU); c.fill(); c.save(); c.shadowColor = '#ff4a5a'; c.shadowBlur = 8 * pu; c.fillStyle = '#ff4a5a'; c.beginPath(); c.arc(4 * f, -26, 2.2, 0, TAU); c.fill(); c.restore(); break; }
      case 'howitzer':
        c.fillStyle = '#10121b'; c.fillRect(-6 * f - 1.5, -33, 3, 3.5); c.strokeStyle = '#10121b'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-10 * f, -28); c.lineTo(-14 * f, -40); c.stroke();
        c.fillStyle = base; c.beginPath(); c.moveTo(-14 * f, -40); c.lineTo(-14 * f, -36); c.lineTo(-19 * f, -38); c.closePath(); c.fill(); break;
      case 'hover':
        c.save(); c.translate(-5 * f, -29); c.rotate(Math.sin(time * 2) * .5); c.fillStyle = '#d8e0ff'; c.beginPath(); c.ellipse(0, 0, 5, 1.8, 0, 0, TAU); c.fill(); c.strokeStyle = '#10121b'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 5); c.stroke(); c.restore(); break;
      default:
        c.fillStyle = '#10121b'; c.beginPath(); c.ellipse(-3 * f, -24, 3.6, 1.5, 0, 0, TAU); c.fill();
        c.strokeStyle = '#10121b'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-8 * f, -22); c.lineTo(-12 * f, -35); c.stroke();
        c.fillStyle = base; c.beginPath(); c.moveTo(-12 * f, -35); c.lineTo(-12 * f, -31); c.lineTo(-17 * f, -33); c.closePath(); c.fill();
    }
    c.fillStyle = '#10121b'; c.beginPath(); c.arc(0, -M.pv, 5.2, 0, TAU); c.fill();
    c.fillStyle = md; c.beginPath(); c.arc(0, -M.pv, 3.6, 0, TAU); c.fill();
    c.fillStyle = lt; c.beginPath(); c.arc(-1, -M.pv - 1, 1.4, 0, TAU); c.fill();
    c.restore();
    if (t.active && !ghost) {
      const by = t.y - 62 + Math.sin(this.time * 5) * 3;
      c.fillStyle = t.color; c.strokeStyle = 'rgba(8,8,24,.8)'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(t.x - 8, by - 8); c.lineTo(t.x + 8, by - 8); c.lineTo(t.x, by + 2); c.closePath(); c.stroke(); c.fill();
    }
  },
  drawProj(c, p) {
    if (p.draw) { p.draw(c, p, this); return; }
    if (p.trail && p.trl.length >= 4) {
      c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      const n = p.trl.length / 2;
      for (let i = 1; i < n; i++) {
        const k = i / n; c.globalAlpha = k * .75; c.strokeStyle = p.trail; c.lineWidth = Math.max(.8, p.size * (p.tsize || .9) * k);
        c.beginPath(); c.moveTo(p.trl[i * 2 - 2], p.trl[i * 2 - 1]); c.lineTo(p.trl[i * 2], p.trl[i * 2 + 1]); c.stroke();
      }
      c.restore();
    }
    const st = WSTY[p.wid]; if (st) { drawShot(c, p, st, this.time); return; }
    c.save(); c.globalCompositeOperation = 'lighter';
    const gl = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 4);
    gl.addColorStop(0, p.color); gl.addColorStop(1, 'rgba(255,200,100,0)');
    c.globalAlpha = .55; c.fillStyle = gl; c.beginPath(); c.arc(p.x, p.y, p.size * 4, 0, TAU); c.fill(); c.restore();
    c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.size, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(p.x - p.size * .25, p.y - p.size * .25, p.size * .38, 0, TAU); c.fill();
  },
  drawBlobs(c) {
    if (!this.blobs.length) return;
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const b of this.blobs) {
      const k = Math.min(1, b.life / Math.min(1, b.max));
      c.globalAlpha = .75 * k; c.fillStyle = b.color;
      c.beginPath(); c.arc(b.x, b.y, b.size * 1.5, 0, TAU); c.fill();
    }
    c.globalCompositeOperation = 'source-over';
    for (const b of this.blobs) {
      c.globalAlpha = Math.min(1, b.life * 2); c.fillStyle = b.core || b.color;
      c.beginPath(); c.arc(b.x, b.y, b.size * .75, 0, TAU); c.fill();
    }
    c.restore();
  },
  drawOffscreen(c) {
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `700 ${Math.round(14 * Math.max(1, .8 / Stage.s))}px "Barlow","Trebuchet MS",system-ui,sans-serif`;   // bigger when the window is small
    for (const p of this.projs) {
      if (p.y < -10 && p.x > 0 && p.x < VW) {
        const x = clamp(p.x, 14, VW - 14);
        c.globalAlpha = .9; c.fillStyle = p.color;
        c.beginPath(); c.moveTo(x, 6); c.lineTo(x - 8, 20); c.lineTo(x + 8, 20); c.closePath(); c.fill();
        c.fillStyle = '#fff'; c.fillText(Math.round(-p.y) + 'm', x, 36);
      }
    }
    c.globalAlpha = 1;
  }
};

function shade(col, k) {
  const m = /^#?([0-9a-f]{6})$/i.exec(col); if (!m) return col;
  const n = parseInt(m[1], 16);
  const r = clamp(((n >> 16) & 255) * k, 0, 255), g = clamp(((n >> 8) & 255) * k, 0, 255), b = clamp((n & 255) * k, 0, 255);
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
