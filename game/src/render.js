// render.js — every screen of Bellwrack as HTML strings. main.js owns the
// state and the click handling (one delegated listener reading
// data-action attributes); this file only turns state into markup, so a
// screenshot staging in shots.js renders exactly what a player sees.

import { POWERS, RARITY_LABEL, cardCost, cardDef } from "./cards.js";
import { relicDef } from "./enemies.js";
import { NODE_KINDS, nodePosition } from "./map-gen.js";
import { intentPreview } from "./battle.js";
import { enemyArt, keeperArt } from "./art.js";
import { isMuted } from "./audio.js";

/** Escape text that came from the URL (the seed) before printing it. */
export function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** Render the whole game for the current state. */
export function renderGame(state) {
  const screens = {
    title: titleScreen,
    map: mapScreen,
    battle: battleScreen,
    reward: rewardScreen,
    rest: restScreen,
    shop: shopScreen,
    event: eventScreen,
    victory: endScreen,
    defeat: endScreen,
  };
  const screen = (screens[state.screen] ?? titleScreen)(state);
  return `${topBar(state)}<main class="screen screen-${state.screen}">${screen}</main>${modalHtml(state)}`;
}

/** Persistent HUD: HP, gold, floor, deck, relics, seed, sound. */
function topBar(state) {
  const run = state.run;
  const relics = run
    ? run.relics
        .map((id) => {
          const relic = relicDef(id);
          return `<span class="relic-chip" title="${relic.name}: ${relic.text}">${relic.icon}</span>`;
        })
        .join("")
    : "";
  return `<header class="topbar">
    <div class="brand">🔔 BELLWRACK</div>
    ${
      run
        ? `<div class="hud-stat" title="Health">❤ ${displayHp(state)}/${run.maxHp}</div>
           <div class="hud-stat" title="Gold">🪙 ${run.gold}</div>
           <div class="hud-stat" title="Floor">🗼 Floor ${run.floor}/8</div>
           <button class="hud-button" data-action="view-deck" title="View your deck">🂠 Deck ${run.deck.length}</button>
           <div class="relic-row">${relics}</div>`
        : `<div class="hud-stat">A roguelike deckbuilder of the drowned bell tower</div>`
    }
    <div class="topbar-spacer"></div>
    <div class="hud-seed">seed ${escapeHtml(state.seedText)}</div>
    <button class="hud-button" data-action="toggle-sound" title="Toggle sound">${isMuted() ? "🔇" : "🔊"}</button>
  </header>`;
}

function displayHp(state) {
  return state.screen === "battle" && state.battle
    ? state.battle.playerHp
    : state.run.hp;
}

// ---------------------------------------------------------------- title ---

function titleScreen(state) {
  return `<section class="title-panel">
    <div class="title-art">${keeperArt()}</div>
    <div class="title-copy">
      <h1>BELLWRACK</h1>
      <p class="tagline">The ninth bell is drowning, and the things below
      have learned to ring it. Climb the flooded tower room by room, build
      your deck from what the tide gives up, and silence the Warden.</p>
      <ul class="how-to">
        <li>🗺 <b>Pick a room</b> on the branching map — battles, elites, rests, a smuggler's shop, strange events, then the boss.</li>
        <li>🂠 <b>Play cards</b> with 3 Energy a turn: click a card, then click its target. Keys <b>1–5</b> select, <b>E</b> ends the turn.</li>
        <li>⚔ <b>Read the intent</b> above each enemy — the badge shows exactly what it will do next. Block the big hits, punish the buffs.</li>
        <li>☠ <b>Build a plan</b>: Poison that melts through Block, multi-hits that love Strength, Block that becomes damage.</li>
      </ul>
      <div class="title-actions">
        <button class="big-button" data-action="start-run">▶ Begin the climb</button>
        <button class="ghost-button" data-action="start-run-random">🎲 Random seed</button>
      </div>
      <p class="seed-note">This run's seed is <b>${escapeHtml(state.seedText)}</b> — add
      <code>?seed=anything</code> to the address to replay or share an exact tower.</p>
    </div>
  </section>`;
}

// ------------------------------------------------------------------ map ---

function mapScreen(state) {
  const { run } = state;
  const width = 700;
  const height = 618;
  const pos = (node) => nodePosition(node, width, height);

  const edges = run.map.edges
    .map((edge) => {
      const from = run.map.nodes.get(edge.from);
      const to = run.map.nodes.get(edge.to);
      const a = pos(from);
      const b = pos(to);
      const travelled =
        run.visited.includes(edge.from) && run.visited.includes(edge.to);
      const open = edge.from === run.currentId && state.availableIds.includes(edge.to);
      return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"
        class="map-edge${travelled ? " travelled" : ""}${open ? " open" : ""}"/>`;
    })
    .join("");

  const nodes = [...run.map.nodes.values()]
    .map((node) => {
      const p = pos(node);
      const kind = NODE_KINDS[node.kind];
      const classes = ["map-node", `kind-${node.kind}`];
      if (run.visited.includes(node.id)) classes.push("visited");
      if (node.id === run.currentId) classes.push("current");
      if (state.availableIds.includes(node.id)) classes.push("available");
      const action = state.availableIds.includes(node.id)
        ? `data-action="choose-node" data-arg="${node.id}"`
        : "disabled";
      return `<button class="${classes.join(" ")}" ${action}
        style="left:${(p.x / width) * 100}%;top:${(p.y / height) * 100}%"
        title="Floor ${node.row + 1} — ${kind.label}: ${kind.blurb}">
        <span class="node-icon">${kind.icon}</span>
        <span class="node-label">${kind.label}</span>
      </button>`;
    })
    .join("");

  const legend = Object.entries(NODE_KINDS)
    .map(
      ([, kind]) =>
        `<li><span class="legend-icon">${kind.icon}</span><b>${kind.label}</b> — ${kind.blurb}</li>`,
    )
    .join("");

  return `<section class="map-layout">
    <div class="map-panel">
      <svg class="map-edges" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none">${edges}</svg>
      ${nodes}
      <div class="map-caption">The drowned tower — every road ends at the ninth bell</div>
    </div>
    <aside class="side-panel">
      <h2>${run.currentId ? "Choose the next room" : "Choose where to enter"}</h2>
      <p class="side-note">${state.ui.banner || "Glowing rooms are within reach. Plan the whole road: an elite for a relic, a rest before the boss, the shop while your purse is heavy."}</p>
      <ul class="legend">${legend}</ul>
      <div class="run-summary">
        <div>❤ ${run.hp}/${run.maxHp} HP</div>
        <div>🪙 ${run.gold} gold</div>
        <div>🂠 ${run.deck.length} cards in deck</div>
        <div>💀 ${run.stats.slain} silenced</div>
      </div>
      <button class="ghost-button" data-action="view-deck">🂠 Inspect deck</button>
    </aside>
  </section>`;
}

// --------------------------------------------------------------- battle ---

function battleScreen(state) {
  const battle = state.battle;
  const enemies = battle.enemies.map((enemy) => enemyHtml(state, enemy)).join("");
  const hand = battle.hand
    .map((instance, index) => handCardHtml(state, instance, index))
    .join("");
  const targeting = state.ui.selected !== null;
  const log = battle.log.map((line) => `<div>${escapeHtml(line)}</div>`).join("");

  return `<section class="battle-layout">
    <div class="arena">
      <div class="combatant player-side ${flashClass(state, "player")}">
        ${floatersHtml(state, "player")}
        <div class="portrait-wrap">${keeperArt()}</div>
        <div class="combatant-name">The Keeper</div>
        ${hpBar(battle.playerHp, battle.playerMaxHp)}
        <div class="status-row">${playerStatusBadges(battle)}</div>
        <div class="power-row">${powerBadges(battle)}</div>
      </div>

      <div class="arena-centre">
        <div class="battle-title">${
          battle.kind === "boss"
            ? "🔔 THE NINTH BELL"
            : battle.kind === "elite"
              ? "💀 ELITE"
              : `⚔ Floor ${state.run.floor}`
        } · Turn ${battle.turn}</div>
        <div class="battle-log">${log}</div>
        ${targeting ? `<div class="target-prompt">Choose a target — or press Esc to cancel</div>` : ""}
      </div>

      <div class="enemy-row">${enemies}</div>
    </div>

    <div class="battle-bottom">
      <div class="pile-cluster">
        <button class="pile" data-action="view-pile" data-arg="draw" title="Draw pile">
          <span class="pile-icon">🂠</span><span class="pile-count">${battle.drawPile.length}</span>
          <span class="pile-label">Deck</span>
        </button>
        <div class="energy-orb" title="Energy">
          <span class="energy-value">${battle.energy}/${battle.maxEnergy}</span>
          <span class="energy-label">ENERGY</span>
        </div>
      </div>

      <div class="hand">${hand || `<div class="hand-empty">${battle.phase === "enemy" ? "The drowned things move…" : "No cards in hand"}</div>`}</div>

      <div class="pile-cluster">
        <button class="end-turn" data-action="end-turn" ${battle.phase !== "player" || battle.over ? "disabled" : ""}>
          End Turn ⏭<span class="end-turn-key">E</span>
        </button>
        <div class="pile-pair">
          <button class="pile small" data-action="view-pile" data-arg="discard" title="Discard pile">
            <span class="pile-icon">♻</span><span class="pile-count">${battle.discardPile.length}</span>
            <span class="pile-label">Discard</span>
          </button>
          <button class="pile small" data-action="view-pile" data-arg="exhaust" title="Exhaust pile">
            <span class="pile-icon">🔥</span><span class="pile-count">${battle.exhaustPile.length}</span>
            <span class="pile-label">Exhaust</span>
          </button>
        </div>
      </div>
    </div>
  </section>`;
}

function enemyHtml(state, enemy) {
  const battle = state.battle;
  const intent = intentPreview(enemy);
  const targetable =
    state.ui.selected !== null && !enemy.dead && battle.phase === "player";
  const classes = ["combatant", "enemy-side"];
  if (enemy.dead) classes.push("dead");
  if (enemy.elite) classes.push("elite");
  if (enemy.boss) classes.push("boss");
  if (targetable) classes.push("targetable");
  classes.push(flashClass(state, enemy.uid));

  const intentBadge = enemy.dead
    ? `<div class="intent-badge silenced">☠ silenced</div>`
    : `<div class="intent-badge${intent.danger ? " danger" : ""}" title="Intent: ${intent.detail}">
         <span class="intent-icon">${intent.icon}</span>
         <span class="intent-headline">${intent.headline}</span>
         <span class="intent-detail">${intent.detail}</span>
       </div>`;

  return `<div class="${classes.join(" ")}"
      ${targetable ? `data-action="target-enemy" data-arg="${enemy.uid}"` : ""}>
    ${intentBadge}
    ${floatersHtml(state, enemy.uid)}
    <div class="portrait-wrap">${enemyArt(enemy.art)}</div>
    <div class="combatant-name">${enemy.name}${enemy.elite ? " 💀" : ""}</div>
    ${hpBar(enemy.hp, enemy.maxHp)}
    <div class="status-row">${enemyStatusBadges(enemy)}</div>
  </div>`;
}

function hpBar(hp, maxHp) {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  const tone = pct > 50 ? "good" : pct > 25 ? "hurt" : "critical";
  return `<div class="hp-bar"><div class="hp-fill ${tone}" style="width:${pct}%"></div>
    <span class="hp-text">❤ ${hp}/${maxHp}</span></div>`;
}

function statusBadge(icon, label, value, cls) {
  return `<span class="status-badge ${cls}" title="${label}">${icon} ${value}</span>`;
}

function playerStatusBadges(battle) {
  const badges = [];
  if (battle.playerBlock > 0)
    badges.push(statusBadge("🛡", "Block absorbs damage", battle.playerBlock, "block"));
  if (battle.playerStrength !== 0)
    badges.push(statusBadge("💪", "Strength: +damage per hit", battle.playerStrength, "buff"));
  if (battle.playerWeak > 0)
    badges.push(statusBadge("⬇", "Weak: attacks deal 25% less", battle.playerWeak, "debuff"));
  if (battle.playerVulnerable > 0)
    badges.push(statusBadge("💢", "Vulnerable: take 50% more damage", battle.playerVulnerable, "debuff"));
  return badges.join("") || `<span class="status-none">no effects</span>`;
}

function enemyStatusBadges(enemy) {
  const badges = [];
  if (enemy.block > 0)
    badges.push(statusBadge("🛡", "Block absorbs damage", enemy.block, "block"));
  if (enemy.strength !== 0)
    badges.push(statusBadge("💪", "Strength: +damage per hit", enemy.strength, "buff"));
  if (enemy.poison > 0)
    badges.push(statusBadge("☠", "Poison: ticks through Block each turn", enemy.poison, "poison"));
  if (enemy.weak > 0)
    badges.push(statusBadge("⬇", "Weak: attacks deal 25% less", enemy.weak, "debuff"));
  if (enemy.vulnerable > 0)
    badges.push(statusBadge("💢", "Vulnerable: takes 50% more damage", enemy.vulnerable, "debuff"));
  return badges.join("") || `<span class="status-none">no effects</span>`;
}

function powerBadges(battle) {
  return battle.powers
    .map((power) => {
      const def = POWERS[power.powerId];
      return `<span class="power-badge" title="${def.name}: ${def.blurb(power.up)}">${def.icon} ${def.name}${power.up ? "+" : ""}</span>`;
    })
    .join("");
}

/** Floating damage/heal numbers over a combatant. */
function floatersHtml(state, target) {
  const now = Date.now();
  return state.ui.floaters
    .filter((floater) => floater.target === target)
    .map(
      (floater) =>
        `<div class="floater ${floater.cls}" style="left:${floater.x}%;animation-delay:-${now - floater.createdAt}ms">${floater.text}</div>`,
    )
    .join("");
}

/** Shake/flash class while a fresh damage floater is alive. */
function flashClass(state, target) {
  const fresh = state.ui.floaters.some(
    (floater) => floater.target === target && Date.now() - floater.createdAt < 450,
  );
  return fresh ? "hit-flash" : "";
}

// ---------------------------------------------------------------- cards ---

/**
 * One card face. opts: { action, arg, selected, playable, price, hotkey,
 * fanIndex, fanCount, sold }.
 */
export function cardHtml(instance, opts = {}) {
  const def = cardDef(instance.cardId);
  const classes = ["card", `rarity-${def.rarity}`, `type-${def.type}`];
  if (opts.selected) classes.push("selected");
  if (opts.playable === false) classes.push("unplayable");
  if (opts.sold) classes.push("sold");
  const fan =
    opts.fanCount !== undefined
      ? `style="--rot:${(opts.fanIndex - (opts.fanCount - 1) / 2) * 2.6}deg;--lift:${Math.abs(opts.fanIndex - (opts.fanCount - 1) / 2) * 5}px;z-index:${opts.selected ? 30 : opts.fanIndex + 1}"`
      : "";
  const action = opts.action
    ? `data-action="${opts.action}" data-arg="${opts.arg ?? ""}"`
    : "";
  return `<button class="${classes.join(" ")}" ${action} ${fan}
      title="${def.name}${instance.up ? "+" : ""} — ${def.text(instance.up)}">
    <span class="card-cost ${opts.playable === false ? "too-expensive" : ""}">${cardCost(instance)}</span>
    ${opts.hotkey ? `<span class="card-hotkey">${opts.hotkey}</span>` : ""}
    <span class="card-name">${def.name}${instance.up ? "+" : ""}</span>
    <span class="card-art">${def.icon}</span>
    <span class="card-kind">${def.type.toUpperCase()} · ${RARITY_LABEL[def.rarity]}</span>
    <span class="card-text">${def.text(instance.up)}</span>
    ${opts.price !== undefined ? `<span class="card-price">${opts.sold ? "SOLD" : `🪙 ${opts.price}`}</span>` : ""}
  </button>`;
}

function handCardHtml(state, instance, index) {
  const battle = state.battle;
  const playable =
    battle.phase === "player" && cardCost(instance) <= battle.energy;
  return cardHtml(instance, {
    action: "select-card",
    arg: index,
    selected: state.ui.selected === index,
    playable,
    hotkey: index < 9 ? index + 1 : "",
    fanIndex: index,
    fanCount: battle.hand.length,
  });
}

// --------------------------------------------------------------- reward ---

function rewardScreen(state) {
  const reward = state.reward;
  const cards = reward.cards
    .map((instance, index) =>
      cardHtml(instance, { action: "reward-card", arg: index }),
    )
    .join("");
  return `<section class="centre-panel">
    <h2>${reward.kind === "elite" ? "💀 Elite silenced!" : "⚔ Victory"}</h2>
    <p class="reward-line">The tide gives up <b class="gold-text">🪙 ${reward.gold} gold</b>${
      reward.relic
        ? ` and a relic: <b>${reward.relic.icon} ${reward.relic.name}</b> — ${reward.relic.text}`
        : ""
    }.</p>
    <p class="side-note">Choose one card for your deck, or leave them all to the water.</p>
    <div class="card-row">${cards}</div>
    <button class="ghost-button" data-action="reward-skip">Skip — take only the gold</button>
  </section>`;
}

// ----------------------------------------------------------------- rest ---

function restScreen(state) {
  const run = state.run;
  const healAmount = Math.floor(run.maxHp * 0.3);
  return `<section class="centre-panel">
    <h2>🔥 A dry landing</h2>
    <p class="side-note">For once, the stair is above water. The bell above
    is silent. You have time for one thing before the tide turns.</p>
    <div class="choice-row">
      <button class="choice-card" data-action="rest-heal" ${run.hp >= run.maxHp ? "disabled" : ""}>
        <span class="choice-icon">🛏</span>
        <span class="choice-title">Rest</span>
        <span class="choice-text">Heal ${healAmount} HP (30% of max).<br>Currently ❤ ${run.hp}/${run.maxHp}.</span>
      </button>
      <button class="choice-card" data-action="rest-upgrade">
        <span class="choice-icon">🔨</span>
        <span class="choice-title">Hone a card</span>
        <span class="choice-text">Upgrade one card in your deck — stronger numbers, sometimes a cheaper cost. Forever.</span>
      </button>
    </div>
    ${state.ui.banner ? `<p class="banner-line">${state.ui.banner}</p>` : ""}
  </section>`;
}

// ----------------------------------------------------------------- shop ---

function shopScreen(state) {
  const { run, shop } = state;
  const cards = shop.cards
    .map((offer, index) =>
      cardHtml(offer.instance, {
        action: "shop-buy-card",
        arg: index,
        price: offer.price,
        sold: offer.sold,
        playable: !offer.sold && run.gold >= offer.price,
      }),
    )
    .join("");
  const relicOffer = shop.relic
    ? `<button class="choice-card shop-relic" data-action="shop-buy-relic"
         ${shop.relic.sold || run.gold < shop.relic.price ? "disabled" : ""}>
         <span class="choice-icon">${shop.relic.def.icon}</span>
         <span class="choice-title">${shop.relic.def.name}</span>
         <span class="choice-text">${shop.relic.def.text}</span>
         <span class="card-price">${shop.relic.sold ? "SOLD" : `🪙 ${shop.relic.price}`}</span>
       </button>`
    : "";
  return `<section class="centre-panel shop-panel">
    <h2>🪙 The smuggler's stall</h2>
    <p class="side-note">"Cards, keeper? Relics? Or shall I take a card
    <i>off</i> your hands?" &nbsp;·&nbsp; Your purse: <b class="gold-text">🪙 ${run.gold}</b></p>
    <div class="card-row">${cards}${relicOffer}</div>
    <div class="shop-actions">
      <button class="ghost-button" data-action="shop-remove"
        ${shop.removed || run.gold < shop.removePrice ? "disabled" : ""}>
        ✂ Remove a card from your deck — 🪙 ${shop.removePrice}${shop.removed ? " (done)" : ""}
      </button>
      <button class="big-button" data-action="back-to-map">Leave the stall ▶</button>
    </div>
    ${state.ui.banner ? `<p class="banner-line">${state.ui.banner}</p>` : ""}
  </section>`;
}

// ---------------------------------------------------------------- event ---

function eventScreen(state) {
  const event = state.event;
  const choices = event.choices
    .map(
      (choice, index) => `<button class="choice-card wide" data-action="event-choice"
          data-arg="${index}" ${choice.disabled ? "disabled" : ""}>
          <span class="choice-title">${choice.label}</span>
          <span class="choice-text">${choice.detail}</span>
        </button>`,
    )
    .join("");
  return `<section class="centre-panel">
    <div class="event-icon">${event.icon}</div>
    <h2>${event.title}</h2>
    <p class="event-text">${event.text}</p>
    ${event.resolved
      ? `<p class="banner-line">${event.resolved}</p>
         <button class="big-button" data-action="back-to-map">Climb on ▶</button>`
      : `<div class="choice-column">${choices}</div>`}
  </section>`;
}

// ------------------------------------------------------------------ end ---

function endScreen(state) {
  const run = state.run;
  const won = state.screen === "victory";
  return `<section class="centre-panel end-panel">
    <div class="event-icon">${won ? "🔔" : "🌊"}</div>
    <h2>${won ? "The ninth bell rings true" : "The tide takes the keeper"}</h2>
    <p class="event-text">${
      won
        ? "One clear note rolls over the harbour, and every drowned thing below lets go at once. The tower is only a tower again."
        : `On floor ${run.floor} of 8, the water closed over the lantern. Somewhere below, something is still ringing.`
    }</p>
    <div class="end-stats">
      <div><b>${run.floor}/8</b><span>floors climbed</span></div>
      <div><b>${run.stats.slain}</b><span>things silenced</span></div>
      <div><b>${run.stats.cardsPlayed}</b><span>cards played</span></div>
      <div><b>🪙 ${run.stats.goldEarned}</b><span>gold earned</span></div>
      <div><b>${run.deck.length}</b><span>cards in deck</span></div>
      <div><b>${run.relics.length}</b><span>relics held</span></div>
    </div>
    <div class="title-actions">
      <button class="big-button" data-action="start-run">↻ Same seed, new climb</button>
      <button class="ghost-button" data-action="start-run-random">🎲 Random seed</button>
    </div>
  </section>`;
}

// ---------------------------------------------------------------- modal ---

/** Overlay listing a pile / the deck / upgrade & removal choices. */
function modalHtml(state) {
  const modal = state.ui.modal;
  if (!modal) return "";
  let title = "";
  let cards = [];
  let action = null;
  if (modal.kind === "deck") {
    title = `🂠 Your deck (${state.run.deck.length} cards)`;
    cards = state.run.deck;
  } else if (modal.kind === "upgrade") {
    title = "🔨 Choose a card to upgrade";
    cards = state.run.deck.filter((card) => !card.up);
    action = "upgrade-card";
  } else if (modal.kind === "remove") {
    title = "✂ Choose a card to remove forever";
    cards = state.run.deck;
    action = "remove-card";
  } else if (state.battle) {
    const piles = {
      draw: ["🂠 Draw pile", state.battle.drawPile],
      discard: ["♻ Discard pile", state.battle.discardPile],
      exhaust: ["🔥 Exhaust pile", state.battle.exhaustPile],
    };
    [title, cards] = piles[modal.kind] ?? ["", []];
    title += ` (${cards.length})`;
  }
  const sorted = [...cards].sort((a, b) =>
    cardDef(a.cardId).name.localeCompare(cardDef(b.cardId).name),
  );
  const grid = sorted
    .map((instance) =>
      cardHtml(instance, action ? { action, arg: instance.uid } : {}),
    )
    .join("");
  return `<div class="modal-backdrop" data-action="close-modal">
    <div class="modal-panel">
      <div class="modal-head"><h3>${title}</h3>
        <button class="ghost-button" data-action="close-modal">✕ Close</button></div>
      <div class="modal-grid">${grid || `<p class="side-note">Empty.</p>`}</div>
    </div>
  </div>`;
}
