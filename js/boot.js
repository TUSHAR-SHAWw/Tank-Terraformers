'use strict';
// start-up and CrazyGames SDK (load last)
/* ------------------------------------------------------------------ boot */
function boot() {
  const nw = n => { const o = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], t = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']; return n < 20 ? o[n] : t[(n / 10) | 0] + (n % 10 ? '-' + o[n % 10] : ''); };
  $('.tag').textContent = `Two tanks, one hill, ${nw(WEAPONS.length)} weapons. Draft your arsenal, read the wind, and reshape the battlefield one crater at a time.`;
  Perf.apply(); T.init(); wireInput(); buildTitle(); demoWorld();
  SFX.setVol(Cfg.sfxVol / 100); Music.setVol(Cfg.musicVol / 100); if (Cfg.music === false) Music.toggle(); if (Cfg.sfx === false) SFX.toggle();
  requestAnimationFrame(frame);
}
/* ------------------------------------------------------------ CrazyGames SDK (optional)
   Basic Launch needs no SDK; this adapter reports gameplay start/stop + loading, and follows the player's
   mute setting when the game runs on CrazyGames (or locally with ?useLocalSdk=true). Anywhere else every call is skipped. */
const CG = {
  sdk: null, on: false, playing: false, mute: false,
  async init() {
    const sdk = window.CrazyGames && window.CrazyGames.SDK; if (!sdk) return;
    try {
      await Promise.race([sdk.init(), new Promise((_, rej) => setTimeout(() => rej(new Error('SDK init timeout')), 3000))]);
      if (sdk.environment !== 'crazygames' && sdk.environment !== 'local') return;   // 'disabled' elsewhere: calls would throw
      this.sdk = sdk; this.on = true;
      const apply = s => { this.mute = !!(s && s.muteAudio); window.CGMUTE = this.mute; SFX.setVol(Cfg.sfxVol / 100); Music.setVol(Cfg.musicVol / 100); };
      apply(sdk.game.settings); sdk.game.addSettingsChangeListener(apply);
    } catch (e) { this.on = false; }
  },
  game(fn) { if (!this.on) return; try { fn(this.sdk.game); } catch (e) { } },
  loading(on) { this.game(g => on ? g.loadingStart() : g.loadingStop()); },
  // happy moment: celebration on CrazyGames (victory, big volley). Throttled so it never spams.
  happy() { const now = performance.now(); if (now - (this.happyT || -1e9) < 15000) return; this.happyT = now; this.game(g => g.happytime()); },
  // gameplay = a battle that is running (not the title, draft, results, pause or settings)
  sync() { const p = (G.st === 'aim' || G.st === 'busy' || G.st === 'ai') && !G.paused; if (p !== this.playing) { this.playing = p; this.game(g => p ? g.gameplayStart() : g.gameplayStop()); } }
};
async function launch() { await CG.init(); CG.loading(true); boot(); CG.loading(false); }
launch();
