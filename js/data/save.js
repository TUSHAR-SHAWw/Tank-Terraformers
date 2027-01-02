'use strict';
// save data, coins, unlocks
const Save = { coins: TUNE.economy.startCoins, owned: [], stock: [], wins: 0, matches: 0, earned: 0, coachDraft: false, coachBattle: false, coachPractice: false, paints: [], models: [], giftV2: false };
const SAVE0 = JSON.stringify(Save);   // factory defaults (CG.loadFrom starts from these)
const SAVE_KEY = 'craterduel.save', CFG_KEY = 'craterduel.cfg';
try { Object.assign(Save, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) { }
/* Where progress lives: on CrazyGames the SDK data module (guests and logged-in players alike, see CG.startSave); anywhere else the browser's localStorage.
   CG lives in boot.js, so while this file loads the lookup fails and the browser store is used. */
const putSave = (k, v) => { let sdk = false; try { sdk = CG.on && CG.useStore; } catch (e) { } if (sdk) CG.store(k, v); else { try { localStorage.setItem(k, v); } catch (e) { } } };
let SAVE_QUIET = true;   // no writes during the first load: on CrazyGames the real save is only known after CG.init, and an early write would plant a fake local save
const persist = () => { if (!SAVE_QUIET) putSave(SAVE_KEY, JSON.stringify(Save)); };
const isOwned = id => STARTERS.includes(id) || Save.owned.includes(id);
const isPaintOwned = id => { const p = PAINT_BY_ID[id]; return !!p && (p.price === 0 || Save.paints.includes(id)); };
const isModelOwned = id => { const m = MODEL_BY_ID[id]; return !!m && (m.price === 0 || Save.models.includes(id)); };
const priceOf = wp => { if (wp.price != null) return wp.price; const P = TUNE.economy.weaponPrice; return Math.round((P.base + wp.ai.val * P.perAiValue + wp.rad * P.perRadius) * P.scale / P.round) * P.round; };
const rankOf = () => { let r = RANKS[0][1]; for (const [w, n] of RANKS) if (Save.wins >= w) r = n; return r; };
const lockedPool = () => WEAPONS.filter(w => !isOwned(w.id) && !w.bundle).map(w => w.id);   // bundle weapons are never in normal stock or the random-weapon ad
function restock() {
  const p = lockedPool(); for (let i = p.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0;[p[i], p[j]] = [p[j], p[i]]; }
  Save.stock = p.slice(0, STOCK_N); persist();
}
function initSave(cfgStr) {   // cfgStr: the saved settings text when it did not come from the browser (CrazyGames data module)
  Save.owned = Save.owned.filter(id => WMAP[id]); Save.stock = (Save.stock || []).filter(id => WMAP[id] && !WMAP[id].bundle); if (!Save.stock.length) restock();
  Save.paints = (Save.paints || []).filter(id => PAINT_BY_ID[id]); Save.models = (Save.models || []).filter(id => MODEL_BY_ID[id]);
  let raw = {}; try { raw = JSON.parse(cfgStr != null ? cfgStr : (localStorage.getItem(CFG_KEY) || '{}')); } catch (e) { }
  if (!raw.paint && raw.color) { const m = PAINTS.find(p => p.c === raw.color && p.price === 0); if (m) Cfg.paint = m.id; }
  if (!isPaintOwned(Cfg.paint)) Cfg.paint = 'azure'; if (!isModelOwned(Cfg.model)) Cfg.model = 'std'; if (!isPaintOwned(Cfg.paint2)) Cfg.paint2 = 'ember'; if (!isModelOwned(Cfg.model2)) Cfg.model2 = 'std'; if (Cfg.mode !== 'pvp' && Cfg.mode !== 'practice') Cfg.mode = 'ai'; Cfg.color = PAINT_BY_ID[Cfg.paint].c;
  persist();
}
initSave(); SAVE_QUIET = false;
function updateCoinUI() { const a = $('#coinTxt'), b = $('#rankTxt'), c = $('#storeCoin'); if (a) a.textContent = Save.coins; if (b) b.textContent = rankOf(); if (c) c.textContent = Save.coins; }
