/**
 * Deterministic Mulberry32 PRNG.
 * Given the same seed, produces identical sequences across runs and environments.
 */
export function nextRandom(rngState: number): { value: number; nextState: number } {
  const state = (rngState + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, nextState: state >>> 0 };
}

export function createSeedFromString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) || 42;
}
