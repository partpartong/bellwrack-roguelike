// random.js — seeded pseudo-random numbers for reproducible Bellwrack runs.
// One mulberry32 stream per run: the same ?seed= always deals the same map,
// the same encounters and the same card rewards, so a run can be shared.

/** Hash any seed text ("7", "harbour", ...) into a 32-bit integer. */
export function hashSeedText(text) {
  let hash = 2166136261;
  const str = String(text);
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** A small deterministic RNG: next(), int(), range(), pick(), shuffle(). */
export class SeededRandom {
  constructor(seedText) {
    this.state = hashSeedText(seedText) || 1;
  }

  /** Next float in [0, 1). */
  next() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Integer in [0, maxExclusive). */
  int(maxExclusive) {
    return Math.floor(this.next() * maxExclusive);
  }

  /** Integer in [min, max], both ends included. */
  range(min, max) {
    return min + this.int(max - min + 1);
  }

  /** True with the given probability (0..1). */
  chance(probability) {
    return this.next() < probability;
  }

  /** One element of a non-empty array. */
  pick(items) {
    return items[this.int(items.length)];
  }

  /** Weighted pick from [{ item, weight }, ...]. */
  weightedPick(entries) {
    const total = entries.reduce((sum, entry) => sum + entry.weight, 0);
    let roll = this.next() * total;
    for (const entry of entries) {
      roll -= entry.weight;
      if (roll <= 0) return entry.item;
    }
    return entries[entries.length - 1].item;
  }

  /** In-place Fisher-Yates shuffle; returns the same array. */
  shuffle(items) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = this.int(i + 1);
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }

  /** A shuffled copy, leaving the input untouched. */
  shuffled(items) {
    return this.shuffle([...items]);
  }
}
