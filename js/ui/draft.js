'use strict';
// weapon draft screen
/* ---------------------------------------------------------------- shop */
const Shop = {
  pool: [], picks: [[], []], turn: 0, N: 10, lock: false, final: false,
  open() {
    Draft.reset(); this.N = Cfg.vol; this.pool = WEAPONS.map(w => w.id); this.picks = [[], []]; this.turn = 0; this.lock = false; this.final = false; this.autoRun = false;
    $('#shop').classList.remove('off'); $('#btnStart').disabled = true; $('#btnAuto').disabled = false;
    const g = $('#grid'); g.innerHTML = '';
    const sorted = WEAPONS.slice().sort((a, b) => (isOwned(b.id) - isOwned(a.id)) || a.name.localeCompare(b.name));   // unlocked first, then A-Z
    g.scrollTop = 0;
    for (const wp of sorted) {
      const d = document.createElement('div'); d.className = 'gc'; d.dataset.id = wp.id; d.style.setProperty('--c', wp.color);
      d.innerHTML = `<img src="${iconURL(wp)}"><span>${wp.name}</span>`;
      const own = isOwned(wp.id); if (!own) { d.classList.add('lock'); d.insertAdjacentHTML('beforeend', '<i class="lk">LOCKED</i>'); }
      d.onclick = () => this.cardClick(wp.id);
      d.onmouseenter = () => { const lock = wp.bundle ? `Locked. Comes in the ${BUNDLE_BY_ID[wp.bundle].name} in the Shop (${BUNDLE_BY_ID[wp.bundle].price} coins for all three weapons).` : `Locked. Buy it in the Shop (${priceOf(wp)} coins).`; $('#info').innerHTML = tipHTML(wp) + (own ? '' : `<p style="color:#ffc23a;margin:6px 0 0">${lock}</p>`); };
      g.appendChild(d);
    }
    $('#info').innerHTML = '<h4>Pick your weapons</h4><p style="color:var(--mut);margin:6px 0 0;line-height:1.4">Hover a weapon for details. Each weapon is single-use, and you must fire every weapon you draft. Take turns picking with the opponent.</p>';
    this.pvpLabels(); this.render();
  },
  who() { return this.turn % 2; },
  done() { return this.picks[0].length >= this.N && this.picks[1].length >= this.N; },
  cardClick(id) { if (G.pvp) { this.pvpPick(id); return; } if (this.final && this.picks[0].includes(id)) this.swapOut(id); else this.humanPick(id); },
  /** 2-player draft: players alternate; picks stay unique until the unlocked weapons run out, then duplicates are allowed (never a second copy for the same player) */
  pvpPick(id) {
    if (this.lock || this.autoRun || this.done() || G.st !== 'shop') return; SFX.init();
    const who = this.who(), say = h => { $('#shopStatus').innerHTML = h; };
    if (!isOwned(id)) { SFX.deny(); say('<b>Locked</b>: buy it in the Shop with coins'); return; }
    if (this.pool.some(isOwned)) { if (!this.pool.includes(id)) { SFX.deny(); say('<b>Already taken</b>'); return; } this.add(who, id); }
    else { if (this.picks[who].includes(id)) { SFX.deny(); say('<b>You already have that one</b>'); return; } this.add(who, id, true); }
  },
  /** 2-player auto-pick: one weapon for whoever's turn it is (unique while any unlocked weapon is left, then a duplicate they don't own yet) */
  pvpAuto() {
    if (!G.pvp || this.lock || this.done() || G.st !== 'shop') return; SFX.init();
    const who = this.who(), mine = this.picks[who], fresh = this.pool.filter(isOwned);
    const cand = fresh.length ? fresh : WEAPONS.map(w => w.id).filter(id => isOwned(id) && !mine.includes(id));
    if (!cand.length) return;
    this.add(who, Draft.pick(cand, mine, who, 18), !fresh.length);
  },
  /** 2-player: fill every remaining pick for both players */
  pvpAutoAll() {
    if (!G.pvp || this.autoRun || this.lock || this.done()) return; this.autoRun = true;
    const step = () => { if (G.st !== 'shop' || !G.pvp || this.done()) { this.autoRun = false; return; } this.pvpAuto(); setTimeout(step, 170); };
    step();
  },
  pvpLabels() {
    const pv = G.pvp, [a, b] = G.tanks;
    $('#myTitle').textContent = pv ? a.name.toUpperCase() : 'YOUR ARSENAL'; $('#opTitle').textContent = pv ? b.name.toUpperCase() : 'OPPONENT';
    $('#myTitle').style.color = pv ? a.color : ''; $('#opTitle').style.color = pv ? b.color : '';
    $('#btnAuto').textContent = pv ? 'Auto-pick' : 'Auto-fill my picks'; $('#btnAutoAll').classList.toggle('off', !pv);
  },
  /** after the draft is complete you can still change your mind: click a weapon in your arsenal to swap it out */
  swapOut(id) { if (!this.final || G.st !== 'shop') return; const i = this.picks[0].indexOf(id); if (i < 0) return; this.picks[0].splice(i, 1); this.pool.push(id); SFX.tick(); $('#btnStart').disabled = true; this.render(); },
  swapIn(id) { if (this.picks[0].length >= this.N || !this.pool.includes(id)) return; this.pool.splice(this.pool.indexOf(id), 1); this.picks[0].push(id); SFX.pick(); $('#btnStart').disabled = this.picks[0].length < this.N; this.render(); },
  humanPick(id) { if (!isOwned(id)) { SFX.deny(); $('#shopStatus').innerHTML = '<b>Locked</b>: buy it in the Shop with coins'; return; } if (this.final) { SFX.init(); this.swapIn(id); return; } if (this.lock || this.who() !== 0 || this.done()) return; SFX.init(); this.add(0, id); },
  add(who, id, shared) {
    if (!shared && !this.pool.includes(id)) return;
    if (!shared) this.pool.splice(this.pool.indexOf(id), 1); this.picks[who].push(id); this.turn++; SFX.pick(); this.render();
    if (this.done()) { $('#btnStart').disabled = false; this.final = true; this.lock = true; this.render(); return; }
    if (!G.pvp && this.who() === 1) { this.lock = true; setTimeout(() => { if (G.st !== 'shop') return; const need = this.N - this.picks[0].length, own = this.pool.filter(isOwned);
      // the bot only uses weapons that are unlocked (never locked ones). If the unlocked ones left are needed by the player, the bot takes a copy instead of one of theirs
      if (own.length > need) this.add(1, AI.draft(G.tanks[1], own, this.picks[1]));
      else { const copies = WEAPONS.filter(w => isOwned(w.id) && !this.picks[1].includes(w.id)).map(w => w.id); if (copies.length) this.add(1, AI.draft(G.tanks[1], copies, this.picks[1]), true); else this.add(1, AI.draft(G.tanks[1], this.pool, this.picks[1])); }
      this.lock = false; this.render(); }, 650); }
  },
  /** Instant draft vs the bot: fills both arsenals in one go (no waiting) so PLAY reaches the battle in a single click. Same pick rules as the manual draft. */
  quick() {
    let guard = 0;
    while (!this.done() && guard++ < 200) {
      const who = this.who(), mine = this.picks[who], need = this.N - this.picks[0].length; let id, shared = false;
      if (who === 0) {
        let c = this.pool.filter(isOwned);
        if (!c.length) { c = WEAPONS.map(w => w.id).filter(i => isOwned(i) && !mine.includes(i)); shared = true; }
        if (!c.length) break;
        id = Draft.pick(c, mine, 0, 18);
      } else {
        const own = this.pool.filter(isOwned);
        if (own.length > need) id = AI.draft(G.tanks[1], own, mine);
        else { const copies = WEAPONS.filter(w => isOwned(w.id) && !mine.includes(w.id)).map(w => w.id); if (copies.length) { id = AI.draft(G.tanks[1], copies, mine); shared = true; } else id = AI.draft(G.tanks[1], this.pool, mine); }
      }
      if (!shared) { const i = this.pool.indexOf(id); if (i < 0) break; this.pool.splice(i, 1); }
      mine.push(id); this.turn++;
    }
  },
  auto() {
    if (G.pvp) { this.pvpAuto(); return; }
    SFX.init();
    if (this.final) { while (this.picks[0].length < this.N) { const c = this.pool.filter(isOwned); if (!c.length) break; this.swapIn(Draft.pick(c, this.picks[0], 0, 18)); } return; }   // refill the empty slots after a swap
    if (this.lock) return;
    const take = () => { if (this.who() !== 0 || this.done()) return false; this.add(0, Draft.pick(this.pool.filter(isOwned), this.picks[0], 0, 18)); return true; };
    // fill the player's remaining picks quickly, letting the AI answer between picks
    const step = () => { if (G.st !== 'shop' || this.done() || this.final) return; if (this.who() === 0) take(); setTimeout(step, 780); };
    step();
  },
  render() {
    const mine = this.picks[0], theirs = this.picks[1];
    const pv = G.pvp, w = this.who(), copy = pv && !this.final && !this.pool.some(isOwned);
    $$('#grid .gc').forEach(d => { const id = d.dataset.id; d.classList.toggle('mine', mine.includes(id)); d.classList.toggle('theirs', theirs.includes(id)); d.classList.toggle('canpick', copy && isOwned(id) && !this.picks[w].includes(id)); });
    $('#grid').classList.toggle('wait', !pv && !this.final && w !== 0); $('#grid').classList.toggle('swap', !pv && this.final);
    if (this.final && !pv) $('#btnAuto').disabled = mine.length >= this.N;
    if (pv) $('#btnAuto').disabled = $('#btnAutoAll').disabled = this.final;
    const slots = (el, arr) => { el.innerHTML = ''; for (let i = 0; i < this.N; i++) { const s = document.createElement('div'); s.className = 'slot' + (arr[i] ? ' f' : ''); if (arr[i]) { s.innerHTML = `<img src="${iconURL(WMAP[arr[i]])}">`; s.title = WMAP[arr[i]].name; if (this.final && !pv && arr === mine) { s.classList.add('swap'); s.title += ' (click to swap out)'; s.onclick = () => this.swapOut(arr[i]); } } el.appendChild(s); } };
    slots($('#mySlots'), mine); slots($('#opSlots'), theirs);
    $('#myCnt').textContent = `${mine.length}/${this.N}`; $('#opCnt').textContent = `${theirs.length}/${this.N}`;
    if (pv) { const t = G.tanks[w]; $('#shopStatus').innerHTML = this.final ? 'Draft complete. <b>Press START BATTLE</b>' : `<b style="color:${t.color}">${esc(t.name)}</b>, your pick` + (copy ? ' <span style="color:var(--mut)">(duplicates allowed now)</span>' : ''); }
    else $('#shopStatus').innerHTML = this.final ? (mine.length >= this.N ? 'Draft complete. <b>Click a weapon in your arsenal to swap it</b>, or start the battle' : '<b>Pick a replacement</b> for the empty slot') : this.who() === 0 ? '<b>Your pick</b> — choose a weapon' : 'Opponent is choosing…';
  }
};
