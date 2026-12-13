'use strict';
// GAME CONFIG (TUNE): every game-wide number (physics, wind, movement, score, AI, blast rules, economy, match defaults, ranks)
/* =====================================================================
   GAME CONFIG: every game-wide knob in one place. Edit numbers only; reload the page to test.
   Per-weapon numbers (damage, blast size, knockback, price, starters, on/off) live in weapon-config.js.
   Tank models: override them in `models` at the bottom (or edit data/tanks.js).
   Saved games keep their own settings: after changing `match` defaults, clear the site data (or use a private window) to see them on a fresh start.
   ===================================================================== */
const TUNE = {
  /* ---- physics ---------------------------------------------------- */
  physics: {
    gravity: 520,            // downward pull on shells. Higher = flatter, faster-dropping shots
    powerSpeed: 10.5,        // muzzle speed per 1 power. Higher = shots travel further
    windForce: 8,            // how hard wind pushes shells (was 3.2: too subtle). 0 = wind has no effect on flight
    tankGravity: 1.15        // downward pull on a tank in the air (x the shell gravity above): falling, Rocket Hop, knock-backs
  },

  /* ---- wind strength per Wind setting (max wind value; 0 = none) ----- */
  wind: { off: 0, breezy: 3.5, gale: 7, chaotic: 10 },   // lighter than before (was 5 / 10 / 15)

  /* ---- driving (hold A / D or the arrow buttons; fuel is spent by distance) ---- */
  movement: {
    fuelPerMove: 28,         // fuel units (= px of travel) per "move" in the tank table. Standard tank: 4 moves x 28 = 112 px
    speed: 85,               // drive speed in px per second
    slopeBoost: 6,           // extra px a tank may step up/down per px travelled (higher = climbs crater rims and rough edges more easily)
    smoothing: 16,           // how fast the sprite eases over bumps (higher = snappier, lower = floatier)
    aiStepPx: 14             // the bot considers drive distances in multiples of this many px
  },

  /* ---- scoring / damage ------------------------------------------- */
  score: {
    damage: 1,               // multiplier on ALL points you score against the enemy (1 = normal)
    selfDamage: 1,           // multiplier on points lost to your own shots (0 = no self-damage)
    highGroundBonus: 1.2,    // multiplier when the shooter is above the target
    highGroundHeight: 45,    // how many px higher the shooter must be for that bonus
    fallStart: 45,           // knock-off fall must be longer than this (px) to hurt
    fallDivisor: 3.2,        // points = (drop - fallStart) / this. Higher = softer fall damage
    fallMax: 50              // cap on fall-damage points
  },

  /* ---- AI skill per difficulty (index = difficulty, lowest first) -----
     sdA / sdP : random aim error in angle / power (lower = more accurate)
     windErr   : how badly it misreads wind (0 = perfect)
     moveP     : chance it repositions before shooting (0-1)
     top       : picks randomly among its best N shots (1 = always the best)      */
  aiLevels: [
    { name: 'Rookie',  sdA: 8,   sdP: 12,  windErr: .6,  moveP: .12, top: 4, minHits: 2, blurb: 'Wild shots, but always lands a couple.' },
    { name: 'Gunner',  sdA: 4.2, sdP: 6.5, windErr: .35, moveP: .3,  top: 3, minHits: 2, blurb: 'Gets close, misjudges wind.' },
    { name: 'Veteran', sdA: 1.8, sdP: 3,   windErr: .15, moveP: .55, top: 2, minHits: 3, blurb: 'Solid aim, smart weapons.' },
    { name: 'Ace',     sdA: .9,  sdP: 1.5, windErr: .05, moveP: .85, top: 2, minHits: 4, blurb: 'Precise and mobile.' },
    { name: 'Legend',  sdA: .3,  sdP: .6,  windErr: 0,   moveP: 1,   top: 1, minHits: 5, blurb: 'Nearly flawless.' }
  ],

  /* ---- bot brains (all difficulties) --------------------------------
     minHits (per level above) : the bot is GUARANTEED to land at least this many solid hits per match.
                                 It "locks on" for a shot at a random moment, and always once its remaining
                                 damage weapons equal the hits it still owes. (0 = no guarantee)
     minHitShare : cap on the guarantee as a share of Volleys Each (so a 5-volley match owes fewer hits)
     minHitPts   : points a volley must score to count as a solid hit
     lockNoise   : aim error multiplier on a lock-on shot (lower = more accurate)
     lockMaxDeg  : hard cap on angle error (degrees) for a lock-on shot
     learnStep   : after each miss the bot trims its aim error by this fraction (it "walks shots in")
     learnFloor  : the bot never gets better than this fraction of its normal error from learning alone */
  ai: { minHitShare: .3, minHitPts: 12, lockNoise: .1, lockMaxDeg: .7, lockMaxPow: 1, learnStep: .12, learnFloor: .45 },

  /* ---- adaptive difficulty (bot gets better when it is being crushed) -- */
  adaptive: {
    enabled: true,
    step1: 80,               // bot trails by this many points -> +1 level
    step2: 150,              // bot trails by this many points -> +2 levels
    reset: 50,               // gap falls under this -> boost removed
    max: 2                   // never more than this many levels above the chosen difficulty
  },

  /* ---- coin rewards at the end of a match ------------------------- */
  rewards: {
    base: .8,                // reward multiplier at difficulty 0...
    perLevel: .25,           // ...plus this per difficulty step
    pointsDivisor: 4,        // coins from points = your score / this
    winBonus: 100, drawBonus: 40, loseBonus: 20
  },

  /* ---- how a blast turns into points and knockback (every explosion uses these) ----
     A tank inside the blast scores:  weapon points x falloff x terrain cover x (point-blank bonus)            */
  blast: {
    falloffPower: .8,        // damage drops with distance from the centre as (1 - distance/reach) ^ this. Lower = damage stays high further out, higher = only the centre hurts
    directHitMin: .85,       // a shell that hits the tank itself scores at least this share of full points
    pointBlankRange: .8,     // "point blank" = blast centre closer than this x the tank's radius...
    pointBlankBonus: 1.12,   // ...and the points are multiplied by this
    terrainShield: 55,       // px of dirt between blast and tank that fully cancels the damage (less dirt = partly shielded)
    terrainShieldMin: .12,   // even behind a lot of dirt the tank still takes at least this share
    defaultKick: .5,         // knockback of a blast that does not set its own
    kickForce: 300,          // launch speed per point of knockback. Higher = tanks fly further
    kickMax: 520             // cap on launch speed
  },

  /* ---- Rocket Hop landing stomp ------------------------------------ */
  stomp: {
    range: 110,              // the stomp only happens when the landing is within this many px of the enemy
    radius: 62,              // blast size (the Rocket Hop weapon's radius multiplier also applies)
    points: 50,              // points scored
    kick: .9,                // knockback
    carve: .45               // crater size as a share of the radius
  },

  /* ---- match defaults and options (title screen) --------------------- */
  match: {
    volleyOptions: [5, 10, 15],   // choices for "Volleys Each": every player drafts and fires this many weapons
    volleys: 10,                  // default for a new player (use one of the options above)
    difficulty: 2,                // default bot: 0 Rookie, 1 Gunner, 2 Veteran, 3 Ace, 4 Legend
    wind: 'breezy',               // default wind: 'off', 'breezy', 'gale' or 'chaotic'
    terrain: 'random'             // default map: 'random', 'hills', 'peaks', 'mound', 'valley' or 'flats'
  },

  /* ---- shop and coins --------------------------------------------- */
  economy: {
    unlockAll: true,         // TEST SWITCH: true = every weapon, tank model and paint is unlocked (nothing is written to the save). Set to false before publishing
    startCoins: 0,           // coins a brand-new player starts with
    restockCost: 50,         // price of "new stock" in the shop
    stockSize: 15,           // how many locked weapons the shop shows at a time
    // Automatic weapon price (used when a weapon's price is null in weapon-config.js):
    //   price = (base + botValue x perAiValue + radius x perRadius) x scale, rounded to a multiple of `round`
    weaponPrice: { base: 90, perAiValue: 3.2, perRadius: .6, round: 10, scale: 1 }   // scale 0.5 = everything half price
  },

  /* ---- rank names: [wins needed, title] (keep the wins in ascending order) --- */
  ranks: [[0, 'Recruit'], [3, 'Gunner'], [8, 'Sergeant'], [15, 'Captain'], [30, 'Major'], [50, 'Colonel'], [80, 'General']],

  /* ---- per-tank overrides, merged over the MODELS table. Fields:
     moves (fuel tank size: fuel = moves x movement.fuelPerMove), armor (damage taken, <1 = tougher), dealt (damage dealt), kick (knockback taken) */
  models: {
    // std:      { moves: 4, armor: 1,   dealt: 1,   kick: 1 },
    // bulldog:  { moves: 3, armor: .88, kick: .55 },
    // gecko:    { moves: 6, kick: 1.35 },
    // howitzer: { dealt: 1.1 }
  }
};
