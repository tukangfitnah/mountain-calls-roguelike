// Seeded randomness for When the Mountain Calls.
// Every random choice in the game flows from one mulberry32 stream per
// seed, so the same seed always builds the same pass, the same quest and
// the same dice. No Math.random, no wall clock: the run is reproducible.

export function hashSeed(text) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function makeRng(seedText) {
  let a = hashSeed(seedText);
  return {
    next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    int(n) {
      return Math.floor(this.next() * n);
    },
    range(min, max) {
      return min + this.int(max - min + 1);
    },
    pick(list) {
      return list[this.int(list.length)];
    },
    chance(p) {
      return this.next() < p;
    },
  };
}
