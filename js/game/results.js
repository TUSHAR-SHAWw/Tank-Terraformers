'use strict';
// victory/defeat effects and results
const EndFx = { t: 0, kind: null, conf: [], rain: [], label: '', sub: '' };
function startEndFx(kind, sub) {
  EndFx.t = 0; EndFx.kind = kind; EndFx.sub = sub || ''; EndFx.conf = []; EndFx.rain = []; EndFx.spk = []; EndFx.rings = [];
  EndFx.label = kind === 'win' ? 'VICTORY!' : kind === 'lose' ? 'DEFEAT' : 'DRAW';
  const COL = ['#ffd27a', '#ff6aa8', '#7ad8ff', '#7affb0', '#ffffff', '#b08aff', '#ffb02a'];
  if (kind === 'win') {
    for (let i = 0; i < 260; i++) EndFx.conf.push({ x: rnd(VW), y: rnd(-VH, 0), vx: rnd(-40, 40), vy: rnd(110, 260), w: rnd(6, 12), h: rnd(4, 8), rot: rnd(TAU), vr: rnd(-8, 8), c: pick(COL), ph: rnd(TAU), shape: Math.random() < .18 ? 'star' : Math.random() < .25 ? 'dot' : 'rect' });
    // confetti cannons from both bottom corners
    for (let i = 0; i < 170; i++) { const left = i % 2 === 0, a = (left ? -1 : -1) * rnd(.9, 1.25) + (left ? 0 : Math.PI + 0) * 0, ang = left ? -rnd(.75, 1.35) : -Math.PI + rnd(.75, 1.35), sp = rnd(520, 1100);
      EndFx.conf.push({ x: left ? 0 : VW, y: VH + 10, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, g: 520, w: rnd(6, 12), h: rnd(4, 8), rot: rnd(TAU), vr: rnd(-12, 12), c: pick(COL), ph: rnd(TAU), shape: Math.random() < .2 ? 'star' : 'rect', delay: Math.random() * .25 }); }
    for (let i = 0; i < 70; i++) EndFx.spk.push({ x: rnd(VW), y: rnd(VH * .75), s: rnd(5, 13), ph: rnd(TAU), sp: rnd(2, 5) });
    EndFx.rings = [0, .22, .44, .7];
  }
  if (kind === 'lose') for (let i = 0; i < 140; i++) EndFx.rain.push({ x: rnd(VW + 100), y: rnd(VH), v: rnd(500, 800), l: rnd(10, 24) });
}
function stopEndFx() { EndFx.kind = null; }
function updateEndFx(dt) {
  if (!EndFx.kind) return; EndFx.t += dt;
  let dead = false;
  for (const p of EndFx.conf) {
    if (p.delay > 0) { p.delay -= dt; continue; }
    if (p.g) { p.vy += p.g * dt; p.vx *= Math.max(0, 1 - 1.3 * dt); p.vy *= Math.max(0, 1 - .35 * dt); if (p.vy > 240) p.vy = 240; p.x += (p.vx + Math.sin(EndFx.t * 3 + p.ph) * 20) * dt; p.y += p.vy * dt; p.rot += p.vr * dt; if (p.y > VH + 30 && p.vy > 0) { p.dead = true; dead = true; } continue; }
    p.x += (p.vx + Math.sin(EndFx.t * 2 + p.ph) * 30) * dt; p.y += p.vy * dt; p.rot += p.vr * dt; if (p.y > VH + 20) { p.y = -20; p.x = rnd(VW); }
  }
  if (dead) EndFx.conf = EndFx.conf.filter(p => !p.dead);
  for (const r of EndFx.rain) { r.y += r.v * dt; r.x -= 90 * dt; if (r.y > VH + 20) { r.y = -20; r.x = rnd(VW + 100); } }
}
function drawEndFx(c) {
  const k = EndFx.kind; if (!k || G.st !== 'over') return;
  const t = EndFx.t, fadeIn = Math.min(1, t * 2);
  c.save();
  if (k === 'lose') {
    c.globalAlpha = Math.min(.5, t * .6); c.fillStyle = '#10040a'; c.fillRect(0, 0, VW, VH);
    const vg = c.createRadialGradient(VW / 2, VH / 2, 200, VW / 2, VH / 2, 760); vg.addColorStop(0, 'rgba(120,0,20,0)'); vg.addColorStop(1, 'rgba(120,0,20,.65)');
    c.globalAlpha = fadeIn; c.fillStyle = vg; c.fillRect(0, 0, VW, VH);
    c.globalAlpha = .35 * fadeIn; c.strokeStyle = '#9ab0d0'; c.lineWidth = 1.3; c.beginPath();
    for (const r of EndFx.rain) { c.moveTo(r.x, r.y); c.lineTo(r.x + r.l * .18, r.y - r.l); } c.stroke();
  } else if (k === 'win') {
    const W = G.fwTank, wx = W ? W.x : VW / 2, wy = W ? W.y - 16 : VH / 2;
    // golden vignette
    c.globalAlpha = fadeIn * .9; const vg = c.createRadialGradient(VW / 2, VH / 2, 260, VW / 2, VH / 2, 820); vg.addColorStop(0, 'rgba(255,190,60,0)'); vg.addColorStop(1, 'rgba(255,150,30,.42)'); c.fillStyle = vg; c.fillRect(0, 0, VW, VH);
    // two counter-rotating light-ray fans behind the headline
    c.globalCompositeOperation = 'lighter';
    for (const [dir, n, w, al, rad] of [[1, 14, .12, .16, 1100], [-1, 10, .08, .10, 1100]]) {
      c.save(); c.translate(VW / 2, 250); c.rotate(t * .3 * dir);
      for (let i = 0; i < n; i++) { const a = i * TAU / n; c.fillStyle = 'rgba(255,220,120,' + (al * fadeIn) + ')'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, rad, a, a + w); c.closePath(); c.fill(); }
      c.restore();
    }
    // halo glow around the winning tank
    const pr = 70 + Math.sin(t * 5) * 8, hg = c.createRadialGradient(wx, wy, 4, wx, wy, pr); hg.addColorStop(0, 'rgba(255,240,170,' + (.55 * fadeIn) + ')'); hg.addColorStop(1, 'rgba(255,190,60,0)'); c.fillStyle = hg; c.beginPath(); c.arc(wx, wy, pr, 0, TAU); c.fill();
    // shockwave rings
    c.lineWidth = 6; for (const d0 of EndFx.rings) { const q = (t - d0) / 1.1; if (q < 0 || q > 1) continue; c.globalAlpha = (1 - q) * .8; c.strokeStyle = '#ffe28a'; c.beginPath(); c.arc(wx, wy, 30 + q * 520, 0, TAU); c.stroke(); }
    // opening flash
    if (t < .45) { c.globalAlpha = (1 - t / .45) * .75; c.fillStyle = '#fff6d0'; c.fillRect(0, 0, VW, VH); }
    // twinkling sparkle stars
    c.globalAlpha = 1; c.fillStyle = '#fff2b0';
    for (const p of EndFx.spk) { const tw = Math.max(0, Math.sin(t * p.sp + p.ph)); if (tw < .05) continue; const r = p.s * tw * fadeIn; c.globalAlpha = tw * .9; c.beginPath(); c.moveTo(p.x, p.y - r); c.quadraticCurveTo(p.x, p.y, p.x + r, p.y); c.quadraticCurveTo(p.x, p.y, p.x, p.y + r); c.quadraticCurveTo(p.x, p.y, p.x - r, p.y); c.quadraticCurveTo(p.x, p.y, p.x, p.y - r); c.fill(); }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    c.setTransform(Stage.kx, 0, 0, Stage.ky, 0, 0);
    for (const p of EndFx.conf) {
      if (p.delay > 0) continue; c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.scale(1, Math.cos(p.rot * 1.7)); c.fillStyle = p.c;
      if (p.shape === 'star') { c.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? p.w * .22 : p.w * .62, an = i * Math.PI / 5; c.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } c.closePath(); c.fill(); }
      else if (p.shape === 'dot') { c.beginPath(); c.arc(0, 0, p.h * .55, 0, TAU); c.fill(); }
      else c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      c.restore();
    }
  }
  // big headline
  const out = t < 2.7 ? 1 : Math.max(0, 1 - (t - 2.7) / .5);
  if (out > 0) {
    const e = Math.min(1, t / .7), back = 1 + 2.70158 * Math.pow(e - 1, 3) + 1.70158 * Math.pow(e - 1, 2);
    let sc = (e < 1 ? back : 1 + .03 * Math.sin(t * 4)), y = 250, x = VW / 2;
    if (k === 'lose') { y = 250 - Math.pow(1 - Math.min(1, t / .8), 2) * 320; sc = 1; if (t < 1.2 && t > .8) { x += rnd(-6, 6); y += rnd(-4, 4); } }
    c.setTransform(Stage.kx, 0, 0, Stage.ky, 0, 0); c.globalAlpha = out * Math.min(1, t * 4);
    c.translate(x, y); c.scale(sc, sc); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.font = '900 150px "Barlow","Trebuchet MS","Segoe UI",system-ui,sans-serif';
    const g = c.createLinearGradient(0, -70, 0, 70);
    if (k === 'win') { g.addColorStop(0, '#fff6c8'); g.addColorStop(.5, '#ffd24a'); g.addColorStop(1, '#ff8a2a'); }
    else if (k === 'lose') { g.addColorStop(0, '#ffb0b8'); g.addColorStop(.5, '#ff4a5a'); g.addColorStop(1, '#7a0a1a'); }
    else { g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#8a92b8'); }
    c.shadowColor = k === 'win' ? 'rgba(255,200,60,.8)' : k === 'lose' ? 'rgba(255,40,60,.7)' : 'rgba(180,190,255,.6)'; c.shadowBlur = 40;
    c.lineWidth = 14; c.strokeStyle = 'rgba(12,8,30,.9)'; c.strokeText(EndFx.label, 0, 0);
    c.shadowBlur = 0; c.fillStyle = g; c.fillText(EndFx.label, 0, 0);
    if (k === 'win') {
      const sx = -520 + ((t * 420) % 1500), sg = c.createLinearGradient(sx - 90, -60, sx + 90, 60); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,255,255,.95)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = sg; c.fillText(EndFx.label, 0, 0);
      // crown above the headline
      const cy = -128 - Math.max(0, 1 - t * 2.2) * 120; c.save(); c.translate(0, cy); c.rotate(Math.sin(t * 2) * .03); c.lineWidth = 8; c.strokeStyle = 'rgba(12,8,30,.9)';
      c.beginPath(); c.moveTo(-70, 40); c.lineTo(-84, -26); c.lineTo(-38, 8); c.lineTo(0, -44); c.lineTo(38, 8); c.lineTo(84, -26); c.lineTo(70, 40); c.closePath(); c.stroke();
      const cg = c.createLinearGradient(0, -44, 0, 40); cg.addColorStop(0, '#fff6c8'); cg.addColorStop(.5, '#ffd24a'); cg.addColorStop(1, '#e88a1a'); c.fillStyle = cg; c.fill();
      c.fillStyle = '#ff5a7a'; c.beginPath(); c.arc(0, 18, 8, 0, TAU); c.fill(); c.fillStyle = '#7ad8ff'; c.beginPath(); c.arc(-38, 22, 5.5, 0, TAU); c.arc(38, 22, 5.5, 0, TAU); c.fill(); c.restore();
    }
    if (EndFx.sub) { c.font = '800 30px "Barlow","Trebuchet MS","Segoe UI",system-ui,sans-serif'; c.lineWidth = 6; c.strokeStyle = 'rgba(12,8,30,.85)'; c.strokeText(EndFx.sub, 0, 100); c.fillStyle = '#fff'; c.fillText(EndFx.sub, 0, 100); }
  }
  c.restore();
}
function finish() {
  G.st = 'over'; G.over = true; G.tanks.forEach(t => t.active = false); $('#hud').classList.add('off');
  const [a, b] = G.tanks, sa = Math.round(a.score), sb = Math.round(b.score), win = sa === sb ? null : sa > sb ? a : b;
  const pvp = G.pvp, youWin = pvp ? win !== null : win === a;     // 2-player: any decisive result is a victory for someone
  showStratTip('#rTip');
  $('#rTitle').textContent = win === null ? 'DRAW' : youWin ? 'VICTORY' : 'DEFEAT';
  $('#rTitle').style.color = youWin ? '' : win ? win.color : '#fff';
  { const card = $('#result .card'), aAcc = a.stats.shots ? a.stats.hits / a.stats.shots : 0, n = youWin ? 1 + (sa - sb >= 60 ? 1 : 0) + (aAcc >= .5 ? 1 : 0) : 0;
    card.classList.remove('vic'); void card.offsetWidth; if (youWin) card.classList.add('vic');
    $('#rStars').innerHTML = youWin && !pvp ? [0, 1, 2].map(i => `<i class="${i < n ? '' : 'off'}" style="animation-delay:${3.4 + i * .28}s">★</i>`).join('') : ''; }
  $('#rSub').textContent = win === null ? 'Dead level after every volley.' : pvp ? `${win.name} outscored ${(win === a ? b : a).name} by ${Math.abs(sa - sb)}.` : youWin ? `You outscored ${b.name} by ${sa - sb}.` : `${b.name} wins by ${sb - sa}.`;
  const side = (t, w) => `<div class="${w ? 'w' : ''}" style="color:${t.color}"><div class="n">${t.name}</div><div class="v">${Math.round(t.score)}</div></div>`;
  $('#rA').outerHTML = `<div id="rA">${side(a, win === a)}</div>`; $('#rB').outerHTML = `<div id="rB">${side(b, win === b)}</div>`;
  const acc = t => t.stats.shots ? Math.round(t.stats.hits / t.stats.shots * 100) + '%' : '-';
  $('#rTable').innerHTML = `<tr><td>${a.stats.hits} / ${a.stats.shots}</td><td>Hits</td><td>${b.stats.hits} / ${b.stats.shots}</td></tr>
    <tr><td>${acc(a)}</td><td>Accuracy</td><td>${acc(b)}</td></tr><tr><td>${Math.round(a.stats.best)}</td><td>Best volley</td><td>${Math.round(b.stats.best)}</td></tr>`;
  const R = TUNE.rewards, mult = R.base + Cfg.diff * R.perLevel, ptsC = Math.max(0, sa) / R.pointsDivisor, bonus = win === null ? R.drawBonus : youWin ? R.winBonus : R.loseBonus, earned = Math.round((ptsC + bonus) * mult);
  if (!pvp) { Save.coins += earned; Save.earned += earned; Save.matches++; if (youWin) Save.wins++; restock(); persist(); }   // friendly 2-player matches give no coins or rank
  $('#rCoins').innerHTML = `<div style="font-size:30px;font-weight:900;color:#ffd45a"><u class="coin" style="width:26px;height:26px"></u> +<span id="rCoinN">0</span></div><div>${Math.round(ptsC)} from points + ${bonus} ${win === null ? 'draw' : youWin ? 'win' : 'participation'} bonus × ${mult.toFixed(2)} difficulty · balance <span id="rBal">${Save.coins}</span></div>${earned > 0 && CG.canOffer() ? '<button id="btnDouble" class="adbtn"' + (CG.adblock ? ' disabled' : '') + '>▶ Watch an ad: double your coins</button><div id="adNote">' + (CG.adblock ? 'Ads are blocked by your ad blocker, so this bonus is unavailable.' : '') + '</div>' : ''}`;
  if (pvp) $('#rCoins').innerHTML = '<div>Friendly 2-player match · no coins or rank progress</div>';
  const dbl = $('#btnDouble');   // rewarded ad: the player gets the same coins again, once per battle
  if (dbl) dbl.onclick = () => {
    dbl.disabled = true; SFX.ui();
    CG.rewarded(() => { Save.coins += earned; Save.earned += earned; persist(); updateCoinUI(); $('#rCoinN').textContent = earned * 2; $('#rBal').textContent = Save.coins; dbl.remove(); SFX.hit(true); },
      code => {   // never leave a dead ad button: ads off for the session = remove it, ad blocker = disabled with a notice, cooldown = countdown, anything else = try again
        if (code === 'adsDisabled') { dbl.remove(); $('#adNote').textContent = ''; }
        else if (code === 'cooldown' || code === 'busy') bindDbl();
        else if (code === 'adblock') { dbl.disabled = true; $('#adNote').textContent = 'Ads are blocked by your ad blocker, so this bonus is unavailable.'; }
        else { dbl.disabled = false; $('#adNote').textContent = 'No ad available right now. Try again in a moment.'; }
      }, 'double');
  };
  const bindDbl = () => CG.rwBind(dbl, 'double', '▶ Watch an ad: double your coins', '▶ Double your coins', () => !CG.adblock);
  if (dbl) bindDbl();   // shows the countdown while the 1-minute cooldown of an earlier ad is still running
  setTimeout(() => { if (G.st === 'over') { $('#result').classList.remove('off'); if (!pvp) countUp(earned); } }, 3200);
  startEndFx(win === null ? 'draw' : youWin ? 'win' : 'lose', $('#rSub').textContent); G.hopT = .6; G.endLoser = win ? (win === a ? b : a) : null; G.boomN = win ? 4 : 0; G.boomT = .2;
  if (youWin) CG.happy();   // victory
  if (win) { youWin ? SFX.cheer() : SFX.lose(); G.fw = youWin ? 30 : 0; G.fwT = 0; G.fwTank = win; } else SFX.ui();
}
function toTitle() {
  stopEndFx();
  G.practice = false; G.pend = false;
  G.st = 'title'; G.paused = false; hideTip();
  ['#shop', '#result', '#pause', '#help', '#hud', '#topbtns'].forEach(s => $(s).classList.add('off'));
  $('#title').classList.remove('off'); World.overlay = null; demoWorld(); buildTitle();
}
