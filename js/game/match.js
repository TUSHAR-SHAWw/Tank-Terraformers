'use strict';
// match flow: start, turns, firing
/* --------------------------------------------------------- match flow */
function startMatch(quick) {   // quick === true: skip the draft screen (QUICK PLAY button)
  stopEndFx(); if (Coach.on) coachEnd(false);
  SFX.init(); SFX.resume(); SFX.ui();
  const tut = G.tutorial; G.tutorial = false;     // the tutorial always runs against the bot
  G.pvp = Cfg.mode === 'pvp' && !tut; G.practice = Cfg.mode === 'practice' && !tut;
  const lvl = AI_LEVELS[Cfg.diff], mp = PAINT_BY_ID[Cfg.paint] || PAINTS[0], bp = pick(PAINTS.filter(p => p.c !== mp.c)), bm = pick(MODELS);
  let p1 = { name: lvl.name + ' Bot', color: bp.c, paint: bp.id, model: bm.id, ai: true };
  if (G.practice) p1 = { name: 'Target', color: bp.c, paint: bp.id, model: 'std', ai: false };
  if (G.pvp) {
    let pp = PAINT_BY_ID[Cfg.paint2] || PAINTS[1]; if (pp.c === mp.c) pp = PAINTS.find(q => isPaintOwned(q.id) && q.c !== mp.c) || pp;
    const n1 = Cfg.name || 'Player'; let n2 = Cfg.name2 || 'Player 2'; if (n2.toLowerCase() === n1.toLowerCase()) n2 = n2.slice(0, 10) + ' 2';
    p1 = { name: n2, color: pp.c, paint: pp.id, model: isModelOwned(Cfg.model2) ? Cfg.model2 : 'std', ai: false };
  }
  World.reset({ theme: pick(THEMES), terrain: Cfg.terr, windMode: Cfg.wind, p0: { name: Cfg.name || 'Player', color: mp.c, paint: mp.id, model: Cfg.model, ai: false }, p1 });
  G.tanks = World.tanks; G.tanks.forEach(t => { t.weapons = []; t.score = 0; t.sel = null; });
  G.over = false; G.fired = 0; G.cur = 0; G.aiBoost = 0; G.aiMiss = 0; G.st = 'shop'; G.paused = false;
  $('#title').classList.add('off'); $('#result').classList.add('off'); $('#hud').classList.add('off'); $('#topbtns').classList.add('off');
  if (G.practice) { startPractice(); return; }
  Shop.open();
  if (quick === true && !tut && !G.pvp) { Shop.quick(); beginBattle(); return; }   // QUICK PLAY: one click from the title to the battle
  showStratTip('#tipDraft');
  if (!Save.coachDraft && !G.pvp) setTimeout(() => { if (G.st === 'shop' && !Coach.on) coachStart(DRAFT_STEPS, 'coachDraft'); }, 500);
}
/** Practice: no draft, every unlocked weapon with unlimited ammo, a target dummy, no score limit */
function pracWeapons() { return WEAPONS.filter(w => isOwned(w.id)).sort((a, b) => a.name.localeCompare(b.name)).map(w => w.id); }
function startPractice() {
  G.rapid = !!Cfg.rapid; G.pend = false; G.fireAt = 0;
  G.pracOpts = { theme: World.theme, terrain: Cfg.terr, windMode: Cfg.wind, p0: { name: Cfg.name || 'Player', color: G.tanks[0].color, paint: G.tanks[0].paint && G.tanks[0].paint.id, model: Cfg.model, ai: false }, p1: { name: 'Target', color: G.tanks[1].color, paint: G.tanks[1].paint && G.tanks[1].paint.id, model: 'std', ai: false } };
  Shop.picks = [pracWeapons(), []];
  beginBattle(); syncRapidBtn();
}
function practiceReset() {
  if (!G.practice || G.paused || Coach.on) return; SFX.ui();
  const keep = G.tanks[0].sel; G.pend = false;
  World.reset(Object.assign({}, G.pracOpts, { theme: pick(THEMES) }));
  G.tanks = World.tanks; G.tanks[0].weapons = pracWeapons(); G.tanks[1].weapons = []; G.tanks.forEach(t => { t.score = 0; t.sel = null; }); G.tanks[0].sel = G.tanks[0].weapons.includes(keep) ? keep : null;
  G.fired = 0; G.cur = 0; beginTurn();
}
function syncRapidBtn() { const b = $('#btnRapid'); b.classList.toggle('on', !!G.rapid); b.title = (G.rapid ? 'Rapid fire: ON' : 'Rapid fire: OFF') + ' (R). Fire again without waiting for the last shot to land.'; }
function toggleRapid() {
  if (!G.practice) return; G.rapid = !G.rapid; Cfg.rapid = G.rapid; saveCfg();
  if (!G.rapid && G.st === 'aim' && G.pend) { G.st = 'busy'; G.busyT = 0; G.quietT = 0; }   // hand a shot that is still in flight back to the normal turn flow
  SFX.tick(); syncRapidBtn();
  if (G.rapid) banner('RAPID FIRE', 'Fire again without waiting for shots to land', 1100, '#ffd24a'); else banner('NORMAL SPEED', '', 800, '#fff');
}
function beginBattle() {
  SFX.ui(); G.tanks[0].weapons = Shop.picks[0].slice(); G.tanks[1].weapons = Shop.picks[1].slice();
  $('#shop').classList.add('off'); $('#hud').classList.remove('off'); $('#topbtns').classList.remove('off'); toggleHud(false); $('#btnRapid').classList.toggle('off', !G.practice); $('#btnNewMap').classList.toggle('off', !G.practice); $('#btnPracHelp').classList.toggle('off', !G.practice);
  $('#pc0').style.setProperty('--c', G.tanks[0].color); $('#pc1').style.setProperty('--c', G.tanks[1].color);
  $$('.pn').forEach((e, i) => e.textContent = G.tanks[i].name);
  World.overlay = drawAimOverlay; G.cur = 0; G.fired = 0;
  beginTurn();
}
function banner(text, sub, ms = 1400, color) {
  const b = $('#banner'); b.innerHTML = text + (sub ? `<small>${sub}</small>` : ''); b.style.color = color || '#fff'; b.classList.add('show');
  clearTimeout(banner.t); banner.t = setTimeout(() => b.classList.remove('show'), ms);
}
function trapsAtTurnStart(me) {
  const zs = World.inZone('sand', me);
  if (zs) { me.sandN = (me.sandN || 0) + 1; { const Z = WP[zs.cid] || {}; World.award(zs.owner, me, (Z.sinkPts !== undefined ? Z.sinkPts : 8) + (Z.sinkPtsPerTurn !== undefined ? Z.sinkPtsPerTurn : 4) * me.sandN, false, zs.cid); } FX.text(me.x, me.y - 74, me.sandN >= 2 ? 'SINKING DEEPER' : 'STUCK IN QUICKSAND', '#e8c070', 22, 1.5); me.fuel = 0; }   // quicksand holds the tank completely still
  else me.sandN = 0;
  if (World.inZone('glue', me)) { me.fuel = 0; FX.text(me.x, me.y - 96, 'STUCK IN GLUE', '#fff0a0', 22, 1.5); }
}
function beginTurn() {
  const me = G.me;
  if (G.pvp) { for (const k in keys) if (k !== '_shift') delete keys[k]; padDrive.dir = 0; }   // a key still held by the last player must not steer the next one G.tanks.forEach(t => t.active = (t === me));
  me.fuelMax = (me.mdl ? me.mdl.moves : 4) * TUNE.movement.fuelPerMove; me.fuel = me.fuelMax; me.startX = me.x; me.walk = 0; me.drive = 0; me.vo = 0;
  if (me.entombed) { if (World.isBuried(me)) { me.fuel = TUNE.movement.fuelPerMove; FX.text(me.x, me.y - 74, 'DIGGING OUT', '#e8c89a', 22, 1.4); } else me.entombed = null; }
  trapsAtTurnStart(me);
  if (me.siphoned) { me.siphoned = false; me.fuel = 0; FX.text(me.x, me.y - 74, 'NO FUEL', '#ffa0c0', 22, 1.5); }
  if (me.loan) FX.text(me.x, me.y - 96, 'LOAN DUE: STANDARD SHELL', '#ff6a6a', 22, 1.8);
  if (!me.weapons.includes(me.sel)) me.sel = me.weapons[0];
  G.st = me.ai ? 'ai' : 'aim'; G.quietT = 0; G.busyT = 0;
  if (me.ai) {
    const prev = G.aiBoost || 0, human = G.tanks.find(t => t !== me);
    G.aiBoost = Math.min(ADAPT.max, AI_LEVELS.length - 1 - Cfg.diff, adaptBoost(me, human, prev));
    if (G.aiBoost > prev) FX.text(me.x, me.y - 96, 'BOT ADAPTING +' + G.aiBoost, '#ff9a5a', 22, 1.6);
    const lock = aiLockOn(me); G.ai = { phase: 'wait', t: 0, go: null, plan: null, lock, lvl: aiEffLevel(lock) };
  }
  buildTray(); if (G.pvp) $('#tray').scrollLeft = 0; if (!G.practice) SFX.turn();
  if (G.practice) { }
  else if (G.pvp) banner(esc(me.name.toUpperCase()) + '’S TURN', `Volley ${Math.floor(G.fired / 2) + 1} of ${Cfg.vol}`, 1100, me.color);
  else banner(me.ai ? 'OPPONENT' : 'YOUR TURN', me.ai ? me.name + ' is thinking…' : `Volley ${Math.floor(G.fired / 2) + 1} of ${Cfg.vol}`, 1100, me.color);
  if (!me.ai) { World.digOut(me); G.walkWas = false; if (!G.practice || G.fired === 0) { me.manual = false; if (Cfg.autoAim) autoAim(me); } if (!Save.coachBattle && !G.pvp && !G.practice && G.fired === 0) setTimeout(() => { if (G.st === 'aim' && !Coach.on) coachStart(BATTLE_STEPS, 'coachBattle'); }, 700); if (G.practice && !Save.coachPractice && G.fired === 0) setTimeout(() => { if (G.practice && G.st === 'aim' && !Coach.on) coachStart(PRACTICE_STEPS, 'coachPractice'); }, 700); }
}
function fireNow() {
  const me = G.me;
  if (!(G.st === 'aim' || G.st === 'ai') || !me.sel) return;
  const wid = firingId(me), wp = WMAP[wid], i = me.weapons.indexOf(me.sel); if (i < 0) return;
  if (G.practice) { const now = performance.now(); if (now < G.fireAt) return; G.fireAt = now + (G.rapid ? 90 : 0); }
  me.drive = 0; me.walk = 0; me.stayed = Math.abs(me.x - me.startX) < 4;
  if (!G.practice) me.weapons.splice(i, 1);
  const picked = me.sel; me.sel = me.lastWid = wid; me.loan = false; me.lastDmg = lockOk(wp); me.stats.shots++; me.turnPts = 0; me.hitThisShot = false; me.impactSet = false; me.recoil = 1;
  G.fired++; G.st = (G.practice && G.rapid) ? 'aim' : 'busy'; G.pend = G.practice; G.busyT = 0; G.quietT = 0; hideTip();
  World.digOut(me); T.cause = me;
  FX.text(me.x, me.y - 70, wp.name, wp.color, 20, 1.3);
  if (!SFX.wfire(wp.id, me.power / 100) && !wp.self) SFX.shoot(me.power / 100);
  if (!wp.self) { const a0 = aimOf(me); FX.ring(a0.x, a0.y, 4, 26, .22, wp.color); for (let k = 0; k < 8; k++) FX.streak(a0.x, a0.y, Math.atan2(a0.dy, a0.dx) + rnd(-.35, .35), rnd(160, 420), rnd(.12, .25), 1.6, wp.color, 0); FX.shake = Math.max(FX.shake, 2 + me.power * .04); for (let k = 0; k < 5; k++) FX.smoke(a0.x + a0.dx * 8, a0.y + a0.dy * 8, 3, '#8a8494', .7, -20, a0.dx * 40); }
  const a = aimOf(me); if (!wp.self) { for (let k = 0; k < 6; k++) FX.spark(a.x, a.y, Math.atan2(a.dy, a.dx) + rnd(-.4, .4), rnd(60, 200), rnd(.1, .25), 2, '#ffe9a0'); }
  World.curWid = wp.id; World.cfgId = me.cid = wp.id; 
  wp.fire(World, me, a);
  if (G.practice) me.sel = picked;
  if (!G.practice) buildTray();
}
function endTurn() {
  const me = G.me;
  if (me.hitThisShot) me.stats.hits++;
  me.stats.best = Math.max(me.stats.best, me.turnPts);
  if (!me.ai && me.turnPts >= 120) CG.happy();   // big volley by the player
  if (me.turnPts >= TUNE.ai.minHitPts) me.stats.solid = (me.stats.solid || 0) + 1;
  if (me.ai && me.lastDmg) G.aiMiss = me.turnPts >= TUNE.ai.minHitPts ? 0 : (G.aiMiss || 0) + 1;     // bot learns from misses
  for (const t of G.tanks) { if (!t.entombed) World.digOut(t); if (t.dotAcc >= .5) { FX.text(t.x, t.y - 48, (t === me ? '-' : '+') + Math.max(1, Math.round(t.dotAcc)), t === me ? '#ff5a6a' : me.color, 20, 1); } t.dotAcc = 0; t.dotT = 0; }
  if (me.turnPts <= -15) banner('SELF-HIT!', Math.round(me.turnPts) + ' points', 1300, '#ff6a7a');
  else if (me.turnPts >= 90) banner('DEVASTATING!', '+' + Math.round(me.turnPts) + ' points', 1500, me.color);
  else if (me.turnPts >= 55) banner('GREAT SHOT', '+' + Math.round(me.turnPts) + ' points', 1300, me.color);
  if (!G.practice && G.tanks.every(t => !t.weapons.length)) { World.settleBounties(); finish(); return; }
  World.zoneTurn(); if (!G.practice) { World.setWind(Cfg.wind); G.cur = 1 - G.cur; }     // practice: same shooter, same wind
  beginTurn();
}
