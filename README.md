[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600) [![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/hioraeriska/echo-ledger-roguelike/rank.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600) [![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/hioraeriska/echo-ledger-roguelike/reward.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)

# Echo Ledger — Bank a Card, Break Their Plan

A complete roguelike deckbuilder for the browser. Every enemy shows its
intent before it acts. Your twist: **bank** cards in the Echo Ledger
instead of playing them, then release them next turn in any order —
the second release hits 50% harder, the third 100% harder. Hold a
banked card longer and it earns Interest. Bank a shield the turn the
boss telegraphs its Charge; release three attacks the turn it drops
its Guard.

## What's in the run

- 3 heroes (Auditor, Shatterer, Mender), each with a starter deck and relic
- 36 cards across Ledger / Shatter / Mend archetypes, all upgradeable
- 12 enemy kinds with readable intents: Attack, Guard, Charge, Curse,
  Drain, Rally — plus elites and a two-phase boss, the First Auditor
- A branching map of 9 floors: battles, elites, events, shops, rests, boss
- Card rewards, 12 relics, potions, gold, card removal and upgrades
- Seeded runs (type any seed), Ascension 0–3, win/lose run summary
- Keyboard + mouse: 1–5 select, B bank, E end turn, Esc deselect

## Play

Static files, no build step, no network:

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `index.html`.

![Echo Ledger combat: banked cards, enemy intents, hand and energy](screenshots/1-cover-ledger.jpg)

## Layout

- `game/src/cards.js` — card, relic and potion data
- `game/src/enemies.js` — enemy roster and intent patterns
- `game/src/state.js` — run state, seeded RNG use, map generation
- `game/src/combat.js` — turn engine: play, bank, release, intents
- `game/src/render.js` — every screen (title, map, combat, shop, rest…)
- `game/src/audio.js` — tiny WebAudio bleeps, mutable
- `main.ts` — hands `game/` + `screenshots/` to the grader with a dossier

MIT licensed. Original names, art (CSS/SVG) and sounds.
