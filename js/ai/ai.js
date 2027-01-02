'use strict';
// bot aiming, drafting, difficulty
/* =====================================================================
   AI — trajectory solver, weapon valuation, movement, mistakes by level
   ===================================================================== */
const AI_LEVELS = TUNE.aiLevels;

/* Adaptive difficulty: if the bot is getting crushed it steps up to 2 levels above the chosen one (never past the top level).
   Recomputed every bot turn, so the boost fades again as the bot catches up. */
const ADAPT = TUNE.adaptive;
function adaptBoost(ai, human, prev) {
  if (!ADAPT.enabled) return 0;
  const deficit = human.score - ai.score;
  if (deficit < ADAPT.reset) return 0;                       // gap closed to under 50: back to normal
  const raw = deficit >= ADAPT.step2 ? 2 : deficit >= ADAPT.step1 ? 1 : 0;
  return Math.max(raw, prev > 0 ? 1 : 0);                    // once boosted, stay at least +1 until the gap closes
}
function aiLevelIdx() { return clamp(Cfg.diff + (G.aiBoost || 0), 0, Math.min(AI_LEVELS.length - 1, Cfg.diff + ADAPT.max)); }

function simShot(x, y, vx, vy, wind, g, enemy, maxT = 7.5) {
  const dt = 1 / 70; let t = 0, px = x, py = y, n = 0, graze = false;
  while (t < maxT) {
    vy += GRAV * g * dt; vx += wind * WINDK * dt; px = x; py = y; x += vx * dt; y += vy * dt; t += dt; n++;
    for (const e of World.traps) { const w = e.wall; if (w && y >= w.top && (px - w.x) * (x - w.x) < 0) { x = 2 * w.x - x; vx = -vx; } }
    if (x < -60 || x > VW + 60 || y > VH + 20) return { x, y, out: true, graze };
    if (enemy && hyp(x - enemy.x, y - (enemy.y - 12)) < enemy.r + 3) return { x, y, hit: true, graze };
    if (y > 0 && T.solid(x, y)) return { x: px, y: py, terrain: true, graze };
    if (n > 8 && n % 3 === 0 && y > 0 && (T.solid(x, y + 6) || T.solid(x, y + 12))) graze = true;   // skimming the ground: one bump from a block
  }
  return { x, y, out: true, graze };
}
const MZ = { pv: 19, bl: 26, tilt: 0 };
function setMuzzle(t) { MZ.pv = pivOf(t); MZ.bl = barOf(t); MZ.tilt = (t && t.tilt) || 0; }
function muzzleAt(x, y, ang) { const px = x + Math.sin(MZ.tilt) * MZ.pv, py = y - Math.cos(MZ.tilt) * MZ.pv; return { x: px + Math.cos(ang * DEG) * MZ.bl, y: py - Math.sin(ang * DEG) * MZ.bl }; }

function solve(px, py, enemy, wind, g, spd = 1) {
  const tx = enemy.x, ty = enemy.y - 12;
  const evalAP = (ang, pw) => {
    const m = muzzleAt(px, py, ang), sp = pw * SPEED * spd;
    const r = simShot(m.x, m.y, Math.cos(ang * DEG) * sp, -Math.sin(ang * DEG) * sp, wind, g, enemy);
    const pen = (r.graze ? 5 : 0) + (ang < 35 ? (35 - ang) * .25 : 0) + Math.abs(ang - 55) * .02;   // tie-breakers: avoid grazing the ground / very flat shots, favour a natural arc
    return (r.hit ? 0 : (r.out && r.y > VH ? hyp(r.x - tx, VH - ty) * 1.2 + 40 : hyp(r.x - tx, r.y - ty) + (r.out ? 120 : 0) + (r.terrain ? 6 : 0))) + pen;
  };
  let best = { miss: 1e9, angle: 60, power: 60 };
  const side = tx > px ? 1 : -1;
  for (let a = 8; a <= 172; a += 3) {
    if (side > 0 && a > 125) continue; if (side < 0 && a < 55) continue;
    for (let p = 14; p <= 100; p += 3) { const m = evalAP(a, p); if (m < best.miss) best = { miss: m, angle: a, power: p }; }
  }
  const c = { ...best };
  for (let a = c.angle - 3; a <= c.angle + 3; a += .5) for (let p = c.power - 4; p <= c.power + 4; p += .5) {
    if (a < 1 || a > 179 || p < 8 || p > 100) continue; const m = evalAP(a, p); if (m < best.miss) best = { miss: m, angle: a, power: p };
  }
  return best;
}
function clearLine(x0, y0, x1, y1, budget) {
  const d = hyp(x1 - x0, y1 - y0), n = Math.ceil(d / 4); let solid = 0;
  for (let i = 1; i < n; i++) if (T.solid(lerp(x0, x1, i / n), lerp(y0, y1, i / n))) solid += 4;
  return solid <= budget;
}

/** Weighted-random drafting: strong weapons are favoured but never guaranteed, each side gets its own
 *  random "taste" for weapon families, and repeating a family gets steadily less likely. */
const Draft = {
  tastes: [null, null],
  reset() { this.tastes = [this.mkTaste(), this.mkTaste()]; },
  mkTaste() { const t = {}; for (const w of WEAPONS) if (!(w.cat in t)) t[w.cat] = rnd(-12, 16); return t; },
  pick(pool, mine, side = 0, temp = 14) {
    if (!this.tastes[side]) this.tastes[side] = this.mkTaste();
    const taste = this.tastes[side], cnt = {};
    for (const id of mine) cnt[WMAP[id].cat] = (cnt[WMAP[id].cat] || 0) + 1;
    const sc = pool.map(id => {
      const wp = WMAP[id], mode = wp.ai.mode;
      let s = wp.ai.val * .55 + taste[wp.cat] - (cnt[wp.cat] || 0) * 15;
      if (wp.ai.eval) s += 4;                                // utility picks are low "damage" but should still show up
      return s;
    });
    const mx = Math.max(...sc), w = sc.map(s => Math.exp((s - mx) / temp));
    let r = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) return pool[i]; }
    return pool[pool.length - 1];
  }
};

/** where would a Rocket Hop from `me` with this angle/power land? (searches for the best landing near the enemy) */
function solveHop(me, en) {
  const J = WP.jets; let best = { miss: 1e9, angle: 60, power: 50 }; const dir = en.x > me.x ? 1 : -1, dt = 1 / 60;
  for (let a = 20; a <= 160; a += 4) {
    if (dir > 0 && a > 110) continue; if (dir < 0 && a < 70) continue;
    for (let p = 20; p <= 100; p += 4) {
      const sp = p * J.launchSpeed, an = a * DEG; let x = me.x, y = me.y - 3, vx = Math.cos(an) * sp, vy = -Math.sin(an) * sp - J.launchLift, landed = false;
      for (let i = 0; i < 300; i++) {
        vy += GRAV * TUNE.physics.tankGravity * dt; x += vx * dt; y += vy * dt; if (x < 18 || x > VW - 18) { x = clamp(x, 18, VW - 18); vx = 0; }
        if (vy > 0 && (T.solid(x, y + 1) || T.solid(x - 8, y + 1) || T.solid(x + 8, y + 1))) { landed = true; break; }
        if (y > VH) break;
      }
      if (!landed) continue;
      const miss = hyp(x - en.x, y - en.y); if (miss < best.miss) best = { miss, angle: a, power: p, x, y };
    }
  }
  return best;
}
/** value of the utility / terrain-shaping weapons, from the situation (they have no simple "miss distance") */
const EVALS = {
  wall(me, en, c) {
    const dir = side(me, en), tx = clamp(me.x + dir * 75, 30, VW - 30), ty = T.surfaceY(tx, 0) - 6;
    const s = solve(me.x, me.y, { x: tx, y: ty + 12, r: 5 }, c.wind * c.wp.flight.w, c.wp.flight.g, c.wp.flight.s);
    const threat = clearLine(en.x, en.y - 19, me.x, me.y - 12, 30) ? 1 : .3, behind = clamp((en.score - me.score) / 60, 0, 1);
    return { ev: c.wp.ai.val * threat * (.45 + .55 * behind) * clamp(1 - hyp(s.miss, c.noise) / 70, 0, 1), angle: s.angle, power: s.power };
  },
  riser(me, en, c) { const high = me.y < en.y - 45; return { ev: high ? 2 : c.wp.ai.val * (.7 + clamp((me.y - en.y) / 120, 0, .5)) }; },
  shield(me, en, c) {
    if (me.shield > 0 || !en.weapons.length) return { ev: 0 };
    const behind = clamp((en.score - me.score) / 70, 0, 1), left = clamp(en.weapons.length / 6, .3, 1);
    return { ev: c.wp.ai.val * (.35 + .65 * behind) * left };
  },
  remover(me, en, c) {
    const dir = side(me, en); let lowY = 0; for (let x = clamp(en.x - 200, 0, VW - 1); x <= clamp(en.x + 200, 0, VW - 1); x += 10) lowY = Math.max(lowY, T.surfaceY(x, 0));
    const drop = Math.min(lowY, VH - 1) - en.y; if (drop < 50) return { ev: 2 };
    const tx = clamp(en.x - dir * 34, 30, VW - 30), ty = T.surfaceY(tx, 0), s = solve(me.x, me.y, { x: tx, y: ty + 12, r: 5 }, c.wind * c.wp.flight.w, c.wp.flight.g, c.wp.flight.s);
    return { ev: c.wp.ai.val * clamp(drop / 110, .3, 1) * clamp(1 - hyp(s.miss, c.noise) / 60, 0, 1), angle: s.angle, power: s.power };
  },
  hop(me, en, c) { const h = solveHop(me, en); return { ev: c.wp.ai.val * clamp(1 - hyp(h.miss, c.noise * .6) / 80, 0, 1), angle: h.angle, power: h.power }; }
};

/** weapons the bot trusts to deliver a solid direct hit (no terrain tools, traps, gambles or self-buffs) */
const LOCK_BAN = ['dirtball', 'mud', 'tunneler', 'piston', 'cratering', 'mountain', 'remover', 'digger', 'quicksand', 'glue', 'bpaint', 'wild', 'well', 'twister', 'wreck', 'crawler',
  /* bundle weapons the bot cannot rely on for a sure hit (spreading, delayed, terrain-shaping or two-stage shots); only Loan Shot stays lock-on safe */
  'firewall', 'fuelspill', 'volcano', 'balllightning', 'thunderhead', 'sticky', 'bunkerbuster', 'faultline', 'echo', 'swap', 'triplebeam',
  'molten', 'ironrain', 'steelstorm', 'tether', 'sinkhole', 'sunspot', 'plasmaarc', 'supernova', 'mirrorwall', 'toxicbloom', 'corrosionmine',
  'windanchor', 'cloakshell', 'decoybeacon', 'phaseshift', 'bountymark', 'overcharge', 'thornguard', 'siphon', 'glidebomb', 'skyhook'];
function lockOk(wp) { return !wp.self && !wp.ai.eval && wp.pts >= 20 && !LOCK_BAN.includes(wp.id); }
/** solid hits the bot owes this match (scaled down for short matches) */
function aiHitsOwed(me) {
  const K = TUNE.ai, base = AI_LEVELS[clamp(Cfg.diff, 0, AI_LEVELS.length - 1)].minHits || 0;
  return Math.max(0, Math.min(base, Math.max(1, Math.round(Cfg.vol * K.minHitShare))) - (me.stats.solid || 0));
}
/** should this turn be a guaranteed lock-on shot? random timing, forced when running out of chances */
function aiLockOn(me) {
  const need = aiHitsOwed(me); if (need <= 0) return false;
  const left = me.weapons.filter(id => lockOk(WMAP[id])).length;
  if (left <= 0) return false;
  if (left <= need) return true;
  return Math.random() < need / left;
}
/** the bot's effective skill this turn: boosted by adaptive difficulty, sharpened by its own misses, razor-sharp on a lock-on */
function aiEffLevel(lock) {
  const base = AI_LEVELS[aiLevelIdx()], K = TUNE.ai, learn = Math.max(K.learnFloor, 1 - K.learnStep * (G.aiMiss || 0));
  if (!lock) return Object.assign({}, base, { sdA: base.sdA * learn, sdP: base.sdP * learn, windErr: base.windErr * learn });
  return Object.assign({}, base, { sdA: Math.min(base.sdA * K.lockNoise, K.lockMaxDeg), sdP: Math.min(base.sdP * K.lockNoise, K.lockMaxPow), windErr: 0, moveP: 1, top: 1 });
}

const AI = {
  level(i) { return AI_LEVELS[clamp(i, 0, AI_LEVELS.length - 1)]; },

  /** pick weapons during the draft (always keeps a core of reliable damage weapons) */
  draft(me, pool, mine) {
    if (mine.filter(id => lockOk(WMAP[id])).length < 4) { const rel = pool.filter(id => lockOk(WMAP[id])); if (rel.length) pool = rel; }
    return Draft.pick(pool, mine, me && me.id ? 1 : 0, 13);
  },

  /** decide whether to drive before aiming: returns { dir, dist } in px of fuel, or null to stay put */
  planMoves(me, lvl) {
    const EDGE_SAFE = 130;
    const enemy = World.enemyOf(me); setMuzzle(me);
    const mark = World.traps.find(e => e.pay && e.owner !== me && Math.abs(me.x - e.x) <= WP.bountymark.markHalfWidth);   // standing on a Bounty Mark: drive off it if the fuel allows
    if (mark) { const out = me.x >= mark.x ? 1 : -1, need = WP.bountymark.markHalfWidth + 6 - Math.abs(me.x - mark.x); if (me.fuel >= need && me.x + out * need > 20 && me.x + out * need < VW - 20) return { dir: out, dist: need, x0: me.x }; }
    const nearEdge = Math.min(me.x, VW - me.x) < EDGE_SAFE;                                              // already crowding the edge: always try to get back in
    const FAR = TUNE.ai.farDist, far = Math.abs(enemy.x - me.x) > FAR, toward = Math.sign(enemy.x - me.x);   // very far from the enemy: always close in
    if (me.fuel <= 1 || (!far && !nearEdge && Math.random() > lvl.moveP)) return null;
    const wind = World.wind * (1 + gauss() * lvl.windErr), stepPx = TUNE.movement.aiStepPx;
    const maxK = Math.floor(Math.min(me.fuel, stepPx * 9) / stepPx);
    let bestScore = -1e9, bestK = 0;
    // when far, only drives toward the enemy count (or staying put if none of them is safe)
    for (let k = -maxK; k <= maxK; k++) {
      let x = me.x, y = me.y, ok = true; const dir = Math.sign(k);
      if (far && k !== 0 && dir !== toward) continue;
      for (let i = 0; i < Math.abs(k) * stepPx && ok; i++) { const s = walkStep(x, y, dir, me.climb); if (!s) { ok = false; break; } x = s.x; y = s.y; }
      if (!ok && k !== 0) continue;
      const edgeD = Math.min(x, VW - x); if (k !== 0 && edgeD < 55) continue;                              // never drive to the very edge
      y = dropToGround(x, y);
      const s = solve(x, y, enemy, wind, 1);
      const hg = enemy.y - y > TUNE.score.highGroundHeight ? 8 : 0;                                          // high ground scores +20%
      const trap = World.zones.some(z => z.life > 0 && Math.abs(x - z.cx) < z.r) ? 25 : 0;                    // stay out of quicksand and glue
      const edgePen = edgeD < EDGE_SAFE ? (EDGE_SAFE - edgeD) * 1.1 : 0;                                    // stay clear of the map edge
      if (far && k !== 0 && trap) continue;
      const farPen = Math.max(0, Math.abs(enemy.x - x) - FAR);                                              // bots hate being far away
      const score = (far && k === 0 ? -1e6 : 0) - farPen + 100 - s.miss - Math.abs(k) * stepPx / 16 * 2.5 + hg - trap - edgePen + rnd(0, 4);
      if (score > bestScore) { bestScore = score; bestK = k; }
    }
    return bestK ? { dir: Math.sign(bestK), dist: Math.abs(bestK) * stepPx, x0: me.x } : null;
  },

  /** choose weapon + aim for the current position */
  aim(me, lvl, lock) {
    let enemy = World.enemyOf(me); setMuzzle(me);   // a cloaked tank or a decoy beacon swaps the target the bot aims at
    const _target = bundleAimTarget(me, enemy); if (_target) enemy = _target;
    const wind = World.wind * (1 + gauss() * lvl.windErr);
    const base = solve(me.x, me.y, enemy, wind, 1);
    const cache = { '1|1|1': base };   // one solution per distinct flight (gravity|wind|speed) among the weapons in hand
    const flightSolve = wp => { const f = wp.flight, k = f.g + '|' + f.w + '|' + f.s; return cache[k] || (cache[k] = solve(me.x, me.y, enemy, wind * f.w, f.g, f.s)); };
    const dist = hyp(enemy.x - me.x, enemy.y - me.y);
    const noise = dist * (.0175 * lvl.sdA + .012 * lvl.sdP);
    // direct line for energy weapons
    const m = muzzleAt(me.x, me.y, 0), tx = enemy.x, ty = enemy.y - 12;
    const rawAng = Math.atan2(-(ty - (me.y - 19)), tx - me.x) / DEG, canDirect = true, dAng = rawAng;   // barrels now rotate a full 360°
    const mz = muzzleAt(me.x, me.y, dAng);
    const los = canDirect && clearLine(mz.x, mz.y, tx, ty, 0), rail = canDirect && clearLine(mz.x, mz.y, tx, ty, 250);
    const cand = [];
    const okIds = lock ? me.weapons.filter(id => lockOk(WMAP[id])) : [], useLock = lock && okIds.length > 0;
    for (const id of (useLock ? okIds : me.weapons)) {
      const wp = WMAP[firingId(me, id)], mode = wp.ai.mode || 'arc'; let ev = 0, angle = base.angle, power = base.power;
      if (wp.ai.eval) { const r = EVALS[wp.ai.eval](me, enemy, { base, wind, noise, wp }); ev = r.ev; angle = r.angle !== undefined ? r.angle : base.angle; power = r.power !== undefined ? r.power : base.power; }
      else if (mode === 'laser') { ev = los ? wp.ai.val * clamp(1 - noise * .55 / (enemy.r + 6), 0, 1) : 0; angle = dAng; }
      else if (mode === 'rail') { ev = rail ? wp.ai.val * clamp(1 - noise * .55 / (enemy.r + 6), 0, 1) : 0; angle = dAng; }
      else {
        const s = flightSolve(wp); angle = s.angle; power = s.power;
        const eff = hyp(s.miss, noise); ev = wp.ai.val * clamp(1 - eff / wp.ai.aoe, 0, 1);
      }
      ev *= tacticMult(firingId(me, id), me, enemy, me.weapons.length) * (1 + rnd(-.1, .1));   // the bot knows when a weapon's tactic bonus is on
      cand.push({ id, ev, angle, power });
    }
    cand.sort((a, b) => b.ev - a.ev);
    const k = Math.min(cand.length, lvl.top);
    const c = cand[Math.floor(Math.pow(Math.random(), 2.2) * k)];
    const isDirect = (WMAP[firingId(me, c.id)].ai.mode === 'laser' || WMAP[firingId(me, c.id)].ai.mode === 'rail');
    if (useLock) {
      // guaranteed shot: rehearse the noisy aim against the real physics and only commit to one that lands on target.
      // If the best weapon has no clear shot from here, fall back to the next best ones.
      let best = null;
      for (const q of cand.slice(0, 4)) {
        const wpc = WMAP[firingId(me, q.id)], md = wpc.ai.mode;
        if (md === 'laser' || md === 'rail' || wpc.ai.eval) { if (!best && q === cand[0]) best = { d: 0, plan: { id: q.id, angle: (md === 'laser' || md === 'rail') ? wrapAng(q.angle + gauss() * lvl.sdA * .45) : clamp(q.angle + gauss() * lvl.sdA * .45, 1, 179), power: q.power, ev: q.ev, lock: true } }; if (q.ev > 1) break; continue; }
        const gW = wpc.flight.g, wW = wpc.flight.w, sW = wpc.flight.s; let bestD = 1e9, bA = q.angle, bP = q.power;
        for (let n = 0; n < 14; n++) {
          const an = clamp(q.angle + gauss() * lvl.sdA, 1, 179), pw = clamp(q.power + gauss() * lvl.sdP, 8, 100), mp = muzzleAt(me.x, me.y, an), sp = pw * SPEED * sW;
          const r = simShot(mp.x, mp.y, Math.cos(an * DEG) * sp, -Math.sin(an * DEG) * sp, World.wind * wW, gW, enemy);
          const d = r.hit ? 0 : hyp(r.x - tx, r.y - ty);
          if (d < bestD) { bestD = d; bA = an; bP = pw; }
          if (d <= wpc.ai.aoe * .4) break;
        }
        const score = bestD / wpc.ai.aoe;                       // lower = more certain to connect
        if (!best || score < best.d) best = { d: score, plan: { id: q.id, angle: bA, power: bP, ev: q.ev, lock: true } };
        if (score <= .4) break;
      }
      if (best) return best.plan;
    }
    return {
      id: c.id,
      angle: isDirect ? wrapAng(c.angle + gauss() * lvl.sdA * .45) : clamp(c.angle + gauss() * lvl.sdA * (isDirect ? .45 : 1), 1, 179),
      power: clamp(c.power + gauss() * lvl.sdP * (isDirect ? 0 : 1), 8, 100),
      ev: c.ev
    };
  }
};
function side(a, b) { return b.x > a.x ? 1 : -1; }
