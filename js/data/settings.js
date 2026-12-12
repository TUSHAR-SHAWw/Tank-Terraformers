'use strict';
// game options, starter weapons, ranks
/* =====================================================================
   GAME FLOW + UI
   ===================================================================== */
const COLORS = ['#4ad8ff', '#ff9a4a', '#7affb0', '#ff6aa8', '#ffd84a', '#b08aff'];
const WIND_OPTS = [['off', 'None'], ['breezy', 'Breezy'], ['gale', 'Gale'], ['chaotic', 'Chaotic']];
const TERR_OPTS = [['random', 'Random'], ['hills', 'Hills'], ['peaks', 'Peaks'], ['mound', 'Mound'], ['valley', 'Valley'], ['flats', 'Flats']];
const Cfg = { gfx: 'high', rapid: false, mode: 'ai', name2: 'Player 2', paint2: 'ember', model2: 'std', autoAim: true, name: 'Player', color: COLORS[0], paint: 'azure', model: 'std', diff: TUNE.match.difficulty, wind: TUNE.match.wind, terr: TUNE.match.terrain, vol: TUNE.match.volleys, music: true, sfx: true, musicVol: 60, sfxVol: 100, shake: 100, follow: 'close', hidePanel: true };
const CFG0 = JSON.stringify(Cfg);   // factory defaults
try { Object.assign(Cfg, JSON.parse(localStorage.getItem('craterduel.cfg') || '{}')); } catch (e) { }
/* ---- progression: coins, unlocks, rank ---- */
const STARTERS = WEAPONS.filter(w => w.starter).map(w => w.id);   // set per weapon in weapon-config.js
const RANKS = TUNE.ranks;
const RESTOCK_COST = TUNE.economy.restockCost, STOCK_N = TUNE.economy.stockSize;
