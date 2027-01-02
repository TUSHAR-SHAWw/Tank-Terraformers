'use strict';
// tank previews and the shop
const TICON = {};
function tankIconURL(mid, pid) {
  const key = mid + '|' + pid; if (TICON[key]) return TICON[key];
  const M = MODEL_BY_ID[mid] || MODELS[0], P = PAINT_BY_ID[pid] || PAINTS[0];
  const cv = document.createElement('canvas'); cv.width = cv.height = 192; const c = cv.getContext('2d'); c.scale(2, 2); c.lineCap = 'round'; c.lineJoin = 'round';
  rrect(c, 2, 2, 92, 92, 20); c.fillStyle = lg(c, 0, 0, 0, 96, [[0, '#262d62'], [1, '#0e1233']]); c.fill();
  const g = c.createRadialGradient(48, 92, 4, 48, 92, 76); g.addColorStop(0, hexA(P.c, .5)); g.addColorStop(1, hexA(P.c, 0)); c.fillStyle = g; c.fill();
  c.save(); rrect(c, 2, 2, 92, 92, 20); c.clip();
  c.fillStyle = lg(c, 0, 72, 0, 96, [[0, '#6a4a38'], [1, '#2a1a1a']]); c.fillRect(0, 72, 96, 24); c.fillStyle = '#5ec86a'; c.fillRect(0, 72, 96, 3);
  const ft = { x: 0, y: 0, color: P.c, paint: P, mdl: M, angle: 36, tilt: 0, recoil: 0, face: 1, squash: 0, hurt: 0, tr: 0, active: false, sink: 0 };
  c.translate(40, 74); c.scale(1.28, 1.28); World.tankBody(c, ft, false); c.restore();
  rrect(c, 2, 2, 92, 92, 20); c.strokeStyle = hexA(P.c, .6); c.lineWidth = 2.5; c.stroke();
  rrect(c, 4.5, 4.5, 87, 87, 18); c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 1.5; c.stroke();
  return TICON[key] = cv.toDataURL();
}
let _prev = null;
function drawTankPreview() {
  if (!_prev) _prev = $('#tankPrev'); if (!_prev || $('#title').classList.contains('off') || !$('#store').classList.contains('off')) return;
  const c = _prev.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 264, 168);
  const M = MODEL_BY_ID[Cfg.model] || MODELS[0], P = PAINT_BY_ID[Cfg.paint] || PAINTS[0];
  const ft = { x: 0, y: 0, color: P.c, paint: P, mdl: M, angle: 38 + Math.sin(World.time * 1.2) * 6, tilt: 0, recoil: 0, face: 1, squash: 0, hurt: 0, tr: 0, active: false, sink: 0 };
  c.save(); c.translate(118, 138); c.scale(2.5, 2.5); World.tankBody(c, ft, false); c.restore();
}
const Store = {
  tab: 'weapons',
  open(tab) { SFX.init(); if (tab) this.tab = tab; $('#store').classList.remove('off'); this.render(); },
  close() { const rv = $('#rwReveal'); if (rv) rv.remove(); $('#store').classList.add('off'); updateCoinUI(); SFX.ui(); if (G.st === 'title') buildTitle(); },
  setTab(t) { this.tab = t; SFX.ui(); this.render(); },
  broke(msg) { SFX.deny(); const b = $('#storeBal'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); $('#storeInfo').innerHTML = msg; },
  render() {
    updateCoinUI();
    $$('#storeTabs .chip').forEach(b => b.classList.toggle('on', b.dataset.tab === this.tab));
    $('#sgrid').classList.toggle('small', this.tab === 'paint'); $('#sgrid').classList.toggle('tall', this.tab === 'tanks'); $('#sgrid').classList.toggle('bundles', this.tab === 'bundles');
    $('#btnRestock').textContent = 'New stock · ' + RESTOCK_COST; $('#btnRestock').style.display = this.tab === 'weapons' ? '' : 'none'; $('#btnRandomAd').style.display = this.tab === 'weapons' && CG.canOffer() ? '' : 'none'; $('#btnRestockAd').style.display = this.tab === 'weapons' && CG.canOffer() ? '' : 'none'; this.adBtn();
    $('#btnCoinsAd').style.display = this.tab !== 'weapons' && CG.canOffer() ? '' : 'none';
    if (this.tab === 'paint') return this.renderPaint();
    if (this.tab === 'tanks') return this.renderTanks();
    if (this.tab === 'bundles') return this.renderBundles();
    const own = WEAPONS.filter(w => isOwned(w.id)).length;
    $('#storeSub').textContent = `Rank: ${rankOf()}  ·  ${own}/${WEAPONS.length} weapons unlocked  ·  new stock after every battle`;
    $('#storeInfo').textContent = 'Hover a weapon for details. Bought weapons unlock permanently for your drafts.';
    const g = $('#sgrid'); g.innerHTML = '';
    if (!Save.stock.length) g.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:90px 0;color:var(--mut);font-size:23px">You own every weapon. Legend!</div>';
    for (const id of Save.stock) {
      const wp = WMAP[id], has = isOwned(id), price = priceOf(wp), can = Save.coins >= price, d = document.createElement('div');
      d.className = 'sc' + (has ? ' sold' : ''); d.style.setProperty('--c', wp.color);
      d.innerHTML = `<div class="top"><img src="${iconURL(wp)}"><div><b>${wp.name}</b><em>${wp.cat.toUpperCase()}</em></div></div>
        <div class="bar"><b>POWER</b><i><u style="width:${clamp(wp.pts / 120 * 100, 0, 100)}%"></u></i></div>
        <div class="bar r"><b>BLAST</b><i><u style="width:${clamp(wp.rad / 130 * 100, 3, 100)}%"></u></i></div>
        <button class="buy${has || !can ? ' no' : ''}">${has ? 'OWNED' : '<u class="coin"></u> ' + price}</button>`;
      d.onmouseenter = () => { $('#storeInfo').innerHTML = `<b style="color:${wp.color}">${wp.name}</b> — ${wp.desc}`; };
      d.querySelector('.buy').onclick = () => this.buy(id);
      g.appendChild(d);
    }
    $('#btnRestock').disabled = !lockedPool().length; this.adBtn();
  },
  renderPaint() {
    const g = $('#sgrid'); g.innerHTML = '';
    $('#storeSub').textContent = `Tank paint  ·  ${PAINTS.filter(p => isPaintOwned(p.id)).length}/${PAINTS.length} unlocked  ·  shown on your ${MODEL_BY_ID[Cfg.model].name}`;
    $('#storeInfo').textContent = 'Buy a paint to unlock it for good, then EQUIP it. Finishes (metal, camo, neon, flames…) are the premium ones.';
    const list = PAINTS.slice().sort((a, b) => (a.price === 0) - (b.price === 0));
    for (const p of list) {
      const has = isPaintOwned(p.id), eq = Cfg.paint === p.id, can = Save.coins >= p.price, d = document.createElement('div');
      d.className = 'sc mini' + (has ? ' sold' : '') + (eq ? ' eq' : ''); d.style.setProperty('--c', p.c);
      d.innerHTML = `<div class="top"><img src="${tankIconURL(Cfg.model, p.id)}"><div><b>${p.name}</b><em>${p.fin ? FIN_NAMES[p.fin] : 'SOLID'}</em></div></div>
        <button class="buy${eq || (!has && !can) ? ' no' : ''}">${eq ? 'EQUIPPED' : has ? 'EQUIP' : '<u class="coin"></u> ' + p.price}</button>`;
      d.onmouseenter = () => { $('#storeInfo').innerHTML = `<b style="color:${p.c}">${p.name}</b> — ${p.fin ? 'A ' + FIN_NAMES[p.fin].toLowerCase() + ' finish.' : 'A plain solid colour.'} ${has ? '' : 'Costs ' + p.price + ' coins.'}`; };
      d.querySelector('.buy').onclick = () => { if (has) this.equipPaint(p.id); else this.buyPaint(p.id); };
      g.appendChild(d);
    }
  },
  renderTanks() {
    const g = $('#sgrid'); g.innerHTML = '';
    $('#storeSub').textContent = `Tank models  ·  ${MODELS.filter(m => isModelOwned(m.id)).length}/${MODELS.length} unlocked  ·  each has its own perks and trade-offs`;
    $('#storeInfo').textContent = 'Every model changes how you play. The bot picks a random model too.';
    for (const m of MODELS) {
      const has = isModelOwned(m.id), eq = Cfg.model === m.id, can = Save.coins >= m.price, d = document.createElement('div');
      d.className = 'sc' + (has ? ' sold' : '') + (eq ? ' eq' : ''); d.style.setProperty('--c', PAINT_BY_ID[Cfg.paint].c);
      d.innerHTML = `<div class="top"><img src="${tankIconURL(m.id, Cfg.paint)}"><div><b>${m.name}</b><em>FUEL ${Math.round(m.moves * TUNE.movement.fuelPerMove)} · HIT ${m.r}</em></div></div>
        <div class="stat">${m.perk}</div>
        <button class="buy${eq || (!has && !can) ? ' no' : ''}">${eq ? 'EQUIPPED' : has ? 'EQUIP' : '<u class="coin"></u> ' + m.price}</button>`;
      d.onmouseenter = () => { $('#storeInfo').innerHTML = `<b>${m.name}</b> — ${m.perk}`; };
      d.querySelector('.buy').onclick = () => { if (has) this.equipModel(m.id); else this.buyModel(m.id); };
      g.appendChild(d);
    }
  },
  renderBundles() {
    const g = $('#sgrid'); g.innerHTML = '';
    const ownN = BUNDLES.filter(b => isBundleOwned(b)).length;
    $('#storeSub').textContent = `Weapon bundles  ·  ${ownN}/${BUNDLES.length} owned  ·  each unlocks all three weapons for good`;
    $('#storeInfo').textContent = 'Hover a weapon for details. Each bundle unlocks all three weapons permanently for your drafts.';
    for (const b of BUNDLES) {
      const has = isBundleOwned(b), can = Save.coins >= b.price, total = bundleValue(b), col = bundleColor(b), d = document.createElement('div');
      d.className = 'bc' + (has ? ' sold' : ''); d.style.setProperty('--c', col);
      d.innerHTML = `<div class="bhead"><b>${b.name}</b><em>${has ? 'OWNED' : `<s>${total}</s> <u class="coin"></u> ${b.price}`}</em></div>
        <div class="bweap">${b.weapons.map(id => { const wp = WMAP[id]; return `<div class="bw" data-id="${id}" style="--c:${wp.color}"><img src="${iconURL(wp)}"><span>${wp.name}</span></div>`; }).join('')}</div>
        <button class="buy${has || !can ? ' no' : ''}">${has ? 'OWNED' : `<u class="coin"></u> ${b.price}`}</button>`;
      d.onmouseenter = () => { $('#storeInfo').innerHTML = `<b style="color:${col}">${b.name}</b> — three weapons for ${b.price} coins (worth ${total}).`; };
      d.querySelectorAll('.bw').forEach(el => { const wp = WMAP[el.dataset.id], show = () => { $('#storeInfo').innerHTML = `<b style="color:${wp.color}">${wp.name}</b> — ${wp.desc}`; }; el.onmouseenter = show; el.onclick = show; });
      d.querySelector('.buy').onclick = () => this.buyBundle(b);
      g.appendChild(d);
    }
    g.scrollTop = 0;
    $('#btnRestock').disabled = !lockedPool().length; this.adBtn();
  },
  buyBundle(b) {
    if (isBundleOwned(b)) return;
    if (Save.coins < b.price) return this.broke(`<b style="color:#ff8a9a">Not enough coins</b> — you need ${b.price - Save.coins} more for the ${b.name}. Win battles to earn them.`);
    Save.coins -= b.price; for (const id of b.weapons) if (!Save.owned.includes(id)) Save.owned.push(id);
    persist(); SFX.pick(); SFX.hit(false); this.render();
    $('#storeInfo').innerHTML = `<b style="color:${bundleColor(b)}">${b.name}</b> unlocked! All three weapons are now in your weapon draft.`;
    this.revealBundle(b);
  },
  revealBundle(b) {   // the "unlocked" window after buying a bundle: all three weapons in one card
    const old = $('#rwReveal'); if (old) old.remove();
    const d = document.createElement('div'); d.id = 'rwReveal'; d.style.setProperty('--c', bundleColor(b));
    d.innerHTML = `<div class="rv bundle"><small>3 NEW WEAPONS UNLOCKED</small><b class="bt">${b.name}</b><div class="bl">${b.weapons.map(id => { const wp = WMAP[id]; return `<div class="br" style="--c:${wp.color}"><img src="${iconURL(wp)}"><div><b>${wp.name}</b><em>${wp.cat.toUpperCase()}</em><p>${wp.desc}</p></div></div>`; }).join('')}</div><button class="big">AWESOME!</button></div>`;
    d.onclick = e => { if (e.target === d || e.target.tagName === 'BUTTON') { d.remove(); SFX.ui(); } };
    $('#store .frame').appendChild(d); SFX.pick();
  },
  equipPaint(id) { Cfg.paint = id; Cfg.color = PAINT_BY_ID[id].c; saveCfg(); SFX.pick(); this.render(); },
  equipModel(id) { Cfg.model = id; saveCfg(); SFX.pick(); this.render(); },
  buyPaint(id) { const p = PAINT_BY_ID[id]; if (Save.coins < p.price) return this.broke(`<b style="color:#ff8a9a">Not enough coins</b> — you need ${p.price - Save.coins} more.`); Save.coins -= p.price; Save.paints.push(id); persist(); SFX.hit(false); this.equipPaint(id); $('#storeInfo').innerHTML = `<b style="color:${p.c}">${p.name}</b> unlocked and equipped!`; },
  buyModel(id) { const m = MODEL_BY_ID[id]; if (Save.coins < m.price) return this.broke(`<b style="color:#ff8a9a">Not enough coins</b> — you need ${m.price - Save.coins} more.`); Save.coins -= m.price; Save.models.push(id); persist(); SFX.hit(false); this.equipModel(id); $('#storeInfo').innerHTML = `<b>${m.name}</b> unlocked and equipped!`; },
  buy(id) {
    const wp = WMAP[id]; if (isOwned(id)) return; const price = priceOf(wp);
    if (Save.coins < price) return this.broke(`<b style="color:#ff8a9a">Not enough coins</b> — you need ${price - Save.coins} more. Win battles to earn them.`);
    Save.coins -= price; Save.owned.push(id); persist(); SFX.pick(); SFX.hit(false); this.render();
    $('#storeInfo').innerHTML = `<b style="color:${wp.color}">${wp.name}</b> unlocked! It is now available in your weapon draft.`;
  },
  refresh() {
    if (!lockedPool().length) return;
    if (Save.coins < RESTOCK_COST) return this.broke(`<b style="color:#ff8a9a">Not enough coins</b> — a new stock costs ${RESTOCK_COST}.`);
    Save.coins -= RESTOCK_COST; restock(); SFX.pick(); this.render(); $('#storeInfo').textContent = 'Fresh stock delivered.';
  },
  // the free-stock ad button: normal label, countdown while its cooldown runs, or a notice when an ad blocker is on
  adBtn() {
    const c = $('#btnCoinsAd');
    if (CG.adblock) { clearInterval(c._cd); c.disabled = true; c.textContent = 'Free coins (blocked by ad blocker)'; }
    else CG.rwBind(c, 'coins', `+${AD_COINS} coins (ad)`, 'Free coins', () => true);
    const b = $('#btnRestockAd'), r = $('#btnRandomAd');
    if (CG.adblock) { clearInterval(b._cd); b.disabled = true; b.textContent = 'Free stock (blocked by ad blocker)'; clearInterval(r._cd); r.disabled = true; r.textContent = 'Random weapon (blocked by ad blocker)'; }
    else { CG.rwBind(b, 'restock', 'Free stock (ad)', 'Free stock', () => lockedPool().length > 0); CG.rwBind(r, 'randomWeapon', 'Unlock a random weapon (ad)', 'Random weapon', () => lockedPool().length > 0); }
  },
  reveal(wp) {   // big "you got this weapon" card after the random-weapon ad
    const old = $('#rwReveal'); if (old) old.remove();
    const d = document.createElement('div'); d.id = 'rwReveal'; d.style.setProperty('--c', wp.color);
    d.innerHTML = `<div class="rv"><small>NEW WEAPON UNLOCKED</small><img src="${iconURL(wp)}"><b>${wp.name}</b><em>${wp.cat.toUpperCase()}</em><p>${wp.desc}</p><button class="big">AWESOME!</button></div>`;
    d.onclick = e => { if (e.target === d || e.target.tagName === 'BUTTON') { d.remove(); SFX.ui(); } };
    $('#store .frame').appendChild(d); SFX.pick();
  },
  randomWeaponAd() {   // rewarded ad: one watched ad = one random locked weapon, unlocked for good (same cooldown rules as the free-stock ad)
    if (!lockedPool().length) return;
    CG.rewarded(() => {
      const pool = lockedPool(); if (!pool.length) return;
      const id = pool[(Math.random() * pool.length) | 0], wp = WMAP[id];
      Save.owned.push(id); Save.stock = [id, ...Save.stock.filter(x => x !== id)].slice(0, Math.max(STOCK_N, 1));   // show it first in the shop (as OWNED)
      persist(); SFX.hit(false); this.render();
      $('#storeInfo').innerHTML = `<b style="color:${wp.color}">${wp.name}</b> unlocked! You won it by watching the ad. It is now available in your weapon draft.`;
      this.reveal(wp);
    },
      code => { if (code === 'cooldown' || code === 'busy') this.adBtn(); else if (code === 'adsDisabled' || code === 'adblock') { this.render(); $('#storeInfo').textContent = code === 'adblock' ? 'Ads are blocked by your ad blocker, so the random weapon is unavailable.' : ''; } else $('#storeInfo').textContent = 'No ad available right now. Try again in a moment.'; }, 'randomWeapon');
  },
  coinsAd() {   // rewarded ad: a few coins towards the next tank or paint
    CG.rewarded(() => { Save.coins += AD_COINS; Save.earned += AD_COINS; persist(); SFX.pick(); this.render(); $('#storeInfo').textContent = `+${AD_COINS} coins. Thanks for watching!`; },
      code => { if (code === 'cooldown' || code === 'busy') this.adBtn(); else $('#storeInfo').textContent = 'No ad available right now. Try again in a moment.'; }, 'coins');
  },
  refreshAd() {   // rewarded ad: a free restock
    if (!lockedPool().length) return;
    CG.rewarded(() => { restock(); SFX.pick(); this.render(); $('#storeInfo').textContent = 'Fresh stock delivered. Thanks for watching!'; },
      code => { if (code === 'cooldown' || code === 'busy') this.adBtn(); else if (code === 'adsDisabled' || code === 'adblock') { this.render(); $('#storeInfo').textContent = code === 'adblock' ? 'Ads are blocked by your ad blocker, so free stock is unavailable.' : ''; } else $('#storeInfo').textContent = 'No ad available right now. Try again in a moment.'; }, 'restock');
  }
};
const AD_COINS = 50;
const closeStore = () => Store.close();
function countUp(n) { const el = $('#rCoinN'); if (!el) return; const t0 = performance.now(); SFX.hit(true); const step = now => { const k = Math.min(1, (now - t0) / 900); el.textContent = Math.round(n * k); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
