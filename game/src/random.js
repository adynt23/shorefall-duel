// Deterministic seeded random number generator (mulberry32).
// Screenshot staging and AI decisions draw from seeded streams so a given
// ?seed= always produces the same staged frame and the same demo match.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  function nextFloat() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function nextInt(lo, hi) {
    return lo + Math.floor(nextFloat() * (hi - lo + 1));
  }
  function range(lo, hi) {
    return lo + nextFloat() * (hi - lo);
  }
  function pick(list) {
    return list[Math.floor(nextFloat() * list.length)];
  }
  function chance(probability) {
    return nextFloat() < probability;
  }
  function fork(tag) {
    let h = state ^ 0x9e3779b9;
    for (let i = 0; i < tag.length; i++) h = Math.imul(h ^ tag.charCodeAt(i), 0x85ebca6b) >>> 0;
    return makeRng(h);
  }
  return { nextFloat, nextInt, range, pick, chance, fork };
}

export function seedFromString(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function shuffleWith(rng, list) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng.nextFloat() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}
