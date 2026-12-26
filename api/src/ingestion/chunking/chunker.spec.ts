import { chunkSegments } from './chunker.js';

/** seg(0, 'a b') is a segment from second 0 to second 1. */
const seg = (startSec: number, text: string) => ({ startSec, endSec: startSec + 1, text });

describe('chunkSegments', () => {
  it('returns nothing for no segments', () => {
    expect(chunkSegments([], { maxWords: 4, overlapWords: 0 })).toEqual([]);
  });

  it('groups whole segments up to maxWords and keeps the times', () => {
    const segments = [seg(0, 'a b'), seg(1, 'c d'), seg(2, 'e f')];
    expect(chunkSegments(segments, { maxWords: 4, overlapWords: 0 })).toEqual([
      { startSec: 0, endSec: 2, content: 'a b c d' },
      { startSec: 2, endSec: 3, content: 'e f' },
    ]);
  });

  it('repeats trailing segments as overlap', () => {
    const segments = [seg(0, 'a b'), seg(1, 'c d'), seg(2, 'e f')];
    expect(chunkSegments(segments, { maxWords: 4, overlapWords: 2 })).toEqual([
      { startSec: 0, endSec: 2, content: 'a b c d' },
      { startSec: 1, endSec: 3, content: 'c d e f' },
    ]);
  });

  it('keeps a segment longer than maxWords in one piece', () => {
    const segments = [seg(0, 'a b c d e f'), seg(1, 'g')];
    expect(
      chunkSegments(segments, { maxWords: 4, overlapWords: 0 }).map((c) => c.content),
    ).toEqual(['a b c d e f', 'g']);
  });

  it('drops the overlap when it would leave no room for new text', () => {
    const segments = [seg(0, 'a b'), seg(1, 'c d'), seg(2, 'e f g')];
    expect(
      chunkSegments(segments, { maxWords: 4, overlapWords: 2 }).map((c) => c.content),
    ).toEqual(['a b c d', 'e f g']);
  });

  it('uses the latest end time when captions overlap', () => {
    const segments = [{ startSec: 0, endSec: 9, text: 'a' }, seg(1, '[music]')];
    expect(chunkSegments(segments, { maxWords: 4, overlapWords: 0 })[0].endSec).toBe(9);
  });

  it('finishes when overlap is as big as the chunk', () => {
    const segments = [seg(0, 'a b'), seg(1, 'c d'), seg(2, 'e f')];
    const chunks = chunkSegments(segments, { maxWords: 4, overlapWords: 4 });
    expect(chunks.length).toBeLessThanOrEqual(3);
    expect(chunks.at(-1)!.content.endsWith('e f')).toBe(true);
  });
});
