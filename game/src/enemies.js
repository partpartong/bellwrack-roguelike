// enemies.js — the drowned things that haunt the bell tower, and the
// encounters the map deals out. Each enemy has a weighted intent pattern:
// battle.js rolls one intent per turn from it, so what an enemy threatens
// next is always shown before it happens and can be planned around.
//
// Intent kinds: attack {dmg, hits} · defend {amount} · buff {strength}
//               hex {status, amount} · attackHex {dmg, status, amount}

export const ENEMY_DEFS = {
  "tide-rat": {
    name: "Tide Rat", art: "rat", hp: [17, 22],
    pattern: [
      { kind: "attack", dmg: 5, hits: 1, weight: 5 },
      { kind: "attack", dmg: 2, hits: 3, weight: 3 },
      { kind: "defend", amount: 5, weight: 2 },
    ],
  },
  "gull-harrier": {
    name: "Gull Harrier", art: "gull", hp: [21, 26],
    pattern: [
      { kind: "attack", dmg: 3, hits: 2, weight: 5 },
      { kind: "attack", dmg: 7, hits: 1, weight: 3 },
      { kind: "hex", status: "weak", amount: 1, weight: 2 },
    ],
  },
  "barnacle-brute": {
    name: "Barnacle Brute", art: "brute", hp: [34, 41],
    pattern: [
      { kind: "attack", dmg: 8, hits: 1, weight: 5 },
      { kind: "defend", amount: 9, weight: 3 },
      { kind: "buff", strength: 2, weight: 2 },
    ],
  },
  "lantern-eel": {
    name: "Lantern Eel", art: "eel", hp: [25, 30],
    pattern: [
      { kind: "attack", dmg: 8, hits: 1, weight: 4 },
      { kind: "attackHex", dmg: 5, status: "vulnerable", amount: 1, weight: 3 },
      { kind: "defend", amount: 6, weight: 2 },
    ],
  },
  "drowned-acolyte": {
    name: "Drowned Acolyte", art: "acolyte", hp: [27, 33],
    pattern: [
      { kind: "attack", dmg: 9, hits: 1, weight: 4 },
      { kind: "hex", status: "vulnerable", amount: 2, weight: 2 },
      { kind: "buff", strength: 2, weight: 2 },
      { kind: "defend", amount: 7, weight: 2 },
    ],
  },
  "crab-warden": {
    name: "Crab Warden", art: "crab", hp: [78, 86], elite: true,
    pattern: [
      { kind: "attack", dmg: 14, hits: 1, weight: 4 },
      { kind: "attack", dmg: 5, hits: 2, weight: 3 },
      { kind: "defend", amount: 14, weight: 2 },
      { kind: "buff", strength: 2, weight: 2 },
    ],
  },
  "fog-wraith": {
    name: "Fog Wraith", art: "wraith", hp: [62, 70], elite: true,
    pattern: [
      { kind: "attack", dmg: 14, hits: 1, weight: 4 },
      { kind: "hex", status: "weak", amount: 2, weight: 2 },
      { kind: "attackHex", dmg: 8, status: "vulnerable", amount: 1, weight: 3 },
      { kind: "defend", amount: 10, weight: 2 },
    ],
  },
  "bellwrack-warden": {
    name: "The Bellwrack Warden", art: "warden", hp: [148, 148], boss: true,
    pattern: [
      { kind: "attack", dmg: 15, hits: 1, weight: 4 },
      { kind: "attack", dmg: 6, hits: 3, weight: 3 },
      { kind: "buff", strength: 3, weight: 2 },
      { kind: "attackHex", dmg: 10, status: "weak", amount: 1, weight: 2 },
      { kind: "defend", amount: 18, weight: 2 },
    ],
  },
};

/** Look up an enemy definition by id. */
export function enemyDef(enemyId) {
  return ENEMY_DEFS[enemyId];
}

/**
 * Pick the enemy group for a map node. `row` is how deep into the tower
 * the fight is (0 = the flooded steps, 7 = the boss bell); deeper rows
 * deal larger, nastier groups.
 */
export function rollEncounter(rng, nodeKind, row) {
  if (nodeKind === "boss") return ["bellwrack-warden"];
  if (nodeKind === "elite") return [rng.pick(["crab-warden", "fog-wraith"])];
  const tables = [
    // Rows 0-1: single weak things, or a pair of rats.
    [
      ["tide-rat"], ["gull-harrier"], ["tide-rat", "tide-rat"],
      ["barnacle-brute"], ["lantern-eel"],
    ],
    // Rows 2-3: pairs start to bite.
    [
      ["gull-harrier", "tide-rat"], ["barnacle-brute"],
      ["lantern-eel", "gull-harrier"], ["drowned-acolyte"],
      ["tide-rat", "tide-rat", "tide-rat"],
    ],
    // Rows 4-6: acolytes and brutes in company.
    [
      ["drowned-acolyte", "gull-harrier"], ["barnacle-brute", "lantern-eel"],
      ["drowned-acolyte", "drowned-acolyte"],
      ["barnacle-brute", "gull-harrier"], ["lantern-eel", "lantern-eel"],
    ],
  ];
  const table = row <= 1 ? tables[0] : row <= 3 ? tables[1] : tables[2];
  return [...rng.pick(table)];
}

/** Relics: passive treasures from elites, shops and strange events. */
export const RELIC_DEFS = [
  { id: "brass-compass", name: "Brass Compass", icon: "🧭",
    text: "Draw 1 extra card on the first turn of each battle." },
  { id: "tarred-boots", name: "Tarred Boots", icon: "🥾",
    text: "Start each battle with 6 Block." },
  { id: "whale-oil-lamp", name: "Whale-Oil Lamp", icon: "🏮",
    text: "Gain 1 extra Energy on the first turn of each battle." },
  { id: "gull-feather-charm", name: "Gull-Feather Charm", icon: "🪶",
    text: "Heal 6 HP after every Elite fight." },
  { id: "smugglers-purse", name: "Smuggler's Purse", icon: "👛",
    text: "Earn 40% more gold from battles." },
  { id: "iron-bell-clapper", name: "Iron Bell Clapper", icon: "🔩",
    text: "Start each battle with 1 Strength." },
];

/** A relic the keeper does not own yet, or null when the set is complete. */
export function rollRelic(rng, ownedIds) {
  const fresh = RELIC_DEFS.filter((relic) => !ownedIds.includes(relic.id));
  return fresh.length ? rng.pick(fresh) : null;
}

/** Look up a relic definition by id. */
export function relicDef(relicId) {
  return RELIC_DEFS.find((relic) => relic.id === relicId);
}
