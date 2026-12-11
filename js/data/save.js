'use strict';
// save data, coins, unlocks
const Save = { coins: 0, owned: [], stock: [], wins: 0, matches: 0, earned: 0, coachDraft: false, coachBattle: false, coachPractice: false, paints: [], models: [], giftV2: false };
try { Object.assign(Save, JSON.parse(localStorage.getItem('craterduel.save') || '{}')); } catch (e) { }
const persist = () => { try { localStorage.setItem('craterduel.save', JSON.stringify(Save)); } catch (e) { } };
const isOwned = id => STARTERS.includes(id) || Save.owned.includes(id);
const isPaintOwned = id => { const p = PAINT_BY_ID[id]; return !!p && (p.price === 0 || Save.paints.includes(id)); };
const isModelOwned = id => { const m = MODEL_BY_ID[id]; return !!m && (m.price === 0 || Save.models.includes(id)); };
const priceOf = wp => Math.round((90 + wp.ai.val * 3.2 + wp.rad * .6) / 10) * 10;
const rankOf = () => { let r = RANKS[0][1]; for (const [w, n] of RANKS) if (Save.wins >= w) r = n; return r; };
const lockedPool = () => WEAPONS.filter(w => !isOwned(w.id)).map(w => w.id);
function restock() {
  const p = lockedPool(); for (let i = p.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0;[p[i], p[j]] = [p[j], p[i]]; }
  Save.stock = p.slice(0, STOCK_N); persist();
}
(function initSave() {
  Save.owned = Save.owned.filter(id => WMAP[id]); Save.stock = (Save.stock || []).filter(id => WMAP[id]); if (!Save.stock.length) restock();
  Save.paints = (Save.paints || []).filter(id => PAINT_BY_ID[id]); Save.models = (Save.models || []).filter(id => MODEL_BY_ID[id]);
  let raw = {}; try { raw = JSON.parse(localStorage.getItem('craterduel.cfg') || '{}'); } catch (e) { }
  if (!raw.paint && raw.color) { const m = PAINTS.find(p => p.c === raw.color && p.price === 0); if (m) Cfg.paint = m.id; }
  if (!isPaintOwned(Cfg.paint)) Cfg.paint = 'azure'; if (!isModelOwned(Cfg.model)) Cfg.model = 'std'; if (!isPaintOwned(Cfg.paint2)) Cfg.paint2 = 'ember'; if (!isModelOwned(Cfg.model2)) Cfg.model2 = 'std'; if (Cfg.mode !== 'pvp' && Cfg.mode !== 'practice') Cfg.mode = 'ai'; Cfg.color = PAINT_BY_ID[Cfg.paint].c;
  persist();
})();
function updateCoinUI() { const a = $('#coinTxt'), b = $('#rankTxt'), c = $('#storeCoin'); if (a) a.textContent = Save.coins; if (b) b.textContent = rankOf(); if (c) c.textContent = Save.coins; }
