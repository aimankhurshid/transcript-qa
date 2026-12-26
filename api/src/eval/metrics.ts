export interface TimeRange {
  startSec: number;
  endSec: number;
}

/**
 * True when the two ranges overlap by at least half of the shorter one.
 * A chunk that only touches the edge of the answer doesn't count.
 */
function covers(chunk: TimeRange, expected: TimeRange): boolean {
  const shared =
    Math.min(chunk.endSec, expected.endSec) - Math.max(chunk.startSec, expected.startSec);
  const shorter = Math.min(chunk.endSec - chunk.startSec, expected.endSec - expected.startSec);
  return shared > 0 && shared >= shorter / 2;
}

/** 1-based position of the first chunk covering the expected range, or null. */
export function firstHitRank(chunks: TimeRange[], expected: TimeRange): number | null {
  const i = chunks.findIndex((c) => covers(c, expected));
  return i === -1 ? null : i + 1;
}

/** Share of questions whose answer was in the first k chunks. */
export const hitRate = (ranks: (number | null)[], k: number) =>
  ranks.filter((r) => r !== null && r <= k).length / ranks.length;

/** Mean reciprocal rank: 1 if always first, 0.5 if always second, 0 if never found. */
export const mrr = (ranks: (number | null)[]) =>
  ranks.reduce<number>((sum, r) => sum + (r ? 1 / r : 0), 0) / ranks.length;
