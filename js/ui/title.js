'use strict';
// title screen and demo battle
/* ------------------------------------------------------------ title UI */
function chips(el, items, get, set) {
  el.innerHTML = '';
  for (const [v, label] of items) {
    const b = document.createElement('button'); b.className = 'chip' + (get() === v ? ' on' : ''); b.textContent = label;
    b.onclick = () => { SFX.init(); SFX.ui(); set(v); saveCfg(); chips(el, items, get, set); };
    el.appendChild(b);
  }
}
function buildTitle() {
  updateCoinUI(); showStratTip('#tipTitle');
  if (CG.lockNames) { CG.applyName(); $('#inName').readOnly = $('#inName2').readOnly = true; }
  $('#inName').value = Cfg.name;
  $('#inName').oninput = e => { Cfg.name = e.target.value.slice(0, 12) || 'Player'; saveCfg(); };
  const tb = () => { const m = MODEL_BY_ID[Cfg.model], p = PAINT_BY_ID[Cfg.paint]; $('#tankBlurb').textContent = `${m.name}: ${m.perk}  ·  Paint: ${p.name}`; };
  chips($('#chModel'), MODELS.filter(m => isModelOwned(m.id)).map(m => [m.id, m.name]), () => Cfg.model, v => { Cfg.model = v; tb(); });
  const sw = $('#swatches'); sw.innerHTML = '';
  PAINTS.filter(p => isPaintOwned(p.id)).forEach(p => { const d = document.createElement('div'); d.className = 'sw' + (Cfg.paint === p.id ? ' on' : ''); d.style.background = swatchCSS(p); d.title = p.name; d.onclick = () => { SFX.init(); SFX.ui(); Cfg.paint = p.id; Cfg.color = p.c; saveCfg(); buildTitle(); }; sw.appendChild(d); });
  tb();
  chips($('#chDiff'), AI_LEVELS.map((l, i) => [i, l.name]), () => Cfg.diff, v => { Cfg.diff = v; $('#diffBlurb').textContent = AI_LEVELS[v].blurb; });
  $('#diffBlurb').textContent = AI_LEVELS[Cfg.diff].blurb;
  chips($('#chWind'), WIND_OPTS, () => Cfg.wind, v => Cfg.wind = v);
  chips($('#chTerr'), TERR_OPTS, () => Cfg.terr, v => Cfg.terr = v);
  chips($('#chVol'), TUNE.match.volleyOptions.map(v => [v, '' + v]), () => Cfg.vol, v => Cfg.vol = v);
  buildP2(); modeUI();
}
/** offline 2-player: Player 2 name / paint / tank (shares this device and this save) */
function buildP2() {
  chips($('#chMode'), [['ai', 'Bot'], ['pvp', 'P v P'], ['practice', 'Practice']], () => Cfg.mode, v => { Cfg.mode = v; modeUI(); });
  const p1c = (PAINT_BY_ID[Cfg.paint] || PAINTS[0]).c, free = PAINTS.filter(p => isPaintOwned(p.id) && p.c !== p1c);
  if (!isPaintOwned(Cfg.paint2) || (PAINT_BY_ID[Cfg.paint2] || {}).c === p1c) Cfg.paint2 = (free[0] || PAINTS[1]).id;
  const sw = $('#swatches2'); sw.innerHTML = '';
  free.forEach(p => { const d = document.createElement('div'); d.className = 'sw' + (Cfg.paint2 === p.id ? ' on' : ''); d.style.background = swatchCSS(p); d.title = p.name; d.onclick = () => { SFX.init(); SFX.ui(); Cfg.paint2 = p.id; saveCfg(); buildP2(); }; sw.appendChild(d); });
  const inp = $('#inName2'); inp.value = Cfg.name2; inp.oninput = e => { Cfg.name2 = e.target.value.slice(0, 12) || 'Player 2'; saveCfg(); };
  const owned = MODELS.filter(m => isModelOwned(m.id));
  chips($('#chModel2'), owned.map(m => [m.id, m.name]), () => Cfg.model2, v => Cfg.model2 = v);
  $('#chModel2').classList.toggle('off', owned.length < 2);
}
function modeUI() {
  const m = Cfg.mode, pv = m === 'pvp', pr = m === 'practice';
  $('#btnQuick').classList.toggle('off', m !== 'ai'); $('#btnPlay').classList.toggle('alt', m === 'ai'); $('#oppBot').classList.toggle('off', m !== 'ai'); $('#oppP2').classList.toggle('off', !pv); $('#oppPr').classList.toggle('off', !pr); $('#fVol').classList.toggle('off', pr);
  $('#lblOpp').textContent = pv ? 'PLAYER 2' : pr ? 'PRACTICE' : 'OPPONENT'; $('#lblName').textContent = pv ? 'PLAYER 1 NAME' : 'YOUR NAME'; $('#lblTank').textContent = pv ? 'PLAYER 1 TANK' : 'YOUR TANK';
  $('#playTxt').textContent = pv ? 'PLAY · P v P' : pr ? 'PRACTICE' : 'PLAY';
  $('#p2Blurb').textContent = 'Same device, taking turns. Offline, no coins earned.';
}
function demoWorld() {
  const pa = pick(PAINTS), pb = pick(PAINTS.filter(p => p.c !== pa.c));
  World.reset({ theme: pick(THEMES), terrain: 'random', windMode: 'breezy', p0: { name: '', color: pa.c, paint: pa.id, model: pick(MODELS).id, ai: true }, p1: { name: '', color: pb.c, paint: pb.id, model: pick(MODELS).id, ai: true } });
  G.demoT = 1.5; G.demoN = 0;
}
function demoUpdate(dt) {
  if (!World.isQuiet()) return;
  G.demoT -= dt; if (G.demoT > 0) return;
  if (++G.demoN > 6) { demoWorld(); return; }
  const t = World.tanks[G.demoN % 2], e = World.enemyOf(t); World.digOut(t);
  setMuzzle(t); const s = solve(t.x, t.y, e, World.wind, 1); t.angle = s.angle + gauss() * 4; t.power = clamp(s.power + gauss() * 5, 20, 100);
  const pool = WEAPONS.filter(w => !w.self && !['dirtball', 'mud', 'rampart', 'tunneler'].includes(w.id));
  const wp = pick(pool); t.sel = t.cid = World.cfgId = wp.id; wp.fire(World, t, aimOf(t)); t.recoil = 1; if (!SFX.wfire(wp.id, t.power / 100)) SFX.shoot(t.power / 100);
  G.demoT = 3.2;
}
