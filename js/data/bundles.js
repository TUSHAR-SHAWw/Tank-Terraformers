'use strict';
// the ten weapon bundles sold in the shop (Bundles tab): name, the three weapons, the price in coins
/* =====================================================================
   Bundles: the new weapons are sold only in their bundle, never in the normal weapon stock or the random-weapon ad.
   Buying a bundle adds all three weapon ids to Save.owned, so existing saves keep working.
   Load after the weapon files (it tags each weapon with its bundle) and before save.js / store.js / draft.js.
   ===================================================================== */
const BUNDLES = [
  { id: 'inferno',    name: 'Inferno Pack',    price: 1480, weapons: ['firewall', 'fuelspill', 'volcano'] },
  { id: 'tempest',    name: 'Tempest Pack',    price: 1560, weapons: ['windanchor', 'balllightning', 'thunderhead'] },
  { id: 'demolition', name: 'Demolition Pack', price: 1480, weapons: ['sticky', 'bunkerbuster', 'faultline'] },
  { id: 'orbit',      name: 'Orbit Pack',      price: 1520, weapons: ['echo', 'swap', 'triplebeam'] },
  { id: 'foundry',    name: 'Foundry Pack',    price: 1560, weapons: ['molten', 'ironrain', 'steelstorm'] },
  { id: 'quake',      name: 'Quake Pack',      price: 1520, weapons: ['tether', 'sinkhole', 'loanshot'] },
  { id: 'nova',       name: 'Nova Pack',       price: 1560, weapons: ['sunspot', 'plasmaarc', 'supernova'] },
  { id: 'venom',      name: 'Venom Pack',      price: 1480, weapons: ['mirrorwall', 'toxicbloom', 'corrosionmine'] },
  { id: 'mirage',     name: 'Mirage Pack',     price: 1480, weapons: ['cloakshell', 'decoybeacon', 'phaseshift'] },
  { id: 'skyfall',    name: 'Skyfall Pack',    price: 1560, weapons: ['bountymark', 'glidebomb', 'skyhook'] },
  { id: 'gambit',     name: 'Gambit Pack',     price: 1560, weapons: ['overcharge', 'thornguard', 'siphon'] },
];
const BUNDLE_BY_ID = {};
for (const b of BUNDLES) { BUNDLE_BY_ID[b.id] = b; for (const id of b.weapons) if (WMAP[id]) WMAP[id].bundle = b.id; }
const isBundleOwned = b => b.weapons.every(isOwned);
const bundleValue = b => b.weapons.reduce((s, id) => s + ((WMAP[id] && WMAP[id].price) || 0), 0);
const bundleColor = b => (WMAP[b.weapons[0]] || {}).color || '#ffd45a';
