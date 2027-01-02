// Product matching tests: free, deterministic, no model or account use.
import assert from 'node:assert/strict';
import { COMPAT, ZODIAC, pickCompanionSigns } from '../src/lib/zodiac.js';
const original = Math.random;
const fixed = (profile, seed) => {
  let n = seed;
  Math.random = () => ((n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296);
  try { return pickCompanionSigns(profile); } finally { Math.random = original; }
};
const profiles = Object.keys(ZODIAC).map((western) => ({ astrology: { western } }));
for (const seed of [1, 2, 21, 987654]) {
  const without = fixed({ astrologyMatching: false }, seed);
  assert.equal(new Set(without).size, 3);
  assert(without.every((s) => ZODIAC[s]));
  for (const p of profiles) {
    assert.deepEqual(fixed({ ...p, astrologyMatching: false }, seed), without, 'opt-out does not use the birthday sign');
    const matched = fixed(p, seed);
    assert.equal(new Set(matched).size, 3);
    assert(matched.every((s) => COMPAT[p.astrology.western].includes(s)), 'legacy matching is preserved');
    assert.deepEqual(fixed({ ...p, astrologyMatching: true }, seed), matched);
  }
}
console.log('Product start: matching choice, legacy compatibility and birthday independence passed.');
