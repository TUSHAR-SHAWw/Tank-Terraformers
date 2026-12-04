# Tank Terraformers: where things are

Open `index.html` to play. No build step. Plain scripts sharing one global scope (no import/export).
Script order in `index.html` matters. A new file needs its own `<script>` tag and should start with `'use strict';`.
For CrazyGames, upload the whole folder with `index.html` at the top level.

## For AI helpers
Open only the files needed for the task. Edit in place; do not rewrite whole files.

## JavaScript (js/)

| File | What is in it |
|---|---|
| config.js | TUNE: every balance number (physics, wind, movement, score, AI) |
| core/utils.js | screen constants and small maths/DOM helpers |
| core/audio.js | SFX and procedural music |
| world/terrain.js | map themes and destructible terrain (T) |
| world/fx.js | particles, rings, beams, floating text, screen shake (FX) |
| world/shots.js | tank driving step, projectile styles and drawing |
| world/props.js | scenery drawing |
| world/tank-paint.js | tank paint finishes |
| world/world.js | World: tanks, projectiles, explosions, rendering |
| weapons/core.js | def() and shared weapon behaviours (load before other weapon files) |
| weapons/blast-bounce-smart.js | Blast, Bounce, Roll and Smart weapons |
| weapons/spread.js | splitting and spreading weapons |
| weapons/terrain-utility.js | terrain, utility and burrowing weapons |
| weapons/fire-energy.js | fire, acid, ice and energy weapons |
| weapons/tactical-sky.js | tactical, chaos and sky weapons |
| weapons/traps-paint.js | traps, paint, big terrain, category colours |
| ai/ai.js | bot aiming, drafting, difficulty |
| ui/icons.js | weapon icons |
| data/settings.js | game options, starter weapons, ranks |
| data/tanks.js | tank models and paints |
| data/save.js | save data, coins, unlocks |
| ui/store.js | tank previews and the shop |
| ui/tutorial.js | coach-mark tutorial |
| ui/stage.js | auto-aim, screen fitting, tooltips, game state G |
| ui/performance.js | graphics quality (Auto / High / Low) |
| ui/title.js | title screen and demo battle |
| ui/draft.js | weapon draft screen |
| game/match.js | match flow: start, turns, firing |
| game/results.js | victory/defeat effects and results |
| ui/hud.js | weapon tray and HUD |
| ui/input.js | keyboard, mouse and touch controls |
| ui/pause-settings.js | settings, pause, strategy tips |
| ui/aim-overlay.js | aim path drawn on the canvas |
| game/loop.js | main loop |
| boot.js | start-up and CrazyGames SDK (load last) |

## Styles (css/)

| File | What is in it |
|---|---|
| base.css | colours, buttons, panels |
| title.css | title screen |
| hud.css | in-battle HUD, controls, weapon tray, tooltip |
| draft.css | weapon draft screen |
| menus.css | results, main menu, tips, help, pause |
| store.css | coins and tank/weapon store |
| tutorial.css | tutorial, coach marks, rotate-device notice |
| tank-picker.css | tank picker and store tabs (overrides, keep last) |

## Common edits

- Balance numbers: `js/config.js`
- One weapon's stats or behaviour: search its name in `js/weapons/`; its look is `WSTY` in `js/world/shots.js`; its icon is in `js/ui/icons.js`
- A new weapon may also need an entry in the AI lists (`js/ai/ai.js`) and starter list (`js/data/settings.js`)
- Screen layout/text: `index.html`
