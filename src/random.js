// A small seeded random number generator (mulberry32): the same seed gives the same
// night market, the same difference queue and the same game, which is what makes the
// verifier's 500-seed run and the staged screenshots repeatable.

export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer in [0, n) from the seeded stream. */
export function randInt(random, n) {
  return Math.floor(random() * n);
}

/** One element of a non-empty list from the seeded stream. */
export function pick(random, list) {
  return list[randInt(random, list.length)];
}

/** A shuffled copy of a list, driven by the seeded stream (Fisher-Yates). */
export function shuffled(random, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = randInt(random, i + 1);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}
