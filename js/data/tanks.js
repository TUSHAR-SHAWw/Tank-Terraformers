'use strict';
// tank models and paints
/* ---- tank models & paints (sold in the shop) ---- */
const MODELS = [
  { id: 'std', name: 'Standard', price: 0, moves: 4, kick: 1, armor: 1, dealt: 1, r: 17, climb: 5, pv: 19, bl: 26, run: 'tracks', trk: [-25, -11, 50, 11, 5.5], wn: 6, wx0: -19, wdx: 7.6, wr: 3.4, wy: -5.5,
    hull: [[-21, -9], [-19, -15], [-13, -18], [11, -18], [24, -11], [22, -8]], tur: { w: 11, base: -17, top: -28 }, bar: { len: 26, w: 6 }, perk: 'Balanced all-rounder with a standard fuel tank.' },
  { id: 'bulldog', name: 'Bulldog', price: 1350, moves: 3, kick: .55, armor: .88, dealt: 1, r: 19, climb: 5, pv: 22, bl: 22, run: 'tracks', trk: [-29, -12.5, 58, 12.5, 6], wn: 7, wx0: -23, wdx: 7.7, wr: 3.6, wy: -6.2,
    hull: [[-26, -10], [-25, -18], [-19, -22], [16, -22], [29, -13], [27, -10]], tur: { w: 14, base: -21, top: -32 }, bar: { len: 22, w: 8.5, brake: 8 }, perk: 'Heavy armour: takes 12% less damage and 45% less knockback. Small fuel tank, and a bigger target.' },
  { id: 'gecko', name: 'Gecko', price: 1200, moves: 6, kick: 1.35, armor: 1, dealt: 1, r: 14, climb: 6, sc: .9, pv: 21, bl: 26, run: 'wheels',
    hull: [[-20, -12], [-17, -17], [-9, -20], [8, -20], [21, -13], [19, -11]], tur: { w: 10, base: -19, top: -29 }, bar: { len: 26, w: 6 }, perk: 'Light scout: big fuel tank and a smaller target, but blasts throw it 35% further.' },
  { id: 'strider', name: 'Strider', price: 1650, moves: 4, kick: 1, armor: 1, dealt: 1, r: 16, climb: 11, pv: 22, bl: 26, run: 'legs',
    hull: [[-17, -11], [-20, -16], [-13, -20], [13, -20], [21, -15], [18, -11]], tur: { w: 10, base: -20, top: -31 }, bar: { len: 26, w: 5.6 }, perk: 'Four-legged walker: climbs steep slopes and ledges (it steps up much taller bumps). Slightly smaller target.' },
  { id: 'howitzer', name: 'Howitzer', price: 1800, moves: 3, kick: .9, armor: 1, dealt: 1.1, r: 18, climb: 5, pv: 24, bl: 40, run: 'tracks', trk: [-25, -11, 50, 11, 5.5], wn: 6, wx0: -19, wdx: 7.6, wr: 3.4, wy: -5.5,
    hull: [[-23, -9], [-22, -14], [-16, -17], [12, -17], [22, -12], [22, -9]], turPoly: [[-13, -17], [-13, -25], [-8, -30], [9, -30], [13, -24], [13, -17]], tur: { w: 13, base: -17, top: -30 }, bar: { len: 40, w: 5.4, brake: 7, sleeve: 13 }, perk: 'Long-barrelled artillery: +10% points on every hit you land. Small fuel tank.' },
  { id: 'hover', name: 'Hoverskiff', price: 1950, moves: 4, kick: .8, armor: 1, dealt: 1, r: 17, climb: 5, noFall: true, pv: 21, pvw: 24.5, bl: 26, run: 'hover',
    hull: [[-25, -9], [-24, -15], [-15, -20], [14, -20], [26, -13], [25, -9]], tur: { w: 10.5, base: -19, top: -29 }, bar: { len: 26, w: 6 }, perk: 'Floats on a cushion of air: no fall damage and 20% less knockback.' }
];
for (const m of MODELS) Object.assign(m, TUNE.models[m.id] || {});
const MODEL_BY_ID = Object.fromEntries(MODELS.map(m => [m.id, m]));
const PAINTS = [
  { id: 'azure', name: 'Azure', c: '#4ad8ff', price: 0 }, { id: 'ember', name: 'Ember', c: '#ff9a4a', price: 0 }, { id: 'mint', name: 'Mint', c: '#7affb0', price: 0 },
  { id: 'bubblegum', name: 'Bubblegum', c: '#ff6aa8', price: 0 }, { id: 'sunbeam', name: 'Sunbeam', c: '#ffd84a', price: 0 }, { id: 'amethyst', name: 'Amethyst', c: '#b08aff', price: 0 },
  { id: 'crimson', name: 'Crimson', c: '#ff4a5a', price: 160 }, { id: 'lime', name: 'Lime', c: '#b6ff4a', price: 160 }, { id: 'lagoon', name: 'Lagoon', c: '#2ad8b8', price: 160 }, { id: 'cobalt', name: 'Cobalt', c: '#4a6aff', price: 180 },
  { id: 'snow', name: 'Snow', c: '#eef3ff', price: 180 }, { id: 'gunmetal', name: 'Gunmetal', c: '#6a7290', price: 180 }, { id: 'desert', name: 'Desert', c: '#c8955a', price: 180 }, { id: 'magenta', name: 'Magenta', c: '#ff3ad8', price: 200 },
  { id: 'gold', name: 'Gold Plate', c: '#ffcf3a', price: 600, fin: 'metal' }, { id: 'chrome', name: 'Chrome', c: '#c8d4e8', price: 560, fin: 'metal' },
  { id: 'jungle', name: 'Jungle Camo', c: '#8aba5a', body: '#5e8a3e', c2: '#3e5e2a', c3: '#8a7a3a', price: 440, fin: 'camo' },
  { id: 'arctic', name: 'Arctic Camo', c: '#cfe8ff', body: '#d4e2ee', c2: '#9ab4cc', c3: '#eef6ff', price: 440, fin: 'camo' },
  { id: 'racer', name: 'Racer', c: '#ff5a5a', body: '#e23a3a', c2: '#ffffff', price: 480, fin: 'stripe' },
  { id: 'hotrod', name: 'Hot Rod', c: '#ff8a2a', body: '#2e2a3a', price: 640, fin: 'flame' },
  { id: 'prism', name: 'Prism', c: '#ff8ad0', body: '#ff6aa8', price: 1000, fin: 'rainbow' },
  { id: 'neon', name: 'Neon Pulse', c: '#3aff9a', body: '#0e1c1a', price: 760, fin: 'neon' },
  { id: 'magma', name: 'Magma', c: '#ff6a2a', body: '#2a1a1c', price: 840, fin: 'lava' },
  { id: 'galaxy', name: 'Galaxy', c: '#a08aff', body: '#1c1448', price: 900, fin: 'galaxy' }
];
const PAINT_BY_ID = Object.fromEntries(PAINTS.map(p => [p.id, p]));
const FIN_NAMES = { metal: 'METALLIC', camo: 'CAMO', stripe: 'STRIPES', flame: 'FLAMES', rainbow: 'ANIMATED', neon: 'NEON GLOW', lava: 'MOLTEN', galaxy: 'COSMIC' };
const swatchCSS = p => {
  const b = p.body || p.c;
  switch (p.fin) {
    case 'metal': return `linear-gradient(135deg,#fff 0%,${p.c} 35%,${shade(p.c, .6)} 70%,#fff 100%)`;
    case 'camo': return `radial-gradient(circle at 30% 30%,${p.c2} 0 26%,transparent 28%),radial-gradient(circle at 70% 65%,${p.c3} 0 28%,transparent 30%),${b}`;
    case 'stripe': return `linear-gradient(90deg,${b} 0 36%,#fff 36% 64%,${b} 64%)`;
    case 'flame': return `linear-gradient(135deg,${b} 42%,#ff7a2a 43% 68%,#ffd04a 69%)`;
    case 'rainbow': return 'conic-gradient(#ff4a4a,#ffd84a,#7aff7a,#4ad8ff,#8a6aff,#ff4aff,#ff4a4a)';
    case 'neon': return `radial-gradient(circle,${b} 52%,${p.c} 58%)`;
    case 'lava': return 'radial-gradient(circle at 40% 60%,#ffd04a 0 12%,#ff5a1a 14% 30%,#2a1a1c 34%)';
    case 'galaxy': return 'radial-gradient(circle at 28% 28%,#ff8ad0 0 9%,transparent 26%),radial-gradient(circle at 72% 70%,#6ad8ff 0 9%,transparent 26%),#1c1448';
  }
  return p.c;
};
