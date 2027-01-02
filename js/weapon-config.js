'use strict';
// WEAPON CONFIG: every gameplay number of every weapon (damage, sizes, counts, speeds, timers, price, starters, on/off)
/* =====================================================================
   WEAPON CONFIG: tune every weapon from this one file. Edit numbers only, then reload the page.
   Game-wide numbers (wind, fuel, scoring, shop economy, blast rules) live in game-config.js.
   The weapon code (js/weapons/) only holds the behaviour and the look; it reads all of its numbers from here.

   Every weapon has the same first lines:
     enabled     false removes the weapon from the whole game (shop, draft, practice, bot, random picks)
     starter     true = owned from the first launch; false = must be bought in the shop
     price       coins in the shop. null = automatic (formula in game-config.js: economy.weaponPrice)
     damage      MULTIPLIER on every point the weapon scores (blast, direct hit, burn, fall damage it causes). 0 = harmless
     radius      MULTIPLIER on the size of its explosions and craters, Dirtball heaps, paint splats, traps
                 (weapons whose area is built in their own code have no `radius` line: Rampart, Riser, Aegis Shield, Digger, Mountain,
                 Mountain Remover, Mud Rain, Rail Gun, Orbital Strike, Twister. Change their sizes with their own numbers)
     kick        MULTIPLIER on the knockback its explosions give tanks. 0 = none
     ratingPower the POWER bar and the "lock-on allowed" test (20 or more)         ratingBlast  the BLAST bar and the automatic price
     aiValue     how much the bot likes the weapon (also feeds the price)          aiReach      how big a miss the bot tolerates with it
     speed       MULTIPLIER on the muzzle speed (1 = normal; the aim preview and the bot take it into account)
     gravity     how hard it falls (1 = normal, 0 = flies straight)               wind  how much the wind pushes it (1 = normal, 0 = none)
     hitRadius   how close it must pass a tank or the ground to hit
   ...followed by the weapon's own numbers, each commented. Those are real values, not multipliers.

   The three multipliers also stack with the category and global ones:  weapon x category (CATEGORY_CFG) x everything (WEAPON_GLOBAL).
   Example: shell damage 1.2 and category Blast damage 0.9 -> the shell scores 1.08x the points set below.
   Do not delete lines: set a number to 0 instead. A weapon with no entry here will not work.
   Item descriptions that mention a number (for example "six bomblets") follow the numbers automatically.
   Chaos / Wild Card throws other weapons: each of them uses its own numbers from this file.
   ===================================================================== */

/* ---- multiply EVERY weapon at once (handy for quick tests: set damage to 2 and play) ---- */
const WEAPON_GLOBAL = { damage: 1, radius: 1, kick: 1 };

/* ---- multiply a whole family of weapons ---- */
const CATEGORY_CFG = {
  Blast:     { damage: 1, radius: 1, kick: 1 },
  Bounce:    { damage: 1, radius: 1, kick: 1 },
  Roll:      { damage: 1, radius: 1, kick: 1 },
  Smart:     { damage: 1, radius: 1, kick: 1 },
  Spread:    { damage: 1, radius: 1, kick: 1 },
  Terrain:   { damage: 1, radius: 1, kick: 1 },
  Utility:   { damage: 1, radius: 1, kick: 1 },
  Burrow:    { damage: 1, radius: 1, kick: 1 },
  Fire:      { damage: 1, radius: 1, kick: 1 },
  Energy:    { damage: 1, radius: 1, kick: 1 },
  Tactical:  { damage: 1, radius: 1, kick: 1 },
  Chaos:     { damage: 1, radius: 1, kick: 1 },
  Sky:       { damage: 1, radius: 1, kick: 1 },
  Trap:      { damage: 1, radius: 1, kick: 1 },
  Paint:     { damage: 1, radius: 1, kick: 1 },
};

/* ---- the weapons ---- */
const WEAPON_CFG = {

  /* ======== BLAST ======== */
  /* Standard Shell */
  shell: {
    enabled: true, starter: true, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 34, ratingBlast: 38, aiValue: 34, aiReach: 50,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 38,               // radius of the shell's own blast
    blastPts: 34,                  // points at the centre of that blast
  },
  /* Big Bertha */
  bertha: {
    enabled: true, starter: true, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 24, ratingBlast: 74, aiValue: 24, aiReach: 86,
    speed: 1, gravity: 1, wind: 1, hitRadius: 5,
    blastRadius: 76,               // radius of the shell's own blast
    blastPts: 25,                  // points at the centre of that blast
    blastKick: .8,                 // knockback
  },
  /* Triple Threat */
  triple: {
    enabled: true, starter: true, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 60, ratingBlast: 30, aiValue: 40, aiReach: 70,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    spreadAngles: [-6, 0, 6],      // one shell per entry; the number is the angle offset in degrees
    blastRadius: 30,               // blast radius of each shell
    blastPts: 24,                  // points of each shell
  },
  /* Fan Fire */
  fan: {
    enabled: true, starter: false, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 68, ratingBlast: 28, aiValue: 42, aiReach: 100,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    spreadAngles: [-11, -5.5, 0, 5.5, 11], // one shell per entry; the number is the angle offset in degrees
    blastRadius: 28,               // blast radius of each shell
    blastPts: 17,                  // points of each shell
  },
  /* Sniper */
  sniper: {
    enabled: true, starter: false, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 88, ratingBlast: 14, aiValue: 88, aiReach: 22,
    speed: 1, gravity: .5, wind: .4, hitRadius: 2.4,
    blastRadius: 14,               // radius of the shell's own blast
    blastPts: 88,                  // points at the centre of that blast
    blastKick: 2.6,                // knockback (throws tanks)
  },
  /* Nuke */
  nuke: {
    enabled: true, starter: false, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 100, ratingBlast: 64, aiValue: 100, aiReach: 70,
    speed: 1, gravity: 1, wind: 1, hitRadius: 4,
    blastRadius: 80,               // radius of the shell's own blast
    blastPts: 100,                 // points at the centre of that blast
    blastKick: .28,                // knockback
  },
  /* Mega Nuke */
  mega: {
    enabled: true, starter: false, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 74, ratingBlast: 132, aiValue: 74, aiReach: 140,
    speed: 1, gravity: 1, wind: 1, hitRadius: 6,
    blastRadius: 200,              // radius of the shell's own blast
    blastPts: 85,                  // points at the centre of that blast
    blastKick: .3,                 // knockback
  },

  /* ======== BOUNCE ======== */
  /* Hopper */
  hopper: {
    enabled: true, starter: true, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 56, ratingBlast: 24, aiValue: 40, aiReach: 60,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 36,               // radius of the shell's own blast (used as the default)
    blastPts: 28,                  // points at the centre of that blast
    hops: 5,                       // number of hops before the final blast
    hopRadius: 22,                 // blast radius when it lands on ground
    hopPts: 15,                    // points when it lands on ground
    tankHitRadius: 32,             // blast radius when it hits a tank (it keeps hopping)
    tankHitPts: 26,                // points when it hits a tank
    finalRadius: 40,               // radius of the last blast
    finalPts: 30,                  // points of the last blast
    hopLift: 320,                  // upward speed of each hop
    hopLiftRandom: 60,             // random extra upward speed (0 to this)
    hopSpeedKeep: .4,              // share of sideways speed kept after each hop
  },
  /* Skipper */
  skipper: {
    enabled: true, starter: true, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 56, ratingBlast: 22, aiValue: 40, aiReach: 70,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 34,               // radius of the shell's own blast (used as the default)
    blastPts: 24,                  // points at the centre of that blast
    skips: 5,                      // number of skips before the final blast
    skipRadius: 20,                // blast radius of each skip on ground
    skipPts: 12,                   // points of each skip on ground
    bounciness: .66,               // bounce strength off the ground (1 = no energy lost)
    skipSpeedGain: 1.05,           // sideways speed multiplier after each skip
    tankHitRadius: 30,             // blast radius when it skips off a tank
    tankHitPts: 24,                // points when it skips off a tank
    tankSkipMinLift: 200,          // minimum upward speed after skipping off a tank
    tankSkipLiftKeep: .5,          // share of its downward speed turned upward off a tank
    tankSkipMinSpeed: 120,         // minimum sideways speed after skipping off a tank
    finalRadius: 40,               // radius of the last blast
    finalPts: 28,                  // points of the last blast
  },

  /* ======== ROLL ======== */
  /* Crawler */
  crawler: {
    enabled: true, starter: true, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 34, ratingBlast: 46, aiValue: 36, aiReach: 120,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 46,               // radius of the shell's own blast
    blastPts: 34,                  // points at the centre of that blast
    fuse: 2.6,                     // seconds it crawls before blowing up
    crawlSpeed: 150,               // crawl speed
    triggerDistance: 26,           // blows up when this close to the enemy
    edgeFallSpeed: 100,            // sideways speed when it crawls off a ledge
  },
  /* Wrecking Ball */
  wreck: {
    enabled: true, starter: false, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 54, ratingBlast: 10, aiValue: 58, aiReach: 40,
    speed: 1, gravity: 1.25, wind: 1, hitRadius: 8,
    blastRadius: 10,               // radius of the (harmless) landing burst
    blastPts: 0,                   // points of that burst
    tankPts: 54,                   // points for smashing an enemy tank
    selfPts: 16,                   // points it deals if it hits its own tank
    throwX: 320,                   // sideways speed given to a smashed tank
    throwY: 300,                   // upward speed given to a smashed tank
    afterHitVx: -.3,               // sideways speed multiplier after smashing a tank (negative = bounces back)
    afterHitVy: 150,               // upward speed after smashing a tank
    groundBounce: .42,             // bounce strength off the ground
    groundFriction: .93,           // sideways speed multiplier per ground bounce
    craterRadius: 12,              // size of the dent it leaves
    stopSpeed: 55,                 // stops when its speed drops under this
    maxBounces: 9,                 // stops after this many ground bounces
  },

  /* ======== SMART ======== */
  /* Seeker */
  seeker: {
    enabled: true, starter: true, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 38, ratingBlast: 36, aiValue: 38, aiReach: 150,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 36,               // radius of the shell's own blast
    blastPts: 38,                  // points at the centre of that blast
    lockDelay: .3,                 // seconds in flight before it can lock on
    lockRange: 300,                // locks on when the enemy is this close
    lockGravity: 1,                // gravity after locking
    lockWind: .3,                  // wind effect after locking
    turnRate: 3.2,                 // how sharply it steers
    minSpeed: 340,                 // slowest speed while homing
    maxSpeed: 520,                 // fastest speed while homing
  },
  /* Quad Missile */
  quad: {
    enabled: true, starter: false, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 68, ratingBlast: 24, aiValue: 56, aiReach: 130,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 32,               // radius of the shell's own blast
    blastPts: 18,                  // points at the centre of that blast
    missiles: 4,                   // number of homing missiles released at the top of the arc
    missileSpread: .45,            // angle between missiles (radians)
    missileSpeed: 240,             // launch speed of the missiles
    inheritVx: .3,                 // share of the shell's sideways speed passed on
    missileRadius: 24,             // blast radius of each missile
    missilePts: 24,                // points of each missile
    missileLife: 4,                // seconds a missile flies
    steerDelay: .25,               // seconds before the missiles start homing
    turnRate: 3.6,                 // how sharply they steer
    minSpeed: 380,                 // slowest homing speed
    maxSpeed: 480,                 // fastest homing speed
  },
  /* Plumb Bomb */
  plumb: {
    enabled: true, starter: true, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 44, ratingBlast: 42, aiValue: 40, aiReach: 120,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 42,               // radius of the shell's own blast
    blastPts: 44,                  // points at the centre of that blast
    armDelay: .25,                 // seconds in flight before it can drop
    minHeight: 25,                 // must be at least this far above the enemy to drop
    dropSpeed: 260,                // minimum downward speed once dropped
  },
  /* Arc Zapper */
  zapper: {
    enabled: true, starter: false, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 62, ratingBlast: 120, aiValue: 56, aiReach: 130,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 30,               // radius of the shell's own blast
    blastPts: 14,                  // points at the centre of that blast
    armDelay: .3,                  // seconds in flight before it can zap
    range: 135,                    // zaps a tank this close
    arcPts: 60,                    // points of the arc at point blank
    arcFalloffRange: 220,          // distance at which the arc's points fall to zero
    arcLift: 140,                  // upward speed given to the zapped tank
    endRadius: 20,                 // radius of the final blast
    endPts: 4,                     // points of the final blast
  },

  /* ======== SPREAD ======== */
  /* Cluster Bomb */
  cluster: {
    enabled: true, starter: true, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 66, ratingBlast: 26, aiValue: 52, aiReach: 90,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 30,               // radius of the shell's own blast
    blastPts: 14,                  // points at the centre of that blast
    bomblets: 6,                   // bomblets released at the top of the arc
    bombletSpread: 38,             // sideways speed between neighbouring bomblets
    inheritVx: .97,                // share of the shell's sideways speed kept
    inheritVy: .9,                 // share of the shell's vertical speed kept
    vyRandom: 30,                  // random vertical speed (+/-)
    bombletRadius: 28,             // blast radius of each bomblet
    bombletPts: 30,                // points of each bomblet
  },
  /* Cracker Line */
  crackers: {
    enabled: true, starter: false, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 70, ratingBlast: 20, aiValue: 56, aiReach: 120,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 24,               // radius of the shell's own blast
    blastPts: 12,                  // points at the centre of that blast
    lineCount: 9,                  // blasts on EACH side of the impact
    spacing: 20,                   // distance between blasts
    delayStep: .09,                // seconds between neighbouring blasts
    searchHeight: 70,              // how far above the impact it looks for the ground
    segmentRadius: 21,             // blast radius of each blast in the line
    segmentPts: 25,                // points of each blast in the line
  },
  /* Scatter Pop */
  scatter: {
    enabled: true, starter: true, price: null,
    damage: 1.5, radius: 1, kick: 1,
    ratingPower: 60, ratingBlast: 24, aiValue: 48, aiReach: 90,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 30,               // radius of the shell's own blast
    blastPts: 8,                   // points at the centre of that blast
    bullets: 9,                    // bullets that leap up from the impact
    fanSpread: .08,                // angle between bullets (radians)
    jitter: .08,                   // random angle (+/- radians)
    speedMin: 300,                 // slowest bullet
    speedMax: 420,                 // fastest bullet
    bulletRadius: 26,              // blast radius of each bullet
    bulletPts: 15,                 // points of each bullet
  },
  /* Chain Blast */
  chain: {
    enabled: true, starter: false, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 84, ratingBlast: 28, aiValue: 62, aiReach: 100,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 22,               // radius of the shell's own blast
    blastPts: 8,                   // points at the centre of that blast
    blasts: 12,                    // random explosions
    delayStep: .09,                // seconds between explosions
    areaX: 90,                     // how far sideways they can land (+/-)
    areaUp: 70,                    // how far above the impact they can land
    areaDown: 6,                   // how far below the impact they can land
    radiusMin: 24,                 // smallest blast radius
    radiusMax: 32,                 // largest blast radius
    eachPts: 14,                   // points of each explosion
  },
  /* Carpet Bomb */
  carpet: {
    enabled: true, starter: false, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 90, ratingBlast: 30, aiValue: 66, aiReach: 110,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 30,               // radius of the shell's own blast
    blastPts: 18,                  // points at the centre of that blast
    bombs: 8,                      // bombs dropped along the descent
    interval: .075,                // seconds between bombs
    inheritVx: .3,                 // share of the shell's sideways speed given to each bomb
    dropSpeed: 30,                 // downward speed of each bomb
    bombRadius: 30,                // blast radius of each bomb
    bombPts: 20,                   // points of each bomb
  },
  /* Fragger */
  frag: {
    enabled: true, starter: false, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 80, ratingBlast: 14, aiValue: 60, aiReach: 110,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 18,               // radius of the shell's own blast
    blastPts: 5,                   // points at the centre of that blast
    armDelay: .3,                  // seconds in flight before it can detonate
    triggerDistance: 80,           // detonates this close to the enemy
    fragments: 30,                 // shrapnel pieces
    fragSpeedMin: 110,             // slowest piece
    fragSpeedMax: 280,             // fastest piece
    fragLift: 30,                  // upward speed added to every piece
    fragRadius: 17,                // blast radius of each piece
    fragPts: 10,                   // points of each piece
    fragGravity: .45,              // gravity on the pieces
    fragLifeMin: .5,               // shortest piece life (seconds)
    fragLifeMax: .8,               // longest piece life (seconds)
  },
  /* Splitter Bomb */
  split: {
    enabled: true, starter: false, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 120, ratingBlast: 26, aiValue: 80, aiReach: 90,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 24,               // radius of the shell's own blast
    blastPts: 10,                  // points at the centre of that blast
    rockets: 4,                    // rockets that leap from the impact
    fanSpread: .26,                // angle between rockets (radians)
    speedMin: 380,                 // slowest rocket
    speedMax: 470,                 // fastest rocket
    rocketRadius: 24,              // blast radius of each rocket
    rocketPts: 12,                 // points of each rocket
    bombs: 3,                      // bombs each rocket splits into
    bombSpread: 70,                // sideways speed between neighbouring bombs
    bombInheritVx: .3,             // share of the rocket's sideways speed given to the bombs
    bombDrop: 20,                  // downward speed of the bombs
    bombRadius: 24,                // blast radius of each bomb
    bombPts: 14,                   // points of each bomb
  },
  /* Kernel Burst */
  kernel: {
    enabled: true, starter: false, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 70, ratingBlast: 14, aiValue: 46, aiReach: 100,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 18,               // radius of the shell's own blast
    blastPts: 6,                   // points at the centre of that blast
    kernels: 16,                   // popping kernels
    spreadAngle: 1.2,              // how wide they fan out (radians, +/-)
    speedMin: 140,                 // slowest kernel
    speedMax: 340,                 // fastest kernel
    kernelRadius: 14,              // blast radius of each kernel
    kernelPts: 8,                  // points of each kernel
    bounces: 1,                    // bounces before a kernel blasts
    bounciness: .55,               // bounce strength
    popRadius: 10,                 // radius of the small pop on each bounce
    popPts: 3,                     // points of the small pop on each bounce
  },

  /* ======== TERRAIN ======== */
  /* Dirtball */
  dirtball: {
    enabled: true, starter: true, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 28, ratingBlast: 56, aiValue: 30, aiReach: 58,
    speed: 1, gravity: 1, wind: 1, hitRadius: 4,
    blastRadius: 0,                // radius of a blast (none by default)
    blastPts: 0,                   // points of that blast
    heapRadius: 90,                // size of the dirt heap
    entombRadius: 46,              // size of the extra heap dropped on a tank it hits
    entombOffsetY: 10,             // how far above the tank's base the extra heap is centred
  },
  /* Mud Rain */
  mud: {
    enabled: true, starter: true, price: null,
    damage: 1, kick: 1,
    ratingPower: 26, ratingBlast: 110, aiValue: 26, aiReach: 120,
    speed: 1, gravity: 1, wind: 1, hitRadius: 4,
    blastRadius: 0,                // radius of a blast (none by default)
    blastPts: 0,                   // points of that blast
    cloudHeight: 190,              // how far above the impact the cloud forms
    cloudMinY: 50,                 // highest the cloud can be
    cloudMaxY: 400,                // lowest the cloud can be
    duration: 3.8,                 // seconds it rains
    interval: .03,                 // seconds between dirt clumps
    cloudHalfWidth: 105,           // half the width of the cloud
    dropSpeed: 60,                 // starting fall speed of a clump
    clumpMin: 8,                   // smallest clump radius
    clumpMax: 12,                  // largest clump radius
  },
  /* Sapper */
  tunneler: {
    enabled: true, starter: false, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 42, ratingBlast: 40, aiValue: 32, aiReach: 56,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 40,               // radius of the shell's own blast
    blastPts: 42,                  // points at the centre of that blast
    blastCarve: 1.15,              // crater size multiplier
    burrowLength: 210,             // how far it drills
    burrowSpeed: 700,              // drilling speed
    burrowRadius: 9,               // tunnel radius
    triggerDistance: 34,           // blows up when this close to the enemy
  },
  /* Piston */
  piston: {
    enabled: true, starter: false, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 54, ratingBlast: 18, aiValue: 32, aiReach: 40,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 20,               // radius of the shell's own blast
    blastPts: 14,                  // points at the centre of that blast
    snapRange: 50,                 // a landing this close (sideways) to a tank shifts the shaft right under it
    snapHeight: 60,                // ...and within this height of it
    segments: 12,                  // blasts that make up the shaft
    delayStep: .03,                // seconds between blasts
    segmentSpacing: 15,            // vertical distance between blasts
    segmentRadius: 20,             // blast radius of each segment
    topSegments: 4,                // how many of the top segments score full points
    topPts: 13,                    // points of each top segment
    restPts: 3,                    // points of the other segments
    segmentCarve: 1.75,            // crater width multiplier (the shaft is about 70px wide)
  },
  /* Cratering */
  cratering: {
    enabled: true, starter: true, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 50, ratingBlast: 30, aiValue: 30, aiReach: 110,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 28,               // radius of the shell's own blast
    blastPts: 20,                  // points at the centre of that blast
    craters: 12,                   // craters ripped around the impact
    delayStep: .05,                // seconds between craters
    areaMin: 5,                    // nearest a crater can be
    areaMax: 140,                  // farthest a crater can be
    areaSquash: .6,                // vertical share of the area (1 = a full circle)
    craterRadiusMin: 20,           // smallest crater
    craterRadiusMax: 32,           // largest crater
    craterPts: 15,                 // points of each crater
    craterKick: .7,                // knockback of each crater
  },
  /* Rampart */
  rampart: {
    enabled: true, starter: true, price: null,
    damage: 1, kick: 1,
    ratingPower: 0, ratingBlast: 14, aiValue: 16, aiReach: 30,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 0,                // radius of a blast (none by default)
    blastPts: 0,                   // points of that blast
    wallHeight: 310,               // height of the wall
    wallMinTop: 50,                // highest the top of the wall can reach
    wallHalfWidth: 15,             // half the width of the wall
    wallSink: 8,                   // how far the wall sinks below the surface
  },

  /* ======== UTILITY ======== */
  /* Riser */
  riser: {
    enabled: true, starter: true, price: null,
    damage: 1, kick: 1,
    ratingPower: 0, ratingBlast: 0, aiValue: 22, aiReach: 0,
    pillarHeight: 150,             // how high the pillar lifts your tank
    pillarHalfWidth: 24,           // half the width of the pillar
    pillarDepth: 16,               // how far the pillar goes below your tank
    liftSpeed: 150,                // speed of the lift
  },
  /* Aegis Shield */
  dome: {
    enabled: true, starter: true, price: null,
    damage: 1, kick: 1,
    ratingPower: 0, ratingBlast: 0, aiValue: 24, aiReach: 0,
    shieldPoints: 40,              // damage the shield soaks before it breaks
  },
  /* Rocket Hop */
  jets: {
    enabled: true, starter: true, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 50, ratingBlast: 62, aiValue: 40, aiReach: 70,
    launchSpeed: 8,                // launch speed per point of power
    launchLift: 30,                // extra upward launch speed
    jetTime: 1,                    // seconds of jet thrust
  },

  /* ======== BURROW ======== */
  /* Burrow Bomb */
  burrower: {
    enabled: true, starter: false, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 40, ratingBlast: 44, aiValue: 38, aiReach: 150,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 44,               // radius of the shell's own blast
    blastPts: 40,                  // points at the centre of that blast
    burrowLength: 420,             // how far it tunnels
    burrowSpeed: 250,              // tunnelling speed
    burrowRadius: 7,               // tunnel radius
    triggerDistance: 28,           // bursts out when this close to the enemy
  },
  /* Deep Striker */
  deep: {
    enabled: true, starter: false, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 44, ratingBlast: 46, aiValue: 44, aiReach: 60,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 46,               // radius of the shell's own blast
    blastPts: 44,                  // points at the centre of that blast
    pierceDepth: 130,              // pixels of terrain it punches through
    tunnelRadius: 7,               // radius of the hole it leaves
  },

  /* ======== FIRE ======== */
  /* Napalm */
  napalm: {
    enabled: true, starter: true, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 90, ratingBlast: 26, aiValue: 56, aiReach: 100,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 26,               // radius of the shell's own blast
    blastPts: 8,                   // points at the centre of that blast
    blobs: 38,                     // burning blobs sprayed
    blobSpeedMin: 60,              // slowest blob
    blobSpeed: 250,                // fastest blob
    burnTimeMin: 3.8,              // shortest burn (seconds)
    burnTimeMax: 5.4,              // longest burn (seconds)
    blobSizeMin: 2.6,              // smallest blob
    blobSizeMax: 3.8,              // largest blob
    burnPerSecond: 1.9,            // points per second to a tank touching a blob
    viscosity: .035,               // how slowly it flows (higher = thicker)
  },
  /* Magma Bomb */
  magma: {
    enabled: true, starter: false, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 100, ratingBlast: 30, aiValue: 80, aiReach: 90,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 20,               // radius of the shell's own blast
    blastPts: 20,                  // points at the centre of that blast
    blobs: 40,                     // lava blobs sprayed
    blobSpeedMin: 60,              // slowest blob
    blobSpeed: 156,                // fastest blob
    burnTimeMin: 3,                // shortest burn (seconds)
    burnTimeMax: 4,                // longest burn (seconds)
    blobSizeMin: 3.6,              // smallest blob
    blobSizeMax: 5,                // largest blob
    burnPerSecond: 4,              // points per second to a tank touching a blob
    viscosity: .07,                // how slowly it flows (higher = thicker)
    blobGravity: 1,                // gravity on the blobs
  },
  /* Acid Rain */
  acid: {
    enabled: true, starter: false, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 70, ratingBlast: 110, aiValue: 50, aiReach: 120,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 20,               // radius of the shell's own blast
    blastPts: 6,                   // points at the centre of that blast
    cloudHeight: 190,              // how far above the impact the cloud forms
    cloudMinY: 50,                 // highest the cloud can be
    cloudMaxY: 400,                // lowest the cloud can be
    duration: 3.8,                 // seconds it rains
    interval: .045,                // seconds between drops
    cloudHalfWidth: 105,           // half the width of the cloud
    dropSpeed: 60,                 // starting fall speed of a drop
    dropRadius: 10,                // blast radius of each drop
    dropPts: 4,                    // points of each drop
    dropCarve: 1.3,                // crater size multiplier of each drop
    dropGravity: 1.1,              // gravity on the drops
    dropWind: .15,                 // wind effect on the drops
  },
  /* Sleet Storm */
  sleet: {
    enabled: true, starter: true, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 96, ratingBlast: 24, aiValue: 60, aiReach: 120,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 22,               // radius of the shell's own blast
    blastPts: 6,                   // points at the centre of that blast
    pellets: 20,                   // ice pellets
    spreadAngle: 1.15,             // how wide they fan out (radians, +/-)
    speedMin: 180,                 // slowest pellet
    speedMax: 430,                 // fastest pellet
    lifeMin: 3.5,                  // shortest pellet life (seconds)
    lifeMax: 5,                    // longest pellet life (seconds)
    bounciness: .55,               // bounce strength
    touchPts: 2.4,                 // points when a pellet touches a tank
    drag: .1,                      // air drag
  },

  /* ======== ENERGY ======== */
  /* Laser */
  laser: {
    enabled: true, starter: true, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 80, ratingBlast: 20, aiValue: 80, aiReach: 20,
    hitPts: 80,                    // points for a hit
    hitLift: 160,                  // upward speed given to the tank
    hitPush: 120,                  // sideways push on the tank
    missRadius: 22,                // radius of the blast where the beam ends if it hits nothing
    missPts: 10,                   // points of that blast
  },
  /* Rail Cutter */
  rail: {
    enabled: true, starter: false, price: null,
    damage: 1, kick: 1,
    ratingPower: 56, ratingBlast: 20, aiValue: 66, aiReach: 20,
    pierceDepth: 600,              // pixels of rock the beam bores through
    carveRadius: 9,                // width of the tunnel it cuts
    hitPts: 56,                    // points per tank hit
    hitLift: 200,                  // upward speed given to each tank
  },
  /* Storm Burst */
  storm: {
    enabled: true, starter: false, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 100, ratingBlast: 60, aiValue: 70, aiReach: 150,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 26,               // radius of the shell's own blast
    blastPts: 10,                  // points at the centre of that blast
    bolts: 10,                     // lightning bolts
    angleJitter: .2,               // random angle on each bolt (+/- radians)
    lengthMin: 190,                // shortest bolt
    lengthMax: 270,                // longest bolt
    boltPts: 11,                   // points to a tank hit by a bolt
    carveRadius: 7,                // crater a bolt leaves where it strikes ground
  },
  /* Black Hole */
  well: {
    enabled: true, starter: false, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 50, ratingBlast: 60, aiValue: 40, aiReach: 150,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 10,               // radius of the shell's own blast
    blastPts: 0,                   // points at the centre of that blast
    centerOffsetY: 24,             // how far above the impact the well sits
    duration: 4.2,                 // seconds before it implodes
    pullRange: 290,                // range of the pull on tanks
    airPull: 700,                  // pull on airborne tanks
    groundPull: 200,               // pull on tanks on the ground
    coreRange: 48,                 // tanks this close to the centre take damage
    coreDps: 8,                    // points per second inside the core
    shellPullRange: 230,           // range of the pull on shells
    shellPull: 900,                // pull on shells
    implodeRadius: 52,             // radius of the final implosion
    implodePts: 26,                // points of the implosion
    implodeKick: 2,                // knockback of the implosion
  },

  /* ======== TACTICAL ======== */
  /* Twister */
  twister: {
    enabled: true, starter: false, price: null,
    damage: 1, kick: 1,
    ratingPower: 58, ratingBlast: 40, aiValue: 40, aiReach: 110,
    speed: 1, gravity: 1, wind: 1, hitRadius: -10,
    blastRadius: 20,               // radius of the shell's own blast
    blastPts: 6,                   // points at the centre of that blast
    fuse: 4,                       // seconds the twister lives
    crawlSpeed: 115,               // how fast it moves
    carveInterval: .08,            // seconds between bites out of the ground
    carveRadius: 13,               // size of each bite
    reachX: 55,                    // sideways reach on tanks
    reachY: 90,                    // vertical reach on tanks
    liftForce: 741,                // upward force on tanks
    liftMaxSpeed: 582,             // highest upward speed it gives
    suction: 46,                   // sideways pull towards its centre
    dps: 24,                       // points per second to tanks inside
  },

  /* ======== CHAOS ======== */
  /* Wild Card */
  wild: {
    enabled: true, starter: false, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 90, ratingBlast: 30, aiValue: 50, aiReach: 110,
    speed: 1, gravity: 1, wind: 1, hitRadius: 5,
    blastRadius: 28,               // radius of the shell's own blast
    blastPts: 10,                  // points at the centre of that blast
    lifetime: 3.4,                 // seconds before it goes off on its own
    bounces: 3,                    // bounces before it erupts
    bounciness: .55,               // bounce strength
    weapons: 3,                    // random weapons released
    firstDelay: .1,                // seconds before the first
    delayStep: .16,                // seconds between them
    scatterX: 38,                  // aim scatter at the enemy, sideways (+/-)
    scatterY: 12,                  // aim scatter at the enemy, vertical (+/-)
    beamSpeed: 600,                // speed used when it picks a beam weapon
    flightTimeMin: .55,            // shortest flight time of a thrown weapon (seconds)
    flightTimeMax: 1.5,            // longest flight time
    flightTimeDistance: 520,       // distance that gives a 1 second flight
  },

  /* ======== SKY ======== */
  /* Starfall */
  meteor: {
    enabled: true, starter: false, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 120, ratingBlast: 32, aiValue: 76, aiReach: 150,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 20,               // radius of the shell's own blast
    blastPts: 6,                   // points at the centre of that blast
    meteors: 14,                   // meteors
    delayStep: .12,                // seconds between meteors
    areaHalfWidth: 175,            // how wide the shower is (+/-)
    areaShift: 56,                 // how far the shower is shifted back against its fall direction
    fallVx: 66,                    // sideways speed of a meteor
    fallVy: 560,                   // downward speed of a meteor
    meteorGravity: .25,            // gravity on meteors
    meteorWind: 0,                 // wind effect on meteors
    meteorHitRadius: 4,            // hit radius of a meteor
    meteorRadius: 32,              // blast radius of each meteor
    meteorPts: 24,                 // points of each meteor
  },
  /* Orbital Strike */
  orbital: {
    enabled: true, starter: false, price: null,
    damage: 1, kick: 1,
    ratingPower: 82, ratingBlast: 26, aiValue: 70, aiReach: 60,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 6,                // radius of the shell's own blast
    blastPts: 0,                   // points at the centre of that blast
    delay: 1.3,                    // seconds between the mark and the beam
    beamHalfWidth: 18,             // half the width of the beam
    beamDepth: 85,                 // how far below the surface it cuts
    hitRange: 46,                  // tanks this close (sideways) are hit
    hitPts: 82,                    // points at the centre of the beam
    hitFalloff: 56,                // distance at which the points fall to zero
    hitLift: 260,                  // upward speed given to the tank
    duration: 1.9,                 // seconds the effect lasts
  },

  /* ======== TRAP ======== */
  /* Quicksand */
  quicksand: {
    enabled: true, starter: false, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 12, ratingBlast: 72, aiValue: 30, aiReach: 72,
    speed: 1, gravity: 1, wind: 1, hitRadius: 4,
    blastRadius: 0,                // radius of a blast (none by default)
    blastPts: 0,                   // points of that blast
    zoneRadius: 72,                // radius of the pit
    zoneVolleys: 3,                // volleys the pit lasts (2 turns each)
    entryPts: 12,                  // points when a tank falls in
    sinkPts: 8,                    // points the first time it sinks at the start of its turn
    sinkPtsPerTurn: 4,             // extra points for every turn already stuck
  },
  /* Glue Bomb */
  glue: {
    enabled: true, starter: false, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 10, ratingBlast: 56, aiValue: 28, aiReach: 60,
    speed: 1, gravity: 1, wind: 1, hitRadius: 4,
    blastRadius: 0,                // radius of a blast (none by default)
    blastPts: 0,                   // points of that blast
    zoneRadius: 56,                // radius of the glue patch
    zoneVolleys: 3,                // volleys the glue lasts (2 turns each)
    entryPts: 10,                  // points when a tank is caught
  },

  /* ======== TERRAIN ======== */
  /* Digger */
  digger: {
    enabled: true, starter: true, price: null,
    damage: 1, kick: 1,
    ratingPower: 0, ratingBlast: 40, aiValue: 34, aiReach: 36,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3.4,
    blastRadius: 0,                // radius of a blast (none by default)
    blastPts: 0,                   // points of that blast
    snapRange: 42,                 // a landing this close (sideways) to a tank shifts the shaft right under it
    snapHeight: 60,                // ...and within this height of it
    depth: 210,                    // depth of the shaft
    digSpeed: 380,                 // digging speed
    shaftRadius: 22,               // radius of the shaft
  },
  /* Mountain */
  mountain: {
    enabled: true, starter: true, price: null,
    damage: 1, kick: 1,
    ratingPower: 28, ratingBlast: 120, aiValue: 34, aiReach: 90,
    speed: 1, gravity: 1, wind: 1, hitRadius: 5,
    blastRadius: 0,                // radius of a blast (none by default)
    blastPts: 0,                   // points of that blast
    snapRange: 23,                 // a landing this close to an enemy tank rises right under it
    halfWidth: 150,                // half the width of the mountain
    height: 165,                   // height of the mountain
    heightRandom: 25,              // random extra height (0 to this)
    buryPts: 28,                   // points for burying a tank
    riseTime: .85,                 // seconds it takes to rise
  },
  /* Mountain Remover */
  remover: {
    enabled: true, starter: false, price: null,
    damage: 1, kick: 1,
    ratingPower: 0, ratingBlast: 130, aiValue: 34, aiReach: 70,
    speed: 1, gravity: 1, wind: 1, hitRadius: 4,
    blastRadius: 0,                // radius of a blast (none by default)
    blastPts: 0,                   // points of that blast
    reach: 260,                    // how far either side it slices
    sweepSpeed: 760,               // speed the cut spreads
    cutOffset: 14,                 // how far below the impact height it cuts
  },

  /* ======== PAINT ======== */
  /* Bouncy Paint */
  bpaint: {
    enabled: true, starter: true, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 0, ratingBlast: 62, aiValue: 12, aiReach: 50,
    speed: 1, gravity: 1, wind: 1, hitRadius: 4,
    blastRadius: 0,                // radius of a blast (none by default)
    blastPts: 0,                   // points of that blast
    splatRadius: 108,              // radius of the paint patch
  },
  /* Springer Shell */
  springer: {
    enabled: true, starter: true, price: null,
    damage: 1, radius: 1, kick: 0,
    ratingPower: 36, ratingBlast: 36, aiValue: 34, aiReach: 48,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 65,               // radius of the shell's own blast
    blastPts: 36,                  // points at the centre of that blast
    splatRadius: 80,               // radius of the paint patch
  },
  /* Pogo Bomb */
  pogo: {
    enabled: true, starter: false, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 60, ratingBlast: 36, aiValue: 40, aiReach: 64,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 36,               // radius of the shell's own blast (used as the default)
    blastPts: 28,                  // points at the centre of that blast
    hops: 3,                       // hops before the final blast
    hopRadius: 20,                 // blast radius of each hop on ground
    hopPts: 14,                    // points of each hop on ground
    hopSplat: 40,                  // paint patch of each hop
    tankHitRadius: 30,             // blast radius when it hits a tank (it keeps hopping)
    tankHitPts: 26,                // points when it hits a tank
    finalRadius: 38,               // radius of the last blast
    finalPts: 30,                  // points of the last blast
    finalSplat: 46,                // paint patch of the last blast
    hopLift: 300,                  // upward speed of each hop
    hopLiftRandom: 60,             // random extra upward speed (0 to this)
    hopSpeedKeep: .55,             // share of sideways speed kept after each hop
  },
  /* Rubber Cluster */
  rubber: {
    enabled: true, starter: false, price: null,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 70, ratingBlast: 30, aiValue: 46, aiReach: 90,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 30,               // radius of the shell's own blast
    blastPts: 14,                  // points at the centre of that blast
    bomblets: 5,                   // bomblets released at the top of the arc
    bombletSpread: 46,             // sideways speed between neighbouring bomblets
    inheritVx: .97,                // share of the shell's sideways speed kept
    inheritVy: .9,                 // share of the shell's vertical speed kept
    vyRandom: 30,                  // random vertical speed (+/-)
    bombletRadius: 26,             // blast radius of each bomblet
    bombletPts: 16,                // points of each bomblet
    splatRadius: 32,               // paint patch left by each bomblet
  },
};

/* =====================================================================
   ENGINE: applies the numbers above. No need to edit below this line.
   def() in weapons/core.js calls applyWeaponCfg() for every weapon as it is defined;
   weapon code reads the numbers as WP.<id>; world.js reads the multipliers back through wtune().
   ===================================================================== */
const WTUNE = {};                       // effective { damage, radius, kick } per weapon id
const WT1 = { damage: 1, radius: 1, kick: 1 };
const NO_RADIUS = new Set(['rampart', 'riser', 'dome', 'digger', 'mountain', 'remover', 'mud', 'rail', 'orbital', 'twister']);   // area is built inside the weapon's own code: the radius multiplier is ignored
const _wSeen = new Set(), _cSeen = new Set();
const _WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
/** fills {key}, {key:word}, {key:Word}, {key:times} and {list.length:Word} in a description from the weapon's numbers */
function fmtDesc(s, c) {
  return s.replace(/\{([\w.]+)(?::(\w+))?\}/g, (m, path, f) => {
    let v = c; for (const k of path.split('.')) v = v == null ? v : v[k];
    if (v == null) return m;
    if (f === 'times') return v === 1 ? 'once' : v === 2 ? 'twice' : v + ' times';
    if (f === 'word' || f === 'Word') { const w = Number.isInteger(v) && v >= 0 && v < _WORDS.length ? _WORDS[v] : String(v); return f === 'Word' ? w[0].toUpperCase() + w.slice(1) : w; }
    return String(v);
  });
}
function applyWeaponCfg(o) {            // returns false when the weapon is switched off
  _wSeen.add(o.id); _cSeen.add(o.cat);
  if (!WEAPON_CFG[o.id]) console.error('[weapon-config] no entry for weapon "' + o.id + '": add one to WEAPON_CFG');
  const c = WEAPON_CFG[o.id] || {}, k = CATEGORY_CFG[o.cat] || {};
  if (c.enabled === false) return false;
  const num = v => (typeof v === 'number' && isFinite(v) && v >= 0) ? v : 1;
  const m = key => num(c[key]) * num(k[key]) * num(WEAPON_GLOBAL[key]);
  const e = { damage: m('damage'), radius: NO_RADIUS.has(o.id) ? 1 : m('radius'), kick: m('kick') };
  WTUNE[o.id] = e; WP[o.id] = c;
  o.starter = c.starter === true;
  o.price = (typeof c.price === 'number' && c.price >= 0) ? Math.round(c.price) : null;
  const r1 = v => Math.round(v * 10) / 10;
  o.pts = Math.round(c.ratingPower * e.damage); o.rad = Math.round(c.ratingBlast * e.radius);
  o.ai = Object.assign({}, o.ai, { val: r1(c.aiValue * e.damage), aoe: c.aiReach > 0 ? Math.max(1, r1(c.aiReach * e.radius)) : 0 });
  o.flight = { g: c.gravity !== undefined ? c.gravity : 1, w: c.wind !== undefined ? c.wind : 1, s: c.speed !== undefined ? c.speed : 1 };
  if (typeof o.desc === 'string') o.desc = fmtDesc(o.desc, c);
  return true;
}
/** multiplier for a weapon: cid if given, otherwise the last weapon the owner fired */
function wtune(owner, cid, key) { const e = WTUNE[cid || (owner && owner.cid)]; return e ? e[key] : 1; }
addEventListener('load', () => {        // typo guard: tell the developer about ids that match no weapon
  for (const id in WEAPON_CFG) if (!_wSeen.has(id)) console.warn('[weapon-config] WEAPON_CFG has an unknown weapon id: ' + id);
  for (const c in CATEGORY_CFG) if (!_cSeen.has(c)) console.warn('[weapon-config] CATEGORY_CFG has an unknown category: ' + c);
});

/* =====================================================================
   BUNDLE WEAPONS (30 new weapons, sold only in the 10 shop bundles: js/data/bundles.js)
   They are added here with Object.assign so the file stays one append-only block.
   price is each weapon's separate value (the bundle shows the total crossed out); they never appear in normal stock.
   ===================================================================== */
Object.assign(WEAPON_CFG, {

  /* ======== INFERNO PACK ======== */
  firewall: {
    enabled: true, starter: false, price: 580,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 64, ratingBlast: 70, aiValue: 52, aiReach: 110,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 30,               // radius of the shell's own blast
    blastPts: 16,                  // points at the centre of that blast
    flameHalfWidth: 150,           // how far the flame line spreads each way
    flameSpeed: 280,               // how fast it spreads (px/s)
    flameStep: 16,                 // spacing of the flame blobs
    burnTime: 3.2,                 // burn time of a blob (seconds)
    burnTimeRandom: 1,             // random extra burn (0 to this)
    blobSize: 2.8,                 // size of a burning blob
    burnPerSecond: 3,              // points per second to a tank touching a blob
    viscosity: .04,                // how slowly it flows
  },
  ember: {
    enabled: true, starter: false, price: 580,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 70, ratingBlast: 30, aiValue: 56, aiReach: 95,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 18,               // radius of the shell's own blast
    blastPts: 10,                  // points at the centre of that blast
    fireballs: 5,                  // fireballs released at the top of the arc
    fireballSpread: 38,            // sideways speed between neighbouring fireballs
    inheritVx: .97,                // share of the shell's sideways speed kept
    inheritVy: .9,                 // share of the shell's vertical speed kept
    vyRandom: 30,                  // random vertical speed (+/-)
    fireballRadius: 26,            // blast radius of each fireball
    fireballPts: 24,               // points of each fireball
    burnBlobs: 2,                  // burning blobs left by each fireball
    burnSpeedMin: 40,              // slowest blob
    burnSpeed: 160,                // fastest blob
    burnTime: 2,                   // burn time of a blob (seconds)
    blobSize: 3,                   // size of a burning blob
    burnPerSecond: 3,              // points per second to a tank touching a blob
    viscosity: .05,                // how slowly it flows
  },
  volcano: {
    enabled: true, starter: false, price: 700,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 96, ratingBlast: 40, aiValue: 78, aiReach: 110,
    speed: 1, gravity: 1, wind: 1, hitRadius: 4,
    blastRadius: 22,               // radius of the shell's own blast
    blastPts: 14,                  // points at the centre of that blast
    duration: 3.2,                 // seconds the effect lasts
    interval: .06,                 // seconds between blobs, bolts or drops
    spread: .5,                    // sideways spread of the eruption (radians, +/-)
    lavaSpeedMin: 160,             // slowest lava blob
    lavaSpeedMax: 320,             // fastest lava blob
    burnTime: 3,                   // burn time of a blob (seconds)
    blobSize: 4.5,                 // size of a burning blob
    burnPerSecond: 4.5,            // points per second to a tank touching a blob
    viscosity: .07,                // how slowly it flows
  },

  /* ======== TEMPEST PACK ======== */
  icelance: {
    enabled: true, starter: false, price: 640,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 74, ratingBlast: 24, aiValue: 72, aiReach: 55,
    speed: 1.45, gravity: .55, wind: .35, hitRadius: 2.4,
    blastRadius: 22,               // radius of the shell's own blast
    blastPts: 20,                  // points at the centre of that blast
    pierceDepth: 70,               // pixels it punches through
    tunnelRadius: 4,               // radius of the hole it leaves
    shards: 6,                     // ice shards on shattering
    shardSpread: .5,               // angle between neighbouring shards (radians)
    shardSpeedMin: 150,            // slowest shard
    shardSpeedMax: 300,            // fastest shard
    shardRadius: 14,               // blast radius of a shard
    shardPts: 9,                   // points of a shard
    shardLife: 1.1,                // seconds before a shard bursts
    shardGravity: .8,              // gravity on shards
  },
  balllightning: {
    enabled: true, starter: false, price: 620,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 66, ratingBlast: 80, aiValue: 52, aiReach: 120,
    speed: .95, gravity: .6, wind: .5, hitRadius: 3,
    blastRadius: 60,               // radius of the shell's own blast
    blastPts: 28,                  // points at the centre of that blast
    life: 4.2,                     // seconds before it bursts on its own
    armDelay: .4,                  // seconds before it becomes active
    bounces: 5,                    // bounces or ricochets before it bursts
    bounciness: .72,               // bounce strength
    shockRange: 85,                // how close a tank must be to get shocked
    shockPts: 30,                  // points of each shock
    shockCd: .55,                  // seconds between shocks
    shockLift: 140,                // upward nudge the shock gives a tank
  },
  thunderhead: {
    enabled: true, starter: false, price: 700,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 88, ratingBlast: 90, aiValue: 72, aiReach: 130,
    speed: 1, gravity: 1, wind: 1, hitRadius: 4,
    blastRadius: 26,               // radius of the shell's own blast
    blastPts: 12,                  // points at the centre of that blast
    cloudHeight: 170,              // how far above the impact the cloud forms
    cloudMinY: 50,                 // highest the cloud can be
    cloudMaxY: 360,                // lowest the cloud can be
    cloudHalfWidth: 110,           // half the width of the cloud
    duration: 2.8,                 // seconds the effect lasts
    interval: .28,                 // seconds between blobs, bolts or drops
    boltLength: 320,               // longest bolt
    boltPts: 16,                   // points of each bolt
    boltCarve: 7,                  // crater a bolt leaves
  },

  /* ======== DEMOLITION PACK ======== */
  sticky: {
    enabled: true, starter: false, price: 620,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 72, ratingBlast: 48, aiValue: 62, aiReach: 70,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 48,               // radius of the shell's own blast
    blastPts: 72,                  // points at the centre of that blast
    fuse: 1.6,                     // seconds between sticking and exploding
    beepInterval: .3,              // seconds between beeps
  },
  bunkerbuster: {
    enabled: true, starter: false, price: 640,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 76, ratingBlast: 52, aiValue: 62, aiReach: 90,
    speed: 1, gravity: 1, wind: 1, hitRadius: 4,
    blastRadius: 24,               // radius of the shell's own blast
    blastPts: 8,                   // points at the centre of that blast
    digDepth: 42,                  // how far it digs down
    digSpeed: 300,                 // digging speed (px/s)
    digRadius: 11,                 // radius of the shaft it digs
    delay: .22,                    // seconds between the three blasts
    blasts: 3,                     // number of blasts after the first (for the description)
    blast2Radius: 44,              // first underground blast: smallest
    blast2Pts: 12,
    blast3Radius: 56,              // second underground blast
    blast3Pts: 20,
    blast4Radius: 70,              // third underground blast: biggest
    blast4Pts: 36,
  },
  faultline: {
    enabled: true, starter: false, price: 600,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 60, ratingBlast: 90, aiValue: 52, aiReach: 120,
    speed: 1, gravity: 1, wind: 1, hitRadius: 4,
    blastRadius: 26,               // radius of the shell's own blast
    blastPts: 14,                  // points at the centre of that blast
    crackSpeed: 420,               // how fast the crack races (px/s)
    maxCrack: 420,                 // how far the crack runs at most
    crackDepth: 14,                // depth of the crack below the surface
    crackRadius: 12,               // radius of terrain removed along the crack
    crackWidth: 16,                // a tank this close to the crack is hit once
    crackPts: 12,                  // points for a tank on the crack (fall damage adds to it)
  },

  /* ======== ORBIT PACK ======== */
  drone: {
    enabled: true, starter: false, price: 640,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 78, ratingBlast: 34, aiValue: 64, aiReach: 90,
    speed: 1, gravity: 1, wind: 1, hitRadius: 4,
    blastRadius: 22,               // radius of the shell's own blast
    blastPts: 12,                  // points at the centre of that blast
    droneHeight: 120,              // how high the drone flies above the impact
    droneSpeed: 560,               // drone speed (px/s)
    bombs: 6,                      // bombs dropped
    bombInterval: .16,             // seconds between bombs
    droneSpread: 46,               // sideways scatter of the bombs
    bombDropSpeed: 40,             // starting fall speed of a bomb
    bombRadius: 28,                // blast radius of a bomb
    bombPts: 14,                   // points of a bomb
  },
  gravityslam: {
    enabled: true, starter: false, price: 600,
    damage: 1, radius: 1, kick: 0,
    ratingPower: 58, ratingBlast: 100, aiValue: 54, aiReach: 110,
    speed: 1, gravity: 1, wind: 1, hitRadius: 4,
    blastRadius: 20,               // radius of the shell's own blast
    blastPts: 6,                   // points at the centre of that blast
    slamRange: 150,                // tanks this close (sideways) get lifted
    liftSpeed: 480,                // upward speed given to a lifted tank
    hangTime: .55,                 // seconds before the slam
    slamSpeed: 650,                // downward speed of the slam
    slamPts: 52,                   // points for a tank slammed on target (falls off with distance)
  },
  triplebeam: {
    enabled: true, starter: false, price: 660,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 86, ratingBlast: 30, aiValue: 74, aiReach: 70,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 24,               // radius of the shell's own blast
    blastPts: 14,                  // points at the centre of that blast
    beams: 3,                      // spots marked and beams fired
    spotSpread: 34,                // distance between the spots
    markDelay: .45,                // seconds of marking before the first beam
    beamDelay: .22,                // seconds between beams
    beamHalfWidth: 11,             // half the width of a beam
    beamDepth: 30,                 // how far the beam cuts below the surface
    hitRange: 26,                  // a tank this close to a beam is hit
    hitPts: 26,                    // points of a beam hit
    hitLift: 160,                  // upward speed given to a tank hit
  },

  /* ======== FOUNDRY PACK ======== */
  molten: {
    enabled: true, starter: false, price: 620,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 68, ratingBlast: 46, aiValue: 46, aiReach: 70,
    speed: .72, gravity: .9, wind: .6, hitRadius: 4,
    blastRadius: 34,               // radius of the shell's own blast
    blastPts: 68,                  // points at the centre of that blast
    rampHalfWidth: 44,             // half the width of the ramp it cools into
    rampHeight: 58,                // height of the ramp at its centre
  },
  ironrain: {
    enabled: true, starter: false, price: 660,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 84, ratingBlast: 52, aiValue: 68, aiReach: 110,
    speed: 1, gravity: 1, wind: 1, hitRadius: 4,
    blastRadius: 24,               // radius of the shell's own blast
    blastPts: 12,                  // points at the centre of that blast
    slugs: 9,                      // iron slugs dropped
    rowWidth: 140,                 // width of the row around the impact point
    slugJitter: 8,                 // random sideways offset of a slug
    slugInterval: .06,             // seconds between slugs
    slugSpeed: 200,                // starting fall speed of a slug
    slugRadius: 36,                // blast radius of a slug
    slugPts: 20,                   // points of a slug
  },
  steelstorm: {
    enabled: true, starter: false, price: 680,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 90, ratingBlast: 38, aiValue: 70, aiReach: 110,
    speed: 1, gravity: .9, wind: .7, hitRadius: 3,
    blastRadius: 34,               // radius of the shell's own blast
    blastPts: 24,                  // points at the centre of that blast
    bolts: 5,                      // steel bolts in the fan
    fanAngle: 18,                  // total width of the fan (degrees)
    jitter: 1.5,                   // random angle on each bolt (degrees, +/-)
    bounces: 3,                    // bounces or ricochets before it bursts
    bounciness: .8,                // bounce strength
  },

  /* ======== QUAKE PACK ======== */
  temblor: {
    enabled: true, starter: false, price: 600,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 62, ratingBlast: 84, aiValue: 50, aiReach: 130,
    speed: 1, gravity: 1, wind: 1, hitRadius: 4,
    blastRadius: 26,               // radius of the shell's own blast
    blastPts: 10,                  // points at the centre of that blast
    waveReach: 230,                // how far the shockwave runs each way
    waveSpeed: 520,                // how fast it runs (px/s)
    wavePts: 52,                   // points for a tank it hits (falls off with distance)
    waveTip: 260,                  // sideways throw on a tank it hits
    waveLift: 250,                 // upward throw on a tank it hits
  },
  sinkhole: {
    enabled: true, starter: false, price: 640,
    damage: 1, radius: 1, kick: 0,
    ratingPower: 54, ratingBlast: 96, aiValue: 44, aiReach: 110,
    speed: 1, gravity: 1, wind: 1, hitRadius: 4,
    blastRadius: 26,               // radius of the shell's own blast
    blastPts: 12,                  // points at the centre of that blast
    holeWidth: 54,                 // half the width of the hole
    holeDepth: 140,                // how deep the hole ends up
    sinkSpeed: 42,                 // how fast the hole opens downward (px/s)
    sinkPts: 42,                   // points for a tank caught above the hole
  },
  aftershock: {
    enabled: true, starter: false, price: 660,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 78, ratingBlast: 70, aiValue: 66, aiReach: 105,
    speed: 1, gravity: 1, wind: 1, hitRadius: 4,
    blastRadius: 62,               // radius of the shell's own blast
    blastPts: 46,                  // points at the centre of that blast
    echo1Radius: 50,               // second blast: smaller and weaker
    echo1Pts: 20,
    echo2Radius: 40,               // third blast
    echo2Pts: 12,
    echoOffsets: 26,               // how far off center the extra blasts land
    echoDelay: .32,                // seconds between the blasts
  },

  /* ======== NOVA PACK ======== */
  sunspot: {
    enabled: true, starter: false, price: 620,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 70, ratingBlast: 58, aiValue: 50, aiReach: 70,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 30,               // radius of the shell's own blast
    blastPts: 30,                  // points at the centre of that blast
    flareRange: 70,                // how close a tank must come for the flare to fire
    flarePts: 40,                  // points of the flare's shot
    flareLife: 3.2,                // seconds the flare waits before fading
    flareLift: 170,                // upward speed given to the tank it fires at
  },
  plasmaarc: {
    enabled: true, starter: false, price: 660,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 82, ratingBlast: 44, aiValue: 68, aiReach: 110,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 34,               // radius of the shell's own blast
    blastPts: 20,                  // points at the centre of that blast
    links: 2,                      // tanks the bolt chains to
    chainRange: 260,               // how far a chain link reaches
    chainPts: 34,                  // points of the first chain hit
    chainFalloff: .7,              // each next link scores this share
    chainLift: 170,                // upward speed given to a chained tank
  },
  supernova: {
    enabled: true, starter: false, price: 680,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 98, ratingBlast: 62, aiValue: 80, aiReach: 120,
    speed: 1, gravity: 1, wind: 1, hitRadius: 4,
    blastRadius: 18,               // radius of the shell's own blast
    blastPts: 6,                   // points at the centre of that blast
    chargeTime: .8,                // seconds of charging before the burst
    burstRadius: 120,              // radius of the wide ring
    burstPts: 92,                  // points at the centre of the burst
    burstKick: 1.1,                // how hard the ring pushes tanks outward
  },

  /* ======== VENOM PACK ======== */
  acidcloud: {
    enabled: true, starter: false, price: 600,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 66, ratingBlast: 72, aiValue: 50, aiReach: 130,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 20,               // radius of the shell's own blast
    blastPts: 8,                   // points at the centre of that blast
    cloudHeight: 150,              // how far above the impact the cloud forms
    cloudMinY: 50,                 // highest the cloud can be
    cloudMaxY: 360,                // lowest the cloud can be
    duration: 3.4,                 // seconds the effect lasts
    interval: .075,                // seconds between blobs, bolts or drops
    cloudHalfWidth: 120,           // half the width of the cloud
    dropSpeed: 80,                 // starting fall speed of a drop
    dropRadius: 12,                // blast radius of each drop
    dropPts: 6,                    // points of each drop
    dropCarve: 1.4,                // crater size multiplier of each drop
    dropGravity: 1.1,              // gravity on the drops
    dropWind: .15,                 // wind effect on the drops
  },
  toxicbloom: {
    enabled: true, starter: false, price: 620,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 60, ratingBlast: 80, aiValue: 46, aiReach: 120,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 34,               // radius of the shell's own blast
    blastPts: 24,                  // points at the centre of that blast
    gasRadius: 110,                // radius the cloud spreads to
    gasSpeed: 90,                  // how fast the cloud spreads (px/s)
    gasTime: 3,                    // seconds the cloud lasts
    gasDps: 12,                    // points per second to any tank inside
  },
  corrosionmine: {
    enabled: true, starter: false, price: 640,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 74, ratingBlast: 50, aiValue: 56, aiReach: 70,
    speed: 1, gravity: 1, wind: 1, hitRadius: 4,
    blastRadius: 24,               // radius of the shell's own blast
    blastPts: 24,                  // points at the centre of that blast
    mineLife: 3.2,                 // seconds the mine waits before going inert
    triggerRange: 72,              // how close a tank must drive for the mine to fire
    coneRange: 150,                // how far the acid cone reaches
    coneSpread: .45,               // spread of the acid cone (radians, +/-)
    coneSpeedMin: 120,             // slowest acid droplet
    coneSpeedMax: 300,             // fastest acid droplet
    conePts: 50,                   // points for a tank in the cone
    coneCarve: 22,                 // how much ground the acid dissolves
  },

  /* ======== MIRAGE PACK ======== */
  cloakshell: {
    enabled: true, starter: false, price: 600,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 64, ratingBlast: 36, aiValue: 44, aiReach: 60,
    speed: 1, gravity: 1, wind: 1, hitRadius: 3,
    blastRadius: 36,               // radius of the shell's own blast
    blastPts: 64,                  // points at the centre of that blast
    aimErrorMin: 120,              // closest the bot's guess can be to a cloaked tank (px)
    aimErrorMax: 180,              // farthest that guess can be
  },
  decoybeacon: {
    enabled: true, starter: false, price: 620,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 58, ratingBlast: 42, aiValue: 46, aiReach: 70,
    speed: 1, gravity: 1, wind: 1, hitRadius: 4,
    blastRadius: 42,               // radius of the shell's own blast
    blastPts: 58,                  // points at the centre of that blast
  },
  phaseshift: {
    enabled: true, starter: false, price: 640,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 80, ratingBlast: 30, aiValue: 70, aiReach: 55,
    speed: 1.25, gravity: .8, wind: .5, hitRadius: 3,
    blastRadius: 30,               // radius of the shell's own blast
    blastPts: 80,                  // points at the centre of that blast
    pierceDepth: 90,               // pixels it punches through
    tunnelRadius: 4,               // radius of the hole it leaves
  },

  /* ======== SKYFALL PACK ======== */
  carpetbomber: {
    enabled: true, starter: false, price: 640,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 88, ratingBlast: 48, aiValue: 70, aiReach: 120,
    speed: 1, gravity: 1, wind: 1, hitRadius: 4,
    blastRadius: 22,               // radius of the shell's own blast
    blastPts: 10,                  // points at the centre of that blast
    bombs: 8,                      // bombs dropped
    pathHalf: 80,                  // half the length of the bomb line
    planeY: 70,                    // height the plane flies at
    planeSpeed: 520,               // plane speed (px/s)
    bombDrop: 60,                  // starting fall speed of a bomb
    bombRadius: 40,                // blast radius of a bomb
    bombPts: 14,                   // points of a bomb
  },
  glidebomb: {
    enabled: true, starter: false, price: 660,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 76, ratingBlast: 40, aiValue: 70, aiReach: 80,
    speed: 1.15, gravity: .45, wind: .5, hitRadius: 3,
    blastRadius: 40,               // radius of the shell's own blast
    blastPts: 76,                  // points at the centre of that blast
    armDelay: .25,                 // seconds before it becomes active
    diveRange: 220,                // how close (sideways) to the enemy it dives
    diveHeight: 20,                // it must still be this high above the enemy
    diveSpeed: 300,                // downward speed of the dive
    diveGravity: 1.1,              // gravity during the dive
  },
  skyhook: {
    enabled: true, starter: false, price: 660,
    damage: 1, radius: 1, kick: 1,
    ratingPower: 70, ratingBlast: 34, aiValue: 64, aiReach: 50,
    speed: 1, gravity: 1, wind: 1, hitRadius: 4,
    blastRadius: 34,               // radius of the shell's own blast
    blastPts: 22,                  // points at the centre of that blast
    grabRange: 46,                 // how close the impact must be to grab a tank
    liftSpeed: 480,                // upward speed given to a lifted tank
    minLift: 40,                   // lift needed before a drop scores
    fullLift: 190,                 // lift that scores the full drop points
    fallPts: 48,                   // points for the drop
    timeout: 4,                    // safety seconds before the effect ends
  },
});
