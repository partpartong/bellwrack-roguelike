// cards.js — every card in Bellwrack: the 10-card starter deck and the
// 22-card reward pool. A card definition is data plus two small functions:
// text(upgraded) is what the player reads, effects(upgraded) is the list of
// effect steps battle.js resolves. Keeping both beside the numbers means a
// card can never promise one thing and do another.
//
// Effect kinds battle.js understands:
//   damage {amount, hits}      block {amount}        draw {amount}
//   energy {amount}            poison {amount}       vulnerable {amount}
//   weak {amount}              strength {amount}     heal {amount}
//   damageAll {amount}         poisonAll {amount}    vulnerableAll {amount}
//   blockDamage {bonus}        damage = your current Block + bonus
//   blockPerHand {per}         Block for each other card in hand
//   poisonIfPoisoned {amount}  extra Poison only if the target is poisoned
//   power {powerId}            a lasting battle effect (see POWERS below)

export const RARITY_LABEL = {
  starter: "Starter",
  common: "Common",
  uncommon: "Uncommon",
  rare: "Rare",
};

export const CARD_DEFS = [
  // ---- Starter deck -------------------------------------------------------
  {
    id: "toll-strike", name: "Toll Strike", cost: 1, type: "attack",
    rarity: "starter", target: "enemy", icon: "🔔",
    text: (up) => `Deal ${up ? 9 : 6} damage.`,
    effects: (up) => [{ kind: "damage", amount: up ? 9 : 6, hits: 1 }],
  },
  {
    id: "salt-ward", name: "Salt Ward", cost: 1, type: "skill",
    rarity: "starter", target: "self", icon: "🧂",
    text: (up) => `Gain ${up ? 8 : 5} Block.`,
    effects: (up) => [{ kind: "block", amount: up ? 8 : 5 }],
  },
  {
    id: "riptide-jab", name: "Riptide Jab", cost: 0, type: "attack",
    rarity: "starter", target: "enemy", icon: "🌊",
    text: (up) => `Deal ${up ? 5 : 3} damage.`,
    effects: (up) => [{ kind: "damage", amount: up ? 5 : 3, hits: 1 }],
  },
  {
    id: "bellows-breath", name: "Bellows Breath", cost: 1, type: "skill",
    rarity: "starter", target: "self", icon: "💨",
    text: (up) => `Gain ${up ? 6 : 4} Block. Draw 1 card.`,
    effects: (up) => [
      { kind: "block", amount: up ? 6 : 4 },
      { kind: "draw", amount: 1 },
    ],
  },

  // ---- Common rewards -----------------------------------------------------
  {
    id: "brine-needle", name: "Brine Needle", cost: 1, type: "attack",
    rarity: "common", target: "enemy", icon: "🪡",
    text: (up) => `Deal ${up ? 6 : 4} damage. Apply ${up ? 5 : 3} Poison.`,
    effects: (up) => [
      { kind: "damage", amount: up ? 6 : 4, hits: 1 },
      { kind: "poison", amount: up ? 5 : 3 },
    ],
  },
  {
    id: "gull-frenzy", name: "Gull Frenzy", cost: 1, type: "attack",
    rarity: "common", target: "enemy", icon: "🕊",
    text: (up) => `Deal ${up ? 4 : 3} damage 3 times.`,
    effects: (up) => [{ kind: "damage", amount: up ? 4 : 3, hits: 3 }],
  },
  {
    id: "chart-the-swell", name: "Chart the Swell", cost: 1, costUp: 0,
    type: "skill", rarity: "common", target: "self", icon: "🧭",
    text: () => "Draw 2 cards.",
    effects: () => [{ kind: "draw", amount: 2 }],
  },
  {
    id: "foghorn-blast", name: "Foghorn Blast", cost: 2, type: "attack",
    rarity: "common", target: "all", icon: "📣",
    text: (up) => `Deal ${up ? 10 : 7} damage to ALL enemies.`,
    effects: (up) => [{ kind: "damageAll", amount: up ? 10 : 7 }],
  },
  {
    id: "tarred-rope", name: "Tarred Rope", cost: 1, type: "skill",
    rarity: "common", target: "enemy", icon: "🪢",
    text: (up) => `Apply ${up ? 3 : 2} Weak.${up ? " Draw 1 card." : ""}`,
    effects: (up) =>
      up
        ? [{ kind: "weak", amount: 3 }, { kind: "draw", amount: 1 }]
        : [{ kind: "weak", amount: 2 }],
  },
  {
    id: "cracked-bell", name: "Cracked Bell", cost: 1, type: "attack",
    rarity: "common", target: "enemy", icon: "💥",
    text: (up) =>
      `Deal ${up ? 11 : 8} damage. Apply ${up ? 2 : 1} Vulnerable.`,
    effects: (up) => [
      { kind: "damage", amount: up ? 11 : 8, hits: 1 },
      { kind: "vulnerable", amount: up ? 2 : 1 },
    ],
  },
  {
    id: "second-wind", name: "Second Wind", cost: 0, type: "skill",
    rarity: "common", target: "self", icon: "🍃", exhaust: true,
    text: (up) => `Gain 1 Energy.${up ? " Draw 1 card." : ""} Exhaust.`,
    effects: (up) =>
      up
        ? [{ kind: "energy", amount: 1 }, { kind: "draw", amount: 1 }]
        : [{ kind: "energy", amount: 1 }],
  },
  {
    id: "keelhaul", name: "Keelhaul", cost: 1, type: "attack",
    rarity: "common", target: "enemy", icon: "⚓",
    text: (up) =>
      `Deal damage equal to your Block${up ? " + 4" : ""}.`,
    effects: (up) => [{ kind: "blockDamage", bonus: up ? 4 : 0 }],
  },
  {
    id: "wax-and-wick", name: "Wax & Wick", cost: 2, type: "skill",
    rarity: "common", target: "self", icon: "🕯",
    text: (up) => `Gain ${up ? 17 : 13} Block.`,
    effects: (up) => [{ kind: "block", amount: up ? 17 : 13 }],
  },

  // ---- Uncommon rewards ---------------------------------------------------
  {
    id: "undertow", name: "Undertow", cost: 2, type: "attack",
    rarity: "uncommon", target: "enemy", icon: "🌀",
    text: (up) => `Deal ${up ? 16 : 12} damage. Draw 1 card.`,
    effects: (up) => [
      { kind: "damage", amount: up ? 16 : 12, hits: 1 },
      { kind: "draw", amount: 1 },
    ],
  },
  {
    id: "salt-in-the-wound", name: "Salt in the Wound", cost: 1,
    type: "attack", rarity: "uncommon", target: "enemy", icon: "🩸",
    text: (up) =>
      `Deal ${up ? 8 : 6} damage. If the enemy is Poisoned, apply ${up ? 5 : 3} more Poison.`,
    effects: (up) => [
      { kind: "damage", amount: up ? 8 : 6, hits: 1 },
      { kind: "poisonIfPoisoned", amount: up ? 5 : 3 },
    ],
  },
  {
    id: "harpoon-line", name: "Harpoon Line", cost: 1, type: "attack",
    rarity: "uncommon", target: "enemy", icon: "🎣",
    text: (up) =>
      `Deal ${up ? 10 : 7} damage. Apply 1 Weak and ${up ? 2 : 1} Vulnerable.`,
    effects: (up) => [
      { kind: "damage", amount: up ? 10 : 7, hits: 1 },
      { kind: "weak", amount: 1 },
      { kind: "vulnerable", amount: up ? 2 : 1 },
    ],
  },
  {
    id: "echo-chamber", name: "Echo Chamber", cost: 1, type: "skill",
    rarity: "uncommon", target: "self", icon: "🔊",
    text: (up) => `Gain ${up ? 3 : 2} Block for each other card in your hand.`,
    effects: (up) => [{ kind: "blockPerHand", per: up ? 3 : 2 }],
  },
  {
    id: "drowned-choir", name: "Drowned Choir", cost: 2, type: "skill",
    rarity: "uncommon", target: "all", icon: "🎵",
    text: (up) => `Apply ${up ? 5 : 3} Poison to ALL enemies.`,
    effects: (up) => [{ kind: "poisonAll", amount: up ? 5 : 3 }],
  },
  {
    id: "iron-lungs", name: "Iron Lungs", cost: 1, type: "power",
    rarity: "uncommon", target: "self", icon: "🫁",
    text: (up) => `At the start of your turn, gain ${up ? 5 : 3} Block.`,
    effects: () => [{ kind: "power", powerId: "iron-lungs" }],
  },
  {
    id: "barnacle-shell", name: "Barnacle Shell", cost: 1, type: "power",
    rarity: "uncommon", target: "self", icon: "🐚",
    text: (up) => `Whenever you play an Attack, gain ${up ? 6 : 4} Block.`,
    effects: () => [{ kind: "power", powerId: "barnacle-shell" }],
  },
  {
    id: "bellringers-arms", name: "Bellringer's Arms", cost: 2, type: "power",
    rarity: "uncommon", target: "self", icon: "💪",
    text: (up) => `Gain ${up ? 3 : 2} Strength.`,
    effects: (up) => [
      { kind: "strength", amount: up ? 3 : 2 },
      { kind: "power", powerId: "bellringers-arms" },
    ],
  },

  // ---- Rare rewards -------------------------------------------------------
  {
    id: "maelstrom", name: "Maelstrom", cost: 2, type: "attack",
    rarity: "rare", target: "enemy", icon: "🌪",
    text: (up) => `Deal ${up ? 5 : 4} damage 4 times.`,
    effects: (up) => [{ kind: "damage", amount: up ? 5 : 4, hits: 4 }],
  },
  {
    id: "the-ninth-bell", name: "The Ninth Bell", cost: 3, type: "attack",
    rarity: "rare", target: "all", icon: "⛪",
    text: (up) =>
      `Deal ${up ? 24 : 18} damage to ALL enemies. Apply 2 Vulnerable to ALL.`,
    effects: (up) => [
      { kind: "damageAll", amount: up ? 24 : 18 },
      { kind: "vulnerableAll", amount: 2 },
    ],
  },
  {
    id: "tide-ledger", name: "Tide Ledger", cost: 2, costUp: 1, type: "power",
    rarity: "rare", target: "self", icon: "📒",
    text: () => "Draw 1 extra card at the start of your turn.",
    effects: () => [{ kind: "power", powerId: "tide-ledger" }],
  },
  {
    id: "stillwater-heart", name: "Stillwater Heart", cost: 3, type: "power",
    rarity: "rare", target: "self", icon: "💙",
    text: (up) => `At the start of your turn, heal ${up ? 5 : 3} HP.`,
    effects: () => [{ kind: "power", powerId: "stillwater-heart" }],
  },
  {
    id: "bell-foundry", name: "Bell Foundry", cost: 2, type: "skill",
    rarity: "rare", target: "self", icon: "🔥", exhaust: true,
    text: (up) => `Gain ${up ? 3 : 2} Strength. Exhaust.`,
    effects: (up) => [{ kind: "strength", amount: up ? 3 : 2 }],
  },
];

/** Lasting battle effects granted by Power cards. */
export const POWERS = {
  "iron-lungs": { name: "Iron Lungs", icon: "🫁", blurb: (up) => `+${up ? 5 : 3} Block each turn` },
  "barnacle-shell": { name: "Barnacle Shell", icon: "🐚", blurb: (up) => `+${up ? 6 : 4} Block per Attack` },
  "bellringers-arms": { name: "Bellringer's Arms", icon: "💪", blurb: () => "Strength raised" },
  "tide-ledger": { name: "Tide Ledger", icon: "📒", blurb: () => "Draw +1 each turn" },
  "stillwater-heart": { name: "Stillwater Heart", icon: "💙", blurb: (up) => `Heal ${up ? 5 : 3} each turn` },
};

const CARD_BY_ID = new Map(CARD_DEFS.map((def) => [def.id, def]));

/** Look up a card definition by id. */
export function cardDef(cardId) {
  return CARD_BY_ID.get(cardId);
}

/** The energy cost of a card instance, honouring upgraded cost changes. */
export function cardCost(instance) {
  const def = cardDef(instance.cardId);
  return instance.up && def.costUp !== undefined ? def.costUp : def.cost;
}

/** Display name of a card instance ("Toll Strike+"). */
export function cardName(instance) {
  return cardDef(instance.cardId).name + (instance.up ? "+" : "");
}

let nextInstanceUid = 1;

/** Make a fresh card instance for a deck, hand or reward offer. */
export function makeCardInstance(cardId, upgraded = false) {
  return { uid: nextInstanceUid++, cardId, up: upgraded };
}

/** The 10 cards every keeper starts a run with. */
export function starterDeck() {
  return [
    ...Array.from({ length: 4 }, () => makeCardInstance("toll-strike")),
    ...Array.from({ length: 4 }, () => makeCardInstance("salt-ward")),
    makeCardInstance("riptide-jab"),
    makeCardInstance("bellows-breath"),
  ];
}

/**
 * Offer `count` distinct reward cards. Elite and boss fights tilt the
 * rarity weights toward uncommon and rare.
 */
export function rollCardRewards(rng, count, quality = "normal") {
  const weights =
    quality === "elite"
      ? { common: 40, uncommon: 42, rare: 18 }
      : quality === "shop"
        ? { common: 55, uncommon: 33, rare: 12 }
        : { common: 62, uncommon: 30, rare: 8 };
  const pool = CARD_DEFS.filter((def) => def.rarity !== "starter");
  const offered = [];
  let guard = 0;
  while (offered.length < count && guard++ < 200) {
    const rarity = rng.weightedPick(
      Object.entries(weights).map(([item, weight]) => ({ item, weight })),
    );
    const candidates = pool.filter(
      (def) => def.rarity === rarity && !offered.includes(def.id),
    );
    if (candidates.length === 0) continue;
    offered.push(rng.pick(candidates).id);
  }
  return offered.map((cardId) => makeCardInstance(cardId));
}

/** Shop price in gold for a card of the given rarity. */
export function cardPrice(rarity, rng) {
  const base = { common: 48, uncommon: 78, rare: 135 }[rarity] ?? 50;
  return base + rng.range(-6, 9);
}
