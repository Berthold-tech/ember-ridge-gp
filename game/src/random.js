// Ember Ridge GP — deterministic random numbers (mulberry32).
// One job: seeded RNG so the track, rivals and staged screenshots are identical
// on every load. No other module should call Math.random for gameplay.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Integer in [min, max] inclusive from a seeded random function.
export function randomInt(random, min, max) {
  return Math.floor(random() * (max - min + 1)) + min;
}

// Pick one element from an array with a seeded random function.
export function randomChoice(random, list) {
  return list[Math.floor(random() * list.length)];
}

// Smoothstep easing helpers for road building.
export function easeIn(a, b, percent) {
  return a + (b - a) * Math.pow(percent, 2);
}

export function easeInOut(a, b, percent) {
  return a + (b - a) * (-Math.cos(percent * Math.PI) / 2 + 0.5);
}

// Fraction of `n` within [a, b].
export function percentRemaining(n, total) {
  return (n % total) / total;
}
