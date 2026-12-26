import type { TranscriptSegment } from '../../transcripts/transcript.types.js';

export interface Chunk {
  startSec: number;
  endSec: number;
  content: string;
}

export interface ChunkOptions {
  /** Longest a chunk may be, in words. */
  maxWords: number;
  /** Words from the end of one chunk to repeat at the start of the next. */
  overlapWords: number;
}

const countWords = (text: string) => text.split(/\s+/).filter(Boolean).length;

/**
 * Joins caption segments into chunks with a sliding window.
 *
 *  1. No segments gives no chunks.
 *  2. Never cuts a segment in half. A chunk is a run of whole segments.
 *  3. A chunk stays within maxWords, unless a single segment is longer.
 *  4. startSec is the first segment's start, endSec the latest end in the chunk.
 *  5. The next chunk repeats trailing whole segments of the previous one,
 *     as many as fit in overlapWords and still leave room for a new segment.
 */
export function chunkSegments(
  segments: TranscriptSegment[],
  { maxWords, overlapWords }: ChunkOptions,
): Chunk[] {
  const wordCounts = segments.map((s) => countWords(s.text));
  const chunks: Chunk[] = [];
  let start = 0;

  while (start < segments.length) {
    // Grow: take one segment always, then more while they fit.
    let end = start + 1;
    let words = wordCounts[start];
    while (end < segments.length && words + wordCounts[end] <= maxWords) {
      words += wordCounts[end];
      end++;
    }

    const run = segments.slice(start, end);
    chunks.push({
      startSec: run[0].startSec,
      endSec: Math.max(...run.map((s) => s.endSec)),
      content: run.map((s) => s.text).join(' '),
    });

    // Without this the last chunk would be followed by one that is only overlap.
    if (end === segments.length) break;

    // Step back for overlap. next stays above start, so the loop always moves on.
    const room = Math.min(overlapWords, maxWords - wordCounts[end]);
    let next = end;
    let overlap = 0;
    while (next - 1 > start && overlap + wordCounts[next - 1] <= room) {
      next--;
      overlap += wordCounts[next];
    }
    start = next;
  }

  return chunks;
}
