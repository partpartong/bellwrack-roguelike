# bellwrack-deckbuilder
[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/partpartong/bellwrack-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/partpartong/bellwrack-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Bellwrack** — a roguelike deckbuilder about a drowned bell tower. The ninth
bell is sinking, and the things below have learned to ring it. You are the
keeper: climb eight flooded floors room by room, build your deck from what
the tide gives up, and silence the Bellwrack Warden at the top.

## How it plays

- 🗺 **A branching map of rooms ends the run.** Every seed deals a new tower:
  battles, elites, rests, a smuggler's shop, strange events, and the boss
  bell on floor 8. Glowing rooms are reachable; the road you travelled stays
  lit in brass, so route planning (elite for a relic? rest before the boss?
  shop while the purse is heavy?) is the game between the games.
- 🂠 **A real deck, hand and discard.** Start with 10 cards, draw 5 a turn,
  reshuffle the discard when the deck runs dry. Deck and discard piles sit on
  the table with live counts — click either to inspect it.
- ⚡ **3 Energy a turn**, shown on a brass orb. Click a card, then click its
  target; skills and powers play at once. Keys **1–9** select a card, **E** or
  **Space** ends the turn, **Esc** cancels.
- ⚔ **Enemies telegraph their intent.** The badge above each drowned thing
  shows exactly what it will do next — attack for X (or X×3), gain Block,
  swell with Strength, hex you with Weak or Vulnerable — with damage already
  adjusted for its Strength and Weak. Block the big hits, punish the buffs.
- ☠ **Cards that combine into plans.** 22 reward cards across three rarities:
  Poison that ticks through Block and feeds on itself (Brine Needle, Salt in
  the Wound, Drowned Choir), multi-hits that love Strength (Gull Frenzy,
  Maelstrom), Block that becomes damage (Keelhaul, Barnacle Shell, Echo
  Chamber), draw and Energy engines (Chart the Swell, Second Wind, Tide
  Ledger), and Powers that change every later turn.
- 💀 **Elites pay in relics** — Brass Compass, Whale-Oil Lamp, Smuggler's
  Purse and friends bend the rules of every battle after.
- 🔥 **Rests** heal 30% or upgrade a card forever. 🪙 **The shop** sells cards
  and a relic, and will remove a card from your deck for a fee. ❓ **Events**
  offer gambles: pry the grate, take the coin or the cards, pay the choir.
- 🔔 **The Warden** cracks at half health and rings louder (+3 Strength).
  Win and the harbour hears one clear note; die and the tide takes the keeper.
- 🎲 **Seeded runs.** Add `?seed=anything` to the address to replay or share
  an exact tower — same map, same encounters, same rewards.
- 🔊 WebAudio sound (bell tolls, wet thuds, coin) and hand-drawn inline SVG
  portraits. No libraries, no image or audio files, no network.

## Run it

Build the make.fun output (game + screenshots + dossier):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Or just play it — serve the `game/` folder with any static server:

```sh
python3 -m http.server 8000 --directory game
# then open http://localhost:8000/  (try ?seed=7)
```

## Layout

- `main.ts` — Node 22 entrypoint; copies `game/` + `screenshots/` to the
  output dir and writes `dossier.json` via `vendor/makefun-game.ts`.
- `game/src/cards.js` — the 10-card starter deck and 22-card reward pool,
  each card's text and effects side by side.
- `game/src/enemies.js` — the drowned things, their intent patterns,
  encounter tables and relics.
- `game/src/map-gen.js` — the branching tower map with planning guarantees.
- `game/src/battle.js` — turn-based combat rules: Energy, Block, Poison,
  Weak, Vulnerable, Strength, Powers, telegraphed intents.
- `game/src/render.js` — every screen (title, map, battle, reward, rest,
  shop, event, victory, defeat) as HTML.
- `game/src/main.js` — run state, room routing, click and keyboard input.
- `game/src/art.js`, `game/src/audio.js`, `game/src/random.js`,
  `game/src/shots.js` — SVG portraits, synth audio, seeded RNG, screenshot
  staging (`?shot=cover|map|reward|boss&seed=7`).

<sub>Entered on [make.fun](https://make.fun/?ref=z9rvw19w&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
