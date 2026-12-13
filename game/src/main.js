// main.js — Bellwrack's conductor: owns the run state, routes clicks and
// keys to the rules in battle.js, and walks the keeper from room to room
// (map -> battle -> reward / rest / shop / event -> map ... -> the Warden).
// Rendering is render.js; this file never builds markup itself.

import { SeededRandom } from "./random.js";
import {
  cardDef, cardPrice, makeCardInstance, rollCardRewards, starterDeck,
} from "./cards.js";
import { relicDef, rollEncounter, rollRelic } from "./enemies.js";
import { generateTowerMap, nextNodeIds } from "./map-gen.js";
import {
  actNextEnemyStep, beginEnemyPhase, canPlayCard, createBattle,
  playCard, startPlayerTurn,
} from "./battle.js";
import { renderGame } from "./render.js";
import { playSound, toggleMute } from "./audio.js";
import { stageShot } from "./shots.js";

const STARTING_HP = 72;
const STARTING_GOLD = 99;

const params = new URLSearchParams(window.location.search);
const seedText = params.get("seed") ?? "7";
const shotName = params.get("shot");

let state = shotName
  ? stageShot(shotName, seedText)
  : freshTitleState(seedText);

function freshTitleState(seed) {
  return {
    screen: "title",
    seedText: seed,
    run: null,
    battle: null,
    reward: null,
    shop: null,
    event: null,
    availableIds: [],
    ui: freshUi(),
  };
}

function freshUi() {
  return { selected: null, modal: null, floaters: [], banner: "" };
}

/** Start a brand-new run from a seed: fresh deck, fresh tower. */
function newRun(seed) {
  const rng = new SeededRandom(seed);
  const run = {
    rng,
    hp: STARTING_HP,
    maxHp: STARTING_HP,
    gold: STARTING_GOLD,
    deck: starterDeck(),
    relics: [],
    map: generateTowerMap(rng),
    currentId: null,
    visited: [],
    floor: 1,
    stats: { slain: 0, cardsPlayed: 0, goldEarned: 0 },
  };
  state = {
    screen: "map",
    seedText: seed,
    run,
    battle: null,
    reward: null,
    shop: null,
    event: null,
    availableIds: [...run.map.startIds],
    ui: freshUi(),
  };
  state.ui.banner =
    "The flooded steps. Choose a door — every road climbs to the ninth bell.";
  render();
}

/** Back to the map after a room is resolved. */
function toMap(banner = "") {
  const run = state.run;
  state.screen = "map";
  state.battle = null;
  state.reward = null;
  state.shop = null;
  state.event = null;
  state.availableIds = run.currentId
    ? nextNodeIds(run.map, run.currentId)
    : [...run.map.startIds];
  state.ui = freshUi();
  state.ui.banner = banner;
  render();
}

/** Enter the chosen room and open whatever waits inside. */
function enterNode(nodeId) {
  const run = state.run;
  const node = run.map.nodes.get(nodeId);
  if (!node || !state.availableIds.includes(nodeId)) return;
  run.currentId = nodeId;
  run.visited.push(nodeId);
  run.floor = node.row + 1;
  state.ui = freshUi();

  if (node.kind === "battle" || node.kind === "elite" || node.kind === "boss") {
    startBattle(node);
  } else if (node.kind === "rest") {
    state.screen = "rest";
    render();
  } else if (node.kind === "shop") {
    openShop();
  } else if (node.kind === "event") {
    openEvent();
  }
}

/** Deal an encounter and hand control to the battle screen. */
function startBattle(node) {
  const run = state.run;
  const enemyIds = rollEncounter(run.rng, node.kind, node.row);
  const battle = createBattle({ rng: run.rng, run, enemyIds, kind: node.kind });
  battle.onEvent = (event) => onBattleEvent(event);
  state.battle = battle;
  state.screen = "battle";
  playSound(node.kind === "boss" ? "turn" : "card");
  render();
}

/** Translate battle events into floating numbers and sounds. */
function onBattleEvent(event) {
  const ui = state.ui;
  const addFloater = (target, text, cls) => {
    ui.floaters.push({
      id: Math.random(),
      target,
      text,
      cls,
      x: 38 + Math.random() * 24,
      createdAt: Date.now(),
    });
    setTimeout(() => {
      ui.floaters = ui.floaters.filter((f) => Date.now() - f.createdAt < 1200);
      if (state.screen === "battle") render();
    }, 1250);
  };
  switch (event.type) {
    case "damage":
      if (event.amount > 0) {
        addFloater(event.target, `-${event.amount}`, event.poison ? "poison" : "");
        playSound(event.target === "player" ? "playerHit" : "hit");
      } else if (event.blocked > 0) {
        addFloater(event.target, `🛡 ${event.blocked}`, "blocked");
        playSound("block");
      }
      break;
    case "block":
      playSound("block");
      break;
    case "poison":
      addFloater(event.target, `☠ +${event.amount}`, "poison");
      playSound("poison");
      break;
    case "heal":
      addFloater(event.target, `+${event.amount} ❤`, "heal");
      playSound("heal");
      break;
    case "buff":
      addFloater(event.target, "⬆", "buff");
      playSound("buff");
      break;
    case "debuff":
      playSound("poison");
      break;
    case "death":
      playSound("death");
      break;
    case "card":
      playSound(event.cardType === "attack" ? "attack" : "card");
      break;
    default:
      break;
  }
}

/** Clicking a hand card: targeted cards arm, others play at once. */
function selectCard(handIndex) {
  const battle = state.battle;
  if (!battle || battle.phase !== "player" || battle.over) return;
  const instance = battle.hand[handIndex];
  if (!instance) return;
  if (state.ui.selected === handIndex) {
    state.ui.selected = null;
    render();
    return;
  }
  if (!canPlayCard(battle, instance)) {
    state.ui.banner = "Not enough Energy for that card.";
    playSound("block");
    render();
    return;
  }
  if (cardDef(instance.cardId).target === "enemy") {
    state.ui.selected = handIndex;
    playSound("card");
    render();
  } else {
    playSelectedCard(handIndex, null);
  }
}

/** Resolve a played card, then check whether the fight ended. */
function playSelectedCard(handIndex, targetUid) {
  const battle = state.battle;
  const result = playCard(battle, handIndex, targetUid);
  state.ui.selected = null;
  if (!result.ok) {
    state.ui.banner = result.error;
  }
  render();
  if (battle.over) setTimeout(finishBattle, 900);
}

/** End Turn: enemies act one blow at a time so intents land visibly. */
function endTurn() {
  const battle = state.battle;
  if (!battle || battle.phase !== "player" || battle.over) return;
  state.ui.selected = null;
  beginEnemyPhase(battle);
  playSound("turn");
  render();
  const step = () => {
    if (state.battle !== battle) return;
    const more = actNextEnemyStep(battle);
    render();
    if (battle.over) {
      setTimeout(finishBattle, 900);
    } else if (more) {
      setTimeout(step, 640);
    } else {
      setTimeout(() => {
        startPlayerTurn(battle);
        render();
      }, 420);
    }
  };
  setTimeout(step, 560);
}

/** Battle over: bank gold/relics, offer cards, or end the run. */
function finishBattle() {
  const battle = state.battle;
  const run = state.run;
  if (!battle || state.screen !== "battle") return;
  run.hp = battle.playerHp;
  run.stats.slain += battle.enemiesSlain;
  run.stats.cardsPlayed += battle.cardsPlayed;

  if (battle.over === "lost") {
    state.screen = "defeat";
    playSound("lose");
    render();
    return;
  }
  if (battle.kind === "boss") {
    state.screen = "victory";
    playSound("win");
    render();
    return;
  }

  let gold =
    battle.kind === "elite" ? run.rng.range(38, 56) : run.rng.range(12, 24);
  if (run.relics.includes("smugglers-purse")) gold = Math.round(gold * 1.4);
  run.gold += gold;
  run.stats.goldEarned += gold;
  playSound("coin");

  let relic = null;
  if (battle.kind === "elite") {
    relic = rollRelic(run.rng, run.relics);
    if (relic) run.relics.push(relic.id);
    if (run.relics.includes("gull-feather-charm")) {
      run.hp = Math.min(run.maxHp, run.hp + 6);
    }
  }

  state.reward = {
    kind: battle.kind,
    gold,
    relic,
    cards: rollCardRewards(run.rng, 3, battle.kind === "elite" ? "elite" : "normal"),
  };
  state.battle = null;
  state.screen = "reward";
  state.ui = freshUi();
  render();
}

/** Stock the smuggler's stall: 3 cards, maybe a relic, card removal. */
function openShop() {
  const run = state.run;
  const cards = rollCardRewards(run.rng, 3, "shop").map((instance) => ({
    instance,
    price: cardPrice(cardDef(instance.cardId).rarity, run.rng),
    sold: false,
  }));
  const relic = rollRelic(run.rng, run.relics);
  state.shop = {
    cards,
    relic: relic
      ? { def: relic, price: run.rng.range(140, 175), sold: false }
      : null,
    removePrice: 75,
    removed: false,
  };
  state.screen = "shop";
  render();
}

/** The three strange rooms. Choices apply effects and return a verdict. */
function openEvent() {
  const run = state.run;
  const events = [
    {
      icon: "🕯",
      title: "The Drowned Confessional",
      text: "A confession booth stands in knee-deep water, its curtain still swaying though nothing breathes here. From inside, very faintly, a bell that is not the ninth.",
      choices: [
        {
          label: "🙏 Kneel and pray",
          detail: "Heal 14 HP. The water is cold, but kind.",
          apply: () => {
            run.hp = Math.min(run.maxHp, run.hp + 14);
            playSound("heal");
            return "Warmth, briefly. +14 HP.";
          },
        },
        {
          label: "🔧 Pry open the grate",
          detail: "Lose 6 HP to the rusted teeth — something glitters below.",
          apply: () => {
            run.hp = Math.max(1, run.hp - 6);
            const relic = rollRelic(run.rng, run.relics);
            if (relic) {
              run.relics.push(relic.id);
              return `Blood, then brass: you haul out the ${relic.icon} ${relic.name}. ${relic.text}`;
            }
            run.gold += 85;
            run.stats.goldEarned += 85;
            return "Blood, then coin: 85 gold in a drowned purse.";
          },
        },
        {
          label: "🚶 Leave it ringing",
          detail: "Some doors are doors for a reason.",
          apply: () => "You climb on. The faint bell keeps its own counsel.",
        },
      ],
    },
    {
      icon: "📦",
      title: "A Smuggler's Cache",
      text: "A waxed crate wedged behind a fallen beam, stencilled with a gull. Inside: coin, and a oilskin packet of cards somebody meant to sell upstairs.",
      choices: [
        {
          label: "🪙 Take the coin",
          detail: "Gain 70 gold.",
          apply: () => {
            run.gold += 70;
            run.stats.goldEarned += 70;
            playSound("coin");
            return "70 gold, counted twice. The gull stencil seems to approve.";
          },
        },
        {
          label: "🂠 Take the cards",
          detail: "Add a random Uncommon or Rare card to your deck.",
          apply: () => {
            const [card] = rollCardRewards(run.rng, 1, "elite");
            run.deck.push(card);
            return `The packet holds ${cardDef(card.cardId).name}. Into the deck it goes.`;
          },
        },
        {
          label: "🚶 Leave the cache",
          detail: "Smugglers remember. So do gulls.",
          apply: () => "You leave it sealed. Above, something flaps once, satisfied.",
        },
      ],
    },
    {
      icon: "🎵",
      title: "The Choir Below",
      text: "Through a crack in the stairwell rises singing — many voices, all slightly underwater, harmonising on a note that makes your teeth ache. Your deck hums in sympathy.",
      choices: [
        {
          label: "🎧 Listen until it ends",
          detail: "Upgrade a random card in your deck.",
          apply: () => {
            const candidates = run.deck.filter((card) => !card.up);
            if (!candidates.length) return "The choir finds nothing left to sharpen.";
            const card = run.rng.pick(candidates);
            card.up = true;
            playSound("buff");
            return `The note settles into ${cardDef(card.cardId).name}, and stays. Card upgraded!`;
          },
        },
        {
          label: "🪙 Pay the choir 50 gold",
          detail: "Gain 8 Max HP and heal 8. Singers must eat.",
          disabled: run.gold < 50,
          apply: () => {
            run.gold -= 50;
            run.maxHp += 8;
            run.hp += 8;
            playSound("heal");
            return "The harmony wraps around your ribs like a second coat. +8 Max HP.";
          },
        },
        {
          label: "🚶 Hurry past",
          detail: "Do not harmonise. Do not even hum.",
          apply: () => "You hurry past, ears full of fingers, dignity intact.",
        },
      ],
    },
  ];
  state.event = { ...run.rng.pick(events), resolved: null };
  state.screen = "event";
  render();
}

// ------------------------------------------------------------- actions ---

const ACTIONS = {
  "start-run": () => newRun(state.seedText),
  "start-run-random": () =>
    newRun(String(Math.floor(Math.random() * 900000) + 1000)),
  "toggle-sound": () => {
    toggleMute();
    render();
  },
  "choose-node": (arg) => enterNode(arg),
  "select-card": (arg) => selectCard(Number(arg)),
  "target-enemy": (arg) => {
    if (state.ui.selected !== null) {
      playSelectedCard(state.ui.selected, Number(arg));
    }
  },
  "end-turn": () => endTurn(),
  "view-deck": () => {
    if (state.run) {
      state.ui.modal = { kind: "deck" };
      render();
    }
  },
  "view-pile": (arg) => {
    state.ui.modal = { kind: arg };
    render();
  },
  "close-modal": () => {
    state.ui.modal = null;
    render();
  },
  "reward-card": (arg) => {
    const card = state.reward.cards[Number(arg)];
    if (card) state.run.deck.push(card);
    toMap(`${cardDef(card.cardId).name} joins your deck. Choose the next room.`);
  },
  "reward-skip": () => toMap("You leave the cards to the water. Choose the next room."),
  "rest-heal": () => {
    const run = state.run;
    const healed = Math.min(
      Math.floor(run.maxHp * 0.3),
      run.maxHp - run.hp,
    );
    run.hp += healed;
    playSound("heal");
    toMap(`You rest above the waterline and recover ${healed} HP.`);
  },
  "rest-upgrade": () => {
    if (state.run.deck.some((card) => !card.up)) {
      state.ui.modal = { kind: "upgrade" };
      render();
    } else {
      state.ui.banner = "Every card is already honed to its edge.";
      render();
    }
  },
  "upgrade-card": (arg) => {
    const card = state.run.deck.find((c) => c.uid === Number(arg));
    if (card && !card.up) {
      card.up = true;
      playSound("buff");
      toMap(`${cardDef(card.cardId).name}+ — honed and hungry. Choose the next room.`);
    }
  },
  "shop-buy-card": (arg) => {
    const offer = state.shop.cards[Number(arg)];
    const run = state.run;
    if (offer && !offer.sold && run.gold >= offer.price) {
      run.gold -= offer.price;
      offer.sold = true;
      run.deck.push(offer.instance);
      playSound("coin");
      state.ui.banner = `${cardDef(offer.instance.cardId).name} is yours. "Pleasure, keeper."`;
      render();
    }
  },
  "shop-buy-relic": () => {
    const offer = state.shop.relic;
    const run = state.run;
    if (offer && !offer.sold && run.gold >= offer.price) {
      run.gold -= offer.price;
      offer.sold = true;
      run.relics.push(offer.def.id);
      playSound("coin");
      state.ui.banner = `${offer.def.icon} ${offer.def.name} — ${offer.def.text}`;
      render();
    }
  },
  "shop-remove": () => {
    state.ui.modal = { kind: "remove" };
    render();
  },
  "remove-card": (arg) => {
    const run = state.run;
    const index = run.deck.findIndex((c) => c.uid === Number(arg));
    if (index >= 0 && run.gold >= state.shop.removePrice && !state.shop.removed) {
      const [removed] = run.deck.splice(index, 1);
      run.gold -= state.shop.removePrice;
      state.shop.removed = true;
      state.ui.modal = null;
      state.ui.banner = `The smuggler feeds ${cardDef(removed.cardId).name} to the tide. Gone for good.`;
      playSound("coin");
      render();
    }
  },
  "back-to-map": () => toMap("Choose the next room."),
  "event-choice": (arg) => {
    const choice = state.event.choices[Number(arg)];
    if (choice && !choice.disabled && !state.event.resolved) {
      state.event.resolved = choice.apply();
      render();
    }
  },
};

document.getElementById("app").addEventListener("click", (event) => {
  const target = event.target.closest("[data-action]");
  if (!target || target.disabled) return;
  const action = ACTIONS[target.dataset.action];
  if (action) {
    action(target.dataset.arg);
    target.blur?.();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (state.ui.modal) state.ui.modal = null;
    else state.ui.selected = null;
    render();
    return;
  }
  if (state.screen === "title" && (event.key === "Enter" || event.key === " ")) {
    event.preventDefault();
    newRun(state.seedText);
    return;
  }
  if (state.screen !== "battle" || state.ui.modal) return;
  if (event.key >= "1" && event.key <= "9") {
    selectCard(Number(event.key) - 1);
  } else if (event.key === "e" || event.key === "E" || event.key === " ") {
    event.preventDefault();
    endTurn();
  }
});

/** Paint the current state. */
function render() {
  document.getElementById("app").innerHTML = renderGame(state);
}

render();
