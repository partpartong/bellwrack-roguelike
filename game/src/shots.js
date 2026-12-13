// shots.js — screenshot staging: ?shot=cover|map|reward|boss&seed=7 drops
// straight into a rich, honest game state (real cards, real intents, real
// map) so the entry's screenshots show Bellwrack at its most complete.
// Everything here is built from the same modules the game itself uses.

import { SeededRandom } from "./random.js";
import { makeCardInstance, starterDeck } from "./cards.js";
import { relicDef } from "./enemies.js";
import { generateTowerMap, nextNodeIds } from "./map-gen.js";
import { createBattle } from "./battle.js";

/** A mid-run keeper: some gold, two relics, a deck that has grown. */
function stagedRun(seedText) {
  const rng = new SeededRandom(seedText);
  const deck = [
    ...starterDeck(),
    makeCardInstance("brine-needle"),
    makeCardInstance("gull-frenzy", true),
    makeCardInstance("cracked-bell"),
    makeCardInstance("chart-the-swell"),
    makeCardInstance("iron-lungs"),
    makeCardInstance("foghorn-blast"),
  ];
  return {
    rng,
    hp: 54,
    maxHp: 72,
    gold: 137,
    deck,
    relics: ["brass-compass", "tarred-boots"],
    map: generateTowerMap(rng),
    currentId: null,
    visited: [],
    floor: 4,
    stats: { slain: 9, cardsPlayed: 41, goldEarned: 168 },
  };
}

function baseState(seedText, run, screen) {
  return {
    screen,
    seedText,
    run,
    battle: null,
    reward: null,
    shop: null,
    event: null,
    availableIds: [],
    ui: { selected: null, modal: null, floaters: [], banner: "" },
  };
}

function cards(...ids) {
  return ids.map((id) =>
    id.endsWith("+")
      ? makeCardInstance(id.slice(0, -1), true)
      : makeCardInstance(id),
  );
}

/** Cover: a full battle — 5-card hand, 3/3 Energy, two telegraphed intents. */
function stageCover(seedText) {
  const run = stagedRun(seedText);
  run.floor = 4;
  const state = baseState(seedText, run, "battle");
  const battle = createBattle({
    rng: run.rng,
    run,
    enemyIds: ["barnacle-brute", "gull-harrier"],
    kind: "battle",
  });
  battle.turn = 3;
  battle.energy = 3;
  battle.playerBlock = 5;
  battle.playerStrength = 1;
  battle.hand = cards(
    "cracked-bell", "gull-frenzy+", "salt-ward", "brine-needle", "chart-the-swell",
  );
  battle.drawPile = cards(
    "toll-strike", "salt-ward", "riptide-jab", "bellows-breath",
    "toll-strike", "salt-ward", "iron-lungs", "foghorn-blast",
  );
  battle.discardPile = cards(
    "toll-strike", "toll-strike", "salt-ward", "salt-ward",
    "riptide-jab", "bellows-breath",
  );
  const [brute, gull] = battle.enemies;
  brute.hp = 23;
  brute.maxHp = 38;
  brute.poison = 3;
  brute.vulnerable = 1;
  brute.strength = 1;
  brute.intent = { kind: "attack", dmg: 8, hits: 1 };
  gull.hp = 17;
  gull.maxHp = 24;
  gull.intent = { kind: "hex", status: "weak", amount: 1 };
  battle.log = [
    "Barnacle Brute strikes you. Block absorbs 6.",
    "— Turn 3: your move —",
    "You play Cracked Bell.",
    "Barnacle Brute gains 1 Vulnerable.",
    "Gull Harrier screeches a hex…",
  ];
  state.battle = battle;
  state.ui.floaters = [
    { id: 1, target: brute.uid, text: "-11", cls: "", x: 46, createdAt: Date.now() },
  ];
  return state;
}

/** Map: a travelled road up the tower, glowing choices, boss in sight. */
function stageMap(seedText) {
  const run = stagedRun(seedText);
  const state = baseState(seedText, run, "map");
  // Walk a real road up the generated map so the travelled path is honest.
  let current = run.map.startIds[1] ?? run.map.startIds[0];
  run.visited = [current];
  for (let step = 0; step < 3; step++) {
    const next = nextNodeIds(run.map, current);
    if (!next.length) break;
    current = next[Math.floor(next.length / 2)];
    run.visited.push(current);
  }
  run.currentId = current;
  run.floor = run.map.nodes.get(current).row + 1;
  state.availableIds = nextNodeIds(run.map, current);
  state.ui.banner =
    "Glowing rooms are within reach. An elite for a relic, a rest before the boss — plan the whole road.";
  return state;
}

/** Reward: an elite's spoils — gold, a relic, three cards to choose from. */
function stageReward(seedText) {
  const run = stagedRun(seedText);
  run.floor = 5;
  run.relics.push("whale-oil-lamp");
  const state = baseState(seedText, run, "reward");
  state.reward = {
    kind: "elite",
    gold: 47,
    relic: relicDef("whale-oil-lamp"),
    cards: cards("maelstrom", "drowned-choir", "echo-chamber"),
  };
  return state;
}

/** Boss: the Warden mid-fight, Powers running, a triple-hit telegraphed. */
function stageBoss(seedText) {
  const run = stagedRun(seedText);
  run.hp = 41;
  run.floor = 8;
  run.relics.push("whale-oil-lamp", "iron-bell-clapper");
  run.deck.push(
    makeCardInstance("maelstrom"),
    makeCardInstance("tide-ledger"),
    makeCardInstance("wax-and-wick", true),
  );
  const state = baseState(seedText, run, "battle");
  const battle = createBattle({
    rng: run.rng,
    run,
    enemyIds: ["bellwrack-warden"],
    kind: "boss",
  });
  battle.turn = 6;
  battle.energy = 3;
  battle.playerHp = 41;
  battle.playerBlock = 8;
  battle.playerStrength = 2;
  battle.powers = [
    { powerId: "iron-lungs", up: false },
    { powerId: "tide-ledger", up: false },
  ];
  battle.hand = cards(
    "maelstrom", "wax-and-wick+", "brine-needle", "second-wind", "undertow",
  );
  battle.drawPile = cards(
    "toll-strike", "salt-ward", "chart-the-swell", "gull-frenzy+",
    "cracked-bell", "riptide-jab", "bellows-breath",
  );
  battle.discardPile = cards(
    "toll-strike", "salt-ward", "foghorn-blast", "salt-ward",
    "toll-strike", "tarred-rope", "keelhaul", "salt-ward",
  );
  const warden = battle.enemies[0];
  warden.hp = 94;
  warden.poison = 4;
  warden.strength = 3;
  warden.intent = { kind: "attack", dmg: 6, hits: 3 };
  battle.log = [
    "The Warden cracks — and rings louder! +3 Strength.",
    "Poison bites The Bellwrack Warden for 4.",
    "— Turn 6: your move —",
    "Iron Lungs: +3 Block. Tide Ledger: draw +1.",
  ];
  state.battle = battle;
  return state;
}

/** Entry point used by main.js when ?shot= is present. */
export function stageShot(shotName, seedText) {
  switch (shotName) {
    case "map":
      return stageMap(seedText);
    case "reward":
      return stageReward(seedText);
    case "boss":
      return stageBoss(seedText);
    case "cover":
    default:
      return stageCover(seedText);
  }
}
