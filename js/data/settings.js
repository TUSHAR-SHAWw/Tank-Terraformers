'use strict';
// game options, starter weapons, ranks
/* =====================================================================
   GAME FLOW + UI
   ===================================================================== */
const COLORS = ['#4ad8ff', '#ff9a4a', '#7affb0', '#ff6aa8', '#ffd84a', '#b08aff'];
const WIND_OPTS = [['off', 'None'], ['breezy', 'Breezy'], ['gale', 'Gale'], ['chaotic', 'Chaotic']];
const TERR_OPTS = [['random', 'Random'], ['hills', 'Hills'], ['peaks', 'Peaks'], ['mound', 'Mound'], ['valley', 'Valley'], ['flats', 'Flats']];
const Cfg = { gfx: 'high', rapid: false, mode: 'ai', name2: 'Player 2', paint2: 'ember', model2: 'std', autoAim: true, name: 'Player', color: COLORS[0], paint: 'azure', model: 'std', diff: 2, wind: 'breezy', terr: 'random', vol: 10, music: true, sfx: true, musicVol: 60, sfxVol: 100, shake: 100, follow: 'close', hidePanel: true };
try { Object.assign(Cfg, JSON.parse(localStorage.getItem('craterduel.cfg') || '{}')); } catch (e) { }
/* ---- progression: coins, unlocks, rank ---- */
const STARTERS = ['digger', 'mountain', 'bpaint', 'springer', 'shell', 'bertha', 'triple', 'hopper', 'skipper', 'crawler', 'seeker', 'plumb', 'cluster', 'scatter', 'dirtball', 'mud', 'cratering', 'rampart', 'riser', 'dome', 'jets', 'napalm', 'sleet', 'laser'];
const RANKS = [[0, 'Recruit'], [3, 'Gunner'], [8, 'Sergeant'], [15, 'Captain'], [30, 'Major'], [50, 'Colonel'], [80, 'General']];
const RESTOCK_COST = 50, STOCK_N = 15;
