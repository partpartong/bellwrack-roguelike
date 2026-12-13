// battle.js — turn-based combat rules for Bellwrack. Pure state machine:
// it mutates a battle object and reports what happened through onEvent
// (damage numbers, sounds) and battle.log (the on-screen chronicle), but
// never touches the DOM. render.js draws the state; main.js drives turns.
//
// Turn shape: keeper plays cards with 3 Energy -> End Turn discards the
// hand -> Poison ticks -> each enemy performs the intent it telegraphed ->
// a fresh hand is drawn. Block absorbs damage and fades at the start of
// its owner's next turn. Weak cuts attack damage by a quarter, Vulnerable
// raises damage taken by half, Strength adds to every hit, Poison ticks
// down through Block at the start of the enemy phase.

import { cardCost, cardDef, cardName } from "./cards.js";
import { enemyDef } from "./enemies.js";

export const BASE_ENERGY = 3;
export const BASE_DRAW = 5;
export const MAX_HAND = 10;

let nextEnemyUid = 1;

/**
 * Start a battle. `run` supplies hp/maxHp/deck/relics; the battle keeps
 * its own copy of hp which main.js reads back when the fight ends.
 */
export function createBattle({ rng, run, enemyIds, kind }) {
  const battle = {
    rng,
    kind, // "battle" | "elite" | "boss"
    turn: 1,
    phase: "player", // "player" | "enemy" | "over"
    over: null, // "won" | "lost"
    energy: BASE_ENERGY,
    maxEnergy: BASE_ENERGY,
    playerHp: run.hp,
    playerMaxHp: run.maxHp,
    playerBlock: 0,
    playerStrength: 0,
    playerWeak: 0,
    playerVulnerable: 0,
    powers: [],
    hand: [],
    drawPile: rng.shuffled(run.deck.map((card) => ({ ...card }))),
    discardPile: [],
    exhaustPile: [],
    enemies: enemyIds.map((enemyId) => spawnEnemy(rng, enemyId)),
    log: [],
    cardsPlayed: 0,
    enemiesSlain: 0,
    enemyQueue: [],
    onEvent: () => {},
  };

  // Relic opening gifts.
  if (run.relics.includes("tarred-boots")) battle.playerBlock += 6;
  if (run.relics.includes("iron-bell-clapper")) battle.playerStrength += 1;
  if (run.relics.includes("whale-oil-lamp")) battle.energy += 1;
  const openingDraw = BASE_DRAW + (run.relics.includes("brass-compass") ? 1 : 0);

  for (const enemy of battle.enemies) rollIntent(battle, enemy);
  drawCards(battle, openingDraw);
  logLine(battle, battle.enemies.map((e) => e.name).join(" and ") + " bar the stair!");
  return battle;
}

/** Build one enemy combatant from its definition. */
function spawnEnemy(rng, enemyId) {
  const def = enemyDef(enemyId);
  const hp = rng.range(def.hp[0], def.hp[1]);
  return {
    uid: nextEnemyUid++,
    defId: enemyId,
    name: def.name,
    art: def.art,
    elite: Boolean(def.elite),
    boss: Boolean(def.boss),
    hp,
    maxHp: hp,
    block: 0,
    strength: 0,
    weak: 0,
    vulnerable: 0,
    poison: 0,
    intent: null,
    intentHistory: [],
    enraged: false,
    dead: false,
  };
}

/** Append to the battle chronicle (kept short for the HUD). */
export function logLine(battle, text) {
  battle.log.push(text);
  if (battle.log.length > 7) battle.log.shift();
}

/** Enemies still standing. */
export function livingEnemies(battle) {
  return battle.enemies.filter((enemy) => !enemy.dead);
}

/** Draw cards, reshuffling the discard pile when the deck runs out. */
export function drawCards(battle, count) {
  for (let i = 0; i < count; i++) {
    if (battle.hand.length >= MAX_HAND) return;
    if (battle.drawPile.length === 0) {
      if (battle.discardPile.length === 0) return;
      battle.drawPile = battle.rng.shuffled(battle.discardPile);
      battle.discardPile = [];
      logLine(battle, "The discard pile is shuffled back into the deck.");
    }
    battle.hand.push(battle.drawPile.pop());
  }
}

/** Can this hand card be played right now (ignoring target choice)? */
export function canPlayCard(battle, instance) {
  return (
    battle.phase === "player" &&
    !battle.over &&
    cardCost(instance) <= battle.energy
  );
}

/**
 * Play the card at handIndex. targetUid names the enemy for targeted
 * cards (null for self/all cards). Returns { ok } or { ok:false, error }.
 */
export function playCard(battle, handIndex, targetUid) {
  const instance = battle.hand[handIndex];
  if (!instance) return { ok: false, error: "No such card." };
  const def = cardDef(instance.cardId);
  if (!canPlayCard(battle, instance)) {
    return { ok: false, error: "Not enough Energy." };
  }
  const target =
    def.target === "enemy"
      ? battle.enemies.find((e) => e.uid === targetUid && !e.dead)
      : null;
  if (def.target === "enemy" && !target) {
    return { ok: false, error: "Choose an enemy." };
  }

  battle.energy -= cardCost(instance);
  battle.hand.splice(handIndex, 1);
  battle.cardsPlayed++;
  battle.onEvent({ type: "card", cardType: def.type });
  logLine(battle, `You play ${cardName(instance)}.`);

  for (const effect of def.effects(instance.up)) {
    applyEffect(battle, effect, target, instance);
    if (battle.over) break;
  }

  // Barnacle Shell rewards every Attack with Block.
  if (def.type === "attack") {
    for (const power of battle.powers) {
      if (power.powerId === "barnacle-shell") {
        gainPlayerBlock(battle, power.up ? 6 : 4);
      }
    }
  }

  if (def.type === "power") {
    battle.powers.push({ powerId: def.id, up: instance.up });
  } else if (def.exhaust) {
    battle.exhaustPile.push(instance);
  } else {
    battle.discardPile.push(instance);
  }
  checkBattleEnd(battle);
  return { ok: true };
}

/** Resolve one card effect step against its target (may be null). */
function applyEffect(battle, effect, target, instance) {
  switch (effect.kind) {
    case "damage":
      for (let hit = 0; hit < (effect.hits ?? 1); hit++) {
        if (!target || target.dead) break;
        strikeEnemy(battle, target, effect.amount);
      }
      break;
    case "damageAll":
      for (const enemy of livingEnemies(battle)) {
        strikeEnemy(battle, enemy, effect.amount);
      }
      break;
    case "blockDamage":
      if (target && !target.dead) {
        // Block-as-damage ignores Strength: the wall itself is the weapon.
        damageEnemy(battle, target, battle.playerBlock + (effect.bonus ?? 0), {
          ignoreStrength: true,
        });
      }
      break;
    case "block":
      gainPlayerBlock(battle, effect.amount);
      break;
    case "blockPerHand":
      gainPlayerBlock(battle, effect.per * battle.hand.length);
      break;
    case "draw":
      drawCards(battle, effect.amount);
      break;
    case "energy":
      battle.energy += effect.amount;
      battle.onEvent({ type: "energy", amount: effect.amount });
      break;
    case "strength":
      battle.playerStrength += effect.amount;
      logLine(battle, `Your Strength rises to ${battle.playerStrength}.`);
      battle.onEvent({ type: "buff", target: "player" });
      break;
    case "heal":
      healPlayer(battle, effect.amount);
      break;
    case "poison":
      if (target && !target.dead) applyPoison(battle, target, effect.amount);
      break;
    case "poisonIfPoisoned":
      if (target && !target.dead && target.poison > 0) {
        applyPoison(battle, target, effect.amount);
      }
      break;
    case "poisonAll":
      for (const enemy of livingEnemies(battle)) {
        applyPoison(battle, enemy, effect.amount);
      }
      break;
    case "vulnerable":
      if (target && !target.dead) applyStatus(battle, target, "vulnerable", effect.amount);
      break;
    case "vulnerableAll":
      for (const enemy of livingEnemies(battle)) {
        applyStatus(battle, enemy, "vulnerable", effect.amount);
      }
      break;
    case "weak":
      if (target && !target.dead) applyStatus(battle, target, "weak", effect.amount);
      break;
    case "power":
      logLine(battle, `${cardName(instance)} takes hold.`);
      battle.onEvent({ type: "buff", target: "player" });
      break;
    default:
      break;
  }
}

/** Player attack hit: Strength, Weak and Vulnerable all apply. */
function strikeEnemy(battle, enemy, baseAmount) {
  damageEnemy(battle, enemy, baseAmount, { ignoreStrength: false });
}

/** Deal damage to an enemy through its Block; handles death and enrage. */
function damageEnemy(battle, enemy, baseAmount, { ignoreStrength }) {
  let amount = baseAmount + (ignoreStrength ? 0 : battle.playerStrength);
  if (battle.playerWeak > 0) amount = Math.floor(amount * 0.75);
  if (enemy.vulnerable > 0) amount = Math.floor(amount * 1.5);
  amount = Math.max(0, amount);
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const hpDamage = amount - blocked;
  enemy.hp -= hpDamage;
  battle.onEvent({
    type: "damage", target: enemy.uid, amount: hpDamage, blocked,
  });
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.hp = 0;
    enemy.dead = true;
    battle.enemiesSlain++;
    logLine(battle, `${enemy.name} is silenced.`);
    battle.onEvent({ type: "death", target: enemy.uid });
  } else if (enemy.boss && !enemy.enraged && enemy.hp <= enemy.maxHp / 2) {
    enemy.enraged = true;
    enemy.strength += 3;
    logLine(battle, "The Warden cracks — and rings louder! +3 Strength.");
    battle.onEvent({ type: "buff", target: enemy.uid });
  }
}

/** Deal damage to the keeper through Block. */
function damagePlayer(battle, enemy, baseAmount) {
  let amount = baseAmount + enemy.strength;
  if (enemy.weak > 0) amount = Math.floor(amount * 0.75);
  if (battle.playerVulnerable > 0) amount = Math.floor(amount * 1.5);
  amount = Math.max(0, amount);
  const blocked = Math.min(battle.playerBlock, amount);
  battle.playerBlock -= blocked;
  const hpDamage = amount - blocked;
  battle.playerHp -= hpDamage;
  battle.onEvent({ type: "damage", target: "player", amount: hpDamage, blocked });
  if (battle.playerHp <= 0) {
    battle.playerHp = 0;
    battle.over = "lost";
    battle.phase = "over";
    logLine(battle, "The tide takes the keeper.");
  }
}

function gainPlayerBlock(battle, amount) {
  if (amount <= 0) return;
  battle.playerBlock += amount;
  battle.onEvent({ type: "block", target: "player", amount });
}

function healPlayer(battle, amount) {
  const healed = Math.min(amount, battle.playerMaxHp - battle.playerHp);
  if (healed <= 0) return;
  battle.playerHp += healed;
  battle.onEvent({ type: "heal", target: "player", amount: healed });
}

function applyPoison(battle, enemy, amount) {
  enemy.poison += amount;
  logLine(battle, `${enemy.name} is Poisoned (${enemy.poison}).`);
  battle.onEvent({ type: "poison", target: enemy.uid, amount });
}

function applyStatus(battle, enemy, status, amount) {
  enemy[status] += amount;
  const label = status === "weak" ? "Weak" : "Vulnerable";
  logLine(battle, `${enemy.name} gains ${amount} ${label}.`);
  battle.onEvent({ type: "debuff", target: enemy.uid });
}

/** Win check after any card or poison tick. */
export function checkBattleEnd(battle) {
  if (!battle.over && livingEnemies(battle).length === 0) {
    battle.over = "won";
    battle.phase = "over";
    logLine(battle, "Silence, then gulls. The stair is yours.");
  }
  return battle.over;
}

/** Roll an enemy's next telegraphed intent from its pattern. */
export function rollIntent(battle, enemy) {
  const def = enemyDef(enemy.defId);
  const history = enemy.intentHistory;
  const repeated =
    history.length >= 2 &&
    history[history.length - 1] === history[history.length - 2]
      ? history[history.length - 1]
      : null;
  const options = def.pattern.filter((entry) => entry.kind !== repeated);
  const chosen = battle.rng.weightedPick(
    options.map((entry) => ({ item: entry, weight: entry.weight })),
  );
  enemy.intent = { ...chosen };
  history.push(chosen.kind);
}

/**
 * What the player reads on the intent badge: icon, headline and detail,
 * with damage already adjusted for Strength and Weak.
 */
export function intentPreview(enemy) {
  const intent = enemy.intent;
  if (!intent) return { icon: "…", headline: "", detail: "" };
  const hitDamage = (base) => {
    let amount = base + enemy.strength;
    if (enemy.weak > 0) amount = Math.floor(amount * 0.75);
    return Math.max(0, amount);
  };
  switch (intent.kind) {
    case "attack":
      return {
        icon: "⚔",
        headline: intent.hits > 1
          ? `${hitDamage(intent.dmg)}×${intent.hits}`
          : `${hitDamage(intent.dmg)}`,
        detail: intent.hits > 1 ? `Attacks ${intent.hits} times` : "Attacks",
        danger: true,
      };
    case "attackHex":
      return {
        icon: "⚔",
        headline: `${hitDamage(intent.dmg)}`,
        detail: `Attacks + ${intent.amount} ${statusLabel(intent.status)}`,
        danger: true,
      };
    case "defend":
      return { icon: "🛡", headline: `${intent.amount}`, detail: "Gains Block" };
    case "buff":
      return { icon: "⬆", headline: `+${intent.strength}`, detail: "Gains Strength" };
    case "hex":
      return {
        icon: "☠",
        headline: `${intent.amount}`,
        detail: `Applies ${intent.amount} ${statusLabel(intent.status)}`,
      };
    default:
      return { icon: "?", headline: "", detail: "" };
  }
}

function statusLabel(status) {
  return status === "weak" ? "Weak" : "Vulnerable";
}

/**
 * End the keeper's turn: discard the hand and queue the enemy phase.
 * main.js then calls actNextEnemyStep() on a timer so blows land one by
 * one, and finally startPlayerTurn().
 */
export function beginEnemyPhase(battle) {
  if (battle.phase !== "player" || battle.over) return;
  battle.discardPile.push(...battle.hand);
  battle.hand = [];
  // Keeper Weak ticks now that the keeper has attacked under it;
  // Vulnerable ticks later, after the enemy phase it invites.
  battle.playerWeak = Math.max(0, battle.playerWeak - 1);
  battle.phase = "enemy";
  battle.enemyQueue = [
    { step: "poison" },
    ...livingEnemies(battle).map((enemy) => ({ step: "act", uid: enemy.uid })),
  ];
  logLine(battle, "— Enemy turn —");
}

/**
 * Perform one queued enemy-phase step. Returns true while steps remain.
 */
export function actNextEnemyStep(battle) {
  const next = battle.enemyQueue.shift();
  if (!next || battle.over) return false;

  if (next.step === "poison") {
    for (const enemy of livingEnemies(battle)) {
      enemy.block = 0; // yesterday's Block fades before it acts
      if (enemy.poison > 0) {
        enemy.hp -= enemy.poison;
        battle.onEvent({
          type: "damage", target: enemy.uid, amount: enemy.poison,
          blocked: 0, poison: true,
        });
        logLine(battle, `Poison bites ${enemy.name} for ${enemy.poison}.`);
        enemy.poison = Math.max(0, enemy.poison - 1);
        if (enemy.hp <= 0) {
          enemy.hp = 0;
          enemy.dead = true;
          battle.enemiesSlain++;
          logLine(battle, `${enemy.name} dissolves into brine.`);
          battle.onEvent({ type: "death", target: enemy.uid });
        }
      }
    }
    checkBattleEnd(battle);
    return battle.enemyQueue.length > 0 && !battle.over;
  }

  const enemy = battle.enemies.find((e) => e.uid === next.uid);
  if (enemy && !enemy.dead) {
    performIntent(battle, enemy);
    if (!enemy.dead && !battle.over) rollIntent(battle, enemy);
  }
  return battle.enemyQueue.length > 0 && !battle.over;
}

/** An enemy carries out the intent it telegraphed. */
function performIntent(battle, enemy) {
  const intent = enemy.intent;
  battle.onEvent({ type: "enemyAct", target: enemy.uid, kind: intent.kind });
  switch (intent.kind) {
    case "attack":
      for (let hit = 0; hit < intent.hits && !battle.over; hit++) {
        damagePlayer(battle, enemy, intent.dmg);
      }
      logLine(battle, `${enemy.name} strikes you.`);
      break;
    case "attackHex":
      damagePlayer(battle, enemy, intent.dmg);
      applyPlayerStatus(battle, intent.status, intent.amount);
      logLine(battle, `${enemy.name} strikes and curses you.`);
      break;
    case "defend":
      enemy.block += intent.amount;
      logLine(battle, `${enemy.name} braces behind ${intent.amount} Block.`);
      battle.onEvent({ type: "block", target: enemy.uid, amount: intent.amount });
      break;
    case "buff":
      enemy.strength += intent.strength;
      logLine(battle, `${enemy.name} swells with Strength (${enemy.strength}).`);
      battle.onEvent({ type: "buff", target: enemy.uid });
      break;
    case "hex":
      applyPlayerStatus(battle, intent.status, intent.amount);
      logLine(
        battle,
        `${enemy.name} hexes you: ${intent.amount} ${statusLabel(intent.status)}.`,
      );
      break;
    default:
      break;
  }
}

function applyPlayerStatus(battle, status, amount) {
  if (status === "weak") battle.playerWeak += amount;
  else battle.playerVulnerable += amount;
  battle.onEvent({ type: "debuff", target: "player" });
}

/**
 * Begin a fresh keeper turn after the enemy phase: statuses tick down,
 * Block fades, Powers trigger, Energy refills and a new hand is drawn.
 */
export function startPlayerTurn(battle) {
  if (battle.over) return;
  // Enemy debuffs tick after they have had their phase to matter.
  for (const enemy of battle.enemies) {
    enemy.weak = Math.max(0, enemy.weak - 1);
    enemy.vulnerable = Math.max(0, enemy.vulnerable - 1);
  }
  // Keeper Vulnerable ticks after the enemy phase that exploited it.
  battle.playerVulnerable = Math.max(0, battle.playerVulnerable - 1);

  battle.turn++;
  battle.phase = "player";
  battle.playerBlock = 0;
  battle.energy = battle.maxEnergy;

  let draw = BASE_DRAW;
  for (const power of battle.powers) {
    if (power.powerId === "iron-lungs") gainPlayerBlock(battle, power.up ? 5 : 3);
    if (power.powerId === "stillwater-heart") healPlayer(battle, power.up ? 5 : 3);
    if (power.powerId === "tide-ledger") draw += 1;
  }
  drawCards(battle, draw);
  logLine(battle, `— Turn ${battle.turn}: your move —`);
}
