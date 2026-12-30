'use strict';
// Android platform layer: the global CG object the game calls (ads via AdMob, save mirror via Capacitor Preferences). Same methods as platform/crazygames/cg.js.
/* ------------------------------------------------------------ Android platform + ads layer (AdMob via @capacitor-community/admob)
   Every user is treated as a child (PLATFORM_CONFIG.ads, set in platform/android/config.js): child-directed treatment, under-age-of-consent, max content rating General, non-personalised requests.
   Rewarded ads only start from a button the player taps. In a plain desktop browser (no Capacitor) `on` stays false, so every ad button is hidden and the game plays as normal.
   The object keeps the name CG and the method names the rest of the game calls. It also mirrors the save data to Capacitor Preferences (store / flush / syncSave): the game's putSave() calls CG.store() because useStore is true. */
const CG = {
  on: false, useStore: false, adsReady: false, hold: false, playing: false, adMute: false, adBusy: false, adblock: false, pending: {}, flushT: 0,
  adsOff: false, wired: false, cur: null, rwReady: false, rwLoad: null, rwUnit: '', rwLoadUnit: '', midReady: false, midLoad: null,
  admob() { try { return window.Capacitor && Capacitor.isNativePlatform() && Capacitor.Plugins && Capacitor.Plugins.AdMob || null; } catch (e) { return null; } },
  async init() {
    const A = this.admob(), P = this.pref();
    if (!A && !P) return;                                   // plain browser (desktop dev): nothing to do, the game plays and saves as usual
    this.on = true; this.useStore = true;                   // the game's putSave() now routes every save through CG.store() (localStorage + Preferences mirror)
    const ads = (async () => {
      if (!A) return;
      const c = PLATFORM_CONFIG.ads;
      await A.initialize({ initializeForTesting: !!PLATFORM_CONFIG.testAds, tagForChildDirectedTreatment: !!c.childDirected, tagForUnderAgeOfConsent: !!c.underAgeOfConsent, maxAdContentRating: c.maxRating });
      this.wire(A); this.adsReady = true;                  // ads are usable from here on (also when start-up was slower than the 3 s wait below)
      this.loadRewarded('double'); if (c.interstitialEnabled) this.loadInterstitial();   // pre-load, not awaited
    })();
    ads.catch(() => { this.adsReady = false; });
    const cap = p => Promise.race([p, new Promise(r => setTimeout(r, 3000))]);   // never hold start-up for more than ~3 s
    try { await cap(Promise.all([ads.catch(() => { }), this.syncSave()])); } catch (e) { }
  },
  applyMute() { window.CGMUTE = this.adMute; SFX.setMute(window.CGMUTE); SFX.setVol(Cfg.sfxVol / 100); Music.setVol(Cfg.musicVol / 100); if (!this.adMute) { try { SFX.resume(); } catch (e) { } } },   // game audio is silent while an ad is on screen; the WebView may have suspended it meanwhile, so wake it afterwards
  loading(on) { },
  happy() { },
  /* time spent in battles, used to hold back the first interstitial (only matters if interstitialEnabled is turned on) */
  playedMs() { return (this.playAcc || 0) + (this.playing && this.playSince ? performance.now() - this.playSince : 0); },
  MID_EVERY: 2, matches: 0, sawOver: false,   // interstitial at most once per MID_EVERY finished matches
  sync() { const over = G.st === 'over'; if (over && !this.sawOver) this.matches++; this.sawOver = over;
    const p = (G.st === 'aim' || G.st === 'busy' || G.st === 'ai') && (!G.paused || (G.hidePause && document.hidden));   /* a pause caused only by the app being hidden does not stop the clock */
    if (p !== this.playing) { if (p) this.playSince = performance.now(); else if (this.playSince) { this.playAcc = (this.playAcc || 0) + performance.now() - this.playSince; this.playSince = 0; } this.playing = p; } },
  // replace the in-memory save/settings with the given JSON texts (missing = factory defaults), then validate and write back
  loadFrom(ss, sc) {
    const obj = s => { try { const o = JSON.parse(s); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };
    for (const k of Object.keys(Save)) delete Save[k]; Object.assign(Save, JSON.parse(SAVE0), obj(ss));
    for (const k of Object.keys(Cfg)) delete Cfg[k]; Object.assign(Cfg, JSON.parse(CFG0), obj(sc));
    initSave(sc == null ? '{}' : sc);
  },
  /* ---- save mirror (Capacitor Preferences) ----
     localStorage stays the synchronous working copy; every write is also queued here and written to Preferences in batches (sliders call it constantly).
     Start-up (syncSave): a key that localStorage lacks but Preferences has is restored (the OS cleared the WebView data); a key that Preferences lacks is copied up.
     If both have a value, localStorage wins (it is written first, Preferences up to 1.5 s later) and Preferences is brought in line. Nothing is ever deleted, and if Preferences cannot be read the mirror stays off for the session. */
  pref() { try { return window.Capacitor && Capacitor.isNativePlatform() && Capacitor.Plugins && Capacitor.Plugins.Preferences || null; } catch (e) { return null; } },
  mirrorOn: false,
  async syncSave() {
    const P = this.pref(); if (!P) return;
    try {
      const rd = async k => { const r = await P.get({ key: k }); return r && r.value != null ? String(r.value) : null; };
      const lget = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, lset = (k, v) => { try { localStorage.setItem(k, v); return localStorage.getItem(k) === v; } catch (e) { return false; } };
      const [ps, pc] = await Promise.race([Promise.all([rd(SAVE_KEY), rd(CFG_KEY)]), new Promise((_, rej) => setTimeout(() => rej(new Error('Preferences timeout')), 3000))]);
      let ls = lget(SAVE_KEY), lc = lget(CFG_KEY), restored = false;
      if (ls === null && ps !== null && lset(SAVE_KEY, ps)) { ls = ps; restored = true; }
      if (lc === null && pc !== null && lset(CFG_KEY, pc)) { lc = pc; restored = true; }
      if (restored) { this.loadFrom(ls, lc); if (lc === null) Cfg.gfx = 'auto'; }
      if (ls !== null && ps !== ls) await P.set({ key: SAVE_KEY, value: ls });   // Preferences lacks it or is stale (it trails localStorage by up to 1.5 s)
      if (lc !== null && pc !== lc) await P.set({ key: CFG_KEY, value: lc });
      this.mirrorOn = true;
    } catch (e) { }   // could not read Preferences: leave the mirror off this session, so nothing in Preferences is overwritten
  },
  store(k, v) { try { localStorage.setItem(k, v); } catch (e) { } if (!this.mirrorOn || this.hold) return; this.pending[k] = v; if (!this.flushT) this.flushT = setTimeout(() => this.flush(), 1500); },   // called by putSave (js/data/save.js) because useStore is true
  flush() { clearTimeout(this.flushT); this.flushT = 0; const p = this.pending; this.pending = {}; const P = this.pref(); if (!P || !this.mirrorOn) return; for (const k in p) { try { Promise.resolve(P.set({ key: k, value: p[k] })).catch(() => { }); } catch (e) { } } },
  /* ---- ads ---- */
  canOffer() { return this.adsReady && !this.adsOff; },                        // rewarded buttons are shown at all
  adsOk() { return this.canOffer() && !this.adblock && !this.adBusy; },   // a rewarded ad can be requested right now
  // full-screen blocker while an ad is loading or playing: nothing underneath can be clicked until it is over
  wait(on) { const el = document.getElementById('adwait'); if (el) el.classList.toggle('show', !!on); },
  // one listener set for the whole session; `cur` is the ad flow that is running right now (if any)
  wire(A) {
    if (this.wired) return; this.wired = true;
    const on = (ev, fn) => { try { const p = A.addListener(ev, fn); if (p && p.catch) p.catch(() => { }); } catch (e) { } };
    const E = AD_EVENTS;
    on(E.rw.Showed, () => { if (this.cur) { this.adMute = true; this.applyMute(); } });
    on(E.rw.Rewarded, () => { if (this.cur && this.cur.kind === 'rw') this.cur.got = true; });   // the only thing that earns a reward (a click on the ad does not)
    on(E.rw.Dismissed, () => { const c = this.cur; if (c && c.kind === 'rw') c.res(c.got, 'other'); });   // closed without the reward event: fail
    on(E.rw.FailedToShow, () => { const c = this.cur; if (c && c.kind === 'rw') c.res(false, 'other'); });
    on(E.mid.Showed, () => { if (this.cur) { this.adMute = true; this.applyMute(); } });
    on(E.mid.Dismissed, () => { const c = this.cur; if (c && c.kind === 'mid') c.res(); });
    on(E.mid.FailedToShow, () => { const c = this.cur; if (c && c.kind === 'mid') c.res(); });
  },
  // each rewarded button has its own ad unit (for separate reports in AdMob); the plugin holds one prepared rewarded ad at a time
  rwUnitFor(k) { const a = PLATFORM_CONFIG.admob; return (a.rewardedUnits || {})[k] || a.rewardedUnitId; },
  loadRewarded(k) {
    const A = this.admob(); if (!A) return Promise.resolve();
    const unit = this.rwUnitFor(k);
    if (this.rwLoad) return this.rwLoadUnit === unit ? this.rwLoad : this.rwLoad.then(() => this.loadRewarded(k));
    if (this.rwReady && this.rwUnit === unit) return Promise.resolve();
    this.rwReady = false; this.rwLoadUnit = unit;
    return this.rwLoad = (async () => {
      await 0;   // let `this.rwLoad` be assigned before anything below can clear it
      try { await A.prepareRewardVideoAd({ adId: unit, isTesting: !!PLATFORM_CONFIG.testAds, npa: true }); this.rwUnit = unit; this.rwReady = true; } catch (e) { this.rwReady = false; }
      this.rwLoad = null;
    })();
  },
  loadInterstitial() {
    const A = this.admob(); if (!A) return Promise.resolve();
    if (this.midLoad) return this.midLoad;
    this.midReady = false;
    return this.midLoad = (async () => {
      await 0;
      try { await A.prepareInterstitial({ adId: PLATFORM_CONFIG.admob.interstitialUnitId, isTesting: !!PLATFORM_CONFIG.testAds, npa: true }); this.midReady = true; } catch (e) { this.midReady = false; }
      this.midLoad = null;
    })();
  },
  // midgame (interstitial): OFF unless PLATFORM_CONFIG.ads.interstitialEnabled. Runs `next` once the ad is over (or straight away when there is no ad, it is not ready, it fails, or ads are off)
  MID_MIN_PLAY: 180000,
  midgame(next) {
    if (!PLATFORM_CONFIG.ads.interstitialEnabled) return next();
    if (G.st !== 'over') return next();   // Play policy: no interstitial as a battle starts; only Rematch on the results screen
    /* new players: no interstitial until the tutorial is done (finished or skipped) or they have played 3 minutes */
    if (this.matches < this.MID_EVERY) return next();
    const A = this.admob();
    if (!A || !this.adsReady || this.adsOff || !this.midReady || !(Save.coachBattle || this.playedMs() >= this.MID_MIN_PLAY)) return next();
    if (this.adBusy) return;   // an ad is already on its way: ignore extra clicks
    this.adBusy = true; this.wait(true); let done = false, tm = 0;
    const res = () => { if (done) return; done = true; clearTimeout(tm); this.cur = null; this.adBusy = false; this.adMute = false; this.wait(false); this.applyMute(); this.loadInterstitial(); next(); };
    this.cur = { kind: 'mid', res }; this.midReady = false; this.matches = 0;
    tm = setTimeout(res, 120000);   // safety net: an ad that never answers must not freeze the game
    try { Promise.resolve(A.showInterstitial()).catch(() => res()); } catch (e) { res(); }
  },
  // rewarded: ok() only when the Rewarded event fired; fail(code) otherwise ('cooldown', 'busy', 'adsDisabled', 'adblock', 'unfilled', 'other')
  RW_COOLDOWN: 60000, rwAt: { double: -1e9, restock: -1e9, randomWeapon: -1e9, coins: -1e9, fuel: -1e9 },   // each rewarded button has its own cooldown, started when the player has earned the reward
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
  async rewarded(ok, fail, key) {
    if (key && this.rwLeft(key) > 0) { if (fail) fail('cooldown'); return; }
    if (!this.adsOk()) { if (fail) fail(this.adsOff ? 'adsDisabled' : 'busy'); return; }
    const A = this.admob(); if (!A) { if (fail) fail('other'); return; }
    this.adBusy = true; this.wait(true); let done = false, tm = 0;
    const res = (good, code) => {
      if (done) return; done = true; clearTimeout(tm); this.cur = null; this.adBusy = false; this.adMute = false; this.wait(false); this.applyMute();
      if (good) { if (key) this.rwAt[key] = performance.now(); try { ok(); } catch (e) { console.error(e); } } else if (fail) fail(code || 'other');
      this.loadRewarded(key);   // an ad can only be shown once: pre-load the next one
    };
    this.cur = { kind: 'rw', got: false, res };
    tm = setTimeout(() => { const c = this.cur; res(!!(c && c.got), 'other'); }, 120000);   // safety net: a request that never answers must not freeze the game
    try {
      const ready = () => this.rwReady && this.rwUnit === this.rwUnitFor(key);
      if (!ready()) await Promise.race([this.loadRewarded(key), new Promise(r => setTimeout(r, 8000))]);
      if (done) return;
      if (!ready()) { res(false, 'unfilled'); return; }
      this.rwReady = false;
      await A.showRewardVideoAd();   // the result comes through the Rewarded / Dismissed events (wire)
    } catch (e) { const c = this.cur; res(!!(c && c.got), 'other'); }
  }
};
