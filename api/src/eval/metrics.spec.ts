import { firstHitRank, hitRate, mrr } from './metrics.js';

describe('eval metrics', () => {
  const chunks = [
    { startSec: 0, endSec: 10 },
    { startSec: 10, endSec: 20 },
  ];

  it('finds the rank of the first chunk covering the answer', () => {
    expect(firstHitRank(chunks, { startSec: 12, endSec: 15 })).toBe(2);
    expect(firstHitRank(chunks, { startSec: 20, endSec: 25 })).toBeNull();
  });

  it('does not count a chunk that only touches the edge of the answer', () => {
    expect(firstHitRank(chunks, { startSec: 9.9, endSec: 15 })).toBe(2);
  });

  it('computes hit rate and MRR', () => {
    const ranks = [1, 2, null, 4];
    expect(hitRate(ranks, 1)).toBe(0.25);
    expect(hitRate(ranks, 3)).toBe(0.5);
    expect(mrr(ranks)).toBeCloseTo(0.4375);
  });
});
