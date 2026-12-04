'use strict';
// TUNE: every balance number (physics, wind, movement, score, AI)
/* =====================================================================
   TUNING PANEL — every balance knob in one place. Edit numbers only; reload the page to test.
   (Weapon stats and the tank-model table further down still hold per-item values.)
   ===================================================================== */
const TUNE = {
  /* ---- physics ---------------------------------------------------- */
  physics: {
    gravity: 520,            // downward pull on shells. Higher = flatter, faster-dropping shots
    powerSpeed: 10.5,        // muzzle speed per 1 power. Higher = shots travel further
    windForce: 8             // how hard wind pushes shells (was 3.2: too subtle). 0 = wind has no effect on flight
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

  /* ---- per-tank overrides, merged over the MODELS table. Fields:
     moves (fuel tank size: fuel = moves x movement.fuelPerMove), armor (damage taken, <1 = tougher), dealt (damage dealt), kick (knockback taken) */
  models: {
    // std:      { moves: 4, armor: 1,   dealt: 1,   kick: 1 },
    // bulldog:  { moves: 3, armor: .88, kick: .55 },
    // gecko:    { moves: 6, kick: 1.35 },
    // howitzer: { dealt: 1.1 }
  }
};
