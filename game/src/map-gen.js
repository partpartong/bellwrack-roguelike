// map-gen.js — the branching map of rooms up the drowned bell tower.
// Eight floors: flooded steps at the bottom, the boss bell at the top.
// Three keeper-paths are walked up the tower so every room shown is
// reachable and every room leads somewhere; room kinds are then dealt
// with guarantees (a shop, an event and an elite always exist to plan for).

export const MAP_ROWS = 8; // floor 0 .. floor 7 (boss)
export const MAP_COLS = 4;

export const NODE_KINDS = {
  battle: { label: "Battle", icon: "⚔", blurb: "A drowned thing bars the stair." },
  elite: { label: "Elite", icon: "💀", blurb: "Something old and strong. Rich reward." },
  rest: { label: "Rest", icon: "🔥", blurb: "A dry landing. Heal, or hone a card." },
  shop: { label: "Shop", icon: "🪙", blurb: "A smuggler's stall in the dry dark." },
  event: { label: "Event", icon: "❓", blurb: "Something strange stirs here." },
  boss: { label: "The Warden", icon: "🔔", blurb: "Ring the ninth bell, or drown trying." },
};

/** Stable id for the room at (row, col). */
export function nodeId(row, col) {
  return `${row}-${col}`;
}

/**
 * Generate one tower map with the run's RNG.
 * Returns { nodes: Map<id, node>, edges: [{from, to}], startIds, bossId }
 * where node = { id, row, col, kind }.
 */
export function generateTowerMap(rng) {
  const nodes = new Map();
  const edgeKeys = new Set();
  const edges = [];

  const ensureNode = (row, col) => {
    const id = nodeId(row, col);
    if (!nodes.has(id)) nodes.set(id, { id, row, col, kind: "battle" });
    return nodes.get(id);
  };
  const addEdge = (from, to) => {
    const key = `${from}>${to}`;
    if (!edgeKeys.has(key)) {
      edgeKeys.add(key);
      edges.push({ from, to });
    }
  };

  // Walk four paths from the flooded steps to the bell chamber; where
  // they merge and split again is where the route planning lives.
  const startCols = [0, 1, 2, 3];
  for (const startCol of startCols) {
    let col = startCol;
    ensureNode(0, col);
    for (let row = 0; row < MAP_ROWS - 2; row++) {
      const drift = rng.weightedPick([
        { item: -1, weight: 3 },
        { item: 0, weight: 4 },
        { item: 1, weight: 3 },
      ]);
      const nextCol = Math.max(0, Math.min(MAP_COLS - 1, col + drift));
      ensureNode(row + 1, nextCol);
      addEdge(nodeId(row, col), nodeId(row + 1, nextCol));
      col = nextCol;
    }
    // Every path ends at the single boss room.
    addEdge(nodeId(MAP_ROWS - 2, col), nodeId(MAP_ROWS - 1, 1));
  }
  const boss = ensureNode(MAP_ROWS - 1, 1);
  boss.kind = "boss";
  // Any floor-6 room the paths created must also reach the boss.
  for (const node of nodes.values()) {
    if (node.row === MAP_ROWS - 2) addEdge(node.id, boss.id);
  }

  dealRoomKinds(rng, nodes);

  return {
    nodes,
    edges,
    startIds: startCols.map((col) => nodeId(0, col)),
    bossId: boss.id,
  };
}

/** Assign battle/elite/rest/shop/event kinds with planning guarantees. */
function dealRoomKinds(rng, nodes) {
  for (const node of nodes.values()) {
    if (node.kind === "boss") continue;
    if (node.row === 0) node.kind = "battle";
    else if (node.row === MAP_ROWS - 2) node.kind = "rest";
    else {
      node.kind = rng.weightedPick([
        { item: "battle", weight: 44 },
        { item: "event", weight: 18 },
        { item: "shop", weight: 12 },
        { item: "rest", weight: 12 },
        { item: node.row >= 3 ? "elite" : "battle", weight: 14 },
      ]);
    }
  }
  // Guarantees: at least one shop, one event and one elite on floors 2-5,
  // so route planning always has something to aim at or avoid.
  const midFloors = [...nodes.values()].filter(
    (node) => node.row >= 2 && node.row <= MAP_ROWS - 3,
  );
  for (const wanted of ["shop", "event", "elite"]) {
    if (midFloors.some((node) => node.kind === wanted)) continue;
    const candidates = midFloors.filter(
      (node) => node.kind === "battle" && (wanted !== "elite" || node.row >= 3),
    );
    if (candidates.length) rng.pick(candidates).kind = wanted;
  }
}

/** Ids of rooms directly reachable from a room. */
export function nextNodeIds(map, fromId) {
  return map.edges.filter((edge) => edge.from === fromId).map((edge) => edge.to);
}

/** Pixel position of a room inside the map panel (boss centred on top). */
export function nodePosition(node, width, height) {
  const padX = 70;
  const padY = 56;
  const x =
    node.kind === "boss"
      ? width / 2
      : padX + (node.col / (MAP_COLS - 1)) * (width - padX * 2);
  const y = height - padY - (node.row / (MAP_ROWS - 1)) * (height - padY * 2);
  return { x, y };
}
