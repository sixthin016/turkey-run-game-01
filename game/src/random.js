// A small seeded random generator (mulberry32) so a screenshot scene staged from a
// seed always plays out the same way, and the live game can shuffle its spawns.

export function makeRandom(seed) {
  let state = seed >>> 0;
  return {
    next() {
      state |= 0;
      state = (state + 0x6d2b79f5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    /** A number in [min, max). */
    range(min, max) {
      return min + this.next() * (max - min);
    },
    /** An integer in [min, max]. */
    int(min, max) {
      return min + Math.floor(this.next() * (max - min + 1));
    },
    /** One item of the array, uniformly. */
    pick(items) {
      return items[Math.floor(this.next() * items.length)];
    },
    /** True with probability p. */
    chance(p) {
      return this.next() < p;
    },
  };
}
