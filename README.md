# Emberbanner — Turn-Based Tactics

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/danipersonallll/ramdan-emberbanner-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/danipersonallll/ramdan-emberbanner-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

Built for [make.fun](https://make.fun).


Four heroes. Six enemies. One ruinfield of pine forest, hills, broken walls
and a river that funnels everyone into the killing ground. **Emberbanner** is
a complete, original turn-based tactics game that runs offline in a desktop
browser from static files — no build step, no network requests, all art drawn
in code on a canvas, all sound synthesized with WebAudio.

![Cover](screenshots/1-cover.png)

## How to play

Open `game/index.html` in Chrome (or serve the folder with any static server).

**Goal:** defeat all 6 of the Ashen Company before your 4 heroes fall.

- **Turn order:** the fastest unit acts first — see the portrait bar up top.
  On a hero's turn you may **move once and take one action** (attack, ability,
  or Wait), in any order.
- **Move:** blue tiles show where the active hero can walk; the number is the
  terrain cost and the dotted line is the path. Red corner-ticks mark weapon
  range without hiding the board.
- **Attack:** hover an enemy for the honest preview — hit % with every
  modifier named (flanking, high ground, forest cover, evasion), damage after
  armour, and the counterattack coming back. Click to lock, click again (or
  Enter) to strike. When a shot misses, the game tells you why:
  *"Missed! Rolled 81 vs 74% — pine forest cover."*
- **Abilities (Q):** Bram's **Shield Wall** guards himself and adjacent
  allies (+3 armour), Sella's **Volley** splashes enemies beside her target,
  Corin's **Fireball** explodes in a cross (friendly fire!), Mira's **Mend**
  heals 13 HP. Each has a cooldown.
- **Keyboard:** arrows/WASD move the cursor, Enter confirms, Q ability,
  E wait, Esc cancel, H help, R restart.

## Positioning is the game

- **Forest & ruins** give cover (−25%/−15% to be hit, less damage) and block
  arrows and hexes — lure enemies into the open.
- **Hills** grant +10% hit, +1 damage and **+1 range** for ranged units.
- **Flanking:** an ally beside your target adds +15% hit and +2 damage —
  combo your heroes instead of charging alone.
- **Counterattacks:** a defender who survives and can reach you strikes back.
  The preview warns you first.
- **The river** is impassable: hold the crossings with Shield Wall and let the
  war hound and skirmisher come to you.

The enemy AI hunts your fragile heroes first, prefers cover and high ground,
secures kills when it can, and avoids standing beside Bram. Charging in
blindly loses; using terrain and flanks wins with heroes to spare. The
victory/defeat screen reports rounds, damage, accuracy, kills and healing.

## The banner and the company

| Hero | Class | Role |
| --- | --- | --- |
| Bram | Knight | Tower shield, Shield Wall, holds the line |
| Sella | Archer | Range 2–4 bow, Volley splash |
| Corin | Mage | Fireball blast cross, ignores cover |
| Mira | Healer | Mend, keeps the banner standing |

Against them: Ghor the Brute, Vex the Skirmisher, Rusk the War Hound,
Tamm the Arbalist, Odessa the Hexer and Pell the Spearman.

## Source layout

`game/index.html` is a thin shell; the game is ES modules under `game/src/`,
one job per file: `config.js` (classes, terrain, map, tuning), `board.js`
(movement/range/line-of-sight), `combat.js` (previews and resolution),
`state.js` (battle state and initiative), `ai.js` (enemy brain),
`actions.js` (moves, strikes, abilities, animation), `figures.js` (unit
art), `render.js` (terrain and overlays), `hud.js` (turn order, panels,
preview, log), `input.js`, `audio.js`, `random.js` (seeded dice) and
`shots.js` (the `?shot=` screenshot scenes; `?seed=N` fixes every roll).

## License

MIT — see [LICENSE](LICENSE).
