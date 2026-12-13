'use strict';
// start-up and CrazyGames SDK (load last)
/* ------------------------------------------------------------------ boot */
function boot() {
  const nw = n => { const o = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], t = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']; return n < 20 ? o[n] : t[(n / 10) | 0] + (n % 10 ? '-' + o[n % 10] : ''); };
  $('.tag').textContent = `Two tanks, one hill, ${nw(WEAPONS.length)} weapons. Draft your arsenal, read the wind, and reshape the battlefield one crater at a time.`;
  Perf.apply(); wireInput(); buildTitle(); demoWorld();
  SFX.setVol(Cfg.sfxVol / 100); Music.setVol(Cfg.musicVol / 100); if (Cfg.music === false) Music.toggle(); if (Cfg.sfx === false) SFX.toggle();
  requestAnimationFrame(frame);
}
/* ------------------------------------------------------------ CrazyGames SDK
   Full launch: gameplay start/stop + loading, happytime, mute setting, cloud save (SDK data module), midgame + rewarded ads.
   Runs only on CrazyGames (or locally with ?useLocalSdk=true). Anywhere else every call is skipped and the game plays and saves as before. */
const CG = {
  sdk: null, on: false, useStore: false, loggedIn: false, hold: false, playing: false, mute: false, adMute: false, adBusy: false, adblock: false, pending: {}, flushT: 0,
  async init() {
    const sdk = window.CrazyGames && window.CrazyGames.SDK; if (!sdk) return;
    try {
      await Promise.race([sdk.init(), new Promise((_, rej) => setTimeout(() => rej(new Error('SDK init timeout')), 8000))]);
      if (sdk.environment !== 'crazygames' && sdk.environment !== 'local') return;   // 'disabled' elsewhere: calls would throw
      this.sdk = sdk; this.on = true;
      const apply = s => { this.mute = !!(s && s.muteAudio); this.applyMute(); };
      apply(sdk.game.settings); sdk.game.addSettingsChangeListener(apply);
      try { this.adblock = !!(await sdk.ad.hasAdblock()); } catch (e) { }
      await this.startSave();
      addEventListener('pagehide', () => this.flush()); document.addEventListener('visibilitychange', () => { if (document.hidden) this.flush(); });
    } catch (e) { this.on = false; }
  },
  applyMute() { window.CGMUTE = this.mute || this.adMute; SFX.setMute(window.CGMUTE); SFX.setVol(Cfg.sfxVol / 100); Music.setVol(Cfg.musicVol / 100); },
  game(fn) { if (!this.on) return; try { fn(this.sdk.game); } catch (e) { } },
  loading(on) { this.game(g => on ? g.loadingStart() : g.loadingStop()); },
  // happy moment: celebration on CrazyGames (victory, big volley). Throttled so it never spams.
  happy() { const now = performance.now(); if (now - (this.happyT || -1e9) < 15000) return; this.happyT = now; this.game(g => g.happytime()); },
  // gameplay = a battle that is running (not the title, draft, results, pause or settings)
  /* time spent in battles (gameplayStart to gameplayStop), used to hold back the first midgame ad */
  playedMs() { return (this.playAcc || 0) + (this.playing && this.playSince ? performance.now() - this.playSince : 0); },
  sync() { const p = (G.st === 'aim' || G.st === 'busy' || G.st === 'ai') && (!G.paused || (G.hidePause && document.hidden));   /* a pause caused only by the tab being hidden is not a gameplayStop */
    if (p !== this.playing) { if (p) this.playSince = performance.now(); else if (this.playSince) { this.playAcc = (this.playAcc || 0) + performance.now() - this.playSince; this.playSince = 0; } this.playing = p; this.game(g => p ? g.gameplayStart() : g.gameplayStop()); } },
  /* ---- save ----
     On CrazyGames the SDK data module is the only place progress lives, for guests and logged-in players alike (the SDK keeps guest data in the browser and
     moves it to the account on login). The game's own old browser save ("local save") is cleaned up once, when the store is read:
       store empty + local save  -> the local save is copied into the store, then deleted   (new login / first run with an old save)
       store has data (+ local)  -> the store wins and the local save is deleted, so it can never leak into another account later
     If the data module is unavailable the game keeps using the browser save, so nothing is ever lost. */
  async startSave() {
    const d = this.sdk.data; let ss, sc;
    try { ss = d.getItem(SAVE_KEY); sc = d.getItem(CFG_KEY); } catch (e) { return; }   // e.g. Progress Save is off: stay on the browser save
    ss = ss == null ? null : String(ss); sc = sc == null ? null : String(sc);
    const lget = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, ldel = k => { try { localStorage.removeItem(k); } catch (e) { } };
    if (ss === null && sc === null) {
      const ls = lget(SAVE_KEY), lc = lget(CFG_KEY);
      if (ls !== null || lc !== null) {
        let ok = false;
        try { if (ls !== null) d.setItem(SAVE_KEY, ls); if (lc !== null) d.setItem(CFG_KEY, lc); ok = (ls === null || d.getItem(SAVE_KEY) === ls) && (lc === null || d.getItem(CFG_KEY) === lc); } catch (e) { }
        if (!ok) { try { d.removeItem(SAVE_KEY); d.removeItem(CFG_KEY); } catch (e) { } return; }   // copy failed: keep the browser save, delete nothing
        ldel(SAVE_KEY); ldel(CFG_KEY);
        // if the SDK keeps its copy under these same browser keys, deleting the local save must not take the copy with it
        try { if (ls !== null && d.getItem(SAVE_KEY) !== ls) d.setItem(SAVE_KEY, ls); if (lc !== null && d.getItem(CFG_KEY) !== lc) d.setItem(CFG_KEY, lc); } catch (e) { }
        ss = ls; sc = lc;
      }
    } else if (lget(SAVE_KEY) !== null || lget(CFG_KEY) !== null) {   // the store has data, so any local save is obsolete: delete it
      ldel(SAVE_KEY); ldel(CFG_KEY);
      // if the SDK keeps its copy under these same browser keys, deleting must not take the store's data with it
      try { if (ss !== null && d.getItem(SAVE_KEY) !== ss) d.setItem(SAVE_KEY, ss); if (sc !== null && d.getItem(CFG_KEY) !== sc) d.setItem(CFG_KEY, sc); } catch (e) { }
    }
    this.useStore = true; this.loadFrom(ss, sc);
    try { const u = this.sdk.user; if (u && u.isUserAccountAvailable) { const user = await u.getUser(); this.loggedIn = !!user; this.nameFrom(user); u.addAuthListener(user => this.authChanged(user)); } } catch (e) { }
  },
  // replace the in-memory save/settings with what the store holds (missing = factory defaults), then validate and write back
  loadFrom(ss, sc) {
    const obj = s => { try { const o = JSON.parse(s); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };
    for (const k of Object.keys(Save)) delete Save[k]; Object.assign(Save, JSON.parse(SAVE0), obj(ss));
    for (const k of Object.keys(Cfg)) delete Cfg[k]; Object.assign(Cfg, JSON.parse(CFG0), obj(sc));
    initSave(sc == null ? '{}' : sc);
  },
  // login / logout while the game is open: the SDK swaps the data (account <-> guest) and normally reloads the game on login. Until the new data is read nothing from the old session is written back.
  // a logged-in player gets their CrazyGames username (without the .XXXX tag, 12 letters at most) as the default name; a name they typed themselves is never replaced
  nameFrom(user) {
    const n = user && typeof user.username === 'string' ? user.username.split('.')[0].trim().slice(0, 12) : '';
    if (n && Cfg.name === 'Player') { Cfg.name = n; saveCfg(); }
  },
  authChanged(user) {
    const now = !!user; if (now === this.loggedIn) return; this.loggedIn = now;
    this.hold = true; this.pending = {}; clearTimeout(this.flushT); this.flushT = 0;
    setTimeout(() => {
      this.hold = false;
      try { const d = this.sdk.data; this.loadFrom(d.getItem(SAVE_KEY), d.getItem(CFG_KEY)); this.nameFrom(user); this.applyMute(); updateCoinUI(); if (G.st === 'title') buildTitle(); } catch (e) { }
    }, 700);
  },
  store(k, v) { if (!this.on || !this.useStore || this.hold) return; this.pending[k] = v; if (!this.flushT) this.flushT = setTimeout(() => this.flush(), 1500); },   // slider drags call this often, so writes are batched
  flush() { clearTimeout(this.flushT); this.flushT = 0; const p = this.pending; this.pending = {}; if (!this.on || !this.useStore) return; for (const k in p) { try { this.sdk.data.setItem(k, p[k]); } catch (e) { } } },
  /* ---- ads ---- */
  adsOff: false,   // the SDK said ads are disabled for this session (Basic Launch, kids mode...): every ad button disappears
  canOffer() { return this.on && !this.adsOff; },                       // rewarded buttons are shown at all
  adsOk() { return this.canOffer() && !this.adblock && !this.adBusy; },  // a rewarded ad can be requested right now
  // full-screen blocker while an ad is requested or playing: nothing underneath can be clicked until adFinished / adError
  wait(on) { const el = document.getElementById('adwait'); if (el) el.classList.toggle('show', !!on); },
  learn(err) { const c = err && err.code; if (c === 'adsDisabled') this.adsOff = true; else if (c === 'adblock') this.adblock = true; return c; },
  // midgame: runs `next` once the ad is over (or straight away when there is no ad, it fails, or ads are off)
  MID_MIN_PLAY: 180000,
  midgame(next) {
    /* new players: no midgame ad until the tutorial is done (finished or skipped) or they have played 3 minutes */
    if (!this.on || this.adsOff || !(Save.coachBattle || this.playedMs() >= this.MID_MIN_PLAY)) return next();
    if (this.adBusy) return;   // an ad is already on its way: ignore extra clicks
    this.adBusy = true; this.wait(true); let done = false, tm = 0;
    const fin = err => { if (done) return; done = true; clearTimeout(tm); this.learn(err); this.adBusy = false; this.adMute = false; this.wait(false); this.applyMute(); next(); };
    tm = setTimeout(() => fin(), 120000);   // safety net: a request that never answers must not freeze the game
    try { this.sdk.ad.requestAd('midgame', { adStarted: () => { this.adMute = true; this.applyMute(); }, adFinished: () => fin(), adError: e => fin(e) }); } catch (e) { fin(); }
  },
  // rewarded: ok() only when the player watched the whole ad; fail(code) otherwise ('adsDisabled', 'adblock', 'unfilled', 'adCooldown', 'other', 'busy')
  RW_COOLDOWN: 60000, rwAt: { double: -1e9, restock: -1e9, randomWeapon: -1e9 },   // each rewarded button has its own cooldown, started when the player has watched a whole ad
  rwLeft(k) { return Math.max(0, this.rwAt[k] + this.RW_COOLDOWN - performance.now()); },
  // keeps a rewarded button in step with its cooldown: disabled with "ready in m:ss" while waiting, normal label (enabled if ready() says so) afterwards
  rwBind(btn, k, label, short, ready) {
    clearInterval(btn._cd);
    const upd = () => {
      if (!btn.isConnected) { clearInterval(btn._cd); return; }
      const left = this.rwLeft(k);
      if (left > 0) { const s = Math.ceil(left / 1000); btn.disabled = true; btn.textContent = `${short} · ready in ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
      else { clearInterval(btn._cd); btn.textContent = label; btn.disabled = !ready(); }
    };
    upd(); if (this.rwLeft(k) > 0) btn._cd = setInterval(upd, 500);
  },
  // key: which button asked (cooldown name)
  rewarded(ok, fail, key) {
    if (key && this.rwLeft(key) > 0) { if (fail) fail('cooldown'); return; }
    if (!this.adsOk()) { if (fail) fail(this.adblock ? 'adblock' : this.adsOff ? 'adsDisabled' : 'busy'); return; }
    this.adBusy = true; this.wait(true); let done = false, tm = 0;
    const res = (good, err) => { if (done) return; done = true; clearTimeout(tm); this.adBusy = false; this.adMute = false; this.wait(false); this.applyMute(); if (good) { if (key) this.rwAt[key] = performance.now(); ok(); } else { const code = this.learn(err) || 'other'; if (fail) fail(code); } };
    tm = setTimeout(() => res(false), 120000);
    try { this.sdk.ad.requestAd('rewarded', { adStarted: () => { this.adMute = true; this.applyMute(); }, adFinished: () => res(true), adError: e => res(false, e) }); } catch (e) { res(false); }
  }
};
// all six Barlow weights are fetched up front: with font-display:swap the first use of a weight would otherwise show a fallback font for a moment
async function loadFonts() {
  if (!document.fonts) return;
  const ws = [400, 500, 600, 700, 800, 900]; let n = 0;
  const one = w => document.fonts.load(`${w} 16px "Barlow"`).catch(() => { }).then(() => { n++; Loading.set(55 + Math.round(20 * n / ws.length)); });
  try { await Promise.race([Promise.all(ws.map(one)).then(() => document.fonts.ready), new Promise(r => setTimeout(r, 6000))]); } catch (e) { }
}
async function launch() {
  if (typeof Sitelock === 'undefined' || !Sitelock.ok) return;   // sitelock (see index.html): not on an allowed site, do not start
  try {
    Loading.set(55);                          // all scripts are in
    await loadFonts();                        // 55% to 75%
    Loading.set(75, 14);                      // CrazyGames SDK + save: the bar creeps while it waits
    await CG.init(); if (!CG.useStore) persist();
    Loading.set(90); CG.loading(true);
    boot();
    Loading.set(97);
    await Loading.frames(2);                  // the first frame is on screen behind the loading screen
  } catch (e) { console.error(e); }
  await Loading.done(); CG.loading(false);
}
launch();
/* Pause the battle and silence the audio while the tab is hidden (portal requirement: nothing keeps running in the background). */
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (['aim', 'busy', 'ai'].includes(G.st) && !G.paused) { G.hidePause = true; togglePause(); } try { SFX.ac && SFX.ac.suspend(); } catch (e) { } }
  else { G.hidePause = false; SFX.resume(); }   // back in the tab the pause menu is showing, so from here on it counts as paused
});
